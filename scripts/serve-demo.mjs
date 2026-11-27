// Loopback-only static host for the independently persisted browser demo.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const demo = new URL('../Toadmap-Demo.html', import.meta.url);
const port = Number(process.env.TOADMAP_DEMO_PORT || 4179);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('TOADMAP_DEMO_PORT must be between 1 and 65535.');
}

const server = createServer(async (req, res) => {
  const path = req.url?.split('?')[0];
  if (path !== '/' && path !== '/Toadmap-Demo.html') {
    res.writeHead(404).end();
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const html = await readFile(demo);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.length,
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : html);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end('Could not read Toadmap-Demo.html.');
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Set TOADMAP_DEMO_PORT to choose another port.` : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Toadmap is running at http://localhost:${port}. Press Ctrl+C to stop.`);
});
