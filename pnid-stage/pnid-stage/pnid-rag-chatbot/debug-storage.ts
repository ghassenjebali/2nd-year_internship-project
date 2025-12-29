import fs from 'fs/promises';
import path from 'path';

// Debug script to check what files exist and their contents
async function debugStorage() {
    const cwd = process.cwd();
    console.log(`[DEBUG] Current working directory: ${cwd}`);

    // Check data directory
    const dataDir = path.join(cwd, 'data');
    console.log(`[DEBUG] Checking data directory: ${dataDir}`);

    try {
        const exists = await fs.access(dataDir).then(() => true).catch(() => false);
        console.log(`[DEBUG] Data directory exists: ${exists}`);

        if (exists) {
            const files = await fs.readdir(dataDir);
            console.log(`[DEBUG] Files in data directory:`, files);

            // Check each chunk file
            for (const file of files) {
                if (file.endsWith('-chunks.json')) {
                    const filePath = path.join(dataDir, file);
                    const stat = await fs.stat(filePath);
                    console.log(`[DEBUG] ${file}: ${stat.size} bytes, modified: ${stat.mtime}`);

                    // Read first few characters to verify content
                    const content = await fs.readFile(filePath, 'utf-8');
                    console.log(`[DEBUG] ${file} content preview: ${content.substring(0, 200)}...`);

                    // Parse and check chunk count
                    try {
                        const chunks = JSON.parse(content);
                        console.log(`[DEBUG] ${file} contains ${chunks.length} chunks`);
                        if (chunks.length > 0) {
                            console.log(`[DEBUG] First chunk source: ${chunks[0].metadata?.source}`);
                            console.log(`[DEBUG] First chunk content preview: ${chunks[0].content?.substring(0, 100)}...`);
                        }
                    } catch (parseError) {
                        console.error(`[DEBUG] Error parsing ${file}:`, parseError);
                    }
                }
            }
        }
    } catch (error) {
        console.error(`[DEBUG] Error accessing data directory:`, error);
    }

    // Check uploads directory
    const uploadsDir = path.join(cwd, 'uploads');
    console.log(`[DEBUG] Checking uploads directory: ${uploadsDir}`);

    try {
        const exists = await fs.access(uploadsDir).then(() => true).catch(() => false);
        console.log(`[DEBUG] Uploads directory exists: ${exists}`);

        if (exists) {
            const files = await fs.readdir(uploadsDir);
            console.log(`[DEBUG] Files in uploads directory:`, files);

            for (const file of files) {
                if (file.toLowerCase().endsWith('.pdf')) {
                    const filePath = path.join(uploadsDir, file);
                    const stat = await fs.stat(filePath);
                    console.log(`[DEBUG] ${file}: ${stat.size} bytes`);
                }
            }
        }
    } catch (error) {
        console.error(`[DEBUG] Error accessing uploads directory:`, error);
    }
}

debugStorage();