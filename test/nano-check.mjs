import assert from 'node:assert/strict';
import crypto from 'node:crypto';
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

// 1. Static checks + JS parse verification + zero-OLED check
for (const dir of ['app', 'tv-app', 'tools', 'glasshouse', 'logo-page', 'tweaks']) {
  const fullDir = path.join(ROOT, dir);
  for (const f of collect(fullDir, '.js')) {
    const src = fs.readFileSync(f, 'utf8');
    new vm.Script(src, { filename: f });
    if (dir === 'app' || dir === 'tv-app' || dir === 'tweaks') {
      for (const [pat, msg] of JS_FORBIDDEN) {
        assert.equal(pat.test(src), false, `${path.relative(ROOT, f)}: ${msg}`);
      }
      for (const pat of OLED_FORBIDDEN) {
        assert.equal(pat.test(src), false, `${path.relative(ROOT, f)}: OLED symbol ${pat} must be removed`);
      }
    }
  }
  if (dir === 'tweaks') {
    for (const f of collect(fullDir, '.qml')) {
      const src = fs.readFileSync(f, 'utf8');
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

// 2. Verify QtQuick 2.4 compatibility & zero heavy GPU effects in QML overlays
for (const qmlRel of ['tweaks/QuickMenuUI.qml', 'tweaks/HomeScreenUI.qml']) {
  const qmlSrc = fs.readFileSync(path.join(ROOT, qmlRel), 'utf8');
  assert(qmlSrc.includes('import QtQuick 2.4'), `${qmlRel} must import QtQuick 2.4`);
  assert(!/import QtQuick 2\.(?:[5-9]|1\d)/.test(qmlSrc), `${qmlRel} must not require QtQuick > 2.4`);
  assert(!/font\.weight:\s*\d/.test(qmlSrc), `${qmlRel} must use Font.* enum weights for QtQuick 2.4`);
  assert(!/\b(TapHandler|HoverHandler|Shape)\b/.test(qmlSrc), `${qmlRel} must not use QtQuick 2.12+ handlers`);
  assert(!/QtGraphicalEffects|\b(DropShadow|FastBlur|GaussianBlur)\b/.test(qmlSrc), `${qmlRel} must not use heavy QtGraphicalEffects / blur / DropShadow`);
  if (qmlRel === 'tweaks/HomeScreenUI.qml') {
    assert(!/id:\s*(?:dockCard|appCard)[\s\S]{0,300}clip:\s*true/.test(qmlSrc), 'Scaled rounded cards must not set clip: true in QtQuick 2.4');
    assert(/id:\s*wpImage[\s\S]{0,350}cache:\s*false/.test(qmlSrc), 'Wallpaper Image must set cache: false to cap RAM to 1 texture');
  }
}

// 3. Unit-test tweaks/settings-keyfilter.js native controller in VM harness
const lunaCalls = [];
const launched = [];
const timers = new Map();
let nextTimerId = 1;
let mockFgApp = 'com.tube2027.webos';
const mockHost = { children: [] };
const stackLog = [];
const uiObj = {
  objectName: 'quickMenuOverlay',
  parent: mockHost,
  open: false,
  instantOff: false,
  focusRow: 1,
  focusCol: 0,
  clockText: '',
  contextLabel: '',
  inputs: [],
  backlight: 70,
  pictureLabel: '',
  picturePrev: false,
  pictureNext: false,
  dimmingLabel: '',
  dimmingPrev: false,
  dimmingNext: false,
  soundLabel: '',
  soundPrev: false,
  soundNext: false,
  lgSoundOn: false,
  haylouOn: false,
  sleepLabel: '',
  sleepPrev: false,
  sleepNext: false,
  defaultHomeOn: false,
  vpnState: 'disconnected',
  vpnCountry: '',
  vpnCountryCode: '',
  vpnIp: '',
  vpnQuota: '',
  vpnLocation: '',
  wallpaperLabel: 'Aurora',
  wallpaperPrev: false,
  wallpaperNext: true,
  wallpaperDimOn: false,
  statusNote: '',
  callbacks: {},
  stackBefore() { stackLog.push('qmBeforeVol'); },
  stackAfter() { stackLog.push('qmAfterHome'); },
  bumpIdle() {},
  destroy() {}
};

let homeAppsAssigns = 0;
let _homeApps = [];
const homeObj = {
  objectName: 'quickMenuHomeOverlay',
  parent: mockHost,
  open: false,
  instantOff: false,
  dimmed: false,
  launching: false,
  launchingAppId: '',
  drawerOpen: false,
  lastDockIdx: 0,
  clockText: '',
  dateText: '',
  resumeAppId: '',
  resumeTitle: '',
  networkType: '',
  wallpaperUrl: '',
  wallpaperDimOn: false,
  defaultHomeOn: false,
  vpnState: 'disconnected',
  vpnCountry: '',
  vpnCountryCode: '',
  vpnIp: '',
  vpnQuota: '',
  vpnLocation: '',
  lgSoundOn: false,
  haylouOn: false,
  inputs: [],
  dockItems: [],
  get apps() { return _homeApps; },
  set apps(v) { homeAppsAssigns++; _homeApps = v; },
  focusZone: 0,
  focusIndex: 0,
  gridRowOffset: 0,
  statusNote: '',
  callbacks: {},
  stackBefore() { stackLog.push('homeBeforeVol'); },
  destroy() {}
};

const kfBox = {
  console,
  KeyPolicy: { Accepted: 1, NextPolicy: 2 },
  WebOS: { Key_webOS_Settings: 1001, Key_webOS_LocalSettings: 1002, Key_webOS_Back: 1003, Key_webOS_Exit: 1004 },
  Qt: {
    Key_Option: 2001,
    Key_Up: 2002,
    Key_Down: 2003,
    Key_Left: 2004,
    Key_Right: 2005,
    Key_Return: 2006,
    Key_Enter: 2007,
    Key_Escape: 2008,
    Key_VolumeUp: 2009,
    Key_VolumeDown: 2010,
    Key_VolumeMute: 2011,
    Key_Super_L: 2012,
    Key_PowerOff: 2013,
    Key_Standby: 2014,
    Key_Sleep: 2015,
    createComponent(url) {
      if (url === 'file:///var/lib/webos-quick-menu/tweaks/QuickMenuUI.qml?v=5.4.0') {
        return { status: 1, createObject() { return uiObj; }, errorString() { return ''; } };
      }
      if (url === 'file:///var/lib/webos-quick-menu/tweaks/HomeScreenUI.qml?v=5.4.0') {
        return { status: 1, createObject() { return homeObj; }, errorString() { return ''; } };
      }
      assert.fail('Unexpected QML URL: ' + url);
    }
  },
  views: { starfishVolume: { parent: mockHost } },
  access: { keyAction: { launchApp: true } },
  bootManager: { bootFirstUse: false },
  homeView: { close() {} },
  overlayView: { appId: '', visible: false, close() {} },
  applicationManager: {
    launch(id) { launched.push(id); },
    close() {}
  },
  genericTimer: {
    set(ms, fn) { const id = nextTimerId++; timers.set(id, { ms, fn }); return id; },
    isRunning(id) { return timers.has(id); },
    cancel(id) { timers.delete(id); }
  },
  lunaCall: {
    subs: new Map(),
    emit(svc, method, obj) {
      const fn = this.subs.get(svc + method);
      if (fn) fn(JSON.stringify(obj));
    },
    subscribe(svc, method, payloadStr, cb) {
      this.subs.set(svc + method, cb);
    },
    send(svc, method, payloadStr, cb) {
      const p = JSON.parse(payloadStr || '{}');
      lunaCalls.push({ svc, method, p });
      if (!cb) return;
      if (svc === 'com.webos.applicationManager' && method === '/getForegroundAppInfo') {
        cb(JSON.stringify({ returnValue: true, appId: mockFgApp }));
      } else if (svc === 'com.webos.service.eim' && method === '/getAllInputStatus') {
        cb(JSON.stringify({
          returnValue: true,
          devices: [
            { id: 'HDMI_1', port: 1, appId: 'com.webos.app.hdmi1', label: 'HDMI 1', hdmiPlugIn: false },
            { id: 'HDMI_3', port: 3, appId: 'com.webos.app.hdmi3', label: 'XBOX Game Console', hdmiPlugIn: true }
          ]
        }));
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettings' && p.category === 'picture') {
        cb(JSON.stringify({ returnValue: true, settings: { backlight: 70, pictureMode: 'vivid', localDimming: 'medium' } }));
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettingDesc' && p.category === 'picture') {
        cb(JSON.stringify({
          returnValue: true,
          results: [
            { key: 'pictureMode', values: { arrayExt: [{ value: 'vivid', visible: true, active: true }, { value: 'cinema', visible: true, active: true }] } },
            { key: 'localDimming', values: { arrayExt: [{ value: 'off', visible: true, active: true }, { value: 'medium', visible: true, active: true }, { value: 'high', visible: true, active: true }] } }
          ]
        }));
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettings' && p.category === 'sound') {
        cb(JSON.stringify({ returnValue: true, settings: { soundMode: 'music' } }));
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettingDesc' && p.category === 'sound') {
        cb(JSON.stringify({ returnValue: true, results: [{ key: 'soundMode', values: { arrayExt: [{ value: 'standard' }, { value: 'music' }] } }] }));
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettings' && p.category === 'time') {
        cb(JSON.stringify({ returnValue: true, settings: { sleepTimer: 'off' } }));
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettingDesc' && p.category === 'time') {
        cb(JSON.stringify({ returnValue: true, results: [{ key: 'sleepTimer', values: { arrayExt: [{ value: 'off' }, { value: '30' }] } }] }));
      } else if (svc === 'com.webos.applicationManager' && method === '/listLaunchPoints') {
        cb(JSON.stringify({
          returnValue: true,
          launchPoints: [
            { id: 'com.esfand.webos', title: 'Esfand', removable: true, largeIcon: '/esfand.png' },
            { id: 'com.tube2027.webos', title: 'Tube 2027', removable: true, largeIcon: '/tube.png' },
            { id: 'com.atube.webos', title: 'ATube', removable: true, largeIcon: '/atube.png' },
            { id: 'com.wolfwire.webos', title: 'WolfWire VPN', removable: true, largeIcon: '/vpn.png' },
            { id: 'com.webos.app.browser', title: 'Web Browser', removable: false, largeIcon: '/br.png' },
            { id: 'com.webos.app.mediadiscovery', title: 'Media Player', removable: false, largeIcon: '/mp.png' },
            { id: 'org.webosbrew.hbchannel', title: 'Homebrew Channel', removable: true, largeIcon: '/hb.png' },
            { id: 'com.tvweb.dashboard', title: 'Glasshouse', removable: true, largeIcon: '/gh.png' },
            { id: 'com.tvweb.home', title: 'Glasshouse Home', removable: true, largeIcon: '/ghh.png' },
            { id: 'com.webos.app.home', title: 'LG Home', removable: false },
            { id: 'com.webos.app.discovery', title: 'Apps', removable: false },
            { id: 'com.webos.app.igallery', title: 'Art Gallery', removable: false },
            { id: 'com.webos.app.homeconnect', title: 'Home Dashboard', removable: false },
            { id: 'com.webos.app.sportsteamsettings', title: 'Sports Alert', removable: false },
            { id: 'amazon.alexa.view', title: 'Amazon Alexa', removable: false },
            { id: 'io.github.johnluck3331.quickmenu', title: 'Quick Menu', removable: true, largeIcon: '/qm.png' }
          ]
        }));
      } else if (svc === 'com.webos.service.connectionmanager' && method === '/getstatus') {
        cb(JSON.stringify({ returnValue: true, wifi: { state: 'connected' }, wired: { state: 'disconnected' } }));
      } else if (svc === 'org.webosbrew.hbchannel.service' && method === '/exec') {
        const isDisc = /disconnect/.test(p.command || '');
        cb(JSON.stringify({
          returnValue: true,
          stdoutString: JSON.stringify({
            ok: true,
            state: isDisc ? 'disconnected' : 'connected',
            countryCode: isDisc ? '' : 'BG',
            country: isDisc ? '' : 'Bulgaria',
            location: isDisc ? '' : 'BG/SOF',
            exitIp: isDisc ? '' : '45.58.214.72',
            uptimeSecs: isDisc ? 0 : 120,
            quota: isDisc ? '' : '53.7 GB left',
            error: ''
          })
        }));
      } else if (svc === 'com.webos.service.btaudiosrc' && method === '/getPairedDevices') {
        cb(JSON.stringify({
          returnValue: true,
          devices: [
            { name: 'LG MINI(AC:DF)', address: '08:ef:3b:13:ac:df', state: 'disconnected', type: 'bt_audio', display: false },
            { name: 'Haylou GT7 Neo', address: '00:00:00:00:16:36', state: 'connected', type: 'bt_audio', display: false }
          ]
        }));
      } else {
        cb(JSON.stringify({ returnValue: true }));
      }
    }
  }
};

vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tweaks/settings-keyfilter.js'), 'utf8'), kfBox, { filename: 'tweaks/settings-keyfilter.js' });
const sendKey = (k, pressed, rep = false) => kfBox.handleQuickMenuSettingsKey(k, pressed, rep);

// Closed: unrelated keys pass right through
assert.equal(sendKey(kfBox.Qt.Key_Down, true), kfBox.KeyPolicy.NextPolicy);

// Short-press Settings opens on Row 1 (Backlight)
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, true);
assert.equal(uiObj.focusRow, 1);
assert.equal(uiObj.contextLabel, 'YouTube');
assert.equal(uiObj.haylouOn, true);
assert.equal(uiObj.lgSoundOn, false);
assert.equal(uiObj.backlight, 70);

// Volume keys pass through while open
assert.equal(sendKey(kfBox.Qt.Key_VolumeUp, true), kfBox.KeyPolicy.NextPolicy);

// Right adjusts Backlight 70 -> 75
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.backlight, 75);
assert(lunaCalls.some((c) => c.method === '/setSystemSettings' && c.p.settings.backlight === 75));

// Navigate down to Picture (Row 2) and step right to Cinema
assert.equal(sendKey(kfBox.Qt.Key_Down, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusRow, 2);
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.pictureLabel, 'Cinema');

// Moving down from Row 0 col 3 clamps focusCol to 0 on Row 1
uiObj.focusRow = 0;
uiObj.focusCol = 3;
assert.equal(sendKey(kfBox.Qt.Key_Down, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusRow, 1);
assert.equal(uiObj.focusCol, 0);

// Navigate to BT tiles row (Row 5): col 0 = LG Sound, col 1 = Haylou
uiObj.focusRow = 5;
uiObj.focusCol = 0;
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusCol, 1);
assert.equal(sendKey(kfBox.Qt.Key_Left, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusCol, 0);

// Return on col 0 connects LG MINI & disconnects Haylou
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.lgSoundOn, true);
assert.equal(uiObj.haylouOn, false);
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.btaudiosrc' && c.method === '/disconnect' && c.p.address === '00:00:00:00:16:36'));
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.btaudiosrc' && c.method === '/connect' && c.p.address === '08:ef:3b:13:ac:df'));

// Return on col 1 connects Haylou & disconnects LG MINI
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusCol, 1);
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.haylouOn, true);
assert.equal(uiObj.lgSoundOn, false);

