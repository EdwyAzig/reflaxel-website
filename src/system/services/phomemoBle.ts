import {
  buildPhomemoBlePrintSteps,
  buildTestPatternImageData,
  detectPhomemoProtocol,
  getBytesPerLineForProtocol,
  type PhomemoPrintOptions,
} from '../utils/phomemoM110';
import { prepareImageForProtocol } from '../utils/phomemoImage';
import { binarizeImageDataForThermal, renderLabelToImageData } from '../utils/labelToRaster';
import type { PalletLabelData } from '@cms/types';
import type { QrLabelTemplate } from '@cms/types/qrStudio';
import { getTemplate } from '../utils/qrStudioStorage';

type PhomemoGattCharacteristic = BluetoothRemoteGATTCharacteristic & {
  properties: BluetoothRemoteGATTCharacteristic['properties'] & { indicate?: boolean };
  startNotifications(): Promise<PhomemoGattCharacteristic>;
  stopNotifications(): Promise<PhomemoGattCharacteristic>;
  addEventListener(type: 'characteristicvaluechanged', listener: EventListener): void;
  value: DataView | null;
};

const STORAGE_KEY = 'phomemo-last-device-id';

/** Prefer ae30 for M110; ff00 often needs M02-style framing. */
const SERVICE_CONFIGS: Array<{
  service: BluetoothServiceUUID;
  write: BluetoothCharacteristicUUID;
  notify?: BluetoothCharacteristicUUID;
}> = [
  { service: 0xae30, write: 0xae01, notify: 0xae02 },
  { service: '0000ae30-0000-1000-8000-00805f9b34fb', write: '0000ae01-0000-1000-8000-00805f9b34fb', notify: '0000ae02-0000-1000-8000-00805f9b34fb' },
  { service: 0xff00, write: 0xff02, notify: 0xff03 },
  { service: '0000ff00-0000-1000-8000-00805f9b34fb', write: '0000ff02-0000-1000-8000-00805f9b34fb', notify: '0000ff03-0000-1000-8000-00805f9b34fb' },
  { service: 0xae30, write: 0xae10, notify: 0xae02 },
  { service: '0000ae30-0000-1000-8000-00805f9b34fb', write: '0000ae10-0000-1000-8000-00805f9b34fb', notify: '0000ae02-0000-1000-8000-00805f9b34fb' },
];

const OPTIONAL_SERVICES: BluetoothServiceUUID[] = [
  0xae30,
  0xff00,
  '0000ae30-0000-1000-8000-00805f9b34fb',
  '0000ff00-0000-1000-8000-00805f9b34fb',
];

const CHUNK_DELAY_MS = 25;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 400;

export interface PhomemoBleState {
  supported: boolean;
  connected: boolean;
  deviceName: string | null;
  serviceUuid: string | null;
  connecting: boolean;
  printing: boolean;
  lastError: string | null;
}

type StateListener = (state: PhomemoBleState) => void;

export interface PhomemoConnectOptions {
  showAllDevices?: boolean;
}

function isBluetoothApiAvailable(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function isWebBluetoothSupported(): boolean {
  return isBluetoothApiAvailable();
}

export function getWebBluetoothUnsupportedReason(): string | null {
  if (!isWebBluetoothSupported()) {
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      return 'Serve HTTPS (o localhost) per usare il Bluetooth dal browser.';
    }
    return 'Browser non supportato. Usa Chrome o Edge su Android/Windows.';
  }
  return null;
}

function delay(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms));
}

function formatBleError(e: unknown): string {
  if (!(e instanceof Error)) return 'Connessione Bluetooth fallita';
  const msg = e.message || '';
  if (msg.includes('cancelled') || msg.includes('canceled')) return msg;
  if (msg.includes('Unsupported device')) {
    return 'Dispositivo non supportato dal browser. Riprova: accendi la stampante, chiudi l\'app Phomemo ufficiale, e seleziona di nuovo il dispositivo.';
  }
  if (msg.includes('User denied')) {
    return 'Permesso Bluetooth negato. Abilita Bluetooth e riprova.';
  }
  if (msg.includes('No compatible')) {
    return 'Stampante trovata ma servizio BLE non compatibile. Prova «Cerca tutti i dispositivi» e seleziona il nome sulla retro etichetta (es. Q199E…).';
  }
  return msg;
}

