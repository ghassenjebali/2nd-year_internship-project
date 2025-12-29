import { type NextRequest, NextResponse } from "next/server"
import { vectorStore } from "@/lib/vector-store"
import { generateEmbedding } from "@/lib/embeddings"
import { aiResponseGenerator } from "@/lib/ai-response-generator"

export async function POST(request: NextRequest) {
  try {
    const { message, mode = "detailed", conversationHistory = [], imageContext } = await request.json()

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    const totalChunks = await vectorStore.getChunkCount()
    console.log("[v0] Chat API - Total chunks available:", totalChunks)

    // Generate embedding for the user's question
    const queryEmbedding = await generateEmbedding(message)
    console.log("[v0] Chat API - Generated query embedding, length:", queryEmbedding.length)

    // Search for relevant document chunks
    const relevantChunks = await vectorStore.search(queryEmbedding, 5)
    console.log("[v0] Chat API - Found relevant chunks:", relevantChunks.length)
    console.log(
      "[v0] Chat API - Chunk details:",
      relevantChunks.map((c) => ({
        id: c.id,
        source: c.metadata.source,
        contentPreview: c.content.substring(0, 100) + "...",
      })),
    )

    const responseContext = {
      documentChunks: relevantChunks,
      imageAnalysis: imageContext,
      userQuery: message,
      conversationHistory,
      responseMode: mode as "detailed" | "concise" | "educational" | "troubleshooting",
    }

    const generatedResponse = await aiResponseGenerator.generateResponse(responseContext)

    return NextResponse.json({
      response: generatedResponse.content,
      sources: generatedResponse.sources,
      confidence: generatedResponse.confidence,
      responseType: generatedResponse.responseType,
      processingTime: generatedResponse.processingTime,
      contextUsed: relevantChunks.length > 0,
      chunksUsed: relevantChunks.length,
    })
  } catch (error) {
    console.error("[v0] Error in chat API:", error)
    return NextResponse.json({ error: "Failed to generate response" }, { status: 500 })
  }
}
