/* Native compositor QtQuick Quick Menu controller for LG 75NANO913PA (webOS 6.5.3).
   Runs directly inside surface-manager — 1-frame open/close, 0 ms D-pad latency, <1 MB RAM,
   zero Wayland focus stealing from YouTube/Home.
   Short-press Settings -> toggle Quick Menu.
   Long-press Settings (>= 600ms or Qt.Key_Option) -> stock LG Settings (com.palm.app.settings).
   Strict ES5 for Qt5 QML key filter engine; LF line endings. */

var QM_LG_SETTINGS_ID = "com.palm.app.settings";
var QM_LG_HOME_ID = "com.webos.app.home";
var QM_CFG_HOME_ONLY = "quickmenu.homeOnly";
var QM_CFG_DOCK_ITEMS = "quickmenu.dockItems";
var QM_CFG_WALLPAPER = "quickmenu.wallpaper";
var QM_CFG_WALLPAPER_DIM = "quickmenu.wallpaperDim";
var QM_CFG_CUSTOM_WALLPAPERS = "quickmenu.customWallpapers";
var QM_CFG_VPN_CMD = "quickmenu.vpnCmd";
var QM_CFG_VPN_STATUS = "quickmenu.vpnStatus";
var QM_CFG_TIME_CMD = "quickmenu.timeCmd";
var QM_CFG_TIME_STATUS = "quickmenu.timeStatus";
var QM_CFG_DAEMON_CMD = "quickmenu.daemonCmd";
var QM_CFG_DAEMON_STATUS = "quickmenu.daemonStatus";
var QM_CFG_IR_AUTO_WAKE = "quickmenu.irAutoWake";
var QM_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/QuickMenuUI.qml?v=8.0.0";
var QM_HOME_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/HomeScreenUI.qml?v=8.0.0";
var QM_GAME_OPT_ID = "com.webos.app.gameoptimizer";
var QM_GAME_GENRES = ["Standard", "FPS", "RPG", "RTS"];
var QM_LONG_PRESS_MS = 600;
var QM_HOME_COLS = 5;
var QM_HOME_VISIBLE_ROWS = 3;
var QM_LAUNCH_TIMEOUT_MS = 1200;
var QM_DOCK_MAX = 7;
var QM_DEFAULT_DOCK_IDS = ["com.esfand.webos", "com.tube2027.webos", "com.atube.webos", "HDMI_3", "com.wolfwire.webos"];
var QM_WP_COLS = 4;
var QM_IR_REPEAT_MS = 220;
var QM_BUILTIN_WALLPAPERS = [
    { id: "aurora", label: "Aurora", url: "file:///var/lib/webos-quick-menu/tweaks/wallpapers/aurora.jpg" },
    { id: "horizon", label: "Horizon", url: "file:///var/lib/webos-quick-menu/tweaks/wallpapers/horizon.jpg" },
    { id: "alpine", label: "Alpine", url: "file:///var/lib/webos-quick-menu/tweaks/wallpapers/alpine.jpg" },
    { id: "glass", label: "Liquid Glass", url: "file:///var/lib/webos-quick-menu/tweaks/wallpapers/glass.jpg" },
    { id: "obsidian", label: "Obsidian", url: "" }
];
var QM_CUSTOM_SLOT = { id: "custom", label: "Custom", url: "file:///var/lib/webos-quick-menu/wallpapers/custom.jpg" };
var qmCustomWallpapers = [];
var qmWallpaperList = QM_BUILTIN_WALLPAPERS.concat([QM_CUSTOM_SLOT]);
var QM_LG_ADDR = "08:ef:3b:13:ac:df";
var QM_HAYLOU_ADDR = "00:00:00:00:16:36";
var QM_IR_PROFILES = [
    { codeset: "R2284", model: "LG Audio", deviceType: "audio", label: "R2284 · LG MINI" },
    { codeset: "R4202", model: "CM4550", deviceType: "hts", label: "R4202 · CM4550" },
    { codeset: "R3829", model: "CM4360", deviceType: "hts", label: "R3829 · CM4360" },
    { codeset: "R2751", model: "CM1530", deviceType: "hts", label: "R2751 · CM1530" }
];
var QM_IR_GRID = [
    [
        { key: "IR_KEY_POWER", label: "Power", glyph: "power", tone: "danger" },
        { key: "IR_KEY_MUTE", label: "Mute", glyph: "mute", tone: "neutral" },
        { key: "IR_KEY_INPUT", label: "Function", glyph: "hdmi", tone: "neutral" }
    ],
    [
        { key: "IR_KEY_VOLDOWN", label: "Vol -", glyph: "minus", tone: "accent" },
        { key: "IR_KEY_VOLUP", label: "Vol +", glyph: "plus", tone: "accent" },
        { key: "IR_KEY_STOP", label: "Stop", glyph: "stop", tone: "neutral" }
    ],
    [
        { key: "IR_KEY_PRECHAPTER", label: "Prev", glyph: "back", tone: "neutral" },
        { key: "IR_KEY_PLAY", label: "Play / Pause", glyph: "play", tone: "neutral" },
        { key: "IR_KEY_NEXTCHAPTER", label: "Next", glyph: "next", tone: "neutral" }
    ]
];
var QM_IR_QUICK_BAR = [
    { key: "IR_KEY_POWER", label: "Power" },
    { key: "IR_KEY_VOLDOWN", label: "Vol -" },
    { key: "IR_KEY_VOLUP", label: "Vol +" },
    { key: "IR_KEY_MUTE", label: "Mute" },
    { key: "IR_KEY_INPUT", label: "Function" }
];
var qmIrProfileIdx = 0;
var qmIrDeviceType = "audio";
var qmIrCodeset = "R2284";
var qmIrProfileLabel = "R2284 · LG MINI";
var qmIrMrcuReady = false;
var qmIrBusy = false;
var qmIrLastSent = "";
var qmIrAutoWake = true;
var qmIrWakeTimerId = 0;
var qmIrLastRepeatTs = 0;
var qmWpSig = "";

var qmUI = null;
var qmHomeUI = null;
var qmLongTimerId = 0;
var qmLongFired = false;
var qmHomeLongTimerId = 0;
var qmHomeLongFired = false;
var qmLaunchTimerId = 0;
var qmLaunching = false;
var qmLaunchingAppId = "";
var qmSwallowKey = 0;
var qmFgApp = "";
var qmApps = [];
var qmRunningApps = [];
var qmRunningCount = 0;
var qmRunningTab = 0; // 0: Apps, 1: Daemons
var qmDaemons = [];
var qmDaemonRunningCount = 0;
var qmDaemonBusyId = "";
var qmDockIds = QM_DEFAULT_DOCK_IDS.slice();
var qmDockItems = [];
var qmDockPinnedItems = [];
var qmDockAvailableItems = [];
var qmAppsSig = "";
var qmDockSig = "";
var qmDockEditorSig = "";
var qmInputsSig = "";
var qmUiInputsSig = "";
var qmDescLoaded = false;
var qmPicDescKey = "";
var qmDynRange = "";
var qmLastAppsFetch = 0;
var qmNetType = "";
var qmResumeAppId = "";
var qmResumeTitle = "";
var qmHomeOnly = false;
var qmWallpaper = "aurora";
var qmWallpaperDim = false;
var qmVpnState = "disconnected";
var qmVpnCountry = "";
var qmVpnCountryCode = "";
var qmVpnIp = "";
var qmVpnQuota = "";
var qmVpnLocation = "";
var qmVpnBusy = false;
var qmTimeSyncing = false;
var qmTimeTimerId = 0;
var qmQuickStartOn = true;
var qmGameOptAvail = false;
var qmGameGenre = "Standard";
var qmGameGenres = QM_GAME_GENRES.slice();
var qmGameFreesync = "off";
var qmGameModeMap = {};
var qmGameOptOn = false;
var qmAllowLgHomeOnce = false;
var qmBootRetry = 0;
var qmPowerState = "Active";

var qmInputs = [
    { id: "HDMI_1", appId: "com.webos.app.hdmi1", label: "HDMI 1", signal: false, current: false },
    { id: "HDMI_2", appId: "com.webos.app.hdmi2", label: "HDMI 2", signal: false, current: false },
    { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "XBOX", signal: false, current: false },
    { id: "HDMI_4", appId: "com.webos.app.hdmi4", label: "HDMI 4", signal: false, current: false }
];

var qmBacklight = 70;
var qmBlBusy = false;
var qmBlWant = null;

var qmPicModes = ["vivid", "normal", "eco", "cinema", "sports", "game", "filmMaker", "expert1", "expert2"];
var qmPicMode = "normal";
var qmDimModes = ["off", "low", "medium", "high"];
var qmDimMode = "medium";
var qmSoundModes = ["aiSoundPlus", "aiSound", "standard", "movie", "news", "sports", "music", "game"];
var qmSoundMode = "standard";
var qmSleepModes = ["off", "10", "20", "30", "60", "90", "120", "180", "240"];
var qmSleepMode = "off";

var qmBtPaired = [];
var qmLgAddr = QM_LG_ADDR;
var qmHaylouAddr = QM_HAYLOU_ADDR;
var qmLgOn = false;
var qmHaylouOn = false;

var QM_PIC_LABELS = {
    personalized: "Personalized", vivid: "Vivid", standard: "Standard", normal: "Standard",
    eco: "Eco", cinema: "Cinema", cinemaBright: "Cinema Home", cinemaHome: "Cinema Home",
    sports: "Sports", game: "Game Opt.", photo: "Photo", filmMaker: "Filmmaker",
    creator: "Creator", expert1: "ISF Bright", expert2: "ISF Dark"
};
var QM_SOUND_LABELS = {
    personalized: "Personalized", aiSoundPlus: "AI Sound Pro+", aiSound: "AI Sound",
    aiSound_soundbar: "AI Sound", standard: "Standard", movie: "Cinema",
    news: "Clear Voice+", newsHigh: "Clear Voice+", sports: "Sports",
    music: "Music", game: "Game Opt.", dtsVirtualX: "DTS Virtual:X",
    custom: "Custom", customEq: "Custom EQ"
};
var QM_SIMPLE_LABELS = {
    off: "Off", on: "On", auto: "Auto", low: "Low", medium: "Medium", high: "High"
};

function qmParse(raw) {
    if (!raw) return null;
    if (typeof raw === "object") return raw;
    try { return JSON.parse(raw); } catch (e) { return null; }
}

function qmLuna(svc, method, obj, cb) {
    try {
        lunaCall.send(svc, method, JSON.stringify(obj || {}), cb ? function (raw) {
            cb(qmParse(raw));
        } : undefined);
    } catch (e) {
        console.warn("quick-menu luna " + svc + method + ": " + e);
    }
}

function qmLunaSub(svc, method, obj, cb) {
    try {
        if (typeof lunaCall === "undefined" || !lunaCall || typeof lunaCall.subscribe !== "function") return;
        lunaCall.subscribe(svc, method, JSON.stringify(obj || {}), function (raw) {
            if (cb) cb(qmParse(raw));
        }, true);
    } catch (e) {
        console.warn("quick-menu lunaSub " + svc + method + ": " + e);
    }
}

function qmIsLgSettingsVisible() {
    try {
        return typeof overlayView !== "undefined" && !!overlayView && !!overlayView.visible && overlayView.appId === QM_LG_SETTINGS_ID;
    } catch (e) {
        return false;
    }
}

function qmRebuildWallpapers() {
    var out = [];
    var seen = {};
    for (var i = 0; i < QM_BUILTIN_WALLPAPERS.length; i++) {
        out.push(QM_BUILTIN_WALLPAPERS[i]);
        seen[QM_BUILTIN_WALLPAPERS[i].id] = true;
    }
    for (var j = 0; j < qmCustomWallpapers.length; j++) {
        var c = qmCustomWallpapers[j];
        if (!c || !c.id || !c.url || seen[c.id]) continue;
        out.push({ id: String(c.id), label: String(c.label || c.id), url: String(c.url) });
        seen[c.id] = true;
    }
    if (!seen.custom) out.push(QM_CUSTOM_SLOT);
    qmWallpaperList = out;
}

function qmFindWallpaper(id) {
    for (var i = 0; i < qmWallpaperList.length; i++) {
        if (qmWallpaperList[i].id === id) return qmWallpaperList[i];
    }
    return null;
}

function qmFindWallpaperIndex(id) {
    for (var i = 0; i < qmWallpaperList.length; i++) {
        if (qmWallpaperList[i].id === id) return i;
    }
    return 0;
}

function qmWallpaperUrlFor(id) {
    var w = qmFindWallpaper(id);
    return w ? w.url : QM_BUILTIN_WALLPAPERS[0].url;
}

function qmWallpaperLabelFor(id) {
    var w = qmFindWallpaper(id);
    return w ? w.label : QM_BUILTIN_WALLPAPERS[0].label;
}

function qmOnConfigChanged(r) {
    try {
        var cfg = r && r.configs ? r.configs : null;
        if (!cfg) return;
        var wpDirty = false;
        if (Object.prototype.toString.call(cfg[QM_CFG_CUSTOM_WALLPAPERS]) === "[object Array]") {
            qmCustomWallpapers = cfg[QM_CFG_CUSTOM_WALLPAPERS];
            qmRebuildWallpapers();
            wpDirty = true;
        }
        if (typeof cfg[QM_CFG_WALLPAPER] === "string" && qmFindWallpaper(cfg[QM_CFG_WALLPAPER])) {
            qmWallpaper = cfg[QM_CFG_WALLPAPER];
            wpDirty = true;
        }
        if (typeof cfg[QM_CFG_WALLPAPER_DIM] === "boolean") {
            qmWallpaperDim = !!cfg[QM_CFG_WALLPAPER_DIM];
            wpDirty = true;
        }
        if (wpDirty) {
            qmWpSig = "";
            if (qmHomeUI) {
                try {
                    qmHomeUI.wallpaperId = qmWallpaper;
                    qmHomeUI.wallpaperLabel = qmWallpaperLabelFor(qmWallpaper);
                    qmHomeUI.wallpaperUrl = qmWallpaperUrlFor(qmWallpaper);
                    qmHomeUI.wallpaperDimOn = qmWallpaperDim;
                    qmHomeUI.wallpaperList = qmWallpaperList.slice();
                } catch (e) {}
            }
            if (qmUI) { try { qmSyncUI(); } catch (e) {} }
        }
        if (Object.prototype.toString.call(cfg[QM_CFG_DOCK_ITEMS]) === "[object Array]") {
            qmDockIds = qmSanitizeDockIds(cfg[QM_CFG_DOCK_ITEMS]);
            qmDockSig = "";
            qmDockEditorSig = "";
            if (qmHomeIsOpen()) {
                qmSyncHomeUI();
                if (qmHomeUI && qmHomeUI.dockEditorOpen) qmSyncDockEditorUI();
            }
        }
        if (typeof cfg[QM_CFG_VPN_STATUS] === "object" && cfg[QM_CFG_VPN_STATUS]) {
            qmApplyVpnObj(cfg[QM_CFG_VPN_STATUS]);
        }
        if (typeof cfg[QM_CFG_TIME_STATUS] === "object" && cfg[QM_CFG_TIME_STATUS]) {
            qmApplyTimeStatus(cfg[QM_CFG_TIME_STATUS]);
        }
        if (typeof cfg[QM_CFG_DAEMON_STATUS] === "object" && cfg[QM_CFG_DAEMON_STATUS]) {
            qmApplyDaemonStatus(cfg[QM_CFG_DAEMON_STATUS]);
        }
        if (typeof cfg[QM_CFG_IR_AUTO_WAKE] === "boolean") {
            qmIrAutoWake = !!cfg[QM_CFG_IR_AUTO_WAKE];
            qmIrSyncUi();
        }
        if (typeof cfg[QM_CFG_HOME_ONLY] !== "boolean") return;
        qmHomeOnly = !!cfg[QM_CFG_HOME_ONLY];
        if (qmUI) { try { qmUI.defaultHomeOn = qmHomeOnly; } catch (e) {} }
        if (qmHomeOnly && qmFgApp === QM_LG_HOME_ID && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible()) {
            qmHomeOpen(true);
        } else if (!qmHomeOnly && qmHomeIsOpen() && qmFgApp === QM_LG_HOME_ID) {
            qmHomeClose();
        }
    } catch (e) {
        console.warn("quick-menu cfg: " + e);
    }
}

function qmOnForegroundChanged(r) {
    try {
        if (!r || !r.appId) return;
        var next = String(r.appId);
        qmFgApp = next;
        for (var i = 0; i < qmInputs.length; i++) {
            qmInputs[i].current = qmInputs[i].appId === qmFgApp;
        }
        if (next === QM_LG_HOME_ID) {
            if (!qmLaunching && qmHomeOnly && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible() && !qmHomeIsOpen()) {
                qmHomeOpen(true);
            }
        } else {
            qmAllowLgHomeOnce = false;
            qmClearLaunchShield();
            if (qmHomeIsOpen()) qmHomeClose();
        }
        if (/^com\.webos\.app\.hdmi[1-4]$/i.test(next)) {
            qmRefreshGameOpt();
        } else if (qmGameOptAvail) {
            qmGameOptAvail = false;
            if (qmUI) {
                try {
                    qmUI.gameOptAvailable = false;
                    if (qmUI.focusRow === 10) {
                        qmUI.focusRow = 1;
                        qmUI.focusCol = 0;
                    }
                } catch (e) {}
            }
        }
        if (qmIsOpen()) qmSyncUI();
        else if (qmHomeIsOpen()) qmSyncHomeUI();
    } catch (e) {
        console.warn("quick-menu fg: " + e);
    }
}

