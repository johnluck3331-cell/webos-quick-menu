/* Native compositor QtQuick Quick Menu controller for LG 75NANO913PA (webOS 6.5.3).
   Runs directly inside surface-manager — 1-frame open/close, 0 ms D-pad latency, <1 MB RAM,
   zero Wayland focus stealing from YouTube/Home.
   Short-press Settings -> toggle Quick Menu.
   Long-press Settings (>= 600ms or Qt.Key_Option) -> stock LG Settings (com.palm.app.settings).
   Strict ES5 for Qt5 QML key filter engine; LF line endings. */

var QM_LG_SETTINGS_ID = "com.palm.app.settings";
var QM_LG_HOME_ID = "com.webos.app.home";
var QM_CFG_HOME_ONLY = "quickmenu.homeOnly";
var QM_CFG_WALLPAPER = "quickmenu.wallpaper";
var QM_CFG_WALLPAPER_DIM = "quickmenu.wallpaperDim";
var QM_CFG_CUSTOM_WALLPAPERS = "quickmenu.customWallpapers";
var QM_CFG_VPN_CMD = "quickmenu.vpnCmd";
var QM_CFG_VPN_STATUS = "quickmenu.vpnStatus";
var QM_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/QuickMenuUI.qml?v=5.4.0";
var QM_HOME_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/HomeScreenUI.qml?v=5.4.0";
var QM_LONG_PRESS_MS = 600;
var QM_HOME_COLS = 5;
var QM_HOME_VISIBLE_ROWS = 3;
var QM_LAUNCH_TIMEOUT_MS = 1200;
var QM_ROW_COUNT = 10; // 0: inputs, 1: backlight, 2: picture, 3: dimming, 4: sound, 5: BT tiles (LG Sound | Haylou), 6: sleep, 7: Obsidian Home default, 8: wallpaper, 9: footer (Screen off | LG Settings)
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
var qmDockItems = [];
var qmAppsSig = "";
var qmDockSig = "";
var qmInputsSig = "";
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
var qmAllowLgHomeOnce = false;
var qmBootRetry = 0;
var qmPowerState = "Active";

