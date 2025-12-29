import { promises as fs } from "fs";
import path from "path";

export interface DocumentChunk {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    source: string;
    page?: number;
    chunkIndex: number;
  };
}

export class VectorStore {
  private chunks: DocumentChunk[] = [];
  // 🔧 Point to the shared data directory
  private readonly STORAGE_DIR = path.join("C:", "Users", "oumaima", "pnid-stage", "rag_backend", "data");
  private readonly DOCUMENTS_DIR = path.join(this.STORAGE_DIR, "documents");
  private initialized = false;
  private initializationPromise: Promise<void> | null = null;

  constructor() {
    const INSTANCE_ID = Math.random().toString(36).substring(7);
    console.log(`[v0] VectorStore instance created with ID: ${INSTANCE_ID}`);
    console.log(`[v0] Using shared storage directory: ${this.STORAGE_DIR}`);
  }

  async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initializationPromise) {
      await this.initializationPromise;
      return;
    }
    this.initializationPromise = this.initializeStorage();
    await this.initializationPromise;
    this.initialized = true;
  }

  private async initializeStorage(): Promise<void> {
    try {
      await fs.mkdir(this.STORAGE_DIR, { recursive: true });
      await fs.mkdir(this.DOCUMENTS_DIR, { recursive: true });
      await this.loadAllDocumentChunks();
    } catch (error) {
      console.error("[v0] Storage initialization error:", error);
    }
  }

  private async loadAllDocumentChunks(): Promise<void> {
    try {
      console.log(`[v0] Loading chunks from: ${this.STORAGE_DIR}`);
      const files = await fs.readdir(this.STORAGE_DIR);
      let totalLoaded = 0;

      for (const file of files) {
        if (file.endsWith("-chunks.json")) {
          console.log(`[v0] Found chunk file: ${file}`);
          const data = await fs.readFile(path.join(this.STORAGE_DIR, file), "utf-8");
          const chunks: DocumentChunk[] = JSON.parse(data);
          this.chunks.push(...chunks);
          console.log(`[v0] Loaded ${chunks.length} chunks from ${file}`);
          totalLoaded += chunks.length;
        }
      }
      console.log(`[v0] Total chunks loaded: ${totalLoaded}`);
    } catch (error) {
      console.error("[v0] Error loading chunks:", error);
      this.chunks = [];
    }
  }

  private async saveChunksToFile(source: string): Promise<void> {
    try {
      if (!source) return;
      const filePath = path.join(this.STORAGE_DIR, `${source}-chunks.json`);
      const docChunks = this.chunks.filter(c => c.metadata.source === source);
      await fs.writeFile(filePath, JSON.stringify(docChunks, null, 2));
      console.log(`[v0] Saved ${docChunks.length} chunks for ${source}`);
    } catch (error) {
      console.error("[v0] Error saving chunks:", error);
    }
  }

  async addChunks(chunks: DocumentChunk[], source: string): Promise<void> {
    if (!source) throw new Error("Source is required to add chunks.");
    await this.ensureInitialized();
    this.chunks.push(...chunks);
    await this.saveChunksToFile(source);
  }

  async search(queryEmbedding: number[], limit = 5): Promise<DocumentChunk[]> {
    await this.ensureInitialized();
    const similarities = this.chunks.map(chunk => ({
      chunk,
      similarity: this.cosineSimilarity(queryEmbedding, chunk.embedding),
    }));
    return similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)
        .map(item => item.chunk);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] ** 2;
      normB += b[i] ** 2;
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  async getChunkCount(): Promise<number> {
    await this.ensureInitialized();
    return this.chunks.length;
  }

  async getAllChunks(): Promise<DocumentChunk[]> {
    await this.ensureInitialized();
    return [...this.chunks];
  }

  getChunksBySource(source: string): DocumentChunk[] {
    return this.chunks.filter(c => c.metadata.source === source);
  }

  async removeChunksBySource(source: string): Promise<void> {
    await this.ensureInitialized();
    this.chunks = this.chunks.filter(c => c.metadata.source !== source);
    try {
      const filePath = path.join(this.STORAGE_DIR, `${source}-chunks.json`);
      await fs.unlink(filePath);
      console.log(`[v0] Removed chunks file for ${source}`);
    } catch {
      console.log("[v0] Document file not found or already deleted");
    }
  }

  async saveDocumentContent(filename: string, content: string): Promise<void> {
    const documentPath = path.join(this.DOCUMENTS_DIR, `${filename}.txt`);
    try {
      await fs.writeFile(documentPath, content, "utf-8");
      console.log(`[v0] Saved document content for ${filename}`);
    } catch (error) {
      console.error("[v0] Error saving document content:", error);
    }
  }

  async getDocumentContent(filename: string): Promise<string | null> {
    const documentPath = path.join(this.DOCUMENTS_DIR, `${filename}.txt`);
    try {
      return await fs.readFile(documentPath, "utf-8");
    } catch {
      return null;
    }
  }

  async clearAll(): Promise<void> {
    await this.ensureInitialized();
    this.chunks = [];
    try {
      const files = await fs.readdir(this.STORAGE_DIR);
      await Promise.all(
          files.filter(f => f.endsWith("-chunks.json")).map(f => fs.unlink(path.join(this.STORAGE_DIR, f)))
      );
      console.log("[v0] Cleared all chunk files");
    } catch {
      console.log("[v0] Error clearing document files");
    }
  }

  async getStorageStats(): Promise<{ totalChunks: number; totalSize: number; sources: string[] }> {
    await this.ensureInitialized();
    const sources = [...new Set(this.chunks.map(c => c.metadata.source))];
    const totalSize = this.chunks.reduce((sum, chunk) => sum + chunk.content.length, 0);
    return { totalChunks: this.chunks.length, totalSize, sources };
  }
}

// Global instance
export const vectorStore = new VectorStore();