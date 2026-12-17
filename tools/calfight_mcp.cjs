#!/usr/bin/env node
'use strict';

// ====================================================================
// CALFIGHT MCP SERVER (Stdio JSON-RPC 2.0 + Localhost Bridge 127.0.0.1:47719)
// Permite a Antigravity inspeccionar, depurar, auditar UI y sacar capturas
// en vivo de CalFight (en navegador localhost o CalFight_Rust.exe).
// ====================================================================

const http = require('http');
const PORT = Number(process.env.CALFIGHT_MCP_PORT || 47719);

let nextCmdId = 1;
const pendingQueue = [];     // comandos esperando que el cliente haga /poll
const waitingReplies = new Map(); // id -> { resolve, reject, timer }
let lastClientSeen = 0;
let lastClientMeta = null;

function isConnected() {
  return Date.now() - lastClientSeen < 5000;
}

function sendToGame(type, payload = {}, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    if (!isConnected()) {
      return reject(new Error('CalFight no está conectado todavía. Abre el juego en localhost o en CalFight_Rust.exe y vuelve a intentar.'));
    }
    const id = String(nextCmdId++);
    const timer = setTimeout(() => {
      waitingReplies.delete(id);
      reject(new Error(`Timeout esperando respuesta del juego para "${type}" (${timeoutMs} ms).`));
    }, timeoutMs);
    waitingReplies.set(id, { resolve, reject, timer });
    pendingQueue.push({ id, type, payload });
  });
}

// ---------- Puente HTTP local (solo 127.0.0.1) ----------
function corsHeaders(req) {
  const origin = req.headers.origin || '';
  const allow = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ? origin : '*';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  };
}

const bridge = http.createServer((req, res) => {
  const headers = corsHeaders(req);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return;
  }

  const url = (req.url || '/').split('?')[0];
  if (url === '/poll' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { if (body.length < 65536) body += c; });
    req.on('end', () => {
      lastClientSeen = Date.now();
      try { if (body) lastClientMeta = JSON.parse(body); } catch (_) {}
      const batch = pendingQueue.splice(0, 10);
      res.writeHead(200, { ...headers, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, cmds: batch }));
    });
    return;
  }

  if (url === '/reply' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { if (body.length < 12 * 1024 * 1024) body += c; });
    req.on('end', () => {
      lastClientSeen = Date.now();
      try {
        const msg = JSON.parse(body || '{}');
        const entry = waitingReplies.get(String(msg.id));
        if (entry) {
          clearTimeout(entry.timer);
          waitingReplies.delete(String(msg.id));
          if (msg.error) entry.reject(new Error(String(msg.error)));
          else entry.resolve(msg.result);
        }
      } catch (_) {}
      res.writeHead(200, { ...headers, 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
    });
    return;
  }

  if (url === '/health') {
    res.writeHead(200, { ...headers, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, connected: isConnected(), meta: lastClientMeta }));
    return;
  }

  res.writeHead(404, headers);
  res.end('Not Found');
});

bridge.on('error', err => {
  // Si otro proceso MCP ya ocupa el puerto, no tumbar stdio
  process.stderr.write(`[calfight-mcp] bridge warning: ${err.message}\n`);
});
bridge.listen(PORT, '127.0.0.1');

