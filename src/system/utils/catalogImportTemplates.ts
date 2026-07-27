/** Shared import template definitions (frontend + backend) */
export const CATALOG_IMPORT_TEMPLATES = [
  { id: 'excel-generic', label: 'Excel generico', description: 'Listino Excel/CSV con parsing AI o mappatura salvata' },
  { id: 'metel', label: 'METEL (idro/elettrico)', description: 'Tracciato fisso .txt/.lsg listino METEL' },
  { id: 'weiss-stern-json', label: 'Weiss-Stern', description: 'Modello JSON strutturato Weiss-Stern' },
  { id: 'novabell', label: 'Novabell', description: 'Excel listino Novabell (AI)' },
  { id: 'gaboli', label: 'Gaboli', description: 'Excel/PDF catalogo Gaboli (AI)' },
  { id: 'san-nicola', label: 'San Nicola', description: 'Excel generico San Nicola (AI)' },
];

export function resolveImportSource(templateId: string, fileType?: string) {
  if (templateId === 'weiss-stern-json') return 'weiss-stern-json';
  if (templateId === 'metel') return 'metel';
  return fileType === 'excel' ? 'excel' : templateId;
}
