# finlaticswebdev_project3 Tutorial

This project is a RAG chatbot application built with Next.js, NextAuth, Prisma, and Google Gemini embeddings.

## Setup

1. Create a local environment file:
    ```bash
    cp .env.local.example .env.local
    ```
2. Install dependencies:
    ```bash
    npm install
    ```
3. Run the app:
    ```bash
    npm run dev
    ```
4. Open the app in your browser:
    ```bash
    http://localhost:3000
    ```

## Required environment variables

Update `.env.local` with values for:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GEMINI_API_KEY`
- `DATABASE_URL`

## Usage

1. Sign in with Google.
2. Upload a text-searchable PDF.
3. Wait for the document to process.
4. Ask questions in the chat interface.

## Notes

- The project uses `pdf-parse` for PDF text extraction.
- The embedding model is `models/gemini-embedding-001` with `outputDimensionality: 768`.
- If you push this repo to GitHub, make sure `.gitignore` includes `node_modules`, `.env`, `.env.local`, and `.next`.
