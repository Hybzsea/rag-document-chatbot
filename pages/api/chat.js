import { getServerSession } from '../../lib/auth';
import { embed } from '../../lib/embedder';
import { search } from '../../lib/vectorSearch';
import { getAnswer } from '../../lib/claudeRAG';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const session = await getServerSession(req, res);
  if (!session) return; // 401 already sent by helper

  const { documentId = 'all', query } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required.' });
  }

  try {
    // 1. Embed the user's query
    const queryEmbedding = await embed(query);

    // 2. Search for relevant chunks
    const chunks = await search(session.user.id, queryEmbedding, documentId, 5);

    // Prepare headers for Server-Sent Events (SSE)
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    });
    res.flushHeaders();

    // 3. Generate response using Groq (streaming)
    const stream = await getAnswer(query, chunks);

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content || '';
      if (text) {
        // Write standard SSE format
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    // 4. Send the final sources event
    // De-duplicate sources based on title and pageNumber for a cleaner citation list
    const uniqueSources = [];
    const seen = new Set();
    
    for (const c of chunks) {
      const key = `${c.title}-${c.pageNumber}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueSources.push({
          title: c.title,
          pageNumber: c.pageNumber,
          similarity: c.similarityScore
        });
      }
    }

    res.write(`data: ${JSON.stringify({ sources: uniqueSources })}\n\n`);
    
    // 5. End the stream safely
    res.write('event: done\ndata: [DONE]\n\n');
    res.end();

  } catch (error) {
    console.error('Chat API Error:', error);
    // If headers are not sent, send a normal 500 JSON. 
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to process chat query.' });
    } else {
      // If we are already streaming, send an error event and close
      res.write(`event: error\ndata: ${JSON.stringify({ message: 'An internal error occurred during generation.' })}\n\n`);
      res.end();
    }
  }
}
