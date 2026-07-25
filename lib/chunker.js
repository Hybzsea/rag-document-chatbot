/**
 * Chunks text by splitting on whitespace (approximating tokens).
 * Note: A typical token is ~0.75 words, so a chunk of 500 words is approx 660 tokens.
 * This is a lightweight approximation suitable for general semantic search.
 */
export function chunkText(text, { chunkSize = 500, overlap = 50 } = {}) {
  if (!text || text.trim().length === 0) return [];
  
  // Split by any whitespace to approximate tokens
  const words = text.split(/\s+/).filter(word => word.length > 0);
  const chunks = [];
  let chunkIndex = 0;
  
  for (let i = 0; i < words.length; i += (chunkSize - overlap)) {
    const chunkWords = words.slice(i, i + chunkSize);
    const content = chunkWords.join(' ');
    
    // Only push if there's actual content left
    if (content.trim().length > 0) {
      chunks.push({
        content,
        chunkIndex
      });
      chunkIndex++;
    }
    
    // Break early to prevent trailing tiny fragments or infinite loops
    if (i + chunkSize >= words.length) {
      break;
    }
  }
  
  return chunks;
}
