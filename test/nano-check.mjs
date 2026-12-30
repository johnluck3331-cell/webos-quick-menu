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

// 2. Verify QtQuick 2.4 compatibility & zero heavy GPU effects in ALL QML overlays and lazy modals
const ALL_QML_RELS = [
  'tweaks/QuickMenuUI.qml',
  'tweaks/HomeScreenUI.qml',
  'tweaks/RunningPanelModal.qml',
  'tweaks/DockEditorModal.qml',
  'tweaks/IrRemoteModal.qml',
  'tweaks/WallpaperPickerModal.qml'
];
for (const qmlRel of ALL_QML_RELS) {
  const qmlSrc = fs.readFileSync(path.join(ROOT, qmlRel), 'utf8');
  assert(qmlSrc.includes('import QtQuick 2.4'), `${qmlRel} must import QtQuick 2.4`);
  assert(!/import QtQuick 2\.(?:[5-9]|1\d)/.test(qmlSrc), `${qmlRel} must not require QtQuick > 2.4`);
  assert(!/font\.weight:\s*\d/.test(qmlSrc), `${qmlRel} must use Font.* enum weights for QtQuick 2.4`);
  assert(!/\b(TapHandler|HoverHandler|Shape)\b/.test(qmlSrc), `${qmlRel} must not use QtQuick 2.12+ handlers`);
  assert(!/QtGraphicalEffects|\b(DropShadow|FastBlur|GaussianBlur)\b/.test(qmlSrc), `${qmlRel} must not use heavy QtGraphicalEffects / blur / DropShadow`);
  assert.equal(/Text\s*\{[^}]*\bcolor:\s*[^}]*(?<!\.)\bisFocused\b/.test(qmlSrc), false, `${qmlRel}: Nested Text items must use qualified <id>.isFocused`);
  if (qmlRel === 'tweaks/HomeScreenUI.qml') {
    assert(!/id:\s*(?:dockCard|appCard)[\s\S]{0,300}clip:\s*true/.test(qmlSrc), 'Scaled rounded cards must not set clip: true in QtQuick 2.4');
    assert(/id:\s*wpImage[\s\S]{0,350}cache:\s*false/.test(qmlSrc), 'Wallpaper Image must set cache: false to cap RAM to 1 texture');
    assert(qmlSrc.includes('RunningPanelModal.qml?v=8.0.0'), 'Running modal must be lazy-loaded');
    assert(qmlSrc.includes('DockEditorModal.qml?v=8.0.0'), 'Dock Editor modal must be lazy-loaded');
    assert(qmlSrc.includes('IrRemoteModal.qml?v=8.0.0'), 'IR Remote modal must be lazy-loaded');
    assert(qmlSrc.includes('WallpaperPickerModal.qml?v=8.0.0'), 'Wallpaper Picker modal must be lazy-loaded');
    assert.equal(/item\.iconColor\s*=\s*Qt\.binding\([^)]*\.isFocused/.test(qmlSrc), false, 'HomeScreenUI must not re-paint Canvas glyphs on isFocused changes');
  }
  if (qmlRel === 'tweaks/QuickMenuUI.qml') {
    assert.equal(/item\.iconColor\s*=\s*Qt\.binding\([^)]*\.isFocused/.test(qmlSrc), false, 'QuickMenuUI must not re-paint Canvas glyphs on isFocused changes');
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
  hdrBadge: '',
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
  gameOptAvailable: false,
  gameOptSubtitle: 'Standard · FreeSync Off',
  gameGenreLabel: 'Standard',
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
  drawerHeaderFocus: -1,
  dockEditorOpen: false,
  dockPinned: [],
  dockAvailable: [],
  dockMaxCount: 7,
  dockEditPane: 0,
  dockEditRow: 0,
  dockEditCol: 0,
  runningPanelOpen: false,
  wpPickerOpen: false,
  wpFocusIdx: 0,
  wallpaperId: 'aurora',
  wallpaperLabel: 'Aurora',
  wallpaperList: [],
  irPanelOpen: false,
  irFocusRow: 0,
  irFocusCol: 0,
  irCodeset: 'R2284',
  irProfileLabel: 'R2284 · LG MINI',
  irMrcuReady: false,
  irBusy: false,
  irLastSent: '',
  irAutoWake: true,
  runningTab: 0,
  runningApps: [],
  runningDaemons: [],
  runningCount: 0,
  daemonRunningCount: 0,
  daemonBusyId: '',
  runningFocusRow: 0,
  runningFocusCol: 0,
  rebootArmed: false,
  timeSyncing: false,
  quickStartOn: true,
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
      if (url === 'file:///var/lib/webos-quick-menu/tweaks/QuickMenuUI.qml?v=8.0.0') {
        return { status: 1, createObject() { return uiObj; }, errorString() { return ''; } };
      }
      if (url === 'file:///var/lib/webos-quick-menu/tweaks/HomeScreenUI.qml?v=8.0.0') {
        return { status: 1, createObject() { return homeObj; }, errorString() { return ''; } };
      }
      assert.fail('Unexpected QML URL: ' + url);
    }
  },
  views: {
    starfishVolume: { parent: mockHost, z: 0 },
    starfishIndicator: { parent: mockHost, z: 0 },
    starfishScreenSaver: { parent: mockHost, z: 0 },
    starfishScreenCover: { parent: mockHost, z: 0 }
  },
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
      } else if (svc === 'com.webos.applicationManager' && method === '/running') {
        cb(JSON.stringify({
          returnValue: true,
          running: [
            { id: 'com.webos.app.home', defaultWindowType: 'card', appType: 'native' },
            { id: 'com.webos.app.hdmi1', defaultWindowType: 'card', appType: 'native' },
            { id: 'com.webos.app.hdmi3', defaultWindowType: 'card', appType: 'native' },
            { id: 'com.webos.app.livetv', defaultWindowType: 'card', appType: 'native' },
            { id: 'com.esfand.webos', defaultWindowType: 'card', appType: 'web' }
          ]
        }));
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
      } else if (svc === 'com.webos.settingsservice' && method === '/getSystemSettings' && p.category === 'other') {
        cb(JSON.stringify({ returnValue: true, settings: { gameOptimization: 'on', gameGenre: 'Standard', freesync: 'off', gameMode: { hdmi1: 'on', hdmi2: 'off', hdmi3: 'on', hdmi4: 'on' } } }));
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
assert.equal(homeObj.dockItems[3].title, 'XBOX');
assert.equal(homeObj.dockItems[3].tileBg, '#09140C');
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

// v5.5.0: qmUiInputsSig prevents QuickMenuUI.inputs Repeater rebuild on backlight step
vm.runInContext('qmOpen()', kfBox);
const prevInputsRef = uiObj.inputs;
vm.runInContext('qmSetBacklight(85)', kfBox);
assert.equal(uiObj.inputs, prevInputsRef, 'qmSyncUI must not reassign qmUI.inputs when inputs are unchanged');
vm.runInContext('qmClose()', kfBox);

// v5.5.0: qmRefreshHome skips picture/sound/sleep Luna RPCs
const beforeHomeCalls = lunaCalls.length;
vm.runInContext('qmRefreshHome(false)', kfBox);
const homeCalls = lunaCalls.slice(beforeHomeCalls);
assert.equal(homeCalls.some(c => c.svc === 'com.webos.settingsservice'), false, 'qmRefreshHome must not call settingsservice (picture/sound/sleep)');

// v5.5.0: Running Apps modal D-pad navigation, key isolation, and 2-tap reboot guard
vm.runInContext('qmHomeOpen(false)', kfBox);
vm.runInContext('qmRunningApps = [{id:"com.esfand.webos",title:"Esfand"},{id:"com.obsidian.arcade",title:"Obsidian Arcade"}]; qmHomeUI.runningApps = qmRunningApps.slice(); qmHomeUI.runningFocusRow = 0; qmHomeUI.runningFocusCol = 0; qmHomeUI.runningPanelOpen = true;', kfBox);
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox), 1, 'Running panel must accept Right key');
assert.equal(homeObj.runningFocusCol, 1, 'Right key moves focus to Close button');
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Down, true, false)', kfBox), 1, 'Running panel must accept Down key');
assert.equal(homeObj.runningFocusRow, 1, 'Down key moves to second running app');
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Down, true, false)', kfBox);
assert.equal(homeObj.runningFocusRow, 2, 'Down key moves to bottom action bar');
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox);
assert.equal(homeObj.runningFocusCol, 2, 'Right key reaches Quick Start+ button');
const beforeQs = lunaCalls.length;
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox);
assert.equal(homeObj.quickStartOn, false, 'Quick Start+ toggles off');
assert(lunaCalls.slice(beforeQs).some(c => c.svc === 'com.webos.settingsservice' && c.method === '/setSystemSettings' && c.p.category === 'option' && c.p.settings.quickStartMode === 'off'), 'Quick Start+ persists option/quickStartMode=off');
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox);
assert.equal(homeObj.quickStartOn, true, 'Quick Start+ toggles back on');
assert(lunaCalls.slice(beforeQs).some(c => c.svc === 'com.webos.settingsservice' && c.method === '/setSystemSettings' && c.p.category === 'option' && c.p.settings.quickStartMode === 'on'), 'Quick Start+ persists option/quickStartMode=on');
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox);
assert.equal(homeObj.runningFocusCol, 3, 'Right key reaches Sync Tehran Time button');
const beforeTimeSync = lunaCalls.length;
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox);
assert.equal(homeObj.timeSyncing, true, 'Sync Tehran Time marks syncing state');
assert(lunaCalls.slice(beforeTimeSync).some(c => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && /^sync:/.test(c.p.configs['quickmenu.timeCmd'] || '')), 'Sync button writes quickmenu.timeCmd');
kfBox.lunaCall.emit('com.webos.service.config', '/getConfigs', {
  configs: { 'quickmenu.timeStatus': { state: 'ok', utc: 1798157500, tehran: '2026-12-25 03:41', source: 'www.google.com' } }
});
assert.equal(homeObj.timeSyncing, false, 'timeStatus ok clears syncing state');
assert.equal(homeObj.clockText, '03:41', 'timeStatus ok updates Home clock immediately');
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox);
assert.equal(homeObj.runningFocusCol, 4, 'Right key reaches Reboot TV button');
const beforeReboot = lunaCalls.length;
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox);
assert.equal(homeObj.rebootArmed, true, 'First Enter arms Reboot TV');
assert.equal(lunaCalls.slice(beforeReboot).some(c => c.method === '/power/reboot'), false, 'First Enter must not reboot yet');
vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox);
assert.equal(lunaCalls.slice(beforeReboot).some(c => c.method === '/power/reboot'), true, 'Second Enter triggers /power/reboot');
vm.runInContext('qmHomeClose()', kfBox);