var qmInputs = [
    { id: "HDMI_1", appId: "com.webos.app.hdmi1", label: "HDMI 1", signal: false, current: false },
    { id: "HDMI_2", appId: "com.webos.app.hdmi2", label: "HDMI 2", signal: false, current: false },
    { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "Xbox", signal: false, current: false },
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
            if (qmHomeUI) {
                try {
                    qmHomeUI.wallpaperUrl = qmWallpaperUrlFor(qmWallpaper);
                    qmHomeUI.wallpaperDimOn = qmWallpaperDim;
                } catch (e) {}
            }
            if (qmUI) { try { qmSyncUI(); } catch (e) {} }
        }
        if (typeof cfg[QM_CFG_VPN_STATUS] === "object" && cfg[QM_CFG_VPN_STATUS]) {
            qmApplyVpnObj(cfg[QM_CFG_VPN_STATUS]);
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
        qmInputsSig = "";
        if (next === QM_LG_HOME_ID) {
            if (!qmLaunching && qmHomeOnly && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible()) {
                qmHomeOpen(true);
            }
        } else {
            qmAllowLgHomeOnce = false;
            qmClearLaunchShield();
            if (qmHomeIsOpen()) qmHomeClose();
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
    qmLunaSub("com.webos.service.config", "/getConfigs", { configNames: [QM_CFG_HOME_ONLY, QM_CFG_WALLPAPER, QM_CFG_WALLPAPER_DIM, QM_CFG_CUSTOM_WALLPAPERS, QM_CFG_VPN_STATUS], subscribe: true }, qmOnConfigChanged);
    qmLunaSub("com.webos.applicationManager", "/getForegroundAppInfo", { subscribe: true }, qmOnForegroundChanged);
    qmLunaSub("com.webos.service.tvpower", "/power/getPowerState", { subscribe: true }, qmOnPowerChanged);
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
    "com.esfand.webos": "#090B10",
    "com.tube2027.webos": "#0E1014",
    "com.atube.webos": "#0D0D12",
    "com.wolfwire.webos": "#0B0F17",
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

function qmBuildDockItems() {
    var out = [];
    var esfand = qmFindApp("com.esfand.webos");
    out.push({
        id: "com.esfand.webos", appId: "com.esfand.webos",
        title: (esfand && esfand.title) || "Esfand",
        eyebrow: "CINEMA",
        subtitle: "Movies & Series",
        icon: esfand ? esfand.icon : "",
        glyph: esfand && esfand.icon ? "" : "",
        tileBg: "#090B10",
        glow: "#333B82F6",
        tint: "#7CC0FF",
        isXbox: false, isDrawer: false, signal: false, running: qmFgApp === "com.esfand.webos"
    });
    var tube = qmFindApp("com.tube2027.webos");
    out.push({
        id: "com.tube2027.webos", appId: "com.tube2027.webos",
        title: (tube && tube.title) || "Tube 2027",
        eyebrow: "VIDEO",
        subtitle: "Ad-Free YouTube",
        icon: tube ? tube.icon : "",
        glyph: "",
        tileBg: "#0E1014",
        glow: "#30EF4444",
        tint: "#FF8A8A",
        isXbox: false, isDrawer: false, signal: false, running: qmFgApp === "com.tube2027.webos"
    });
    var atube = qmFindApp("com.atube.webos");
    out.push({
        id: "com.atube.webos", appId: "com.atube.webos",
        title: (atube && atube.title) || "ATube",
        eyebrow: "STREAMING",
        subtitle: "Fast YouTube Client",
        icon: atube ? atube.icon : "",
        glyph: "",
        tileBg: "#0D0D12",
        glow: "#2CE11D48",
        tint: "#FF8BA7",
        isXbox: false, isDrawer: false, signal: false, running: qmFgApp === "com.atube.webos"
    });
    var xboxInp = null;
    for (var xi = 0; xi < qmInputs.length; xi++) {
        if (qmInputs[xi] && (qmInputs[xi].id === "HDMI_3" || /xbox/i.test(qmInputs[xi].label || ""))) {
            xboxInp = qmInputs[xi];
            break;
        }
    }
    out.push({
        id: xboxInp ? xboxInp.id : "HDMI_3",
        appId: xboxInp ? xboxInp.appId : "com.webos.app.hdmi3",
        title: (xboxInp && xboxInp.label) || "Xbox",
        eyebrow: "CONSOLE · HDMI 3",
        subtitle: (xboxInp && xboxInp.signal) ? "4K 120Hz · Signal Active" : "4K 120Hz · HDMI 2.1",
        icon: "",
        glyph: "xbox",
        tileBg: "#107C10",
        glow: "#38107C10",
        tint: "#6EEB83",
        isXbox: true, isDrawer: false, signal: !!(xboxInp && xboxInp.signal), running: qmFgApp === "com.webos.app.hdmi3"
    });
    var vpn = qmFindApp("com.wolfwire.webos");
    var vpnConnected = qmVpnState === "connected";
    var vpnBusy = qmVpnState === "connecting" || qmVpnState === "reconnecting" || qmVpnState === "disconnecting";
    var vpnEyebrow = vpnConnected
        ? ("PROTECTED" + (qmVpnCountryCode ? (" · " + qmVpnCountryCode) : ""))
        : (vpnBusy ? (qmVpnState === "disconnecting" ? "DISCONNECTING" : "CONNECTING") : "PRIVACY");
    var vpnSub = vpnConnected
        ? ((qmVpnCountry || qmVpnCountryCode || qmVpnLocation || "Protected") + (qmVpnIp ? (" · " + qmVpnIp) : "") + (qmVpnQuota ? (" · " + qmVpnQuota) : ""))
        : (vpnBusy ? "Encrypted Tunnel…" : "Encrypted Tunnel · Off");
    out.push({
        id: "com.wolfwire.webos", appId: "com.wolfwire.webos",
        title: (vpn && vpn.title) || "WolfWire VPN",
        eyebrow: vpnEyebrow,
        subtitle: vpnSub,
        icon: vpn ? vpn.icon : "",
        glyph: "",
        tileBg: vpnConnected ? "#0B241B" : "#0B0F17",
        glow: vpnConnected ? "#3810B981" : (vpnBusy ? "#34D9A441" : "#306366F1"),
        tint: vpnConnected ? "#5CE6A8" : (vpnBusy ? "#FCD34D" : "#9DB5FF"),
        isXbox: false, isDrawer: false, signal: vpnConnected, running: qmFgApp === "com.wolfwire.webos"
    });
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
        parts.push((a.id || "") + ":" + (a.title || "") + ":" + (a.icon || "") + ":" + (a.running ? 1 : 0));
    }
    return parts.join("|");
}

function qmDockSignature(list) {
    var parts = [];
    for (var i = 0; i < list.length; i++) {
        var d = list[i];
        parts.push((d.id || "") + ":" + (d.icon || "") + ":" + (d.signal ? 1 : 0) + ":" + (d.running ? 1 : 0) + ":" + (d.eyebrow || "") + ":" + (d.subtitle || "") + ":" + (d.tileBg || ""));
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
        qmHomeUI.clockText = qmClockNow();
        qmHomeUI.dateText = qmDateNow();
        qmHomeUI.resumeAppId = qmResumeAppId;
        qmHomeUI.resumeTitle = qmResumeTitle;
        qmHomeUI.networkType = qmNetType;
        qmHomeUI.wallpaperUrl = qmWallpaperUrlFor(qmWallpaper);
        qmHomeUI.wallpaperDimOn = qmWallpaperDim;
        qmHomeUI.defaultHomeOn = qmHomeOnly;
        qmHomeUI.vpnState = qmVpnState;
        qmHomeUI.vpnCountry = qmVpnCountry;
        qmHomeUI.vpnCountryCode = qmVpnCountryCode;
        qmHomeUI.vpnIp = qmVpnIp;
        qmHomeUI.vpnQuota = qmVpnQuota;
        qmHomeUI.vpnLocation = qmVpnLocation;
        qmHomeUI.lgSoundOn = qmLgOn;
        qmHomeUI.haylouOn = qmHaylouOn;

        var inSig = qmInputsSignature(qmInputs);
        if (inSig !== qmInputsSig) {
            qmInputsSig = inSig;
            qmHomeUI.inputs = qmInputs.slice();
        }

        for (var i = 0; i < qmApps.length; i++) {
            qmApps[i].running = qmApps[i].id === qmFgApp;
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
        }

        qmHomeUI.dimmed = qmIsOpen();
    } catch (e) {
        console.warn("quick-menu home sync: " + e);
        qmHomeUI = null;
    }
}

function qmSyncUI() {
    if (!qmUI) return false;
    try {
        qmUI.clockText = qmClockNow();
        qmUI.contextLabel = qmContextName(qmFgApp);
        qmUI.inputs = qmInputs.slice();
        qmUI.backlight = qmBacklight;

        var pi = qmPicModes.indexOf(qmPicMode);
        qmUI.pictureLabel = qmFormatPic(qmPicMode);
        qmUI.picturePrev = pi > 0;
        qmUI.pictureNext = pi >= 0 && pi < qmPicModes.length - 1;

        var di = qmDimModes.indexOf(qmDimMode);
        qmUI.dimmingLabel = qmFormatDim(qmDimMode);
        qmUI.dimmingPrev = di > 0;
        qmUI.dimmingNext = di >= 0 && di < qmDimModes.length - 1;

        var si = qmSoundModes.indexOf(qmSoundMode);
        qmUI.soundLabel = qmFormatSound(qmSoundMode);
        qmUI.soundPrev = si > 0;
        qmUI.soundNext = si >= 0 && si < qmSoundModes.length - 1;

        qmUI.lgSoundOn = qmLgOn;
        qmUI.haylouOn = qmHaylouOn;

        var ti = qmSleepModes.indexOf(qmSleepMode);
        qmUI.sleepLabel = qmFormatSleep(qmSleepMode);
        qmUI.sleepPrev = ti > 0;
        qmUI.sleepNext = ti >= 0 && ti < qmSleepModes.length - 1;
        qmUI.defaultHomeOn = qmHomeOnly;
        qmUI.vpnState = qmVpnState;
        qmUI.vpnCountry = qmVpnCountry;
        qmUI.vpnCountryCode = qmVpnCountryCode;
        qmUI.vpnIp = qmVpnIp;
        qmUI.vpnQuota = qmVpnQuota;
        qmUI.vpnLocation = qmVpnLocation;
        var wi = qmFindWallpaperIndex(qmWallpaper);
        qmUI.wallpaperLabel = qmWallpaperLabelFor(qmWallpaper);
        qmUI.wallpaperPrev = qmWallpaperList.length > 1;
        qmUI.wallpaperNext = qmWallpaperList.length > 1;
        qmUI.wallpaperDimOn = qmWallpaperDim;
        if (qmHomeIsOpen()) qmSyncHomeUI();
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

function qmRefreshPicture() {
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "picture", keys: ["backlight", "pictureMode", "localDimming"] }, function (r) {
        if (!r || !r.settings) return;
        if (r.settings.backlight !== undefined) qmBacklight = Math.max(0, Math.min(100, Math.round(Number(r.settings.backlight))));
        if (r.settings.pictureMode) qmPicMode = String(r.settings.pictureMode);
        if (r.settings.localDimming) qmDimMode = String(r.settings.localDimming);
        qmSyncUI();
    });
    qmLuna("com.webos.settingsservice", "/getSystemSettingDesc", { category: "picture", keys: ["pictureMode", "localDimming"] }, function (r) {
        if (!r || !r.results) return;
        var pm = qmFilterChoices(r.results, "pictureMode");
        if (pm) qmPicModes = pm;
        var dm = qmFilterChoices(r.results, "localDimming");
        if (dm) qmDimModes = dm;
        qmSyncUI();
    });
}

function qmRefreshBt() {
    qmLuna("com.webos.service.btaudiosrc", "/getPairedDevices", {}, function (r) {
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
        qmSyncUI();
    });
}

function qmPrettyRunningTitle(id) {
    if (id === "airplay") return "AirPlay";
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

function qmRefreshRunningApps() {
    qmLuna("com.webos.applicationManager", "/running", {}, function (r) {
        if (!r || !r.running) return;
        var out = [];
        for (var i = 0; i < r.running.length; i++) {
            var item = r.running[i];
            if (!item || !item.id) continue;
            var id = String(item.id);
            if (item.defaultWindowType && item.defaultWindowType !== "card") continue;
            if (id === QM_LG_HOME_ID || id === "com.tvweb.home" || id === "io.github.johnluck3331.quickmenu" ||
                id === "com.webos.app.livetv" || /^com\.webos\.app\.hdmi\d$/i.test(id)) continue;
            var meta = qmFindApp(id);
            out.push({
                id: id,
                title: (meta && meta.title) ? meta.title : qmPrettyRunningTitle(id),
                icon: (meta && meta.icon) ? meta.icon : "",
                bgColor: (meta && meta.bgColor) ? meta.bgColor : (QM_APP_BG[id] || "#1A2538"),
                appType: String(item.appType || "")
            });
        }
        qmRunningApps = out;
        if (qmHomeUI) {
            try { qmHomeUI.runningApps = out.slice(); } catch (e) {}
        }
    });
}

function qmCloseRunningApp(appId, title) {
    if (!appId) return;
    qmLuna("com.webos.applicationManager", "/closeByAppId", { id: String(appId) });
    if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = "Closed " + (title || appId);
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
            qmLuna("com.webos.applicationManager", "/closeByAppId", { id: String(list[i].id) });
        }
    }
    if (qmHomeUI && qmHomeUI.open) {
        qmHomeUI.statusNote = "Closing " + list.length + (list.length === 1 ? " app..." : " apps...");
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

function qmRefreshApps() {
    qmLuna("com.webos.applicationManager", "/listLaunchPoints", {}, function (r) {
        if (!r || !r.launchPoints) return;
        var priority = {
            "com.esfand.webos": 1,
            "com.tube2027.webos": 2,
            "com.atube.webos": 3,
            "com.wolfwire.webos": 4,
            "com.webos.app.mediadiscovery": 5,
            "com.webos.app.browser": 6,
            "com.webos.app.discovery": 7,
            "org.webosbrew.hbchannel": 8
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

function qmRefreshAll() {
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
            var label = /\bxbox\b/i.test(rawLabel) ? "Xbox" : (/^HDMI[ _-]?(\d)$/i.test(rawLabel) ? "HDMI " + RegExp.$1 : rawLabel);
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
            qmSyncUI();
        }
    });
    qmRefreshPicture();
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "sound", keys: ["soundMode"] }, function (r) {
        if (r && r.settings && r.settings.soundMode) {
            qmSoundMode = String(r.settings.soundMode);
            qmSyncUI();
        }
    });
    qmLuna("com.webos.settingsservice", "/getSystemSettingDesc", { category: "sound", keys: ["soundMode"] }, function (r) {
        var sm = qmFilterChoices(r && r.results, "soundMode");
        if (sm) { qmSoundModes = sm; qmSyncUI(); }
    });
    qmLuna("com.webos.settingsservice", "/getSystemSettings", { category: "time", keys: ["sleepTimer"] }, function (r) {
        if (r && r.settings && r.settings.sleepTimer !== undefined) {
            qmSleepMode = String(r.settings.sleepTimer);
            qmSyncUI();
        }
    });
    qmLuna("com.webos.settingsservice", "/getSystemSettingDesc", { category: "time", keys: ["sleepTimer"] }, function (r) {
        var tm = qmFilterChoices(r && r.results, "sleepTimer");
        if (tm) { qmSleepModes = tm; qmSyncUI(); }
    });
    qmRefreshBt();
    qmRefreshVpn();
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
    qmSyncUI();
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

function qmSetBt(which, wantOn) {
    var isLg = which === "lg";
    var addr = isLg ? qmLgAddr : qmHaylouAddr;
    var name = isLg ? "LG MINI" : "Haylou";

    if (isLg) {
        qmLgOn = wantOn;
        if (wantOn) qmHaylouOn = false;
    } else {
        qmHaylouOn = wantOn;
        if (wantOn) qmLgOn = false;
    }
    var note = (wantOn ? "Connecting " : "Disconnecting ") + name + "...";
    if (qmUI) qmUI.statusNote = note;
    if (qmHomeUI && qmHomeUI.open) qmHomeUI.statusNote = note;
    qmSyncUI();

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
    var doConnect = function () {
        qmLuna("com.webos.service.btaudiosrc", "/connect", { address: addr }, function () {});
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            genericTimer.set(1500, qmRefreshBt);
            genericTimer.set(3500, qmRefreshBt);
            genericTimer.set(6000, qmRefreshBt);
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
    if (row === 5 || row === 8 || row === 9) return 2;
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
    qmSyncUI();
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
        if (np !== qmPicMode) { qmPicMode = np; qmSyncUI(); qmSetSetting("picture", "pictureMode", np, true); }
    } else if (row === 3) {
        var nd = qmCycle(qmDimModes, qmDimMode, delta);
        if (nd !== qmDimMode) { qmDimMode = nd; qmSyncUI(); qmSetSetting("picture", "localDimming", nd, false); }
    } else if (row === 4) {
        var ns = qmCycle(qmSoundModes, qmSoundMode, delta);
        if (ns !== qmSoundMode) { qmSoundMode = ns; qmSyncUI(); qmSetSetting("sound", "soundMode", ns, false); }
    } else if (row === 5) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
    } else if (row === 6) {
        var nt = qmCycle(qmSleepModes, qmSleepMode, delta);
        if (nt !== qmSleepMode) { qmSleepMode = nt; qmSyncUI(); qmSetSetting("time", "sleepTimer", nt, false); }
    } else if (row === 7) {
        qmSetVpn(delta > 0);
    } else if (row === 8) {
        if (qmUI && qmUI.focusCol === 1) qmSetWallpaperDim(delta > 0);
        else qmStepWallpaper(delta);
    } else if (row === 9) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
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
        if (np !== qmPicMode) { qmPicMode = np; qmSyncUI(); qmSetSetting("picture", "pictureMode", np, true); }
    } else if (row === 3) {
        var nd = qmCycleWrap(qmDimModes, qmDimMode);
        if (nd !== qmDimMode) { qmDimMode = nd; qmSyncUI(); qmSetSetting("picture", "localDimming", nd, false); }
    } else if (row === 4) {
        var ns = qmCycleWrap(qmSoundModes, qmSoundMode);
        if (ns !== qmSoundMode) { qmSoundMode = ns; qmSyncUI(); qmSetSetting("sound", "soundMode", ns, false); }
    } else if (row === 5) {
        if (c === 0) qmSetBt("lg", !qmLgOn);
        else qmSetBt("haylou", !qmHaylouOn);
    } else if (row === 6) {
        var nt = qmCycleWrap(qmSleepModes, qmSleepMode);
        if (nt !== qmSleepMode) { qmSleepMode = nt; qmSyncUI(); qmSetSetting("time", "sleepTimer", nt, false); }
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
    }
}

