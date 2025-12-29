// Embedding quality assessment and optimization utilities
import type { DocumentChunk } from "./vector-store"

export interface QualityMetrics {
  averageSimilarity: number
  diversityScore: number
  clusteringCoefficient: number
  semanticCoherence: number
}

export class EmbeddingQualityAnalyzer {
  analyzeEmbeddingQuality(chunks: DocumentChunk[]): QualityMetrics {
    if (chunks.length < 2) {
      return {
        averageSimilarity: 0,
        diversityScore: 0,
        clusteringCoefficient: 0,
        semanticCoherence: 0,
      }
    }

    const similarities = this.calculatePairwiseSimilarities(chunks)
    const averageSimilarity = similarities.reduce((sum, sim) => sum + sim, 0) / similarities.length

    return {
      averageSimilarity,
      diversityScore: this.calculateDiversityScore(similarities),
      clusteringCoefficient: this.calculateClusteringCoefficient(chunks),
      semanticCoherence: this.calculateSemanticCoherence(chunks),
    }
  }

  private calculatePairwiseSimilarities(chunks: DocumentChunk[]): number[] {
    const similarities: number[] = []

    for (let i = 0; i < chunks.length; i++) {
      for (let j = i + 1; j < chunks.length; j++) {
        const similarity = this.cosineSimilarity(chunks[i].embedding, chunks[j].embedding)
        similarities.push(similarity)
      }
    }

    return similarities
  }

  private calculateDiversityScore(similarities: number[]): number {
    if (similarities.length === 0) return 0

    // Higher diversity means lower average similarity
    const avgSimilarity = similarities.reduce((sum, sim) => sum + sim, 0) / similarities.length
    return 1 - avgSimilarity
  }

  private calculateClusteringCoefficient(chunks: DocumentChunk[]): number {
    // Simplified clustering coefficient based on high-similarity connections
    const threshold = 0.7
    let connections = 0
    let possibleConnections = 0

    for (let i = 0; i < chunks.length; i++) {
      for (let j = i + 1; j < chunks.length; j++) {
        possibleConnections++
        const similarity = this.cosineSimilarity(chunks[i].embedding, chunks[j].embedding)
        if (similarity > threshold) {
          connections++
        }
      }
    }

    return possibleConnections > 0 ? connections / possibleConnections : 0
  }

  private calculateSemanticCoherence(chunks: DocumentChunk[]): number {
    // Measure how well chunks from the same document cluster together
    const documentGroups: { [source: string]: DocumentChunk[] } = {}

    chunks.forEach((chunk) => {
      const source = chunk.metadata.source
      if (!documentGroups[source]) {
        documentGroups[source] = []
      }
      documentGroups[source].push(chunk)
    })

    let totalCoherence = 0
    let documentCount = 0

    Object.values(documentGroups).forEach((group) => {
      if (group.length > 1) {
        const intraDocSimilarities = this.calculatePairwiseSimilarities(group)
        const avgIntraDocSimilarity =
          intraDocSimilarities.reduce((sum, sim) => sum + sim, 0) / intraDocSimilarities.length
        totalCoherence += avgIntraDocSimilarity
        documentCount++
      }
    })

    return documentCount > 0 ? totalCoherence / documentCount : 0
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  generateQualityReport(chunks: DocumentChunk[]): string {
    const metrics = this.analyzeEmbeddingQuality(chunks)

    return `
Embedding Quality Report
========================
Total Chunks: ${chunks.length}
Average Similarity: ${metrics.averageSimilarity.toFixed(3)}
Diversity Score: ${metrics.diversityScore.toFixed(3)}
Clustering Coefficient: ${metrics.clusteringCoefficient.toFixed(3)}
Semantic Coherence: ${metrics.semanticCoherence.toFixed(3)}

Recommendations:
${this.generateRecommendations(metrics)}
    `.trim()
  }

  private generateRecommendations(metrics: QualityMetrics): string {
    const recommendations: string[] = []

    if (metrics.averageSimilarity > 0.9) {
      recommendations.push("- Consider increasing chunk diversity or reducing chunk overlap")
    }

    if (metrics.diversityScore < 0.3) {
      recommendations.push("- Embeddings may be too similar; consider improving text preprocessing")
    }

    if (metrics.semanticCoherence < 0.5) {
      recommendations.push("- Document chunks may not be semantically coherent; review chunking strategy")
    }

    if (metrics.clusteringCoefficient < 0.2) {
      recommendations.push("- Consider adjusting embedding dimensions or improving feature extraction")
    }

    return recommendations.length > 0
      ? recommendations.join("\n")
      : "- Embedding quality appears to be within acceptable ranges"
  }
}

export const qualityAnalyzer = new EmbeddingQualityAnalyzer()