async function requestPhomemoDevice(showAllDevices: boolean): Promise<BluetoothDevice> {
  if (showAllDevices) {
    return navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: OPTIONAL_SERVICES,
    });
  }

  try {
    return await navigator.bluetooth.requestDevice({
      filters: [
        { namePrefix: 'M' },
        { namePrefix: 'Q' },
        { namePrefix: 'D' },
        { namePrefix: 'P' },
        { namePrefix: 'T' },
        { namePrefix: 'A' },
        { namePrefix: 'Phomemo' },
        { namePrefix: 'PHOMEMO' },
        { services: [0xae30] },
        { services: [0xff00] },
      ],
      optionalServices: OPTIONAL_SERVICES,
    });
  } catch {
    return navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: OPTIONAL_SERVICES,
    });
  }
}

async function waitForDeviceReady(device: BluetoothDevice, timeoutMs = 5000): Promise<void> {
  if (!device.watchAdvertisements) {
    await delay(2500);
    return;
  }

  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    device.addEventListener('advertisementreceived', () => {
      clearTimeout(timer);
      finish();
    }, { once: true });
    device.watchAdvertisements().catch(() => {
      clearTimeout(timer);
      finish();
    });
  });
}

async function tryServiceConfig(
  server: BluetoothRemoteGATTServer,
  config: (typeof SERVICE_CONFIGS)[number],
): Promise<{ write: BluetoothRemoteGATTCharacteristic; notify: BluetoothRemoteGATTCharacteristic | null; serviceUuid: string } | null> {
  try {
    const service = await server.getPrimaryService(config.service);
    const write = await service.getCharacteristic(config.write);
    if (!write.properties.write && !write.properties.writeWithoutResponse) return null;

    let notify: BluetoothRemoteGATTCharacteristic | null = null;
    if (config.notify) {
      try {
        const n = await service.getCharacteristic(config.notify);
        if (n.properties.notify || (n.properties as { indicate?: boolean }).indicate) notify = n;
      } catch {
        // optional
      }
    }

    return { write, notify, serviceUuid: service.uuid };
  } catch {
    return null;
  }
}

async function discoverConnection(
  server: BluetoothRemoteGATTServer,
): Promise<{ write: BluetoothRemoteGATTCharacteristic; notify: BluetoothRemoteGATTCharacteristic | null; serviceUuid: string }> {
  for (const config of SERVICE_CONFIGS) {
    const found = await tryServiceConfig(server, config);
    if (found) {
      console.info('[Phomemo] Servizio BLE:', found.serviceUuid, 'write:', found.write.uuid);
      return found;
    }
  }
  throw new Error('No compatible Bluetooth service found');
}

async function sendPacket(
  characteristic: BluetoothRemoteGATTCharacteristic,
  data: Uint8Array,
): Promise<void> {
  const copy = Uint8Array.from(data);
  if (characteristic.properties.writeWithoutResponse) {
    try {
      await characteristic.writeValueWithoutResponse(copy);
      return;
    } catch {
      // fall through
    }
  }
  if (characteristic.properties.write) {
    await characteristic.writeValue(copy);
  }
}

async function retryWithBackoff<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      if (attempt < retries) await delay(RETRY_DELAY_MS * (attempt + 1));
    }
  }
  throw lastError;
}

export class PhomemoBleClient {
  private device: BluetoothDevice | null = null;
  private characteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private notifyCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private serviceUuid: string | null = null;
  private listeners = new Set<StateListener>();
  private _connecting = false;
  private _printing = false;
  private _lastError: string | null = null;

