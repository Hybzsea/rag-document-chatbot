-- Demo SQL to enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- NOTE: Run this after Prisma creates the Chunk table!
-- CREATE INDEX ON "Chunk" USING ivfflat (embedding vector_cosine_ops);
