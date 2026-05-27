const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const SUPABASE_DB_URL = process.env.SUPABASE_DB_URL;

const pool = new Pool({
  connectionString: SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
});

function splitIntoChunks(text) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    let end = start + CHUNK_SIZE;
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);
      if (breakPoint > start) end = breakPoint + 1;
    }
    chunks.push(text.slice(start, end).trim());
    start = end - CHUNK_OVERLAP;
  }
  return chunks.filter(c => c.length > 50);
}

async function embedText(text) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=' + GEMINI_API_KEY;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/gemini-embedding-001',
      content: { parts: [{ text }] },
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error('Gemini error: ' + err);
  }
  const data = await response.json();
  return data.embedding.values;
}

async function createDocument(title, sourceType) {
  const result = await pool.query(
    'INSERT INTO documents (title, source_type, uploaded_by, role_scope) VALUES ($1, $2, $3, $4) RETURNING id',
    [title, sourceType, 'bulk-ingestion-script', 'global']
  );
  return result.rows[0].id;
}

async function saveChunk(documentId, content, embedding, chunkIndex) {
  const vectorString = '[' + embedding.join(',') + ']';
  await pool.query(
    'INSERT INTO document_chunks (document_id, content, embedding, chunk_index, metadata) VALUES ($1, $2, $3::vector, $4, $5)',
    [documentId, content, vectorString, chunkIndex, { source: 'bulk-ingest' }]
  );
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const inputDir = path.join('datasets', 'text-output');
  const files = fs.readdirSync(inputDir).filter(f => f.endsWith('.txt'));

  console.log('Starting bulk ingestion of ' + files.length + ' files...');

  for (const file of files) {
    console.log('\nProcessing: ' + file);
    const text = fs.readFileSync(path.join(inputDir, file), 'utf-8');
    const chunks = splitIntoChunks(text);
    console.log('   Chunks: ' + chunks.length);

    const title = file.replace('.txt', '');
    const documentId = await createDocument(title, 'url');
    console.log('   Document ID: ' + documentId);

    let saved = 0;
    for (let i = 0; i < chunks.length; i++) {
      try {
        const embedding = await embedText(chunks[i]);
        await saveChunk(documentId, chunks[i], embedding, i);
        saved++;
        if (saved % 10 === 0) {
          console.log('   Saved ' + saved + '/' + chunks.length + ' chunks...');
        }
        await sleep(500);
      } catch (err) {
        console.error('   Chunk ' + i + ' failed: ' + err.message);
        await sleep(2000);
      }
    }
    console.log('   Done! ' + saved + '/' + chunks.length + ' chunks saved');
  }

  console.log('\nBulk ingestion complete!');
  await pool.end();
}

main().catch(console.error);