function qmResetKeyState() {
    qmCancelLongTimer();
    qmCancelHomeLongTimer();
    qmLongFired = false;
    qmHomeLongFired = false;
    qmSwallowKey = 0;
}

function qmHideForPowerOff() {
    qmClearLaunchShield();
    qmResetKeyState();
    qmBootRetry = 0;
    if (qmUI) {
        try {
            qmUI.instantOff = true;
            qmUI.open = false;
        } catch (e) {}
    }
    if (qmHomeUI) {
        try {
            qmHomeUI.instantOff = true;
            qmHomeUI.runningPanelOpen = false;
            qmHomeUI.dockEditorOpen = false;
            qmHomeUI.irPanelOpen = false;
            qmHomeUI.wpPickerOpen = false;
            qmHomeUI.drawerHeaderFocus = -1;
            qmHomeUI.open = false;
            qmHomeUI.dimmed = false;
        } catch (e) {}
    }
}

function qmOnPowerChanged(r) {
    try {
        if (!r || (!r.state && !r.processing)) return;
        var prev = qmPowerState;
        if (r.state) qmPowerState = String(r.state);
        var proc = r.processing ? String(r.processing) : "";
        // Hide immediately (0 ms) whenever leaving Active or preparing power-off/suspend/screen-off
        if (qmPowerState !== "Active" || /power\s*off|suspend|standby|screen\s*off/i.test(proc)) {
            qmHideForPowerOff();
            return;
        }
        if (qmPowerState === "Active" && prev !== "Active") {
            qmClearLaunchShield();
            qmResetKeyState();
            if (qmHomeOnly && qmFgApp === QM_LG_HOME_ID && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible()) {
                qmHomeOpen(true);
            }
        }
    } catch (e) {
        console.warn("quick-menu power: " + e);
    }
}

function init() {
    qmLunaSub("com.webos.service.config", "/getConfigs", { configNames: [QM_CFG_HOME_ONLY, QM_CFG_DOCK_ITEMS, QM_CFG_WALLPAPER, QM_CFG_WALLPAPER_DIM, QM_CFG_CUSTOM_WALLPAPERS, QM_CFG_VPN_STATUS, QM_CFG_TIME_STATUS, QM_CFG_DAEMON_STATUS, QM_CFG_IR_AUTO_WAKE], subscribe: true }, qmOnConfigChanged);
    qmLunaSub("com.webos.applicationManager", "/getForegroundAppInfo", { subscribe: true }, qmOnForegroundChanged);
    qmLunaSub("com.webos.service.tvpower", "/power/getPowerState", { subscribe: true }, qmOnPowerChanged);
    qmLunaSub("com.webos.service.btaudiosrc", "/getPairedDevices", { subscribe: true }, qmApplyBtDevices);
    qmLunaSub("com.webos.settingsservice", "/getSystemSettings", { category: "sound", keys: ["soundOutput"], subscribe: true }, function () { qmRefreshBt(); });
}

function qmFormatPic(v) {
    if (!v) return "Standard";
    var m = /^(?:dolbyHdr|hdr)([A-Z].*)$/.exec(String(v));
    var id = m ? m[1].charAt(0).toLowerCase() + m[1].slice(1) : String(v);
    return QM_PIC_LABELS[id] || QM_PIC_LABELS[v] || id;
}

function qmFormatSound(v) {
    if (!v) return "Standard";
    return QM_SOUND_LABELS[v] || String(v);
}

function qmFormatDim(v) {
    if (!v) return "Medium";
    return QM_SIMPLE_LABELS[v] || (String(v).charAt(0).toUpperCase() + String(v).slice(1));
}

function qmFormatSleep(v) {
    var s = String(v || "off");
    if (s === "off") return "Off";
    if (/^\d+$/.test(s)) return s + " min";
    return s;
}

function qmClockNow() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}

function qmDateNow() {
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var d = new Date();
    return days[d.getDay()] + ", " + months[d.getMonth()] + " " + d.getDate();
}

function qmGreetingNow() {
    var h = new Date().getHours();
    if (h >= 5 && h < 12) return "Good morning";
    if (h >= 12 && h < 17) return "Good afternoon";
    if (h >= 17 && h < 22) return "Good evening";
    return "Good night";
}

function qmContextName(appId) {
    if (!appId) return "";
    if (appId === "com.webos.app.home") return "Home";
    if (/youtube|tube2027|atube/i.test(appId)) return "YouTube";
    if (/netflix/i.test(appId)) return "Netflix";
    if (/esfand/i.test(appId)) return "Esfand";
    var mh = /^com\.webos\.app\.hdmi(\d)$/.exec(appId);
    if (mh) {
        var idx = Number(mh[1]) - 1;
        return (qmInputs[idx] && qmInputs[idx].label) || ("HDMI " + mh[1]);
    }
    if (appId === "com.webos.app.livetv") return "Live TV";
    return "";
}

function qmCanLaunch() {
    try {
        if (typeof access !== "undefined" && access && access.keyAction && !access.keyAction.launchApp) return false;
        if (typeof bootManager !== "undefined" && bootManager && bootManager.bootFirstUse) {
            if (typeof systemPropertyService === "undefined" || !systemPropertyService || !systemPropertyService.powerOnlyMode) return false;
        }
    } catch (e) {}
    return true;
}

function qmCancelLongTimer() {
    if (!qmLongTimerId) return;
    try {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.isRunning(qmLongTimerId)) {
            genericTimer.cancel(qmLongTimerId);
        }
    } catch (e) {}
    qmLongTimerId = 0;
}

function qmCancelHomeLongTimer() {
    if (!qmHomeLongTimerId) return;
    try {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.isRunning(qmHomeLongTimerId)) {
            genericTimer.cancel(qmHomeLongTimerId);
        }
    } catch (e) {}
    qmHomeLongTimerId = 0;
}

function qmCancelLaunchTimer() {
    if (!qmLaunchTimerId) return;
    try {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.isRunning(qmLaunchTimerId)) {
            genericTimer.cancel(qmLaunchTimerId);
        }
    } catch (e) {}
    qmLaunchTimerId = 0;
}

function qmClearLaunchShield() {
    qmCancelLaunchTimer();
    qmLaunching = false;
    qmLaunchingAppId = "";
    if (qmHomeUI) {
        try {
            qmHomeUI.launching = false;
            qmHomeUI.launchingAppId = "";
        } catch (e) {}
    }
}

function qmLaunchApp(appId) {
    if (!appId || qmLaunching) return;
    if (appId === qmFgApp) {
        qmHomeClose();
        return;
    }
    qmLaunching = true;
    qmLaunchingAppId = String(appId);
    if (qmHomeUI) {
        try {
            qmHomeUI.launching = true;
            qmHomeUI.launchingAppId = qmLaunchingAppId;
        } catch (e) {}
    }
    qmCancelLaunchTimer();
    if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
        qmLaunchTimerId = genericTimer.set(QM_LAUNCH_TIMEOUT_MS, function () {
            qmLaunchTimerId = 0;
            qmClearLaunchShield();
            qmHomeClose();
        });
    }
    try {
        applicationManager.launch(qmLaunchingAppId);
    } catch (e) {
        console.warn("quick-menu launch failed: " + e);
        qmClearLaunchShield();
        qmHomeClose();
    }
}

function qmFindApp(id) {
    for (var i = 0; i < qmApps.length; i++) {
        if (qmApps[i] && qmApps[i].id === id) return qmApps[i];
    }
    return null;
}

var QM_APP_BG = {
    "com.roshana.webos": "#120E09",
    "com.esfand.webos": "#090B10",
    "com.tube2027.webos": "#0E1014",
    "com.atube.webos": "#0D0D12",
    "com.wolfwire.webos": "#0B0F17",
    "com.obsidian.arcade": "#101626",
    "org.webosbrew.hbchannel": "#2B1424",
    "com.tvweb.dashboard": "#0A0D14",
    "com.webos.app.discovery": "#2E7D4F",
    "com.webos.app.mediadiscovery": "#1A2942",
    "com.webos.app.browser": "#182D4A",
    "com.webos.app.homeconnect": "#1A2B3A",
    "com.webos.app.igallery": "#29223B",
    "com.webos.app.sportsteamsettings": "#2F2226",
    "amazon.alexa.view": "#122C3A"
};

function qmFindInput(id) {
    for (var i = 0; i < qmInputs.length; i++) {
        if (qmInputs[i] && qmInputs[i].id === id) return qmInputs[i];
    }
    return null;
}

function qmDrawerDockIndex() {
    var len = qmDockItems.length || (qmDockIds.length + 1);
    return Math.max(0, len - 1);
}

function qmSanitizeDockIds(arr) {
    var out = [];
    var seen = {};
    if (!arr || typeof arr.length !== "number") return QM_DEFAULT_DOCK_IDS.slice();
    for (var i = 0; i < arr.length; i++) {
        var raw = arr[i];
        if (!raw) continue;
        var id = String(raw);
        if (!id || id === "drawer" || seen[id]) continue;
        seen[id] = true;
        out.push(id);
        if (out.length >= QM_DOCK_MAX) break;
    }
    return out;
}

function qmBuildDockItemForId(id) {
    if (id === "com.roshana.webos") {
        var roshana = qmFindApp(id);
        return {
            id: id, appId: id,
            title: (roshana && roshana.title) || "ROSHANA",
            eyebrow: "CINEMA",
            subtitle: "A World of Stories",
            icon: roshana ? roshana.icon : "",
            glyph: "",
            tileBg: "#120E09",
            glow: "#36F5A623",
            tint: "#F5B841",
            isXbox: false, isDrawer: false, signal: false, running: qmFgApp === id
        };
    }
    if (id === "com.esfand.webos") {
        var esfand = qmFindApp(id);
        return {
            id: id, appId: id,
            title: (esfand && esfand.title) || "Esfand",
            eyebrow: "CINEMA",
            subtitle: "Movies & Series",
            icon: esfand ? esfand.icon : "",
            glyph: "",
            tileBg: "#090B10",
            glow: "#333B82F6",
            tint: "#7CC0FF",
            isXbox: false, isDrawer: false, signal: false, running: qmFgApp === id
        };
    }
    if (id === "com.tube2027.webos") {
        var tube = qmFindApp(id);
        return {
            id: id, appId: id,
            title: (tube && tube.title) || "Tube 2027",
            eyebrow: "VIDEO",
            subtitle: "Ad-Free YouTube",
            icon: tube ? tube.icon : "",
            glyph: "",
            tileBg: "#0E1014",
            glow: "#30EF4444",
            tint: "#FF8A8A",
            isXbox: false, isDrawer: false, signal: false, running: qmFgApp === id
        };
    }
    if (id === "com.atube.webos") {
        var atube = qmFindApp(id);
        return {
            id: id, appId: id,
            title: (atube && atube.title) || "ATube",
            eyebrow: "STREAMING",
            subtitle: "Fast YouTube Client",
            icon: atube ? atube.icon : "",
            glyph: "",
            tileBg: "#0D0D12",
            glow: "#2CE11D48",
            tint: "#FF8BA7",
            isXbox: false, isDrawer: false, signal: false, running: qmFgApp === id
        };
    }
    if (id === "com.obsidian.arcade") {
        var arc = qmFindApp(id);
        return {
            id: id, appId: id,
            title: (arc && arc.title) || "Obsidian Arcade",
            eyebrow: "GAMING",
            subtitle: "Retro Emulator",
            icon: arc ? arc.icon : "",
            glyph: "",
            tileBg: "#0F1424",
            glow: "#348B5CF6",
            tint: "#C4B5FD",
            isXbox: false, isDrawer: false, signal: false, running: qmFgApp === id
        };
    }
    if (id === "com.wolfwire.webos") {
        var vpn = qmFindApp(id);
        var vpnConnected = qmVpnState === "connected";
        var vpnBusy = qmVpnState === "connecting" || qmVpnState === "reconnecting" || qmVpnState === "disconnecting";
        var vpnEyebrow = vpnConnected
            ? ("PROTECTED" + (qmVpnCountryCode ? (" · " + qmVpnCountryCode) : ""))
            : (vpnBusy ? (qmVpnState === "disconnecting" ? "DISCONNECTING" : "CONNECTING") : "PRIVACY");
        var vpnSub = vpnConnected
            ? ((qmVpnCountry || qmVpnCountryCode || qmVpnLocation || "Protected") + (qmVpnIp ? (" · " + qmVpnIp) : "") + (qmVpnQuota ? (" · " + qmVpnQuota) : ""))
            : (vpnBusy ? "Encrypted Tunnel…" : "Encrypted Tunnel · Off");
        return {
            id: id, appId: id,
            title: (vpn && vpn.title) || "WolfWire VPN",
            eyebrow: vpnEyebrow,
            subtitle: vpnSub,
            icon: vpn ? vpn.icon : "",
            glyph: "",
            tileBg: vpnConnected ? "#0B241B" : "#0B0F17",
            glow: vpnConnected ? "#3810B981" : (vpnBusy ? "#34D9A441" : "#306366F1"),
            tint: vpnConnected ? "#5CE6A8" : (vpnBusy ? "#FCD34D" : "#9DB5FF"),
            isXbox: false, isDrawer: false, signal: vpnConnected, running: qmFgApp === id
        };
    }
    if (/^HDMI_?[1-4]$/i.test(id)) {
        var normId = id.replace(/^HDMI(\d)$/i, "HDMI_$1").toUpperCase();
        var inp = qmFindInput(normId) || qmFindInput(id);
        var portMatch = /([1-4])$/.exec(normId);
        var port = portMatch ? portMatch[1] : "1";
        var inpAppId = inp ? inp.appId : ("com.webos.app.hdmi" + port);
        var inpLabel = inp ? inp.label : ("HDMI " + port);
        var isXbox = normId === "HDMI_3" || /xbox/i.test(inpLabel);
        return {
            id: inp ? inp.id : normId,
            appId: inpAppId,
            title: inpLabel,
            eyebrow: isXbox ? ("CONSOLE · HDMI " + port) : ("INPUT · HDMI " + port),
            subtitle: isXbox
                ? ((inp && inp.signal) ? "4K 120Hz · Signal Active" : "4K 120Hz · HDMI 2.1")
                : ((inp && inp.signal) ? "Signal Active" : "HDMI Input"),
            icon: "",
            glyph: isXbox ? "xbox" : "hdmi",
            tileBg: isXbox ? "#09140C" : "#152136",
            glow: isXbox ? "#3816A34A" : "#283B82F6",
            tint: isXbox ? "#6EEB83" : "#9BC8FF",
            isXbox: isXbox, isDrawer: false, signal: !!(inp && inp.signal), running: qmFgApp === inpAppId
        };
    }
    var app = qmFindApp(id);
    var title = (app && app.title) ? app.title : qmPrettyRunningTitle(id);
    var isRunning = qmFgApp === id;
    return {
        id: id,
        appId: id,
        title: title,
        eyebrow: app ? (app.removable ? "APP" : "SYSTEM") : "APP",
        subtitle: isRunning ? "Running now" : (app ? "Installed App" : "Quick Launch"),
        icon: app ? app.icon : "",
        glyph: "",
        tileBg: (app && app.bgColor) ? app.bgColor : (QM_APP_BG[id] || "#161F30"),
        glow: "#283B82F6",
        tint: "#9BC8FF",
        isXbox: false, isDrawer: false, signal: false, running: isRunning
    };
}

function qmBuildDockItems() {
    var out = [];
    for (var i = 0; i < qmDockIds.length; i++) {
        out.push(qmBuildDockItemForId(qmDockIds[i]));
    }
    out.push({
        id: "drawer", appId: "",
        title: "All Apps",
        eyebrow: "LIBRARY",
        subtitle: qmApps.length + (qmApps.length === 1 ? " installed app" : " installed apps"),
        icon: "",
        glyph: "apps",
        tileBg: "#162033",
        glow: "#2660A5FA",
        tint: "#9BC8FF",
        isXbox: false, isDrawer: true, signal: false, running: false
    });
    return out;
}

function qmDockEditorEntry(item, kind) {
    return {
        id: item.id,
        title: item.title,
        icon: item.icon || "",
        glyph: item.glyph || "",
        tileBg: item.tileBg || "#161F30",
        isXbox: !!item.isXbox,
        kind: kind
    };
}

function qmBuildDockEditorLists() {
    var pinned = [];
    var pinnedMap = {};
    for (var i = 0; i < qmDockIds.length; i++) {
        var pid = qmDockIds[i];
        var item = qmBuildDockItemForId(pid);
        var kind = /^HDMI_?[1-4]$/i.test(pid) ? "HDMI" : (item.eyebrow === "SYSTEM" ? "System" : "App");
        pinned.push(qmDockEditorEntry(item, kind));
        pinnedMap[pid] = true;
    }
    var available = [];
    for (var hi = 0; hi < qmInputs.length; hi++) {
        var inp = qmInputs[hi];
        if (!inp || !inp.id || pinnedMap[inp.id]) continue;
        var hItem = qmBuildDockItemForId(inp.id);
        available.push(qmDockEditorEntry(hItem, "HDMI"));
    }
    for (var ai = 0; ai < qmApps.length; ai++) {
        var a = qmApps[ai];
        if (!a || !a.id || pinnedMap[a.id]) continue;
        available.push({
            id: a.id,
            title: a.title || a.id,
            icon: a.icon || "",
            glyph: "",
            tileBg: a.bgColor || QM_APP_BG[a.id] || "#161F30",
            isXbox: false,
            kind: a.removable ? "App" : "System"
        });
    }
    return { pinned: pinned, available: available };
}