// v5.6.0: Customize Main Home Dock (add, reorder, remove, max limit, reset, drawer header D-pad, configd persistence)
vm.runInContext('qmHomeOpen(false)', kfBox);
homeObj.focusZone = 2;
homeObj.focusIndex = 0;
homeObj.drawerHeaderFocus = -1;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Up, true, false)', kfBox), 1);
assert.equal(homeObj.drawerHeaderFocus, 0, 'Up from row 0 of All Apps focuses Edit Home header pill');
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.dockEditorOpen, true, 'OK on Edit Home opens Customize Home modal');
assert.equal(homeObj.dockPinned.length, 5, 'Default dock has 5 pinned items');
// Jump right to Available list, add first available item, verify dock grew and persisted
const availFirstId = homeObj.dockAvailable[0].id;
homeObj.dockEditPane = 1;
homeObj.dockEditRow = 0;
const beforeDockSave = lunaCalls.length;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.dockPinned.length, 6, 'Adding item increases pinned count to 6');
assert.equal(homeObj.dockItems[homeObj.dockItems.length - 1].id, 'drawer', 'All Apps must stay last');
assert.equal(homeObj.dockItems[5].id, availFirstId, 'Added item appears before All Apps');
assert(lunaCalls.slice(beforeDockSave).some(c => c.svc === 'com.webos.service.config' && c.method === '/setConfigs' && Array.isArray(c.p.configs['quickmenu.dockItems']) && c.p.configs['quickmenu.dockItems'].includes(availFirstId)), 'Dock order must persist via configd');
// Move added item up (index 5 -> 4) via D-pad
homeObj.dockEditPane = 0;
homeObj.dockEditRow = 5;
homeObj.dockEditCol = 0; // Up arrow
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.dockEditRow, 4, 'Focus follows moved item upward');
assert.equal(homeObj.dockItems[4].id, availFirstId, 'Moved item shifted to position 4');
// Remove moved item via col 2 (-)
homeObj.dockEditCol = 2;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.dockPinned.length, 5, 'Removing item restores count to 5');
// Config push from configd overrides dock order live
kfBox.lunaCall.emit('com.webos.service.config', '/getConfigs', {
  configs: { 'quickmenu.dockItems': ['HDMI_3', 'com.esfand.webos', 'com.webos.app.browser'] }
});
assert.equal(homeObj.dockItems.length, 4, '3 pinned + All Apps = 4 tiles');
assert.equal(homeObj.dockItems[0].id, 'HDMI_3', 'Xbox moves to slot 0');
assert.equal(homeObj.dockItems[3].id, 'drawer', 'All Apps stays at index 3');
assert.equal(vm.runInContext('qmDrawerDockIndex()', kfBox), 3, 'qmDrawerDockIndex tracks dynamic dock size');
// Respect QM_DOCK_MAX = 7
vm.runInContext('qmSaveDockIds(["com.esfand.webos","com.tube2027.webos","com.atube.webos","HDMI_3","com.wolfwire.webos","HDMI_1","HDMI_2","HDMI_4"])', kfBox);
assert.equal(homeObj.dockPinned.length, 7, 'Dock must cap at 7 pinned items');
vm.runInContext('qmDockAdd("com.webos.app.browser")', kfBox);
assert.equal(homeObj.dockPinned.length, 7, 'Adding beyond 7 must be blocked');
// Reset Default restores original 5
vm.runInContext('qmDockReset()', kfBox);
assert.equal(homeObj.dockPinned.length, 5, 'Reset restores 5 default items');
assert.equal(homeObj.dockItems[0].id, 'com.esfand.webos');
assert.equal(homeObj.dockItems[5].id, 'drawer');
// Back closes Dock Editor without closing drawer
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Escape, true, false)', kfBox), 1);
assert.equal(homeObj.dockEditorOpen, false);
assert.equal(homeObj.focusZone, 2, 'Back from editor stays inside All Apps drawer');
vm.runInContext('qmHomeClose()', kfBox);

