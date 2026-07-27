/** Client-side METEL detection (full parse on server). */

export function isLikelyMetelFile(content: string, filename = ''): boolean {
  const fn = filename.toLowerCase();
  if (/lsg|lsp|metel/i.test(fn)) return true;
  const first = content.split(/\r?\n/).find((l) => l.trim().length > 100);
  if (!first) return false;
  return first.length >= 170 && first.length <= 185;
}
