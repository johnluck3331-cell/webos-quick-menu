#!/usr/bin/env node
/* Event-driven WolfWire VPN <-> configd bridge for native surface-manager overlays.
   surface-manager (com.webos.starfish.keyfilters) can only call com.lge/com.palm/com.webos
   services. Subscribing to quickmenu.vpnCmd in configd bridges status/connect/disconnect
   with 0% idle CPU and zero changes to LG ACG permissions or WolfWire secret file modes.
   Strict ES5 for webOS 6.5 Node v8.12.0. */
'use strict';

var fs = require('fs');
var http = require('http');
var cp = require('child_process');

var DATA_DIR = '/var/lib/wolfwire';
var API_JSON = DATA_DIR + '/api.json';
var SERVERS_JSON = DATA_DIR + '/serverlist.json';
var PID_FILE = '/var/lib/webos-quick-menu/state/wolfwire-bridge.pid';
var CFG_CMD = 'quickmenu.vpnCmd';
var CFG_STATUS = 'quickmenu.vpnStatus';
var CFG_TIME_CMD = 'quickmenu.timeCmd';
var CFG_TIME_STATUS = 'quickmenu.timeStatus';
var CFG_DAEMON_CMD = 'quickmenu.daemonCmd';
var CFG_DAEMON_STATUS = 'quickmenu.daemonStatus';
var INITD_DIR = '/var/lib/webosbrew/init.d';
var INITD_DISABLED_DIR = '/var/lib/webosbrew/init.d-disabled';

var DAEMON_REGISTRY = {
  '94-quick-menu': {
    id: 'quick-menu',
    title: 'Obsidian Home & Bridge',
    desc: 'Quick Menu, Home, VPN & Time bridge',
    match: 'wolfwire-bridge.js',
    essential: true
  },
  '20-tvweb-services': {
    id: 'telemetry-guard',
    title: 'System Telemetry Guard',
    desc: 'Boot-time LG bloat & telemetry blocker',
    match: '',
    bootOnly: true,
    essential: true
  },
  '90-wolfwire': {
    id: 'wolfwire',
    title: 'WolfWire VPN',
    desc: 'WireGuard VPN tunnel daemon',
    match: 'wolfwire-webos',
    killMatches: ['wolfwire-webos'],
    essential: false
  },
  '91-esfand': {
    id: 'esfand',
    title: 'Esfand Cinema Server',
    desc: 'Local media helper for Esfand (port 47931)',
    match: 'esfandd',
    killMatches: ['esfandd'],
    essential: false
  },
  '92-mordad': {
    id: 'mordad',
    title: 'Mordad Media Server',
    desc: 'Local media helper for Mordad (port 48031)',
    match: 'mordadd',
    killMatches: ['mordadd'],
    binCheck: '/media/developer/apps/usr/palm/applications/com.mordad.webos/bin/mordadd',
    essential: false
  },
  '95-xbox-ble': {
    id: 'xbox-ble',
    title: 'Xbox Wireless Bridge',
    desc: 'Xbox Series X BLE GATT controller bridge',
    match: 'xbox-ble-bridge.py',
    killMatches: ['xbox-ble-bridge.py'],
    startArgs: ['force'],
    essential: false
  },
  '96-obsidian-arcade': {
    id: 'obsidian-arcade',
    title: 'Obsidian Arcade Server',
    desc: 'ROM uploader & Arcade backend (port 8090)',
    match: '/var/lib/obsidian-arcade/server.js',
    killMatches: ['/var/lib/obsidian-arcade/server.js'],
    essential: false
  },
  '97-roshana': {
    id: 'roshana',
    title: 'ROSHANA Streaming Engine',
    desc: 'Native Rust cinema API & proxy (port 47941)',
    match: 'roshanad',
    killMatches: ['roshanad'],
    essential: false
  },
  '50-tvweb': {
    id: 'tvweb',
    title: 'TVWeb Monitor Server',
    desc: 'TVWeb dashboard & system monitor',
    match: '/var/lib/tvweb/tvweb.js',
    killMatches: ['/var/lib/tvweb/tvwebctl', '/var/lib/tvweb/tvweb.js'],
    essential: false
  }
};
var ESSENTIAL_RE = /ssh|dropbear|telnet|root|homebrew|elevat|quick-menu|telemetry/i;
var TIME_HOSTS = [
  { host: 'www.google.com', path: '/generate_204' },
  { host: 'connectivitycheck.gstatic.com', path: '/generate_204' },
  { host: 'www.cloudflare.com', path: '/cdn-cgi/trace' },
  { host: 'clients3.google.com', path: '/generate_204' },
  { host: 'example.com', path: '/' }
];
var TEHRAN_TZ = {
  offsetFromUTC: 210,
  City: 'Tehran',
  supportsDST: 0,
  CountryCode: 'IR',
  Description: 'Iran Standard Time',
  Country: 'Iran',
  ZoneID: 'Asia/Tehran',
  preferred: true
};

