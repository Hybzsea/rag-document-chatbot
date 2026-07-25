import prisma from './db';

// Minimum cosine similarity threshold (1 - distance) to include a chunk in
// the returned context. Chunks with similarity <= this value will be filtered
// out at the SQL level so low-relevance results don't pollute the context.
const SIMILARITY_THRESHOLD = 0.50;

/**
 * Searches the vector database for the most similar chunks belonging to a specific user.
 * 
 * @param {string} userId - The ID of the user to scope the search to.
 * @param {number[]} queryEmbedding - The embedding vector of the user's query.
 * @param {string} documentId - Specific document to search, or 'all'.
 * @param {number} topK - The number of results to return.
 * @returns {Promise<Array>} - Returns an array of objects containing content, title, pageNumber, and similarity score.
 */
export async function search(userId, queryEmbedding, documentId = 'all', topK = 5) {
  // Convert the JS array to the Postgres vector string format: '[0.1, 0.2, ...]'
  const embeddingString = `[${queryEmbedding.join(',')}]`;

  // We conditionally include the documentId filter if it's not 'all'
  let results;
  
  if (documentId === 'all') {
    results = await prisma.$queryRaw`
      SELECT 
        c."content",
        c."pageNumber",
        d."title",
        1 - (c."embedding" <=> ${embeddingString}::vector) as "similarityScore"
      FROM "Chunk" c
      JOIN "Document" d ON c."documentId" = d."id"
      WHERE d."userId" = ${userId}
        AND d."status" = 'READY'
        AND (1 - (c."embedding" <=> ${embeddingString}::vector)) > ${SIMILARITY_THRESHOLD}
      ORDER BY c."embedding" <=> ${embeddingString}::vector ASC
      LIMIT ${topK}
    `;
  } else {
    results = await prisma.$queryRaw`
      SELECT 
        c."content",
        c."pageNumber",
        d."title",
        1 - (c."embedding" <=> ${embeddingString}::vector) as "similarityScore"
      FROM "Chunk" c
      JOIN "Document" d ON c."documentId" = d."id"
      WHERE d."userId" = ${userId}
        AND d."id" = ${documentId}
        AND d."status" = 'READY'
        AND (1 - (c."embedding" <=> ${embeddingString}::vector)) > ${SIMILARITY_THRESHOLD}
      ORDER BY c."embedding" <=> ${embeddingString}::vector ASC
      LIMIT ${topK}
    `;
  }

  return results;
}