function qmDockEditorSignature(pinned, available) {
    var p = [];
    for (var i = 0; i < pinned.length; i++) p.push(pinned[i].id + ":" + pinned[i].title + ":" + pinned[i].icon);
    var a = [];
    for (var j = 0; j < available.length; j++) a.push(available[j].id + ":" + available[j].title + ":" + available[j].icon);
    return p.join("|") + "||" + a.join("|");
}

function qmSyncDockEditorUI() {
    if (!qmHomeUI) return;
    try {
        var lists = qmBuildDockEditorLists();
        qmDockPinnedItems = lists.pinned;
        qmDockAvailableItems = lists.available;
        qmHomeUI.dockMaxCount = QM_DOCK_MAX;
        var sig = qmDockEditorSignature(lists.pinned, lists.available);
        if (sig !== qmDockEditorSig) {
            qmDockEditorSig = sig;
            qmHomeUI.dockPinned = lists.pinned.slice();
            qmHomeUI.dockAvailable = lists.available.slice();
        }
        // Clamp focus safely
        if (qmHomeUI.dockEditPane === 0) {
            if (lists.pinned.length === 0) {
                qmHomeUI.dockEditPane = lists.available.length > 0 ? 1 : 2;
                qmHomeUI.dockEditRow = 0;
                qmHomeUI.dockEditCol = 0;
            } else if (qmHomeUI.dockEditRow >= lists.pinned.length) {
                qmHomeUI.dockEditRow = lists.pinned.length - 1;
            }
        } else if (qmHomeUI.dockEditPane === 1) {
            if (lists.available.length === 0) {
                qmHomeUI.dockEditPane = lists.pinned.length > 0 ? 0 : 2;
                qmHomeUI.dockEditRow = 0;
                qmHomeUI.dockEditCol = 0;
            } else if (qmHomeUI.dockEditRow >= lists.available.length) {
                qmHomeUI.dockEditRow = lists.available.length - 1;
            }
        }
    } catch (e) {
        console.warn("quick-menu dock editor sync: " + e);
    }
}

function qmSaveDockIds(nextIds, note) {
    qmDockIds = qmSanitizeDockIds(nextIds);
    var configs = {};
    configs[QM_CFG_DOCK_ITEMS] = qmDockIds.slice();
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
    qmDockSig = "";
    qmDockEditorSig = "";
    if (qmHomeUI && qmHomeUI.open && note) qmHomeUI.statusNote = note;
    qmSyncHomeUI();
    if (qmHomeUI && qmHomeUI.dockEditorOpen) qmSyncDockEditorUI();
}

function qmDockAdd(id) {
    if (!id || id === "drawer") return;
    if (qmDockIds.indexOf(id) >= 0) return;
    if (qmDockIds.length >= QM_DOCK_MAX) {
        if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = "Max " + QM_DOCK_MAX + " icons on Main Home";
        return;
    }
    var item = qmBuildDockItemForId(id);
    var next = qmDockIds.slice();
    next.push(id);
    qmSaveDockIds(next, "Added " + item.title + " to Home");
}

function qmDockRemove(idx) {
    if (idx < 0 || idx >= qmDockIds.length) return;
    var item = qmBuildDockItemForId(qmDockIds[idx]);
    var next = qmDockIds.slice();
    next.splice(idx, 1);
    qmSaveDockIds(next, "Removed " + item.title + " from Home");
}

function qmDockMove(idx, delta) {
    var target = idx + delta;
    if (idx < 0 || idx >= qmDockIds.length || target < 0 || target >= qmDockIds.length) return;
    var next = qmDockIds.slice();
    var tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    qmSaveDockIds(next, "");
    if (qmHomeUI && qmHomeUI.dockEditorOpen) {
        qmHomeUI.dockEditPane = 0;
        qmHomeUI.dockEditRow = target;
    }
}

function qmDockReset() {
    qmSaveDockIds(QM_DEFAULT_DOCK_IDS.slice(), "Main Home reset to default");
    if (qmHomeUI && qmHomeUI.dockEditorOpen) {
        qmHomeUI.dockEditPane = 0;
        qmHomeUI.dockEditRow = 0;
        qmHomeUI.dockEditCol = 0;
    }
}

function qmOpenDockEditor() {
    if (!qmHomeUI || qmLaunching) return;
    qmHomeUI.wpPickerOpen = false;
    qmHomeUI.irPanelOpen = false;
    qmHomeUI.runningPanelOpen = false;
    qmDockEditorSig = "";
    qmHomeUI.dockEditPane = qmDockIds.length > 0 ? 0 : 1;
    qmHomeUI.dockEditRow = 0;
    qmHomeUI.dockEditCol = 0;
    qmSyncDockEditorUI();
    qmHomeUI.dockEditorOpen = true;
    qmRefreshApps(false);
}

function qmCloseDockEditor() {
    if (!qmHomeUI) return;
    qmHomeUI.dockEditorOpen = false;
}

function qmWpListSignature(list) {
    var parts = [];
    for (var i = 0; i < list.length; i++) {
        var w = list[i];
        parts.push((w.id || "") + ":" + (w.label || "") + ":" + (w.url || ""));
    }
    return parts.join("|");
}

function qmOpenWpPicker() {
    if (!qmHomeUI || qmLaunching) return;
    qmHomeUI.runningPanelOpen = false;
    qmHomeUI.dockEditorOpen = false;
    qmHomeUI.irPanelOpen = false;
    qmHomeUI.wallpaperId = qmWallpaper;
    qmHomeUI.wallpaperLabel = qmWallpaperLabelFor(qmWallpaper);
    qmHomeUI.wallpaperDimOn = qmWallpaperDim;
    qmHomeUI.wallpaperList = qmWallpaperList.slice();
    qmWpSig = qmWpListSignature(qmWallpaperList);
    qmHomeUI.wpFocusIdx = qmFindWallpaperIndex(qmWallpaper);
    qmHomeUI.wpPickerOpen = true;
}

function qmCloseWpPicker() {
    if (!qmHomeUI) return;
    qmHomeUI.wpPickerOpen = false;
}

function qmHomeMoveWpPicker(dx, dy) {
    if (!qmHomeUI || !qmHomeUI.wpPickerOpen) return;
    var n = qmWallpaperList.length;
    var idx = qmHomeUI.wpFocusIdx;
    if (idx < 0) {
        if (dx !== 0) {
            qmHomeUI.wpFocusIdx = (idx === -2) ? -1 : -2;
        } else if (dy > 0 && n > 0) {
            qmHomeUI.wpFocusIdx = Math.min(n - 1, idx === -1 ? Math.min(QM_WP_COLS - 1, n - 1) : 0);
        } else if (dy < 0 && n > 0) {
            qmHomeUI.wpFocusIdx = n - 1;
        }
        return;
    }
    if (n <= 0) { qmHomeUI.wpFocusIdx = -1; return; }
    if (dx !== 0) {
        var nextX = idx + dx;
        if (nextX >= 0 && nextX < n) qmHomeUI.wpFocusIdx = nextX;
    } else if (dy < 0) {
        if (idx < QM_WP_COLS) {
            qmHomeUI.wpFocusIdx = idx >= 2 ? -1 : -2;
        } else {
            qmHomeUI.wpFocusIdx = idx - QM_WP_COLS;
        }
    } else if (dy > 0) {
        var nextY = idx + QM_WP_COLS;
        if (nextY < n) qmHomeUI.wpFocusIdx = nextY;
        else if (Math.floor(idx / QM_WP_COLS) < Math.floor((n - 1) / QM_WP_COLS)) qmHomeUI.wpFocusIdx = n - 1;
        else qmHomeUI.wpFocusIdx = -1;
    }
}

function qmHomeActivateWpPicker() {
    if (!qmHomeUI || !qmHomeUI.wpPickerOpen) return;
    var idx = qmHomeUI.wpFocusIdx;
    if (idx === -2) {
        qmSetWallpaperDim(!qmWallpaperDim);
        return;
    }
    if (idx === -1) {
        qmCloseWpPicker();
        return;
    }
    if (idx >= 0 && idx < qmWallpaperList.length) {
        qmSetWallpaper(qmWallpaperList[idx].id);
    }
}

function qmInputsSignature(list) {
    var parts = [];
    for (var i = 0; i < list.length; i++) {
        var d = list[i];
        parts.push((d.id || "") + ":" + (d.label || "") + ":" + (d.signal ? 1 : 0) + ":" + (d.current ? 1 : 0));
    }
    return parts.join("|");
}

function qmAppsSignature(list) {
    var parts = [];
    for (var i = 0; i < list.length; i++) {
        var a = list[i];
        parts.push((a.id || "") + ":" + (a.title || "") + ":" + (a.icon || "") + ":" + (a.running ? 1 : 0) + ":" + (a.pinned ? 1 : 0));
    }
    return parts.join("|");
}

function qmDockSignature(list) {
    var parts = [];
    for (var i = 0; i < list.length; i++) {
        var d = list[i];
        parts.push((d.id || "") + ":" + (d.title || "") + ":" + (d.icon || "") + ":" + (d.signal ? 1 : 0) + ":" + (d.running ? 1 : 0) + ":" + (d.eyebrow || "") + ":" + (d.subtitle || "") + ":" + (d.tileBg || ""));
    }
    return parts.join("|");
}

function qmUpdateResume() {
    if (!qmFgApp || qmFgApp === QM_LG_HOME_ID || qmFgApp === "com.tvweb.home") {
        qmResumeAppId = "";
        qmResumeTitle = "";
        return;
    }
    qmResumeAppId = qmFgApp;
    var ctx = qmContextName(qmFgApp);
    if (ctx) {
        qmResumeTitle = ctx;
        return;
    }
    var a = qmFindApp(qmFgApp);
    qmResumeTitle = a && a.title ? a.title : "";
}

function qmHomeIsOpen() {
    try {
        return !!(qmHomeUI && qmHomeUI.open);
    } catch (e) {
        qmHomeUI = null;
        return false;
    }
}

function qmSyncHomeUI() {
    if (!qmHomeUI) return;
    try {
        qmUpdateResume();
        qmSet(qmHomeUI, "clockText", qmClockNow());
        qmSet(qmHomeUI, "dateText", qmDateNow());
        qmSet(qmHomeUI, "resumeAppId", qmResumeAppId);
        qmSet(qmHomeUI, "resumeTitle", qmResumeTitle);
        qmSet(qmHomeUI, "networkType", qmNetType);
        qmSet(qmHomeUI, "wallpaperId", qmWallpaper);
        qmSet(qmHomeUI, "wallpaperLabel", qmWallpaperLabelFor(qmWallpaper));
        qmSet(qmHomeUI, "wallpaperUrl", qmWallpaperUrlFor(qmWallpaper));
        qmSet(qmHomeUI, "wallpaperDimOn", qmWallpaperDim);
        var wSig = qmWpListSignature(qmWallpaperList);
        if (wSig !== qmWpSig) {
            qmWpSig = wSig;
            qmHomeUI.wallpaperList = qmWallpaperList.slice();
        }
        qmSet(qmHomeUI, "defaultHomeOn", qmHomeOnly);
        qmSet(qmHomeUI, "vpnState", qmVpnState);
        qmSet(qmHomeUI, "vpnCountry", qmVpnCountry);
        qmSet(qmHomeUI, "vpnCountryCode", qmVpnCountryCode);
        qmSet(qmHomeUI, "vpnIp", qmVpnIp);
        qmSet(qmHomeUI, "vpnQuota", qmVpnQuota);
        qmSet(qmHomeUI, "vpnLocation", qmVpnLocation);
        qmSet(qmHomeUI, "lgSoundOn", qmLgOn);
        qmSet(qmHomeUI, "haylouOn", qmHaylouOn);
        qmSet(qmHomeUI, "timeSyncing", qmTimeSyncing);
        qmSet(qmHomeUI, "quickStartOn", qmQuickStartOn);
        qmSet(qmHomeUI, "runningCount", qmRunningCount);

        var inSig = qmInputsSignature(qmInputs);
        if (inSig !== qmInputsSig) {
            qmInputsSig = inSig;
            qmHomeUI.inputs = qmInputs.slice();
        }

        for (var i = 0; i < qmApps.length; i++) {
            qmApps[i].running = qmApps[i].id === qmFgApp;
            qmApps[i].pinned = qmDockIds.indexOf(qmApps[i].id) >= 0;
        }
        var aSig = qmAppsSignature(qmApps);
        if (aSig !== qmAppsSig) {
            qmAppsSig = aSig;
            qmHomeUI.apps = qmApps.slice();
        }

        var dock = qmBuildDockItems();
        qmDockItems = dock;
        var dSig = qmDockSignature(dock);
        if (dSig !== qmDockSig) {
            qmDockSig = dSig;
            qmHomeUI.dockItems = dock.slice();
            if (qmHomeUI.focusZone === 0 && qmHomeUI.focusIndex >= dock.length) {
                qmHomeUI.focusIndex = Math.max(0, dock.length - 1);
            }
        }
        if (qmHomeUI.dockEditorOpen) qmSyncDockEditorUI();

        qmSet(qmHomeUI, "dimmed", qmIsOpen());
    } catch (e) {
        console.warn("quick-menu home sync: " + e);
        qmHomeUI = null;
    }
}

function qmSet(obj, prop, val) {
    if (obj[prop] !== val) obj[prop] = val;
}

function qmFormatHdrBadge() {
    var dr = String(qmDynRange || "").toLowerCase();
    var pm = String(qmPicMode || "");
    if (dr.indexOf("dolby") >= 0 || /^dolbyHdr/i.test(pm)) return "DV";
    if (dr.indexOf("allm") >= 0 && dr.indexOf("hdr") >= 0) return "HDR · ALLM";
    if (dr.indexOf("hdr") >= 0 || dr.indexOf("hlg") >= 0 || /^hdr/i.test(pm)) return "HDR";
    if (dr.indexOf("allm") >= 0) return "ALLM";
    return "";
}

function qmSyncUI(syncHome) {
    if (!qmUI) return false;
    try {
        qmSet(qmUI, "clockText", qmClockNow());
        qmSet(qmUI, "contextLabel", qmContextName(qmFgApp));
        qmSet(qmUI, "hdrBadge", qmFormatHdrBadge());
        var uiInSig = qmInputsSignature(qmInputs);
        if (uiInSig !== qmUiInputsSig) {
            qmUiInputsSig = uiInSig;
            qmUI.inputs = qmInputs.slice();
        }
        qmSet(qmUI, "backlight", qmBacklight);

        var pi = qmPicModes.indexOf(qmPicMode);
        qmSet(qmUI, "pictureLabel", qmFormatPic(qmPicMode));
        qmSet(qmUI, "picturePrev", pi > 0);
        qmSet(qmUI, "pictureNext", pi >= 0 && pi < qmPicModes.length - 1);

        var di = qmDimModes.indexOf(qmDimMode);
        qmSet(qmUI, "dimmingLabel", qmFormatDim(qmDimMode));
        qmSet(qmUI, "dimmingPrev", di > 0);
        qmSet(qmUI, "dimmingNext", di >= 0 && di < qmDimModes.length - 1);

        var si = qmSoundModes.indexOf(qmSoundMode);
        qmSet(qmUI, "soundLabel", qmFormatSound(qmSoundMode));
        qmSet(qmUI, "soundPrev", si > 0);
        qmSet(qmUI, "soundNext", si >= 0 && si < qmSoundModes.length - 1);

        qmSet(qmUI, "lgSoundOn", qmLgOn);
        qmSet(qmUI, "haylouOn", qmHaylouOn);

        var ti = qmSleepModes.indexOf(qmSleepMode);
        qmSet(qmUI, "sleepLabel", qmFormatSleep(qmSleepMode));
        qmSet(qmUI, "sleepPrev", ti > 0);
        qmSet(qmUI, "sleepNext", ti >= 0 && ti < qmSleepModes.length - 1);
        qmSet(qmUI, "defaultHomeOn", qmHomeOnly);
        qmSet(qmUI, "vpnState", qmVpnState);
        qmSet(qmUI, "vpnCountry", qmVpnCountry);
        qmSet(qmUI, "vpnCountryCode", qmVpnCountryCode);
        qmSet(qmUI, "vpnIp", qmVpnIp);
        qmSet(qmUI, "vpnQuota", qmVpnQuota);
        qmSet(qmUI, "vpnLocation", qmVpnLocation);
        qmSet(qmUI, "wallpaperLabel", qmWallpaperLabelFor(qmWallpaper));
        qmSet(qmUI, "wallpaperPrev", qmWallpaperList.length > 1);
        qmSet(qmUI, "wallpaperNext", qmWallpaperList.length > 1);
        qmSet(qmUI, "wallpaperDimOn", qmWallpaperDim);
        qmSet(qmUI, "gameOptAvailable", qmGameOptAvail);
        qmSet(qmUI, "gameGenreLabel", qmGameGenre);
        var fsLabel = qmGameFreesync === "high" ? "FreeSync High" : (qmGameFreesync === "wide" ? "FreeSync Wide" : "FreeSync Off");
        qmSet(qmUI, "gameOptSubtitle", qmGameGenre + " · " + fsLabel);
        if (syncHome && qmHomeIsOpen()) qmSyncHomeUI();
        return true;
    } catch (e) {
        console.warn("quick-menu sync: " + e);
        qmUI = null;
        return false;
    }
}

