#!/usr/bin/env node
/* Registers/unregisters the hidden Quick Menu overlay app (io.github.johnluck3331.quickmenu.menu),
   grants private/public Luna ACG permissions, and manages the Settings button keyfilter in configd.
   Strict ES5 for webOS 6.5 Node v8.12.0.
   usage: node tools/register-overlay.js install | uninstall | keyfilter-on | keyfilter-off | status */
'use strict';

var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var cp = require('child_process');

var ROOT = path.resolve(__dirname, '..');
var APP_DIR = path.join(ROOT, 'app');
var APP_ID = 'io.github.johnluck3331.quickmenu.menu';
var INSTALLED_DIR = '/media/developer/apps/usr/palm/applications/' + APP_ID;
var PERM_FILE = '/var/luna-service2-dev/client-permissions.d/' + APP_ID + '.app.json';
var LEGACY_PERM_FILE = '/var/luna-service2-dev/client-permissions.d/' + APP_ID + '.root.json';
var FILTER_FILE = path.join(ROOT, 'tweaks/settings-keyfilter.js');
var FILTER_HANDLER = 'handleQuickMenuSettingsKey';
var FILTER_MD5 = path.join(ROOT, 'state/keyfilter.md5');
var CONFIG_KEY = 'com.webos.surfacemanager.keyFilters';