// Sleep timer (Row 6) step Right: Off -> 30 min
uiObj.focusRow = 6;
uiObj.focusCol = 0;
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.sleepLabel, '30 min');

// Wallpaper switcher (Row 8 col 0): Right steps Aurora -> Horizon and persists quickmenu.wallpaper
uiObj.focusRow = 8;
uiObj.focusCol = 0;
assert.equal(uiObj.wallpaperDimOn, false, 'Wallpaper dim must default OFF');
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.wallpaperLabel, 'Horizon');
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && c.p.configs['quickmenu.wallpaper'] === 'horizon'));
// Row 8 col 1 toggles optional dark readability scrim (quickmenu.wallpaperDim)
uiObj.focusCol = 1;
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.wallpaperDimOn, true);
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && c.p.configs['quickmenu.wallpaperDim'] === true));
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.wallpaperDimOn, false);

// Footer (Row 9): col 0 = Screen off, col 1 = LG Settings
uiObj.focusRow = 9;
uiObj.focusCol = 0;
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusCol, 1);
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert(launched.includes('com.palm.app.settings'));
assert.equal(uiObj.open, false);

// Re-open, activate Screen off (Row 9 col 0) -> closes menu and queues turnOffScreen
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, true);
uiObj.focusRow = 9;
uiObj.focusCol = 0;
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, false);
for (const t of [...timers.values()]) { if (t.ms === 350) t.fn(); }
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.tvpower' && c.method === '/power/turnOffScreen'));

