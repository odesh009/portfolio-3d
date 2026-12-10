const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const imagesDir = path.join(__dirname, '../public/images');
const optimizedTrackingFile = path.join(imagesDir, '.optimized');

// Load the list of already optimized files
function loadOptimizedFiles() {
    if (fs.existsSync(optimizedTrackingFile)) {
        try {
            const data = fs.readFileSync(optimizedTrackingFile, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            console.warn('Could not read optimization tracking file, starting fresh.');
            return {};
        }
    }
    return {};
}

// Save the list of optimized files
function saveOptimizedFiles(optimizedFiles) {
    fs.writeFileSync(optimizedTrackingFile, JSON.stringify(optimizedFiles, null, 2));
}

async function optimizeImage(filePath, optimizedFiles) {
    try {
        const fileName = path.basename(filePath);
        const stats = fs.statSync(filePath);
        const originalSize = stats.size;
        const fileHash = `${fileName}-${stats.mtime.getTime()}-${originalSize}`;

        // Skip if already optimized (tracked in .optimized file)
        if (optimizedFiles[fileName] === fileHash) {
            console.log(`Skipping ${fileName} (already optimized)`);
            return null;
        }

        // Create temp file
        const tempPath = filePath + '.tmp';

        await sharp(filePath)
            .png({
                quality: 85,
                compressionLevel: 9,
                adaptiveFiltering: true,
            })
            .toFile(tempPath);

        const newStats = fs.statSync(tempPath);
        const newSize = newStats.size;

        // Only replace if we actually saved space
        if (newSize < originalSize) {
            fs.renameSync(tempPath, filePath);
            const savings = ((originalSize - newSize) / originalSize * 100).toFixed(2);

            console.log(`Optimized ${fileName}`);
            console.log(`  ${(originalSize / 1024 / 1024).toFixed(2)} MB -> ${(newSize / 1024 / 1024).toFixed(2)} MB (${savings}% saved)`);

            // Create new hash for the optimized file
            const newStats = fs.statSync(filePath);
            const newFileHash = `${fileName}-${newStats.mtime.getTime()}-${newStats.size}`;

            return { fileName, fileHash: newFileHash, originalSize, newSize, savings };
        } else {
            // Remove temp file if no savings
            fs.unlinkSync(tempPath);
            console.log(`Skipping ${fileName} (no size reduction)`);
            return null;
        }
    } catch (error) {
        console.error(`Error optimizing ${filePath}:`, error.message);
        return null;
    }
}

async function optimizeAllImages() {
    console.log('Optimizing images for production build...\n');

    if (!fs.existsSync(imagesDir)) {
        console.log('No images directory found. Skipping optimization.');
        return;
    }

    const files = fs.readdirSync(imagesDir);
    const pngFiles = files.filter(file => file.endsWith('.png'));

    // Files to exclude from optimization (preserve original quality)
    const excludeFiles = ['hero-background.png'];

    if (pngFiles.length === 0) {
        console.log('No PNG images found. Skipping optimization.');
        return;
    }

    // Load tracking of already optimized files
    const optimizedFiles = loadOptimizedFiles();

    let totalOriginal = 0;
    let totalOptimized = 0;
    let optimizedCount = 0;

    for (const file of pngFiles) {
        // Skip excluded files
        if (excludeFiles.includes(file)) {
            console.log(`Skipping ${file} (excluded from optimization)`);
            continue;
        }

        const filePath = path.join(imagesDir, file);
        const result = await optimizeImage(filePath, optimizedFiles);

        if (result) {
            totalOriginal += result.originalSize;
            totalOptimized += result.newSize;
            optimizedCount++;

            // Track this file as optimized
            optimizedFiles[result.fileName] = result.fileHash;
        }
    }

    // Save the updated tracking file
    saveOptimizedFiles(optimizedFiles);

    if (optimizedCount > 0) {
        const totalSavings = ((totalOriginal - totalOptimized) / totalOriginal * 100).toFixed(2);
        console.log('\nOptimization Summary:');
        console.log(`Files optimized: ${optimizedCount}/${pngFiles.length}`);
        console.log(`Total saved: ${((totalOriginal - totalOptimized) / 1024 / 1024).toFixed(2)} MB (${totalSavings}%)\n`);
    } else {
        console.log('All images already optimized!\n');
    }
}

optimizeAllImages().catch(console.error);
