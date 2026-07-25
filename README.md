# rag-document-chatbot

A RAG chatbot built with Next.js, NextAuth, Prisma, and Google Gemini embeddings. Upload text-searchable PDFs, ingest content, and ask questions over your documents.

## Features

- Google OAuth sign-in
- PDF upload and text extraction
- Vector embeddings for semantic search
- Document-based conversational chat
- PostgreSQL + Prisma backend with pgvector support

## Quick start

1. Copy environment variables:
    ```bash
    cp .env.local.example .env.local
    ```
2. Install dependencies:
    ```bash
    npm install
    ```
3. Start the dev server:
    ```bash
    npm run dev
    ```
4. Open `http://localhost:3000` and sign in with Google.

## Git setup

If you want to push this repository to GitHub:

```bash
git init
git add .
git commit -m "Complete RAG chatbot project"
git branch -M main
git remote add origin git@github.com:Hybzsea/rag-document-chatbot.git
git push -u origin main
```

## Notes

- Add `.env`, `.env.local`, `node_modules`, and `.next` to `.gitignore`.
- Make sure `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and your database URL are set in `.env.local`.