// Re-open and verify Back closes Quick Menu AND swallows matching key-up
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, true);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, false);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);

// Long-press Settings (600ms hold) opens stock LG Settings
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
for (const t of [...timers.values()]) { if (t.ms === 600) t.fn(); }
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, false), kfBox.KeyPolicy.Accepted);
assert(launched.includes('com.palm.app.settings'));

// Hardware long-press Qt.Key_Option closes Quick Menu and passes through to stock LG Settings
uiObj.open = true;
assert.equal(sendKey(kfBox.Qt.Key_Option, true), kfBox.KeyPolicy.NextPolicy);
assert.equal(uiObj.open, false);

// Short-press Home (Qt.Key_Super_L) opens Obsidian Glass Home Screen
assert.equal(sendKey(kfBox.Qt.Key_Super_L, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Super_L, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, true);
assert.equal(homeObj.focusZone, 0);
assert.equal(homeObj.focusIndex, 0);
assert.equal(homeObj.networkType, 'Wi-Fi');
assert.equal(homeObj.resumeTitle, 'YouTube');
assert.equal(homeObj.dockItems.length, 6);
assert.equal(homeObj.dockItems[0].id, 'com.esfand.webos');
assert.equal(homeObj.dockItems[1].id, 'com.tube2027.webos');
assert.equal(homeObj.dockItems[2].id, 'com.atube.webos');
assert.equal(homeObj.dockItems[3].id, 'HDMI_3');
assert.equal(homeObj.dockItems[3].tileBg, '#107C10');
assert.equal(homeObj.wallpaperUrl, 'file:///var/lib/webos-quick-menu/tweaks/wallpapers/horizon.jpg');
assert.equal(homeObj.dockItems[4].id, 'com.wolfwire.webos');
assert.equal(homeObj.dockItems[5].id, 'drawer');
assert.equal(homeObj.apps.some((a) => a.id === 'com.webos.app.home'), false);
assert.equal(homeObj.apps.some((a) => a.id === 'com.tvweb.home'), false);
assert.equal(homeObj.apps.some((a) => a.id === 'io.github.johnluck3331.quickmenu'), false);

// Signature caching: repeating refresh with identical apps must NOT rebuild homeObj.apps
const prevAssigns = homeAppsAssigns;
kfBox.qmRefreshApps();
assert.equal(homeAppsAssigns, prevAssigns, 'Identical app list must not reassign homeObj.apps');

// Navigate Zone 0 -> Zone 1 (Inputs & Audio Strip) -> toggle BT directly from Home
assert.equal(sendKey(kfBox.Qt.Key_Down, true), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.focusZone, 1);
homeObj.focusIndex = 4; // LG MINI
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Return, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.lgSoundOn, true);
assert.equal(homeObj.haylouOn, false);

