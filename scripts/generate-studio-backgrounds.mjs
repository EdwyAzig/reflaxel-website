import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve(import.meta.dirname, '..'), target = path.join(root, 'public', 'images', 'marketing');
await fs.mkdir(target, { recursive: true });
// Original procedural scenes; all graphics are authored here as editable vector primitives.
const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">${body}</svg>`;
const gradient = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const radial = (id, color) => `<radialGradient id="${id}"><stop stop-color="${color}" stop-opacity=".7"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const veins = (color, opacity) => Array.from({ length: 9 }, (_, i) => `<path d="M ${-350 + i * 200} -80 C ${200 + i * 70} 350 ${-100 + i * 170} 600 ${300 + i * 130} 850 S ${700 + i * 90} 1200 ${500 + i * 140} 1500" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${i % 3 + 1}"/>`).join('');
const scenes = {
  clean: `<defs>${radial('light', '#ffffff')}${gradient('base','#f0f2f4','#c4ced6')}</defs><rect width="1080" height="1350" fill="url(#base)"/><ellipse cx="540" cy="390" rx="680" ry="820" fill="url(#light)"/><path d="M0 980 Q540 870 1080 980" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>`,
  'royal-marble': `<defs>${gradient('base','#333c35','#151c1c')}${radial('light','#bda779')}</defs><rect width="1080" height="1350" fill="url(#base)"/>${veins('#a88b54',.18)}${veins('#ede3c2',.08)}<ellipse cx="850" cy="140" rx="700" ry="800" fill="url(#light)" opacity=".22"/>`,
  'royal-stone': `<defs>${gradient('base','#f4eee3','#cbbfa9')}${radial('light','#ffffff')}</defs><rect width="1080" height="1350" fill="url(#base)"/>${veins('#988b75',.13)}${veins('#ffffff',.25)}<ellipse cx="220" cy="180" rx="800" ry="800" fill="url(#light)"/>`,
  'editorial-paper': `<defs><pattern id="paper" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 1H20M1 0V20" stroke="#b9ac93" stroke-opacity=".08" stroke-width=".6"/><circle cx="9" cy="13" r=".8" fill="#9f927e" opacity=".12"/></pattern>${gradient('base','#f5f0e4','#e8dfcd')}</defs><rect width="1080" height="1350" fill="url(#base)"/><rect width="1080" height="1350" fill="url(#paper)"/>`,
  neon: `<defs>${radial('pink','#ad39b5')}${radial('blue','#3c93e2')}<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#090e24" stop-opacity="0"/><stop offset="1" stop-color="#090e24"/></linearGradient></defs><rect width="1080" height="1350" fill="#111428"/><ellipse cx="80" cy="420" rx="700" ry="850" fill="url(#pink)"/><ellipse cx="1000" cy="650" rx="700" ry="850" fill="url(#blue)"/><g stroke="#8f83f0" stroke-opacity=".15">${Array.from({ length: 12 }, (_, i) => `<path d="M540 650L${-500 + i * 200} 1350"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${680 + i * i * 14}H1080"/>`).join('')}</g><rect y="700" width="1080" height="650" fill="url(#fade)"/>`,
  soft: `<defs>${gradient('base','#f2e8f4','#cfbfe1')}${radial('pink','#f9cde3')}${radial('light','#ffffff')}</defs><rect width="1080" height="1350" fill="url(#base)"/><ellipse cx="900" cy="350" rx="650" ry="750" fill="url(#pink)"/><ellipse cx="100" cy="800" rx="850" ry="900" fill="url(#light)"/>`,
  bold: `<defs>${gradient('base','#ffdca2','#ec9b63')}</defs><rect width="1080" height="1350" fill="url(#base)"/><circle cx="1020" cy="200" r="420" fill="#fff4bc" opacity=".45"/><path d="M-200 850L1250 300V650L-200 1200Z" fill="#e37d5c" opacity=".12"/><circle cx="130" cy="1140" r="310" fill="#f7dc83" opacity=".55"/>`,
  sand: `<defs>${gradient('base','#f2eee5','#cec5b4')}</defs><rect width="1080" height="1350" fill="url(#base)"/>${Array.from({ length: 15 }, (_, i) => `<path d="M-80 ${200 + i * 90} Q500 ${i * 70} 1200 ${100 + i * 95}" fill="none" stroke="#fffdf5" stroke-opacity=".13" stroke-width="2"/>`).join('')}`,
};
for (const [id, body] of Object.entries(scenes)) await sharp(Buffer.from(wrap(body))).webp({ quality: 86 }).toFile(path.join(target, `studio-bg-${id}.webp`));
console.log('8 original reusable Studio backgrounds generated.');
