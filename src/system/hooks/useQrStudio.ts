import { useCallback, useMemo, useState } from 'react';
import type {
  QrEntityType,
  QrLabelTemplate,
  QrStudioConfig,
  StandaloneQrConfig,
} from '@cms/types/qrStudio';
import type { LabelPrintFormat } from '@cms/utils/labelPdf';
import { DEFAULT_LAYOUT_ASSIST, templateKey } from '@cms/types/qrStudio';
import { getDefaultTemplate } from '@cms/utils/qrStudioDefaults';
import {
  loadQrStudioConfig,
  resetTemplate,
  saveStandaloneConfig,
  saveTemplate,
} from '@cms/utils/qrStudioStorage';

export function useQrStudio(format: LabelPrintFormat, entityType: QrEntityType) {
  const [config, setConfig] = useState<QrStudioConfig>(() => loadQrStudioConfig());

  const key = templateKey(format, entityType);
  const template = config.templates[key] ?? getDefaultTemplate(format, entityType, 'large');

  const refresh = useCallback(() => {
    setConfig(loadQrStudioConfig());
  }, []);

  const updateTemplate = useCallback((patch: Partial<QrLabelTemplate>) => {
    const current = loadQrStudioConfig();
    const k = templateKey(format, entityType);
    const base = current.templates[k] ?? getDefaultTemplate(format, entityType, 'large');
    const next: QrLabelTemplate = {
      ...base,
      ...patch,
      qr: patch.qr ? { ...base.qr, ...patch.qr } : base.qr,
      qrGen: patch.qrGen ? { ...base.qrGen, ...patch.qrGen } : base.qrGen,
      layoutAssist: patch.layoutAssist
        ? { ...DEFAULT_LAYOUT_ASSIST, ...base.layoutAssist, ...patch.layoutAssist }
        : { ...DEFAULT_LAYOUT_ASSIST, ...base.layoutAssist },
      fields: patch.fields ? { ...base.fields, ...patch.fields } : base.fields,
      customTexts: patch.customTexts ?? base.customTexts,
    };
    saveTemplate(next);
    setConfig(loadQrStudioConfig());
  }, [format, entityType]);

  const saveCurrentTemplate = useCallback(() => {
    saveTemplate(template);
    refresh();
  }, [template, refresh]);

  const resetCurrentTemplate = useCallback(() => {
    const defaults = resetTemplate(format, entityType);
    setConfig(loadQrStudioConfig());
    return defaults;
  }, [format, entityType]);

  const duplicateFromFormat = useCallback((sourceFormat: LabelPrintFormat) => {
    const current = loadQrStudioConfig();
    const sourceKey = templateKey(sourceFormat, entityType);
    const source = current.templates[sourceKey] ?? getDefaultTemplate(sourceFormat, entityType, 'large');
    const targetDefaults = getDefaultTemplate(format, entityType, 'large');
    const next: QrLabelTemplate = {
      ...source,
      format,
      entityType,
      widthMm: targetDefaults.widthMm,
      heightMm: targetDefaults.heightMm,
    };
    saveTemplate(next);
    refresh();
  }, [format, entityType, refresh]);

  const updateStandalone = useCallback((patch: Partial<StandaloneQrConfig>) => {
    const current = loadQrStudioConfig();
    const next = { ...current.standalone, ...patch };
    saveStandaloneConfig(next);
    refresh();
  }, [refresh]);

  const standalone = useMemo(() => config.standalone, [config.standalone]);

  return {
    config,
    template,
    standalone,
    updateTemplate,
    saveCurrentTemplate,
    resetCurrentTemplate,
    duplicateFromFormat,
    updateStandalone,
    refresh,
  };
}