// Open Quick Menu on top of Home via top-bar callback
homeObj.callbacks.onOpenQuickMenu();
assert.equal(uiObj.open, true);
assert.equal(homeObj.open, true);
assert.equal(homeObj.dimmed, true);

// First Back closes Quick Menu ONLY (Home stays open and undims)
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, false);
assert.equal(homeObj.open, true);
assert.equal(homeObj.dimmed, false);

// Open All Apps Drawer via Zone 0 slot 5 ("drawer")
homeObj.callbacks.onActivateItem(0, 5, 'drawer');
assert.equal(homeObj.focusZone, 2);
assert.equal(homeObj.focusIndex, 0);

// Back inside drawer returns to Dock (slot 5), does NOT close Home
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, true);
assert.equal(homeObj.focusZone, 0);
assert.equal(homeObj.focusIndex, 5);

// Second Back closes Home Screen and swallows matching key-up
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, false);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);

// Launch Shield test: launching WolfWire VPN swallows release, blocks double-launch,
// keeps Home open until foreground changes to WolfWire VPN!
kfBox.init();
launched.length = 0;
timers.clear();
assert.equal(sendKey(kfBox.Qt.Key_Super_L, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Super_L, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, true);
homeObj.focusZone = 0;
homeObj.focusIndex = 4; // WolfWire VPN
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.launching, true);
assert.equal(homeObj.launchingAppId, 'com.wolfwire.webos');
assert.equal(homeObj.open, true, 'Home stays open as shield until target app is foreground');
assert.equal(sendKey(kfBox.Qt.Key_Return, false), kfBox.KeyPolicy.Accepted, 'Return release swallowed');
// Second launch attempt during shield must be ignored
homeObj.callbacks.onActivateItem(0, 1, 'com.tube2027.webos');
assert.deepEqual(launched, ['com.wolfwire.webos'], 'Only chosen app must launch');
// Once target app becomes foreground, shield clears and Home closes cleanly
mockFgApp = 'com.wolfwire.webos';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
assert.equal(homeObj.launching, false);
assert.equal(homeObj.open, false);