// ---------- Definición de herramientas MCP ----------
const TOOLS = [
  {
    name: 'calfight_status',
    description: 'Devuelve el estado en vivo de CalFight: si está conectado, pantalla actual (title/select/play), FPS, draw calls, triángulos, mapa, clima, personaje activo y conteo de errores.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'calfight_fighters',
    description: 'Lista todos los peleadores activos en la arena con su nombre, personaje, HP, Ulti, posición, racha y estados (stun, ragdoll, bloqueo, dummy).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'calfight_ui_audit',
    description: 'Audita los elementos visibles de la interfaz (HUD, botones de título, reproductor de música, avisos) y detecta automáticamente si algún botón o panel se solapa con otro.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'calfight_screenshot',
    description: 'Captura una imagen PNG en vivo del lienzo 3D de CalFight para inspeccionar gráficos, iluminación, sombras y modelos.',
    inputSchema: {
      type: 'object',
      properties: {
        maxWidth: { type: 'number', description: 'Ancho máximo en píxeles (por defecto 960).' },
      },
    },
  },
  {
    name: 'calfight_console',
    description: 'Devuelve los últimos errores y advertencias de consola capturados en vivo dentro del juego.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'calfight_eval',
    description: 'Ejecuta código JavaScript en vivo dentro de la ventana de CalFight (solo desarrollo local) para probar habilidades, cambiar clima/hora, spawnear dummies o inspeccionar variables.',
    inputSchema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Expresión o bloque JS a ejecutar en el contexto del juego.' },
      },
      required: ['code'],
    },
  },
];

async function callTool(name, args = {}) {
  if (name === 'calfight_status') {
    if (!isConnected()) {
      return { content: [{ type: 'text', text: JSON.stringify({ connected: false, hint: 'Abre CalFight en localhost o CalFight_Rust.exe para conectar el puente.' }, null, 2) }] };
    }
    const r = await sendToGame('status');
    return { content: [{ type: 'text', text: JSON.stringify({ connected: true, ...r }, null, 2) }] };
  }
  if (name === 'calfight_fighters') {
    const r = await sendToGame('fighters');
    return { content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
  }
  if (name === 'calfight_ui_audit') {
    const r = await sendToGame('ui_audit');
    return { content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
  }
  if (name === 'calfight_console') {
    const r = await sendToGame('console');
    return { content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
  }
  if (name === 'calfight_eval') {
    const r = await sendToGame('eval', { code: String(args.code || '') });
    return { content: [{ type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r, null, 2) }] };
  }
  if (name === 'calfight_screenshot') {
    const r = await sendToGame('screenshot', { maxWidth: Number(args.maxWidth) || 960 }, 12000);
    if (r && r.base64) {
      return {
        content: [
          { type: 'image', data: r.base64, mimeType: 'image/png' },
          { type: 'text', text: `Captura ${r.width}x${r.height} (${r.state || 'ok'})` },
        ],
      };
    }
    return { content: [{ type: 'text', text: 'No se pudo obtener la captura del canvas.' }], isError: true };
  }
  throw new Error(`Herramienta desconocida: ${name}`);
}

// ---------- Protocolo MCP JSON-RPC 2.0 sobre stdio ----------
function writeMsg(obj) {
  const line = JSON.stringify(obj) + '\n';
  process.stdout.write(line);
}

let inBuf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  inBuf += chunk;
  let nl;
  while ((nl = inBuf.indexOf('\n')) !== -1) {
    const raw = inBuf.slice(0, nl).trim();
    inBuf = inBuf.slice(nl + 1);
    if (!raw) continue;
    handleRpcLine(raw);
  }
});
process.stdin.on('end', () => { try { bridge.close(); } catch (_) {} process.exit(0); });

async function handleRpcLine(raw) {
  let req;
  try { req = JSON.parse(raw); } catch (_) { return; }
  const { id, method, params } = req;

  if (method === 'notifications/initialized' || id === undefined) return;

  try {
    if (method === 'initialize') {
      writeMsg({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: (params && params.protocolVersion) || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'calfight-mcp', version: '1.0.0' },
        },
      });
      return;
    }
    if (method === 'ping') {
      writeMsg({ jsonrpc: '2.0', id, result: {} });
      return;
    }
    if (method === 'tools/list') {
      writeMsg({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }
    if (method === 'tools/call') {
      const res = await callTool(params.name, params.arguments || {});
      writeMsg({ jsonrpc: '2.0', id, result: res });
      return;
    }
    writeMsg({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (err) {
    if (method === 'tools/call') {
      writeMsg({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: err.message }], isError: true } });
    } else {
      writeMsg({ jsonrpc: '2.0', id, error: { code: -32000, message: err.message } });
    }
  }
}
