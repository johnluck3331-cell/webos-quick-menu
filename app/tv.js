/* Everything that talks to the TV. In a desktop browser demo.js answers instead. */
(function (root) {
  var Bridge = root.PalmServiceBridge || root.WebOSServiceBridge;
  var sys = root.webOSSystem || root.PalmSystem;
  var pending = new Set();   // a bridge without a reference is collected before it answers
  var SETTINGS = 'com.webos.settingsservice/', APPS = 'com.webos.applicationManager/';
  if (!Bridge) document.write('<script src="demo.js"><\/script>');

  // One question, one answer. partial: the field that makes an answer useful even when the TV marks it as failed.
  function call(uri, params, partial) {
    if (!Bridge) return root.demoCall(uri, params);
    var line = new Bridge(), timer = 0, settled = false, answer = new Promise(function (ok) {
      line.onservicecallback = function (text) {
        if (settled) return;
        settled = true; clearTimeout(timer); ok(text);
      };
      timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        if (line.cancel) try { line.cancel(); } catch (e) {}
        ok();
      }, 5000);
    }).then(function (text) {
      pending.delete(line);
      var r;
      try { r = JSON.parse(text); } catch (e) { throw new Error(uri + ': no answer'); }
      if (r.returnValue === false && !(partial && r[partial])) throw new Error(uri + ': ' + r.errorText);
      return r;
    });
    pending.add(line);
    line.call('luna://' + uri, JSON.stringify(params || {}));
    return answer;
  }

  // One key a TV does not have marks the whole answer as failed, though the others are in it.
  function ask(method, category, keys, app, partial) {
    var p = { category: category, keys: keys };
    if (app) p.app_id = app;
    return call(SETTINGS + method, p, partial);
  }
  function get(category, keys, app) {
    return ask('getSystemSettings', category, keys, app, 'settings').then(function (r) {
      return { values: r.settings || {}, dimension: r.dimension || {} };
    });
  }
  // What the TV accepts for each key right now, and whether it applies to what is on screen.
  function describe(category, keys, app) {
    return ask('getSystemSettingDesc', category, keys, app, 'results').then(function (r) {
      var out = {};
      (r.results || []).forEach(function (d) {
        var v = d.values || {}, ui = d.ui || {}, o = { visible: ui.visible !== false, active: ui.active !== false };
        if (v.range && v.range.max !== undefined) { o.min = v.range.min; o.max = v.range.max; }
        else o.values = (v.arrayExt || v.array || []).filter(function (x) {
          return x === null || typeof x !== 'object' || (x.visible !== false && x.active !== false);
        }).map(function (x) { return x !== null && typeof x === 'object' ? x.value : x; });
        out[d.key] = o;
      });
      return out;
    });
  }
  function set(category, key, value, app) {
    var p = { category: category, settings: {} };
    p.settings[key] = value;
    if (app) p.current_app = true;
    return call(SETTINGS + 'setSystemSettings', p);
  }

  // Holding a direction must not queue a write per key press: one in flight per setting, then the latest value.
  var queue = {};
  function setSoon(category, key, value, app) {
    var id = category + '.' + key, q = queue[id] || (queue[id] = { busy: false, want: undefined });
    q.want = value;
    if (q.busy) return;
    (function next() {
      if (q.want === undefined) { q.busy = false; return; }
      q.busy = true;
      var v = q.want; q.want = undefined;
      set(category, key, v, app).catch(function () {}).then(function () { setTimeout(next, 40); });
    })();
  }

  // Calls that keep answering, such as a Bluetooth search. Returns the way to stop.
  function listen(uri, params, each) {
    if (!Bridge) return root.demoListen(uri, params, each);
    var b = new Bridge(), stop = function () { if (pending.delete(b) && b.cancel) try { b.cancel(); } catch (e) {} };
    pending.add(b);
    b.onservicecallback = function (m) {
      try {
        var r = JSON.parse(m);
        if (r && r.returnValue === false && r.subscribed === false) { stop(); return; }
        each(r);
      } catch (e) {}
    };
    b.call('luna://' + uri, JSON.stringify(params));
    return stop;
  }

  var CM = 'com.webos.service.connectionmanager/', WIFI = 'com.webos.service.wifi/', BT = 'com.webos.service.btaudiosrc/';
  var net = {
    // Switched off and merely not connected look the same to the connection manager; the Wi-Fi service may tell them apart.
    status: function () {
      return Promise.all([call(CM + 'getStatus'), call(WIFI + 'getstatus').catch(function () { return {}; })]).then(function (r) {
        r[0].bars = (r[1].networkInfo || {}).signalBars;
        r[0].wifiOff = /disabled/i.test(r[1].status || '') || /disabled/i.test((r[0].wifi || {}).state || '');
        return r[0];
      });
    },
    mac: function () { return call(CM + 'getinfo'); },
    scan: function () {
      return call(WIFI + 'findnetworks').then(function (r) {
        var one = {};   // a network with several access points is one network, at its strongest
        (r.foundNetworks || []).map(function (x) {
          var n = x.networkInfo || {}, types = n.availableSecurityTypes || [];
          return { ssid: n.ssid, name: n.displayName || n.ssid, bars: n.signalBars || 0, profile: n.profileId, state: n.connectState || '',
            security: types.filter(function (t) { return t !== 'wps' && t !== 'none'; })[0] || '' };
        }).forEach(function (n) {
          var o = one[n.ssid];
          if (!n.ssid) return;
          if (!o) { one[n.ssid] = n; return; }
          if (o.profile === undefined) o.profile = n.profile;
          o.bars = Math.max(o.bars, n.bars);
        });
        return Object.keys(one).map(function (k) { return one[k]; });
      });
    },
    power: function (on) { return call(WIFI + 'setstate', { state: on ? 'enabled' : 'disabled' }); },
    join: function (n, key) {
      if (n.profile !== undefined && !key) return call(WIFI + 'connect', { profileId: n.profile });
      var p = { ssid: n.ssid };
      if (n.hidden) p.wasCreatedWithJoinOther = true;
      if (key) p.security = { securityType: n.security || 'psk', simpleSecurity: { passKey: key } };
      return call(WIFI + 'connect', p);
    },
    forget: function (profile) { return call(WIFI + 'deleteprofile', { profileId: profile }); },
    ip: function (p) { return call(CM + 'setipv4', p); },
    dns: function (list, ssid) { var p = { dns: list }; if (ssid) p.ssid = ssid; return call(CM + 'setdns', p); }
  };
  var bt = {
    // On webOS 6.5 (75NANO913PA), paired bt_audio devices carry display:false — include audio devices explicitly.
    paired: function () { return call(BT + 'getPairedDevices').then(function (r) { return (r.devices || []).filter(function (d) { return d.display !== false || /^bt_(audio|speaker|soundbar)$/i.test(d.type || ''); }); }); },
    connected: function () { return call(BT + 'getConnectedDevice').catch(function () { return { connected: false }; }); },
    search: function (each) { return listen(BT + 'startDiscovery', { subscribe: true }, function (r) { if (r.device && r.device.type === 'bt_audio') each(r.device); }); },
    connect: function (a) { return call(BT + 'connect', { address: a }); },
    disconnect: function (a) { return call(BT + 'disconnect', { address: a }); }
  };
  var lgSound = {
    set: function (mode, addr) {
      var mac = /^[0-9a-f:]{17}$/i.test(addr || '') ? addr : '08:ef:3b:13:ac:df';
      var action = mode === 'off'
        ? bt.disconnect(mac).catch(function () {}).then(function () { return set('sound', 'soundOutput', 'tv_speaker').catch(function () {}); })
        : bt.connect(mac).catch(function () {});
      var persist = call('org.webosbrew.hbchannel.service/exec', { command: 'sh /var/lib/webos-quick-menu/tools/lg-sound.sh ' + mode + ' ' + mac }).catch(function () {});
      return Promise.all([action, persist]);
    }
  };
  function onScreen(r) { return (r.video || []).filter(function (v) { return v.sink === 'MAIN' && v.connected; })[0] || null; }
  // What is on screen, and about the TV itself. Each part is optional: a TV may not answer one of them.
  function about() {
    function soft(p) { return p.catch(function () { return {}; }); }
    var out = { video: null, system: {} };
    return Promise.all([
      soft(call('com.webos.service.videooutput/getStatus')).then(function (r) { out.video = onScreen(r); }),
      soft(call('com.webos.service.tv.systemproperty/getSystemInfo', { keys: ['modelName', 'firmwareVersion', 'sdkVersion'] })).then(function (r) { out.system = r; })
    ]).then(function () { return out; });
  }
  // The same as it changes, while the menu is open. An HDMI input also tells its real frame rate and its sound format,
  // under an id that is only valid while "bind" stays open. Returns the way to stop.
  function live(each) {
    var EXT = 'com.webos.service.utp.extinputs/', stops = [], inner = [], id = '', bound = false, over = false;
    function end(list) { list.splice(0).forEach(function (f) { f(); }); }
    stops.push(listen('com.webos.service.videooutput/getStatus', { subscribe: true }, function (r) {
      if (over || !r.video) return;
      var v = onScreen(r);
      each({ video: v });
      if (!v || v.connectedSource !== 'HDMI' || bound) return;
      bound = true;
      stops.push(listen(EXT + 'bind', { subscribe: true }, function (b) {
        if (over || !b.broadcastId || b.broadcastId === id) return;
        id = b.broadcastId; end(inner);
        inner.push(listen(EXT + 'getVRRInfo', { pipelineId: id, mode: 'GameOptimizer', interval: 1000, subscribe: true }, function (x) {
          if (!over && x.vrrInfo) each({ vrr: x.vrrInfo.vrrType || 'off', fps: Math.round(x.vrrInfo.frameRate || 0) });
        }), listen(EXT + 'getCurrentAudioCodecType', { pipelineId: id, subscribe: true }, function (x) {
          if (!over && x.audioCodecType) each({ audio: x.audioCodecType });
        }));
      }));
    }));
    return function () { over = true; end(inner); end(stops); };
  }
  // Which input is up, and in which picture mode. Never stopped: it only speaks when that changes, and what it says
  // while the menu is hidden is waiting when the menu wakes up.
  function watch(each) {
    listen(APPS + 'getForegroundAppInfo', { subscribe: true }, function (r) { if (r.appId) each({ app: r.appId }); });
    listen(SETTINGS + 'getSystemSettings', { category: 'picture', keys: ['pictureMode'], subscribe: true }, function (r) {
      if (r.settings && r.settings.pictureMode) each({ mode: r.settings.pictureMode, dimension: r.dimension || {} });
    });
  }
  // The clock follows the TV's own region and its 12 or 24 hour setting.
  function clock() { return call(SETTINGS + 'getSystemSettings', { keys: ['localeInfo'] }).then(function (r) {
    var l = (r.settings || {}).localeInfo || {};
    return { locale: (l.locales || {}).FMT, clock: l.clock };
  }); }
  // As LG's own Reset does it: only this input and this picture mode, which then no longer counts as adjusted.
  function resetPicture() {
    return get('picture', ['pictureMode', 'pictureSettingModified', 'isfMode']).then(function (r) {
      var mode = r.dimension.pictureMode || r.values.pictureMode, input = r.dimension.input, marked = Object.assign({}, r.values.pictureSettingModified);
      var isf = (r.values.isfMode || {})[mode];
      if (!mode || !input || (isf && isf !== 'none')) throw new Error('no picture mode, or locked by a calibrator');
      return call(SETTINGS + 'resetSystemSettings', { category: 'picture', dimension: { input: input, pictureMode: mode } }).then(function () {
        marked[mode] = false;
        return set('picture', 'pictureSettingModified', marked);
      });
    });
  }

  root.TV = {
    net: net, bt: bt, lgSound: lgSound, about: about, live: live, watch: watch, clock: clock, resetPicture: resetPicture,
    restart: function () {
      return call('com.webos.service.tvpower/power2/reboot', { reason: 'micomReset' }).catch(function () {
        return call('com.webos.service.tvpower/power/reboot', { reason: 'micomReset' });
      }).catch(function () {
        return call('org.webosbrew.hbchannel.service/exec', { command: 'reboot' });
      });
    },
    real: !!Bridge,
    get: get, describe: describe, set: set, setSoon: setSoon,
    busy: function (category, key) { var q = queue[category + '.' + key]; return !!q && q.busy; },
    inputs: function () {
      return call('com.webos.service.eim/getAllInputStatus').then(function (r) {
        return (r.devices || []).filter(function (d) { return /^HDMI/.test(d.id); }).map(function (d) {
          return { id: d.id, port: d.port, appId: d.appId, label: d.label, signal: !!(d.hdmiSignalExist !== undefined ? d.hdmiSignalExist : d.hdmiPlugIn) };
        });
      });
    },
    foreground: function () { return call(APPS + 'getForegroundAppInfo').then(function (r) { return r.appId || ''; }); },
    launch: function (id) { return call(APPS + 'launch', { id: id }); },
    openLgSettings: function () {
      return call(APPS + 'launch', { id: 'com.palm.app.settings', params: { target: 'general' } });
    },
    preloadNext: function () {
      return call('org.webosbrew.hbchannel.service/exec', { command: 'sh /var/lib/webos-quick-menu/quick-menu.sh preload' });
    },
    // Writes mine/memory.js, next to this page. Homebrew Channel does it: a page cannot write files.
    remember: function (text) {
      var dir = decodeURI(location.pathname).replace(/[^\/]*$/, 'mine');
      return call('org.webosbrew.hbchannel.service/exec', { command: "mkdir -p '" + dir + "' && cd '" + dir + "' && echo " + btoa(unescape(encodeURIComponent(text))) + ' | base64 -d > memory.new && mv memory.new memory.js' });
    },
    screenOff: function () {
      return call('com.webos.service.tvpower/power/turnOffScreen', { standbyMode: 'active' }).catch(function () {
        return call('com.webos.service.tvpower/power2/turnOffScreen', { standbyMode: 'active' });
      });
    },
    launchParams: function () { try { return JSON.parse(sys.launchParams) || {}; } catch (e) { return {}; } },
    show: function () { if (sys) { if (sys.stageReady) sys.stageReady(); if (sys.activate) sys.activate(); } },
    hide: function () { if (sys && sys.hide) sys.hide(); else if (Bridge) root.close(); },
    close: function () { if (Bridge) root.close(); }
  };
})(window);
