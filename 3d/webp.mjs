// Chuyển ảnh render (PNG 800×1000) sang WebP cho web: <id>.webp (800 px) và <id>-400.webp (thẻ sản phẩm).
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
const src = process.argv[2] || '3d/build/products', out = 'public/products';
fs.mkdirSync(out, {recursive: true});
for (const f of fs.readdirSync(src).filter(f => /^p\d+\.png$/.test(f))) {
  const id = path.basename(f, '.png'), img = sharp(path.join(src, f));
  await img.clone().resize(800, 1000).webp({quality: 82}).toFile(`${out}/${id}.webp`);
  await img.clone().resize(400, 500).webp({quality: 80}).toFile(`${out}/${id}-400.webp`);
  console.log(id);
}
