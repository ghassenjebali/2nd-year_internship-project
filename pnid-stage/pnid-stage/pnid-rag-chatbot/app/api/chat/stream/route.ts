import type { NextRequest } from "next/server"
import { vectorStore } from "@/lib/vector-store"
import { generateEmbedding } from "@/lib/embeddings"
import { aiResponseGenerator } from "@/lib/ai-response-generator"

export async function POST(request: NextRequest) {
  try {
    const { message, mode = "detailed", conversationHistory = [], imageContext } = await request.json()

    if (!message) {
      return new Response("Message is required", { status: 400 })
    }

    // Generate embedding for the user's question
    const queryEmbedding = await generateEmbedding(message)

    // Search for relevant document chunks
    const relevantChunks = await vectorStore.search(queryEmbedding, 5)

    // Prepare response context
    const responseContext = {
      documentChunks: relevantChunks,
      imageAnalysis: imageContext,
      userQuery: message,
      conversationHistory,
      responseMode: mode as "detailed" | "concise" | "educational" | "troubleshooting",
    }

    // Generate streaming response
    const result = await aiResponseGenerator.generateStreamingResponse(responseContext)

    return result.toTextStreamResponse()
  } catch (error) {
    console.error("Error in streaming chat API:", error)
    return new Response("Failed to generate response", { status: 500 })
  }
}