// Launch Shield safety timeout clears shield even if foreground event never fires
launched.length = 0;
timers.clear();
assert.equal(sendKey(kfBox.Qt.Key_Super_L, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Super_L, false), kfBox.KeyPolicy.Accepted);
homeObj.callbacks.onActivateItem(0, 0, 'com.esfand.webos');
assert.equal(homeObj.launching, true);
for (const t of [...timers.values()]) { if (t.ms === 1200) t.fn(); }
assert.equal(homeObj.launching, false);
assert.equal(homeObj.open, false);
assert.deepEqual(launched, ['com.esfand.webos']);

// Long-press Home (600ms) opens stock LG Home
launched.length = 0;
timers.clear();
assert.equal(sendKey(kfBox.Qt.Key_Super_L, true), kfBox.KeyPolicy.Accepted);
for (const t of [...timers.values()]) { if (t.ms === 600) t.fn(); }
assert.equal(sendKey(kfBox.Qt.Key_Super_L, false), kfBox.KeyPolicy.Accepted);
assert(launched.includes('com.webos.app.home'));

// init() subscriptions + Obsidian Home as default (quickmenu.homeOnly)
assert.equal(typeof kfBox.init, 'function');
kfBox.init();
assert(kfBox.lunaCall.subs.has('com.webos.service.config/getConfigs'));
assert(kfBox.lunaCall.subs.has('com.webos.applicationManager/getForegroundAppInfo'));
assert(kfBox.lunaCall.subs.has('com.webos.service.tvpower/power/getPowerState'));

