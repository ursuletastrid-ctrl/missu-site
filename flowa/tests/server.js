// Serveur statique minimal imitant Vercel cleanUrls (/app -> app.html). /api/config -> 404 (mode démo).
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = process.argv[2], PORT = +process.argv[3] || 8766;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  if (/^\/r\/[^/]+$/.test(p)) p = "/book.html";
  if (!path.extname(p)) p += ".html";
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT) || p.startsWith("/api/") || !fs.existsSync(f)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log("listening " + PORT));
