/* Puts the menu on the TV and takes it off again, for people without SSH. The work is done by project/install.sh,
   which Homebrew Channel runs. English-only build for LG 75NANO913PA. */
(function () {
  'use strict';
  var W = {
    checking: 'Checking…', working: 'One moment…', none: 'Not installed yet', on: 'Installed', version: 'version ',
    root: 'Homebrew Channel has no root access on this TV. Open Homebrew Channel, check in its settings that "Root status" is ok, and restart the TV.',
    failed: 'That did not work',
    full: 'Install with Glasshouse', fullText: 'The quick menu and the full panel, the Glasshouse Home design, black screens with a logo when you change inputs, and no more input banner from LG.',
    needs: 'Glasshouse is not installed on this TV. Choose the option without it.',
    alone: 'Install without Glasshouse', aloneText: 'The quick menu and the full panel, black screens with a logo when you change inputs, and no more input banner from LG.\n\nGlasshouse is not needed. If you have it, it is not changed.',
    safe: '\n\nYour TV\'s settings stay as they are, and nothing of LG\'s is deleted. Afterwards, short-press Settings for Quick Menu or long-press for LG Settings.',
    done: 'Done. Short-press Settings for Quick Menu, long-press for LG Settings.',
    update: 'Update', updateText: 'Installs the version that came with this app. Your logos and the menu\'s settings stay.',
    logos: 'Your logos', logosText: 'Change the name and the logo of each input from your phone or computer. Press OK to open the page.',
    scan: 'Point your phone\'s camera at the code, or open this address on the same network. The page works while this screen is open.',
    remove: 'Remove', removeText: 'Brings LG\'s menu back and undoes everything else. Do this before you uninstall this app.',
    sure: 'Press OK again to remove', removed: 'Removed. LG\'s menu is back.'
  };
  function $(id) { return document.getElementById(id); }
  var DIR = decodeURI(location.pathname).replace(/[^\/]*$/, '') + 'project', HOME = '/var/lib/webos-quick-menu/install.sh';
  var tv = {}, busy = false, page = false, sure = false, alive = 0;

  function run(command, then) {
    var b = new PalmServiceBridge();
    b.onservicecallback = function (m) { var r = {}; try { r = JSON.parse(m); } catch (e) {} then(r.returnValue !== false && !r.errorText, String(r.stdoutString || ''), String(r.stderrString || r.errorText || '')); };
    b.call('luna://org.webosbrew.hbchannel.service/exec', JSON.stringify({ command: command }));
  }
  function check(then) {
    run("id -u; [ -f /var/lib/tvweb/lib/home.js ] && echo glasshouse; cat '" + DIR + "/VERSION' | sed 's/^/mine: /'; [ -f " + HOME + " ] && sh " + HOME + ' status', function (ok, out) {
      function line(name) { return (new RegExp('^' + name + ': (.*)$', 'm').exec(out) || [])[1] || ''; }
      tv = { root: ok && /^0\n/.test(out), glasshouse: /^glasshouse$/m.test(out), parts: line('parts').trim(), version: line('version'), mine: line('mine') };
      then();
    });
  }
  function install(what) {
    return function () {
      work("sh '" + DIR + "/install.sh' " + what, function (ok, out, err) { return ok && tv.parts ? W.done : W.failed + ': ' + (err || out).slice(-300); });
    };
  }
  function work(command, words) {
    busy = true; say(W.working);
    run(command + ' 2>&1', function (ok, out, err) { check(function () { busy = false; draw(); say(words(ok, out, err)); }); });
  }
  function say(t) { $('state').textContent = t; }

  function options() {
    if (!tv.root) return [];
    if (!tv.parts) return [
      { name: W.full, text: tv.glasshouse ? W.fullText + W.safe : W.needs, off: !tv.glasshouse, press: install('all') },
      { name: W.alone, text: W.aloneText + W.safe, press: install('no-glasshouse') }
    ];
    return [
      { name: W.logos, text: W.logosText, press: openPage },
      { name: W.update, text: W.updateText + '\n\n' + tv.version + ' → ' + tv.mine, off: tv.version === tv.mine, press: install(tv.parts) },
      { name: W.remove, text: W.removeText, press: function () {
        if (!sure) { sure = true; return say(W.sure); }
        work('sh ' + HOME + ' remove', function (ok, out, err) { return tv.parts ? W.failed + ': ' + (err || out).slice(-300) : W.removed; });
      } }
    ];
  }
  function draw() {
    var list = $('list'); list.innerHTML = '';
    options().forEach(function (o) {
      var b = document.createElement('button');
      b.textContent = o.name; b.className = o.off ? 'off' : '';
      b.onfocus = function () { sure = false; closePage(); $('title').textContent = o.name; $('text').textContent = o.text; };
      b.onmouseenter = function () { b.focus(); };
      b.onclick = function () { if (!busy && !o.off) o.press(); };
      list.appendChild(b);
    });
    say(!tv.root ? W.failed : tv.parts ? W.on + ' · ' + W.version + tv.version : W.none);
    if (!tv.root) { $('title').textContent = 'Homebrew Channel'; $('text').textContent = W.root; }
    var first = list.querySelector('button:not(.off)'); if (first) first.focus();
  }

  function openPage() {
    if (page) return;
    busy = page = true; say(W.working);
    run('sh ' + HOME + ' page app', function (ok, out) {
      busy = false;
      var url = (/^http:\S+/.exec(out) || [])[0];
      if (!url) { page = false; return say(W.failed + ': ' + out); }
      if (!page) return run('sh ' + HOME + ' page off', function () {});
      say(W.on + ' · ' + W.version + tv.version);
      $('text').textContent = W.scan; $('url').textContent = url; $('code').hidden = false;
      alive = setInterval(function () { new Image().src = url + '&t=' + Date.now(); }, 5000);
      var g = $('code').getContext('2d'), m = qr(url), z = 348 / (m.length + 8);
      g.fillStyle = '#fff'; g.fillRect(0, 0, 348, 348); g.fillStyle = '#000';
      m.forEach(function (row, y) { row.forEach(function (on, x) { if (on) g.fillRect(Math.round((x + 4) * z), Math.round((y + 4) * z), Math.ceil(z), Math.ceil(z)); }); });
    });
  }
  function closePage() {
    if (!page) return;
    page = false; clearInterval(alive); $('code').hidden = true; $('url').textContent = '';
    if (!busy) run('sh ' + HOME + ' page off', function () {});
  }

  document.addEventListener('keydown', function (e) {
    var all = [].slice.call(document.querySelectorAll('#list button')), at = all.indexOf(document.activeElement);
    if (e.keyCode === 38 || e.keyCode === 40) { e.preventDefault(); if (!busy && all.length) all[Math.max(0, Math.min(all.length - 1, at + (e.keyCode === 38 ? -1 : 1)))].focus(); }
    else if (e.keyCode === 461 || e.keyCode === 27) { e.preventDefault(); closePage(); setTimeout(function () { if (window.PalmSystem && window.PalmSystem.platformBack) window.PalmSystem.platformBack(); else window.close(); }, 120); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { closePage(); var f = document.activeElement; if (f && f.onfocus) f.onfocus(); } });
  say(W.checking); check(draw);
})();
