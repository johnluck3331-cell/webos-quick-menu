(function () {
  var cfg = window.MENU_CONFIG, fromTv = window.MENU_TV || {}, HOME = 'com.webos.app.home', SLIDE = 120, SLIDE_OUT = 100, HOLD = 600, MAX_PINS = 3;
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, ESC: 27 };
  var $ = function (q) { return document.querySelector(q); };

  function icon(paths) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var ICON = {
    backlight: icon('<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"/>'),
    picture: icon('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 16.5l4.7-4.4 3.6 3.3 3.4-3 5.3 4.6"/><circle cx="15.5" cy="9" r="1.2"/>'),
    sound: icon('<path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5zM15.5 9.2a4 4 0 010 5.6M18 6.7a7.5 7.5 0 010 10.6"/>'),
    lgSound: icon('<path d="M3.5 9.5v5h3L11 18.5v-13L6.5 9.5z"/><path d="M16 5.5v13l4-3.5-5.5-5M16 5.5l4 3.5-5.5 5"/>'),
    haylou: icon('<path d="M4.5 14a7.5 7.5 0 0115 0"/><rect x="3.5" y="13.5" width="3.5" height="6" rx="1.5"/><rect x="17" y="13.5" width="3.5" height="6" rx="1.5"/>'),
    screenOff: icon('<rect x="3" y="4.5" width="18" height="12.5" rx="2.5"/><path d="M9 20.5h6M9.8 8.5l4.4 4.5M14.2 8.5L9.8 13"/>'),
    sleepTimer: icon('<path d="M19.5 14.2A8 8 0 119.8 4.5a6.4 6.4 0 009.7 9.7z"/>'),
    gear: icon('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-2.8 1.17V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-2.9-1.08l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 002.8 1.17l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9c.26.6.85 1 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>'),
    back: icon('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
    check: icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    hdmi: icon('<path d="M4 8h16v5l-2.5 3h-11L4 13zM8 11h8"/>'),
    tone: icon('<path d="M12 3.5s6.5 6.3 6.5 10.8a6.5 6.5 0 01-13 0C5.5 9.8 12 3.5 12 3.5z"/><path d="M12 17.5a3.2 3.2 0 003.2-3.2"/>'),
    motion: icon('<circle cx="15" cy="12" r="5.5"/><path d="M3 8h4M2.5 12h4M3 16h4"/>'),
    gaming: icon('<path d="M7.5 7h9a5 5 0 015 5.5l-.4 3.3a2.3 2.3 0 01-4.2 1L15.5 15h-7l-1.4 1.8a2.3 2.3 0 01-4.2-1l-.4-3.3A5 5 0 017.5 7z"/><path d="M8.5 9.7v2.6M7.2 11h2.6M15.5 11h.01"/>'),
    tv: icon('<rect x="3" y="4.5" width="18" height="12.5" rx="2.5"/><path d="M9 20.5h6"/>'),
    menu: icon('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    calibration: icon('<path d="M13.5 6.5l4 4M4 20l1-4L16.2 4.8a1.9 1.9 0 012.7 0l.3.3a1.9 1.9 0 010 2.7L8 19z"/>'),
    network: icon('<path d="M3.5 9.5a12.5 12.5 0 0117 0M6.5 13a8 8 0 0111 0M9.5 16.3a3.7 3.7 0 015 0"/><path d="M12 19.3h.01"/>'),
    cable: icon('<rect x="9" y="3.5" width="6" height="5" rx="1.2"/><rect x="3.5" y="15.5" width="6" height="5" rx="1.2"/><rect x="14.5" y="15.5" width="6" height="5" rx="1.2"/><path d="M12 8.5V12M6.5 15.5V12h11v3.5"/>'),
    hdrDynamicToneMapping: icon('<path d="M3 18c5 0 6-12 18-12"/><path d="M3 21h18M3 21V4"/>'),
    blackStabilizer: icon('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 000 16z" fill="currentColor"/>'),
    inputOptimization: icon('<path d="M13 3L5.5 13.5H11L10 21l8-11h-5.5z"/>'),
    fpsCounter: icon('<path d="M4.5 17a8.5 8.5 0 1115 0"/><path d="M12 14l4-5"/>'),
    info: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 11.3V16M12 8.2h.01"/>'),
    lock: icon('<rect x="6" y="11" width="12" height="8.5" rx="2"/><path d="M8.5 11V8.5a3.5 3.5 0 017 0V11"/>')
  };
  ICON.gameGenre = ICON.gaming;
  ICON.localDimming = ICON.backlight;
  ICON.motionPro = ICON.motion;
  ICON.freesync = ICON.inputOptimization;
  // A picture mode can carry a logo (mine/tv.js), which then stands for the word it spells.
  function mark(k, v) { var f = k === 'pictureMode' && (fromTv.modeLogos || {})[v]; return f ? '<img class="mark" src="' + f + '" alt="">' : ''; }
  function valueName(k, v) { var s = Labels.value(k, v); return mark(k, v) ? s.replace(/^ISF /, '') : s; }
  function bars(n) {
    return '<svg class="bars" viewBox="0 0 22 18" fill="currentColor">' + [0, 1, 2].map(function (i) {
      return '<rect x="' + i * 8 + '" y="' + (12 - i * 6) + '" width="5" height="' + (6 + i * 6) + '" rx="1.5"' + (i < n ? '' : ' opacity=".25"') + '/>';
    }).join('') + '</svg>';
  }
  // Drawn to their exact edges, so the space around them is the space you see.
  var STEP = ['M7.5 2L1.5 9l6 7', 'M1.5 2l6 7-6 7'].map(function (d) {
    return '<svg class="step" viewBox="0 0 9 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  });

  function el(cls, html) { var e = document.createElement('div'); e.className = cls; e.innerHTML = html || ''; return e; }
  function text(e, s) { if (e.textContent !== s) e.textContent = s; }

  /* ---- what is known about the TV: vals and desc by category and key ---- */
  var vals = {}, desc = {}, ctx = { input: '', signal: '', pictureMode: '', app: '' }, inputs = [], cards = {};
  // Settings that are not in the TV's settings service: this menu's own, and the network.
  var local = { menu: function (k, v) { saveOwn(); if (btSpec(k)) applyBtQuick(k, v === 'on'); }, net: function (k, v) { Net.write(k, v); } };
  // Nothing is changed from a remembered value: every key has to be read since the menu opened, because the
  // input, or another remote, may have changed it. known: key -> the opening it was last read in.
  var known = {}, session = 0;
  function still(mine) { return mine === session && opened; }
  function whenKnown(row, action) {
    var s = row.spec, keys = s.k && !local[s.c] ? s.needs || [s.k] : [];
    if (unsure && byMode(s.c)) return waiting.push(function () { whenKnown(row, action); });
    function all() { return keys.every(function (k) { return known[s.c + '.' + k] === session; }); }
    if (all()) return action();
    read([row]).then(function () { if (opened && all()) { updateAll(); if (row.usable()) action(); } });
  }
  /* After an input change the TV takes some seconds to make up its mind: a PS5 is reported as game, not a game, and game
     again. Until it has been quiet for a moment the menu keeps what it last knew of this input, and what is changed
     meanwhile waits too: it would end up in the wrong picture mode. */
  var QUIET = 1500, LONGEST = 6000, unsure = false, since = 0, heardAt = 0, calmTimer = 0, waiting = [], heldLive = {};
  function byMode(c) { return c === 'picture' || c === 'other'; }
  function guarded(c) { return unsure && !blind && byMode(c); }   // what is remembered is better than what may be wrong
  function calm() { return !unsure || Date.now() - heardAt > QUIET || Date.now() - since > LONGEST; }
  function doubt(anew) {
    heardAt = Date.now();
    if (anew || !unsure) { since = heardAt; heldLive = {}; }
    unsure = true;
    clearTimeout(calmTimer); calmTimer = setTimeout(decided, QUIET + 20);
  }
  function decided() {
    clearTimeout(calmTimer);
    if (!unsure || !opened) return;   // while hidden: the next opening looks
    if (!calm()) { calmTimer = setTimeout(decided, 100); return; }
    var mine = session;
    // The signal is a new one: listen to that, and give it a moment to answer, so that everything changes in one go.
    startLive();
    calmTimer = setTimeout(function () {
      if (!still(mine)) return;
      if (!calm()) return decided();
      trust();
      Promise.all(decide().map(function (f) { return f(); })).then(function () { arrived(mine); });
    }, 300);
  }
  function trust() {
    unsure = false;
    Object.assign(live, heldLive); heldLive = {};
    if (said && here(said) && !TV.busy('picture', 'pictureMode')) takeMode(said);
  }
  function arrived(mine) {
    if (!still(mine)) return;
    ready = true; blind = false; updateAll();
    var w = waiting; waiting = [];
    w.forEach(function (f) { f(); });
  }
  function choice(values) { return { visible: true, active: true, values: values }; }
  function put(into, category, from) { into[category] = Object.assign(into[category] || {}, from); }

  /* What the menu remembers. The page's storage is the quick copy; the TV empties it at every restart, so a file has it too. */
  function recollect(key) { try { return JSON.parse(localStorage[key]); } catch (e) { return (window.MENU_MEMORY || {})[key] || {}; } }
  function keep(key, value) { try { localStorage[key] = JSON.stringify(value); } catch (e) {} }
  var filed = '', filedAt = 0;
  function file() {   // after closing: when a setting or an input is new, otherwise now and then
    var what = JSON.stringify([own, Object.keys(seen.by), seen.last]);
    if (what === filed && Date.now() - filedAt < 600000) return;
    filed = what; filedAt = Date.now();
    TV.remember('window.MENU_MEMORY = ' + JSON.stringify({ quickMenu: own, quickMenuSeen: seen }) + ';\n').catch(function () {});
  }

  /* This menu's own settings go through the same rows as the TV's. */
  var own = { menuBrightness: 100, brightnessStep: String(cfg.brightnessStep || 5), language: cfg.lang || 'auto', shrink: 'off', lgSound: 'off', haylou: 'off', pins: [] };
  Object.assign(own, recollect('quickMenu'));
  if (own.lgSound !== 'on') own.lgSound = 'off';
  if (own.haylou !== 'on') own.haylou = 'off';
  vals.menu = own;
  desc.menu = { menuBrightness: { visible: true, active: true, min: 30, max: 100 }, brightnessStep: choice(['1', '2', '5', '10']), language: choice(['auto', 'en', 'pt']), shrink: choice(['on', 'off']), lgSound: choice(['off', 'on']), haylou: choice(['off', 'on']) };
  function applyOwn() {
    var k = own.menuBrightness / 100, root = document.documentElement.style;
    function grey(r, g, b) { return 'rgb(' + [r, g, b].map(function (x) { return Math.round(x * k); }).join(',') + ')'; }
    root.setProperty('--fg', grey(234, 236, 239)); root.setProperty('--dim', grey(142, 149, 162));
    root.setProperty('--faint', grey(94, 102, 115)); root.setProperty('--line', grey(45, 51, 66)); root.setProperty('--logo', k);
    Labels.use(own.language);
  }
  function saveOwn() { keep('quickMenu', own); applyOwn(); }

  /* ---- rows that are not a setting: what each shows (null hides it) and what OK does ---- */
  function plain(s) { var e = el(''); e.textContent = s; return e.innerHTML ? '<span class="value">' + e.innerHTML + '</span>' : null; }
  function video(f) { return function () { var v = seenTv && seenTv.video, i = v && (v.videoInfo || {}); return v ? plain(f(v, i)) : null; }; }
  var ACTS = {
    copyAll: { show: function () { return ''; }, press: function (s, row) {
      ask(row, row.label(), Labels.help('copyAll'), Labels.name('copyNow'), function () { closeList(); TV.set('picture', 'applyToAllInput', 'picture').catch(function () {}); });
    } },
    resetPicture: { show: function () { return (plain(valueName('pictureMode', ctx.pictureMode)) || '').replace('>', '>' + mark('pictureMode', ctx.pictureMode)); }, press: function (s, row) {
      ask(row, row.label(), Labels.help('resetPicture'), Labels.name('resetNow'), function () { closeList(); TV.resetPicture().catch(function () {}).then(function () { allRead = -1; readAll(); }); });
    } },
    bluetooth: { show: function () { var c = paired && paired.filter(function (d) { return d.state === 'connected'; })[0]; return plain(c ? c.name : Labels.name('none')); }, press: function (s, row) { openBluetooth(row); } },
    net: { title: function (s) { var n = Net && Net.net(s.slot); return n ? n.name : ''; }, show: function (s) { var n = Net && Net.net(s.slot); return n ? Net.show(n) : null; },
      press: function (s, row) { Net.press(Net.net(s.slot), row); } },
    otherNet: { show: function () { return vals.net && vals.net.wifi === 'on' ? '' : null; }, press: function (s, row) { Net.password(row, { hidden: true }); } },
    ip: { show: function () { var l = Net && Net.link(); return l ? plain(l.ipAddress) : null; }, press: function (s, row) { Net.editIp(row); } },
    mac: { show: function () { return Net ? plain(Net.mac()) : null; } },
    resolution: { show: video(function (v) { return v.width + ' × ' + v.height + ' · ' + Math.round(v.frameRate) + ' Hz'; }) },
    hdmiPort: { show: function () {
      var m = /^hdmi(\d)/i.exec(ctx.input); if (!m) return null;
      var n = Number(m[1]);
      return plain('HDMI ' + n + (n >= 3 ? (n === 3 ? ' · HDMI 2.1 · 4K 120Hz · eARC' : ' · HDMI 2.1 · 4K 120Hz') : ' · HDMI 2.0 · 4K 60Hz'));
    } },
    format: { show: video(function (v, i) { return String(i.pixelEncoding || '').replace(/(YCbCr)(\d)(\d)(\d)/, '$1 $2:$3:$4'); }) },
    range: { show: video(function (v, i) { return rangeName(i.hdrType); }) },
    variable: { show: function () { return live.video && live.video.connectedSource === 'HDMI' ? plain(vrr() ? (/sync/i.test(vrr()) ? vrr() : 'VRR') : Labels.value('', 'off')) : null; } },
    model: { show: function () { return seenTv ? plain((seenTv.system.modelName || '').split('.')[0]) : null; } },
    software: { show: function () { return seenTv ? plain([seenTv.system.firmwareVersion, seenTv.system.sdkVersion && 'webOS ' + seenTv.system.sdkVersion.replace(/\.0$/, '')].filter(Boolean).join(' · ')) : null; } },
    restart: { show: function () { return ''; }, press: function (s, row) { ask(row, row.label(), Labels.help('restart'), Labels.name('restartNow'), function () { close(TV.restart); }); } },
    openLg: { show: function () { return ''; }, press: function () { close(TV.openLgSettings); } }
  };

  /* ---- a row: one setting, drawn from what the TV says about it ---- */
  function specId(s) { return s.c + '.' + s.k; }
  function makeRow(spec, iconName) {
    var info = spec.act && ACTS[spec.act];
    var row = { spec: spec, el: el('item row' + (spec.big ? ' big' : '') + (spec.gap ? ' gap' : '') + (spec.act ? ' act' : ''), (iconName ? ICON[iconName] : '') + '<span class="name"></span><div class="ctl"></div>') };
    var name = row.el.querySelector('.name'), ctl = row.el.querySelector('.ctl'), kind = null, d, parts = {};
    var label = spec.name || spec.k || spec.act;
    row.el.row = row;
    // The key in use, and the place in it when it holds a list.
    function real() { return spec.map ? spec.map(vals[spec.c] || {}, desc[spec.c] || {}) : { k: spec.k }; }
    row.label = function () { return info && info.title ? info.title(spec) : spec.pinned ? Labels.short(label) : Labels.name(label); };
    row.help = function () { return Labels.help(label); };
    row.value = function () { var r = real(), v = (vals[spec.c] || {})[r.k]; return r.at === undefined ? v : (v || [])[r.at]; };
    row.values = function () {
      var v = d.values.slice();
      if (spec.only) v = v.filter(function (x) { return spec.only.indexOf(x) >= 0 || x === row.value(); });
      return v;
    };

    function build(k) {
      kind = k; ctl.innerHTML = ''; parts = {};
      var inner = k === 'number' ? '<div class="track"><div class="fill"></div></div><span class="num"></span>'
        : k === 'switch' ? '<span class="value"></span><div class="switch"><div class="knob"></div></div>' : '<span class="value"></span>';
      ctl.innerHTML = STEP[0] + inner + STEP[1];
      ['track', 'fill', 'num', 'value', 'switch'].forEach(function (c) { parts[c] = ctl.querySelector('.' + c); });
      parts.prev = ctl.firstChild; parts.next = ctl.lastChild;
      row.el.classList.toggle('both', k === 'number' && d.min < 0);
      row.el.classList.toggle('flip', k === 'switch');
    }
    function isOn(v) { return v === true || v === 'on' || v === 'true'; }
    function ends(first, final) { parts.prev.classList.toggle('end', first); parts.next.classList.toggle('end', final); }
    row.update = function () {
      text(name, row.label());
      if (info) {
        var html = info.show(spec);
        row.el.hidden = html === null;
        row.el.classList.toggle('plain', !info.press);
        if (html !== null && ctl.html !== html) { ctl.html = html; ctl.innerHTML = html; }
        return;
      }
      if (spec.quick && blind && !local[spec.c]) { row.el.hidden = true; return; }
      if (!spec.k) { row.el.hidden = false; return; }
      d = (desc[spec.c] || {})[real().k];
      // Levels the TV numbers but does not list
      if (d && d.max === undefined && !d.values.length && spec.k === 'wbPoint')
        d.values = ((vals.picture || {})[/10pt$/.test(real().k) ? 'whiteBalanceRed10pt' : 'whiteBalanceRed'] || []).map(function (x, i) { return String(i); });
      var v = row.value(), show = !!d && v !== undefined && typeof v !== 'object' && (d.visible || spec.k === 'wbPoint') && (!spec.when || spec.when(ctx));
      if (show && /^uhdDeepColorHDMI/.test(spec.k || '') && (desc.other || {}).uhdDeepColor && desc.other.uhdDeepColor.visible) show = false;
      row.el.hidden = !show;
      if (!show) return;
      row.el.classList.toggle('off', !d.active);
      row.el.classList.toggle('pinned', !spec.quick && own.pins.indexOf(specId(spec)) >= 0);
      var k = d.max !== undefined ? 'number' : d.values.length === 2 && d.values.every(function (x) { return /^(on|off|true|false)$/.test(String(x)); }) ? 'switch' : 'choice';
      if (k !== kind) build(k);
      if (k === 'number') {
        text(parts.num, String(v)); ends(Number(v) <= d.min, Number(v) >= d.max);
        parts.fill.style.transform = 'scaleX(' + (d.min < 0 ? Number(v) / d.max : (Number(v) - d.min) / (d.max - d.min)) + ')';
      } else if (k === 'switch') {
        text(parts.value, Labels.value(spec.k, isOn(v) ? 'on' : 'off'));
        parts.switch.classList.toggle('on', isOn(v)); ends(!isOn(v), isOn(v));
      } else {
        var list = row.values(), i = list.indexOf(v);
        var word = v === null || v === '' ? '' : valueName(spec.k, v), sign = mark(spec.k, v);
        if (parts.sign !== sign || parts.value.lastChild.textContent !== word) {
          parts.sign = sign; parts.value.innerHTML = sign + '<span></span>'; parts.value.lastChild.textContent = word;
        }
        ends(i <= 0, i === list.length - 1);
      }
      if (spec.pinned) fit();
    };
    // In the narrow quick menu a long name wins from the slider, or from the word beside a switch.
    // Measured with both arrows there, so that nothing is cut when the row is selected.
    var fitted = '';
    function fit() {
      var key = row.label() + kind + (kind === 'choice' ? parts.value.textContent : '') + main.classList.contains('game');
      if (key === fitted || !name.clientWidth) return;
      fitted = key;
      row.el.classList.remove('slim');
      row.el.classList.add('sizing');
      var tooLong = name.scrollWidth > name.clientWidth;
      row.el.classList.remove('sizing');
      row.el.classList.toggle('slim', tooLong);
    }
    row.usable = function () { return !row.el.hidden && !(info && !info.press) && !row.el.classList.contains('off'); };

    row.write = function (v) {
      var cur = row.value();
      if (String(v) === String(cur)) return;
      if (typeof cur === 'string') v = String(v);   // the TV keeps some numbers as text, and wants them back that way
      var r = real(), whole = v;
      if (r.at !== undefined) { whole = vals[spec.c][r.k].slice(); whole[r.at] = Number(v); }
      vals[spec.c][r.k] = whole;
      if (local[spec.c]) { local[spec.c](spec.k, v); return updateAll(); }
      if (spec.k === 'pictureMode') setMode(v, true);
      TV.setSoon(spec.c, r.k, whole, spec.app);
      // LG's menus mark a picture mode once something in it was changed: "copy to all inputs" and their Reset look at it.
      var marked = vals.picture && vals.picture.pictureSettingModified, m = ctx.pictureMode;
      if (spec.c === 'picture' && !spec.app && spec.k !== 'pictureMode' && marked && marked[m] === false) {
        marked = Object.assign({}, marked); marked[m] = true;
        vals.picture.pictureSettingModified = marked;
        TV.setSoon('picture', 'pictureSettingModified', marked);
      }
      if (kind === 'number') shrink();
      updateAll();
      rereadSoon(spec);
    };
    // Left and right. A long press on a long range picks up speed.
    var run = 0, last = 0, dir = 0;
    row.steps = function () { return kind === 'number' || kind === 'choice'; };
    if (spec.k) row.nudge = function (by) { whenKnown(row, function () { nudge(by); }); };
    function nudge(by) {
      if (kind === 'choice') {
        var list = row.values(), i = list.indexOf(row.value()) + by;
        if (list[i] !== undefined) row.write(list[i]);
        return;
      }
      var now = Date.now();
      run = dir === by && now - last < 220 ? run + 1 : 0; last = now; dir = by;
      var step = spec.k === 'backlight' ? Number(own.brightnessStep) : spec.step || (run >= 6 && d.max - d.min > 40 ? 5 : 1);
      row.write(Math.max(d.min, Math.min(d.max, Number(row.value()) + by * step)));
    }
    row.toggle = function () {
      var v = row.value();
      row.write(d.values.filter(function (x) { return isOn(x) !== isOn(v); })[0]);
    };
    row.press = function () {
      if (spec.press) return spec.press();
      if (info) return info.press && info.press(spec, row);
      if (spec.launch) return leaveTo(spec.launch);
      whenKnown(row, function () { if (kind === 'switch') row.toggle(); else if (kind === 'choice') openList(row); });
    };
    function near(el, e) {
      var b = el && el.getBoundingClientRect();
      return !!b && b.width > 0 && e.clientX >= b.left - 18 && e.clientX <= b.right + 24 && e.clientY >= b.top - 22 && e.clientY <= b.bottom + 22;
    }
    row.point = function (e) {   // pointer click
      if (kind && kind !== 'switch' && (parts.prev.contains(e.target) || near(parts.prev, e))) row.nudge(-1);
      else if (kind && kind !== 'switch' && (parts.next.contains(e.target) || near(parts.next, e))) row.nudge(1);
      else if (kind === 'number') {
        var b = parts.track.getBoundingClientRect();
        if (e.clientX >= b.left - 12 && e.clientX <= b.right + 12)
          whenKnown(row, function () { row.write(Math.max(d.min, Math.min(d.max, Math.round(d.min + (e.clientX - b.left) / b.width * (d.max - d.min))))); });
      } else row.press();
    };
    row.update();
    return row;
  }

  // As an option: while a value of the picture changes, only its row stays, so the picture can be judged.
  var shrinkTimer = 0;
  function shrink() {
    if (own.shrink !== 'on' || mode !== 'full' || list || !pages[current].def.perInput) return;
    full.classList.add('solo');
    clearTimeout(shrinkTimer);
    shrinkTimer = setTimeout(grow, 1500);
  }
  function grow() { clearTimeout(shrinkTimer); full.classList.remove('solo'); }

  /* ---- the quick menu ---- */
  var main = $('#main'), grid = el(''), quickRows = [], pinRows = [];
  // The top bar: the time, the network and the way to the full panel.
  var bar = el('', '<span class="time"></span>'), wifi = el('item top', ''), gear = el('item top gear', ICON.gear), opener = gear;
  bar.id = 'bar'; bar.appendChild(wifi); bar.appendChild(gear);
  wifi.press = function () { opener = wifi; openFull(PAGES.map(function (p) { return p.id; }).indexOf('network')); };
  gear.press = function () { opener = gear; openFull(); };
  var region = {}, clock = null;
  function drawClock() {
    var key = region.locale + '|' + region.clock;
    if (!clock || clock.key !== key) {   // making a formatter is slow, using it is not
      var how = { hour: '2-digit', minute: '2-digit' };
      if (region.clock === '12' || region.clock === '24') how.hour12 = region.clock === '12';
      try { clock = new Intl.DateTimeFormat(region.locale || [], how); } catch (e) { clock = new Intl.DateTimeFormat([], how); }
      clock.key = key;
    }
    text(bar.firstChild, clock.format(new Date()));
  }
  function drawWifi() {
    var n = Net.signal(), key = n.kind + n.bars;
    if (wifi.key === key) return;
    wifi.key = key;
    function arc(i, d) { return '<path d="' + d + '"' + (n.bars >= i ? '' : ' opacity=".28"') + '/>'; }
    wifi.innerHTML = n.kind === 'cable' ? ICON.cable : icon(arc(3, 'M3.5 9.5a12.5 12.5 0 0117 0') + arc(2, 'M6.5 13a8 8 0 0111 0') + arc(1, 'M9.5 16.3a3.7 3.7 0 015 0') + arc(0, 'M12 19.3h.01') + (n.kind === 'off' ? '<path d="M4.5 4.5l15 15"/>' : ''));
  }
  grid.id = 'inputs';
  // The game readout: the frames the console really makes, and the rate it sends them at.
  var hero = el('', '<div class="fig"><b></b><i>FPS</i></div><div class="fig hz"><b></b><i>Hz</i></div>');
  hero.id = 'hero'; hero.hidden = true;
  var line = el(''); line.id = 'line';
  function rule() { var e = el('rule'); main.appendChild(e); return e; }   // space between groups
  [bar, grid].forEach(function (e) { main.appendChild(e); });
  rule(); main.appendChild(hero); var underHero = rule();

  // LG shows its game menu in the Game Optimizer picture modes; this menu then shows what matters while playing.
  function gaming() { return /game/i.test(ctx.pictureMode || ''); }
  function playing(c, k, more) { return Object.assign({ c: c, k: k, game: true, when: gaming }, more); }
  function watching() { return !gaming(); }
  function quick(spec, iconName) { spec.quick = true; var r = makeRow(spec, iconName); main.appendChild(r.el); quickRows.push(r); return r; }
  applyOwn();
  var brightness = quick({ c: 'picture', k: 'backlight', big: true, when: watching }, 'backlight');
  quick({ c: 'picture', k: 'pictureMode', name: 'picture', when: watching }, 'picture');
  quick(playing('picture', 'hdrDynamicToneMapping', { name: 'tones', when: function () { return gaming() && !/^sdr/i.test(ctx.range || ''); } }), 'hdrDynamicToneMapping');
  quick(playing('other', 'blackStabilizer', { name: 'darkAreas' }), 'blackStabilizer');
  quick(playing('picture', 'backlight', { name: 'light' }), 'backlight');
  quick(playing('other', 'gameGenre'), 'gameGenre');
  quick(playing('other', 'inputOptimization', { name: 'delay' }), 'inputOptimization');
  quick(playing('other', 'freesync'), 'freesync');
  var inGame = quickRows.filter(function (r) { return r.spec.game; }).map(function (r) { return specId(r.spec); });
  var underGame = rule();   // only the longer list of the game view is split in two
  quick({ c: 'sound', k: 'soundMode', name: 'sound' }, 'sound');
  quick({ c: 'menu', k: 'lgSound' }, 'lgSound');
  quick({ c: 'menu', k: 'haylou' }, 'haylou');
  quick({ name: 'screenOff', press: function () {
    // Late enough that releasing the OK button does not wake the screen again.
    close(TV.screenOff, 450);
  } }, 'screenOff');
  quick({ c: 'time', k: 'sleepTimer', when: watching }, 'sleepTimer');
  var foot = el('rule foot'); main.appendChild(foot); main.appendChild(line);

  /* ---- what is on screen, live while the menu is open ---- */
  var live = { video: null, vrr: 'off', fps: 0, audio: '' }, stopLive = null;
  function vrr() { return live.video && live.vrr && !/^(off|fixed|none)$/i.test(live.vrr) ? live.vrr : ''; }
  function hz() { return live.video ? Math.round(live.video.frameRate || 0) : 0; }
  function startLive() {
    if (stopLive) stopLive();
    stopLive = TV.live(function (x) {
      if (x.video !== undefined) seenTv.video = x.video;
      if (unsure) {
        Object.assign(heldLive, x);
        if (x.fps && !hero.hidden) { live.fps = x.fps; text(hero.children[0].firstChild, String(x.fps)); }
        return;
      }
      Object.assign(live, x);
      if (ready) { if (mode === 'quick') drawView(); else if (PAGES[current].id === 'info') updateAll(); }
    });
  }
  function endLive() { if (stopLive) stopLive(); stopLive = null; }

  function tag(kind, word, logo) {
    var f = logo && (fromTv.tagLogos || {})[logo];
    return '<span class="tag ' + kind + '">' + (f ? '<img src="' + f + '" alt="' + word + '">' : word) + '</span>';
  }
  function rangeName(t) {
    t = t || 'none';
    return /dolby/i.test(t) ? 'Dolby Vision' : /^(none|sdr)$/i.test(t) ? 'SDR' : /10.?(\+|p)/i.test(t) ? 'HDR10+' : /hlg/i.test(t) ? 'HLG' : /10/.test(t) ? 'HDR10' : 'HDR';
  }
  function rangeTag(i) {
    var n = rangeName(i.hdrType);
    return n === 'Dolby Vision' ? tag('vision', n, 'vision') : tag(n === 'SDR' ? '' : 'hdr', n);
  }
  function audioTag() {
    var t = live.video.connectedSource === 'HDMI' ? String(live.audio).replace(/^AUDIO_CODEC_/i, '') : '';
    return /atmos/i.test(t) ? tag('dolby', 'Dolby Atmos', 'atmos') : /dolby|ac-?[34]|truehd|mat|mlp/i.test(t) ? tag('dolby', 'Dolby Audio', 'dolby')
      : /dts/i.test(t) ? tag('dts', 'DTS') : /pcm/i.test(t) ? tag('', 'PCM') : /aac/i.test(t) ? tag('', 'AAC') : '';
  }
  function drawLine(withHz) {
    var v = live.video, html = '';
    if (v && v.width && v.height) {
      var i = v.videoInfo || {}, t = vrr();
      html = '<span class="size">' + (v.height === 2160 ? '4K' : v.height === 4320 ? '8K' : v.height + (/interlace/i.test(v.scanType) ? 'i' : 'p')) + (withHz && hz() ? ' ' + hz() + 'Hz' : '') + '</span>' + rangeTag(i);
      if (!gaming()) html += audioTag();
      if (t) html += tag('vrr', /sync/i.test(t) ? (/free/i.test(t) ? 'FreeSync' : 'G-Sync') : 'VRR');
      if (gaming() && i.allmEnabled) html += tag('', Labels.name('lowLatency'));
    }
    if (line.html !== html) { line.html = html; line.innerHTML = html; }
  }
  // Which of the views it is: with the readout or without, and the inputs large or, when room is needed, in one line.
  var drawn = '', ready = false;   // ready: open, arrived and up to date
  function drawView() {
    var game = gaming(), read = !!(game && vrr() && !blind), extra = pinRows.filter(function (r) { return !r.el.hidden; }).length;
    var compact = read || (game && extra > 0), view = [game, read, compact, blind].join();
    // Another view while the menu is open comes up softly instead of jumping. Only opacity moves: one layer, no redrawing.
    if (view !== drawn && drawn && ready && main.animate) main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    drawn = view;
    main.classList.toggle('game', game);
    main.classList.toggle('compact', compact);
    main.classList.toggle('tight', extra > (read ? 0 : 1));
    paintLogos();
    hero.hidden = underHero.hidden = !read;
    underGame.hidden = !game;
    if (read) { text(hero.children[0].firstChild, String(live.fps || '–')); text(hero.children[1].firstChild, String(hz() || '–')); }
    drawLine(!read);
  }

  // The TV throws away unpacked pictures while the menu is hidden, and unpacking them again on every opening is slow:
  // a canvas keeps its pixels. They are also dimmed in there: opacity on an element costs a drawing pass of its own.
  function drawLogo(box, src, h) {
    var img = new Image(), c = document.createElement('canvas');
    c.style.height = h + 'px';
    c.paint = function (alpha) {
      if (!c.ready || c.alpha === alpha) return;   // the size is known before the picture is: painted then, it stays empty
      c.alpha = alpha;
      c.height = h * 2; c.width = Math.round(h * 2 * img.naturalWidth / img.naturalHeight);   // this also clears it
      var g = c.getContext('2d');
      g.globalAlpha = alpha; g.drawImage(img, 0, 0, c.width, c.height);
    };
    img.onload = function () { c.ready = true; paintLogos(); };
    img.onerror = function () { if (c.parentNode === box) box.innerHTML = ICON.hdmi; };
    box.appendChild(c);
    img.src = src;
  }
  function paintLogos() {
    var full = own.menuBrightness / 100, small = main.classList.contains('compact');
    Object.keys(cards).forEach(function (id) {
      var c = cards[id].firstChild.firstChild;
      if (c && c.paint) c.paint(small && !cards[id].classList.contains('current') ? full / 2 : full);
    });
  }
  // Name and logo of an input: chosen on the logo page, else written in config.js, else recognised by what the TV calls it.
  function look(d) {
    var mine = (window.MENU_MINE || {})[d.id] || {}, is = seen.is = seen.is || {}, name = d.label || '', known = mine.preset;
    if (!known && !mine.logo) {
      // After a restart, or with the device off, the TV only says "HDMI 4" or "N.A Game Console": then it is still what it was.
      if (name && !/^(HDMI[ _-]?\d$|N\.A\b)/i.test(name)) is[d.id] = cfg.recognise(name);
      known = is[d.id];
    }
    return Object.assign({}, cfg.presets[known], (cfg.inputs || {})[d.id], mine);
  }
  function drawInputs() {
    inputs.forEach(function (d) {
      var c = look(d), e = cards[d.id];
      if (c.hidden) return;
      if (!e) {
        e = cards[d.id] = el('item input', '<div class="logo"></div><div class="name"></div><i class="dot"></i>');
        e.press = function () { leaveTo(e.appId); };
        grid.appendChild(e);
      }
      if (e.logo !== (c.logo || '')) {
        e.logo = c.logo || '';
        e.firstChild.innerHTML = c.logo ? '' : ICON.hdmi;
        if (c.logo) drawLogo(e.firstChild, c.logo, c.h || 46);
      }
      e.appId = d.appId;
      text(e.children[1], c.name || d.label);
      e.classList.toggle('signal', d.signal);
      e.classList.toggle('current', d.appId === ctx.app);
    });
    paintLogos();
  }
  function inputName() {
    var m = /^hdmi(\d)/.exec(ctx.input);
    if (!m) return Labels.home();
    var id = 'HDMI_' + m[1], d = inputs.filter(function (x) { return x.id === id; })[0];
    return look(d || { id: id }).name || (d && d.label) || 'HDMI ' + m[1];
  }

  /* ---- the full panel: tabs on the left, one flat page each ---- */
  var full = $('#full'), rail = $('#rail'), fullArea = $('#full .area'), help = $('#help'), tabs = [], pages = [], current = 0, zone = 'page';
  PAGES.forEach(function (p, i) {
    var tab = el('item tab', ICON[p.id]);
    tab.index = i;
    tab.press = function () { showPage(i); enterPage(); };
    rail.appendChild(tab); tabs.push(tab);
    var v = el('view', '<div class="head"><span></span><span class="where"></span></div><div class="clip"><div class="scroll"></div></div>');
    v.hidden = true;
    var rows = p.rows.map(function (s) { var r = makeRow(s); v.querySelector('.scroll').appendChild(r.el); return r; });
    fullArea.appendChild(v);
    pages.push({ def: p, view: v, rows: rows, at: null });
  });
  var pageTimer = 0;
  function showPage(i) {
    pages[current].view.hidden = true; tabs[current].classList.remove('current');
    current = i;
    pages[i].rows.forEach(function (r) { r.update(); });
    pages[i].view.hidden = false; tabs[i].classList.add('current');
    drawHead();
    // Read again once the page is settled on, not for every page passed on the way.
    clearTimeout(pageTimer);
    pageTimer = setTimeout(function () {
      if (!opened || mode !== 'full' || current !== i) return;
      var id = PAGES[i].id;
      if (id === 'network') Net.read(); else if (id === 'info') readAbout(); else if (id === 'sound') readPaired();
      read(pages[i].rows).then(updateAll);
    }, 250);
  }
  function drawHead() {
    var p = pages[current], h = p.view.firstChild;
    text(h.firstChild, Labels.name(p.def.id));
    text(h.lastChild, p.def.id === 'network' ? Net.summary() : p.def.perInput ? inputName() + (ctx.signal ? ' · ' + ctx.signal : '') : '');
  }
  function enterPage() {
    var p = pages[current], rows = usable(p.rows);
    if (!rows.length) return;
    zone = 'page';
    setFocus((p.at && p.at.usable() ? p.at : rows[0]).el);
  }
  var direct = false;   // opened on the full panel from outside, as from a home screen: Back leaves instead of showing the quick menu
  function openFull(page, quiet) {
    if (page >= 0) { pages[current].view.hidden = true; tabs[current].classList.remove('current'); current = page; }
    full.hidden = false;
    $('#quick').classList.add('away'); full.classList.remove('away');
    mode = 'full'; zone = 'page';
    showPage(current);
    setFocus(tabs[current]); zone = 'rail';
    if (!quiet) readFull();
    moved = false;
    if (pages[current].rows.some(function (r) { return r.usable(); })) enterPage();
  }
  function readFull() { readAll().then(function () { if (mode === 'full' && zone === 'rail' && focus === tabs[current] && !moved) enterPage(); }); }
  function closeFull() {
    if (mode !== 'full') return;
    grow();
    full.classList.add('away'); $('#quick').classList.remove('away');
    mode = 'quick';
    updateAll();
    setFocus(opener);
  }

  /* ---- pins: any setting, one press away in the quick menu ---- */
  function drawPins() {
    pinRows.forEach(function (r) { main.removeChild(r.el); quickRows.splice(quickRows.indexOf(r), 1); });
    pinRows = [];
    own.pins.forEach(function (id) {
      pages.forEach(function (p) {
        p.rows.forEach(function (r) {
          if (specId(r.spec) !== id || pinRows.some(function (x) { return x.id === id; })) return;
          var n = makeRow(Object.assign({}, r.spec, { quick: true, pinned: true, big: false, when: pinWhen(r.spec) }), ICON[r.spec.k] ? r.spec.k : p.def.id);
          n.id = id;
          main.insertBefore(n.el, foot);
          pinRows.push(n); quickRows.push(n);
        });
      });
    });
  }
  var THERE = ['picture.backlight', 'picture.pictureMode', 'sound.soundMode', 'time.sleepTimer'];   // already in the quick menu
  // What the game view already shows is not repeated below it.
  function pinWhen(s) { return function (c) { return (!s.when || s.when(c)) && !(gaming() && inGame.indexOf(specId(s)) >= 0); }; }
  function canPin(s) { return !!s.k && !s.quick && !s.map && !local[s.c] && THERE.indexOf(specId(s)) < 0; }
  function pin(row) {
    var at = pinRows.indexOf(row);   // held in the quick menu itself: it goes away from under the selection
    if (at < 0 && !canPin(row.spec)) return;
    var id = specId(row.spec), i = own.pins.indexOf(id);
    if (i >= 0) own.pins.splice(i, 1); else own.pins = own.pins.concat(id).slice(-MAX_PINS);
    saveOwn(); drawPins(); updateAll();
    if (at >= 0) { setFocus((usable(pinRows.slice(at))[0] || usable(quickRows).pop()).el); }
    drawHelp();
  }

  /* ---- focus ---- */
  var focus = null, mode = 'quick', column = 0, list = null, moved = false;
  function layout() {
    if (list) return [].map.call(list.box.children, function (e) { return [e]; });
    function els(rows) { return usable(rows).map(function (r) { return [r.el]; }); }
    if (mode === 'full') return zone === 'rail' ? tabs.map(function (t) { return [t]; }) : els(pages[current].rows);
    var c = [].slice.call(grid.children), out = [];
    var wide = main.classList.contains('compact') ? 4 : 2;
    for (var i = 0; i < c.length; i += wide) out.push(c.slice(i, i + wide));
    return [[wifi, gear]].concat(out, els(quickRows));
  }
  function drawHelp() {
    if (mode !== 'full') return;
    var r = list ? list.row : focus && focus.row, id = r && r.spec.k && specId(r.spec);
    text(help.firstChild, list && list.note !== undefined ? list.note : r ? r.help() : '');
    text(help.lastChild, r && !list && canPin(r.spec) ? Labels.hold(own.pins.indexOf(id) >= 0) : '');
  }
  var preloadTimer = 0;
  function setFocus(e) {
    if (!e || e === focus) return;
    if (focus) { focus.classList.remove('focus'); if (focus.input) focus.input.blur(); }
    grow();
    focus = e;
    if (e.input) e.input.focus();   // brings up the TV's keyboard
    e.classList.add('focus');
    if (mode === 'full' && !list && e.row) pages[current].at = e.row;
    if (e.parentNode === bar && opened) {
      full.hidden = false;
      clearTimeout(preloadTimer);
      preloadTimer = setTimeout(function () { if (opened && focus && focus.parentNode === bar) readAll(); }, 90);
    }   // so the full panel is ready without hitching rapid bar D-pad passes
    var s = e.parentNode;
    if (s.classList.contains('scroll')) {
      var h = s.parentNode.clientHeight, y = s.y || 0, top = e.offsetTop - (e.offsetParent === s ? 0 : s.offsetTop), bottom = top + e.offsetHeight;
      if (top < y) y = top; else if (bottom > y + h) y = bottom - h;
      if (y !== s.y) { s.y = y; s.style.transform = 'translate3d(0,' + -y + 'px,0)'; }
    }
    drawHelp();
  }
  // A row can stop applying while it is selected, for instance after a change of picture mode.
  function keepFocus() {
    if (list || !focus || !focus.row || focus.row.usable()) return;
    if (mode === 'quick') return setFocus(start());
    var g = layout(); if (g.length) setFocus(g[0][0]);
  }
  function move(dx, dy) {
    moved = true;
    var g = layout(), r = -1, c = 0;
    g.forEach(function (line, i) { var j = line.indexOf(focus); if (j >= 0) { r = i; c = j; } });
    if (dx) {
      if (list) { if (dx < 0) closeList(); return; }
      if (mode === 'full' && zone === 'rail') { if (dx > 0) enterPage(); return; }
      if (focus.row && focus.row.nudge && focus.row.steps()) return focus.row.nudge(dx);
      if (mode === 'full') { if (dx < 0) toRail(); return; }
      if (r >= 0 && g[r][c + dx]) { column = c + dx; setFocus(g[r][column]); }
      return;
    }
    if (!g.length) return;
    if (r > 0 && g[r].length > 1 || mode === 'full') column = c;   // not from the bar: coming back down lands where it left
    var line = g[(r + dy + g.length) % g.length];   // past either end comes the other one
    setFocus(line[0] === wifi ? gear : line[Math.min(column, line.length - 1)]);   // the bar is entered at the gear
    if (mode === 'full' && zone === 'rail' && !list) showPage(focus.index);
  }
  function toRail() { zone = 'rail'; setFocus(tabs[current]); }
  function back() {
    if (list) closeList();
    else if (mode === 'full') { if (zone === 'page') toRail(); else if (direct) close(); else closeFull(); }
    else close();
  }

  /* ---- the list of a setting's values ---- */
  function openView(row, title) {
    if (list) dropView();
    var under = mode === 'full' ? pages[current].view : main;
    var v = el('view', '<div class="head">' + ICON.back + '<span></span></div><div class="clip"><div class="scroll"></div></div>'), box = v.querySelector('.scroll');
    text(v.firstChild.lastChild, title);
    v.firstChild.press = closeList;
    list = { row: row, view: v, under: under, box: box, stop: null };
    under.hidden = true;
    under.parentNode.appendChild(v);
    return box;
  }
  function dropView() {
    var l = list;
    list = null;
    if (l.stop) l.stop();
    l.under.hidden = false; l.view.parentNode.removeChild(l.view);
    return l;
  }
  function option(label, press, right) {
    var e = el('item option', '<span class="name"></span><span class="ctl"></span>');
    text(e.firstChild, label);
    e.lastChild.innerHTML = right || '';
    e.press = press;
    list.box.appendChild(e);
    return e;
  }
  // Anything that cannot be taken back asks first, with Cancel selected.
  function ask(row, title, note, label, action) {
    openView(row, title); list.note = note;
    var no = option(Labels.name('cancel'), closeList);
    option(label, action);
    setFocus(no); drawHelp();
  }
  function field(place, value, done) {
    var e = el('item field', '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false">');
    e.input = e.firstChild; e.input.placeholder = place; e.input.value = value || '';
    e.press = done;
    list.box.appendChild(e);
    return e;
  }
  function openList(row) {
    var box = openView(row, row.label()), on = null;
    row.values().forEach(function (x) {
      var e = el('item option', '<span class="name"></span>' + ICON.check);
      e.val = x;
      text(e.firstChild, valueName(row.spec.k, x));
      if (mark(row.spec.k, x)) e.insertAdjacentHTML('afterbegin', mark(row.spec.k, x));
      if (x === row.value()) on = e;
      // The list stays open, so modes can be compared against the picture behind it.
      e.press = function () { if (x === row.value()) closeList(); else row.write(x); };
      box.appendChild(e);
    });
    drawList();
    setFocus(on || box.firstChild);
  }
  function drawList() { if (list) [].forEach.call(list.box.children, function (e) { if (e.val !== undefined) e.classList.toggle('on', e.val === list.row.value()); }); }
  function closeList() {
    if (!list) return;
    var l = dropView();
    setFocus(l.row.usable() ? l.row.el : layout()[0][0]);
  }

  function usable(rows) { return rows.filter(function (r) { return r.usable(); }); }
  function visibleRows() { return mode === 'full' ? pages[current].rows : quickRows; }
  function updateAll() {
    visibleRows().forEach(function (r) { r.update(); });   // the others are drawn when they come on screen
    if (mode === 'full') drawHead(); else drawView();
    drawList(); keepFocus(); drawHelp();
  }

  /* ---- reading the TV: on opening and after a change, nothing runs while hidden ---- */
  function read(rows) {
    var groups = {}, mine = session;
    rows.forEach(function (r) {
      var s = r.spec;
      if (!s.k || local[s.c] || guarded(s.c)) return;   // read once it is certain: see decided
      var id = s.c + (s.app ? '@' : '');
      groups[id] = groups[id] || { c: s.c, app: s.app ? ctx.app : null, keys: [] };
      (s.needs || [s.k]).forEach(function (k) { if (groups[id].keys.indexOf(k) < 0) groups[id].keys.push(k); });
    });
    return Promise.all(Object.keys(groups).map(function (id) {
      var g = groups[id];
      if (id.slice(-1) === '@' && !g.app) return;
      return Promise.all([TV.get(g.c, g.keys, g.app), TV.describe(g.c, g.keys, g.app)]).then(function (r) {
        if (guarded(g.c)) return;   // the input changed in the meantime
        var v = r[0].values, dim = r[0].dimension;
        Object.keys(v).forEach(function (k) { if (TV.busy(g.c, k)) delete v[k]; });
        put(vals, g.c, v); put(desc, g.c, r[1]);
        if (mine === session) g.keys.forEach(function (k) { known[g.c + '.' + k] = mine; });
        if (g.c === 'picture' && !g.app) {
          ctx.input = dim.input || '';
          if (dim.dynamicRange) setRange(dim.dynamicRange);   // only some keys come with it
          if (vals.picture.pictureMode) ctx.pictureMode = vals.picture.pictureMode;
        }
      }).catch(function () {});
    }));
  }
  function everyRow(category) {
    var all = quickRows.slice();
    pages.forEach(function (p) { all = all.concat(p.rows); });
    return category ? all.filter(function (r) { return category.indexOf(r.spec.c) >= 0; }) : all;
  }
  var reading = null, allRead = -1, readAt = 0;
  function readAll() {
    // Coming from the gear it was read a moment ago: not twice, the slide to the full panel stays smooth.
    if (!reading && allRead === session && Date.now() - readAt < 5000) return Promise.resolve();
    var mine = session;
    return reading || (reading = read(everyRow()).then(function () { reading = null; allRead = mine; readAt = Date.now(); updateAll(); }));
  }
  // One setting can change others, and the TV can refuse a value: what it says afterwards is what is shown.
  var rereadTimer = 0, dirty = [];
  function rereadSoon(spec) {
    dirty.push(spec.k === 'pictureMode' ? 'all' : spec.c);
    clearTimeout(rereadTimer);
    rereadTimer = setTimeout(function () { var c = dirty; dirty = []; read((c.indexOf('all') >= 0 ? everyRow() : visibleRows().filter(function (r) { return c.indexOf(r.spec.c) >= 0; })).concat(quickRows)).then(updateAll); }, 350);
  }
  function readInput() {
    return Promise.all([TV.inputs(), TV.foreground().catch(function () { return ''; })]).then(function (r) {
      inputs = r[0];
      if (r[1] && r[1] !== ctx.app) goTo(r[1]); else drawInputs();
    }).catch(function () {});
  }
  // Every question to the TV holds this page up for a moment, and ten at once would spoil the opening. So they are
  // asked once the panel has stopped, one group per turn, what decides the view first.
  function of(c) { return read((mode === 'full' ? everyRow() : quickRows).filter(function (r) { return r.spec.k && r.spec.c === c; })); }
  function decide() { return [readInput, function () { return of('picture'); }, function () { return of('other'); }]; }
  // Nothing is remembered of this view: all of it is read, and shown in one go.
  function learn(mine) {
    return Promise.all(['picture', 'other', 'sound', 'time'].map(of)).then(function () { if (still(mine) && blind) { blind = false; updateAll(); } });
  }
  function refresh(mine) {
    // What decides the view is put on screen in one go, not piece by piece. Not certain yet: it comes by itself.
    var first = unsure ? [] : decide(), heard = [];
    var steps = first.map(function (f) { return function () {
      heard.push(f());
      return heard.length === first.length ? Promise.all(heard).then(function () { arrived(mine); }) : null;
    }; }).concat([function () { startLive(); },
      function () { return of('sound').then(updateAll); }, function () { return of('time').then(updateAll); },
      readPaired, Net.status,
      function () { return TV.clock().then(function (r) { region = r; drawClock(); }).catch(function () {}); }
    ]);
    return new Promise(function (ok) {
      var all = [];
      (function next() {
        if (!still(mine)) return ok();
        if (!steps.length) return Promise.all(all).then(ok);
        all.push(steps.shift()());
        setTimeout(next, 16);
      })();
    });
  }

  /* ---- network: everything on one page, and nothing covers the picture ---- */
  var DNS = { cloudflare: ['1.1.1.1', '1.0.0.1'], quad9: ['9.9.9.9', '149.112.112.112'], adguard: ['94.140.14.14', '94.140.15.15'], google: ['8.8.8.8', '8.8.4.4'] };
  var Net = (function () {
    var st = {}, nets = [], mac = '', joining = '', failed = '', timer = 0, settling = 0;
    vals.net = {}; desc.net = {};
    function link() { return st.wired && st.wired.state === 'connected' ? st.wired : st.wifi && st.wifi.state === 'connected' ? st.wifi : null; }
    function ssid() { var l = link(); return l && l.ssid; }
    function same(d) { var l = link() || {}; return d[0] === l.dns1; }
    function take(r) {
      st = r;
      var l = link(), dns = 'auto';
      Object.keys(DNS).forEach(function (k) { if (same(DNS[k])) dns = k; });
      if (l && dns === 'auto' && l.dns1 && l.dns1 !== l.gateway) dns = l.dns1;
      // The TV may only say "not connected" after it was switched off here: then off is what it is, until it connects
      // or is switched on again. Just after switching it on, the TV can still answer with the old state.
      if (st.wifi && st.wifi.state === 'connected' && Date.now() > settling) own.wifiOff = false;
      vals.net = { wifi: own.wifiOff || (st.wifiOff && Date.now() > settling) ? 'off' : 'on' };
      desc.net = { wifi: choice(['on', 'off']) };
      if (l) {
        vals.net.fixed = l.method === 'manual' ? 'on' : 'off'; vals.net.dns = dns;
        desc.net.fixed = choice(['on', 'off']);
        desc.net.dns = choice(['auto'].concat(Object.keys(DNS), DNS[dns] || dns === 'auto' ? [] : [dns]));
      }
      drawWifi(); updateAll();
    }
    function status() { return TV.net.status().then(take).catch(function () {}); }
    function read() {
      status();
      if (!mac) TV.net.mac().then(function (r) { mac = (((link() === st.wired ? r.wiredInfo : r.wifiInfo) || {}).macAddress || '').toUpperCase(); updateAll(); }).catch(function () {});
      TV.net.scan().then(function (n) {
        // While one of them is selected the order stays, so OK never lands on another network.
        var was = focus && focus.row && focus.row.spec.act === 'net' ? nets.map(function (x) { return x.ssid; }) : [];
        function place(x) { var i = was.indexOf(x.ssid); return i < 0 ? 99 : i; }
        nets = n.sort(function (a, b) { return place(a) - place(b) || (b.ssid === ssid()) - (a.ssid === ssid()) || (b.profile !== undefined) - (a.profile !== undefined) || b.bars - a.bars; });
        updateAll();
      }).catch(function () {});
    }
    // Joining takes a few seconds: look until it is there, or say that it failed.
    function watch(name, left) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        status().then(function () {
          if (ssid() === name) { joining = failed = ''; read(); }
          else if (left) watch(name, left - 1); else { joining = ''; failed = name; updateAll(); }
        });
      }, 1000);
    }
    function join(n, key) {
      joining = n.ssid; failed = '';
      if (list) closeList();
      updateAll();
      TV.net.join(n, key).then(function () { watch(n.ssid, 20); }, function () { joining = ''; failed = n.ssid; updateAll(); });
    }
    function password(row, n) {
      openView(row, n.name || Labels.name('otherNet'));
      list.note = Labels.help('password');
      var name = n.hidden && field(Labels.name('ssid'), '', function () { setFocus(key); });
      var key = field(Labels.name('password'), '', go);
      option(Labels.name('join'), go);
      function go() {
        if (name) n.ssid = name.input.value.trim();
        if (n.ssid && (key.input.value.length >= 8 || (n.hidden && !key.input.value))) join(n, key.input.value);
        else setFocus(n.ssid ? key : name);
      }
      setFocus(name || key);
    }
    function address(l) { return { method: 'manual', address: l.ipAddress, netmask: l.netmask, gateway: l.gateway, ssid: l.ssid }; }
    function send(p) {
      var l = link(), dns = [l.dns1, l.dns2].filter(Boolean);
      if (!p.ssid) delete p.ssid;
      // A fixed address does not bring name servers with it: keep the ones in use.
      return TV.net.ip(p).then(function () { if (p.method === 'manual' && dns.length) return TV.net.dns(dns, l.ssid); }).catch(function () {}).then(function () { setTimeout(read, 1500); });
    }
    return {
      read: read, status: status, link: link, password: password, take: take,
      signal: function () {
        var l = link();
        if (l && l === st.wired) return { kind: 'cable', bars: 3 };
        if (vals.net.wifi === 'off') return { kind: 'off', bars: -1 };
        return { kind: 'wifi', bars: l ? (st.bars === undefined ? 3 : st.bars) : -1 };
      },
      summary: function () {
        var l = link();
        if (!l) return Labels.name('offline');
        var band = l === st.wired ? Labels.name('cable') : (l.connectedFrequency > 4000 || Number(l.connectedChannel) > 14) ? '5 GHz' : '2.4 GHz';
        return Labels.name(l.onInternet === 'yes' ? 'online' : 'noInternet') + ' · ' + band;
      },
      state: function () { return { wifi: st.wifi && { state: st.wifi.state }, wired: st.wired && { state: st.wired.state }, bars: st.bars, wifiOff: st.wifiOff }; },
      net: function (i) { return vals.net.wifi === 'on' ? nets[i] : null; },
      show: function (n) {
        var word = joining === n.ssid ? 'joining' : failed === n.ssid ? 'failed' : n.ssid === ssid() ? 'connected' : n.profile !== undefined ? 'saved' : '';
        return (word ? plain(Labels.name(word)) : n.security ? ICON.lock : '') + bars(n.bars);
      },
      press: function (n, row) {
        if (n.ssid === ssid() || (n.profile !== undefined && failed === n.ssid)) {
          ask(row, n.name, Labels.help('forget'), Labels.name('forget'), function () { closeList(); TV.net.forget(n.profile).catch(function () {}).then(read); });
        } else if (n.profile !== undefined || !n.security) join(n); else password(row, n);
      },
      mac: function () { return mac; },
      editIp: function (row) {
        var l = link(); if (!l || l.method !== 'manual') return;
        openView(row, Labels.name('ip')); list.note = Labels.help('ip');
        var f = field('192.168.0.10', l.ipAddress, go);
        option(Labels.name('save'), go);
        function go() {
          var v = f.input.value.trim();
          if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(v)) return setFocus(f);
          closeList(); var p = address(l); p.address = v; send(p);
        }
        setFocus(f);
      },
      write: function (k, v) {
        var l = link();
        if (k === 'wifi') {
          own.wifiOff = v === 'off'; saveOwn();
          settling = Date.now() + (v === 'on' ? 10000 : 3000); nets = []; joining = failed = '';
          TV.net.power(v === 'on').catch(function () { own.wifiOff = false; saveOwn(); settling = 0; }).then(function () {
            // Connecting again takes some seconds: look a few times.
            (v === 'on' ? [1500, 5000, 10500] : [3200]).forEach(function (ms) { setTimeout(function () { if (opened) read(); }, ms); });
          });
        }
        else if (!l) return;
        else if (k === 'fixed') send(v === 'on' ? address(l) : { method: 'dhcp', ssid: l.ssid });
        else if (k === 'dns') TV.net.dns(DNS[v] || (v === 'auto' ? [l.gateway] : [v]), l.ssid).catch(function () {}).then(function () { setTimeout(status, 1000); });
      }
    };
  })();

  /* ---- Bluetooth sound ---- */
  var paired = [];
  function btSpec(key) { return (cfg.btQuick || []).filter(function (s) { return s.key === key; })[0] || null; }
  function btMatch(s) {
    var mac = String(s.address || '').toLowerCase();
    return paired.filter(function (d) {
      return (mac && String(d.address || '').toLowerCase() === mac) || (s.match && s.match.test(d.name || ''));
    })[0] || null;
  }
  function syncBtQuick() {
    if (!paired.length) return;
    var changed = false;
    (cfg.btQuick || []).forEach(function (s) {
      var d = btMatch(s);
      if (!d) return;
      var v = d.state === 'connected' ? 'on' : 'off';
      if (own[s.key] !== v) { own[s.key] = v; changed = true; }
    });
    if (changed) keep('quickMenu', own);
  }
  function applyBtQuick(key, on) {
    var s = btSpec(key);
    if (!s || !TV.btQuick) return;
    var d = btMatch(s), addr = (d && d.address) || s.address, active = paired.filter(function (x) { return x.state === 'connected'; })[0];
    if (on) {
      (cfg.btQuick || []).forEach(function (o) { if (o.key !== key) own[o.key] = 'off'; });
      keep('quickMenu', own);
    }
    TV.btQuick.set(on, addr, on && active ? active.address : '').then(function () {
      setTimeout(function () { if (opened) readPaired(); }, 1500);
    }).catch(function () {
      setTimeout(function () { if (opened) readPaired(); }, 800);
    });
  }
  function readPaired() { return TV.bt.paired().then(function (d) { paired = d; syncBtQuick(); updateAll(); }).catch(function () {}); }
  function openBluetooth(row) {
    openView(row, Labels.name('bluetooth')); list.note = Labels.help('btSearch');
    var mine = list, seen = {};
    function add(d, known) {
      if (list !== mine || seen[d.address] || !d.name) return;
      seen[d.address] = true;
      var on = d.state === 'connected';
      var e = option(d.name, function () {
        e.lastChild.innerHTML = plain(Labels.name('joining'));
        TV.bt[on ? 'disconnect' : 'connect'](d.address).then(function () { return readPaired(); }).then(function () { if (list === mine) closeList(); },
          function () { e.lastChild.innerHTML = plain(Labels.name('failed')); });
      }, known ? plain(Labels.name(on ? 'connected' : 'saved')) : '');
      if (!focus || !mine.box.contains(focus)) setFocus(e);
    }
    paired.forEach(function (d) { add(d, true); });
    if (!mine.box.firstChild) { var none = option(Labels.name('searching'), closeList); setFocus(none); }
    mine.stop = TV.bt.search(function (d) { if (none) { seen = {}; none.hidden = true; } add(d); if (none && focus === none) setFocus(mine.box.lastChild); });
    drawHelp();
  }

  /* ---- about the picture and the TV ---- */
  var seenTv = { video: null, system: {} };
  function readAbout() { TV.about().then(function (a) { seenTv = a; updateAll(); }); }

  /* ---- opening and closing ---- */
  var opened = false, openedAt = 0, closing = 0, leaving = null, going = '', ticking = 0, active = 0;
  // After two minutes without a press the TV closes any menu for good, and the next opening has to load it again:
  // it goes away by itself just before, and stays ready.
  var IDLE = 108000;
  function start() {
    var first = grid.querySelector('.current') || (brightness.usable() && brightness.el);
    return first || (usable(quickRows)[0] || { el: gear }).el;
  }
  function tick() { drawClock(); if (Date.now() - active > IDLE) close(); }
  ['keydown', 'mousemove', 'mousedown', 'wheel', 'input'].forEach(function (n) { document.addEventListener(n, function () { active = Date.now(); }, true); });
  // The last things seen on each input are kept, so the menu opens complete and at once, and what changed since is
  // corrected a moment later. Nothing is changed from them: see whenKnown.
  var seen = recollect('quickMenuSeen');
  seen.by = seen.by || {}; seen.last = seen.last || {};
  function slot(app) { return app + (gaming() ? ' game' : ''); }
  function remember() {
    var v = {}, d = {};
    quickRows.forEach(function (r) {
      var c = r.spec.c, k = r.spec.k;
      if (!k || local[c] || (vals[c] || {})[k] === undefined || !(desc[c] || {})[k]) return;
      (v[c] = v[c] || {})[k] = vals[c][k]; (d[c] = d[c] || {})[k] = desc[c][k];
    });
    if (ctx.app && !unsure && !blind) seen.by[seen.last[ctx.app] = slot(ctx.app)] = { vals: v, desc: d, ctx: Object.assign({}, ctx), video: live.video, vrr: live.vrr, audio: live.audio, fps: live.fps };
    seen.app = ctx.app; seen.inputs = inputs; seen.region = region; seen.net = Net.state();
  }
  // The input chosen here is where the next opening will be: have it drawn by then.
  function arrive() {
    remember();
    if (going) goTo(going);
    going = '';
  }
  // Never seen before, this input or this view of it: its options stay away until all of them are known, and come together.
  var blind = true;
  function goTo(app) {
    var moved = !!ctx.app;   // the very first answer is not a change: there is nothing to hold on to
    recall(app);
    if (blind) { ctx = { app: app, input: '', signal: '', pictureMode: '', range: '' }; live.video = null; live.vrr = 'off'; live.audio = ''; live.fps = 0; }
    if (moved) doubt(true);
    document.body.classList.toggle('on-home', app === HOME);
    drawInputs(); updateAll();
    if (blind && document.body.classList.contains('open')) learn(session);
  }
  function here(x) { return String(x.dimension.input).split('_')[0] === String(ctx.app).split('.').pop(); }
  function setRange(r) { ctx.range = r; ctx.signal = Labels.signal(r.replace(/ALLM$/, '')); }
  function takeMode(x) {
    setMode(x.mode); ctx.input = x.dimension.input || ctx.input; setRange(x.dimension.dynamicRange || '');
    if (vals.picture) vals.picture.pictureMode = x.mode;
  }
  // Into or out of a game mode other options apply: the ones last seen there, or none until they are read.
  function setMode(v, chosen) {
    var was = slot(ctx.app);
    ctx.pictureMode = v;
    var now = slot(ctx.app);
    if (now === was) return;
    if (seen.by[now]) { fill(seen.by[now]); vals.picture.pictureMode = v; blind = false; }
    else if (!chosen) blind = true;   // chosen in the menu: the options stay where they are until the new ones are read
  }
  // The TV changes inputs and picture modes by itself as well: a console is turned off, a game starts.
  var said = null;
  function follow() {
    TV.watch(function (x) {
      if (x.app) { if (x.app !== ctx.app && !going) { if (ready) remember(); goTo(x.app); if (!opened || !moved) setFocus(start()); } return; }
      said = x;
      if (!here(x)) return;
      if (blind) { takeMode(x); updateAll(); }   // the first thing the TV says about it is not a change
      if (unsure || (x.mode !== ctx.pictureMode && !TV.busy('picture', 'pictureMode'))) doubt();
    });
  }
  function fill(m) { Object.keys(m.vals).forEach(function (c) { put(vals, c, m.vals[c]); put(desc, c, m.desc[c]); }); }
  function recall(app) {
    var m = seen.by[seen.last[app]];
    blind = !m;
    if (!m) return;
    fill(m);
    ctx = Object.assign({}, m.ctx); live.video = m.video; live.vrr = m.vrr; live.audio = m.audio; live.fps = m.fps;
  }
  // Back to how it opens. Done on the way out, so that opening has nothing left to do but to come in.
  var tidy = false;
  function rest() {
    closeList(); closeFull();
    full.hidden = true;   // one panel to wake up, not two
    column = 0;
    setFocus(start());
    tidy = true;
  }
  function open(view) {
    var mine = ++session;
    clearTimeout(closing);
    if (leaving) { TV.hide(); leaving(); arrive(); }   // reopened before the slide ended: the chosen input still has to come up
    opened = true; openedAt = Date.now(); moved = ready = false; letGo();
    // What the TV decided while the menu was hidden is there from the first picture.
    if (unsure && calm()) { var was = ctx.pictureMode; trust(); if (was !== ctx.pictureMode) updateAll(); }
    else if (unsure) { clearTimeout(calmTimer); calmTimer = setTimeout(decided, 100); }
    active = Date.now();
    TV.show();
    if (!tidy) rest();
    tidy = false;
    direct = view === 'full';
    if (direct) { opener = gear; openFull(undefined, true); }   // read once the panel stands still
    drawClock();
    clearInterval(ticking); ticking = setInterval(tick, 4000);
    // Nothing is waited for: the panel is laid out already, with what this input looked like last.
    if (loaded && !blind) come();
    else Promise.all([Promise.race([logosReady(), wait(200)]), blind && Promise.race([readInput().then(function () { return learn(mine); }), wait(400)])])
      .then(function () { loaded = true; requestAnimationFrame(come); });
    function come() {
      if (!still(mine)) return;
      document.body.classList.add('open');
      settled(function () {
        if (direct && still(mine)) readFull();
        refresh(mine).then(function () { if (still(mine) && mode === 'quick' && !list && !moved) setFocus(start()); });
      });
    }
  }
  // When the panel has really arrived. The clock alone does not tell: after a while in the background the TV needs
  // longer for the first picture, and anything asked of it in the meantime would make that wait longer still.
  function settled(then) {
    var stage = $('#stage'), done = false, t = setTimeout(end, 600);
    function end(e) {
      if (done || (e && e.target !== stage)) return;
      done = true; clearTimeout(t); stage.removeEventListener('animationend', end);
      requestAnimationFrame(function () { requestAnimationFrame(then); });
    }
    stage.addEventListener('animationend', end);
  }
  var loaded = false;
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function logosReady() {   // only when the page has just been loaded
    var c = [].slice.call(grid.querySelectorAll('canvas'));
    return c.every(function (x) { return x.ready || !x.parentNode; }) ? Promise.resolve() : wait(15).then(logosReady);
  }
  // The page is frozen as soon as it is hidden, so what has to be done on the way out is done before that.
  function close(action, delay) {
    if (!opened) return;
    opened = ready = false; waiting = [];
    endLive(); clearInterval(ticking);
    document.body.classList.remove('open');
    closing = setTimeout(function () {
      // Hidden first, then the input changes, in this order: the TV throws away a menu that is still up when another
      // input comes, and the next opening would have to load it from nothing.
      if (cfg.residency !== 'close') TV.hide();
      if (action) action().catch(function () {});
      arrive(); rest(); keep('quickMenuSeen', seen); file();
      if (cfg.residency === 'close') setTimeout(function () { TV.close(); }, 60);
    }, delay || SLIDE_OUT + 20);
  }
  function leaveTo(appId) {
    if (appId === ctx.app) return close();
    going = appId;
    leaving = function () { leaving = null; return TV.launch(appId); };
    close(leaving);
  }

  /* ---- remote and pointer ---- */
  var held = 0;   // a timer while OK is down, -1 once it was held long enough
  function canHold(row) { return !!row && !list && !!row.spec.k && (mode === 'full' || pinRows.indexOf(row) >= 0); }
  function letGo() { clearTimeout(held); held = 0; }
  function hold(row) { letGo(); held = setTimeout(function () { held = -1; if (opened) pin(row); }, HOLD); }
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode, used = true;
    if (!opened) return;
    if (focus && focus.input && (k === KEY.LEFT || k === KEY.RIGHT)) return;   // moves the text cursor
    if (k === KEY.UP) move(0, -1);
    else if (k === KEY.DOWN) move(0, 1);
    else if (k === KEY.LEFT) move(-1, 0);
    else if (k === KEY.RIGHT) move(1, 0);
    else if (k === KEY.OK) {
      moved = true;
      if (e.repeat || held) return e.preventDefault();
      var row = focus.row;
      // OK acts on release where holding it does something else: it pins a setting, or removes a pinned one.
      if (canHold(row) && (mode === 'quick' || zone === 'page')) hold(row);
      else if (focus.press) focus.press(); else if (row) row.press();
    } else if (k === KEY.BACK || k === KEY.ESC) { moved = true; back(); }
    else used = false;
    if (used) e.preventDefault();
  });
  document.addEventListener('keyup', function (e) {
    if (e.keyCode !== KEY.OK || !held) return;
    var short = held > 0;
    letGo();
    if (short && opened && focus.row) focus.row.press();
  });

  function hit(t, sel) { return t.closest ? t.closest(sel) : null; }
  document.addEventListener('mousemove', function (e) {
    var i = opened && hit(e.target, '.item');
    if (!i || i === focus || (i.row && !i.row.usable())) return;
    moved = true;
    if (held > 0) letGo();
    if (mode === 'full' && !list) zone = i.classList.contains('tab') ? 'rail' : 'page';
    setFocus(i);
  });
  var outsideDown = false;
  document.addEventListener('mousedown', function (e) {
    outsideDown = opened && !hit(e.target, '.panel');
    var i = opened && hit(e.target, '.item');
    if (i && i.row && i.row.usable() && canHold(i.row)) hold(i.row);
  });
  // After the click, which does not come when the row under the pointer was removed or Magic Remote pointer jitters.
  document.addEventListener('mouseup', function (e) {
    var dismiss = outsideDown && opened && !hit(e.target, '.panel');
    outsideDown = false;
    setTimeout(letGo, 0);
    if (dismiss) close();
  });
  document.addEventListener('click', function (e) {
    var long = held === -1;
    letGo();
    if (!opened || long) return;
    if (!hit(e.target, '.panel')) return close();
    var t = hit(e.target, '.item,.head');
    if (!t) return;
    if (t.row) { if (t.row.usable()) t.row.point(e); } else if (t.press) t.press();
  });
  document.addEventListener('wheel', function (e) { if (opened) move(0, e.deltaY > 0 ? 1 : -1); });

  // The Settings button launches the app again while it is loaded: it opens or closes the menu.
  function onRelaunch(e) {
    var p = (e && e.detail) || (typeof e === 'string' ? (function () { try { return JSON.parse(e); } catch (x) { return {}; } })() : e) || {};
    if (p.preload) return;
    if (opened) {
      if (Date.now() - openedAt > 300) close();
    } else {
      open(p.view);
    }
  }
  document.addEventListener('webOSRelaunch', onRelaunch);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && opened) {
      opened = ready = false; waiting = []; endLive(); clearInterval(ticking); clearTimeout(closing);
      document.body.classList.remove('open');
      if (leaving) { leaving(); arrive(); } else remember();
      rest();
      if (cfg.residency === 'close') setTimeout(function () { TV.close(); }, 60);
    }
  });

  inputs = seen.inputs || []; region = seen.region || {};
  recall(seen.app); drawPins(); drawInputs(); drawClock();
  if (seen.net) Net.take(seen.net); else drawWifi();
  updateAll();
  window.Menu = { open: open, close: close, isOpen: function () { return opened; } };
  follow();
  var asked = TV.launchParams();
  if (!asked.preload) open(asked.view);
})();