// Toggle Row 7 (WolfWire VPN) from Quick Menu via configd bridge (quickmenu.vpnStatus / quickmenu.vpnCmd)
kfBox.init();
kfBox.lunaCall.emit('com.webos.service.config', '/getConfigs', {
  configs: {
    'quickmenu.vpnStatus': {
      ok: true,
      state: 'connected',
      countryCode: 'BG',
      country: 'Bulgaria',
      location: 'BG/SOF',
      exitIp: '45.58.214.72',
      quota: '53.7 GB left'
    }
  }
});
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, true);
assert.equal(uiObj.vpnState, 'connected');
assert.equal(uiObj.vpnCountry, 'Bulgaria');
assert.equal(uiObj.vpnCountryCode, 'BG');
uiObj.focusRow = 7;
uiObj.focusCol = 0;
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Return, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.vpnState, 'disconnecting');
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && /^disconnect:/.test(c.p.configs['quickmenu.vpnCmd'] || '')));
kfBox.lunaCall.emit('com.webos.service.config', '/getConfigs', {
  configs: { 'quickmenu.vpnStatus': { ok: true, state: 'disconnected', countryCode: '', country: '', location: '', exitIp: '', quota: '' } }
});
assert.equal(uiObj.vpnState, 'disconnected');
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Return, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.vpnState, 'connecting');
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && /^connect:/.test(c.p.configs['quickmenu.vpnCmd'] || '')));
kfBox.lunaCall.emit('com.webos.service.config', '/getConfigs', {
  configs: { 'quickmenu.vpnStatus': { ok: true, state: 'connected', countryCode: 'BG', country: 'Bulgaria', location: 'BG/SOF', exitIp: '45.58.214.72', quota: '53.7 GB left' } }
});
assert.equal(uiObj.vpnState, 'connected');
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);

// Toggle Obsidian Home default ON via tucked All Apps Drawer callback -> persists quickmenu.homeOnly = true
assert.equal(sendKey(kfBox.Qt.Key_Super_L, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.Qt.Key_Super_L, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, true);
homeObj.callbacks.onToggleDefaultHome();
assert.equal(homeObj.defaultHomeOn, true);
assert.equal(uiObj.defaultHomeOn, true);
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && c.p.configs['quickmenu.homeOnly'] === true));

// With homeOnly=true, transitioning to com.webos.app.home auto-opens Obsidian Home
homeObj.open = false;
mockFgApp = 'com.webos.app.home';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
assert.equal(homeObj.open, true);

// Back on Obsidian Home when LG Home is underneath keeps Obsidian Home open
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, true);

// Hold Home (>=600ms) temporarily allows stock LG Home without immediately re-covering it
timers.clear();
assert.equal(sendKey(kfBox.Qt.Key_Super_L, true), kfBox.KeyPolicy.Accepted);
for (const t of [...timers.values()]) { if (t.ms === 600) t.fn(); }
assert.equal(sendKey(kfBox.Qt.Key_Super_L, false), kfBox.KeyPolicy.Accepted);
assert.equal(homeObj.open, false);
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
assert.equal(homeObj.open, false);

// Launching an app resets qmAllowLgHomeOnce and keeps Obsidian Home closed
mockFgApp = 'com.tube2027.webos';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
assert.equal(homeObj.open, false);
// Next transition to com.webos.app.home auto-opens Obsidian Home again
mockFgApp = 'com.webos.app.home';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
assert.equal(homeObj.open, true);

