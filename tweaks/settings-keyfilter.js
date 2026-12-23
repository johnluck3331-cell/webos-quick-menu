/* Native compositor QtQuick Quick Menu controller for LG 75NANO913PA (webOS 6.5.3).
   Runs directly inside surface-manager — 1-frame open/close, 0 ms D-pad latency, <1 MB RAM,
   zero Wayland focus stealing from YouTube/Home.
   Short-press Settings -> toggle Quick Menu.
   Long-press Settings (>= 600ms or Qt.Key_Option) -> stock LG Settings (com.palm.app.settings).
   Strict ES5 for Qt5 QML key filter engine; LF line endings. */

var QM_LG_SETTINGS_ID = "com.palm.app.settings";
var QM_LG_HOME_ID = "com.webos.app.home";
var QM_CFG_HOME_ONLY = "quickmenu.homeOnly";
var QM_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/QuickMenuUI.qml";
var QM_HOME_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/HomeScreenUI.qml";
var QM_LONG_PRESS_MS = 600;
var QM_HOME_COLS = 6;
var QM_ROW_COUNT = 9; // 0: inputs, 1: backlight, 2: picture, 3: dimming, 4: sound, 5: BT tiles (LG Sound | Haylou), 6: sleep, 7: Obsidian Home default, 8: footer (Screen off | LG Settings)
var QM_LG_ADDR = "08:ef:3b:13:ac:df";
var QM_HAYLOU_ADDR = "00:00:00:00:16:36";

var qmUI = null;
var qmHomeUI = null;
var qmLongTimerId = 0;
var qmLongFired = false;
var qmHomeLongTimerId = 0;
var qmHomeLongFired = false;
var qmSwallowKey = 0;
var qmFgApp = "";
var qmApps = [];
var qmNetType = "";
var qmResumeAppId = "";
var qmResumeTitle = "";
var qmHomeOnly = false;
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

function qmOnConfigChanged(r) {
    try {
        var cfg = r && r.configs ? r.configs : null;
        if (!cfg || typeof cfg[QM_CFG_HOME_ONLY] !== "boolean") return;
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
            if (qmHomeOnly && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible()) {
                qmHomeOpen(true);
            }
        } else {
            qmAllowLgHomeOnce = false;
            if (qmHomeIsOpen()) qmHomeClose();
        }
        if (qmIsOpen()) qmSyncUI();
        else if (qmHomeIsOpen()) qmSyncHomeUI();
    } catch (e) {
        console.warn("quick-menu fg: " + e);
    }
}

function qmOnPowerChanged(r) {
    try {
        if (!r || !r.state) return;
        var prev = qmPowerState;
        qmPowerState = String(r.state);
        if (qmPowerState === "Active" && prev !== "Active" && qmHomeOnly && qmFgApp === QM_LG_HOME_ID && !qmAllowLgHomeOnce && !qmIsLgSettingsVisible()) {
            qmHomeOpen(true);
        }
    } catch (e) {
        console.warn("quick-menu power: " + e);
    }
}

