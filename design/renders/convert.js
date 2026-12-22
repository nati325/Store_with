const sharp = require('sharp'); const path = require('path');
const out = process.argv[2], src = process.argv[3];
(async () => {
  for (const n of ['mug', 'tote', 'giftbox', 'lanyard']) {
    const img = sharp(path.join(src, n + '.jpg'));
    const { data } = await img.clone().extract({ left: 5, top: 5, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
    await img.resize(900, 900).webp({ quality: 80 }).toFile(path.join(out, 'products', n + '.webp'));
    console.log(n, 'corner rgb', [...data].join(','));
  }
  await sharp(path.join(src, 'hero.png')).trim({ threshold: 1 }).resize({ width: 1100, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(out, 'hero.webp'));
  const m = await sharp(path.join(out, 'hero.webp')).metadata(); console.log('hero', m.width + 'x' + m.height, 'alpha', m.hasAlpha);
})();