var COUNTRY_FALLBACK = {
  AR: 'Argentina', AT: 'Austria', AU: 'Australia', BE: 'Belgium', BG: 'Bulgaria',
  BR: 'Brazil', CA: 'Canada', CH: 'Switzerland', CL: 'Chile', CO: 'Colombia',
  CZ: 'Czechia', DE: 'Germany', DK: 'Denmark', EE: 'Estonia', ES: 'Spain',
  FI: 'Finland', FR: 'France', GB: 'United Kingdom', GR: 'Greece', HK: 'Hong Kong',
  HR: 'Croatia', HU: 'Hungary', IE: 'Ireland', IL: 'Israel', IN: 'India',
  IT: 'Italy', JP: 'Japan', KR: 'South Korea', LT: 'Lithuania', LV: 'Latvia',
  MX: 'Mexico', MY: 'Malaysia', NL: 'Netherlands', NO: 'Norway', NZ: 'New Zealand',
  PL: 'Poland', PT: 'Portugal', RO: 'Romania', RS: 'Serbia', SE: 'Sweden',
  SG: 'Singapore', SK: 'Slovakia', TR: 'Turkey', TW: 'Taiwan', UA: 'Ukraine',
  UK: 'United Kingdom', US: 'United States', ZA: 'South Africa'
};

var lastCmd = '';
var lastTimeCmd = '';
var timeSubSeeded = false;
var timeSyncBusy = false;
var lastDaemonCmd = '';
var daemonSubSeeded = false;
var lastStatusStr = '';
var serverCache = null;

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; }
}

function resolveCountry(code, locKey) {
  var c = String(code || '').toUpperCase();
  if (!c && locKey && String(locKey).indexOf('/') > 0) {
    c = String(locKey).split('/')[0].toUpperCase();
  }
  if (!serverCache) serverCache = readJson(SERVERS_JSON);
  if (serverCache && Array.isArray(serverCache.locations)) {
    for (var i = 0; i < serverCache.locations.length; i++) {
      var l = serverCache.locations[i];
      if (!l) continue;
      if (locKey && l.key === locKey && l.country_name) {
        return { code: String(l.country_code || c), name: String(l.country_name) };
      }
      if (c && String(l.country_code || '').toUpperCase() === c && l.country_name) {
        return { code: c, name: String(l.country_name) };
      }
    }
  }
  return { code: c, name: COUNTRY_FALLBACK[c] || c };
}

function compactQuota(q) {
  if (!q) return '';
  var s = String(q);
  var m = /^([^ ]+\s+GB\s+left)/i.exec(s);
  return m ? m[1] : s.slice(0, 24);
}

function apiReq(method, path, bodyObj, cb) {
  var ep = readJson(API_JSON);
  if (!ep || !ep.token) return cb(new Error('offline'));
  var bodyStr = bodyObj !== undefined ? JSON.stringify(bodyObj) : '';
  var headers = { Authorization: 'Bearer ' + ep.token };
  if (bodyStr.length > 0) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = Buffer.byteLength(bodyStr);
  }
  var req = http.request({
    hostname: '127.0.0.1',
    port: ep.port || 47831,
    path: path,
    method: method,
    headers: headers,
    timeout: 6000
  }, function (res) {
    var chunks = [];
    res.on('data', function (c) { chunks.push(c); });
    res.on('end', function () {
      var txt = Buffer.concat(chunks).toString('utf8');
      var parsed = null;
      try { parsed = txt ? JSON.parse(txt) : {}; } catch (e) { parsed = {}; }
      cb(null, res.statusCode, parsed);
    });
  });
  req.on('error', function (e) { cb(e); });
  req.on('timeout', function () { req.destroy(); cb(new Error('timeout')); });
  if (bodyStr.length > 0) req.write(bodyStr);
  req.end();
}