// v5.9.0: Game Optimizer row appears on HDMI with Game Mode active (e.g. Xbox HDMI 3) and hides off-HDMI
mockFgApp = 'com.webos.app.home';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
vm.runInContext('qmOpen()', kfBox);
assert.equal(uiObj.gameOptAvailable, false, 'Game Optimizer row must stay hidden on Home');
vm.runInContext('qmClose()', kfBox);

mockFgApp = 'com.webos.app.hdmi3';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
launched.length = 0;
vm.runInContext('qmOpen()', kfBox);
assert.equal(uiObj.gameOptAvailable, true, 'Game Optimizer row must show on Xbox (HDMI 3) when gameMode.hdmi3=on');
assert.equal(uiObj.gameGenreLabel, 'Standard');
// Up from Backlight (Row 1) lands directly on Game Optimizer (Row 10)
assert.equal(sendKey(kfBox.Qt.Key_Up, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusRow, 10, 'Up from Backlight lands on Game Optimizer row');
// Right switches to Genre button (col 1) and Enter cycles Standard -> FPS
assert.equal(sendKey(kfBox.Qt.Key_Right, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusCol, 1);
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.gameGenreLabel, 'FPS', 'Genre cycles Standard -> FPS');
assert(lunaCalls.some(c => c.svc === 'com.webos.settingsservice' && c.method === '/setSystemSettings' && c.p.category === 'other' && c.p.settings.gameGenre === 'FPS'));
// Left returns to Open button (col 0) and Enter launches com.webos.app.gameoptimizer
assert.equal(sendKey(kfBox.Qt.Key_Left, true), kfBox.KeyPolicy.Accepted);
assert.equal(uiObj.focusCol, 0);
assert.equal(sendKey(kfBox.Qt.Key_Return, true), kfBox.KeyPolicy.Accepted);
assert(launched.includes('com.webos.app.gameoptimizer'), 'Must launch native com.webos.app.gameoptimizer overlay');
assert.equal(uiObj.open, false, 'Quick Menu closes when opening Game Optimizer');
// Leaving HDMI hides Game Optimizer row immediately
mockFgApp = 'com.tube2027.webos';
kfBox.lunaCall.emit('com.webos.applicationManager', '/getForegroundAppInfo', { appId: mockFgApp });
assert.equal(uiObj.gameOptAvailable, false, 'Game Optimizer hides when leaving HDMI');

// v6.0.0: QuickMenuUI contrast fix check (no unqualified color: isFocused inside gameGenreBtn)
const qmQmlV6 = fs.readFileSync(path.join(ROOT, 'tweaks/QuickMenuUI.qml'), 'utf8');
assert(qmQmlV6.includes('color: gameGenreBtn.isFocused ? "#FFFFFF" : "#ECFFF3"'), 'gameGenreBtn value text must use qualified gameGenreBtn.isFocused');
assert.equal(/id:\s*gameGenreBtn[\s\S]{0,1200}color:\s*isFocused\s*\?\s*"#FFFFFF"/.test(qmQmlV6), false, 'gameGenreBtn must not use unqualified isFocused');

// v6.0.0: hdrBadge formatting, qmPicDescKey caching, and backlight fast-path skipping Home sync
vm.runInContext('qmDynRange = "hdrALLM"; qmPicMode = "hdrGame"; qmSyncUI(false);', kfBox);
assert.equal(uiObj.hdrBadge, 'HDR · ALLM', 'hdrALLM must render HDR · ALLM badge');
vm.runInContext('qmDynRange = ""; qmPicMode = "normal"; qmSyncUI(false);', kfBox);
assert.equal(uiObj.hdrBadge, '', 'SDR normal mode must hide HDR badge');

// qmPicDescKey caching: second qmRefreshPicture(false) on same fgApp/dynamicRange/pictureMode skips /getSystemSettingDesc
vm.runInContext('qmPicDescKey = "";', kfBox);
const descBefore1 = lunaCalls.filter(c => c.method === '/getSystemSettingDesc' && c.p.category === 'picture').length;
vm.runInContext('qmRefreshPicture(false)', kfBox);
const descAfter1 = lunaCalls.filter(c => c.method === '/getSystemSettingDesc' && c.p.category === 'picture').length;
assert.equal(descAfter1, descBefore1 + 1, 'First qmRefreshPicture(false) fetches picture desc');
vm.runInContext('qmRefreshPicture(false)', kfBox);
const descAfter2 = lunaCalls.filter(c => c.method === '/getSystemSettingDesc' && c.p.category === 'picture').length;
assert.equal(descAfter2, descAfter1, 'Repeated qmRefreshPicture(false) must skip redundant /getSystemSettingDesc');

// qmSetBacklight fast-path must not run qmSyncHomeUI while Home is open
vm.runInContext('qmHomeOpen(false); qmOpen();', kfBox);
const prevHomeClock = homeObj.clockText;
homeObj.clockText = 'SENTINEL';
vm.runInContext('qmSetBacklight(qmBacklight === 50 ? 55 : 50)', kfBox);
assert.equal(homeObj.clockText, 'SENTINEL', 'qmSetBacklight fast-path must not trigger qmSyncHomeUI');
homeObj.clockText = prevHomeClock;
vm.runInContext('qmClose(); qmHomeClose();', kfBox);

// v6.1.0: Running panel shows active HDMI / Live TV input only (hides idle preloaded inputs) and releases it cleanly
mockFgApp = 'com.webos.app.hdmi3';
vm.runInContext('qmFgApp = "com.webos.app.hdmi3"; qmHomeOpen(false); homeRef = qmHomeUI; homeRef.runningPanelOpen = true; qmRefreshRunningApps();', kfBox);
assert.equal(homeObj.runningApps.length, 2, 'Only active HDMI 3 input + Esfand should appear (not idle hdmi1/livetv)');
assert.equal(homeObj.runningApps[0].id, 'com.webos.app.hdmi3', 'Active input appears first');
assert.equal(homeObj.runningApps[0].isInput, true);
assert.equal(homeObj.runningApps[0].isXbox, true);
assert.equal(homeObj.runningApps[1].id, 'com.esfand.webos');
// Closing active input sends /closeByAppId + /launch com.webos.app.home while keeping Running panel open
const beforeCloseInp = lunaCalls.length;
vm.runInContext('qmCloseRunningApp("com.webos.app.hdmi3", "Xbox")', kfBox);
const closeInpCalls = lunaCalls.slice(beforeCloseInp);
assert(closeInpCalls.some(c => c.svc === 'com.webos.applicationManager' && c.method === '/closeByAppId' && c.p.id === 'com.webos.app.hdmi3'), 'Closing input must call /closeByAppId');
assert(closeInpCalls.some(c => c.svc === 'com.webos.applicationManager' && c.method === '/launch' && c.p.id === 'com.webos.app.home'), 'Closing input must release pipeline via /launch com.webos.app.home');
assert.equal(homeObj.resumeTitle, '', 'Closing active input clears Resume pill');
assert.equal(homeObj.runningPanelOpen, true, 'Running panel stays open when closing an input');
// After refresh with fgApp = com.webos.app.home, zero HDMI/Live TV items remain
mockFgApp = 'com.webos.app.home';
vm.runInContext('qmRefreshRunningApps()', kfBox);
assert.equal(homeObj.runningApps.length, 1, 'No HDMI/Live TV items remain when none are active');
assert.equal(homeObj.runningApps[0].id, 'com.esfand.webos');
vm.runInContext('qmHomeClose()', kfBox);

// v7.0.0: Top Bar D-pad Zone 3 navigation, runningCount badge, pinned badge in All Apps, and no dockShell width loop
vm.runInContext('qmHomeOpen(false)', kfBox);
homeObj.focusZone = 0;
homeObj.focusIndex = 2;
homeObj.lastDockIdx = 2;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Up, true, false)', kfBox), 1, 'Up from dock enters Top Bar Zone 3');
assert.equal(homeObj.focusZone, 3, 'Focus moves to Zone 3 (Top Bar)');
const startSlot = homeObj.focusIndex;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox), 1, 'Right navigates across Top Bar pills');
assert.notEqual(homeObj.focusIndex, startSlot, 'Right changes active Top Bar slot');
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Down, true, false)', kfBox), 1, 'Down returns from Top Bar to Dock');
assert.equal(homeObj.focusZone, 0, 'Down returns to Zone 0 (Dock)');
assert.equal(homeObj.focusIndex, 2, 'Down restores lastDockIdx');
// Activating Zone 3 slot 3 opens Running panel and runningCount matches
homeObj.focusZone = 3;
homeObj.focusIndex = 3;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.runningPanelOpen, true, 'OK on Running pill opens Running panel');
assert.equal(homeObj.runningCount, homeObj.runningApps.length, 'runningCount matches runningApps.length');
vm.runInContext('qmHomeClose()', kfBox);
// Verify pinned flags in All Apps
const esfandMeta = homeObj.apps.find(a => a.id === 'com.esfand.webos');
const browserMeta = homeObj.apps.find(a => a.id === 'com.webos.app.browser');
assert.equal(esfandMeta && esfandMeta.pinned, true, 'Pinned dock app must have pinned: true');
assert.equal(browserMeta && browserMeta.pinned, false, 'Unpinned app must have pinned: false');
// Static checks on HomeScreenUI.qml v7.0.0
const homeQmlV7 = fs.readFileSync(path.join(ROOT, 'tweaks/HomeScreenUI.qml'), 'utf8');
assert(homeQmlV7.includes('availWidth: 1688 * qmHome.s'), 'dockRow.availWidth must be constant to avoid binding loop with dockShell.width');
assert.equal(/id:\s*dockRow[\s\S]{0,400}dockShell\.width/.test(homeQmlV7), false, 'dockRow must not reference dockShell.width');
assert.equal(/Text\s*\{[^}]*\bcolor:\s*[^}]*(?<!\.)\bisFocused\b/.test(homeQmlV7), false, 'Nested Text items must use qualified <id>.isFocused');