function qmFilterChoices(results, key) {
    if (!results) return null;
    for (var i = 0; i < results.length; i++) {
        var r = results[i];
        if (r && r.key === key && r.values) {
            var raw = r.values.arrayExt || r.values.array || [];
            var out = [];
            for (var j = 0; j < raw.length; j++) {
                var x = raw[j];
                if (x !== null && typeof x === "object") {
                    if (x.visible !== false && x.active !== false && x.value !== undefined) out.push(String(x.value));
                } else if (x !== null && x !== undefined) {
                    out.push(String(x));
                }
            }
            return out.length ? out : null;
        }
    }
    return null;
}

function qmUpdateGameOptAvail() {
    var m = /^com\.webos\.app\.hdmi([1-4])$/i.exec(qmFgApp || "");
    if (!m) {
        qmGameOptAvail = false;
        return;
    }
    var portKey = "hdmi" + m[1];
    var gmOn = !!(qmGameModeMap && qmGameModeMap[portKey] === "on");
    var picGame = /game/i.test(qmPicMode || "");
    qmGameOptAvail = gmOn || picGame;
}

function qmRefreshGameOpt() {
    if (!/^com\.webos\.app\.hdmi[1-4]$/i.test(qmFgApp || "")) {
        qmGameOptAvail = false;
        return;
    }
    qmLuna("com.webos.settingsservice", "/getSystemSettings", {
        category: "other",
        keys: ["gameOptimization", "gameGenre", "freesync", "gameMode"]
    }, function (r) {
        if (!r || !r.settings) return;
        if (r.dimension && r.dimension.dynamicRange !== undefined) qmDynRange = String(r.dimension.dynamicRange);
        if (r.settings.gameOptimization !== undefined) qmGameOptOn = String(r.settings.gameOptimization) === "on";
        if (r.settings.gameGenre) qmGameGenre = String(r.settings.gameGenre);
        if (r.settings.freesync !== undefined) qmGameFreesync = String(r.settings.freesync);
        if (r.settings.gameMode && typeof r.settings.gameMode === "object") qmGameModeMap = r.settings.gameMode;
        qmUpdateGameOptAvail();
        qmSyncUI(false);
    });
}

function qmOpenGameOptimizer() {
    qmClose();
    try {
        applicationManager.launch(QM_GAME_OPT_ID);
    } catch (e) {
        console.warn("quick-menu: gameoptimizer launch failed: " + e);
    }
}

function qmRowOrder() {
    return qmGameOptAvail ? [0, 10, 1, 2, 3, 4, 5, 11, 6, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 11, 6, 7, 8, 9];
}

function qmRefreshPicture(forceDesc) {
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "picture", keys: ["backlight", "pictureMode", "localDimming"] }, function (r) {
        if (!r || !r.settings) return;
        if (r.settings.backlight !== undefined) qmBacklight = Math.max(0, Math.min(100, Math.round(Number(r.settings.backlight))));
        if (r.settings.pictureMode) qmPicMode = String(r.settings.pictureMode);
        if (r.settings.localDimming) qmDimMode = String(r.settings.localDimming);
        if (r.dimension && r.dimension.dynamicRange !== undefined) qmDynRange = String(r.dimension.dynamicRange);
        qmUpdateGameOptAvail();
        qmSyncUI(false);

        var descKey = (qmFgApp || "") + "|" + qmDynRange + "|" + qmPicMode;
        if (forceDesc || descKey !== qmPicDescKey) {
            qmPicDescKey = descKey;
            qmLuna("com.webos.settingsservice", "/getSystemSettingDesc", { category: "picture", keys: ["pictureMode", "localDimming"] }, function (dr) {
                if (!dr || !dr.results) return;
                var pm = qmFilterChoices(dr.results, "pictureMode");
                if (pm) qmPicModes = pm;
                var dm = qmFilterChoices(dr.results, "localDimming");
                if (dm) qmDimModes = dm;
                qmSyncUI(false);
            });
        }
    });
}

function qmApplyBtDevices(r) {
    if (!r || !r.devices) return;
    qmBtPaired = r.devices;
    var foundLg = false, foundHaylou = false;
    for (var i = 0; i < r.devices.length; i++) {
        var d = r.devices[i];
        if (!d) continue;
        var addr = String(d.address || "").toLowerCase();
        var name = String(d.name || "");
        if (addr === QM_LG_ADDR || /^LG\b/i.test(name)) {
            qmLgAddr = d.address || QM_LG_ADDR;
            qmLgOn = d.state === "connected";
            foundLg = true;
        } else if (addr === QM_HAYLOU_ADDR || /^Haylou\b/i.test(name)) {
            qmHaylouAddr = d.address || QM_HAYLOU_ADDR;
            qmHaylouOn = d.state === "connected";
            foundHaylou = true;
        }
    }
    if (!foundLg) qmLgOn = false;
    if (!foundHaylou) qmHaylouOn = false;
    qmSyncUI(true);
}

function qmRefreshBt() {
    qmLuna("com.webos.service.btaudiosrc", "/getPairedDevices", {}, qmApplyBtDevices);
}

function qmIsInputAppId(id) {
    return /^com\.webos\.app\.(?:hdmi[1-4]|livetv)$/i.test(String(id || ""));
}

function qmBuildRunningInputItem(id) {
    var m = /^com\.webos\.app\.hdmi([1-4])$/i.exec(String(id || ""));
    if (m) {
        var port = m[1];
        var label = "HDMI " + port;
        for (var i = 0; i < qmInputs.length; i++) {
            if (qmInputs[i] && String(qmInputs[i].appId || "").toLowerCase() === String(id).toLowerCase()) {
                label = qmInputs[i].label || label;
                break;
            }
        }
        var isXbox = port === "3" || /xbox/i.test(label);
        return {
            id: id,
            title: label,
            subtitle: "Active Input · HDMI " + port,
            icon: "",
            glyph: isXbox ? "xbox" : "hdmi",
            isXbox: isXbox,
            isInput: true,
            bgColor: isXbox ? "#09140C" : "#152136",
            appType: "input"
        };
    }
    return {
        id: id,
        title: "Live TV",
        subtitle: "Active Input · TV Tuner",
        icon: "",
        glyph: "hdmi",
        isXbox: false,
        isInput: true,
        bgColor: "#152136",
        appType: "input"
    };
}

function qmReleaseInputApp(id) {
    var inputId = String(id || "");
    qmLuna("com.webos.applicationManager", "/closeByAppId", { id: inputId });
    qmLuna("com.webos.applicationManager", "/launch", { id: QM_LG_HOME_ID });
    qmFgApp = QM_LG_HOME_ID;
    for (var i = 0; i < qmInputs.length; i++) {
        if (qmInputs[i]) qmInputs[i].current = false;
    }
    qmResumeAppId = "";
    qmResumeTitle = "";
    if (qmHomeUI) {
        try {
            qmHomeUI.resumeAppId = "";
            qmHomeUI.resumeTitle = "";
        } catch (e) {}
    }
    qmGameOptAvail = false;
    if (qmUI) {
        try {
            qmUI.gameOptAvailable = false;
            if (qmUI.focusRow === 10) {
                qmUI.focusRow = 1;
                qmUI.focusCol = 0;
            }
        } catch (e) {}
    }
    qmSyncUI(true);
}

function qmPrettyRunningTitle(id) {
    if (id === "airplay") return "AirPlay";
    if (id === "com.roshana.webos") return "ROSHANA";
    if (id === "com.retroarch.webos") return "RetroArch";
    if (id === "com.obsidian.arcade") return "Obsidian Arcade";
    if (id === "com.esfand.webos") return "Esfand";
    if (id === "com.wolfwire.webos") return "WolfWire VPN";
    if (id === "com.tube2027.webos") return "Tube 2027";
    if (id === "com.atube.webos") return "ATube";
    var parts = String(id || "").split(".");
    var last = parts[parts.length - 1] || id;
    return last.charAt(0).toUpperCase() + last.slice(1);
}

function qmRefreshQuickStart() {
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "option", keys: ["quickStartMode"] }, function (r) {
        if (!r || !r.settings || r.settings.quickStartMode === undefined) return;
        qmQuickStartOn = String(r.settings.quickStartMode) === "on";
        if (qmHomeUI) {
            try { qmHomeUI.quickStartOn = qmQuickStartOn; } catch (e) {}
        }
    });
}

function qmToggleQuickStart() {
    qmQuickStartOn = !qmQuickStartOn;
    var val = qmQuickStartOn ? "on" : "off";
    qmSetSetting("option", "quickStartMode", val, false);
    if (qmHomeUI) {
        try {
            qmHomeUI.quickStartOn = qmQuickStartOn;
            if (qmHomeUI.open) qmHomeUI.statusNote = "Quick Start+: " + (qmQuickStartOn ? "On" : "Off");
        } catch (e) {}
    }
}

function qmRefreshRunningApps() {
    qmLuna("com.webos.applicationManager", "/running", {}, function (r) {
        if (!r || !r.running) return;
        var out = [];
        var hasActiveInput = false;
        for (var i = 0; i < r.running.length; i++) {
            var item = r.running[i];
            if (!item || !item.id) continue;
            var id = String(item.id);
            if (item.defaultWindowType && item.defaultWindowType !== "card") continue;
            if (id === QM_LG_HOME_ID || id === "com.tvweb.home" || id === "io.github.johnluck3331.quickmenu") continue;
            if (qmIsInputAppId(id)) {
                if (id === qmFgApp && !hasActiveInput) {
                    hasActiveInput = true;
                    out.unshift(qmBuildRunningInputItem(id));
                }
                continue;
            }
            var meta = qmFindApp(id);
            var appType = String(item.appType || "");
            out.push({
                id: id,
                title: (meta && meta.title) ? meta.title : qmPrettyRunningTitle(id),
                subtitle: (appType === "web" ? "Web App" : "Native App") + " · " + id,
                icon: (meta && meta.icon) ? meta.icon : "",
                glyph: "",
                isXbox: false,
                isInput: false,
                bgColor: (meta && meta.bgColor) ? meta.bgColor : (QM_APP_BG[id] || "#1A2538"),
                appType: appType
            });
        }
        if (qmIsInputAppId(qmFgApp) && !hasActiveInput) {
            out.unshift(qmBuildRunningInputItem(qmFgApp));
        }
        qmRunningApps = out;
        qmRunningCount = out.length;
        if (qmHomeUI) {
            try {
                qmSet(qmHomeUI, "runningCount", qmRunningCount);
                qmHomeUI.runningApps = out.slice();
                if (qmHomeUI.runningFocusRow > out.length) {
                    qmHomeUI.runningFocusRow = out.length;
                    qmHomeUI.runningFocusCol = 0;
                }
            } catch (e) {}
        }
    });
}

function qmCloseRunningApp(appId, title) {
    if (!appId) return;
    var closedId = String(appId);
    if (qmIsInputAppId(closedId)) {
        qmReleaseInputApp(closedId);
    } else {
        qmLuna("com.webos.applicationManager", "/closeByAppId", { id: closedId });
        if (qmResumeAppId === closedId) {
            qmResumeAppId = "";
            qmResumeTitle = "";
            if (qmHomeUI) { try { qmHomeUI.resumeAppId = ""; qmHomeUI.resumeTitle = ""; } catch (e) {} }
        }
    }
    if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = "Closed " + (title || closedId);
    if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
        genericTimer.set(450, qmRefreshRunningApps);
    } else {
        qmRefreshRunningApps();
    }
}

function qmCloseAllRunningApps() {
    var list = qmRunningApps.slice();
    if (!list.length) return;
    for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id) {
            var cid = String(list[i].id);
            if (qmIsInputAppId(cid)) {
                qmReleaseInputApp(cid);
            } else {
                qmLuna("com.webos.applicationManager", "/closeByAppId", { id: cid });
                if (qmResumeAppId === cid) {
                    qmResumeAppId = "";
                    qmResumeTitle = "";
                    if (qmHomeUI) { try { qmHomeUI.resumeAppId = ""; qmHomeUI.resumeTitle = ""; } catch (e) {} }
                }
            }
        }
    }
    if (qmHomeUI && qmHomeUI.open) {
        qmHomeUI.statusNote = "Closing " + list.length + (list.length === 1 ? " item..." : " items...");
    }
    if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
        genericTimer.set(600, qmRefreshRunningApps);
    } else {
        qmRefreshRunningApps();
    }
}

function qmRebootTv() {
    qmHideForPowerOff();
    qmLuna("com.webos.service.tvpower", "/power/reboot", { reason: "remoteKey" });
}

function qmRefreshApps(force) {
    var now = Date.now();
    if (!force && qmApps.length > 0 && (now - qmLastAppsFetch) < 20000) return;
    qmLastAppsFetch = now;
    qmLuna("com.webos.applicationManager", "/listLaunchPoints", {}, function (r) {
        if (!r || !r.launchPoints) return;
        var priority = {
            "com.roshana.webos": 1,
            "com.esfand.webos": 2,
            "com.tube2027.webos": 3,
            "com.atube.webos": 4,
            "com.wolfwire.webos": 5,
            "com.obsidian.arcade": 6,
            "com.webos.app.mediadiscovery": 7,
            "com.webos.app.browser": 8,
            "com.webos.app.discovery": 9,
            "org.webosbrew.hbchannel": 10
        };
        var out = [];
        for (var i = 0; i < r.launchPoints.length; i++) {
            var a = r.launchPoints[i];
            if (!a || !a.id) continue;
            var id = String(a.id);
            if (id === QM_LG_HOME_ID || id === "com.tvweb.home" || id === "io.github.johnluck3331.quickmenu" || /^com\.webos\.app\.hdmi\d$/i.test(id)) continue;
            out.push({
                id: id,
                title: String(a.title || id),
                icon: String(a.largeIcon || a.icon || ""),
                bgColor: QM_APP_BG[id] || String(a.bgColor || "#161F30"),
                removable: !!a.removable,
                running: id === qmFgApp
            });
        }
        out.sort(function (a, b) {
            var pa = priority[a.id] || 99;
            var pb = priority[b.id] || 99;
            if (pa !== pb) return pa - pb;
            if (a.removable !== b.removable) return a.removable ? -1 : 1;
            return a.title.toLowerCase() < b.title.toLowerCase() ? -1 : (a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0);
        });
        qmApps = out;
        if (qmHomeIsOpen()) qmSyncHomeUI();
    });
}

function qmRefreshNetwork() {
    qmLuna("com.webos.service.connectionmanager", "/getstatus", {}, function (r) {
        if (!r) return;
        if (r.wired && r.wired.state === "connected") qmNetType = "LAN";
        else if (r.wifi && r.wifi.state === "connected") qmNetType = "Wi-Fi";
        else qmNetType = "";
        if (qmHomeIsOpen()) qmSyncHomeUI();
    });
}

function qmApplyVpnObj(parsed) {
    if (!parsed) return;
    qmVpnBusy = false;
    qmVpnState = String(parsed.state || "disconnected");
    qmVpnCountry = String(parsed.country || "");
    qmVpnCountryCode = String(parsed.countryCode || "");
    qmVpnIp = String(parsed.exitIp || "");
    qmVpnQuota = String(parsed.quota || "");
    qmVpnLocation = String(parsed.location || "");
    qmSyncUI();
    if (qmHomeIsOpen()) qmSyncHomeUI();
}

function qmSendVpnCmd(action) {
    var configs = {};
    configs[QM_CFG_VPN_CMD] = action + ":" + Date.now();
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
}

function qmRefreshVpn() {
    qmSendVpnCmd("refresh");
}

function qmSetVpn(wantOn) {
    if (qmVpnBusy) return;
    qmVpnBusy = true;
    qmVpnState = wantOn ? "connecting" : "disconnecting";
    var note = wantOn ? "Connecting WolfWire VPN..." : "Disconnecting WolfWire VPN...";
    if (qmUI) qmUI.statusNote = note;
    if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = note;
    qmSyncUI();
    if (qmHomeIsOpen()) qmSyncHomeUI();

    qmSendVpnCmd(wantOn ? "connect" : "disconnect");
    if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
        genericTimer.set(2000, function () { qmVpnBusy = false; qmRefreshVpn(); });
        genericTimer.set(5000, qmRefreshVpn);
    } else {
        qmVpnBusy = false;
    }
}

function qmToggleVpn() {
    var active = qmVpnState === "connected" || qmVpnState === "connecting" || qmVpnState === "reconnecting";
    qmSetVpn(!active);
}

function qmCancelTimeTimer() {
    if (!qmTimeTimerId) return;
    try {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.isRunning(qmTimeTimerId)) {
            genericTimer.cancel(qmTimeTimerId);
        }
    } catch (e) {}
    qmTimeTimerId = 0;
}