function writeConfig(key, obj) {
  var configs = {};
  configs[key] = obj;
  try {
    var child = cp.spawn('luna-send', ['-n', '1', 'luna://com.webos.service.config/setConfigs', JSON.stringify({ configs: configs })], {
      stdio: 'ignore'
    });
    child.on('error', function () {});
  } catch (e) {}
}

function writeStatus(obj, force) {
  var str = JSON.stringify(obj);
  if (!force && str === lastStatusStr) return;
  lastStatusStr = str;
  writeConfig(CFG_STATUS, obj);
}

function writeTimeStatus(obj) {
  writeConfig(CFG_TIME_STATUS, obj);
}

function listDirSafe(dir) {
  try { return fs.readdirSync(dir); } catch (e) { return []; }
}

function readProcList() {
  var entries = listDirSafe('/proc');
  var procs = [];
  for (var i = 0; i < entries.length; i++) {
    var name = entries[i];
    if (!/^\d+$/.test(name)) continue;
    var pid = parseInt(name, 10);
    if (!pid || pid === process.pid) {
      // Still include self when matching wolfwire-bridge.js
      if (pid !== process.pid) continue;
    }
    var cmdline = '';
    try {
      cmdline = fs.readFileSync('/proc/' + name + '/cmdline', 'utf8').replace(/\u0000/g, ' ').trim();
    } catch (e) {
      continue;
    }
    if (!cmdline) continue;
    var rssKb = 0;
    try {
      var st = fs.readFileSync('/proc/' + name + '/status', 'utf8');
      var m = /^VmRSS:\s+(\d+)\s+kB/m.exec(st);
      if (m) rssKb = parseInt(m[1], 10) || 0;
    } catch (e) {}
    procs.push({ pid: pid, cmd: cmdline, rssKb: rssKb });
  }
  return procs;
}

function prettyScriptTitle(script) {
  var clean = String(script || '').replace(/^\d+[-_]?/, '').replace(/[-_]+/g, ' ').trim();
  if (!clean) return String(script || 'Daemon');
  return clean.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
}

function buildDaemonMeta(script, enabled) {
  var reg = DAEMON_REGISTRY[script];
  if (reg) {
    return {
      id: reg.id,
      script: script,
      title: reg.title,
      desc: reg.desc || ('Boot hook: ' + script),
      match: reg.match || '',
      killMatches: reg.killMatches || (reg.match ? [reg.match] : []),
      startArgs: reg.startArgs || [],
      binCheck: reg.binCheck || '',
      bootOnly: !!reg.bootOnly,
      essential: !!reg.essential || ESSENTIAL_RE.test(script),
      enabled: enabled
    };
  }
  var fallbackId = String(script).replace(/^\d+[-_]?/, '').toLowerCase();
  var essential = ESSENTIAL_RE.test(script);
  return {
    id: fallbackId || String(script),
    script: script,
    title: prettyScriptTitle(script),
    desc: 'Boot service (' + script + ')',
    match: fallbackId,
    killMatches: fallbackId ? [fallbackId] : [],
    startArgs: [],
    binCheck: '',
    bootOnly: false,
    essential: essential,
    enabled: enabled
  };
}