function luna(uri, params) {
  var out = cp.execFileSync('luna-send', ['-w', '6000', '-n', '1', 'luna://' + uri, JSON.stringify(params || {})], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  var i = out.indexOf('{');
  return i >= 0 ? JSON.parse(out.slice(i)) : {};
}

function arPart(name, buf) {
  var pad = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var hdr = pad(name, 16) + pad(0, 12) + pad(0, 6) + pad(0, 6) + pad('100644', 8) + pad(buf.length, 10) + '`\n';
  var parts = [Buffer.from(hdr, 'ascii'), buf];
  if (buf.length % 2) parts.push(Buffer.from('\n', 'ascii'));
  return Buffer.concat(parts);
}

function buildOverlayIpk(outPath) {
  var tmp = '/tmp/qm-ov-' + process.pid;
  var appDst = path.join(tmp, 'data/usr/palm/applications', APP_ID);
  var pkgDst = path.join(tmp, 'data/usr/palm/packages', APP_ID);
  var ctlDst = path.join(tmp, 'control');
  var info = JSON.parse(fs.readFileSync(path.join(APP_DIR, 'appinfo.json'), 'utf8'));
  cp.execFileSync('rm', ['-rf', tmp]);
  cp.execFileSync('mkdir', ['-p', appDst, pkgDst, ctlDst]);
  fs.writeFileSync(path.join(appDst, 'appinfo.json'), JSON.stringify(info, null, 2) + '\n');
  fs.writeFileSync(path.join(appDst, 'index.html'), fs.readFileSync(path.join(APP_DIR, 'index.html')));
  fs.writeFileSync(path.join(appDst, 'icon.png'), fs.readFileSync(path.join(APP_DIR, 'icon.png')));
  fs.writeFileSync(path.join(pkgDst, 'packageinfo.json'), JSON.stringify({
    app: APP_ID, id: APP_ID, loc_name: info.title, package_format_version: 2, vendor: info.vendor, version: info.version
  }));
  fs.writeFileSync(path.join(ctlDst, 'control'),
    'Package: ' + APP_ID + '\nVersion: ' + info.version + '\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: 65536\nMaintainer: quick-menu\nDescription: ' + info.title + '\nwebOS-Package-Format-Version: 2\nwebOS-Packager-Version: x.y.x\n'
  );
  var tarControl = cp.execFileSync('tar', ['-czf', '-', '-C', ctlDst, '.'], { maxBuffer: 10 * 1024 * 1024 });
  var tarData = cp.execFileSync('tar', ['-czf', '-', '-C', path.join(tmp, 'data'), '.'], { maxBuffer: 10 * 1024 * 1024 });
  var ipk = Buffer.concat([
    Buffer.from('!<arch>\n', 'ascii'),
    arPart('debian-binary', Buffer.from('2.0\n', 'ascii')),
    arPart('control.tar.gz', tarControl),
    arPart('data.tar.gz', tarData)
  ]);
  fs.writeFileSync(outPath, ipk);
  cp.execFileSync('rm', ['-rf', tmp]);
}

function needInstall() {
  try {
    var want = JSON.parse(fs.readFileSync(path.join(APP_DIR, 'appinfo.json'), 'utf8'));
    var r = luna('com.webos.applicationManager/getAppInfo', { id: APP_ID });
    if (!r || !r.returnValue || !r.appInfo) return true;
    return r.appInfo.version !== want.version || r.appInfo.defaultWindowType !== 'overlay' || !r.appInfo.transparent || !!r.appInfo.handlesRelaunch;
  } catch (e) {
    return true;
  }
}

function ensureOverlayInstalled() {
  if (!needInstall()) return false;
  var ipkPath = '/tmp/quickmenu-overlay.ipk';
  buildOverlayIpk(ipkPath);
  try {
    try {
      cp.execFileSync('luna-send', ['-w', '12000', '-n', '1', 'luna://com.webos.appInstallService/dev/install', JSON.stringify({
        id: APP_ID, ipkUrl: ipkPath, subscribe: false
      })], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {}
    for (var i = 0; i < 20; i++) {
      if (!needInstall()) return true;
      cp.execFileSync('sleep', ['1']);
    }
    throw new Error('failed to install overlay app ' + APP_ID);
  } finally {
    try { fs.unlinkSync(ipkPath); } catch (e) {}
  }
}

function ensurePermissions() {
  var want = JSON.stringify({ 'io.github.johnluck3331.quickmenu.menu-*': ['all', 'private', 'public'] }) + '\n';
  var cur = '';
  try { cur = fs.readFileSync(PERM_FILE, 'utf8'); } catch (e) {}
  try { fs.unlinkSync(LEGACY_PERM_FILE); } catch (e) {}
  if (cur === want) return false;
  fs.writeFileSync(PERM_FILE, want, 'utf8');
  fs.chmodSync(PERM_FILE, 420); // 0644
  try { cp.execFileSync('/usr/sbin/ls-control', ['scan-services'], { stdio: 'ignore' }); } catch (e) {}
  return true;
}

function readChain() {
  var r = luna('com.webos.service.config/getConfigs', { configNames: [CONFIG_KEY] });
  var list = r && r.configs && r.configs[CONFIG_KEY];
  if (!Array.isArray(list)) throw new Error('could not read ' + CONFIG_KEY);
  return list;
}

function writeChain(list) {
  var configs = {};
  configs[CONFIG_KEY] = list;
  var r = luna('com.webos.service.config/setConfigs', { configs: configs });
  if (!r || !r.returnValue) throw new Error('setConfigs failed for ' + CONFIG_KEY);
}

function isOurs(entry) {
  return !!entry && (entry.file === FILTER_FILE || entry.handler === FILTER_HANDLER);
}

function keyfilterOn() {
  if (!fs.existsSync(FILTER_FILE)) throw new Error('missing ' + FILTER_FILE);
  var hash = crypto.createHash('md5').update(fs.readFileSync(FILTER_FILE)).digest('hex');
  var prev = '';
  try { prev = fs.readFileSync(FILTER_MD5, 'utf8').trim(); } catch (e) {}
  var list = readChain();
  var had = list.some(isOurs);
  var rest = list.filter(function (e) { return !isOurs(e); });
  // Place right after Glasshouse (if present) and before LG's systemUi/appLaunch filters.
  var idx = 0;
  for (var i = 0; i < rest.length; i++) {
    if (rest[i] && rest[i].handler === 'handleGlasshouseKeys') { idx = i + 1; break; }
  }
  var next = rest.slice(0, idx).concat([{ file: FILTER_FILE, handler: FILTER_HANDLER }], rest.slice(idx));
  if (had && prev === hash) {
    // Already active with identical file hash; ensure position is right.
    if (JSON.stringify(list) === JSON.stringify(next)) return 'same';
  }
  if (had && prev !== hash) {
    // Remove first so configd/surface-manager reloads the updated JS file immediately.
    writeChain(rest);
    cp.execFileSync('sleep', ['1']);
  }
  writeChain(next);
  try { fs.writeFileSync(FILTER_MD5, hash + '\n', 'utf8'); } catch (e) {}
  return had ? 'reloaded' : 'added';
}

function keyfilterOff() {
  var list = readChain();
  var rest = list.filter(function (e) { return !isOurs(e); });
  if (rest.length === list.length) return 'absent';
  writeChain(rest);
  try { fs.unlinkSync(FILTER_MD5); } catch (e) {}
  return 'removed';
}

function uninstallOverlay() {
  try { fs.unlinkSync(PERM_FILE); } catch (e) {}
  try {
    cp.execFileSync('luna-send', ['-w', '10000', '-n', '5', 'luna://com.webos.appInstallService/dev/remove', JSON.stringify({
      id: APP_ID, subscribe: true
    })], { stdio: 'ignore' });
  } catch (e) {}
  try { cp.execFileSync('/usr/sbin/ls-control', ['scan-services'], { stdio: 'ignore' }); } catch (e) {}
}

var cmd = process.argv[2] || '';
try {
  if (cmd === 'install') {
    var inst = ensureOverlayInstalled();
    var perm = ensurePermissions();
    console.log('overlay: ' + (inst ? 'installed' : 'present') + ', perms: ' + (perm ? 'updated' : 'ok'));
  } else if (cmd === 'keyfilter-on') {
    console.log('keyfilter: ' + keyfilterOn());
  } else if (cmd === 'keyfilter-off') {
    console.log('keyfilter: ' + keyfilterOff());
  } else if (cmd === 'uninstall') {
    keyfilterOff();
    uninstallOverlay();
    console.log('uninstalled');
  } else if (cmd === 'status') {
    var hasKf = readChain().some(isOurs);
    var hasApp = fs.existsSync(INSTALLED_DIR);
    console.log('overlay=' + (hasApp ? 'yes' : 'no') + ' keyfilter=' + (hasKf ? 'on' : 'off'));
  } else {
    console.error('usage: register-overlay.js install|uninstall|keyfilter-on|keyfilter-off|status');
    process.exit(1);
  }
} catch (e) {
  console.error(e && e.message ? e.message : String(e));
  process.exit(1);
}
