import React, { useRef } from 'react';
import { Download } from 'lucide-react';
import { mapToolBtnMuted } from './warehouseMapStyles';

interface WarehouseMapExportProps {
  canvasContainerId: string;
  floorName?: string;
}

function hideExportChrome(root: HTMLElement): Array<{ el: HTMLElement; prev: string }> {
  const hidden: Array<{ el: HTMLElement; prev: string }> = [];
  root.querySelectorAll('[data-map-export-hide]').forEach((node) => {
    const el = node as HTMLElement;
    hidden.push({ el, prev: el.style.visibility });
    el.style.visibility = 'hidden';
  });
  return hidden;
}

function restoreExportChrome(hidden: Array<{ el: HTMLElement; prev: string }>) {
  for (const { el, prev } of hidden) {
    el.style.visibility = prev;
  }
}

async function captureMapCanvas(el: HTMLElement) {
  const { default: html2canvas } = await import('html2canvas');
  const hidden = hideExportChrome(el);
  try {
    return await html2canvas(el, {
      backgroundColor: '#eceef1',
      scale: 2,
      useCORS: true,
      logging: false,
    });
  } finally {
    restoreExportChrome(hidden);
  }
}

async function downloadPdf(canvas: HTMLCanvasElement, floorName?: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const marginX = 12;
  const headerH = 16;
  const marginY = 12;
  const title = floorName?.trim() || 'Mappa magazzino';
  const dateStr = new Date().toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text(title, marginX, marginY + 4);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(100);
  pdf.text(`Esportato il ${dateStr}`, marginX, marginY + 10);
  pdf.setTextColor(0);

  const contentTop = marginY + headerH;
  const contentW = pageW - marginX * 2;
  const contentH = pageH - contentTop - marginY;
  const imgData = canvas.toDataURL('image/png');
  const scale = Math.min(contentW / canvas.width, contentH / canvas.height);
  const drawW = canvas.width * scale;
  const drawH = canvas.height * scale;
  const drawX = marginX + (contentW - drawW) / 2;
  const drawY = contentTop + (contentH - drawH) / 2;

  pdf.addImage(imgData, 'PNG', drawX, drawY, drawW, drawH);
  pdf.save(`mappa-${title.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.pdf`);
}

export const WarehouseMapExportButton: React.FC<WarehouseMapExportProps> = ({
  canvasContainerId,
  floorName,
}) => {
  const busyRef = useRef(false);

  const withCapture = async (fn: (canvas: HTMLCanvasElement) => void | Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      const el = document.getElementById(canvasContainerId);
      if (!el) return;
      const canvas = await captureMapCanvas(el);
      await fn(canvas);
    } catch (e) {
      console.error('Export failed', e);
    } finally {
      busyRef.current = false;
    }
  };

  const handleExportPng = () => {
    void withCapture((canvas) => {
      const link = document.createElement('a');
      const slug = (floorName || 'mappa').replace(/\s+/g, '-').toLowerCase();
      link.download = `${slug}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  };

  const handleExportPdf = () => {
    void withCapture((canvas) => downloadPdf(canvas, floorName));
  };

  return (
    <div className="inline-flex rounded-lg overflow-hidden border border-[var(--border)]">
      <button type="button" onClick={handleExportPng} className={`${mapToolBtnMuted()} rounded-none border-0`}>
        <Download size={15} /> PNG
      </button>
      <button type="button" onClick={handleExportPdf} className={`${mapToolBtnMuted()} rounded-none border-0 border-l border-[var(--border)]`}>
        PDF
      </button>
    </div>
  );
};
