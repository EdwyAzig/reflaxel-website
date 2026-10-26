import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const folder=path.resolve(import.meta.dirname,'../public/social');
await fs.mkdir(folder,{recursive:true});
const source=path.join(folder,'reflaxel-lexy-master.png');
await sharp(source).resize(1200,630,{fit:'cover'}).png({compressionLevel:9}).toFile(path.join(folder,'reflaxel-lexy-1200x630.png'));
await sharp(source).resize(1200,630,{fit:'cover'}).jpeg({quality:90,mozjpeg:true}).toFile(path.join(folder,'reflaxel-lexy-1200x630.jpg'));
console.log('Social previews optimized: PNG + JPEG, 1200 × 630. Original artwork preserved.');
