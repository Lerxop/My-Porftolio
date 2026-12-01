const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const { execFile } = require('node:child_process');

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4188);
const counterFile = path.resolve(process.env.VISITOR_COUNTER_FILE || path.join(__dirname, '.visitor-data', 'count.txt'));
const visitorCookie = 'portfolio_visitor';

function readCount() {
  let value;
  try {
    value = fs.readFileSync(counterFile, 'utf8').trim();
  } catch (error) {
    if (error.code === 'ENOENT') return 0;
    throw error;
  }
  const count = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(count)) throw new Error('The visitor count file is invalid.');
  return count;
}

let count = readCount();

function recordVisitor(request, response) {
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST' }).end();
    return;
  }
  if (request.headers['sec-fetch-site'] === 'cross-site') {
    response.writeHead(403).end();
    return;
  }
  const seen = (request.headers.cookie || '').split(';').some(cookie => cookie.trim() === `${visitorCookie}=1`);
  if (!seen) {
    try {
      const next = count + 1;
      const temporaryFile = `${counterFile}.tmp`;
      fs.mkdirSync(path.dirname(counterFile), { recursive: true });
      fs.writeFileSync(temporaryFile, String(next));
      fs.renameSync(temporaryFile, counterFile);
      count = next;
    } catch (error) {
      console.error('Could not save the visitor count:', error.message);
      response.writeHead(503, { 'Cache-Control': 'no-store' }).end();
      return;
    }
    const secure = process.env.VISITOR_COOKIE_SECURE === '1' ? '; Secure' : '';
    response.setHeader('Set-Cookie', `${visitorCookie}=1; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`);
  }
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ count }));
}

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.zip': 'application/zip',
};
const publicFile = /^(?:index\.html|project\.html|[\w-]+\.(?:css|js)|(?:assets|vendor)\/[\w./-]+)$/;

const server = http.createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (pathname === '/api/visitors') {
    recordVisitor(request, response);
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!publicFile.test(relative) || relative.split('/').some(part => part.startsWith('.'))) {
    response.writeHead(404).end();
    return;
  }
  try {
    const file = path.join(__dirname, relative);
    const info = await fs.promises.stat(file);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    const type = contentTypes[path.extname(relative)] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    fs.createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(port, host, () => {
  const address = `http://127.0.0.1:${server.address().port}`;
  console.log(`Portfolio running at ${address}`);
  if (process.argv.includes('--open') && process.platform === 'win32') {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', address], error => {
      if (error) console.error(`Open ${address} in your browser.`);
    });
  }
});
