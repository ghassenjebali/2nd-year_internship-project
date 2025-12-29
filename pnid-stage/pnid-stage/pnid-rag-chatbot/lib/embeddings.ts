// Enhanced embedding pipeline with caching and batch processing
interface EmbeddingCache {
  [key: string]: {
    embedding: number[]
    timestamp: Date
    hitCount: number
  }
}

interface EmbeddingMetrics {
  totalEmbeddings: number
  cacheHits: number
  cacheMisses: number
  averageProcessingTime: number
  batchProcessingTimes: number[]
}

export class EmbeddingPipeline {
  private cache: EmbeddingCache = {}
  private metrics: EmbeddingMetrics = {
    totalEmbeddings: 0,
    cacheHits: 0,
    cacheMisses: 0,
    averageProcessingTime: 0,
    batchProcessingTimes: [],
  }
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000 // 24 hours
  private readonly MAX_CACHE_SIZE = 1000

  async generateEmbedding(text: string): Promise<number[]> {
    const startTime = Date.now()

    // Check cache first
    const cacheKey = this.getCacheKey(text)
    const cached = this.getFromCache(cacheKey)

    if (cached) {
      this.metrics.cacheHits++
      cached.hitCount++
      return cached.embedding
    }

    this.metrics.cacheMisses++

    try {
      const embedding = await this.createAdvancedEmbedding(text)

      // Cache the result
      this.addToCache(cacheKey, embedding)

      // Update metrics
      const processingTime = Date.now() - startTime
      this.updateMetrics(processingTime)

      return embedding
    } catch (error) {
      console.error("Error generating embedding:", error)
      throw error
    }
  }

  async generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
    const startTime = Date.now()

