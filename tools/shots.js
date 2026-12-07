// Screenshot tool for Meridian Street Soccer — build tooling, not shipped code.
// Opens the game in headless Chromium once per preset (?shot=1..4), waits for
// the canvas to paint, and saves a 1280x720 JPEG per shot into screenshots/.
const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const GAME_DIR = path.join(__dirname, '..', 'game');
const OUT_DIR = path.join(__dirname, '..', 'screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(GAME_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!file.startsWith(GAME_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/hatch/bin/hatch-chromium-sandbox',
    headless: 'new',
    pipe: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--allow-file-access-from-files', '--window-size=1280,720'],
  });
  const names = ['1-kickoff.jpg', '2-pass.jpg', '3-shot.jpg', '4-goal.jpg'];
  try {
    for (let shot = 1; shot <= 4; shot++) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 720 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(`file://${GAME_DIR}/index.html?shot=${shot}`, { waitUntil: 'networkidle0' });
      await new Promise((r) => setTimeout(r, 700));
      const out = path.join(OUT_DIR, names[shot - 1]);
      await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
      const size = fs.statSync(out).size;
      console.log(`${names[shot - 1]}: ${size} bytes, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