function scanDaemons() {
  var active = listDirSafe(INITD_DIR);
  var disabled = listDirSafe(INITD_DISABLED_DIR);
  var map = {};
  var i, s;

  for (i = 0; i < active.length; i++) {
    s = active[i];
    if (!s || s.charAt(0) === '.' || s.indexOf('.') >= 0) continue;
    map[s] = true;
  }
  for (i = 0; i < disabled.length; i++) {
    s = disabled[i];
    if (!s || s.charAt(0) === '.' || s.indexOf('.') >= 0) continue;
    if (map[s] === undefined) map[s] = false;
  }

  var procs = readProcList();
  var scripts = Object.keys(map);
  var out = [];

  for (i = 0; i < scripts.length; i++) {
    s = scripts[i];
    var meta = buildDaemonMeta(s, map[s]);
    var pids = [];
    var rssKb = 0;
    if (meta.match) {
      for (var p = 0; p < procs.length; p++) {
        if (procs[p].cmd.indexOf(meta.match) >= 0) {
          pids.push(procs[p].pid);
          rssKb += procs[p].rssKb;
        }
      }
    }
    var running = meta.bootOnly ? meta.enabled : (pids.length > 0);
    // Hide ghost scripts whose binary doesn't exist and aren't running
    if (meta.binCheck && !running) {
      try {
        if (!fs.existsSync(meta.binCheck)) continue;
      } catch (e) { continue; }
    }
    var rssMb = rssKb > 0 ? Math.round((rssKb / 1024) * 10) / 10 : 0;
    var sub;
    if (meta.essential) {
      sub = (meta.bootOnly ? 'Active' : ('Running' + (rssMb > 0 ? ' · ' + rssMb.toFixed(1) + ' MB' : ''))) + ' · Essential TV Service';
    } else if (running && meta.enabled) {
      sub = 'Running' + (rssMb > 0 ? ' · ' + rssMb.toFixed(1) + ' MB' : '') + ' · Autostart On';
    } else if (running && !meta.enabled) {
      sub = 'Running' + (rssMb > 0 ? ' · ' + rssMb.toFixed(1) + ' MB' : '') + ' · Autostart Off';
    } else if (meta.enabled) {
      sub = 'Stopped · Autostart On';
    } else {
      sub = 'Disabled · Autostart Off';
    }
    out.push({
      id: meta.id,
      script: meta.script,
      title: meta.title,
      desc: meta.desc,
      subtitle: sub,
      running: running,
      enabled: meta.enabled,
      essential: meta.essential,
      bootOnly: meta.bootOnly,
      rssMb: rssMb,
      pids: pids
    });
  }

  out.sort(function (a, b) {
    // Non-essential running first, then non-essential stopped/disabled, then essential at bottom
    if (a.essential !== b.essential) return a.essential ? 1 : -1;
    if (a.running !== b.running) return a.running ? -1 : 1;
    return a.title.toLowerCase() < b.title.toLowerCase() ? -1 : (a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0);
  });
  return out;
}

function publishDaemons() {
  var list = scanDaemons();
  writeConfig(CFG_DAEMON_STATUS, { ok: true, items: list, ts: Date.now() });
  return list;
}

function findDaemonEntryById(targetId) {
  var active = listDirSafe(INITD_DIR);
  var disabled = listDirSafe(INITD_DISABLED_DIR);
  var all = {};
  var i;
  for (i = 0; i < active.length; i++) {
    if (active[i] && active[i].charAt(0) !== '.' && active[i].indexOf('.') < 0) all[active[i]] = true;
  }
  for (i = 0; i < disabled.length; i++) {
    if (disabled[i] && disabled[i].charAt(0) !== '.' && disabled[i].indexOf('.') < 0 && all[disabled[i]] === undefined) all[disabled[i]] = false;
  }
  var scripts = Object.keys(all);
  for (i = 0; i < scripts.length; i++) {
    var meta = buildDaemonMeta(scripts[i], all[scripts[i]]);
    if (meta.id === targetId || meta.script === targetId) return meta;
  }
  return null;
}

function ensureDir(dir) {
  try { fs.mkdirSync(dir); } catch (e) {}
}

function killMatchingProcs(patterns) {
  if (!patterns || !patterns.length) return;
  var procs = readProcList();
  var victimPids = [];
  for (var i = 0; i < procs.length; i++) {
    if (procs[i].pid === process.pid) continue;
    for (var j = 0; j < patterns.length; j++) {
      if (patterns[j] && procs[i].cmd.indexOf(patterns[j]) >= 0) {
        victimPids.push(procs[i].pid);
        try { process.kill(procs[i].pid, 'SIGTERM'); } catch (e) {}
        break;
      }
    }
  }
  if (victimPids.length > 0) {
    setTimeout(function () {
      for (var k = 0; k < victimPids.length; k++) {
        try { process.kill(victimPids[k], 0); process.kill(victimPids[k], 'SIGKILL'); } catch (e) {}
      }
    }, 650);
  }
}

