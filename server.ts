import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'crm-state.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStoredState(): unknown | null {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to read persisted CRM state:', err);
  }
  return null;
}

function writeStoredState(state: unknown): void {
  ensureDataDir();
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STATE_FILE);
}

interface SSEClient {
  id: string;
  res: express.Response;
  userId?: string;
  role?: string;
  name?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  const serverId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let currentRevision = 1;
  let lastSyncMeta: {
    syncNonce: string | null;
    clientId: string | null;
    actorName: string | null;
    actorRole: string | null;
    actionSummary: string | null;
    timestamp: string;
  } | null = null;
  const sseClients = new Set<SSEClient>();

  const getOnlinePresence = () => {
    const seen = new Map<string, { userId: string; role: string; name: string }>();
    for (const c of sseClients) {
      if (c.userId && c.role && c.name) {
        seen.set(c.userId, { userId: c.userId, role: c.role, name: c.name });
      }
    }
    return Array.from(seen.values());
  };

  const broadcastEvent = (eventName: string, data: unknown) => {
    const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of sseClients) {
      try {
        client.res.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      service: 'meridian-crm',
      serverId,
      revision: currentRevision,
      connectedClients: sseClients.size,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/crm/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const client: SSEClient = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      res,
      userId: typeof req.query.userId === 'string' ? req.query.userId : undefined,
      role: typeof req.query.role === 'string' ? req.query.role : undefined,
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
    };
    sseClients.add(client);

    // Send initial connected ack + presence
    res.write(': stream-open\n\n');
    res.write(
      `event: connected\ndata: ${JSON.stringify({
        serverId,
        revision: currentRevision,
        presence: getOnlinePresence(),
      })}\n\n`
    );
    broadcastEvent('presence', { presence: getOnlinePresence() });

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(client);
      broadcastEvent('presence', { presence: getOnlinePresence() });
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const pass = String(password || '');

    if (!normalizedEmail) {
      res.status(400).json({ error: 'Work email is required.' });
      return;
    }

    const stored = readStoredState() as { users?: Array<{ id: string; name: string; email: string; role: string; territory: string; active: boolean }> } | null;
    const users = stored?.users;
    if (!users || !Array.isArray(users)) {
      res.status(503).json({ error: 'CRM directory is still initializing. Please retry in a moment.' });
      return;
    }

    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      res.status(401).json({ error: 'No CRM account matches that email address.' });
      return;
    }
    if (!user.active) {
      res.status(403).json({ error: 'This account has been deactivated by a System Administrator.' });
      return;
    }
    if (pass !== 'demo123' && pass !== 'meridian123') {
      res.status(401).json({ error: 'Invalid password. Use demo123 for provisioned workspace accounts.' });
      return;
    }

