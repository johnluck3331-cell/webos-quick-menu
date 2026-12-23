/* Adds what this project needs to Glasshouse, in marked places, and takes it out again.
   usage: node patch.js [page] [home]   the parts that should be there; none = take everything out
   Prints "changed" when Glasshouse has to be restarted. Glasshouse updates bring its own files back; then this runs again. */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var inputs = require('../tools/inputs.js'), ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app');
var G = process.env.GLASSHOUSE || '/var/lib/tvweb', want = process.argv.slice(2);
var TAG = 'WEBOS-QUICK-MENU', changed = false, problems = [];
function has(p) { return want.indexOf(p) >= 0; }
function read(f) { return fs.readFileSync(f, 'utf8'); }

// One file: our old pieces out, the wanted ones in, checked, and only then written.
function file(name, pieces, code) {
  var f = path.join(G, name), was, s;
  try { was = read(f); } catch (e) { return problems.push(name + ' not found'); }
  s = was.replace(new RegExp('^.*/\\* ' + TAG + ' \\*/\\r?\\n', 'gm'), '').replace(new RegExp('<!-- ' + TAG + ' -->[\\s\\S]*?<!-- /' + TAG + ' -->\\r?\\n', 'g'), '');
  pieces.forEach(function (p) {
    if (s.split(p.at).length !== 2) return problems.push(name + ': this version of Glasshouse is different, left out: ' + p.what);
    s = s.replace(p.at, function (at) { return p.before ? p.add + at : at + p.add; });
  });
  if (s === was) return;
  if (code) try { new vm.Script('(function (exports, require, module) {' + s.replace(/^#!.*/, '') + '\n})'); } catch (e) { return problems.push(name + ' left alone: ' + e.message); }
  var st = fs.statSync(f); fs.writeFileSync(f + '.new', s); fs.chmodSync(f + '.new', st.mode & 511); fs.renameSync(f + '.new', f); changed = true;
}
function line(s) { return s + ' /* ' + TAG + ' */\n'; }
function block(s) { return '<!-- ' + TAG + ' -->\n' + s + '\n<!-- /' + TAG + ' -->\n'; }

// The logos for the home's tiles, inside the page, so they are there from its first picture.
function icons() {
  var presets = inputs.config.presets, saved = inputs.saved(), known = {}, own = {};
  function img(logo, h) {
    var f = path.join(APP, logo.replace(/\?.*/, '')), type = /\.svg$/.test(f) ? 'image/svg+xml' : 'image/png';
    return '<i class="dico brand"><img alt="" style="height:' + Math.round((h || 46) * 1.1) + 'px" src="data:' + type + ';base64,' + fs.readFileSync(f).toString('base64') + '"></i>';
  }
  Object.keys(presets).forEach(function (k) { known[k] = img(presets[k].logo, presets[k].h); });
  Object.keys(saved).forEach(function (id) {
    var m = saved[id], p = presets[m.preset] || {}, logo = m.logo || p.logo;
    if (logo || m.preset) own[id.slice(-1)] = logo ? img(logo, m.h || p.h) : '';   // '': Glasshouse's own icon
  });
  function js(o) { return JSON.stringify(o).replace(/</g, '\\u003c'); }
  return '<script>(function (known, own, plain) {\n' +
    'var window = {};\n' + read(path.join(APP, 'config.js')) +
    'if (plain) this.glasshouseDevIcon = function (d) {\n' +
    '  var n = /^hdmi_?([1-4])$/i.exec(d && (d.input || d.id) || "");\n' +
    '  return (n && own.hasOwnProperty(n[1]) ? own[n[1]] : known[window.MENU_CONFIG.recognise(d && d.name)]) || plain(d);\n' +
    '};\n}).call(window, ' + js(known) + ', ' + js(own) + ', window.glasshouseDevIcon);</script>';
}
var ICONS = '<script src="/assets/devicons.js"></script>\n', logos = has('home') && { what: 'logos', at: ICONS, add: block(icons()) }, part = path.join(__dirname, 'home');
file('assets/home.html', logos ? [{ what: 'design', at: '</head>', before: true,
  add: block('<style>\n' + read(path.join(part, 'style.css')) + '</style>\n<script>\n' + read(path.join(part, 'preview.js')) + '</script>') }, logos] : []);
file('assets/ui.html', logos ? [logos] : []);
file('lib/home.js', logos ? [
  { what: 'Settings tile', at: 'var LG_SIDEBAR_APPS = [\n', add: line("  { id: 'com.palm.app.settings', icon: true, overlay: true },") },
  { what: 'Settings tile opening this menu', at: "      launchApp(id, opened('app', id, cb));", before: true,
    add: line("      if (id === 'com.palm.app.settings' && / \\/usr\\/palm\\/applications\\/com\\.(?:webos\\.app\\.quicksettings|palm\\.app\\.settings) /.test(require('fs').readFileSync('/proc/mounts', 'utf8'))) return launch(require('fs').existsSync('/usr/palm/applications/com.webos.app.quicksettings') ? 'com.webos.app.quicksettings' : 'com.palm.app.settings', { view: 'full' }, opened('app', id, cb));") }] : [], true);
file('lib/routes.js', has('page') ? [{ what: 'logo page', at: '  if (handleStaticRoute(req, res, u, pathname) !== NOT_HANDLED) return;\n',
  add: line("  if (/^\\/(api\\/)?quick-menu(\\/|$)/.test(pathname)) { try { return require('" + ROOT + "/logo-page/server.js').handle(req, res, pathname, { allowed: authed(u.query, req), body: readJsonBody }); } catch (e) { return send(res, 500, JSON.stringify({ ok: false, error: 'quick menu: ' + e.message })); } }") }] : [], true);
problems.forEach(function (p) { console.log('note: ' + p); });
console.log(changed ? 'changed' : 'same');
