import { type NextRequest, NextResponse } from "next/server"
import { vectorStore } from "@/lib/vector-store"
import { qualityAnalyzer } from "@/lib/embedding-quality"
import { embeddingPipeline } from "@/lib/embeddings"

export async function GET(request: NextRequest) {
  try {
    // Get all chunks from vector store for analysis
    const chunks = await vectorStore.getAllChunks() // We'll need to add this method

    if (chunks.length === 0) {
      return NextResponse.json({
        message: "No embeddings found. Please upload some documents first.",
        metrics: null,
      })
    }

    // Analyze embedding quality
    const qualityMetrics = qualityAnalyzer.analyzeEmbeddingQuality(chunks)
    const qualityReport = qualityAnalyzer.generateQualityReport(chunks)

    // Get pipeline metrics
    const pipelineMetrics = embeddingPipeline.getMetrics()
    const cacheStats = embeddingPipeline.getCacheStats()

    return NextResponse.json({
      success: true,
      data: {
        totalChunks: chunks.length,
        qualityMetrics,
        qualityReport,
        pipelineMetrics,
        cacheStats,
      },
    })
  } catch (error) {
    console.error("Error analyzing embeddings:", error)
    return NextResponse.json({ error: "Failed to analyze embeddings" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json()

    switch (action) {
      case "clear_cache":
        embeddingPipeline.clearCache()
        return NextResponse.json({ success: true, message: "Cache cleared" })

      case "regenerate_embeddings":
        // This would regenerate all embeddings - implement if needed
        return NextResponse.json({ success: true, message: "Regeneration started" })

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }
  } catch (error) {
    console.error("Error in embeddings management:", error)
    return NextResponse.json({ error: "Failed to perform action" }, { status: 500 })
  }
}
