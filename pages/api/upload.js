// `CanvasFactory` must be required before `PDFParse` to polyfill
// server-side canvas/DOMMatrix behavior in serverless environments.
const { CanvasFactory } = require('pdf-parse/worker');
const { PDFParse } = require('pdf-parse');
import formidable from 'formidable';
import fs from 'fs';
import prisma from '../../lib/db';
import { getServerSession } from '../../lib/auth';

export const config = {
  api: {
    bodyParser: false, // Disallow Next.js from parsing the body to let formidable handle it
  },
};

function parseForm(req) {
  const form = formidable({
    keepExtensions: true,
    maxFileSize: 10 * 1024 * 1024, // 10MB limit
  });

  return new Promise((resolve, reject) => {
    form.parse(req, (err, fields, files) => {
      if (err) return reject(err);
      resolve({ fields, files });
    });
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Require Authentication
  const session = await getServerSession(req, res);
  if (!session) return; // 401 already sent

  let files;
  try {
    const parsed = await parseForm(req);
    files = parsed.files;
  } catch (err) {
    console.error('Formidable Error:', err);
    return res.status(500).json({ error: 'Error parsing form data' });
  }

  const fileArray = files.pdf;
  const file = Array.isArray(fileArray) ? fileArray[0] : fileArray;

  if (!file) {
    return res.status(400).json({ error: 'No PDF file uploaded' });
  }

  if (file.mimetype !== 'application/pdf') {
    return res.status(400).json({ error: 'File must be a PDF' });
  }

  // 1. Create Document in Database with PROCESSING status
  let document;
  try {
    document = await prisma.document.create({
      data: {
        userId: session.user.id,
        title: file.originalFilename?.replace('.pdf', '') || 'Untitled Document',
        filename: file.originalFilename || 'unknown.pdf',
        status: 'PROCESSING',
      },
    });
  } catch (dbError) {
    console.error('Database Error:', dbError);
    return res.status(500).json({ error: 'Failed to save document to database' });
  }

  let parsedText = '';
  
  try {
    // 2. Extract text from PDF
    const dataBuffer = fs.readFileSync(file.filepath);
    const pdfParser = new PDFParse({ data: dataBuffer, CanvasFactory });
    const pdfData = await pdfParser.getText();
    
    parsedText = pdfData.text ?? pdfData;
    
    if (!parsedText || parsedText.trim().length === 0) {
      throw new Error('Could not extract text. File may be image-based or empty.');
    }
  } catch (parseError) {
    console.error('PDF Parse Error:', parseError);
    
    await prisma.document.update({
      where: { id: document.id },
      data: { status: 'FAILED' }
    });

    return res.status(400).json({ 
      error: 'Failed to process PDF. Please ensure it is a valid, text-searchable PDF.',
      document: { ...document, status: 'FAILED' }
    });
  }

  // 3. Trigger asynchronous background processing internally
  // We do NOT await this so the UI can respond immediately.
  triggerProcessing(document.id, parsedText).catch(err => {
    console.error('Background processing failed:', err);
  });

  // 4. Return success to the UI immediately
  return res.status(200).json({ document });
}

/**
 * Handles the heavy lifting of chunking and embedding, then updates the status.
 */
async function triggerProcessing(documentId, parsedText) {
  try {
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    await fetch(`${baseUrl}/api/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        documentId,
        text: parsedText
      }),
    });
  } catch (error) {
    console.error('Trigger Processing Error:', error);
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'FAILED' }
    });
  }
}
