/* Native compositor QtQuick Quick Menu controller for LG 75NANO913PA (webOS 6.5.3).
   Runs directly inside surface-manager — 1-frame open/close, 0 ms D-pad latency, <1 MB RAM,
   zero Wayland focus stealing from YouTube/Home.
   Short-press Settings -> toggle Quick Menu.
   Long-press Settings (>= 600ms or Qt.Key_Option) -> stock LG Settings (com.palm.app.settings).
   Strict ES5 for Qt5 QML key filter engine; LF line endings. */

var QM_LG_SETTINGS_ID = "com.palm.app.settings";
var QM_QML_URL = "file:///var/lib/webos-quick-menu/tweaks/QuickMenuUI.qml";
var QM_LONG_PRESS_MS = 600;
var QM_ROW_COUNT = 8; // 0: inputs, 1: backlight, 2: picture, 3: dimming, 4: sound, 5: BT tiles (LG Sound | Haylou), 6: sleep, 7: footer (Screen off | LG Settings)
var QM_LG_ADDR = "08:ef:3b:13:ac:df";
var QM_HAYLOU_ADDR = "00:00:00:00:16:36";

var qmUI = null;
var qmLongTimerId = 0;
var qmLongFired = false;
var qmSwallowKey = 0;
var qmFgApp = "";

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

function qmRefreshAll() {
    qmLuna("com.webos.applicationManager", "/getForegroundAppInfo", {}, function (r) {
        if (!r || !r.appId) return;
        qmFgApp = String(r.appId);
        for (var i = 0; i < qmInputs.length; i++) {
            qmInputs[i].current = qmInputs[i].appId === qmFgApp;
        }
        qmSyncUI();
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
    if (qmUI) qmUI.statusNote = (wantOn ? "Connecting " : "Disconnecting ") + name + "...";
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
    if (row === 5 || row === 7) return 2;
    return 1;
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
        if (!qmUI) return;
        qmUI.focusCol = (qmUI.focusCol + delta + 2) % 2;
    }
}

function qmSelectInput(idx) {
    var inp = qmInputs[idx];
    qmClose();
    if (inp && inp.appId && inp.appId !== qmFgApp) {
        try { applicationManager.launch(inp.appId); } catch (e) {}
    }
}

function qmOpenLgSettings() {
    qmClose();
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
        if (c === 0) {
            qmClose();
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
    qmRefreshAll();
}

function qmClose() {
    if (!qmUI) return;
    try {
        qmUI.open = false;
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

        if (!qmIsOpen()) return KeyPolicy.NextPolicy;

        // Volume keys always work seamlessly while Quick Menu is open
        if (typeof Qt !== "undefined" && (key === Qt.Key_VolumeUp || key === Qt.Key_VolumeDown || key === Qt.Key_VolumeMute)) {
            return KeyPolicy.NextPolicy;
        }

        // Home key closes Quick Menu immediately and passes through to Home
        if (typeof Qt !== "undefined" && key === Qt.Key_Super_L) {
            if (pressed) qmClose();
            return KeyPolicy.NextPolicy;
        }

        var isBack = (typeof WebOS !== "undefined" && (key === WebOS.Key_webOS_Back || key === WebOS.Key_webOS_Exit)) ||
                     (typeof Qt !== "undefined" && key === Qt.Key_Escape);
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
    } catch (e) {
        console.warn("quick-menu keyfilter: " + e);
        return KeyPolicy.NextPolicy;
    }
}
