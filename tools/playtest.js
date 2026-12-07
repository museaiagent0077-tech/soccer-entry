// Playtest for Meridian Street Soccer — build tooling, not shipped code.
// Drives the real game in headless Chromium: menu -> kickoff -> move, pass,
// shoot, a forced goal, the clock running out, full time, restart.
const puppeteer = require('puppeteer-core');
const path = require('path');

const GAME = path.join(__dirname, '..', 'game');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/hatch/bin/hatch-chromium-sandbox',
    headless: 'new',
    pipe: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--allow-file-access-from-files', '--window-size=1280,720'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`file://${GAME}/index.html`, { waitUntil: 'networkidle0' });
  await sleep(500);
  const snap = () => page.evaluate(() => {
    const s = window.__meridian;
    return {
      phase: s.phase,
      score: { ...s.score },
      elapsed: +s.elapsed.toFixed(2),
      controlled: s.controlled ? { x: Math.round(s.controlled.x), y: Math.round(s.controlled.y), stamina: Math.round(s.controlled.stamina) } : null,
      ball: { x: Math.round(s.ball.x), y: Math.round(s.ball.y), owner: s.ball.owner ? s.ball.owner.team + '#' + s.ball.owner.number : null },
      stats: { ...s.stats },
    };
  });
  const check = (label, cond) => console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`);

  let s = await snap();
  check('menu shows on load', s.phase === 'menu');

  await page.keyboard.press('Enter');
  await sleep(600);
  s = await snap();
  check('Enter starts the match', s.phase === 'play');
  const startPos = s.controlled;
  check('clock ticks', s.elapsed > 0);

  // Move right and down for a second.
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('ArrowDown');
  await sleep(1000);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowDown');
  s = await snap();
  check(`keys move the player (${startPos.x},${startPos.y} -> ${s.controlled.x},${s.controlled.y})`,
    s.controlled.x > startPos.x + 20 && s.controlled.y > startPos.y + 20);

  // Sprint drains stamina.
  const staminaBefore = s.controlled.stamina;
  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowRight');
  await sleep(1200);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Shift');
  s = await snap();
  check(`sprint drains stamina (${staminaBefore} -> ${s.controlled.stamina})`, s.controlled.stamina < staminaBefore);

  // Give the controlled player the ball, then pass.
  await page.evaluate(() => { const s = window.__meridian; s.ball.owner = s.controlled; s.ball.x = s.controlled.x; s.ball.y = s.controlled.y; });
  await page.keyboard.press('KeyX');
  await sleep(400);
  s = await snap();
  check(`pass works (passes=${s.stats.passes}, ball owner=${s.ball.owner})`, s.stats.passes === 1);

  // Shoot from close range: put the carrier near the away goal and shoot.
  await page.evaluate(() => {
    const s = window.__meridian;
    const carrier = s.home[4];
    carrier.x = 1050; carrier.y = 388;
    s.ball.owner = carrier; s.ball.x = 1050; s.ball.y = 388;
    s.controlled = carrier;
  });
  await page.keyboard.press('Space');
  await sleep(1200);
  s = await snap();
  check(`shoot works (shots=${s.stats.shots}, phase=${s.phase}, score=${s.score.home}-${s.score.away})`,
    s.stats.shots === 1 && (s.phase === 'goal' || s.score.home === 1 || s.ball.x > 900));

  // Let the celebration finish, then fast-forward the clock to full time.
  await sleep(3500);
  await page.evaluate(() => { window.__meridian.elapsed = 89.5; });
  await sleep(1200);
  s = await snap();
  check(`match ends at 90:00 (phase=${s.phase})`, s.phase === 'fulltime');

  // Restart from the full-time screen.
  await page.keyboard.press('Enter');
  await sleep(500);
  s = await snap();
  check(`restart works (phase=${s.phase}, score=${s.score.home}-${s.score.away})`,
    s.phase === 'play' && s.score.home === 0 && s.score.away === 0);

  console.log('page errors:', errors.length ? errors.join(' | ') : 'none');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
