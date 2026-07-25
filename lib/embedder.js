import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const MODEL_NAME = "models/gemini-embedding-001";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Embeds a single piece of text.
 * @param {string} text 
 */
export async function embed(text) {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });
  const result = await model.embedContent({
    content: { parts: [{ text }] },
    outputDimensionality: 768,
  });
  return result.embedding.values;
}

/**
 * Embeds an array of texts in batches to respect API limits, with retry-on-rate-limit logic.
 * @param {string[]} texts 
 * @param {number} batchSize 
 */
export async function embedBatch(texts, batchSize = 100) {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    
    // Construct the requests format required by batchEmbedContents
    const requests = batch.map(t => ({
      model: MODEL_NAME,
      content: { parts: [{ text: t }] },
      outputDimensionality: 768,
    }));

    let retries = 0;
    const maxRetries = 5;
    let success = false;
    
    while (!success && retries < maxRetries) {
      try {
        const result = await model.batchEmbedContents({ requests });
        const embeddings = result.embeddings.map(e => e.values);
        allEmbeddings.push(...embeddings);
        success = true;
      } catch (error) {
        // Handle 429 Too Many Requests
        if (error.status === 429 || error.message?.includes('429')) {
          retries++;
          const waitTime = Math.pow(2, retries) * 1000 + Math.random() * 1000;
          console.warn(`[Embedder] Rate limited. Retrying in ${Math.round(waitTime)}ms (Attempt ${retries}/${maxRetries})`);
          await sleep(waitTime);
        } else {
          console.error('[Embedder] Fatal error during embedding:', error);
          throw error;
        }
      }
    }

    if (!success) {
      throw new Error(`Failed to embed batch after ${maxRetries} retries due to rate limiting.`);
    }
  }

  return allEmbeddings;
}