function init() {
    qmLunaSub("com.webos.service.config", "/getConfigs", { configNames: [QM_CFG_HOME_ONLY], subscribe: true }, qmOnConfigChanged);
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

function qmFindApp(id) {
    for (var i = 0; i < qmApps.length; i++) {
        if (qmApps[i] && qmApps[i].id === id) return qmApps[i];
    }
    return null;
}

function qmBuildHeroItems() {
    var out = [];
    var used = {};
    var esfand = qmFindApp("com.esfand.webos");
    if (esfand) {
        out.push({
            id: esfand.id, appId: esfand.id, title: esfand.title || "Esfand",
            subtitle: "Movies & Series", badge: "Cinema", icon: esfand.icon,
            accent: "#263B82F6", isInput: false, isXbox: false, signal: false, running: esfand.id === qmFgApp
        });
        used[esfand.id] = true;
    }
    var tube = qmFindApp("com.tube2027.webos");
    if (tube) {
        out.push({
            id: tube.id, appId: tube.id, title: tube.title || "Tube 2027",
            subtitle: "Ad-Free YouTube", badge: "Video", icon: tube.icon,
            accent: "#26EF4444", isInput: false, isXbox: false, signal: false, running: tube.id === qmFgApp
        });
        used[tube.id] = true;
    }
    var xboxInp = null;
    for (var xi = 0; xi < qmInputs.length; xi++) {
        if (qmInputs[xi] && (qmInputs[xi].id === "HDMI_3" || /xbox/i.test(qmInputs[xi].label || ""))) {
            xboxInp = qmInputs[xi];
            break;
        }
    }
    if (xboxInp) {
        out.push({
            id: xboxInp.id, appId: xboxInp.appId, title: xboxInp.label || "Xbox",
            subtitle: xboxInp.signal ? "HDMI 3 · Signal Active" : "HDMI 3 · Console",
            badge: "4K 120Hz", icon: "", accent: "#2622C55E",
            isInput: true, isXbox: true, signal: !!xboxInp.signal, running: xboxInp.appId === qmFgApp
        });
    }
    var fourthPref = ["com.atube.webos", "netflix", "com.webos.app.mediadiscovery", "com.wolfwire.webos", "com.webos.app.browser"];
    for (var pi = 0; pi < fourthPref.length && out.length < 4; pi++) {
        var pref = qmFindApp(fourthPref[pi]);
        if (pref && !used[pref.id]) {
            out.push({
                id: pref.id, appId: pref.id, title: pref.title,
                subtitle: pref.id === "com.wolfwire.webos" ? "VPN Protection" : "Quick Launch",
                badge: pref.id === "com.webos.app.mediadiscovery" ? "Media" : "App",
                icon: pref.icon, accent: "#2660A5FA",
                isInput: false, isXbox: false, signal: false, running: pref.id === qmFgApp
            });
            used[pref.id] = true;
        }
    }
    for (var ai = 0; ai < qmApps.length && out.length < 4; ai++) {
        var a = qmApps[ai];
        if (a && !used[a.id]) {
            out.push({
                id: a.id, appId: a.id, title: a.title,
                subtitle: "Quick Launch", badge: "App", icon: a.icon,
                accent: "#2660A5FA", isInput: false, isXbox: false, signal: false, running: a.id === qmFgApp
            });
            used[a.id] = true;
        }
    }
    return out;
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
        qmHomeUI.greetingText = qmGreetingNow();
        qmHomeUI.resumeAppId = qmResumeAppId;
        qmHomeUI.resumeTitle = qmResumeTitle;
        qmHomeUI.networkType = qmNetType;
        qmHomeUI.lgSoundOn = qmLgOn;
        qmHomeUI.haylouOn = qmHaylouOn;
        qmHomeUI.inputs = qmInputs.slice();
        for (var i = 0; i < qmApps.length; i++) {
            qmApps[i].running = qmApps[i].id === qmFgApp;
        }
        qmHomeUI.apps = qmApps.slice();
        qmHomeUI.heroItems = qmBuildHeroItems();
        qmHomeUI.dimmed = qmIsOpen();
    } catch (e) {
        console.warn("quick-menu home sync: " + e);
        qmHomeUI = null;
    }
}