function qmApplyTimeStatus(st) {
    if (!st || !st.state) return;
    var s = String(st.state);
    if (s === "syncing") {
        qmTimeSyncing = true;
        if (qmHomeUI) { try { qmHomeUI.timeSyncing = true; } catch (e) {} }
        return;
    }
    qmCancelTimeTimer();
    qmTimeSyncing = false;
    if (qmHomeUI) { try { qmHomeUI.timeSyncing = false; } catch (e) {} }
    if (s === "ok") {
        if (st.tehran) {
            var parts = String(st.tehran).split(" ");
            if (qmHomeUI && parts.length === 2) {
                try { qmHomeUI.clockText = parts[1]; } catch (e) {}
            }
            if (qmUI && parts.length === 2) {
                try { qmUI.clockText = parts[1]; } catch (e) {}
            }
        }
        var okNote = st.tehran ? ("Tehran time synced · " + st.tehran) : "Tehran time synced";
        if (qmHomeUI && qmHomeUI.open) { try { qmHomeUI.statusNote = okNote; } catch (e) {} }
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            genericTimer.set(800, function () { if (qmHomeIsOpen()) qmSyncHomeUI(); });
        }
    } else if (s === "error") {
        var errNote = "Time sync failed · check internet";
        if (qmHomeUI && qmHomeUI.open) { try { qmHomeUI.statusNote = errNote; } catch (e) {} }
    }
}

function qmSyncTehranTime() {
    if (qmTimeSyncing) return;
    qmTimeSyncing = true;
    if (qmHomeUI) {
        try {
            qmHomeUI.timeSyncing = true;
            if (qmHomeUI.open) qmHomeUI.statusNote = "Syncing Tehran time online...";
        } catch (e) {}
    }
    var configs = {};
    configs[QM_CFG_TIME_CMD] = "sync:" + Date.now();
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
    qmCancelTimeTimer();
    if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
        qmTimeTimerId = genericTimer.set(14000, function () {
            qmTimeTimerId = 0;
            if (qmTimeSyncing) {
                qmTimeSyncing = false;
                if (qmHomeUI) {
                    try {
                        qmHomeUI.timeSyncing = false;
                        if (qmHomeUI.open) qmHomeUI.statusNote = "Time sync timed out";
                    } catch (e) {}
                }
            }
        });
    }
}

function qmApplyDaemonStatus(obj) {
    if (!obj || typeof obj !== "object") return;
    if (obj.items && Object.prototype.toString.call(obj.items) === "[object Array]") {
        qmDaemons = obj.items.slice();
        var rCount = 0;
        for (var i = 0; i < qmDaemons.length; i++) {
            if (qmDaemons[i] && qmDaemons[i].running) rCount++;
        }
        qmDaemonRunningCount = rCount;
        qmDaemonBusyId = "";
        if (qmHomeUI) {
            try {
                qmHomeUI.runningDaemons = qmDaemons.slice();
                qmHomeUI.daemonRunningCount = qmDaemonRunningCount;
                qmHomeUI.daemonBusyId = "";
                if (qmRunningTab === 1 && qmHomeUI.runningFocusRow > qmDaemons.length) {
                    qmHomeUI.runningFocusRow = qmDaemons.length;
                    qmHomeUI.runningFocusCol = 0;
                }
            } catch (e) {}
        }
    }
    if (obj.ok === false && obj.error && qmHomeUI && qmHomeUI.open) {
        try { qmHomeUI.statusNote = String(obj.error); } catch (e) {}
    }
}

function qmRefreshDaemons() {
    var configs = {};
    configs[QM_CFG_DAEMON_CMD] = "refresh:" + Date.now();
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
}

function qmToggleDaemon(id) {
    if (!id) return;
    var item = null;
    for (var i = 0; i < qmDaemons.length; i++) {
        if (qmDaemons[i] && qmDaemons[i].id === id) {
            item = qmDaemons[i];
            break;
        }
    }
    if (!item) return;
    if (item.essential) {
        if (qmHomeUI && qmHomeUI.open) {
            try { qmHomeUI.statusNote = "Essential TV service · cannot be disabled"; } catch (e) {}
        }
        return;
    }
    var wantEnable = !(item.enabled || item.running);
    qmDaemonBusyId = id;
    if (qmHomeUI) {
        try {
            qmHomeUI.daemonBusyId = id;
            if (qmHomeUI.open) {
                qmHomeUI.statusNote = (wantEnable ? "Enabling " : "Disabling ") + (item.title || id) + "...";
            }
        } catch (e) {}
    }
    var configs = {};
    configs[QM_CFG_DAEMON_CMD] = (wantEnable ? "enable:" : "disable:") + id + ":" + Date.now();
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
}

function qmSetRunningTab(tab) {
    var nextTab = tab === 1 ? 1 : 0;
    qmRunningTab = nextTab;
    if (qmHomeUI) {
        try {
            qmHomeUI.runningTab = nextTab;
            qmHomeUI.runningFocusRow = 0;
            qmHomeUI.runningFocusCol = 0;
            if (qmHomeUI.rebootArmed) qmHomeUI.rebootArmed = false;
        } catch (e) {}
    }
    if (nextTab === 0) qmRefreshRunningApps();
    else qmRefreshDaemons();
}

function qmRefreshInputsAndFg() {
    qmLuna("com.webos.applicationManager", "/getForegroundAppInfo", {}, function (r) {
        if (!r || !r.appId) return;
        qmFgApp = String(r.appId);
        for (var i = 0; i < qmInputs.length; i++) {
            qmInputs[i].current = qmInputs[i].appId === qmFgApp;
        }
        qmSyncUI();
        if (qmHomeIsOpen()) qmSyncHomeUI();
    });
    qmLuna("com.webos.service.eim", "/getAllInputStatus", {}, function (r) {
        if (!r || !r.devices) return;
        var next = [];
        for (var i = 0; i < r.devices.length; i++) {
            var d = r.devices[i];
            if (!d || !/^HDMI_?[1-4]$/i.test(d.id || "")) continue;
            var rawLabel = String(d.label || d.id.replace("_", " "));
            var label = /\bxbox\b/i.test(rawLabel) ? "XBOX" : (/^HDMI[ _-]?(\d)$/i.test(rawLabel) ? "HDMI " + RegExp.$1 : rawLabel);
            var sig = d.hdmiSignalExist !== undefined ? !!d.hdmiSignalExist : !!d.hdmiPlugIn;
            next.push({
                id: d.id,
                appId: d.appId || ("com.webos.app.hdmi" + d.port),
                label: label,
                signal: sig,
                current: (d.appId || "") === qmFgApp
            });
        }
        if (next.length) {
            qmInputs = next.slice(0, 4);
            qmSyncUI(true);
        }
    });
}

function qmOpenRunningPanel() {
    if (!qmHomeUI || qmLaunching) return;
    qmHomeUI.irPanelOpen = false;
    qmHomeUI.wpPickerOpen = false;
    qmHomeUI.dockEditorOpen = false;
    qmRunningTab = 0;
    qmHomeUI.runningTab = 0;
    qmHomeUI.runningFocusRow = 0;
    qmHomeUI.runningFocusCol = 0;
    qmHomeUI.runningDaemons = qmDaemons.slice();
    qmHomeUI.daemonRunningCount = qmDaemonRunningCount;
    qmHomeUI.daemonBusyId = qmDaemonBusyId;
    qmHomeUI.runningPanelOpen = true;
    qmRefreshRunningApps();
    qmRefreshDaemons();
    qmRefreshQuickStart();
}

function qmIrSyncUi() {
    if (!qmHomeUI) return;
    try {
        qmHomeUI.irCodeset = qmIrCodeset;
        qmHomeUI.irProfileLabel = qmIrProfileLabel;
        qmHomeUI.irMrcuReady = qmIrMrcuReady;
        qmHomeUI.irBusy = qmIrBusy;
        qmHomeUI.irLastSent = qmIrLastSent;
        qmHomeUI.irAutoWake = qmIrAutoWake;
    } catch (e) {}
}

function qmIrRefreshState() {
    qmLuna("com.webos.service.mrcu", "/getConnectionStatus", {}, function (r) {
        if (!r) return;
        qmIrMrcuReady = !!r.connected;
        qmIrSyncUi();
    });
    qmLuna("com.webos.service.irdbmanager", "/getDevices", {}, function (r) {
        if (!r || !r.deviceList) return;
        for (var i = 0; i < r.deviceList.length; i++) {
            var d = r.deviceList[i];
            if (!d || d.connectedInput !== "EXT") continue;
            if (d.codeset) qmIrCodeset = String(d.codeset);
            if (d.deviceType) qmIrDeviceType = String(d.deviceType);
            var matched = false;
            for (var j = 0; j < QM_IR_PROFILES.length; j++) {
                if (QM_IR_PROFILES[j].codeset === qmIrCodeset) {
                    qmIrProfileIdx = j;
                    qmIrProfileLabel = QM_IR_PROFILES[j].label;
                    matched = true;
                    break;
                }
            }
            if (!matched) qmIrProfileLabel = qmIrCodeset + " · " + (d.brandName || "LG");
            qmIrSyncUi();
            break;
        }
    });
}

function qmOpenIrPanel() {
    if (!qmHomeUI || qmLaunching) return;
    qmHomeUI.runningPanelOpen = false;
    qmHomeUI.dockEditorOpen = false;
    qmHomeUI.wpPickerOpen = false;
    qmHomeUI.irFocusRow = 0;
    qmHomeUI.irFocusCol = 0;
    qmIrSyncUi();
    qmHomeUI.irPanelOpen = true;
    qmIrRefreshState();
}

function qmCloseIrPanel() {
    if (!qmHomeUI) return;
    qmHomeUI.irPanelOpen = false;
}

function qmIrSendKey(keyCode, label, fromQuickMenu) {
    if (!keyCode) return;
    var disp = label || keyCode;
    qmIrLastSent = "Sending " + disp + "...";
    qmIrSyncUi();
    qmLuna("com.webos.service.mrcu", "/getConnectionStatus", {}, function (mr) {
        if (mr) {
            qmIrMrcuReady = !!mr.connected;
            qmIrSyncUi();
        }
    });
    qmLuna("com.webos.service.irdbmanager", "/sendIrCommand", {
        deviceType: qmIrDeviceType || "audio",
        keyCode: keyCode,
        buttonState: "single",
        connectedInput: "EXT"
    }, function (r) {
        if (r && r.returnValue) {
            qmIrLastSent = "Sent: " + disp + " (" + qmIrCodeset + ")";
            if (qmHomeUI && qmHomeUI.open) {
                try { qmHomeUI.statusNote = "LG MINI IR · " + disp; } catch (e) {}
            }
            if (fromQuickMenu && qmUI && qmUI.open) {
                try { qmUI.statusNote = "LG MINI · " + disp; } catch (e) {}
            }
        } else {
            qmIrLastSent = "Failed: " + disp + (r && r.errorText ? (" · " + r.errorText) : "");
            if (fromQuickMenu && qmUI && qmUI.open) {
                try { qmUI.statusNote = "IR failed · aim Magic Remote"; } catch (e) {}
            }
        }
        qmIrSyncUi();
    });
}

function qmToggleIrAutoWake() {
    qmIrAutoWake = !qmIrAutoWake;
    var configs = {};
    configs[QM_CFG_IR_AUTO_WAKE] = qmIrAutoWake;
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
    qmIrLastSent = qmIrAutoWake
        ? "Auto Wake On · Connecting LG MINI blasts IR Power"
        : "Auto Wake Off · Bluetooth connect only";
    qmIrSyncUi();
    if (qmHomeUI && qmHomeUI.open) {
        try { qmHomeUI.statusNote = "LG MINI Auto Wake: " + (qmIrAutoWake ? "On" : "Off"); } catch (e) {}
    }
}

function qmIrCycleProfile() {
    if (qmIrBusy) return;
    qmIrProfileIdx = (qmIrProfileIdx + 1) % QM_IR_PROFILES.length;
    var prof = QM_IR_PROFILES[qmIrProfileIdx];
    qmIrBusy = true;
    qmIrCodeset = prof.codeset;
    qmIrDeviceType = prof.deviceType;
    qmIrProfileLabel = prof.label;
    qmIrLastSent = "Switching to " + prof.label + "...";
    qmIrSyncUi();

    var finishAdd = function () {
        qmLuna("com.webos.service.irdbmanager", "/addDevice", {
            connectedInput: "EXT",
            deviceType: prof.deviceType,
            deviceBrand: "LG",
            codeset: prof.codeset,
            labelName: "LG CM4540"
        }, function (ar) {
            qmIrBusy = false;
            qmIrLastSent = (ar && ar.returnValue)
                ? ("Profile active: " + prof.label)
                : ("Profile switch error: " + (ar && ar.errorText ? ar.errorText : "failed"));
            qmIrSyncUi();
        });
    };

    var setupBrand = function () {
        qmLuna("com.webos.service.irdbmanager", "/setDeviceType", { deviceType: prof.deviceType, connectedInput: "EXT" }, function () {
            qmLuna("com.webos.service.irdbmanager", "/setDeviceBrand", { connectedInput: "EXT", deviceBrand: "LG" }, function () {
                if (prof.deviceType === "hts" && prof.model) {
                    qmLuna("com.webos.service.irdbmanager", "/setModelName", {
                        connectedInput: "EXT",
                        deviceType: "hts",
                        deviceBrand: "LG",
                        modelName: prof.model
                    }, finishAdd);
                } else {
                    finishAdd();
                }
            });
        });
    };

    qmLuna("com.webos.service.irdbmanager", "/delDevice", { connectedInput: "EXT", deviceType: "hts" }, function () {
        qmLuna("com.webos.service.irdbmanager", "/delDevice", { connectedInput: "EXT", deviceType: "audio" }, setupBrand);
    });
}

function qmHomeMoveIrPanel(dx, dy) {
    if (!qmHomeUI || !qmHomeUI.irPanelOpen) return;
    var row = qmHomeUI.irFocusRow;
    var col = qmHomeUI.irFocusCol;
    if (dy !== 0) {
        qmHomeUI.irFocusRow = (row + dy + 4) % 4;
    } else if (dx !== 0) {
        qmHomeUI.irFocusCol = (col + dx + 3) % 3;
    }
}

function qmHomeActivateIrPanel(rowArg, colArg) {
    if (!qmHomeUI || !qmHomeUI.irPanelOpen) return;
    var row = (rowArg !== undefined) ? rowArg : qmHomeUI.irFocusRow;
    var col = (colArg !== undefined) ? colArg : qmHomeUI.irFocusCol;
    if (row >= 0 && row < QM_IR_GRID.length) {
        var btn = QM_IR_GRID[row][col];
        if (btn) qmIrSendKey(btn.key, btn.label, false);
        return;
    }
    if (col === 0) qmIrCycleProfile();
    else if (col === 1) qmToggleIrAutoWake();
    else qmCloseIrPanel();
}

function qmTopBarSlots() {
    return qmResumeTitle ? [0, 1, 2, 3, 4] : [1, 2, 3, 4];
}

function qmRefreshHome(forceApps) {
    qmRefreshInputsAndFg();
    qmRefreshBt();
    qmRefreshVpn();
    qmRefreshApps(forceApps);
    qmRefreshNetwork();
    qmRefreshRunningApps();
}

function qmRefreshAll() {
    qmRefreshInputsAndFg();
    qmRefreshPicture();
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "sound", keys: ["soundMode"] }, function (r) {
        if (r && r.settings && r.settings.soundMode) {
            qmSoundMode = String(r.settings.soundMode);
            qmSyncUI(false);
        }
    });
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "time", keys: ["sleepTimer"] }, function (r) {
        if (r && r.settings && r.settings.sleepTimer !== undefined) {
            qmSleepMode = String(r.settings.sleepTimer);
            qmSyncUI(false);
        }
    });
    if (!qmDescLoaded) {
        qmDescLoaded = true;
        qmLuna("com.webos.settingsservice", "/getSystemSettingDesc", { category: "sound", keys: ["soundMode"] }, function (r) {
            var sm = qmFilterChoices(r && r.results, "soundMode");
            if (sm) { qmSoundModes = sm; qmSyncUI(false); }
        });
        qmLuna("com.webos.settingsservice", "/getSystemSettingDesc", { category: "time", keys: ["sleepTimer"] }, function (r) {
            var tm = qmFilterChoices(r && r.results, "sleepTimer");
            if (tm) { qmSleepModes = tm; qmSyncUI(false); }
        });
    }
    qmRefreshBt();
    qmRefreshVpn();
    qmRefreshGameOpt();
}

function qmFlushBacklight() {
    if (qmBlWant === null) { qmBlBusy = false; return; }
    qmBlBusy = true;
    var val = qmBlWant;
    qmBlWant = null;
    qmLuna("com.webos.settingsservice", "/setSystemSettings", { category: "picture", settings: { backlight: val } }, function () {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            genericTimer.set(40, qmFlushBacklight);
        } else {
            qmBlBusy = false;
        }
    });
}

function qmSetBacklight(val) {
    var clamped = Math.max(0, Math.min(100, Math.round(val)));
    if (clamped === qmBacklight) return;
    qmBacklight = clamped;
    if (qmUI) {
        try { qmSet(qmUI, "backlight", qmBacklight); } catch (e) {}
    }
    qmBlWant = clamped;
    if (!qmBlBusy) qmFlushBacklight();
}

