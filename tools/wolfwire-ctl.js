#!/usr/bin/env node
/* Minimal root CLI helper for WolfWire VPN status/connect/disconnect.
   Reads /var/lib/wolfwire/api.json locally (never prints tokens/secrets)
   and emits a single compact JSON line. Strict ES5 for webOS Node v8.12.0. */
'use strict';

var fs = require('fs');
var http = require('http');

var DATA_DIR = '/var/lib/wolfwire';
var API_JSON = DATA_DIR + '/api.json';
var SERVERS_JSON = DATA_DIR + '/serverlist.json';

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

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; }
}

function resolveCountry(code, locKey) {
  var c = String(code || '').toUpperCase();
  if (!c && locKey && String(locKey).indexOf('/') > 0) {
    c = String(locKey).split('/')[0].toUpperCase();
  }
  var list = readJson(SERVERS_JSON);
  if (list && Array.isArray(list.locations)) {
    for (var i = 0; i < list.locations.length; i++) {
      var l = list.locations[i];
      if (!l) continue;
      if (locKey && l.key === locKey && l.country_name) return { code: String(l.country_code || c), name: String(l.country_name) };
      if (c && String(l.country_code || '').toUpperCase() === c && l.country_name) return { code: c, name: String(l.country_name) };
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

function emit(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

function request(ep, method, path, bodyObj, cb) {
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

function formatStatus(data) {
  var d = data || {};
  var st = String(d.state || 'disconnected');
  var loc = String(d.location || '');
  var cc = resolveCountry(d.exit_country, loc);
  return {
    ok: true,
    state: st,
    countryCode: cc.code || '',
    country: cc.name || '',
    location: loc,
    exitIp: String(d.exit_ip || ''),
    uptimeSecs: Number(d.uptime_secs || 0),
    quota: compactQuota(d.quota),
    error: String(d.error || '')
  };
}

var cmd = String(process.argv[2] || 'status');
var ep = readJson(API_JSON);
if (!ep || !ep.token) {
  emit({ ok: false, state: 'disconnected', countryCode: '', country: '', location: '', exitIp: '', uptimeSecs: 0, quota: '', error: 'offline' });
  process.exit(0);
}

function fetchStatus() {
  request(ep, 'GET', '/v1/status', undefined, function (err, code, data) {
    if (err || code !== 200) {
      emit({ ok: false, state: 'disconnected', countryCode: '', country: '', location: '', exitIp: '', uptimeSecs: 0, quota: '', error: err ? err.message : ('http_' + code) });
      return;
    }
    emit(formatStatus(data));
  });
}

if (cmd === 'connect') {
  request(ep, 'POST', '/v1/connect', {}, function (err) {
    if (err) {
      emit({ ok: false, state: 'disconnected', countryCode: '', country: '', location: '', exitIp: '', uptimeSecs: 0, quota: '', error: err.message });
      return;
    }
    setTimeout(fetchStatus, 250);
  });
} else if (cmd === 'disconnect') {
  request(ep, 'POST', '/v1/disconnect', undefined, function (err) {
    if (err) {
      emit({ ok: false, state: 'disconnected', countryCode: '', country: '', location: '', exitIp: '', uptimeSecs: 0, quota: '', error: err.message });
      return;
    }
    setTimeout(fetchStatus, 150);
  });
} else {
  fetchStatus();
}
