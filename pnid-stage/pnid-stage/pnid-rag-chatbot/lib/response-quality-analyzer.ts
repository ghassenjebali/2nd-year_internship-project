// Response quality analysis and improvement suggestions
export interface QualityMetrics {
  technicalAccuracy: number
  completeness: number
  clarity: number
  safetyConsideration: number
  standardsCompliance: number
  overall: number
}

export interface QualityFeedback {
  metrics: QualityMetrics
  suggestions: string[]
  strengths: string[]
  warnings: string[]
}

export class ResponseQualityAnalyzer {
  analyzeResponse(response: string, query: string, context: any): QualityFeedback {
    const metrics = this.calculateMetrics(response, query, context)
    const suggestions = this.generateSuggestions(response, metrics)
    const strengths = this.identifyStrengths(response, metrics)
    const warnings = this.identifyWarnings(response, query)

    return {
      metrics,
      suggestions,
      strengths,
      warnings,
    }
  }

  private calculateMetrics(response: string, query: string, context: any): QualityMetrics {
    const technicalAccuracy = this.assessTechnicalAccuracy(response)
    const completeness = this.assessCompleteness(response, query)
    const clarity = this.assessClarity(response)
    const safetyConsideration = this.assessSafetyConsideration(response, query)
    const standardsCompliance = this.assessStandardsCompliance(response)

    const overall = (technicalAccuracy + completeness + clarity + safetyConsideration + standardsCompliance) / 5

    return {
      technicalAccuracy,
      completeness,
      clarity,
      safetyConsideration,
      standardsCompliance,
      overall,
    }
  }

  private assessTechnicalAccuracy(response: string): number {
    let score = 0.5

    // Check for technical terminology
    const technicalTerms = [
      "transmitter",
      "actuator",
      "setpoint",
      "control loop",
      "pid",
      "pressure",
      "flow",
      "level",
      "temperature",
    ]
    const termCount = technicalTerms.filter((term) => response.toLowerCase().includes(term)).length
    score += Math.min(termCount * 0.05, 0.3)

    // Check for specific values or ranges
    if (/\d+\s*(psi|bar|gpm|°[cf]|%)/i.test(response)) {
      score += 0.1
    }

    // Check for proper units
    if (/\b\d+\s*[a-z]+\b/i.test(response)) {
      score += 0.1
    }

    return Math.min(score, 1.0)
  }

  private assessCompleteness(response: string, query: string): number {
    let score = 0.5

    // Check response length appropriateness
    const queryWords = query.split(/\s+/).length
    const responseWords = response.split(/\s+/).length

    if (queryWords < 10 && responseWords > 50) score += 0.2
    if (queryWords >= 10 && responseWords > 100) score += 0.2

    // Check for structured content
    if (response.includes("•") || response.includes("-") || /\d+\./.test(response)) {
      score += 0.2
    }

    // Check for examples or explanations
    if (response.toLowerCase().includes("example") || response.toLowerCase().includes("for instance")) {
      score += 0.1
    }

    return Math.min(score, 1.0)
  }

  private assessClarity(response: string): number {
    let score = 0.5

    // Check for clear structure
    const sentences = response.split(/[.!?]+/).filter((s) => s.trim().length > 0)
    const avgSentenceLength = response.length / sentences.length

    if (avgSentenceLength < 100) score += 0.2 // Not too long sentences
    if (sentences.length > 2) score += 0.1 // Multiple sentences

    // Check for transition words
    const transitions = ["however", "therefore", "additionally", "furthermore", "in contrast"]
    if (transitions.some((t) => response.toLowerCase().includes(t))) {
      score += 0.1
    }

    // Check for definitions or explanations
    if (response.includes("means") || response.includes("refers to") || response.includes("defined as")) {
      score += 0.1
    }

    return Math.min(score, 1.0)
  }

  private assessSafetyConsideration(response: string, query: string): number {
    let score = 0.5

    const safetyKeywords = ["safety", "hazard", "risk", "caution", "warning", "emergency", "protection"]
    const queryHasSafety = safetyKeywords.some((keyword) => query.toLowerCase().includes(keyword))
    const responseHasSafety = safetyKeywords.some((keyword) => response.toLowerCase().includes(keyword))

    if (queryHasSafety && responseHasSafety) {
      score += 0.3
    } else if (!queryHasSafety && responseHasSafety) {
      score += 0.2 // Proactive safety consideration
    }

    // Check for safety-related standards
    if (/\b(SIL|SIS|HAZOP|LOPA)\b/i.test(response)) {
      score += 0.2
    }

    return Math.min(score, 1.0)
  }

  private assessStandardsCompliance(response: string): number {
    let score = 0.5

    const standards = ["ISA", "ANSI", "ISO", "API", "ASME", "NFPA", "IEC"]
    const standardCount = standards.filter((std) => response.includes(std)).length

    score += Math.min(standardCount * 0.1, 0.4)

    // Check for specific standard references
    if (/ISA-\d+/i.test(response) || /API-\d+/i.test(response)) {
      score += 0.1
    }

    return Math.min(score, 1.0)
  }

  private generateSuggestions(response: string, metrics: QualityMetrics): string[] {
    const suggestions: string[] = []

    if (metrics.technicalAccuracy < 0.7) {
      suggestions.push("Consider adding more specific technical details and terminology")
    }

    if (metrics.completeness < 0.7) {
      suggestions.push("Provide more comprehensive coverage of the topic")
    }

    if (metrics.clarity < 0.7) {
      suggestions.push("Improve response structure and use clearer explanations")
    }

    if (metrics.safetyConsideration < 0.7) {
      suggestions.push("Include relevant safety considerations and precautions")
    }

    if (metrics.standardsCompliance < 0.7) {
      suggestions.push("Reference applicable industry standards and codes")
    }

    return suggestions
  }

  private identifyStrengths(response: string, metrics: QualityMetrics): string[] {
    const strengths: string[] = []

    if (metrics.technicalAccuracy > 0.8) {
      strengths.push("Strong technical accuracy and terminology usage")
    }

    if (metrics.completeness > 0.8) {
      strengths.push("Comprehensive and thorough response")
    }

    if (metrics.clarity > 0.8) {
      strengths.push("Clear and well-structured explanation")
    }

    if (metrics.safetyConsideration > 0.8) {
      strengths.push("Excellent safety awareness and considerations")
    }

    if (metrics.standardsCompliance > 0.8) {
      strengths.push("Good reference to industry standards")
    }

    return strengths
  }

  private identifyWarnings(response: string, query: string): string[] {
    const warnings: string[] = []

    // Check for potentially dangerous advice
    if (response.toLowerCase().includes("bypass") && query.toLowerCase().includes("safety")) {
      warnings.push("Response mentions bypassing safety systems - ensure proper context")
    }

    // Check for missing safety warnings
    if (query.toLowerCase().includes("pressure") && !response.toLowerCase().includes("safety")) {
      warnings.push("Pressure-related query may require safety considerations")
    }

    return warnings
  }
}

export const qualityAnalyzer = new ResponseQualityAnalyzer()
