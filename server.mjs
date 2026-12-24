import http from 'node:http';
import fs from 'node:fs';
const port = Number(process.env.PORT) || 4386;
http
  .createServer((req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync('dist/index.html'));
  })
  .listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
