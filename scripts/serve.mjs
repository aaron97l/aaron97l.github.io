import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const port = Number(process.env.PORT || 4173);
const host = '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

function serveFile(res, filePath, method, status = 200) {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[extension] || 'application/octet-stream';
  const content = fs.readFileSync(filePath);

  if (method === 'HEAD') {
    send(res, status, '', {
      'Content-Type': contentType,
      'Content-Length': content.length,
    });
    return;
  }

  send(res, status, content, { 'Content-Type': contentType });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed', {
      'Content-Type': 'text/plain; charset=utf-8',
    });
    return;
  }

  if (!fs.existsSync(distDir)) {
    send(
      res,
      500,
      'dist/ 还没有生成，请先运行 npm run build。',
      { 'Content-Type': 'text/plain; charset=utf-8' },
    );
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(req.url, `http://${host}:${port}`).pathname,
    );
  } catch {
    send(res, 400, 'Bad Request', {
      'Content-Type': 'text/plain; charset=utf-8',
    });
    return;
  }

  const safePath = pathname.replace(/\\/g, '/');
  const resolved = path.resolve(distDir, `.${safePath}`);
  const distWithSeparator = distDir.endsWith(path.sep)
    ? distDir
    : `${distDir}${path.sep}`;

  if (resolved !== distDir && !resolved.startsWith(distWithSeparator)) {
    send(res, 403, 'Forbidden', {
      'Content-Type': 'text/plain; charset=utf-8',
    });
    return;
  }

  let target = resolved;

  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    if (!pathname.endsWith('/')) {
      const location = `${pathname}/${new URL(req.url, `http://${host}:${port}`).search}`;
      send(res, 301, '', { Location: location });
      return;
    }
    target = path.join(target, 'index.html');
  }

  if (fs.existsSync(target) && fs.statSync(target).isFile()) {
    serveFile(res, target, req.method);
    return;
  }

  const notFound = path.join(distDir, '404.html');
  if (fs.existsSync(notFound)) {
    serveFile(res, notFound, req.method, 404);
  } else {
    send(res, 404, 'Not Found', {
      'Content-Type': 'text/plain; charset=utf-8',
    });
  }
});

server.listen(port, host, () => {
  console.log(`本地预览：http://${host}:${port}/`);
  console.log('按 Ctrl+C 停止。');
});
