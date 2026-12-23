import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const JS_FORBIDDEN = [
  [/\?\./g, 'Optional chaining (?.) unsupported in Chromium 79'],
  [/\?\?/g, 'Nullish coalescing (??) unsupported in Chromium 79'],
  [/\.replaceAll\s*\(/g, 'String.prototype.replaceAll() unsupported in Chromium 79'],
  [/\.at\s*\(/g, 'Array.prototype.at() unsupported in Chromium 79'],
  [/Object\.hasOwn\s*\(/g, 'Object.hasOwn() unsupported in Chromium 79'],
  [/\b\d+_\d+\b/g, 'Numeric separators crash Chromium 79'],
  [/\bstructuredClone\s*\(/g, 'structuredClone() unsupported in Chromium 79']
];

const CSS_FORBIDDEN = [
  [/(?:^|\{|\s)(?:row-|column-)?gap\s*:/gm, 'CSS flex gap unsupported in Chromium 79'],
  [/backdrop-filter\s*:/g, 'backdrop-filter tanks TV GPU / unsupported on Chromium 79'],
  [/:has\s*\(/g, ':has() unsupported in Chromium 79']
];

const OLED_FORBIDDEN = [
  /cleanPixels/i,
  /oledepl/i,
  /panelUsageTime/i,
  /getPanelUsageTime/i,
  /screenShift/i,
  /logoLuminanceAdjust/i,
  /motionProOLED/i,
  /theme-black/i,
  /menuTheme/i,
  /OLED brightness/i,
  /Brilho OLED/i,
  /OLED Motion/i,
  /Pixel cleaning/i
];

function collect(dir, ext) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) out.push(...collect(p, ext));
    else if (p.endsWith(ext)) out.push(p);
  }
  return out;
}

// 1. Chromium 79 static checks + JS parse verification + zero-OLED check
for (const dir of ['app', 'tv-app', 'tools', 'glasshouse', 'logo-page', 'tweaks']) {
  const fullDir = path.join(ROOT, dir);
  for (const f of collect(fullDir, '.js')) {
    const src = fs.readFileSync(f, 'utf8');
    new vm.Script(src, { filename: f });
    if (dir === 'app' || dir === 'tv-app') {
      for (const [pat, msg] of JS_FORBIDDEN) {
        assert.equal(pat.test(src), false, `${path.relative(ROOT, f)}: ${msg}`);
      }
      for (const pat of OLED_FORBIDDEN) {
        assert.equal(pat.test(src), false, `${path.relative(ROOT, f)}: OLED symbol ${pat} must be removed`);
      }
    }
  }
  if (dir === 'app' || dir === 'tv-app') {
    for (const f of collect(fullDir, '.css')) {
      const src = fs.readFileSync(f, 'utf8');
      for (const [pat, msg] of CSS_FORBIDDEN) {
        assert.equal(pat.test(src), false, `${path.relative(ROOT, f)}: ${msg}`);
      }
      for (const pat of OLED_FORBIDDEN) {
        assert.equal(pat.test(src), false, `${path.relative(ROOT, f)}: OLED style ${pat} must be removed`);
      }
    }
  }
}

// 2. Verify NANO913PA labels, pages & mock responses
const box = { window: {}, navigator: { language: 'en-US' }, document: { write() {} }, setTimeout, clearTimeout };
box.window = box;
for (const f of ['app/config.js', 'app/labels.js', 'app/pages.js', 'app/demo.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f });
}

box.Labels.use('en');
assert.equal(box.Labels.name('backlight'), 'Backlight');
assert.equal(box.Labels.name('localDimming'), 'Local dimming');
assert.equal(box.Labels.value('freesync', 'wide'), 'Wide');
assert.equal(box.Labels.name('lgSound'), 'LG Sound');
assert.equal(box.Labels.name('haylou'), 'Haylou');
assert.equal(box.MENU_CONFIG.btQuick.map((d) => d.address).join(','), '08:ef:3b:13:ac:df,00:00:00:00:16:36');
assert.equal(box.MENU_CONFIG.recognise('XBOX Game Console'), 'xbox');
const soundKeys = box.PAGES.find((p) => p.id === 'sound').rows.map((r) => r.k);
assert(soundKeys.includes('lgSound') && soundKeys.includes('haylou'), 'Sound page must include lgSound and haylou');

const pictureRows = box.PAGES.find((p) => p.id === 'picture').rows;
const pictureKeys = pictureRows.map((r) => r.k);
assert(pictureKeys.includes('localDimming'), 'Picture page must expose localDimming');
assert(!pictureRows.find((r) => r.k === 'contrast').when, 'contrast must stay visible in Game Optimizer on webOS 6.5');
const toneKeys = box.PAGES.find((p) => p.id === 'tone').rows.map((r) => r.k);
assert(!toneKeys.includes('blackLevel') && !toneKeys.includes('gammaLevel'), 'Tone page excludes non-string/unsupported keys on webOS 6.5');
const motionKeys = box.PAGES.find((p) => p.id === 'motion').rows.map((r) => r.k);
assert(motionKeys.includes('motionPro') && !motionKeys.includes('motionProOLED'), 'Motion page uses NanoCell motionPro only');
const gamingKeys = box.PAGES.find((p) => p.id === 'gaming').rows.map((r) => r.k);
assert(gamingKeys.includes('freesync') && !gamingKeys.includes('fpsCounter') && !gamingKeys.includes('enableALLM'), 'Gaming page tuned to live 75NANO913PA keys');
const tvKeys = box.PAGES.find((p) => p.id === 'tv').rows.map((r) => r.k);
assert(!tvKeys.includes('screenShift') && !tvKeys.includes('logoLuminanceAdjust') && !tvKeys.includes('screenSaverTimer'), 'TV page has no OLED/unsupported keys');
const infoActs = box.PAGES.find((p) => p.id === 'info').rows.map((r) => r.act);
assert(infoActs.includes('openLg') && !infoActs.includes('cleanPixels') && !infoActs.includes('usage'), 'Info page has openLg action and no OLED rows');

// Verify Chromium 79 rounded focus border (no outline on .item)
const cssSrc = fs.readFileSync(path.join(ROOT, 'app/style.css'), 'utf8');
assert(!/\.item\{[^}]*outline:/.test(cssSrc), 'style.css must use border (not outline) on .item for Chromium 79 rounded corners');

const sysInfo = await box.demoCall('com.webos.service.tv.systemproperty/getSystemInfo', {});
assert.equal(sysInfo.modelName, '75NANO913PA');

// Verify standalone overlay appinfo + close residency for webOS 6.5 Home focus safety
const ovInfo = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/appinfo.json'), 'utf8'));
assert.equal(ovInfo.id, 'io.github.johnluck3331.quickmenu.menu');
assert.equal(ovInfo.defaultWindowType, 'overlay');
assert.equal(ovInfo.transparent, true);
assert.equal(!!ovInfo.handlesRelaunch, false);
assert.equal(box.MENU_CONFIG.residency, 'close');

// 3. Verify shell scripts and keyfilter JS have LF line endings
for (const sh of [path.join(ROOT, 'install.sh'), path.join(ROOT, 'quick-menu.sh'), ...collect(path.join(ROOT, 'tools'), '.sh'), ...collect(path.join(ROOT, 'tweaks'), '.sh'), ...collect(path.join(ROOT, 'tweaks'), '.js')]) {
  const bytes = fs.readFileSync(sh);
  assert.equal(bytes.includes('\r'), false, `${path.relative(ROOT, sh)} must use LF line endings`);
}

// 4. Verify packaged IPK & tv.json metadata if present
const version = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
const ipkPath = path.join(ROOT, 'dist', `io.github.johnluck3331.quickmenu_${version}_all.ipk`);
if (fs.existsSync(ipkPath)) {
  const ipk = fs.readFileSync(ipkPath);
  assert.equal(ipk.subarray(0, 8).toString('ascii'), '!<arch>\n');
  const tvJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/tv.json'), 'utf8'));
  const pkg = tvJson.packages[0];
  assert.equal(pkg.manifest.version, version);
  assert.equal(pkg.manifest.ipkHash.sha256, crypto.createHash('sha256').update(ipk).digest('hex'));
  assert(pkg.manifest.sourceUrl.includes('johnluck3331-cell/webos-quick-menu'));
}

// Verify English-only + no custom font bloat + no willReadFrequently
const labelsSrc = fs.readFileSync(path.join(ROOT, 'app/labels.js'), 'utf8');
assert.equal(/\bvar PT\b/.test(labelsSrc), false, 'labels.js must be English-only');
const tvAppSrc = fs.readFileSync(path.join(ROOT, 'tv-app/app.js'), 'utf8');
assert.equal(/\bvar PT\b/.test(tvAppSrc), false, 'tv-app/app.js must be English-only');
assert.equal(cssSrc.includes('@font-face'), false, 'style.css should use native LG Smart UI font (no @font-face)');
const menuSrc = fs.readFileSync(path.join(ROOT, 'app/menu.js'), 'utf8');
assert.equal(menuSrc.includes('willReadFrequently'), false, 'menu.js should not force CPU canvas backing');
assert.equal(menuSrc.includes('logosReady'), false, 'menu.js must not block open() on canvas logosReady()');
assert.equal(fs.existsSync(path.join(ROOT, 'app/fonts')), false, 'app/fonts/ should be removed to keep package ultra-light');

console.log('nano-check PASSED: Chromium 79, 75NANO913PA config, LF scripts, and packaging verified.');