function qmSyncUI() {
    if (!qmUI) return;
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
        if (qmHomeIsOpen()) qmSyncHomeUI();
    } catch (e) {
        console.warn("quick-menu sync: " + e);
        qmUI = null;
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

function qmRefreshApps() {
    qmLuna("com.webos.applicationManager", "/listLaunchPoints", {}, function (r) {
        if (!r || !r.launchPoints) return;
        var priority = {
            "com.esfand.webos": 1,
            "com.tube2027.webos": 2,
            "com.atube.webos": 3,
            "com.wolfwire.webos": 4
        };
        var out = [];
        for (var i = 0; i < r.launchPoints.length; i++) {
            var a = r.launchPoints[i];
            if (!a || !a.id) continue;
            if (a.id === QM_LG_HOME_ID || a.id === "com.tvweb.home" || /^com\.webos\.app\.hdmi\d$/i.test(a.id)) continue;
            out.push({
                id: String(a.id),
                title: String(a.title || a.id),
                icon: String(a.largeIcon || a.icon || ""),
                bgColor: String(a.bgColor || ""),
                removable: !!a.removable,
                running: String(a.id) === qmFgApp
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
            genericTimer.set(1200, qmRefreshBt);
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
    if (row === 5 || row === 8) return 2;
    return 1;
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
        qmSetHomeOnly(delta > 0);
    } else if (row === 8) {
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
    }
}

function qmSelectInput(idx) {
    var inp = qmInputs[idx];
    qmClose();
    qmHomeClose();
    if (inp && inp.appId && inp.appId !== qmFgApp) {
        try { applicationManager.launch(inp.appId); } catch (e) {}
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
        qmSetHomeOnly(!qmHomeOnly);
    } else if (row === 8) {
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

function qmEnsureUI() {
    if (qmUI) return qmUI;
    try {
        var host = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume.parent : null;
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
        return !!(qmUI && qmUI.open);
    } catch (e) {
        qmUI = null;
        return false;
    }
}

function qmEnsureHomeUI() {
    if (qmHomeUI) return qmHomeUI;
    try {
        var host = typeof views !== "undefined" && views && views.starfishVolume ? views.starfishVolume.parent : null;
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
        qmHomeUI.callbacks = {
            onFocus: function (zone, idx) {
                if (!qmHomeUI) return;
                qmHomeUI.focusZone = zone;
                qmHomeUI.focusIndex = idx;
                if (zone === 2) {
                    var row = Math.floor(idx / QM_HOME_COLS);
                    if (row < qmHomeUI.gridRowOffset) qmHomeUI.gridRowOffset = row;
                    else if (row > qmHomeUI.gridRowOffset + 1) qmHomeUI.gridRowOffset = row - 1;
                }
            },
            onActivate: qmHomeActivate,
            onResume: function () { qmHomeClose(); },
            onOpenQuickMenu: qmOpen,
            onClose: qmHomeClose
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
    var heroes = qmHomeUI.heroItems || [];
    var heroLen = heroes.length;
    var appsLen = qmApps.length;

    if (z === 0) {
        if (dx !== 0 && heroLen > 0) {
            qmHomeUI.focusIndex = (idx + dx + heroLen) % heroLen;
        } else if (dy > 0) {
            qmHomeUI.focusZone = 1;
            qmHomeUI.focusIndex = Math.min(7, idx * 2);
        } else if (dy < 0 && appsLen > 0) {
            var lastRow = Math.floor((appsLen - 1) / QM_HOME_COLS);
            var col = Math.min(QM_HOME_COLS - 1, idx);
            qmHomeUI.focusZone = 2;
            qmHomeUI.focusIndex = Math.min(appsLen - 1, lastRow * QM_HOME_COLS + col);
            qmHomeUI.gridRowOffset = Math.max(0, lastRow - 1);
        }
    } else if (z === 1) {
        if (dx !== 0) {
            qmHomeUI.focusIndex = (idx + dx + 8) % 8;
        } else if (dy < 0) {
            if (heroLen > 0) {
                qmHomeUI.focusZone = 0;
                qmHomeUI.focusIndex = Math.min(heroLen - 1, Math.floor(idx / 2));
            }
        } else if (dy > 0 && appsLen > 0) {
            var targetCol = Math.min(QM_HOME_COLS - 1, Math.floor(idx * QM_HOME_COLS / 8));
            var topRow = Math.max(0, qmHomeUI.gridRowOffset);
            qmHomeUI.focusZone = 2;
            qmHomeUI.focusIndex = Math.min(appsLen - 1, topRow * QM_HOME_COLS + targetCol);
        }
    } else if (z === 2) {
        if (appsLen <= 0) {
            qmHomeUI.focusZone = 1;
            qmHomeUI.focusIndex = 0;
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
                else if (nr > qmHomeUI.gridRowOffset + 1) qmHomeUI.gridRowOffset = nr - 1;
            }
        } else if (dy < 0) {
            if (row === 0) {
                qmHomeUI.focusZone = 1;
                qmHomeUI.focusIndex = Math.min(7, Math.floor(c * 8 / QM_HOME_COLS));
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
                if (downRow > qmHomeUI.gridRowOffset + 1) qmHomeUI.gridRowOffset = downRow - 1;
            }
        }
    }
}

function qmHomeActivate(zone, idx) {
    if (!qmHomeUI) return;
    var z = (zone !== undefined) ? zone : qmHomeUI.focusZone;
    var i = (idx !== undefined) ? idx : qmHomeUI.focusIndex;

    if (z === 0) {
        var heroes = qmHomeUI.heroItems || [];
        var h = heroes[i];
        if (!h || !h.appId) return;
        qmHomeClose();
        if (h.appId !== qmFgApp) {
            try { applicationManager.launch(h.appId); } catch (e) {}
        }
    } else if (z === 1) {
        if (i >= 0 && i < 4) {
            qmSelectInput(i);
        } else if (i === 4) {
            qmSetBt("lg", !qmLgOn);
        } else if (i === 5) {
            qmSetBt("haylou", !qmHaylouOn);
        } else if (i === 6) {
            qmOpen();
        } else if (i === 7) {
            qmClose();
            qmHomeClose();
            if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
                genericTimer.set(350, function () {
                    qmLuna("com.webos.service.tvpower", "/power/turnOffScreen", { standbyMode: "active" });
                });
            } else {
                qmLuna("com.webos.service.tvpower", "/power/turnOffScreen", { standbyMode: "active" });
            }
        }
    } else if (z === 2) {
        var app = qmApps[i];
        if (!app || !app.id) return;
        qmHomeClose();
        if (app.id !== qmFgApp) {
            try { applicationManager.launch(app.id); } catch (e) {}
        }
    }
}

function qmOpen() {
    var ui = qmEnsureUI();
    if (!ui) {
        // Fallback: if QML failed to load, never leave the user without settings
        qmOpenLgSettings();
        return;
    }
    ui.focusRow = 1; // Start directly on Backlight for 1-press D-pad control
    ui.focusCol = 0;
    qmSyncUI();
    ui.open = true;
    if (qmHomeUI) { try { qmHomeUI.dimmed = true; } catch (e) {} }
    qmRefreshAll();
}

function qmClose() {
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
        if (!qmOpenNow && !homeOpenNow) return KeyPolicy.NextPolicy;

        // Volume keys always work seamlessly while Quick Menu or Home Screen is open
        if (typeof Qt !== "undefined" && (key === Qt.Key_VolumeUp || key === Qt.Key_VolumeDown || key === Qt.Key_VolumeMute)) {
            return KeyPolicy.NextPolicy;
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
                    if (qmUI.bumpIdle) qmUI.bumpIdle();
                    qmActivateRow(qmUI.focusRow);
                }
                return KeyPolicy.Accepted;
            }
            return KeyPolicy.NextPolicy;
        }

        // Home Screen is open (Quick Menu is closed)
        if (isBack) {
            if (pressed) {
                qmSwallowKey = key;
                if (!(qmHomeOnly && qmFgApp === QM_LG_HOME_ID)) {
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
            if (pressed && !autoRepeat) qmHomeActivate();
            return KeyPolicy.Accepted;
        }

        return KeyPolicy.NextPolicy;
    } catch (e) {
        console.warn("quick-menu keyfilter: " + e);
        return KeyPolicy.NextPolicy;
    }
}
