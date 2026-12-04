// Dev-only: serves netlify/functions/ai.mjs on port 9999 without the Netlify CLI.
// Run: node --env-file=.env dev-functions.mjs
import http from 'node:http';
import handler from './netlify/functions/ai.mjs';

http
  .createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const request = new Request(`http://localhost:9999${req.url}`, {
        method: req.method,
        headers: req.headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
      });
      const response = await handler(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err.message || err) }));
    }
  })
  .listen(9999, () => console.log('AI function ready: http://localhost:9999/.netlify/functions/ai'));