function qmApplyNativeStack() {
    try {
        var vol = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume : null;
        if (vol) {
            // Strict native order: ... notification -> HomeScreenUI -> QuickMenuUI -> Volume -> ScreenSaver -> ScreenCover
            if (qmHomeUI && typeof qmHomeUI.stackBefore === "function") qmHomeUI.stackBefore(vol);
            if (qmUI && typeof qmUI.stackBefore === "function") qmUI.stackBefore(vol);
        }
        // Always enforce QuickMenuUI above HomeScreenUI even if starfishVolume is temporarily unavailable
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
                    }
                    return;
                }
                if (itemId === "bt:lg") { qmSetBt("lg", !qmLgOn); return; }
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
                qmHomeUI.focusZone = 0;
                qmHomeUI.focusIndex = 5;
                qmHomeUI.gridRowOffset = 0;
            },
            onResume: function () {
                if (qmLaunching) return;
                qmHomeClose();
            },
            onOpenRunningPanel: function () {
                if (!qmHomeUI || qmLaunching) return;
                qmHomeUI.runningPanelOpen = true;
                qmRefreshRunningApps();
            },
            onCloseRunningPanel: function () {
                if (!qmHomeUI) return;
                qmHomeUI.runningPanelOpen = false;
            },
            onRefreshRunningApps: qmRefreshRunningApps,
            onCloseRunningApp: qmCloseRunningApp,
            onCloseAllRunningApps: qmCloseAllRunningApps,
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
    qmRefreshAll();
    qmRefreshApps();
    qmRefreshNetwork();
}