// v7.2.0: Background Daemons tab inside Running modal + essential service protection
vm.runInContext(`
  qmHomeOpen(false);
  qmOpenRunningPanel();
  qmApplyDaemonStatus({
    ok: true,
    items: [
      { id: "roshana", script: "97-roshana", title: "ROSHANA Streaming Engine", running: true, enabled: true, essential: false, rssMb: 14.1 },
      { id: "xbox-ble", script: "95-xbox-ble", title: "Xbox Wireless Bridge", running: false, enabled: false, essential: false, rssMb: 0 },
      { id: "quick-menu", script: "94-quick-menu", title: "Obsidian Home & Bridge", running: true, enabled: true, essential: true, rssMb: 8.2 }
    ]
  });
`, kfBox);
assert.equal(homeObj.daemonRunningCount, 2, 'daemonRunningCount counts active daemons');
assert.equal(homeObj.runningDaemons.length, 3, 'runningDaemons populated');
vm.runInContext('qmSetRunningTab(1)', kfBox);
assert.equal(homeObj.runningTab, 1, 'Switched to Daemons tab');
// Disabling a non-essential enabled daemon sends disable:<id>:<ts>
const beforeDis = lunaCalls.length;
vm.runInContext('qmHomeUI.runningFocusRow = 0; qmHomeUI.runningFocusCol = 0; qmHomeActivateRunning();', kfBox);
assert(lunaCalls.slice(beforeDis).some(c => c.svc === 'com.webos.service.config' && c.p.configs && /^disable:roshana:/.test(String(c.p.configs['quickmenu.daemonCmd'] || ''))), 'Disabling roshana must send disable:roshana');
// Enabling a disabled daemon sends enable:<id>:<ts>
const beforeEn = lunaCalls.length;
vm.runInContext('qmHomeUI.runningFocusRow = 1; qmHomeUI.runningFocusCol = 0; qmHomeActivateRunning();', kfBox);
assert(lunaCalls.slice(beforeEn).some(c => c.svc === 'com.webos.service.config' && c.p.configs && /^enable:xbox-ble:/.test(String(c.p.configs['quickmenu.daemonCmd'] || ''))), 'Enabling xbox-ble must send enable:xbox-ble');
// Attempting to disable an essential daemon is refused
const beforeEss = lunaCalls.length;
vm.runInContext('qmHomeUI.runningFocusRow = 2; qmHomeUI.runningFocusCol = 0; qmHomeActivateRunning();', kfBox);
assert.equal(lunaCalls.slice(beforeEss).some(c => c.p.configs && c.p.configs['quickmenu.daemonCmd']), false, 'Essential daemon must refuse disable command');
assert(/Essential/.test(homeObj.statusNote), 'Essential daemon shows protected statusNote');
// Up from row 0 enters tab row -1; Left switches back to Apps tab
vm.runInContext('qmHomeUI.runningFocusRow = 0; qmHomeMoveRunning(0, -1);', kfBox);
assert.equal(homeObj.runningFocusRow, -1, 'Up from row 0 moves to tab bar (-1)');
vm.runInContext('qmHomeMoveRunning(-1, 0);', kfBox);
assert.equal(homeObj.runningTab, 0, 'Left on tab bar switches back to Apps tab');
vm.runInContext('qmHomeClose()', kfBox);

