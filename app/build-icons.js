const sharp = require('sharp');
const fs = require('fs');

const novaSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <defs>
    <linearGradient id="hdrStarGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="25%" stop-color="#FFE082" />
      <stop offset="60%" stop-color="#F5D77F" />
      <stop offset="85%" stop-color="#D4AF37" />
      <stop offset="100%" stop-color="#8C6D23" />
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="7" fill="#07080e" />
  <circle cx="16" cy="16" r="11" fill="none" stroke="#D4AF37" stroke-width="1.2" opacity="0.6" />
  <path d="M16 7.5 L17.8 14.2 L24.5 16 L17.8 17.8 L16 24.5 L14.2 17.8 L7.5 16 L14.2 14.2 Z" fill="#D4AF37" opacity="0.9" />
  <path d="M16 2.5 Q16 16 29.5 16 Q16 16 16 29.5 Q16 16 2.5 16 Q16 16 16 2.5 Z" fill="url(#hdrStarGold)" />
  <circle cx="16" cy="16" r="3.2" fill="#07080e" stroke="#FFF" stroke-width="0.8" />
  <circle cx="16" cy="16" r="1.8" fill="#FFFFFF" />
</svg>`;

async function main() {
  fs.writeFileSync('src/app/icon.svg', novaSvg);
  fs.writeFileSync('public/icon.svg', novaSvg);
  fs.writeFileSync('public/favicon.svg', novaSvg);

  const svgBuf = Buffer.from(novaSvg);
  const b64 = svgBuf.toString('base64');
  console.log('BASE64_ICON=' + b64);

  // High-res rendering with sharp
  const png32 = await sharp(svgBuf).resize(32, 32).png().toBuffer();
  fs.writeFileSync('public/favicon.png', png32);
  fs.writeFileSync('src/app/favicon.png', png32);

  const png180 = await sharp(svgBuf).resize(180, 180).png().toBuffer();
  fs.writeFileSync('public/apple-touch-icon.png', png180);
  fs.writeFileSync('src/app/apple-icon.png', png180);

  const png192 = await sharp(svgBuf).resize(192, 192).png().toBuffer();
  fs.writeFileSync('public/icon-192.png', png192);

  const png512 = await sharp(svgBuf).resize(512, 512).png().toBuffer();
  fs.writeFileSync('public/icon-512.png', png512);

  // Build standard 32x32 ICO file
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0);
  icoHeader.writeUInt16LE(1, 2);
  icoHeader.writeUInt16LE(1, 4);

  const icoDir = Buffer.alloc(16);
  icoDir.writeUInt8(32, 0);
  icoDir.writeUInt8(32, 1);
  icoDir.writeUInt8(0, 2);
  icoDir.writeUInt8(0, 3);
  icoDir.writeUInt16LE(1, 4);
  icoDir.writeUInt16LE(32, 6);
  icoDir.writeUInt32LE(png32.length, 8);
  icoDir.writeUInt32LE(22, 12);

  const icoBuf = Buffer.concat([icoHeader, icoDir, png32]);
  fs.writeFileSync('public/favicon.ico', icoBuf);
  fs.writeFileSync('src/app/favicon.ico', icoBuf);

  console.log('ALL EXACT NOVA LOGO ICONS WRITTEN SUCCESSFULLY!');
}

main().catch(err => console.error(err));
