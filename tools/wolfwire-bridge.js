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

function writeStatus(obj, force) {
  var str = JSON.stringify(obj);
  if (!force && str === lastStatusStr) return;
  lastStatusStr = str;
  var configs = {};
  configs[CFG_STATUS] = obj;
  try {
    var child = cp.spawn('luna-send', ['-n', '1', 'luna://com.webos.service.config/setConfigs', JSON.stringify({ configs: configs })], {
      stdio: 'ignore'
    });
    child.on('error', function () {});
  } catch (e) {}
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

var sub = null;
function startSub() {
  var buf = '';
  try {
    sub = cp.spawn('luna-send', ['-i', 'luna://com.webos.service.config/getConfigs', JSON.stringify({ configNames: [CFG_CMD], subscribe: true })], {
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
        if (msg && msg.configs && typeof msg.configs[CFG_CMD] === 'string') {
          handleCmd(msg.configs[CFG_CMD]);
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
