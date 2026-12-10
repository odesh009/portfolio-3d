const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sourceImage = path.join(__dirname, '../src/images/hero-background.png');
const targetImage = path.join(__dirname, '../public/images/hero-background.png');

async function optimizeHeroBackground() {
    console.log('Optimizing hero background image...\n');

    if (!fs.existsSync(sourceImage)) {
        console.error('Source image not found:', sourceImage);
        return;
    }

    const sourceStats = fs.statSync(sourceImage);
    const sourceSize = sourceStats.size;

    console.log(`Source: ${(sourceSize / 1024 / 1024).toFixed(2)} MB`);

    // Optimize with higher quality settings for better visual result
    await sharp(sourceImage)
        .png({
            quality: 90,  // Higher quality (was 85)
            compressionLevel: 8,  // Slightly less compression (was 9)
            adaptiveFiltering: true,
        })
        .toFile(targetImage);

    const targetStats = fs.statSync(targetImage);
    const targetSize = targetStats.size;
    const savings = ((sourceSize - targetSize) / sourceSize * 100).toFixed(2);

    console.log(`Target: ${(targetSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Savings: ${savings}%`);
    console.log('\n✅ Hero background optimized successfully!');
}

optimizeHeroBackground().catch(console.error);
