const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const icons = [
  'home',
  'home-active',
  'trend',
  'trend-active',
  'ai',
  'ai-active',
  'upload',
  'upload-active',
  'profile',
  'profile-active'
];

const sourceDir = path.join(__dirname, '../src/static/tabbar');
const targetDir = path.join(__dirname, '../src/static/tabbar');

async function convertSvgToPng() {
  for (const icon of icons) {
    const svgPath = path.join(sourceDir, `${icon}.svg`);
    const pngPath = path.join(targetDir, `${icon}.png`);

    try {
      await sharp(svgPath)
        .resize(48, 48)
        .png()
        .toFile(pngPath);
      console.log(`Converted ${icon}.svg to ${icon}.png`);
    } catch (error) {
      console.error(`Error converting ${icon}.svg:`, error);
    }
  }
}

convertSvgToPng(); 