function qmSetSetting(category, key, val, refreshPicAfter) {
    qmLuna("com.webos.settingsservice", "/setSystemSettings", { category: category, settings: (function () { var o = {}; o[key] = val; return o; })() }, function () {
        if (refreshPicAfter && typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            genericTimer.set(250, qmRefreshPicture);
        }
    });
}

function qmCancelIrWakeTimer() {
    if (!qmIrWakeTimerId) return;
    try {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.isRunning(qmIrWakeTimerId)) {
            genericTimer.cancel(qmIrWakeTimerId);
        }
    } catch (e) {}
    qmIrWakeTimerId = 0;
}

function qmSetBt(which, wantOn) {
    var isLg = which === "lg";
    var addr = isLg ? qmLgAddr : qmHaylouAddr;
    var name = isLg ? "LG MINI" : "Haylou";

    qmCancelIrWakeTimer();
    if (isLg) {
        qmLgOn = wantOn;
        if (wantOn) qmHaylouOn = false;
    } else {
        qmHaylouOn = wantOn;
        if (wantOn) qmLgOn = false;
    }
    var autoWakeLg = isLg && wantOn && qmIrAutoWake;
    var note = (wantOn ? "Connecting " : "Disconnecting ") + name + "...";
    if (qmUI) qmUI.statusNote = note;
    if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = note;
    qmSyncUI(true);

    if (!wantOn) {
        qmLuna("com.webos.service.btaudiosrc", "/disconnect", { address: addr }, function () {
            qmLuna("com.webos.settingsservice", "/setSystemSettings", { category: "sound", settings: { soundOutput: "tv_speaker" } }, function () {});
        });
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            genericTimer.set(1500, qmRefreshBt);
            genericTimer.set(3500, qmRefreshBt);
        }
        return;
    }

    var otherActive = "";
    for (var i = 0; i < qmBtPaired.length; i++) {
        var d = qmBtPaired[i];
        if (d && d.state === "connected" && String(d.address || "").toLowerCase() !== String(addr).toLowerCase()) {
            otherActive = d.address;
            break;
        }
    }
    var triggerSmartWake = function () {
        qmIrWakeTimerId = 0;
        if (!qmLgOn) return;
        qmLuna("com.webos.service.btaudiosrc", "/getPairedDevices", {}, function (pr) {
            var alreadyConnected = false;
            if (pr && pr.devices) {
                for (var k = 0; k < pr.devices.length; k++) {
                    var dev = pr.devices[k];
                    if (!dev) continue;
                    var a = String(dev.address || "").toLowerCase();
                    if ((a === String(addr).toLowerCase() || /^LG\b/i.test(String(dev.name || ""))) && dev.state === "connected") {
                        alreadyConnected = true;
                        break;
                    }
                }
            }
            if (alreadyConnected) {
                qmApplyBtDevices(pr);
                return;
            }
            // CM4540 did not connect within 1.5s -> it's asleep; blast IR Power and retry BT after boot
            var wakeNote = "Waking LG MINI (IR) & connecting...";
            if (qmUI) qmUI.statusNote = wakeNote;
            if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = wakeNote;
            qmLuna("com.webos.service.irdbmanager", "/sendIrCommand", {
                deviceType: qmIrDeviceType || "audio",
                keyCode: "IR_KEY_POWER",
                buttonState: "single",
                connectedInput: "EXT"
            });
            if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
                genericTimer.set(4200, function () {
                    if (qmLgOn) qmLuna("com.webos.service.btaudiosrc", "/connect", { address: addr }, function () {});
                });
                genericTimer.set(6500, qmRefreshBt);
            }
        });
    };
    var doConnect = function () {
        qmLuna("com.webos.service.btaudiosrc", "/connect", { address: addr }, function () {});
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            if (autoWakeLg) {
                qmIrWakeTimerId = genericTimer.set(1500, triggerSmartWake);
            } else {
                genericTimer.set(1500, qmRefreshBt);
                genericTimer.set(3500, qmRefreshBt);
                genericTimer.set(6000, qmRefreshBt);
            }
        } else if (autoWakeLg) {
            triggerSmartWake();
        }
    };
    if (otherActive) {
        qmLuna("com.webos.service.btaudiosrc", "/disconnect", { address: otherActive }, doConnect);
    } else {
        doConnect();
    }
}

function qmCycle(list, cur, delta) {
    if (!list || !list.length) return cur;
    var i = list.indexOf(cur);
    if (i < 0) return list[0];
    var next = i + delta;
    if (next < 0) next = 0;
    if (next >= list.length) next = list.length - 1;
    return list[next];
}

function qmCycleWrap(list, cur) {
    if (!list || !list.length) return cur;
    var i = list.indexOf(cur);
    return list[(i + 1) % list.length];
}

function qmRowCols(row) {
    if (row === 0) return qmInputs.length;
    if (row === 11) return QM_IR_QUICK_BAR.length;
    if (row === 5 || row === 8 || row === 9 || row === 10) return 2;
    return 1;
}

function qmSetWallpaperDim(wantOn) {
    qmWallpaperDim = !!wantOn;
    var configs = {};
    configs[QM_CFG_WALLPAPER_DIM] = qmWallpaperDim;
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
    var note = qmWallpaperDim ? "Wallpaper dim: On" : "Wallpaper dim: Off";
    if (qmUI) qmUI.statusNote = note;
    if (qmHomeUI) {
        try {
            qmHomeUI.wallpaperDimOn = qmWallpaperDim;
            if (qmHomeUI.open) qmHomeUI.statusNote = note;
        } catch (e) {}
    }
    qmSyncUI();
}

function qmSetWallpaper(nextId) {
    var w = qmFindWallpaper(nextId);
    if (!w) return;
    qmWallpaper = w.id;
    var configs = {};
    configs[QM_CFG_WALLPAPER] = qmWallpaper;
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
    var idx = qmFindWallpaperIndex(qmWallpaper) + 1;
    var note = qmWallpaper === "custom"
        ? "Custom: drop /var/lib/webos-quick-menu/wallpapers/custom.jpg"
        : ("Wallpaper: " + w.label + " (" + idx + "/" + qmWallpaperList.length + ")");
    if (qmUI) qmUI.statusNote = note;
    if (qmHomeUI) {
        try {
            qmHomeUI.wallpaperId = w.id;
            qmHomeUI.wallpaperLabel = w.label;
            qmHomeUI.wallpaperUrl = w.url;
            if (qmHomeUI.open) qmHomeUI.statusNote = note;
        } catch (e) {}
    }
    qmSyncUI();
}

function qmStepWallpaper(delta) {
    if (!qmWallpaperList.length) return;
    var i = qmFindWallpaperIndex(qmWallpaper);
    var next = (i + delta + qmWallpaperList.length) % qmWallpaperList.length;
    qmSetWallpaper(qmWallpaperList[next].id);
}

function qmSetHomeOnly(wantOn) {
    qmHomeOnly = !!wantOn;
    qmAllowLgHomeOnce = false;
    var configs = {};
    configs[QM_CFG_HOME_ONLY] = qmHomeOnly;
    qmLuna("com.webos.service.config", "/setConfigs", { configs: configs });
    var note = qmHomeOnly ? "Obsidian Home set as default" : "Stock LG Home restored";
    if (qmUI) qmUI.statusNote = note;
    if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = note;
    qmSyncUI(true);
    if (qmHomeOnly && qmFgApp === QM_LG_HOME_ID) {
        qmHomeOpen(true);
        if (qmHomeUI) { try { qmHomeUI.dimmed = qmIsOpen(); } catch (e) {} }
    } else if (!qmHomeOnly && qmHomeIsOpen() && qmFgApp === QM_LG_HOME_ID) {
        qmHomeClose();
    }
}

function qmStepRow(row, delta) {
    if (row === 0) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + qmInputs.length) % qmInputs.length;
    } else if (row === 1) {
        qmSetBacklight(qmBacklight + delta * 5);
    } else if (row === 2) {
        var np = qmCycle(qmPicModes, qmPicMode, delta);
        if (np !== qmPicMode) { qmPicMode = np; qmSyncUI(false); qmSetSetting("picture", "pictureMode", np, true); }
    } else if (row === 3) {
        var nd = qmCycle(qmDimModes, qmDimMode, delta);
        if (nd !== qmDimMode) { qmDimMode = nd; qmSyncUI(false); qmSetSetting("picture", "localDimming", nd, false); }
    } else if (row === 4) {
        var ns = qmCycle(qmSoundModes, qmSoundMode, delta);
        if (ns !== qmSoundMode) { qmSoundMode = ns; qmSyncUI(false); qmSetSetting("sound", "soundMode", ns, false); }
    } else if (row === 5) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
    } else if (row === 6) {
        var nt = qmCycle(qmSleepModes, qmSleepMode, delta);
        if (nt !== qmSleepMode) { qmSleepMode = nt; qmSyncUI(false); qmSetSetting("time", "sleepTimer", nt, false); }
    } else if (row === 7) {
        qmSetVpn(delta > 0);
    } else if (row === 8) {
        if (qmUI && qmUI.focusCol === 1) qmSetWallpaperDim(delta > 0);
        else qmStepWallpaper(delta);
    } else if (row === 9) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
    } else if (row === 10) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
    } else if (row === 11) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + QM_IR_QUICK_BAR.length) % QM_IR_QUICK_BAR.length;
    }
}

function qmSelectInput(idx) {
    var inp = qmInputs[idx];
    qmClose();
    if (inp && inp.appId) {
        qmLaunchApp(inp.appId);
    } else {
        qmHomeClose();
    }
}

function qmOpenLgSettings() {
    qmClose();
    qmHomeClose();
    try {
        if (typeof overlayView !== "undefined" && overlayView && overlayView.appId === QM_LG_SETTINGS_ID && overlayView.visible) {
            applicationManager.close(QM_LG_SETTINGS_ID);
        } else {
            applicationManager.launch(QM_LG_SETTINGS_ID);
            if (typeof homeView !== "undefined" && homeView && homeView.close) homeView.close();
        }
    } catch (e) {
        console.warn("quick-menu: lg settings launch failed: " + e);
    }
}

function qmOpenLgHome() {
    qmAllowLgHomeOnce = true;
    qmClearLaunchShield();
    qmClose();
    qmHomeClose();
    try {
        applicationManager.launch(QM_LG_HOME_ID, JSON.stringify({ activateType: "home", launchType: "homeKey" }));
    } catch (e) {
        console.warn("quick-menu: lg home launch failed: " + e);
    }
}

function qmActivateRow(row, col) {
    var c = (col !== undefined) ? col : (qmUI ? qmUI.focusCol : 0);
    if (row === 0) {
        qmSelectInput(c);
    } else if (row === 2) {
        var np = qmCycleWrap(qmPicModes, qmPicMode);
        if (np !== qmPicMode) { qmPicMode = np; qmSyncUI(false); qmSetSetting("picture", "pictureMode", np, true); }
    } else if (row === 3) {
        var nd = qmCycleWrap(qmDimModes, qmDimMode);
        if (nd !== qmDimMode) { qmDimMode = nd; qmSyncUI(false); qmSetSetting("picture", "localDimming", nd, false); }
    } else if (row === 4) {
        var ns = qmCycleWrap(qmSoundModes, qmSoundMode);
        if (ns !== qmSoundMode) { qmSoundMode = ns; qmSyncUI(false); qmSetSetting("sound", "soundMode", ns, false); }
    } else if (row === 5) {
        if (c === 0) qmSetBt("lg", !qmLgOn);
        else qmSetBt("haylou", !qmHaylouOn);
    } else if (row === 6) {
        var nt = qmCycleWrap(qmSleepModes, qmSleepMode);
        if (nt !== qmSleepMode) { qmSleepMode = nt; qmSyncUI(false); qmSetSetting("time", "sleepTimer", nt, false); }
    } else if (row === 7) {
        qmToggleVpn();
    } else if (row === 8) {
        if (c === 1) qmSetWallpaperDim(!qmWallpaperDim);
        else qmStepWallpaper(1);
    } else if (row === 9) {
        if (c === 0) {
            qmClose();
            qmHomeClose();
            if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
                genericTimer.set(350, function () {
                    qmLuna("com.webos.service.tvpower", "/power/turnOffScreen", { standbyMode: "active" });
                });
            } else {
                qmLuna("com.webos.service.tvpower", "/power/turnOffScreen", { standbyMode: "active" });
            }
        } else {
            qmOpenLgSettings();
        }
    } else if (row === 10) {
        if (c === 1) {
            var ngw = qmCycleWrap(qmGameGenres, qmGameGenre);
            if (ngw !== qmGameGenre) {
                qmGameGenre = ngw;
                if (qmUI) qmUI.statusNote = "Game Genre: " + ngw;
                qmSyncUI(false);
                qmSetSetting("other", "gameGenre", ngw, false);
            }
        } else {
            qmOpenGameOptimizer();
        }
    } else if (row === 11) {
        var qBtn = QM_IR_QUICK_BAR[c];
        if (qBtn) qmIrSendKey(qBtn.key, qBtn.label, true);
    }
}

function qmApplyNativeStack() {
    try {
        // Explicit z-order is mandatory in QtQuick 2.4 because QQuickItem::stackBefore/stackAfter
        // are C++-only (not Q_INVOKABLE from QML JS on webOS 6.5).
        // Keep exact native relative order above our overlays:
        //   apps/home/notifications (0) < HomeScreenUI (10) < QuickMenuUI (20)
        //   < Volume (30) < Indicator (31) < ScreenSaver (32) < ScreenCover (33) < RemoteUserList (34) < FpsCount (10000)
        if (qmHomeUI) qmHomeUI.z = 10;
        if (qmUI) qmUI.z = 20;
        if (typeof views !== "undefined" && views) {
            if (views.starfishVolume && (views.starfishVolume.z || 0) < 30) views.starfishVolume.z = 30;
            if (views.starfishIndicator && (views.starfishIndicator.z || 0) < 31) views.starfishIndicator.z = 31;
            if (views.starfishScreenSaver && (views.starfishScreenSaver.z || 0) < 32) views.starfishScreenSaver.z = 32;
            if (views.starfishScreenCover && (views.starfishScreenCover.z || 0) < 33) views.starfishScreenCover.z = 33;
            if (views.starfishRemoteUserList && (views.starfishRemoteUserList.z || 0) < 34) views.starfishRemoteUserList.z = 34;
        }
        var vol = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume : null;
        if (vol) {
            if (qmHomeUI && typeof qmHomeUI.stackBefore === "function") qmHomeUI.stackBefore(vol);
            if (qmUI && typeof qmUI.stackBefore === "function") qmUI.stackBefore(vol);
        }
        if (qmHomeUI && qmUI && (!qmHomeUI.parent || qmUI.parent === qmHomeUI.parent) && typeof qmUI.stackAfter === "function") {
            qmUI.stackAfter(qmHomeUI);
        }
    } catch (e) {
        console.warn("quick-menu stack: " + e);
    }
}

function qmEnsureUI() {
    var host = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume.parent : null;
    if (!host) {
        qmUI = null;
        return null;
    }
    if (qmUI) {
        try {
            if (qmUI.parent === host && qmUI.objectName === "quickMenuOverlay" && typeof qmUI.open === "boolean") {
                return qmUI;
            }
            qmUI.destroy();
        } catch (e) {}
        qmUI = null;
    }
    try {
        if (!host || typeof Qt === "undefined" || typeof Qt.createComponent !== "function") return null;
        var kids = host.children || [];
        for (var i = kids.length - 1; i >= 0; i--) {
            if (kids[i] && kids[i].objectName === "quickMenuOverlay") kids[i].destroy();
        }
        var comp = Qt.createComponent(QM_QML_URL);
        if (!comp || comp.status !== 1) {
            console.warn("quick-menu QML load error: " + (comp && comp.errorString ? comp.errorString() : "unknown"));
            return null;
        }
        qmUI = comp.createObject(host);
        if (!qmUI) {
            console.warn("quick-menu QML createObject returned null");
            return null;
        }
        qmApplyNativeStack();
        qmUI.callbacks = {
            onStep: qmStepRow,
            onActivate: qmActivateRow,
            onSelectInput: qmSelectInput,
            onClose: qmClose,
            onBacklightDrag: qmSetBacklight,
            onSelectRow: function (r, c) {
                if (!qmUI) return;
                qmUI.focusRow = r;
                if (c !== undefined) {
                    qmUI.focusCol = Math.max(0, Math.min(qmRowCols(r) - 1, c));
                } else {
                    qmUI.focusCol = Math.min(qmUI.focusCol, Math.max(0, qmRowCols(r) - 1));
                }
            }
        };
        qmSyncUI();
        return qmUI;
    } catch (e) {
        console.warn("quick-menu ensureUI error: " + e);
        qmUI = null;
        return null;
    }
}

function qmIsOpen() {
    try {
        var host = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume.parent : null;
        return !!(qmUI && qmUI.open && (!host || qmUI.parent === host));
    } catch (e) {
        qmUI = null;
        return false;
    }
}

