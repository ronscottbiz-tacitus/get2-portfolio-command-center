import sharp from 'sharp';
import fs from 'node:fs';
const [src, out] = process.argv.slice(2);
for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.jpg'))) {
  const base = f.replace('.jpg', '');
  for (const w of [480, 960, 1600]) {
    await sharp(`${src}/${f}`).resize({ width: w }).webp({ quality: w > 960 ? 72 : 76 }).toFile(`${out}/${base}-${w}.webp`);
  }
  await sharp(`${src}/${f}`).resize({ width: 1200 }).jpeg({ quality: 78, mozjpeg: true }).toFile(`${out}/${base}.jpg`);
}