function handleDaemonCmd(raw) {
  if (!daemonSubSeeded) {
    daemonSubSeeded = true;
    lastDaemonCmd = typeof raw === 'string' ? raw : '';
    return;
  }
  if (!raw || typeof raw !== 'string' || raw === lastDaemonCmd) return;
  lastDaemonCmd = raw;
  var parts = raw.split(':');
  var action = parts[0];
  var targetId = parts[1] || '';

  if (action === 'refresh') {
    publishDaemons();
    return;
  }

  var meta = findDaemonEntryById(targetId);
  if (!meta) {
    publishDaemons();
    return;
  }
  if (meta.essential) {
    // Hard safety guard: never disable or kill essential TV services
    writeConfig(CFG_DAEMON_STATUS, {
      ok: false,
      error: 'Essential TV service cannot be disabled',
      items: scanDaemons(),
      ts: Date.now()
    });
    return;
  }

  var activePath = INITD_DIR + '/' + meta.script;
  var disabledPath = INITD_DISABLED_DIR + '/' + meta.script;

  if (action === 'disable') {
    ensureDir(INITD_DISABLED_DIR);
    try {
      if (fs.existsSync(activePath)) {
        fs.renameSync(activePath, disabledPath);
      }
    } catch (e) {}
    killMatchingProcs(meta.killMatches);
    setTimeout(publishDaemons, 450);
    setTimeout(publishDaemons, 1300);
  } else if (action === 'enable') {
    try {
      if (fs.existsSync(disabledPath)) {
        fs.renameSync(disabledPath, activePath);
      }
      if (fs.existsSync(activePath)) {
        fs.chmodSync(activePath, 493); // 0755
      }
    } catch (e) {}
    try {
      var args = [activePath].concat(meta.startArgs || []);
      var child = cp.spawn('sh', args, { detached: true, stdio: 'ignore' });
      child.unref();
      child.on('error', function () {});
    } catch (e) {}
    setTimeout(publishDaemons, 900);
    setTimeout(publishDaemons, 2400);
  }
}

function formatTehranFromUtc(utcSec) {
  // Iran abolished DST in 2022; Asia/Tehran is permanently UTC+03:30 (+210 min).
  var d = new Date((utcSec + 210 * 60) * 1000);
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) +
         ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes());
}

function fetchHttpUtc(idx, cb) {
  if (idx >= TIME_HOSTS.length) return cb(new Error('unreachable'));
  var entry = TIME_HOSTS[idx];
  var done = false;
  function fail() {
    if (done) return;
    done = true;
    fetchHttpUtc(idx + 1, cb);
  }
  var req;
  try {
    req = http.request({
      hostname: entry.host,
      port: 80,
      path: entry.path,
      method: 'HEAD',
      headers: { 'Cache-Control': 'no-cache', 'Connection': 'close' },
      timeout: 3500
    }, function (res) {
      var hdr = res.headers && res.headers.date ? String(res.headers.date) : '';
      try { res.resume(); } catch (e) {}
      if (!hdr) return fail();
      var ms = Date.parse(hdr);
      if (!isFinite(ms) || ms < 1700000000000) return fail();
      if (done) return;
      done = true;
      cb(null, Math.round(ms / 1000), entry.host);
    });
  } catch (e) {
    return fail();
  }
  req.on('timeout', function () {
    try { req.destroy(); } catch (e) {}
    fail();
  });
  req.on('error', function () { fail(); });
  req.end();
}

function lunaFire(uri, payload) {
  try {
    var child = cp.spawn('luna-send', ['-w', '5000', '-n', '1', 'luna://' + uri, JSON.stringify(payload || {})], {
      stdio: 'ignore'
    });
    child.on('error', function () {});
  } catch (e) {}
}

function handleTimeCmd(raw) {
  if (!timeSubSeeded) {
    timeSubSeeded = true;
    lastTimeCmd = typeof raw === 'string' ? raw : '';
    return;
  }
  if (!raw || typeof raw !== 'string' || raw === lastTimeCmd) return;
  lastTimeCmd = raw;
  var action = raw.split(':')[0];
  if (action !== 'sync' || timeSyncBusy) return;
  timeSyncBusy = true;
  writeTimeStatus({ state: 'syncing', ts: Date.now() });
  fetchHttpUtc(0, function (err, utcSec, source) {
    if (err || !utcSec) {
      timeSyncBusy = false;
      writeTimeStatus({ state: 'error', error: 'No internet or time server unreachable', ts: Date.now() });
      return;
    }
    lunaFire('com.webos.service.systemservice/setPreferences', { timeZone: TEHRAN_TZ });
    lunaFire('com.webos.settingsservice/setSystemSettings', { category: 'time', settings: { autoClock: 'off', timeZone: TEHRAN_TZ } });
    lunaFire('com.webos.service.systemservice/time/setSystemTime', { utc: utcSec });
    var tehran = formatTehranFromUtc(utcSec);
    timeSyncBusy = false;
    writeTimeStatus({ state: 'ok', utc: utcSec, tehran: tehran, source: source, ts: Date.now() });
  });
}

