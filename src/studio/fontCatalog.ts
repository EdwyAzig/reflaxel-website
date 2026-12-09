export const fontFamilies = ['sans-serif','Georgia','monospace','Inter','DM Sans','Playfair Display','Space Grotesk','Bebas Neue','Cormorant Garamond'] as const;
export function safeFontSource(v: unknown): v is string { return typeof v === 'string' && v.length <= 3 * 1024 * 1024 && /^data:font\/(woff2|ttf|otf);base64,[A-Za-z\d+/=]+$/.test(v); }
export function allowedFont(value: unknown, customs: string[] = []) { return typeof value === 'string' && ((fontFamilies as readonly string[]).includes(value) || customs.includes(value)); }
