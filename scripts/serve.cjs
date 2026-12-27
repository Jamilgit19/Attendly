// Serves the static Expo export locally, including deep links.
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
const base = path.resolve(__dirname, '../dist');
const mime = {
  '.js': 'application/javascript',
  '.html': 'text/html; charset=utf-8',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.css': 'text/css',
};
const server = http.createServer((req, res) => {
  let name;
  try {
    name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  let file = path.resolve(base, '.' + name);
  if (!file.startsWith(base + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile())
    file = path.join(base, 'index.html');
  res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(file)
    .on('error', () => {
      res.writeHead(404);
      res.end('Run npm run build first.');
    })
    .pipe(res);
});
server.listen(Number(process.env.PORT || 4783), '127.0.0.1', () =>
  console.log('Attendly is running at http://127.0.0.1:' + server.address().port),
);
