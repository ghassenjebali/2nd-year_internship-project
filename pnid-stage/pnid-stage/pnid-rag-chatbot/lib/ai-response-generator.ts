// Advanced AI response generation with P&ID specialization
import { groq } from "@ai-sdk/groq"
import { generateText, streamText } from "ai"
import type { DocumentChunk } from "./vector-store"

export interface ResponseContext {
  documentChunks: DocumentChunk[]
  imageAnalysis?: any
  userQuery: string
  conversationHistory?: Message[]
  responseMode: "detailed" | "concise" | "educational" | "troubleshooting"
}

export interface Message {
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

export interface GeneratedResponse {
  content: string
  confidence: number
  sources: Array<{
    source: string
    relevance: number
    excerpt: string
  }>
  responseType: "informational" | "procedural" | "diagnostic" | "safety"
  processingTime: number
}

export class AIResponseGenerator {
  private readonly models = {
    primary: "llama-3.1-8b-instant",
    fallback: "llama-3.1-8b-instant",
  }

  async generateResponse(context: ResponseContext): Promise<GeneratedResponse> {
    const startTime = Date.now()

    try {
      const systemPrompt = this.buildSystemPrompt(context)
      const userPrompt = this.buildUserPrompt(context)

      const { text } = await generateText({
        model: groq(this.models.primary),
        messages: [
          { role: "system", content: systemPrompt },
          ...this.formatConversationHistory(context.conversationHistory || []),
          { role: "user", content: userPrompt },
        ],
        temperature: this.getTemperatureForMode(context.responseMode),
      })

      const processingTime = Date.now() - startTime

      return {
        content: text,
        confidence: this.assessResponseConfidence(text, context),
        sources: this.extractSourceReferences(context.documentChunks),
        responseType: this.classifyResponseType(context.userQuery),
        processingTime,
      }
    } catch (error) {
      console.error("Error generating AI response:", error)
      throw new Error("Failed to generate response")
    }
  }

  async generateStreamingResponse(context: ResponseContext) {
    const systemPrompt = this.buildSystemPrompt(context)
    const userPrompt = this.buildUserPrompt(context)

    return streamText({
      model: groq(this.models.primary),
      messages: [
        { role: "system", content: systemPrompt },
        ...this.formatConversationHistory(context.conversationHistory || []),
        { role: "user", content: userPrompt },
      ],
      temperature: this.getTemperatureForMode(context.responseMode),
    })
  }

  private buildSystemPrompt(context: ResponseContext): string {
    const basePrompt = `You are an expert P&ID (Piping and Instrumentation Diagram) consultant with deep knowledge of:

CORE EXPERTISE:
• ISA, ANSI, and ISO instrumentation standards and symbols
• Process control systems and instrumentation design
• Safety instrumented systems (SIS) and functional safety
• Piping design, specifications, and material selection
• Process equipment symbols and representations
• Control loop design and tuning principles
• HAZOP analysis and process safety management
• Industry codes and standards (API, ASME, NFPA)

RESPONSE GUIDELINES:
• Prioritize safety considerations in all recommendations
• Reference specific standards and codes when applicable
• Provide practical, actionable guidance
• Explain technical concepts clearly for different skill levels
• Include relevant calculations or sizing criteria when appropriate
• Highlight potential hazards or safety concerns
• Suggest best practices and industry standards`

    const modeSpecificPrompt = this.getModeSpecificPrompt(context.responseMode)
    const contextPrompt = this.buildContextPrompt(context)

    return `${basePrompt}\n\n${modeSpecificPrompt}\n\n${contextPrompt}`
  }

  private getModeSpecificPrompt(mode: string): string {
    switch (mode) {
      case "detailed":
        return `DETAILED MODE: Provide comprehensive explanations with technical depth, including:
• Step-by-step procedures where applicable
• Multiple solution approaches
• Relevant calculations and sizing criteria
• Code references and compliance requirements
• Potential alternatives and trade-offs`

      case "concise":
        return `CONCISE MODE: Provide direct, focused answers that:
• Get straight to the point
• Include only essential information
• Use bullet points for clarity
• Avoid unnecessary elaboration`

      case "educational":
        return `EDUCATIONAL MODE: Structure responses for learning, including:
• Clear explanations of fundamental concepts
• Progressive complexity from basic to advanced
• Real-world examples and applications
• Common mistakes to avoid
• Additional learning resources or references`

      case "troubleshooting":
        return `TROUBLESHOOTING MODE: Focus on problem-solving approach:
• Systematic diagnostic procedures
• Root cause analysis methodology
• Step-by-step troubleshooting steps
• Safety precautions during troubleshooting
• When to escalate or seek additional expertise`

      default:
        return "Provide balanced, informative responses appropriate for the question complexity."
    }
  }