function qmHomeClose() {
    if (!qmHomeUI) return;
    try {
        qmHomeUI.runningPanelOpen = false;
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
            qmHomeUI.focusIndex = Math.min(6, idx);
        }
    } else if (z === 1) {
        if (dx !== 0) {
            qmHomeUI.focusIndex = (idx + dx + 7) % 7;
        } else if (dy < 0) {
            qmHomeUI.focusZone = 0;
            qmHomeUI.focusIndex = Math.min(dockLen - 1, idx);
        } else if (dy > 0 && appsLen > 0) {
            qmHomeUI.focusZone = 2;
            qmHomeUI.focusIndex = 0;
            qmHomeUI.gridRowOffset = 0;
        }
    } else if (z === 2) {
        if (appsLen <= 0) {
            qmHomeUI.focusZone = 0;
            qmHomeUI.focusIndex = Math.min(dockLen - 1, 5);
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
                qmHomeUI.focusZone = 0;
                qmHomeUI.focusIndex = Math.min(dockLen - 1, 5);
                qmHomeUI.gridRowOffset = 0;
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
            return;
        }
        if (item.appId) qmLaunchApp(item.appId);
    } else if (z === 1) {
        if (i >= 0 && i < 4) {
            qmSelectInput(i);
        } else if (i === 4) {
            qmSetBt("lg", !qmLgOn);
        } else if (i === 5) {
            qmSetBt("haylou", !qmHaylouOn);
        } else if (i === 6) {
            qmToggleVpn();
        }
    } else if (z === 2) {
        var app = qmApps[i];
        if (!app || !app.id) return;
        qmLaunchApp(app.id);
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
                if (qmHomeOnly && qmFgApp === QM_LG_HOME_ID) {
                    qmHomeUI.runningPanelOpen = false;
                    qmHomeUI.focusZone = 0;
                    qmHomeUI.focusIndex = 0;
                    qmHomeUI.gridRowOffset = 0;
                    qmRefreshAll();
                    qmRefreshApps();
                    qmRefreshNetwork();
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
                    var dir = key === Qt.Key_Up ? -1 : 1;
                    qmUI.focusRow = (qmUI.focusRow + dir + QM_ROW_COUNT) % QM_ROW_COUNT;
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
                if (pressed && !autoRepeat) {
                    qmSwallowKey = key;
                    if (qmUI.bumpIdle) qmUI.bumpIdle();
                    qmActivateRow(qmUI.focusRow);
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.NextPolicy;
        }

        // Home Screen is open (Quick Menu is closed)
        if (qmHomeUI && qmHomeUI.runningPanelOpen) {
            if (isBack) {
                if (pressed) {
                    qmSwallowKey = key;
                    qmHomeUI.runningPanelOpen = false;
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.NextPolicy;
        }
        if (isBack) {
            if (pressed) {
                qmSwallowKey = key;
                if (qmHomeUI && qmHomeUI.focusZone === 2) {
                    qmHomeUI.focusZone = 0;
                    qmHomeUI.focusIndex = 5;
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
