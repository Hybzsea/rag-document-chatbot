import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function getAnswer(query, contextChunks) {
  // Format the chunks into a clear context block for the model
  let systemPrompt = "";

  if (!contextChunks || contextChunks.length === 0) {
    systemPrompt = `You are a helpful AI assistant. 
The user asked a question, but NO relevant context was found in their documents.
You must explicitly state: "I'm sorry, but I do not have enough information in the provided documents to answer that question." Do not attempt to guess or use outside knowledge.`;
  } else {
    const contextString = contextChunks.map((chunk, index) => {
      return `[Source ${index + 1}: ${chunk.title}, Page: ${chunk.pageNumber || 'N/A'}]\n${chunk.content}\n`;
    }).join('\n');

    systemPrompt = `You are a helpful and intelligent AI assistant. 
You will be provided with a user's question and a set of context chunks retrieved from their personal documents.
Your goal is to answer the user's question accurately based ONLY on the provided context.
If the context does not contain the answer, politely state that you do not know based on the provided documents.
When you use information from the context, please cite it using the source labels provided (e.g., "According to [Source 1: Document Title]...").

CONTEXT:
${contextString}`;
  }

  return await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: query }
    ],
    stream: true,
  });
}