  getState(): PhomemoBleState {
    return {
      supported: isWebBluetoothSupported(),
      connected: Boolean(this.device?.gatt?.connected && this.characteristic),
      deviceName: this.device?.name || null,
      serviceUuid: this.serviceUuid,
      connecting: this._connecting,
      printing: this._printing,
      lastError: this._lastError,
    };
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => l(this.getState()));
  }

  private setError(message: string | null) {
    this._lastError = message;
    this.notify();
  }

  private async connectGatt(device: BluetoothDevice): Promise<void> {
    if (!device._phomemoDisconnectHandler) {
      device.addEventListener('gattserverdisconnected', () => {
        this.characteristic = null;
        this.notifyCharacteristic = null;
        this.serviceUuid = null;
        this.notify();
      });
      device._phomemoDisconnectHandler = true;
    }

    const server = await device.gatt!.connect();
    await delay(200);

    const conn = await discoverConnection(server);
    this.characteristic = conn.write;
    this.notifyCharacteristic = conn.notify;
    this.serviceUuid = conn.serviceUuid;
    this.device = device;
    localStorage.setItem(STORAGE_KEY, device.id);

    if (this.notifyCharacteristic) {
      const notifyChar = this.notifyCharacteristic as PhomemoGattCharacteristic;
      try {
        await notifyChar.startNotifications();
        notifyChar.addEventListener('characteristicvaluechanged', (event) => {
          const target = event.target as unknown as PhomemoGattCharacteristic;
          const bytes = new Uint8Array(target.value?.buffer || []);
          console.info('[Phomemo] <<<', Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join(' '));
        });
      } catch (e) {
        console.warn('[Phomemo] Notifiche non disponibili:', e);
      }
    }
  }

  async connect(options: PhomemoConnectOptions = {}): Promise<void> {
    const unsupported = getWebBluetoothUnsupportedReason();
    if (unsupported) throw new Error(unsupported);
    if (this.device?.gatt?.connected && this.characteristic) return;

    this._connecting = true;
    this.setError(null);
    this.notify();

    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const device = await requestPhomemoDevice(Boolean(options.showAllDevices));
        console.info('[Phomemo] Dispositivo selezionato:', device.name || device.id);
        await waitForDeviceReady(device);

        try {
          await retryWithBackoff(() => this.connectGatt(device));
          return;
        } catch (e) {
          const msg = e instanceof Error ? e.message : '';
          if (msg.includes('Unsupported') && attempt < 2) {
            this.device = null;
            this.characteristic = null;
            await delay(500);
            continue;
          }
          throw e;
        }
      }
      throw new Error('Connessione fallita dopo più tentativi.');
    } catch (e: unknown) {
      const msg = formatBleError(e);
      this.setError(msg);
      throw new Error(msg);
    } finally {
      this._connecting = false;
      this.notify();
    }
  }

  async reconnect(): Promise<boolean> {
    return false;
  }

  async disconnect(): Promise<void> {
    if (this.notifyCharacteristic) {
      try {
        await (this.notifyCharacteristic as PhomemoGattCharacteristic).stopNotifications();
      } catch {
        // ignore
      }
    }
    if (this.device?.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this.characteristic = null;
    this.notifyCharacteristic = null;
    this.serviceUuid = null;
    this.notify();
  }

  async printImageData(imageData: ImageData, options?: PhomemoPrintOptions): Promise<void> {
    if (!this.characteristic || !this.device?.gatt?.connected) {
      throw new Error('Phomemo non connessa. Clicca Connetti prima di stampare.');
    }

    this._printing = true;
    this.setError(null);
    this.notify();

    try {
      const protocol = options?.protocol
        ?? detectPhomemoProtocol(this.device?.name, this.serviceUuid);
      const prepared = binarizeImageDataForThermal(prepareImageForProtocol(imageData, protocol));
      const bytesPerLine = options?.bytesPerLine ?? getBytesPerLineForProtocol(protocol);

      console.info('[Phomemo] Stampa', {
        device: this.device?.name,
        service: this.serviceUuid,
        protocol,
        widthBytes: bytesPerLine,
        heightLines: prepared.height,
        totalBytes: bytesPerLine * prepared.height,
      });

      const steps = buildPhomemoBlePrintSteps(prepared, { ...options, protocol, bytesPerLine });
      for (const step of steps) {
        await sendPacket(this.characteristic, step.data);
        if (step.delayAfterMs) await delay(step.delayAfterMs);
      }
      await delay(Math.max(800, prepared.height * 3));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Errore durante la stampa';
      this.setError(msg);
      throw e;
    } finally {
      this._printing = false;
      this.notify();
    }
  }

  async printTestPattern(options?: PhomemoPrintOptions): Promise<void> {
    const protocol = options?.protocol
      ?? detectPhomemoProtocol(this.device?.name, this.serviceUuid);
    const width = getBytesPerLineForProtocol(protocol) * 8;
    const testImage = buildTestPatternImageData(width, 200);
    await this.printImageData(testImage, { ...options, protocol });
  }

  async printLabels(
    labels: PalletLabelData[],
    qrImages: Record<string, string>,
    options?: PhomemoPrintOptions & {
      onProgress?: (current: number, total: number) => void;
      template?: QrLabelTemplate;
    },
  ): Promise<void> {
    const { onProgress, template: templateOpt, ...printOpts } = options || {};
    const protocol = printOpts.protocol
      ?? detectPhomemoProtocol(this.device?.name, this.serviceUuid);

    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      const qr = qrImages[label.qrData];
      const entityType = (label.qrType?.toUpperCase() as QrLabelTemplate['entityType']) || 'PALLET';
      const template = templateOpt ?? getTemplate('50x80', entityType);
      const imageData = await renderLabelToImageData(label, qr, template);
      onProgress?.(i + 1, labels.length);
      await this.printImageData(imageData, { ...printOpts, protocol });
    }
  }
}

export const phomemoBleClient = new PhomemoBleClient();