function qmEnsureHomeUI() {
    var host = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume.parent : null;
    if (!host) {
        qmHomeUI = null;
        return null;
    }
    if (qmHomeUI) {
        try {
            if (qmHomeUI.parent === host && qmHomeUI.objectName === "quickMenuHomeOverlay" && typeof qmHomeUI.open === "boolean") {
                return qmHomeUI;
            }
            qmHomeUI.destroy();
        } catch (e) {}
        qmHomeUI = null;
    }
    try {
        if (!host || typeof Qt === "undefined" || typeof Qt.createComponent !== "function") return null;
        var kids = host.children || [];
        for (var i = kids.length - 1; i >= 0; i--) {
            if (kids[i] && kids[i].objectName === "quickMenuHomeOverlay") kids[i].destroy();
        }
        var comp = Qt.createComponent(QM_HOME_QML_URL);
        if (!comp || comp.status !== 1) {
            console.warn("quick-menu Home QML load error: " + (comp && comp.errorString ? comp.errorString() : "unknown"));
            return null;
        }
        qmHomeUI = comp.createObject(host);
        if (!qmHomeUI) {
            console.warn("quick-menu Home QML createObject returned null");
            return null;
        }
        qmApplyNativeStack();
        qmHomeUI.callbacks = {
            onFocus: function (zone, idx) {
                if (!qmHomeUI || qmLaunching) return;
                qmHomeUI.focusZone = zone;
                qmHomeUI.focusIndex = idx;
                if (zone === 2) {
                    var row = Math.floor(idx / QM_HOME_COLS);
                    if (row < qmHomeUI.gridRowOffset) qmHomeUI.gridRowOffset = row;
                    else if (row > qmHomeUI.gridRowOffset + (QM_HOME_VISIBLE_ROWS - 1)) qmHomeUI.gridRowOffset = row - (QM_HOME_VISIBLE_ROWS - 1);
                }
            },
            onActivate: qmHomeActivate,
            onActivateItem: function (zone, idx, itemId) {
                if (qmLaunching) return;
                if (itemId === "drawer") {
                    if (qmHomeUI) {
                        qmHomeUI.focusZone = 2;
                        qmHomeUI.focusIndex = 0;
                        qmHomeUI.gridRowOffset = 0;
                        qmHomeUI.drawerHeaderFocus = -1;
                    }
                    return;
                }
                if (itemId === "bt:lg") { qmSetBt("lg", !qmLgOn); return; }
                if (itemId === "ir:mini") { qmOpenIrPanel(); return; }
                if (itemId === "bt:haylou") { qmSetBt("haylou", !qmHaylouOn); return; }
                if (itemId === "vpn:toggle") { qmToggleVpn(); return; }
                if (itemId) {
                    qmLaunchApp(itemId);
                    return;
                }
                qmHomeActivate(zone, idx);
            },
            onToggleVpn: qmToggleVpn,
            onToggleDefaultHome: function () {
                if (qmLaunching) return;
                qmSetHomeOnly(!qmHomeOnly);
            },
            onCloseDrawer: function () {
                if (!qmHomeUI || qmLaunching) return;
                qmHomeUI.drawerHeaderFocus = -1;
                qmHomeUI.focusZone = 0;
                qmHomeUI.focusIndex = qmDrawerDockIndex();
                qmHomeUI.gridRowOffset = 0;
            },
            onOpenDockEditor: qmOpenDockEditor,
            onCloseDockEditor: qmCloseDockEditor,
            onOpenWpPicker: qmOpenWpPicker,
            onCloseWpPicker: qmCloseWpPicker,
            onWpFocus: function (idx) {
                if (!qmHomeUI || !qmHomeUI.wpPickerOpen) return;
                qmHomeUI.wpFocusIdx = idx;
            },
            onSelectWallpaper: function (id) {
                qmSetWallpaper(id);
            },
            onToggleWpDim: function () {
                qmSetWallpaperDim(!qmWallpaperDim);
            },
            onClockTick: function () {
                if (!qmHomeUI || !qmHomeUI.open) return;
                try {
                    qmSet(qmHomeUI, "clockText", qmClockNow());
                    qmSet(qmHomeUI, "dateText", qmDateNow());
                } catch (e) {}
            },
            onDockEditorFocus: function (pane, row, col) {
                if (!qmHomeUI || !qmHomeUI.dockEditorOpen) return;
                qmHomeUI.dockEditPane = pane;
                qmHomeUI.dockEditRow = row;
                qmHomeUI.dockEditCol = col;
            },
            onDockAdd: qmDockAdd,
            onDockRemove: qmDockRemove,
            onDockMove: qmDockMove,
            onDockReset: qmDockReset,
            onResume: function () {
                if (qmLaunching) return;
                qmHomeClose();
            },
            onOpenRunningPanel: qmOpenRunningPanel,
            onCloseRunningPanel: function () {
                if (!qmHomeUI) return;
                qmHomeUI.runningPanelOpen = false;
            },
            onOpenIrPanel: qmOpenIrPanel,
            onCloseIrPanel: qmCloseIrPanel,
            onIrFocus: function (row, col) {
                if (!qmHomeUI || !qmHomeUI.irPanelOpen) return;
                qmHomeUI.irFocusRow = row;
                qmHomeUI.irFocusCol = col;
            },
            onIrActivate: qmHomeActivateIrPanel,
            onRunningFocus: function (row, col) {
                if (!qmHomeUI || !qmHomeUI.runningPanelOpen) return;
                qmHomeUI.runningFocusRow = row;
                qmHomeUI.runningFocusCol = col;
            },
            onRefreshRunningApps: function () {
                qmRefreshRunningApps();
                qmRefreshDaemons();
            },
            onRefreshDaemons: qmRefreshDaemons,
            onSetRunningTab: qmSetRunningTab,
            onToggleDaemon: qmToggleDaemon,
            onCloseRunningApp: qmCloseRunningApp,
            onCloseAllRunningApps: qmCloseAllRunningApps,
            onToggleQuickStart: qmToggleQuickStart,
            onSyncTehranTime: qmSyncTehranTime,
            onLaunchRunningApp: function (appId) {
                if (!qmHomeUI || qmLaunching) return;
                qmHomeUI.runningPanelOpen = false;
                qmLaunchApp(appId);
            },
            onRebootTv: qmRebootTv,
            onOpenQuickMenu: function () {
                if (qmLaunching) return;
                qmOpen();
            },
            onClose: function () {
                if (qmLaunching) return;
                qmHomeClose();
            }
        };
        qmSyncHomeUI();
        return qmHomeUI;
    } catch (e) {
        console.warn("quick-menu ensureHomeUI error: " + e);
        qmHomeUI = null;
        return null;
    }
}

function qmHomeOpen(isAuto) {
    var ui = qmEnsureHomeUI();
    if (!ui) {
        if (isAuto) {
            if (qmBootRetry < 6 && typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
                qmBootRetry++;
                genericTimer.set(1000, function () {
                    if (qmHomeOnly && qmFgApp === QM_LG_HOME_ID && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible()) {
                        qmHomeOpen(true);
                    }
                });
            }
            return;
        }
        qmOpenLgHome();
        return;
    }
    qmBootRetry = 0;
    qmClearLaunchShield();
    qmApplyNativeStack();
    ui.instantOff = false;
    ui.focusZone = 0;
    ui.focusIndex = 0;
    ui.gridRowOffset = 0;
    ui.dimmed = qmIsOpen();
    qmSyncHomeUI();
    ui.open = true;
    qmRefreshHome(false);
}

function qmHomeClose() {
    if (!qmHomeUI) return;
    try {
        qmHomeUI.runningPanelOpen = false;
        qmHomeUI.dockEditorOpen = false;
        qmHomeUI.irPanelOpen = false;
        qmHomeUI.wpPickerOpen = false;
        qmHomeUI.drawerHeaderFocus = -1;
        qmHomeUI.open = false;
        qmHomeUI.dimmed = false;
    } catch (e) {
        qmHomeUI = null;
    }
}

function qmHomeToggle() {
    if (qmHomeIsOpen()) qmHomeClose();
    else qmHomeOpen();
}

function qmHomeMove(dx, dy) {
    if (!qmHomeUI) return;
    var z = qmHomeUI.focusZone;
    var idx = qmHomeUI.focusIndex;
    var dockLen = qmDockItems.length || 6;
    var appsLen = qmApps.length;

    if (z === 0) {
        if (dx !== 0 && dockLen > 0) {
            qmHomeUI.focusIndex = (idx + dx + dockLen) % dockLen;
        } else if (dy > 0) {
            qmHomeUI.focusZone = 1;
            qmHomeUI.focusIndex = Math.min(7, idx);
        } else if (dy < 0) {
            var slots = qmTopBarSlots();
            var ratio = dockLen > 1 ? (idx / (dockLen - 1)) : 1;
            qmHomeUI.focusZone = 3;
            qmHomeUI.focusIndex = slots[Math.round(ratio * (slots.length - 1))];
        }
    } else if (z === 3) {
        var topSlots = qmTopBarSlots();
        var tPos = topSlots.indexOf(idx);
        if (tPos < 0) tPos = 0;
        if (dx !== 0) {
            qmHomeUI.focusIndex = topSlots[(tPos + dx + topSlots.length) % topSlots.length];
        } else if (dy > 0) {
            qmHomeUI.focusZone = 0;
            qmHomeUI.focusIndex = Math.min(dockLen - 1, Math.max(0, qmHomeUI.lastDockIdx || 0));
        }
    } else if (z === 1) {
        if (dx !== 0) {
            qmHomeUI.focusIndex = (idx + dx + 8) % 8;
        } else if (dy < 0) {
            qmHomeUI.focusZone = 0;
            qmHomeUI.focusIndex = Math.min(dockLen - 1, idx);
        } else if (dy > 0 && appsLen > 0) {
            qmHomeUI.focusZone = 2;
            qmHomeUI.focusIndex = 0;
            qmHomeUI.gridRowOffset = 0;
        }
    } else if (z === 2) {
        var hdr = qmHomeUI.drawerHeaderFocus;
        if (hdr >= 0) {
            if (dx !== 0) {
                qmHomeUI.drawerHeaderFocus = (hdr + dx + 3) % 3;
            } else if (dy > 0 && appsLen > 0) {
                qmHomeUI.drawerHeaderFocus = -1;
                qmHomeUI.focusIndex = Math.min(appsLen - 1, qmHomeUI.gridRowOffset * QM_HOME_COLS);
            } else if (dy < 0) {
                qmHomeUI.drawerHeaderFocus = -1;
                qmHomeUI.focusZone = 0;
                qmHomeUI.focusIndex = qmDrawerDockIndex();
                qmHomeUI.gridRowOffset = 0;
            }
            return;
        }
        if (appsLen <= 0) {
            qmHomeUI.focusZone = 0;
            qmHomeUI.focusIndex = qmDrawerDockIndex();
            return;
        }
        var row = Math.floor(idx / QM_HOME_COLS);
        var c = idx % QM_HOME_COLS;
        if (dx !== 0) {
            var nextIdx = idx + dx;
            if (nextIdx >= 0 && nextIdx < appsLen) {
                qmHomeUI.focusIndex = nextIdx;
                var nr = Math.floor(nextIdx / QM_HOME_COLS);
                if (nr < qmHomeUI.gridRowOffset) qmHomeUI.gridRowOffset = nr;
                else if (nr > qmHomeUI.gridRowOffset + (QM_HOME_VISIBLE_ROWS - 1)) qmHomeUI.gridRowOffset = nr - (QM_HOME_VISIBLE_ROWS - 1);
            }
        } else if (dy < 0) {
            if (row === 0) {
                qmHomeUI.drawerHeaderFocus = 0;
            } else {
                var upRow = row - 1;
                qmHomeUI.focusIndex = Math.min(appsLen - 1, upRow * QM_HOME_COLS + c);
                if (upRow < qmHomeUI.gridRowOffset) qmHomeUI.gridRowOffset = upRow;
            }
        } else if (dy > 0) {
            var maxRow = Math.floor((appsLen - 1) / QM_HOME_COLS);
            if (row < maxRow) {
                var downRow = row + 1;
                qmHomeUI.focusIndex = Math.min(appsLen - 1, downRow * QM_HOME_COLS + c);
                if (downRow > qmHomeUI.gridRowOffset + (QM_HOME_VISIBLE_ROWS - 1)) qmHomeUI.gridRowOffset = downRow - (QM_HOME_VISIBLE_ROWS - 1);
            }
        }
    }
}

function qmHomeActivate(zone, idx) {
    if (!qmHomeUI || qmLaunching) return;
    var z = (zone !== undefined) ? zone : qmHomeUI.focusZone;
    var i = (idx !== undefined) ? idx : qmHomeUI.focusIndex;

    if (z === 0) {
        var item = qmDockItems[i];
        if (!item) return;
        if (item.isDrawer) {
            qmHomeUI.focusZone = 2;
            qmHomeUI.focusIndex = 0;
            qmHomeUI.gridRowOffset = 0;
            qmHomeUI.drawerHeaderFocus = -1;
            return;
        }
        if (item.appId) qmLaunchApp(item.appId);
    } else if (z === 3) {
        if (i === 0) qmHomeClose();
        else if (i === 1) qmOpen();
        else if (i === 2) qmToggleVpn();
        else if (i === 3) qmOpenRunningPanel();
        else if (i === 4) qmOpen();
    } else if (z === 1) {
        if (i >= 0 && i < 4) {
            qmSelectInput(i);
        } else if (i === 4) {
            qmSetBt("lg", !qmLgOn);
        } else if (i === 5) {
            qmOpenIrPanel();
        } else if (i === 6) {
            qmSetBt("haylou", !qmHaylouOn);
        } else if (i === 7) {
            qmToggleVpn();
        }
    } else if (z === 2) {
        if (qmHomeUI.drawerHeaderFocus === 0) {
            qmOpenDockEditor();
            return;
        }
        if (qmHomeUI.drawerHeaderFocus === 1) {
            qmOpenWpPicker();
            return;
        }
        if (qmHomeUI.drawerHeaderFocus === 2) {
            qmHomeUI.drawerHeaderFocus = -1;
            qmHomeUI.focusZone = 0;
            qmHomeUI.focusIndex = qmDrawerDockIndex();
            qmHomeUI.gridRowOffset = 0;
            return;
        }
        var app = qmApps[i];
        if (!app || !app.id) return;
        qmLaunchApp(app.id);
    }
}

function qmHomeMoveDockEditor(dx, dy) {
    if (!qmHomeUI || !qmHomeUI.dockEditorOpen) return;
    var pLen = qmDockPinnedItems.length;
    var aLen = qmDockAvailableItems.length;
    var pane = qmHomeUI.dockEditPane;
    var row = qmHomeUI.dockEditRow;
    var col = qmHomeUI.dockEditCol;

    if (dy !== 0) {
        if (pane === 0) {
            var nr = row + dy;
            if (nr < 0) {
                qmHomeUI.dockEditPane = 2;
                qmHomeUI.dockEditRow = 0;
                qmHomeUI.dockEditCol = 0;
            } else if (nr >= pLen) {
                qmHomeUI.dockEditPane = 2;
                qmHomeUI.dockEditRow = 0;
                qmHomeUI.dockEditCol = 0;
            } else {
                qmHomeUI.dockEditRow = nr;
            }
        } else if (pane === 1) {
            var na = row + dy;
            if (na < 0 || na >= aLen) {
                qmHomeUI.dockEditPane = 2;
                qmHomeUI.dockEditRow = 0;
                qmHomeUI.dockEditCol = 1;
            } else {
                qmHomeUI.dockEditRow = na;
            }
        } else {
            if (dy < 0) {
                if (col === 0 && pLen > 0) {
                    qmHomeUI.dockEditPane = 0;
                    qmHomeUI.dockEditRow = pLen - 1;
                    qmHomeUI.dockEditCol = 0;
                } else if (col === 1 && aLen > 0) {
                    qmHomeUI.dockEditPane = 1;
                    qmHomeUI.dockEditRow = aLen - 1;
                    qmHomeUI.dockEditCol = 0;
                } else if (pLen > 0) {
                    qmHomeUI.dockEditPane = 0;
                    qmHomeUI.dockEditRow = pLen - 1;
                    qmHomeUI.dockEditCol = 0;
                } else if (aLen > 0) {
                    qmHomeUI.dockEditPane = 1;
                    qmHomeUI.dockEditRow = aLen - 1;
                    qmHomeUI.dockEditCol = 0;
                }
            } else {
                if (col === 0 && pLen > 0) {
                    qmHomeUI.dockEditPane = 0;
                    qmHomeUI.dockEditRow = 0;
                    qmHomeUI.dockEditCol = 0;
                } else if (aLen > 0) {
                    qmHomeUI.dockEditPane = 1;
                    qmHomeUI.dockEditRow = 0;
                    qmHomeUI.dockEditCol = 0;
                } else if (pLen > 0) {
                    qmHomeUI.dockEditPane = 0;
                    qmHomeUI.dockEditRow = 0;
                    qmHomeUI.dockEditCol = 0;
                }
            }
        }
    } else if (dx !== 0) {
        if (pane === 0) {
            var nc = col + dx;
            if (nc < 0) {
                if (aLen > 0) {
                    qmHomeUI.dockEditPane = 1;
                    qmHomeUI.dockEditRow = Math.min(row, aLen - 1);
                    qmHomeUI.dockEditCol = 0;
                } else {
                    qmHomeUI.dockEditCol = 2;
                }
            } else if (nc > 2) {
                if (aLen > 0) {
                    qmHomeUI.dockEditPane = 1;
                    qmHomeUI.dockEditRow = Math.min(row, aLen - 1);
                    qmHomeUI.dockEditCol = 0;
                } else {
                    qmHomeUI.dockEditCol = 0;
                }
            } else {
                qmHomeUI.dockEditCol = nc;
            }
        } else if (pane === 1) {
            if (pLen > 0) {
                qmHomeUI.dockEditPane = 0;
                qmHomeUI.dockEditRow = Math.min(row, pLen - 1);
                qmHomeUI.dockEditCol = dx < 0 ? 2 : 0;
            }
        } else {
            qmHomeUI.dockEditCol = col === 0 ? 1 : 0;
        }
    }
}