// Power-off & Suspend instantly hide both overlays (0 ms, instantOff = true) and pass key through
homeObj.open = true;
uiObj.open = true;
homeObj.instantOff = false;
uiObj.instantOff = false;
assert.equal(sendKey(kfBox.Qt.Key_PowerOff, true), kfBox.KeyPolicy.NextPolicy);
assert.equal(homeObj.open, false);
assert.equal(homeObj.instantOff, true);
assert.equal(uiObj.open, false);
assert.equal(uiObj.instantOff, true);

// tvpowerd leaving Active (e.g. Active Standby / Prepare Suspend) also hides instantly
homeObj.open = true;
homeObj.instantOff = false;
kfBox.lunaCall.emit('com.webos.service.tvpower', '/power/getPowerState', { state: 'Active Standby' });
assert.equal(homeObj.open, false);
assert.equal(homeObj.instantOff, true);

// Returning to Active with homeOnly=true re-opens Home cleanly with instantOff reset
// AND clears any stale long-press/swallow state from mid-press suspend!
mockFgApp = 'com.webos.app.home';
kfBox.lunaCall.emit('com.webos.service.tvpower', '/power/getPowerState', { state: 'Active' });
assert.equal(homeObj.open, true);
assert.equal(homeObj.instantOff, false);

// Stale qmLongFired/qmSwallowKey reset across suspend/wake so Settings ALWAYS opens Quick Menu
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
for (const t of [...timers.values()]) { if (t.ms === 600) t.fn(); }
kfBox.lunaCall.emit('com.webos.service.tvpower', '/power/getPowerState', { state: 'Active Standby' });
kfBox.lunaCall.emit('com.webos.service.tvpower', '/power/getPowerState', { state: 'Active' });
stackLog.length = 0;
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Settings, false), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.open, true, 'Settings must open Quick Menu immediately after wake');
assert(stackLog.includes('qmAfterHome'), 'Quick Menu must always stack above HomeScreenUI');
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, true), kfBox.KeyPolicy.Accepted);
assert.equal(sendKey(kfBox.WebOS.Key_webOS_Back, false), kfBox.KeyPolicy.Accepted);

// Dynamic customWallpapers list via configd + wrap-around stepping
kfBox.lunaCall.emit('com.webos.service.config', '/getConfigs', {
  configs: {
    'quickmenu.customWallpapers': [
      { id: 'alps', label: 'Alps', url: 'file:///var/lib/webos-quick-menu/wallpapers/alps.jpg' }
    ],
    'quickmenu.wallpaper': 'alps'
  }
});
assert.equal(homeObj.wallpaperUrl, 'file:///var/lib/webos-quick-menu/wallpapers/alps.jpg');
assert.equal(uiObj.wallpaperLabel, 'Alps');

// Turning default Home OFF via tucked All Apps Drawer callback restores stock LG Home
homeObj.callbacks.onToggleDefaultHome();
assert.equal(uiObj.defaultHomeOn, false);
assert.equal(homeObj.open, false);
assert(lunaCalls.some((c) => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && c.p.configs['quickmenu.homeOnly'] === false));

// v5.3.2: qmApplyNativeStack enforces qmAfterHome even if starfishVolume is temporarily null
const origVol = kfBox.views.starfishVolume;
kfBox.views.starfishVolume = null;
stackLog.length = 0;
vm.runInContext('qmApplyNativeStack()', kfBox);
assert(stackLog.includes('qmAfterHome'), 'Quick Menu must stay stacked above HomeScreenUI even when starfishVolume is null');
kfBox.views.starfishVolume = origVol;

// v5.3.2: qmOpen self-heals when a cached qmUI instance throws on property assignment
let brokenDestroyed = false;
const brokenUi = {
  objectName: 'quickMenuOverlay',
  parent: mockHost,
  get open() { return false; },
  set open(_v) { throw new Error('stale overlay'); },
  instantOff: false,
  focusRow: 1,
  focusCol: 0,
  destroy() { brokenDestroyed = true; }
};
kfBox.__brokenUi = brokenUi;
vm.runInContext('qmUI = __brokenUi', kfBox);
vm.runInContext('qmOpen()', kfBox);
assert.equal(brokenDestroyed, true, 'Broken cached qmUI must be destroyed on open failure');
assert.equal(uiObj.open, true, 'qmOpen must recreate and open fresh QuickMenuUI automatically');
vm.runInContext('qmClose()', kfBox);