// v7.4.0: LG MINI IR Remote (R2284 default, 3x3 verified grid, Auto Wake toggle + BT auto IR power-on, Quick Menu Row 11 IR strip)
vm.runInContext('qmHomeOpen(false)', kfBox);
homeObj.focusZone = 1;
homeObj.focusIndex = 5; // MINI IR
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.irPanelOpen, true, 'OK on Zone 1 slot 5 opens LG MINI IR modal');
assert.equal(homeObj.irCodeset, 'R2284', 'R2284 must be the default LG MINI profile');
assert.equal(homeObj.irFocusRow, 0);
assert.equal(homeObj.irFocusCol, 0);
// Send Power (0,0) -> com.webos.service.irdbmanager/sendIrCommand IR_KEY_POWER on audio/EXT
const beforeIr = lunaCalls.length;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert(lunaCalls.slice(beforeIr).some(c => c.svc === 'com.webos.service.irdbmanager' && c.method === '/sendIrCommand' && c.p.keyCode === 'IR_KEY_POWER' && c.p.deviceType === 'audio' && c.p.connectedInput === 'EXT'), 'Power sends IR_KEY_POWER on audio/EXT');
// Down -> Row 1, Right -> Col 1 (Vol +) -> IR_KEY_VOLUP
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Down, true, false)', kfBox), 1);
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox), 1);
assert.equal(homeObj.irFocusRow, 1);
assert.equal(homeObj.irFocusCol, 1);
const beforeVolIr = lunaCalls.length;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert(lunaCalls.slice(beforeVolIr).some(c => c.svc === 'com.webos.service.irdbmanager' && c.method === '/sendIrCommand' && c.p.keyCode === 'IR_KEY_VOLUP'), 'Vol + sends IR_KEY_VOLUP');
// Row 3 Col 0 cycles profile R2284 -> R4202 -> back to R2284
homeObj.irFocusRow = 3;
homeObj.irFocusCol = 0;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.irCodeset, 'R4202', 'Profile cycles R2284 -> R4202');
vm.runInContext('qmIrProfileIdx = 0; qmIrCodeset = "R2284"; qmIrDeviceType = "audio"; qmIrProfileLabel = "R2284 · LG MINI"; qmIrSyncUi();', kfBox);
// Row 3 Col 1 toggles Auto Wake and persists via configd
homeObj.irFocusCol = 1;
const beforeWakeTog = lunaCalls.length;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.irAutoWake, false, 'Auto Wake toggles off');
assert(lunaCalls.slice(beforeWakeTog).some(c => c.svc === 'com.webos.service.config' && c.p.configs && c.p.configs['quickmenu.irAutoWake'] === false));
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.irAutoWake, true, 'Auto Wake toggles back on');
// Back closes IR modal while keeping Obsidian Home open
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Escape, true, false)', kfBox), 1);
assert.equal(homeObj.irPanelOpen, false, 'Back closes IR modal');
assert.equal(homeObj.open, true, 'Closing IR modal keeps Obsidian Home open');
// Connecting LG MINI BT with Smart Auto Wake: tries BT first (no immediate IR blast);
// if still disconnected after 1500ms, blasts IR_KEY_POWER and schedules 4200ms BT retry!
timers.clear();
const beforeAutoWake = lunaCalls.length;
vm.runInContext('qmSetBt("lg", true)', kfBox);
assert.equal(lunaCalls.slice(beforeAutoWake).some(c => c.svc === 'com.webos.service.irdbmanager' && c.method === '/sendIrCommand'), false, 'Smart Auto Wake must try BT connect first before firing IR');
for (const t of [...timers.values()]) { if (t.ms === 1500) t.fn(); }
assert(lunaCalls.slice(beforeAutoWake).some(c => c.svc === 'com.webos.service.irdbmanager' && c.method === '/sendIrCommand' && c.p.keyCode === 'IR_KEY_POWER'), 'Smart Auto Wake blasts IR_KEY_POWER when CM4540 is still disconnected after 1.5s');
vm.runInContext('qmHomeClose()', kfBox);
// Quick Menu Row 11 (LG MINI IR quick strip): Down from Row 5 lands on Row 11, Right moves cols, Enter blasts IR + hold-to-repeat on Vol+
vm.runInContext('qmOpen()', kfBox);
uiObj.focusRow = 5;
uiObj.focusCol = 0;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Down, true, false)', kfBox), 1);
assert.equal(uiObj.focusRow, 11, 'Down from Row 5 lands on Quick Menu LG MINI IR strip (Row 11)');
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox), 1);
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Right, true, false)', kfBox), 1);
assert.equal(uiObj.focusCol, 2, 'Col 2 is Vol+');
const beforeQmIr = lunaCalls.length;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert(lunaCalls.slice(beforeQmIr).some(c => c.svc === 'com.webos.service.irdbmanager' && c.method === '/sendIrCommand' && c.p.keyCode === 'IR_KEY_VOLUP'), 'Quick Menu Row 11 Col 2 blasts IR_KEY_VOLUP');
// Auto-repeat after throttle window fires another Vol+ step
vm.runInContext('qmIrLastRepeatTs = Date.now() - 300;', kfBox);
const beforeQmRep = lunaCalls.length;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, true)', kfBox), 1);
assert(lunaCalls.slice(beforeQmRep).some(c => c.svc === 'com.webos.service.irdbmanager' && c.method === '/sendIrCommand' && c.p.keyCode === 'IR_KEY_VOLUP'), 'Hold-to-repeat on Quick Menu Vol+ fires throttled IR_KEY_VOLUP');
assert.equal(uiObj.open, true, 'Quick Menu stays open after IR button press for repeated volume steps');
// v7.4.1: Native z-order keeps LG volume OSD (30) & system overlays strictly above QuickMenuUI (20) & HomeScreenUI (10)
assert.equal(homeObj.z, 10, 'HomeScreenUI must sit at z=10');
assert.equal(uiObj.z, 20, 'QuickMenuUI must sit at z=20 above HomeScreenUI');
assert.equal(kfBox.views.starfishVolume.z, 30, 'starfishVolume must sit at z=30 above both overlays');
assert(kfBox.views.starfishScreenSaver.z > kfBox.views.starfishVolume.z, 'ScreenSaver sits above Volume');
assert(kfBox.views.starfishScreenCover.z > kfBox.views.starfishScreenSaver.z, 'ScreenCover sits above ScreenSaver');
vm.runInContext('qmClose()', kfBox);

