/**
 * Servidor HTTP de InfoMentor AI (sin dependencias externas).
 * Sirve la interfaz web en `public/` y la API REST de las 3 skills.
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeSkill, listSkills } from './ai/engine.js';
import { askAssistant } from './ai/assistant.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

/**
 * Carga variables desde `.env` si el archivo existe en la raíz del proyecto.
 */
async function loadEnvFile() {
  const envPath = path.resolve(__dirname, '../.env');
  try {
    const content = await fs.readFile(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // `.env` es opcional; se continúa con valores por defecto
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  const MAX_BYTES = 1024 * 1024; // 1 MB

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BYTES) {
      throw new Error('El cuerpo de la petición excede el límite de 1 MB.');
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export async function handleRequest(req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  try {
    if (req.method === 'GET' && urlPath === '/api/health') {
      return sendJson(res, 200, {
        status: 'ok',
        app: 'InfoMentor AI',
        hasEnvApiKey: Boolean(process.env.GEMINI_API_KEY)
      });
    }

    if (req.method === 'GET' && urlPath === '/api/skills') {
      return sendJson(res, 200, { skills: listSkills() });
    }

    if (req.method === 'POST' && urlPath === '/api/run') {
      const body = await readJsonBody(req);
      const result = await executeSkill({
        skillId: body.skillId,
        input: body.input,
        apiKey: body.apiKey,
        model: body.model,
        useAI: body.useAI !== false
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && urlPath === '/api/chat') {
      const body = await readJsonBody(req);
      const result = await askAssistant({
        message: body.message,
        history: body.history,
        contextCode: body.contextCode,
        skillId: body.skillId,
        apiKey: body.apiKey,
        model: body.model
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'GET') {
      const requested = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const resolved = path.resolve(PUBLIC_DIR, requested);

      if (!resolved.startsWith(PUBLIC_DIR)) {
        return sendJson(res, 403, { error: 'Acceso denegado.' });
      }

      try {
        const data = await fs.readFile(resolved);
        const ext = path.extname(resolved).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'
        });
        return res.end(data);
      } catch {
        return sendJson(res, 404, { error: 'Recurso no encontrado.' });
      }
    }

    return sendJson(res, 405, { error: 'Método no permitido.' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Error interno del servidor.' });
  }
}

export function createAppServer() {
  return http.createServer(handleRequest);
}

// Iniciar servidor solo cuando se ejecuta directamente
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  await loadEnvFile();
  const port = Number(process.env.PORT || 3000);
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`InfoMentor AI ejecutándose en http://localhost:${port}`);
    console.log(`Modo por defecto: ${process.env.GEMINI_API_KEY ? 'Híbrido (Gemini + Motor Local)' : 'Motor Local Inteligente (Offline)'}`);
  });
}