  private buildContextPrompt(context: ResponseContext): string {
    let prompt = ""

    if (context.documentChunks.length > 0) {
      const contextText = context.documentChunks
        .map((chunk, index) => `[Document ${index + 1}: ${chunk.metadata.source}]\n${chunk.content}`)
        .join("\n\n")

      prompt += `DOCUMENT CONTEXT:\nUse the following information from uploaded P&ID documents to inform your response:\n\n${contextText}\n\n`
    }

    if (context.imageAnalysis) {
      prompt += `IMAGE ANALYSIS CONTEXT:\nThe user has uploaded a P&ID diagram with the following analysis:\n`
      prompt += `- Detected Elements: ${context.imageAnalysis.detectedElements?.length || 0} items\n`
      prompt += `- Summary: ${context.imageAnalysis.summary || "No summary available"}\n`
      prompt += `- Extracted Text: ${context.imageAnalysis.textExtraction || "No text extracted"}\n\n`
    }

    prompt += `IMPORTANT: Base your response primarily on the provided context, but supplement with general P&ID knowledge when the context is insufficient. Always indicate when you're drawing from general knowledge vs. the provided documents.`

    return prompt
  }

  private buildUserPrompt(context: ResponseContext): string {
    return context.userQuery
  }

  private formatConversationHistory(history: Message[]): Array<{ role: "user" | "assistant"; content: string }> {
    // Include last 4 messages for context (2 exchanges)
    return history.slice(-4).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }))
  }

  private getTemperatureForMode(mode: string): number {
    switch (mode) {
      case "detailed":
        return 0.2 // More deterministic for technical accuracy
      case "concise":
        return 0.1 // Very deterministic for focused responses
      case "educational":
        return 0.4 // Slightly more creative for explanations
      case "troubleshooting":
        return 0.2 // Systematic and methodical
      default:
        return 0.3
    }
  }

  private assessResponseConfidence(response: string, context: ResponseContext): number {
    let confidence = 0.5 // Base confidence

    // Increase confidence based on context availability
    if (context.documentChunks.length > 0) {
      confidence += 0.3
    }

    if (context.imageAnalysis) {
      confidence += 0.2
    }

    // Assess response quality indicators
    const hasSpecificReferences = /\b(ISA|ANSI|ISO|API|ASME)\b/i.test(response)
    const hasTechnicalTerms = /\b(transmitter|valve|pressure|flow|level|temperature)\b/i.test(response)
    const hasStructuredContent = response.includes("•") || response.includes("-") || response.includes("1.")

    if (hasSpecificReferences) confidence += 0.1
    if (hasTechnicalTerms) confidence += 0.1
    if (hasStructuredContent) confidence += 0.05

    return Math.min(confidence, 0.95) // Cap at 95%
  }

  private extractSourceReferences(chunks: DocumentChunk[]) {
    return chunks.map((chunk, index) => ({
      source: chunk.metadata.source,
      relevance: 0.9 - index * 0.1, // Simulate relevance scoring
      excerpt: chunk.content.substring(0, 150) + (chunk.content.length > 150 ? "..." : ""),
    }))
  }

  private classifyResponseType(query: string): "informational" | "procedural" | "diagnostic" | "safety" {
    const lowerQuery = query.toLowerCase()

    if (lowerQuery.includes("how to") || lowerQuery.includes("procedure") || lowerQuery.includes("steps")) {
      return "procedural"
    }

    if (
      lowerQuery.includes("problem") ||
      lowerQuery.includes("troubleshoot") ||
      lowerQuery.includes("not working") ||
      lowerQuery.includes("error")
    ) {
      return "diagnostic"
    }

    if (
      lowerQuery.includes("safety") ||
      lowerQuery.includes("hazard") ||
      lowerQuery.includes("risk") ||
      lowerQuery.includes("emergency")
    ) {
      return "safety"
    }

    return "informational"
  }
}

export const aiResponseGenerator = new AIResponseGenerator()