// v8.0.0: Visual Wallpaper Picker modal, Live BT sub, Live Clock tick, and ROSHANA branding
assert(kfBox.lunaCall.subs.has('com.webos.service.btaudiosrc/getPairedDevices'), 'init() must subscribe to live btaudiosrc paired devices');
assert(kfBox.lunaCall.subs.has('com.webos.settingsservice/getSystemSettings'), 'init() must subscribe to live soundOutput changes');
kfBox.lunaCall.emit('com.webos.service.btaudiosrc', '/getPairedDevices', {
  devices: [
    { name: 'LG MINI(AC:DF)', address: '08:ef:3b:13:ac:df', state: 'connected' },
    { name: 'Haylou GT7 Neo', address: '00:00:00:00:16:36', state: 'disconnected' }
  ]
});
assert.equal(homeObj.lgSoundOn, true, 'Live BT sub updates lgSoundOn in real time');
assert.equal(homeObj.haylouOn, false, 'Live BT sub updates haylouOn in real time');
vm.runInContext('qmHomeOpen(false)', kfBox);
homeObj.clockText = 'OLD';
homeObj.callbacks.onClockTick();
assert.notEqual(homeObj.clockText, 'OLD', 'onClockTick refreshes live clock while Home is open');
// Open Wallpaper Picker from All Apps drawer header slot 1
homeObj.focusZone = 2;
homeObj.drawerHeaderFocus = 1;
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.wpPickerOpen, true, 'OK on All Apps header slot 1 opens Wallpaper Picker');
assert(homeObj.wallpaperList.length >= 5, 'Wallpaper Picker populated with available themes');
homeObj.wpFocusIdx = 2; // alpine
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Return, true, false)', kfBox), 1);
assert.equal(homeObj.wallpaperId, 'alpine', 'Selecting wallpaper updates wallpaperId live');
assert.equal(vm.runInContext('handleQuickMenuSettingsKey(Qt.Key_Escape, true, false)', kfBox), 1);
assert.equal(homeObj.wpPickerOpen, false, 'Back closes Wallpaper Picker');
assert.equal(vm.runInContext('qmPrettyRunningTitle("com.roshana.webos")', kfBox), 'ROSHANA', 'ROSHANA title registered');
assert.equal(vm.runInContext('qmBuildDockItemForId("com.roshana.webos").tint', kfBox), '#F5B841', 'ROSHANA branded dock tint');
vm.runInContext('qmHomeClose()', kfBox);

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

