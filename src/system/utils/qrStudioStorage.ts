import type {
  QrEntityType,
  QrLabelTemplate,
  QrStudioConfig,
  StandaloneQrConfig,
} from '@cms/types/qrStudio';
import { normalizeTemplate, templateKey } from '@cms/types/qrStudio';
import { buildDefaultQrStudioConfig, getDefaultTemplate } from '@cms/utils/qrStudioDefaults';

const STORAGE_KEY = 'aldem-qr-studio-v1';

function readRaw(): QrStudioConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as QrStudioConfig;
  } catch {
    return null;
  }
}

export function loadQrStudioConfig(): QrStudioConfig {
  const stored = readRaw();
  const defaults = buildDefaultQrStudioConfig();
  if (!stored) return defaults;

  const mergedTemplates: Record<string, QrLabelTemplate> = { ...defaults.templates };
  if (stored.templates) {
    for (const [key, tpl] of Object.entries(stored.templates)) {
      if (tpl) mergedTemplates[key] = normalizeTemplate(tpl);
    }
  }

  return {
    templates: mergedTemplates,
    standalone: { ...defaults.standalone, ...stored.standalone },
    updatedAt: stored.updatedAt,
  };
}

export function saveQrStudioConfig(config: QrStudioConfig): void {
  try {
    const toSave: QrStudioConfig = {
      ...config,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // ignore quota errors
  }
}

export function getTemplate(
  format: import('@cms/utils/labelPdf').LabelPrintFormat,
  entityType: QrEntityType,
): QrLabelTemplate {
  const config = loadQrStudioConfig();
  const key = templateKey(format, entityType);
  const tpl = config.templates[key] ?? getDefaultTemplate(format, entityType, 'large');
  return normalizeTemplate(tpl);
}

export function saveTemplate(template: QrLabelTemplate): void {
  const config = loadQrStudioConfig();
  const key = templateKey(template.format, template.entityType);
  config.templates[key] = normalizeTemplate(template);
  saveQrStudioConfig(config);
}

export function resetTemplate(
  format: import('@cms/utils/labelPdf').LabelPrintFormat,
  entityType: QrEntityType,
): QrLabelTemplate {
  const defaults = getDefaultTemplate(format, entityType, 'large');
  saveTemplate(defaults);
  return defaults;
}

export function resetAllTemplates(): QrStudioConfig {
  const defaults = buildDefaultQrStudioConfig();
  saveQrStudioConfig(defaults);
  return defaults;
}

export function saveStandaloneConfig(standalone: StandaloneQrConfig): void {
  const config = loadQrStudioConfig();
  config.standalone = standalone;
  saveQrStudioConfig(config);
}

export function getStandaloneConfig(): StandaloneQrConfig {
  return loadQrStudioConfig().standalone;
}
