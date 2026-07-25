import prisma from '../../lib/db';
import { chunkText } from '../../lib/chunker';
import { embedBatch } from '../../lib/embedder';
import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { documentId, text } = req.body;

  if (!documentId || !text) {
    return res.status(400).json({ error: 'Missing documentId or text' });
  }

  try {
    // 1. Chunk the text
    const chunks = chunkText(text, { chunkSize: 500, overlap: 50 });
    
    if (chunks.length === 0) {
      throw new Error('No chunks generated from the text.');
    }

    // 2. Embed the chunks in batches
    const textsToEmbed = chunks.map(c => c.content);
    const embeddings = await embedBatch(textsToEmbed);

    if (embeddings.length !== chunks.length) {
      throw new Error(`Embedding count mismatch: got ${embeddings.length}, expected ${chunks.length}`);
    }

    // 3. Bulk insert raw SQL in batches to avoid Postgres parameter limits (max 65535)
    // We insert 1000 chunks at a time (5000 parameters per batch).
    const chunkSizeForInsert = 1000;
    
    for (let i = 0; i < chunks.length; i += chunkSizeForInsert) {
      const batchChunks = chunks.slice(i, i + chunkSizeForInsert);
      const batchEmbeddings = embeddings.slice(i, i + chunkSizeForInsert);
      
      const values = [];
      const params = [];
      let paramIndex = 1;

      for (let j = 0; j < batchChunks.length; j++) {
        const chunk = batchChunks[j];
        const embedding = batchEmbeddings[j];
        const id = crypto.randomUUID(); // Prisma String PK handles UUID perfectly
        
        // Postgres pgvector format: '[0.1, 0.2, ...]'
        const embeddingString = `[${embedding.join(',')}]`;

        values.push(`($${paramIndex}, $${paramIndex + 1}, $${paramIndex + 2}, $${paramIndex + 3}::vector, $${paramIndex + 4}, now())`);
        params.push(id, documentId, chunk.content, embeddingString, chunk.chunkIndex);
        paramIndex += 5;
      }

      const query = `
        INSERT INTO "Chunk" ("id", "documentId", "content", "embedding", "chunkIndex", "createdAt")
        VALUES ${values.join(', ')}
      `;

      await prisma.$executeRawUnsafe(query, ...params);
    }

    // 4. Update Document status to READY
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'READY' }
    });

    return res.status(200).json({ success: true, chunkCount: chunks.length });
    
  } catch (error) {
    console.error('Processing error:', error);
    
    // Mark as FAILED
    try {
      await prisma.document.update({
        where: { id: documentId },
        data: { status: 'FAILED' }
      });
    } catch (dbErr) {
      console.error('Failed to update document status to FAILED:', dbErr);
    }

    return res.status(500).json({ error: error.message || 'Processing failed' });
  }
}