// 6. Verify English-only + no custom font bloat + lazy modal contents
const homeQmlV8 = fs.readFileSync(path.join(ROOT, 'tweaks/HomeScreenUI.qml'), 'utf8');
const runQmlV8 = fs.readFileSync(path.join(ROOT, 'tweaks/RunningPanelModal.qml'), 'utf8');
const dockQmlV8 = fs.readFileSync(path.join(ROOT, 'tweaks/DockEditorModal.qml'), 'utf8');
const irQmlV8 = fs.readFileSync(path.join(ROOT, 'tweaks/IrRemoteModal.qml'), 'utf8');
const wpQmlV8 = fs.readFileSync(path.join(ROOT, 'tweaks/WallpaperPickerModal.qml'), 'utf8');
assert(runQmlV8.includes('runningPanelOverlay'), 'RunningPanelModal.qml must include runningPanelOverlay');
assert(dockQmlV8.includes('dockEditorOverlay'), 'DockEditorModal.qml must include dockEditorOverlay');
assert(irQmlV8.includes('irRemoteOverlay'), 'IrRemoteModal.qml must include irRemoteOverlay');
assert(wpQmlV8.includes('wpPickerOverlay'), 'WallpaperPickerModal.qml must include wpPickerOverlay');
assert(homeQmlV8.includes('Edit Home'), 'HomeScreenUI.qml must include Edit Home button');
assert(homeQmlV8.includes('Wallpapers'), 'HomeScreenUI.qml must include Wallpapers button');
assert(runQmlV8.includes('Confirm Reboot?'), 'RunningPanelModal.qml must use 2-tap Reboot TV confirmation');
assert(runQmlV8.includes('Close All Apps'), 'RunningPanelModal.qml must include Close All Apps button');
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
