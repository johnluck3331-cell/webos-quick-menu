#!/usr/bin/env node
/* Manages the native QtQuick Quick Menu keyfilter inside surface-manager (com.webos.surfacemanager.keyFilters)
   and cleans up legacy v2.x Chromium overlay artifacts.
   Strict ES5 for webOS 6.5 Node v8.12.0.
   usage: node tools/register-overlay.js keyfilter-on | keyfilter-off | cleanup-legacy | status */
'use strict';

var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var cp = require('child_process');

var ROOT = path.resolve(__dirname, '..');
var LEGACY_APP_ID = 'io.github.johnluck3331.quickmenu.menu';
var LEGACY_INSTALLED_DIR = '/media/developer/apps/usr/palm/applications/' + LEGACY_APP_ID;
var LEGACY_PERM_APP = '/var/luna-service2-dev/client-permissions.d/' + LEGACY_APP_ID + '.app.json';
var LEGACY_PERM_ROOT = '/var/luna-service2-dev/client-permissions.d/' + LEGACY_APP_ID + '.root.json';
var FILTER_FILE = path.join(ROOT, 'tweaks/settings-keyfilter.js');
var QML_FILE = path.join(ROOT, 'tweaks/QuickMenuUI.qml');
var HOME_QML_FILE = path.join(ROOT, 'tweaks/HomeScreenUI.qml');
var FILTER_HANDLER = 'handleQuickMenuSettingsKey';
var FILTER_MD5 = path.join(ROOT, 'state/keyfilter.md5');
var CONFIG_KEY = 'com.webos.surfacemanager.keyFilters';
var HOME_ONLY_KEY = 'quickmenu.homeOnly';

function luna(uri, params) {
  var out = cp.execFileSync('luna-send', ['-w', '6000', '-n', '1', 'luna://' + uri, JSON.stringify(params || {})], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  var i = out.indexOf('{');
  return i >= 0 ? JSON.parse(out.slice(i)) : {};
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

function combinedHash() {
  var h = crypto.createHash('md5');
  h.update(fs.readFileSync(FILTER_FILE));
  var tweaksDir = path.join(ROOT, 'tweaks');
  var qmls = fs.readdirSync(tweaksDir).filter(function (f) { return /\.qml$/i.test(f); }).sort();
  for (var i = 0; i < qmls.length; i++) {
    h.update('\n---' + qmls[i] + '---\n');
    h.update(fs.readFileSync(path.join(tweaksDir, qmls[i])));
  }
  return h.digest('hex');
}

function sameChain(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) {
    var x = a[i] || {};
    var y = b[i] || {};
    if (x.file !== y.file || x.handler !== y.handler) return false;
  }
  return true;
}

function keyfilterOn(forceReload) {
  if (!fs.existsSync(FILTER_FILE)) throw new Error('missing ' + FILTER_FILE);
  if (!fs.existsSync(QML_FILE)) throw new Error('missing ' + QML_FILE);
  if (!fs.existsSync(HOME_QML_FILE)) throw new Error('missing ' + HOME_QML_FILE);
  var hash = combinedHash();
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
  // Compare semantically — configd may reorder object keys ({handler,file} vs {file,handler}).
  if (!forceReload && had && prev === hash && sameChain(list, next)) {
    return 'same';
  }
  if (had) {
    // Remove first so configd/surface-manager hot-reloads both JS and QML immediately without reboot.
    writeChain(rest);
    cp.execFileSync('sleep', ['1']);
  }
  writeChain(next);
  try {
    var stDir = path.dirname(FILTER_MD5);
    if (!fs.existsSync(stDir)) fs.mkdirSync(stDir);
    fs.writeFileSync(FILTER_MD5, hash + '\n', 'utf8');
  } catch (e) {}
  return had ? 'reloaded' : 'added';
}

function setHomeOnly(val) {
  var configs = {};
  configs[HOME_ONLY_KEY] = !!val;
  var r = luna('com.webos.service.config/setConfigs', { configs: configs });
  if (!r || !r.returnValue) throw new Error('setConfigs failed for ' + HOME_ONLY_KEY);
  return !!val;
}

function getHomeOnly() {
  try {
    var r = luna('com.webos.service.config/getConfigs', { configNames: [HOME_ONLY_KEY] });
    return !!(r && r.configs && r.configs[HOME_ONLY_KEY] === true);
  } catch (e) {
    return false;
  }
}

function keyfilterOff() {
  try { setHomeOnly(false); } catch (e) {}
  var list = readChain();
  var rest = list.filter(function (e) { return !isOurs(e); });
  if (rest.length === list.length) return 'absent';
  writeChain(rest);
  try { fs.unlinkSync(FILTER_MD5); } catch (e) {}
  return 'removed';
}

function cleanupLegacy() {
  var removed = false;
  try {
    if (fs.existsSync(LEGACY_PERM_ROOT)) { fs.unlinkSync(LEGACY_PERM_ROOT); removed = true; }
  } catch (e) {}
  try {
    if (fs.existsSync(LEGACY_PERM_APP)) { fs.unlinkSync(LEGACY_PERM_APP); removed = true; }
  } catch (e) {}
  var hasApp = false;
  try {
    var info = luna('com.webos.applicationManager/getAppInfo', { id: LEGACY_APP_ID });
    hasApp = !!(info && info.returnValue);
  } catch (e) {}
  if (!hasApp) hasApp = fs.existsSync(LEGACY_INSTALLED_DIR);
  if (hasApp) {
    try { luna('com.webos.applicationManager/closeByAppId', { id: LEGACY_APP_ID }); } catch (e) {}
    try {
      cp.execFileSync('luna-send', ['-w', '10000', '-n', '1', 'luna://com.webos.appInstallService/dev/remove', JSON.stringify({
        id: LEGACY_APP_ID, subscribe: false
      })], { stdio: 'ignore' });
      removed = true;
    } catch (e) {}
    cp.execFileSync('sleep', ['1']);
  }
  if (removed) {
    try { cp.execFileSync('/usr/sbin/ls-control', ['scan-services'], { stdio: 'ignore' }); } catch (e) {}
  }
  return removed ? 'cleaned' : 'none';
}

var cmd = process.argv[2] || '';
try {
  if (cmd === 'keyfilter-on') {
    console.log('keyfilter: ' + keyfilterOn(false));
  } else if (cmd === 'keyfilter-reload') {
    console.log('keyfilter: ' + keyfilterOn(true));
  } else if (cmd === 'keyfilter-off') {
    console.log('keyfilter: ' + keyfilterOff());
  } else if (cmd === 'cleanup-legacy') {
    console.log('legacy: ' + cleanupLegacy());
  } else if (cmd === 'home-only-on') {
    setHomeOnly(true);
    console.log('home-only=on');
  } else if (cmd === 'home-only-off') {
    setHomeOnly(false);
    console.log('home-only=off');
  } else if (cmd === 'home-only-status') {
    console.log('home-only=' + (getHomeOnly() ? 'on' : 'off'));
  } else if (cmd === 'status') {
    var hasKf = readChain().some(isOurs);
    console.log('keyfilter=' + (hasKf ? 'on' : 'off') + ' home-only=' + (getHomeOnly() ? 'on' : 'off'));
  } else {
    console.error('usage: register-overlay.js keyfilter-on|keyfilter-reload|keyfilter-off|home-only-on|home-only-off|home-only-status|cleanup-legacy|status');
    process.exit(1);
  }
} catch (e) {
  console.error(e && e.message ? e.message : String(e));
  process.exit(1);
}
