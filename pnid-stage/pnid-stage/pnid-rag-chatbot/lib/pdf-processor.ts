import pdfParse from 'pdf-parse';

export interface ProcessedDocument {
  filename: string
  content: string
  metadata: {
    pageCount: number
    fileSize: number
    processedAt: Date
  }
}

export interface TextChunk {
  content: string
  metadata: {
    source: string
    page?: number
    chunkIndex: number
    startChar: number
    endChar: number
  }
}

export class PDFProcessor {
  async extractTextFromPDF(buffer: Buffer, filename: string): Promise<ProcessedDocument> {
    try {
      const pdf = await pdfParse(buffer);
      const extractedText = pdf.text;

      return {
        filename,
        content: extractedText,
        metadata: {
          pageCount: pdf.numpages,
          fileSize: buffer.length,
          processedAt: new Date(),
        },
      }
    } catch (error) {
      console.error(`Error extracting text from ${filename}:`, error)
      throw new Error(`Failed to extract text from PDF: ${filename}`)
    }
  }

  splitIntoChunks(document: ProcessedDocument, chunkSize = 800, overlap = 100): TextChunk[] {
    const { content, filename } = document
    const chunks: TextChunk[] = []

    // Split by sentences first to maintain context
    const sentences = content.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0)

    let currentChunk = ""
    let currentStartChar = 0
    let chunkIndex = 0

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i]
      const potentialChunk = currentChunk + (currentChunk ? " " : "") + sentence

      if (potentialChunk.length > chunkSize && currentChunk.length > 0) {
        // Create chunk
        chunks.push({
          content: currentChunk.trim(),
          metadata: {
            source: filename,
            chunkIndex,
            startChar: currentStartChar,
            endChar: currentStartChar + currentChunk.length,
          },
        })

        // Start new chunk with overlap
        const overlapText = this.getOverlapText(currentChunk, overlap)
        currentChunk = overlapText + sentence
        currentStartChar += currentChunk.length - overlapText.length
        chunkIndex++
      } else {
        currentChunk = potentialChunk
      }
    }

    // Add final chunk if it has content
    if (currentChunk.trim().length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        metadata: {
          source: filename,
          chunkIndex,
          startChar: currentStartChar,
          endChar: currentStartChar + currentChunk.length,
        },
      })
    }

    return chunks
  }

  private getOverlapText(text: string, overlapSize: number): string {
    if (text.length <= overlapSize) return text

    // Try to find a good breaking point (end of sentence)
    const lastPart = text.slice(-overlapSize)
    const sentenceEnd = lastPart.lastIndexOf(".")

    if (sentenceEnd > overlapSize / 2) {
      return lastPart.slice(sentenceEnd + 1).trim() + " "
    }

    return lastPart + " "
  }

  validatePDFFile(file: File): { isValid: boolean; error?: string } {
    if (!file) {
      return { isValid: false, error: "No file provided" }
    }

    if (file.type !== "application/pdf") {
      return { isValid: false, error: "File must be a PDF" }
    }

    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return { isValid: false, error: "File size must be less than 10MB" }
    }

    return { isValid: true }
  }
}

export const pdfProcessor = new PDFProcessor()