function qmHomeActivateDockEditor() {
    if (!qmHomeUI || !qmHomeUI.dockEditorOpen) return;
    var pane = qmHomeUI.dockEditPane;
    var row = qmHomeUI.dockEditRow;
    var col = qmHomeUI.dockEditCol;
    if (pane === 0) {
        if (col === 0) qmDockMove(row, -1);
        else if (col === 1) qmDockMove(row, 1);
        else qmDockRemove(row);
    } else if (pane === 1) {
        var entry = qmDockAvailableItems[row];
        if (entry && entry.id) qmDockAdd(entry.id);
    } else {
        if (col === 0) qmDockReset();
        else qmCloseDockEditor();
    }
}

function qmHomeMoveRunning(dx, dy) {
    if (!qmHomeUI || !qmHomeUI.runningPanelOpen) return;
    var n = qmRunningTab === 1 ? qmDaemons.length : qmRunningApps.length;
    var row = qmHomeUI.runningFocusRow;
    var col = qmHomeUI.runningFocusCol;
    if (row < -1) row = -1;
    if (row > n) row = n;
    if (dy !== 0) {
        var nextRow = row + dy;
        if (nextRow < -1) nextRow = n;
        else if (nextRow > n) nextRow = -1;
        qmHomeUI.runningFocusRow = nextRow;
        if (nextRow === -1) {
            qmHomeUI.runningFocusCol = qmRunningTab;
        } else {
            var maxCol = nextRow < n ? (qmRunningTab === 1 ? 0 : 1) : 4;
            if (col > maxCol) qmHomeUI.runningFocusCol = maxCol;
        }
        if (nextRow < n && qmHomeUI.rebootArmed) qmHomeUI.rebootArmed = false;
    } else if (dx !== 0) {
        if (row === -1) {
            var nextTab = qmRunningTab === 0 ? 1 : 0;
            qmRunningTab = nextTab;
            qmHomeUI.runningTab = nextTab;
            qmHomeUI.runningFocusCol = nextTab;
            if (nextTab === 0) qmRefreshRunningApps();
            else qmRefreshDaemons();
            return;
        }
        var cols = row < n ? (qmRunningTab === 1 ? 1 : 2) : 5;
        if (cols <= 1) return;
        var nextCol = (col + dx + cols) % cols;
        qmHomeUI.runningFocusCol = nextCol;
        if ((row < n || nextCol !== 4) && qmHomeUI.rebootArmed) qmHomeUI.rebootArmed = false;
    }
}

function qmHomeActivateRunning() {
    if (!qmHomeUI || !qmHomeUI.runningPanelOpen || qmLaunching) return;
    var row = qmHomeUI.runningFocusRow;
    var col = qmHomeUI.runningFocusCol;
    if (row === -1) {
        qmSetRunningTab(col === 1 ? 1 : 0);
        return;
    }
    var n = qmRunningTab === 1 ? qmDaemons.length : qmRunningApps.length;
    if (row >= 0 && row < n) {
        if (qmRunningTab === 1) {
            var dItem = qmDaemons[row];
            if (dItem && dItem.id) qmToggleDaemon(dItem.id);
            return;
        }
        var item = qmRunningApps[row];
        if (!item || !item.id) return;
        if (col === 0) {
            qmHomeUI.runningPanelOpen = false;
            qmLaunchApp(item.id);
        } else {
            qmCloseRunningApp(item.id, item.title);
        }
        return;
    }
    if (col === 0) {
        qmRefreshRunningApps();
        qmRefreshDaemons();
    } else if (col === 1) {
        if (qmRunningApps.length > 0) qmCloseAllRunningApps();
    } else if (col === 2) {
        qmToggleQuickStart();
    } else if (col === 3) {
        qmSyncTehranTime();
    } else if (col === 4) {
        if (typeof qmHomeUI.triggerRebootPress === "function") {
            qmHomeUI.triggerRebootPress();
        } else if (!qmHomeUI.rebootArmed) {
            qmHomeUI.rebootArmed = true;
        } else {
            qmHomeUI.rebootArmed = false;
            qmRebootTv();
        }
    }
}

function qmOpen() {
    qmLongFired = false;
    for (var attempt = 0; attempt < 2; attempt++) {
        var ui = qmEnsureUI();
        if (!ui) break;
        try {
            qmApplyNativeStack();
            ui.instantOff = false;
            ui.focusRow = 1; // Start directly on Backlight for 1-press D-pad control
            ui.focusCol = 0;
            if (!qmSyncUI()) throw new Error("qmSyncUI failed");
            ui.open = true;
            if (qmHomeUI) { try { qmHomeUI.dimmed = true; } catch (e) {} }
            qmRefreshAll();
            return;
        } catch (e) {
            console.warn("quick-menu open failed (attempt " + (attempt + 1) + "): " + e);
            try { ui.destroy(); } catch (de) {}
            qmUI = null;
        }
    }
    // Fallback: if QML failed to load or open, never leave the user without settings
    qmOpenLgSettings();
}

function qmClose() {
    qmLongFired = false;
    if (!qmUI) return;
    try {
        qmUI.open = false;
        if (qmHomeUI) qmHomeUI.dimmed = false;
    } catch (e) {
        qmUI = null;
    }
}

function qmToggle() {
    if (qmIsOpen()) qmClose();
    else qmOpen();
}

function handleQuickMenuSettingsKey(key, pressed, autoRepeat) {
    try {
        if (!pressed && qmSwallowKey && key === qmSwallowKey) {
            qmSwallowKey = 0;
            return KeyPolicy.Accepted;
        }

        // Power / Sleep / Standby keys: hide overlays instantly (0 ms) so LG's shutdown curtain appears immediately
        var isPower = (typeof Qt !== "undefined" && (key === Qt.Key_PowerOff || key === Qt.Key_Standby || key === Qt.Key_Sleep)) ||
                      (typeof WebOS !== "undefined" && key === WebOS.Key_webOS_LocalPower);
        if (isPower) {
            qmHideForPowerOff();
            return KeyPolicy.NextPolicy;
        }

        // Home key: short-press toggles Obsidian Horizon Home Screen; long-press (>=600ms) opens stock LG Home
        if (typeof Qt !== "undefined" && key === Qt.Key_Super_L) {
            if (!qmCanLaunch()) return KeyPolicy.NextPolicy;
            if (pressed) {
                if (autoRepeat) return KeyPolicy.Accepted;
                qmCancelHomeLongTimer();
                qmHomeLongFired = false;
                if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
                    qmHomeLongTimerId = genericTimer.set(QM_LONG_PRESS_MS, function () {
                        qmHomeLongTimerId = 0;
                        qmHomeLongFired = true;
                        qmOpenLgHome();
                    });
                }
                return KeyPolicy.Accepted;
            }
            qmCancelHomeLongTimer();
            if (qmHomeLongFired) {
                qmHomeLongFired = false;
                return KeyPolicy.Accepted;
            }
            if (qmIsOpen()) qmClose();
            qmAllowLgHomeOnce = false;
            if (qmHomeIsOpen()) {
                if (qmHomeOnly && (!qmFgApp || qmFgApp === QM_LG_HOME_ID)) {
                    qmHomeUI.runningPanelOpen = false;
                    qmHomeUI.dockEditorOpen = false;
                    qmHomeUI.irPanelOpen = false;
                    qmHomeUI.wpPickerOpen = false;
                    qmHomeUI.drawerHeaderFocus = -1;
                    qmHomeUI.focusZone = 0;
                    qmHomeUI.focusIndex = 0;
                    qmHomeUI.gridRowOffset = 0;
                    qmRefreshHome(true);
                } else {
                    qmHomeClose();
                }
            } else {
                qmHomeOpen(false);
            }
            return KeyPolicy.Accepted;
        }

        var isSettings = typeof WebOS !== "undefined" && (key === WebOS.Key_webOS_Settings || key === WebOS.Key_webOS_LocalSettings);
        var isOption = typeof Qt !== "undefined" && key === Qt.Key_Option;

        if (isOption) {
            qmCancelLongTimer();
            qmLongFired = false;
            if (pressed && qmIsOpen()) qmClose();
            return KeyPolicy.NextPolicy;
        }

        if (isSettings) {
            if (!qmCanLaunch()) return KeyPolicy.NextPolicy;
            if (pressed) {
                if (autoRepeat) return KeyPolicy.Accepted;
                qmCancelLongTimer();
                qmLongFired = false;
                if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
                    qmLongTimerId = genericTimer.set(QM_LONG_PRESS_MS, function () {
                        qmLongTimerId = 0;
                        qmLongFired = true;
                        qmOpenLgSettings();
                    });
                }
                return KeyPolicy.Accepted;
            }
            qmCancelLongTimer();
            if (qmLongFired) {
                qmLongFired = false;
                return KeyPolicy.Accepted;
            }
            qmToggle();
            return KeyPolicy.Accepted;
        }

        var qmOpenNow = qmIsOpen();
        var homeOpenNow = qmHomeIsOpen();
        if (!qmOpenNow && !homeOpenNow && !qmLaunching) return KeyPolicy.NextPolicy;

        // Volume keys always work seamlessly while Quick Menu, Home Screen, or Launch Shield is active
        if (typeof Qt !== "undefined" && (key === Qt.Key_VolumeUp || key === Qt.Key_VolumeDown || key === Qt.Key_VolumeMute)) {
            return KeyPolicy.NextPolicy;
        }

        // Launch shield: absorb stray keys/releases until foreground app takes over
        if (qmLaunching) {
            return KeyPolicy.Accepted;
        }

        var isBack = (typeof WebOS !== "undefined" && (key === WebOS.Key_webOS_Back || key === WebOS.Key_webOS_Exit)) ||
                     (typeof Qt !== "undefined" && key === Qt.Key_Escape);

        if (qmOpenNow) {
            if (isBack) {
                if (pressed) {
                    qmSwallowKey = key;
                    qmClose();
                }
                return KeyPolicy.Accepted;
            }
            if (typeof Qt === "undefined") return KeyPolicy.NextPolicy;
            if (key === Qt.Key_Up || key === Qt.Key_Down) {
                if (pressed) {
                    if (qmUI.bumpIdle) qmUI.bumpIdle();
                    var order = qmRowOrder();
                    var pos = order.indexOf(qmUI.focusRow);
                    if (pos < 0) pos = 0;
                    var dir = key === Qt.Key_Up ? -1 : 1;
                    qmUI.focusRow = order[(pos + dir + order.length) % order.length];
                    qmUI.focusCol = Math.min(qmUI.focusCol, Math.max(0, qmRowCols(qmUI.focusRow) - 1));
                }
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Left || key === Qt.Key_Right) {
                if (pressed) {
                    if (qmUI.bumpIdle) qmUI.bumpIdle();
                    qmStepRow(qmUI.focusRow, key === Qt.Key_Left ? -1 : 1);
                }
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Return || key === Qt.Key_Enter) {
                if (pressed) {
                    var allowQmRep = qmUI.focusRow === 11 && (qmUI.focusCol === 1 || qmUI.focusCol === 2);
                    if (!autoRepeat) {
                        qmSwallowKey = key;
                        qmIrLastRepeatTs = Date.now();
                        if (qmUI.bumpIdle) qmUI.bumpIdle();
                        qmActivateRow(qmUI.focusRow);
                    } else if (allowQmRep && (Date.now() - qmIrLastRepeatTs) >= QM_IR_REPEAT_MS) {
                        qmIrLastRepeatTs = Date.now();
                        if (qmUI.bumpIdle) qmUI.bumpIdle();
                        qmActivateRow(qmUI.focusRow);
                    }
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.NextPolicy;
        }

        // Home Screen is open (Quick Menu is closed)
        if (qmHomeUI && qmHomeUI.wpPickerOpen) {
            if (isBack) {
                if (pressed) {
                    qmSwallowKey = key;
                    qmCloseWpPicker();
                }
                return KeyPolicy.Accepted;
            }
            if (typeof Qt === "undefined") return KeyPolicy.Accepted;
            if (key === Qt.Key_Up || key === Qt.Key_Down) {
                if (pressed) qmHomeMoveWpPicker(0, key === Qt.Key_Up ? -1 : 1);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Left || key === Qt.Key_Right) {
                if (pressed) qmHomeMoveWpPicker(key === Qt.Key_Left ? -1 : 1, 0);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Return || key === Qt.Key_Enter) {
                if (pressed && !autoRepeat) {
                    qmSwallowKey = key;
                    qmHomeActivateWpPicker();
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.Accepted;
        }
        if (qmHomeUI && qmHomeUI.irPanelOpen) {
            if (isBack) {
                if (pressed) {
                    qmSwallowKey = key;
                    qmCloseIrPanel();
                }
                return KeyPolicy.Accepted;
            }
            if (typeof Qt === "undefined") return KeyPolicy.Accepted;
            if (key === Qt.Key_Up || key === Qt.Key_Down) {
                if (pressed) qmHomeMoveIrPanel(0, key === Qt.Key_Up ? -1 : 1);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Left || key === Qt.Key_Right) {
                if (pressed) qmHomeMoveIrPanel(key === Qt.Key_Left ? -1 : 1, 0);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Return || key === Qt.Key_Enter) {
                if (pressed) {
                    var allowIrRep = qmHomeUI.irFocusRow === 1 && (qmHomeUI.irFocusCol === 0 || qmHomeUI.irFocusCol === 1);
                    if (!autoRepeat) {
                        qmSwallowKey = key;
                        qmIrLastRepeatTs = Date.now();
                        qmHomeActivateIrPanel();
                    } else if (allowIrRep && (Date.now() - qmIrLastRepeatTs) >= QM_IR_REPEAT_MS) {
                        qmIrLastRepeatTs = Date.now();
                        qmHomeActivateIrPanel();
                    }
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.Accepted;
        }
        if (qmHomeUI && qmHomeUI.dockEditorOpen) {
            if (isBack) {
                if (pressed) {
                    qmSwallowKey = key;
                    qmCloseDockEditor();
                }
                return KeyPolicy.Accepted;
            }
            if (typeof Qt === "undefined") return KeyPolicy.Accepted;
            if (key === Qt.Key_Up || key === Qt.Key_Down) {
                if (pressed) qmHomeMoveDockEditor(0, key === Qt.Key_Up ? -1 : 1);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Left || key === Qt.Key_Right) {
                if (pressed) qmHomeMoveDockEditor(key === Qt.Key_Left ? -1 : 1, 0);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Return || key === Qt.Key_Enter) {
                if (pressed && !autoRepeat) {
                    qmSwallowKey = key;
                    qmHomeActivateDockEditor();
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.Accepted;
        }
        if (qmHomeUI && qmHomeUI.runningPanelOpen) {
            if (isBack) {
                if (pressed) {
                    qmSwallowKey = key;
                    qmHomeUI.runningPanelOpen = false;
                }
                return KeyPolicy.Accepted;
            }
            if (typeof Qt === "undefined") return KeyPolicy.Accepted;
            if (key === Qt.Key_Up || key === Qt.Key_Down) {
                if (pressed) qmHomeMoveRunning(0, key === Qt.Key_Up ? -1 : 1);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Left || key === Qt.Key_Right) {
                if (pressed) qmHomeMoveRunning(key === Qt.Key_Left ? -1 : 1, 0);
                return KeyPolicy.Accepted;
            }
            if (key === Qt.Key_Return || key === Qt.Key_Enter) {
                if (pressed && !autoRepeat) {
                    qmSwallowKey = key;
                    qmHomeActivateRunning();
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.Accepted;
        }
        if (isBack) {
            if (pressed) {
                qmSwallowKey = key;
                if (qmHomeUI && qmHomeUI.focusZone === 2) {
                    qmHomeUI.drawerHeaderFocus = -1;
                    qmHomeUI.focusZone = 0;
                    qmHomeUI.focusIndex = qmDrawerDockIndex();
                    qmHomeUI.gridRowOffset = 0;
                } else if (!(qmHomeOnly && qmFgApp === QM_LG_HOME_ID)) {
                    qmHomeClose();
                }
            }
            return KeyPolicy.Accepted;
        }
        if (typeof Qt === "undefined") return KeyPolicy.NextPolicy;
        if (key === Qt.Key_Up || key === Qt.Key_Down) {
            if (pressed) qmHomeMove(0, key === Qt.Key_Up ? -1 : 1);
            return KeyPolicy.Accepted;
        }
        if (key === Qt.Key_Left || key === Qt.Key_Right) {
            if (pressed) qmHomeMove(key === Qt.Key_Left ? -1 : 1, 0);
            return KeyPolicy.Accepted;
        }
        if (key === Qt.Key_Return || key === Qt.Key_Enter) {
            if (pressed && !autoRepeat) {
                qmSwallowKey = key;
                qmHomeActivate();
            }
            return KeyPolicy.Accepted;
        }

        return KeyPolicy.NextPolicy;
    } catch (e) {
        console.warn("quick-menu keyfilter: " + e);
        return KeyPolicy.NextPolicy;
    }
}
