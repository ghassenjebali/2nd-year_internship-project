import fs from 'fs/promises';
import path from 'path';
import { vectorStore, DocumentChunk } from './vector-store';
import pdfParse from 'pdf-parse';
import crypto from 'crypto';

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

export async function loadExistingPDFs() {
    const files = await fs.readdir(UPLOADS_DIR);

    for (const file of files) {
        if (!file.endsWith('.pdf')) continue;

        const filePath = path.join(UPLOADS_DIR, file);
        const data = await fs.readFile(filePath);
        const pdf = await pdfParse(data);
        const text = pdf.text;

        // Simple chunking by paragraphs or fixed size
        const paragraphs = text.split(/\n\n+/);
        const chunks: DocumentChunk[] = paragraphs.map((para, index) => ({
            id: crypto.randomUUID(),
            content: para,
            embedding: Array(384).fill(Math.random()), // replace with real embedding
            metadata: { source: file, chunkIndex: index },
        }));

        // Pass source as the second argument
        await vectorStore.addChunks(chunks, file);
        console.log(`[v0] Added ${chunks.length} chunks from ${file}`);
    }

    console.log(`[v0] Finished loading all PDFs.`);
}
