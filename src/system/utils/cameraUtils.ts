/**
 * Utilità per la gestione della fotocamera su mobile e desktop
 */

import React from 'react';

export const isMobileDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

export const isIOS = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
};

export const isAndroid = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /Android/.test(navigator.userAgent);
};

/**
 * Ottiene il QR box size ottimale in base al dispositivo
 */
export const getOptimalQRBoxSize = (): number => {
  if (!isMobileDevice()) {
    return 250; // Desktop
  }

  // Mobile: usa il 70% della larghezza dello schermo, massimo 250px
  const mobileSize = Math.min(window.innerWidth * 0.7, 250);
  return Math.max(mobileSize, 150); // Minimo 150px
};

/**
 * Testa se la fotocamera è accessibile
 */
export const testCameraAccess = async (): Promise<{ accessible: boolean; message?: string }> => {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      return { accessible: false, message: "getUserMedia non supportato" };
    }

    const stream = await navigator.mediaDevices.getUserMedia({ 
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    });

    // Stop stream
    stream.getTracks().forEach(track => track.stop());
    console.log("✅ Camera test passed");
    return { accessible: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ Camera test failed:", message);
    return { accessible: false, message };
  }
};

/**
 * Richiede i permessi della fotocamera
 */
export const requestCameraPermissions = async (): Promise<boolean> => {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      console.warn("getUserMedia non supportato in questo browser");
      return false;
    }

    // Usa parametri più permissivi per permettere alla camera di funzionare
    const stream = await navigator.mediaDevices.getUserMedia({ 
      video: { 
        facingMode: { ideal: 'environment' }, // Preferisci posteriore ma non rigido
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    // Ferma il stream subito dopo aver ottenuto il permesso
    stream.getTracks().forEach(track => track.stop());
    return true;
  } catch (error) {
    console.error("Errore permessi camera:", error);
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError') {
        throw new Error('Permesso camera negato. Abilita l\'accesso alla fotocamera nelle impostazioni.');
      } else if (error.name === 'NotFoundError') {
        throw new Error('Nessuna fotocamera trovata su questo dispositivo.');
      } else if (error.name === 'NotReadableError') {
        throw new Error('La fotocamera è già in uso da un\'altra applicazione.');
      }
    }
    throw new Error('Errore nell\'accesso alla fotocamera.');
  }
};

/**
 * Config ottimale per scannerQR in base al dispositivo
 */
export const getOptimalScannerConfig = () => {
  const qrBoxSize = getOptimalQRBoxSize();
  
  return {
    fps: 10,
    qrbox: { width: qrBoxSize, height: qrBoxSize },
    aspectRatio: 1.0,
    disableFlip: false,
  };
};

/**
 * Prepara il dispositivo per la scansione (richiede permessi, configura tutto)
 */
export const prepareCameraForScanning = async (): Promise<{ ready: boolean; message?: string }> => {
  try {
    // Richiedi permessi
    await requestCameraPermissions();
    return { ready: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Errore sconosciuto';
    return { 
      ready: false, 
      message 
    };
  }
};

/**
 * Imposta lo stile per il contenitore del lettore QR
 */
export const getReaderContainerStyle = (): React.CSSProperties => {
  return {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#000',
  };
};