// v5.3.2: register-overlay.js semantic chain comparison ignores configd object key order
const regSrc = fs.readFileSync(path.join(ROOT, 'tools/register-overlay.js'), 'utf8');
assert(regSrc.includes('function sameChain('), 'register-overlay.js must use semantic sameChain()');
assert.equal(regSrc.includes('JSON.stringify(list) === JSON.stringify(next)'), false, 'register-overlay.js must not rely on JSON.stringify key order');
const sameChainMatch = regSrc.match(/function sameChain\([\s\S]*?\n\}/);
assert(sameChainMatch, 'sameChain helper missing');
const sameChainFn = vm.runInNewContext(`(${sameChainMatch[0]})`);
assert.equal(
  sameChainFn(
    [{ handler: 'h1', file: '/a.js' }, { handler: 'h2', file: '/b.js' }],
    [{ file: '/a.js', handler: 'h1' }, { file: '/b.js', handler: 'h2' }]
  ),
  true,
  'sameChain must match entries with reversed key order'
);
assert.equal(
  sameChainFn(
    [{ handler: 'h1', file: '/a.js' }, { handler: 'h2', file: '/b.js' }],
    [{ file: '/b.js', handler: 'h2' }, { file: '/a.js', handler: 'h1' }]
  ),
  false,
  'sameChain must detect order changes'
);

// 4. Verify shell scripts, keyfilter JS, and QML have LF line endings
for (const f of [
  path.join(ROOT, 'install.sh'),
  path.join(ROOT, 'quick-menu.sh'),
  ...collect(path.join(ROOT, 'tools'), '.sh'),
  ...collect(path.join(ROOT, 'tweaks'), '.sh'),
  ...collect(path.join(ROOT, 'tweaks'), '.js'),
  ...collect(path.join(ROOT, 'tweaks'), '.qml')
]) {
  const bytes = fs.readFileSync(f);
  assert.equal(bytes.includes('\r'), false, `${path.relative(ROOT, f)} must use LF line endings`);
}

// 5. Verify packaged IPK & tv.json metadata if present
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

// 6. Verify English-only + no custom font bloat
const homeQmlV54 = fs.readFileSync(path.join(ROOT, 'tweaks/HomeScreenUI.qml'), 'utf8');
assert(homeQmlV54.includes('runningPanelOverlay'), 'HomeScreenUI.qml must include runningPanelOverlay');
assert(homeQmlV54.includes('Confirm Reboot?'), 'HomeScreenUI.qml must use 2-tap Reboot TV confirmation');
assert(homeQmlV54.includes('Close All Apps'), 'HomeScreenUI.qml must include Close All Apps button');
const kfSrcV54 = fs.readFileSync(path.join(ROOT, 'tweaks/settings-keyfilter.js'), 'utf8');
assert(kfSrcV54.includes('qmRefreshRunningApps'), 'settings-keyfilter.js must define qmRefreshRunningApps');
assert(kfSrcV54.includes('qmCloseAllRunningApps'), 'settings-keyfilter.js must define qmCloseAllRunningApps');
assert(kfSrcV54.includes('/power/reboot'), 'settings-keyfilter.js must call /power/reboot for Reboot TV');

const labelsSrc = fs.readFileSync(path.join(ROOT, 'app/labels.js'), 'utf8');
assert.equal(/\bvar PT\b/.test(labelsSrc), false, 'labels.js must be English-only');
const tvAppSrc = fs.readFileSync(path.join(ROOT, 'tv-app/app.js'), 'utf8');
assert.equal(/\bvar PT\b/.test(tvAppSrc), false, 'tv-app/app.js must be English-only');
const cssSrc = fs.readFileSync(path.join(ROOT, 'app/style.css'), 'utf8');
assert.equal(cssSrc.includes('@font-face'), false, 'style.css should use native LG Smart UI font (no @font-face)');
assert.equal(fs.existsSync(path.join(ROOT, 'app/fonts')), false, 'app/fonts/ should be removed to keep package ultra-light');

// Verify wallpaper & official Xbox assets exist
for (const asset of [
  'tweaks/wallpapers/aurora.jpg',
  'tweaks/wallpapers/horizon.jpg',
  'tweaks/wallpapers/alpine.jpg',
  'tweaks/wallpapers/glass.jpg',
  'tweaks/assets/xbox-logo.png'
]) {
  assert.equal(fs.existsSync(path.join(ROOT, asset)), true, `Missing asset: ${asset}`);
}

console.log('nano-check PASSED: Native QtQuick 2.4 QML, keyfilter harness, LF scripts, and packaging verified.');
