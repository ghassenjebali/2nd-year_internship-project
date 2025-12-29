# src/services/document_service.py
import os
import uuid
import fitz  # PyMuPDF for PDF parsing
from typing import List, Dict

# Simulated vector store (in memory for now)
VECTOR_STORE: Dict[str, List[Dict]] = {}

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from a PDF using PyMuPDF."""
    text = ""
    with fitz.open(file_path) as doc:
        for page in doc:
            text += page.get_text("text") + "\n"
    return text.strip()

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks."""
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = words[i:i + chunk_size]
        chunks.append(" ".join(chunk))
        i += chunk_size - overlap
    return chunks

def generate_fake_embedding(text: str) -> List[float]:
    """Generate a fake embedding vector (replace with real model later)."""
    return [float(len(text) % 10)] * 384  # Dummy 384-dim vector

def process_and_embed_document(file_path: str, document_id: str = None) -> Dict:
    """Extract text, split into chunks, and generate embeddings."""
    if not document_id:
        document_id = str(uuid.uuid4())

    text = extract_text_from_pdf(file_path)
    chunks = chunk_text(text)

    embeddings = []
    for idx, chunk in enumerate(chunks):
        embedding = generate_fake_embedding(chunk)
        embeddings.append({
            "id": f"{document_id}_chunk_{idx}",
            "text": chunk,
            "embedding": embedding
        })

    # Save in vector store
    VECTOR_STORE[document_id] = embeddings

    return {
        "document_id": document_id,
        "total_chunks": len(embeddings),
        "chunks": embeddings
    }
