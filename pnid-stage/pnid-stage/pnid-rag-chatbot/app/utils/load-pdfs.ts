import fs from "fs/promises";
import path from "path";
import pdfParse from "pdf-parse";
import { vectorStore, DocumentChunk } from "../../lib/vector-store"; // adjust path

const UPLOADS_DIR = '../../../upload';
const CHUNK_SIZE = 500; // number of characters per chunk

// Simple placeholder embedding function
async function generateEmbedding(text: string): Promise<number[]> {
    return Array(384).fill(Math.random());
}

export async function loadExistingPDFs() {
    const files = await fs.readdir(UPLOADS_DIR);
    for (const file of files) {
        if (file.endsWith(".pdf")) {
            const filePath = path.join(UPLOADS_DIR, file);
            const dataBuffer = await fs.readFile(filePath);
            const pdfData = await pdfParse(dataBuffer);
            const text = pdfData.text;
            const chunks: DocumentChunk[] = [];

            for (let i = 0; i < text.length; i += CHUNK_SIZE) {
                const content = text.slice(i, i + CHUNK_SIZE);
                const embedding = await generateEmbedding(content);
                chunks.push({
                    id: `${file}-${i}`,
                    content,
                    embedding,
                    metadata: {
                        source: file,
                        chunkIndex: i / CHUNK_SIZE,
                    },
                });
            }

            // Pass the source (file) as the second argument
            await vectorStore.addChunks(chunks, file);
            await vectorStore.saveDocumentContent(file, text);
            console.log(`[v0] Loaded ${chunks.length} chunks for ${file}`);
        }
    }
}
