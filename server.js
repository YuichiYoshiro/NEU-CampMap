const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.resolve(__dirname);
const host = '127.0.0.1';
const port = 3000;
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (err) {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }

  if (pathname === '/') pathname = '/login.html';
  const relativePath = pathname.replace(/^\/+/, '');
  const filePath = path.resolve(root, relativePath);
  const isInsideWorkspace = filePath.startsWith(root + path.sep);
  const hasHiddenPath = relativePath.split(/[\\/]/).some((part) => part.startsWith('.'));

  if (!isInsideWorkspace || hasHiddenPath || filePath === path.join(root, 'server.js')) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    res.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const fileStream = fs.createReadStream(filePath);
    fileStream.on('error', () => {
      if (!res.headersSent) res.writeHead(500);
      res.end('Unable to read file');
    });
    fileStream.pipe(res);
  });
});

server.listen(port, host, () => {
  console.log(`CampMap server listening at http://localhost:${port}`);
});

server.on('error', (err) => {
  console.error('CampMap server error:', err.message);
  process.exitCode = 1;
});