    // Process in batches to avoid memory issues
    const batchSize = 10
    const results: number[][] = []

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize)
      const batchResults = await Promise.all(batch.map((text) => this.generateEmbedding(text)))
      results.push(...batchResults)
    }

    const processingTime = Date.now() - startTime
    this.metrics.batchProcessingTimes.push(processingTime)

    return results
  }

  private async createAdvancedEmbedding(text: string): Promise<number[]> {
    const preprocessedText = this.preprocessText(text)
    const embedding = new Array(384).fill(0)

    // Extract P&ID specific features
    const pnidFeatures = this.extractPnidFeatures(preprocessedText)
    const technicalTerms = this.extractTechnicalTerms(preprocessedText)
    const semanticFeatures = this.extractSemanticFeatures(preprocessedText)

    // Combine different feature types
    this.combineFeatures(embedding, pnidFeatures, 0, 128)
    this.combineFeatures(embedding, technicalTerms, 128, 256)
    this.combineFeatures(embedding, semanticFeatures, 256, 384)

    // Normalize the embedding
    return this.normalizeEmbedding(embedding)
  }

  private preprocessText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, " ") // Keep alphanumeric, spaces, and hyphens
      .replace(/\s+/g, " ")
      .trim()
  }

  private extractPnidFeatures(text: string): number[] {
    const features = new Array(128).fill(0)

    // P&ID specific terms and their weights
    const pnidTerms = {
      // Instruments
      "flow transmitter": 10,
      ft: 8,
      "pressure transmitter": 10,
      pt: 8,
      "temperature transmitter": 10,
      tt: 8,
      "level transmitter": 10,
      lt: 8,
      "control valve": 12,
      "safety valve": 12,
      "relief valve": 12,

      // Equipment
      "heat exchanger": 10,
      pump: 8,
      compressor: 8,
      vessel: 6,
      tank: 6,
      reactor: 8,
      separator: 8,
      filter: 6,

      // Piping
      piping: 8,
      pipeline: 8,
      pipe: 6,
      line: 4,
      flange: 6,
      fitting: 6,
      elbow: 4,
      tee: 4,

      // Control
      pid: 12,
      "control loop": 10,
      setpoint: 8,
      feedback: 8,
      cascade: 8,
      interlock: 10,
      alarm: 8,
      trip: 8,

      // Safety
      safety: 12,
      emergency: 10,
      shutdown: 10,
      esd: 10,
      sis: 10,
      sil: 10,
      hazop: 8,
      risk: 6,

      // Standards
      isa: 10,
      ansi: 8,
      iso: 8,
      api: 8,
      asme: 8,
    }

    Object.entries(pnidTerms).forEach(([term, weight], index) => {
      if (index < features.length) {
        const count = (text.match(new RegExp(term, "g")) || []).length
        features[index] = count * weight
      }
    })

    return features
  }

  private extractTechnicalTerms(text: string): number[] {
    const features = new Array(128).fill(0)

    // Technical patterns
    const patterns = [
      /\b\d+\s*(bar|psi|kpa|mpa)\b/g, // Pressure units
      /\b\d+\s*(°c|°f|k)\b/g, // Temperature units
      /\b\d+\s*(m³\/h|gpm|lpm|kg\/h)\b/g, // Flow units
      /\b[a-z]{1,3}-\d{3,4}[a-z]?\b/g, // Equipment tags
      /\b\d+"\s*class\s*\d+\b/g, // Pipe specifications
      /\bdn\d+\b/g, // Nominal diameter
    ]

    patterns.forEach((pattern, index) => {
      if (index < features.length) {
        const matches = text.match(pattern) || []
        features[index] = matches.length * 5
      }
    })

    return features
  }

  private extractSemanticFeatures(text: string): number[] {
    const features = new Array(128).fill(0)

    // Word frequency and position-based features
    const words = text.split(/\s+/).filter((word) => word.length > 2)
    const wordFreq: { [key: string]: number } = {}

    words.forEach((word) => {
      wordFreq[word] = (wordFreq[word] || 0) + 1
    })

    // Convert to features using hash-based distribution
    Object.entries(wordFreq).forEach(([word, freq]) => {
      const hash = this.simpleHash(word)
      const index = Math.abs(hash) % features.length
      features[index] += freq / words.length
    })

    return features
  }

  private combineFeatures(embedding: number[], features: number[], start: number, end: number): void {
    const length = end - start
    for (let i = 0; i < length && i < features.length; i++) {
      embedding[start + i] = features[i]
    }
  }

  private normalizeEmbedding(embedding: number[]): number[] {
    const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
    return embedding.map((val) => (norm > 0 ? val / norm : 0))
  }

  private getCacheKey(text: string): string {
    return this.simpleHash(text).toString()
  }

  private getFromCache(key: string): EmbeddingCache[string] | null {
    const cached = this.cache[key]
    if (!cached) return null

    // Check if cache entry is still valid
    const now = new Date()
    if (now.getTime() - cached.timestamp.getTime() > this.CACHE_TTL) {
      delete this.cache[key]
      return null
    }

    return cached
  }

  private addToCache(key: string, embedding: number[]): void {
    // Clean cache if it's getting too large
    if (Object.keys(this.cache).length >= this.MAX_CACHE_SIZE) {
      this.cleanCache()
    }

    this.cache[key] = {
      embedding: [...embedding], // Create a copy
      timestamp: new Date(),
      hitCount: 0,
    }
  }

  private cleanCache(): void {
    // Remove oldest entries (simple LRU-like cleanup)
    const entries = Object.entries(this.cache)
    entries.sort((a, b) => a[1].timestamp.getTime() - b[1].timestamp.getTime())

    // Remove oldest 20% of entries
    const toRemove = Math.floor(entries.length * 0.2)
    for (let i = 0; i < toRemove; i++) {
      delete this.cache[entries[i][0]]
    }
  }

  private updateMetrics(processingTime: number): void {
    this.metrics.totalEmbeddings++

    // Update average processing time
    const total = this.metrics.averageProcessingTime * (this.metrics.totalEmbeddings - 1) + processingTime
    this.metrics.averageProcessingTime = total / this.metrics.totalEmbeddings
  }

  private simpleHash(str: string): number {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return hash
  }

  // Public methods for monitoring and management
  getMetrics(): EmbeddingMetrics {
    return { ...this.metrics }
  }

  getCacheStats(): { size: number; hitRate: number } {
    const total = this.metrics.cacheHits + this.metrics.cacheMisses
    return {
      size: Object.keys(this.cache).length,
      hitRate: total > 0 ? this.metrics.cacheHits / total : 0,
    }
  }

  clearCache(): void {
    this.cache = {}
  }

  async optimizedEmbedding(text: string): Promise<number[]> {
    return this.generateEmbedding(text)
  }
}

// Global embedding pipeline instance
export const embeddingPipeline = new EmbeddingPipeline()

export async function generateEmbedding(text: string): Promise<number[]> {
  return embeddingPipeline.generateEmbedding(text)
}

export async function generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
  return embeddingPipeline.generateBatchEmbeddings(texts)
}
