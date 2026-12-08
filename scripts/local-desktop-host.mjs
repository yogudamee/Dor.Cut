import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = '127.0.0.1';
const PORT = Number(process.env.DORCUT_DESKTOP_PORT || 18641);
const DIST_DIR = path.resolve(__dirname, 'dist');
const VERSION_FILE = path.join(__dirname, 'version.json');

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.map': 'application/json; charset=utf-8',
};

const HEARTBEAT_SCRIPT =
  `<script>(function(){try{if(!window.__dorcutSession){window.__dorcutSession=new EventSource('/api/desktop-session');window.addEventListener('beforeunload',function(){try{window.__dorcutSession.close();}catch(_){}});}}catch(_){}})();</script>`;

let hasEverConnected = false;
const activeSessionClients = new Set();
let shutdownTimer = null;

function scheduleIdleShutdown(delayMs = 4500) {
  if (shutdownTimer) clearTimeout(shutdownTimer);
  shutdownTimer = setTimeout(() => {
    if (activeSessionClients.size === 0 && hasEverConnected) {
      process.exit(0);
    }
  }, delayMs);
}

// Safety fallback if launched headless without any browser connecting within 45s
const startupWatchdog = setTimeout(() => {
  if (!hasEverConnected && activeSessionClients.size === 0) {
    process.exit(0);
  }
}, 45000);
startupWatchdog.unref();

function readVersionMeta() {
  try {
    if (fs.existsSync(VERSION_FILE)) {
      const raw = fs.readFileSync(VERSION_FILE, 'utf8').replace(/^\uFEFF/, '');
      return JSON.parse(raw);
    }
  } catch {
    // ignore parse error
  }
  return {
    name: 'Dor.Cut 图像处理',
    version: '0.0.0',
    buildTime: new Date().toISOString(),
    sourceWorkspace: 'D:\\Dor.Cut',
    port: PORT,
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, { ok: true, service: 'Dor.Cut-Local-Host', port: PORT });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/desktop-version') {
    sendJson(res, 200, { ok: true, ...readVersionMeta() });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/desktop-session') {
    hasEverConnected = true;
    if (shutdownTimer) {
      clearTimeout(shutdownTimer);
      shutdownTimer = null;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write('data: connected\n\n');
    activeSessionClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        // ignore closed socket
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      activeSessionClients.delete(res);
      if (activeSessionClients.size === 0) {
        scheduleIdleShutdown(4500);
      }
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/desktop-upgrade') {
    const meta = readVersionMeta();
    const workspaceDir = meta.sourceWorkspace || 'D:\\Dor.Cut';
    const pkgPath = path.join(workspaceDir, 'package.json');
    if (!fs.existsSync(pkgPath)) {
      sendJson(res, 404, {
        ok: false,
        error: `未找到源码目录: ${workspaceDir}`,
      });
      return;
    }

    const installerScript = path.join(workspaceDir, 'scripts', 'install-or-upgrade-local.ps1');
    const upgradeCmd = fs.existsSync(installerScript)
      ? `powershell -NoProfile -ExecutionPolicy Bypass -File "${installerScript}"`
      : 'npm run build';

    exec(
      upgradeCmd,
      { cwd: workspaceDir, windowsHide: true, maxBuffer: 10 * 1024 * 1024 },
      (err, _stdout, stderr) => {
        if (err) {
          sendJson(res, 500, {
            ok: false,
            error: (stderr || err.message || 'Build failed').slice(0, 300),
          });
          return;
        }
        try {
          if (!fs.existsSync(installerScript)) {
            const srcDist = path.join(workspaceDir, 'dist');
            fs.cpSync(srcDist, DIST_DIR, { recursive: true, force: true });
            const updatedMeta = {
              ...readVersionMeta(),
              buildTime: new Date().toISOString(),
            };
            fs.writeFileSync(VERSION_FILE, JSON.stringify(updatedMeta, null, 2), 'utf8');
          }
          sendJson(res, 200, { ok: true, ...readVersionMeta() });
        } catch (copyErr) {
          sendJson(res, 500, {
            ok: false,
            error: copyErr instanceof Error ? copyErr.message : '同步文件失败',
          });
        }
      }
    );
    return;
  }

  // Static SPA serving from DIST_DIR
  const relPath = pathname === '/' ? '/index.html' : pathname;
  let filePath = path.resolve(DIST_DIR, `.${relPath.startsWith('/') ? relPath : `/${relPath}`}`);
  if (filePath !== DIST_DIR && !filePath.startsWith(`${DIST_DIR}${path.sep}`)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Dor.Cut dist bundle not found. Please run upgrade:local.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_MAP[ext] || 'application/octet-stream';
  if (ext === '.html') {
    let html = fs.readFileSync(filePath, 'utf8');
    if (html.includes('</body>')) {
      html = html.replace('</body>', `${HEARTBEAT_SCRIPT}\n  </body>`);
    } else {
      html += HEARTBEAT_SCRIPT;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    res.end(html, 'utf8');
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    process.exit(0);
  }
  process.exit(1);
});

server.listen(PORT, HOST);
