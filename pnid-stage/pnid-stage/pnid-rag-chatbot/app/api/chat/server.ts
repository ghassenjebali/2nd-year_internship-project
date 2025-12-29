import fs from "fs/promises";
import path from "path";
import pdfParse from "pdf-parse";
import { vectorStore, DocumentChunk } from '../../../lib/vector-store';

const UPLOADS_DIR = path.join(process.cwd(), "uploads");
const CHUNK_SIZE = 500; // characters per chunk

async function generateEmbedding(text: string): Promise<number[]> {
    return Array(384).fill(Math.random());
}

export async function loadExistingPDFs() {
    const files = await fs.readdir(UPLOADS_DIR);

    for (const file of files) {
        if (!file.toLowerCase().endsWith(".pdf")) continue;

        const filePath = path.join(UPLOADS_DIR, file);
        const data = await fs.readFile(filePath);
        const pdf = await pdfParse(data);
        const text = pdf.text;

        const chunks: DocumentChunk[] = [];
        for (let i = 0; i < text.length; i += CHUNK_SIZE) {
            const content = text.slice(i, i + CHUNK_SIZE);
            const embedding = await generateEmbedding(content);

            chunks.push({
                id: `${file}-${i}`,
                content,
                embedding,
                metadata: { source: file, chunkIndex: i / CHUNK_SIZE },
            });
        }

        // ⚠️ Pass the filename as source!
        await vectorStore.addChunks(chunks, file);
        await vectorStore.saveDocumentContent(file, text);

        console.log(`[v0] Loaded ${chunks.length} chunks from ${file}`);
    }

    console.log("[v0] Finished loading all PDFs into memory.");
}