function syncStatus(force) {
  apiReq('GET', '/v1/status', undefined, function (err, code, d) {
    if (err || code !== 200 || !d) {
      writeStatus({ ok: false, state: 'disconnected', countryCode: '', country: '', location: '', exitIp: '', uptimeSecs: 0, quota: '', error: err ? err.message : ('http_' + code) }, force);
      return;
    }
    var loc = String(d.location || '');
    var cc = resolveCountry(d.exit_country, loc);
    writeStatus({
      ok: true,
      state: String(d.state || 'disconnected'),
      countryCode: cc.code || '',
      country: cc.name || '',
      location: loc,
      exitIp: String(d.exit_ip || ''),
      uptimeSecs: Number(d.uptime_secs || 0),
      quota: compactQuota(d.quota),
      error: String(d.error || '')
    }, force);
  });
}

function handleCmd(raw) {
  if (!raw || typeof raw !== 'string' || raw === lastCmd) return;
  lastCmd = raw;
  var action = raw.split(':')[0];
  if (action === 'connect') {
    apiReq('POST', '/v1/connect', {}, function () {
      setTimeout(function () { syncStatus(true); }, 350);
      setTimeout(function () { syncStatus(false); }, 2000);
      setTimeout(function () { syncStatus(false); }, 5000);
    });
  } else if (action === 'disconnect') {
    apiReq('POST', '/v1/disconnect', undefined, function () {
      setTimeout(function () { syncStatus(true); }, 200);
      setTimeout(function () { syncStatus(false); }, 1500);
    });
  } else if (action === 'refresh' || action === 'status') {
    syncStatus(true);
  }
}

try { fs.writeFileSync(PID_FILE, String(process.pid) + '\n', 'utf8'); } catch (e) {}
process.on('SIGTERM', function () { try { fs.unlinkSync(PID_FILE); } catch (e) {} process.exit(0); });
process.on('SIGINT', function () { try { fs.unlinkSync(PID_FILE); } catch (e) {} process.exit(0); });

// Populate initial state once immediately
syncStatus(true);
publishDaemons();

var sub = null;
function startSub() {
  var buf = '';
  try {
    sub = cp.spawn('luna-send', ['-i', 'luna://com.webos.service.config/getConfigs', JSON.stringify({ configNames: [CFG_CMD, CFG_TIME_CMD, CFG_DAEMON_CMD], subscribe: true })], {
      stdio: ['ignore', 'pipe', 'ignore']
    });
  } catch (e) {
    setTimeout(startSub, 3000);
    return;
  }
  sub.stdout.on('data', function (chunk) {
    buf += chunk.toString('utf8');
    var idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      var line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line || line.charAt(0) !== '{') continue;
      try {
        var msg = JSON.parse(line);
        if (msg && msg.configs) {
          if (typeof msg.configs[CFG_CMD] === 'string') {
            handleCmd(msg.configs[CFG_CMD]);
          }
          if (typeof msg.configs[CFG_TIME_CMD] === 'string') {
            handleTimeCmd(msg.configs[CFG_TIME_CMD]);
          } else if (!timeSubSeeded) {
            timeSubSeeded = true;
          }
          if (typeof msg.configs[CFG_DAEMON_CMD] === 'string') {
            handleDaemonCmd(msg.configs[CFG_DAEMON_CMD]);
          } else if (!daemonSubSeeded) {
            daemonSubSeeded = true;
          }
        }
      } catch (e) {}
    }
  });
  sub.on('close', function () {
    sub = null;
    setTimeout(startSub, 2000);
  });
  sub.on('error', function () {
    sub = null;
    setTimeout(startSub, 3000);
  });
}

startSub();
