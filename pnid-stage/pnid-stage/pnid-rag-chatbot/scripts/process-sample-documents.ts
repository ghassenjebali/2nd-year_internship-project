// Script to process sample P&ID documents for testing
import { pdfProcessor } from "../lib/pdf-processor";
import { vectorStore } from "../lib/vector-store";
import { generateEmbedding } from "../lib/embeddings";

async function processSampleDocuments() {
  console.log("Processing sample P&ID documents...");

  // Sample P&ID content for testing
  const sampleDocuments = [
    {
      filename: "pnid-symbols-guide.pdf",
      content: `
      P&ID Symbol Reference Guide
      
      INSTRUMENTATION SYMBOLS:
      - FT: Flow Transmitter - Measures flow rate in pipes
      - PT: Pressure Transmitter - Measures pressure in vessels and lines
      - TT: Temperature Transmitter - Measures temperature
      - LT: Level Transmitter - Measures liquid level in tanks
      - AT: Analysis Transmitter - Measures composition or quality
      
      CONTROL VALVE SYMBOLS:
      - Globe valve with actuator for flow control
      - Ball valve for on/off service
      - Butterfly valve for large diameter applications
      - Check valve to prevent backflow
      
      EQUIPMENT SYMBOLS:
      - Centrifugal pump: Circle with curved impeller lines
      - Heat exchanger: Rectangle with internal tube bundle
      - Vessel: Rectangle or circle depending on orientation
      - Compressor: Circle with compression indication
      `,
    },
    {
      filename: "process-control-standards.pdf",
      content: `
      Process Control Standards and Best Practices
      
      CONTROL LOOP DESIGN:
      1. Primary measurement element selection
      2. Transmitter specification and calibration
      3. Controller tuning parameters (PID)
      4. Final control element sizing
      
      SAFETY SYSTEMS:
      - Safety Instrumented Systems (SIS) design
      - Emergency Shutdown (ESD) logic
      - Fire and gas detection integration
      - Relief valve sizing and placement
      
      ALARM MANAGEMENT:
      - Process variable high/low alarms
      - Equipment status monitoring
      - Critical safety alarms prioritization
      - Operator response procedures
      `,
    },
  ];

  for (const doc of sampleDocuments) {
    try {
      console.log(`Processing ${doc.filename}...`);

      // Create processed document structure
      const processedDoc = {
        filename: doc.filename,
        content: doc.content,
        metadata: {
          pageCount: 1,
          fileSize: doc.content.length,
          processedAt: new Date(),
        },
      };

      // Split into chunks
      const chunks = pdfProcessor.splitIntoChunks(processedDoc, 400, 50);
      console.log(`Created ${chunks.length} chunks from ${doc.filename}`);

      // Generate embeddings and add to vector store
      const documentChunks = await Promise.all(
          chunks.map(async (chunk) => ({
            id: `${doc.filename}-${chunk.metadata.chunkIndex}`,
            content: chunk.content,
            embedding: await generateEmbedding(chunk.content),
            metadata: {
              source: doc.filename, // use doc.filename here
              chunkIndex: chunk.metadata.chunkIndex,
            },
          }))
      );

      // Pass the source (filename) as the second argument
      await vectorStore.addChunks(documentChunks, doc.filename);
      console.log(`Added ${documentChunks.length} chunks to vector store`);
    } catch (error) {
      console.error(`Error processing ${doc.filename}:`, error);
    }
  }

  const totalChunks = await vectorStore.getChunkCount();
  console.log(`\nProcessing complete! Total chunks in vector store: ${totalChunks}`);
}

// Run the script
processSampleDocuments().catch(console.error);