    res.json({ ok: true, user });
  });

  app.get('/api/crm/revision', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      serverId,
      revision: currentRevision,
      presence: getOnlinePresence(),
      lastSync: lastSyncMeta,
    });
  });

  app.get('/api/crm/state', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const stored = readStoredState();
    if (!stored) {
      res.status(404).json({ initialized: false, serverId, revision: currentRevision });
      return;
    }
    res.json({
      initialized: true,
      serverId,
      revision: currentRevision,
      lastSync: lastSyncMeta,
      state: stored,
    });
  });

  app.put('/api/crm/state', (req, res) => {
    const { state, clientId, syncNonce, actorName, actorRole, actionSummary } = req.body ?? {};
    if (!state || typeof state !== 'object') {
      res.status(400).json({ error: 'Invalid CRM state payload' });
      return;
    }
    try {
      writeStoredState(state);
      currentRevision += 1;
      const timestamp = new Date().toISOString();
      lastSyncMeta = {
        syncNonce: syncNonce || null,
        clientId: clientId || null,
        actorName: actorName || null,
        actorRole: actorRole || null,
        actionSummary: actionSummary || null,
        timestamp,
      };
      broadcastEvent('state-sync', {
        serverId,
        revision: currentRevision,
        syncNonce: syncNonce || null,
        clientId: clientId || null,
        actorName: actorName || null,
        actorRole: actorRole || null,
        actionSummary: actionSummary || null,
        state,
        timestamp,
      });
      res.json({ ok: true, serverId, revision: currentRevision, savedAt: timestamp });
    } catch (err) {
      console.error('Failed to write CRM state:', err);
      res.status(500).json({ error: 'Failed to persist CRM state' });
    }
  });

  app.post('/api/crm/reset', (req, res) => {
    const { state, clientId, syncNonce, actorName, actorRole } = req.body ?? {};
    try {
      if (state && typeof state === 'object') {
        writeStoredState(state);
      } else if (fs.existsSync(STATE_FILE)) {
        fs.unlinkSync(STATE_FILE);
      }
      currentRevision += 1;
      const timestamp = new Date().toISOString();
      lastSyncMeta = {
        syncNonce: syncNonce || null,
        clientId: clientId || null,
        actorName: actorName || null,
        actorRole: actorRole || null,
        actionSummary: 'Reset CRM workspace to initial sample data',
        timestamp,
      };
      if (state && typeof state === 'object') {
        broadcastEvent('state-sync', {
          serverId,
          revision: currentRevision,
          syncNonce: syncNonce || null,
          clientId: clientId || null,
          actorName: actorName || null,
          actorRole: actorRole || null,
          actionSummary: 'Reset CRM workspace to initial sample data',
          state,
          timestamp,
        });
      }
      res.json({ ok: true, serverId, revision: currentRevision, resetAt: timestamp });
    } catch (err) {
      console.error('Failed to reset CRM state:', err);
      res.status(500).json({ error: 'Failed to reset CRM state' });
    }
  });

  // CSV Download helper endpoint for Finance / Marketing / Admin exports
  app.post('/api/crm/export-csv', (req, res) => {
    const { filename, csvContent } = req.body ?? {};
    if (typeof csvContent !== 'string') {
      res.status(400).json({ error: 'Missing csvContent' });
      return;
    }
    const safeName = String(filename || 'export.csv').replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(csvContent);
  });

  const buildZipBuffer = (files: { relPath: string; content: Buffer }[]): Buffer => {
    const crcTable = (() => {
      const table = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
          c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
      }
      return table;
    })();

    const computeCrc32 = (buf: Buffer): number => {
      let crc = 0xffffffff;
      for (let i = 0; i < buf.length; i++) {
        crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
      }
      return (crc ^ 0xffffffff) >>> 0;
    };

    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let offset = 0;

    for (const file of files) {
      const nameBuf = Buffer.from(file.relPath, 'utf-8');
      const crc = computeCrc32(file.content);
      const compressed = zlib.deflateRawSync(file.content);

      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
      localHeader.writeUInt16LE(8, 8); // Deflate
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(file.content.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);

      localParts.push(localHeader, nameBuf, compressed);

      const centralHeader = Buffer.alloc(46);
      centralHeader.writeUInt32LE(0x02014b50, 0);
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0x0800, 8);
      centralHeader.writeUInt16LE(8, 10);
      centralHeader.writeUInt16LE(0, 12);
      centralHeader.writeUInt16LE(0, 14);
      centralHeader.writeUInt32LE(crc, 16);
      centralHeader.writeUInt32LE(compressed.length, 20);
      centralHeader.writeUInt32LE(file.content.length, 24);
      centralHeader.writeUInt16LE(nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(offset, 42);

      centralParts.push(centralHeader, nameBuf);
      offset += localHeader.length + nameBuf.length + compressed.length;
    }

    const centralDir = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(files.length, 8);
    eocd.writeUInt16LE(files.length, 10);
    eocd.writeUInt32LE(centralDir.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralDir, eocd]);
  };

  // Bundle ONLY the Business Marketing module source files into meridian-business-marketing.zip
  app.get('/api/export-marketing-source', (_req, res) => {
    try {
      const marketingRelativeFiles = [
        '.env.example',
        '.gitignore',
        'ecosystem.config.cjs',
        'index.html',
        'metadata.json',
        'package.json',
        'server.ts',
        'tsconfig.json',
        'vite.config.ts',
        'src/App.tsx',
        'src/index.css',
        'src/main.tsx',
        'src/types/crm.ts',
        'src/utils/crmHelpers.ts',
        'src/context/CRMContext.tsx',
        'src/data/rolesConfig.ts',
        'src/data/sectorsConfig.ts',
        'src/data/seedData.ts',
        'src/components/ui/Primitives.tsx',
        'src/components/layout/AppShell.tsx',
        'src/components/marketing/AudienceView.tsx',
        'src/components/marketing/CampaignROIView.tsx',
        'src/components/marketing/EmailCampaignsView.tsx',
        'src/components/marketing/SegmentationView.tsx',
      ];

      const files: { relPath: string; content: Buffer }[] = [];
      for (const rel of marketingRelativeFiles) {
        const fullPath = path.join(__dirname, rel);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
          files.push({
            relPath: `meridian-marketing/${rel}`,
            content: fs.readFileSync(fullPath),
          });
        }
      }

      const zipBuffer = buildZipBuffer(files);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="meridian-business-marketing.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      console.error('Failed to bundle marketing module zip:', err);
      res.status(500).json({ error: 'Failed to bundle marketing module files' });
    }
  });

  // Bundle all source files into a downloadable meridian-crm-source.zip archive
  app.get('/api/export-crm-source', (_req, res) => {
    try {
      const skipRootDirs = new Set(['node_modules', 'dist', '.git', 'data', '.aistudio']);
      const skipFiles = new Set(['bun.lock', 'package-lock.json']);
      const files: { relPath: string; content: Buffer }[] = [];

      const walk = (dir: string) => {
        const isRoot = dir === __dirname;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.isDirectory()) {
            if (!(isRoot && skipRootDirs.has(entry.name))) {
              walk(path.join(dir, entry.name));
            }
          } else if (entry.isFile() && !skipFiles.has(entry.name)) {
            const fullPath = path.join(dir, entry.name);
            const relPath = path.relative(__dirname, fullPath).split(path.sep).join('/');
            files.push({
              relPath: `crm1/${relPath}`,
              content: fs.readFileSync(fullPath),
            });
          }
        }
      };

      walk(__dirname);

      const zipBuffer = buildZipBuffer(files);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="meridian-crm-source.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      console.error('Failed to bundle project zip:', err);
      res.status(500).json({ error: 'Failed to bundle project source files' });
    }
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian CRM server listening on http://localhost:${PORT}`);
  });

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the existing process on port ${PORT} or run: PORT=3001 npm run dev`);
      process.exit(1);
    }
    throw err;
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
