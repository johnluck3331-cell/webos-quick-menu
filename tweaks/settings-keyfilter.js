/* webOS 6.5 (75NANO913PA) Settings button key filter for surface-manager.
   Short-press Settings -> Quick Menu (io.github.johnluck3331.quickmenu.menu) open/instant close.
   Long-press Settings (>= 600ms or Qt.Key_Option) -> stock LG Settings (com.palm.app.settings).
   Also guarantees immediate compositor focus restoration to the underlying fullscreen app (e.g. YouTube) after Quick Menu closes.
   Plain ES5 for Qt5 QML key filter engine; registered via com.webos.surfacemanager.keyFilters. */

var QM_APP_ID = "io.github.johnluck3331.quickmenu.menu";
var QM_LG_SETTINGS_ID = "com.palm.app.settings";
var QM_LONG_PRESS_MS = 600;
var qmLongTimerId = 0;
var qmLongFired = false;
var qmWasOpen = false;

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

function qmIsOverlayOpen(appId) {
    try {
        if (typeof overlayView !== "undefined" && overlayView && overlayView.visible && overlayView.appId === appId) return true;
    } catch (e) {}
    try {
        if (typeof global !== "undefined" && global && global.isForegroundApp && global.isForegroundApp(appId)) return true;
    } catch (e) {}
    return false;
}

function qmRestoreFullscreenFocus() {
    try {
        if (typeof overlayView !== "undefined" && overlayView && overlayView.visible) return;
        if (typeof homeView !== "undefined" && homeView && homeView.visible) return;
        if (typeof views !== "undefined" && views && views.fullscreen) {
            if (!views.fullscreen.activeFocus) views.fullscreen.forceActiveFocus();
            if (views.fullscreen.currentItem && views.fullscreen.currentItem.takeFocus) {
                views.fullscreen.currentItem.takeFocus();
            }
        }
    } catch (e) {}
}

function qmCloseQuickMenuNow() {
    qmWasOpen = false;
    try {
        if (typeof overlayView !== "undefined" && overlayView && overlayView.close) overlayView.close();
    } catch (e) {}
    try { applicationManager.close(QM_APP_ID); } catch (e) {}
    qmRestoreFullscreenFocus();
    try {
        if (typeof genericTimer !== "undefined" && genericTimer && genericTimer.set) {
            genericTimer.set(80, qmRestoreFullscreenFocus);
        }
    } catch (e) {}
}

function qmOpenLgSettings() {
    if (qmIsOverlayOpen(QM_APP_ID)) qmCloseQuickMenuNow();
    try {
        if (qmIsOverlayOpen(QM_LG_SETTINGS_ID)) {
            applicationManager.close(QM_LG_SETTINGS_ID);
        } else {
            applicationManager.launch(QM_LG_SETTINGS_ID);
            if (typeof homeView !== "undefined" && homeView && homeView.close) homeView.close();
        }
    } catch (e) {
        console.warn("quick-menu keyfilter: lg settings launch failed: " + e);
    }
}

function qmToggleQuickMenu() {
    if (qmIsOverlayOpen(QM_APP_ID)) {
        qmCloseQuickMenuNow();
        return;
    }
    try {
        if (qmIsOverlayOpen(QM_LG_SETTINGS_ID)) applicationManager.close(QM_LG_SETTINGS_ID);
    } catch (e) {}
    try {
        qmWasOpen = true;
        applicationManager.launch(QM_APP_ID, JSON.stringify({ "from": "settingsButton" }));
    } catch (e) {
        qmWasOpen = false;
        console.warn("quick-menu keyfilter: launch failed: " + e);
    }
}

function handleQuickMenuSettingsKey(key, pressed, autoRepeat) {
    try {
        // After Quick Menu closes (e.g., via Back or pointer click), ensure the first key reaches the fullscreen app (YouTube, etc.) immediately.
        if (qmWasOpen && !qmIsOverlayOpen(QM_APP_ID)) {
            qmWasOpen = false;
            qmRestoreFullscreenFocus();
        }

        var isSettings = (typeof WebOS !== "undefined" && (key === WebOS.Key_webOS_Settings || key === WebOS.Key_webOS_LocalSettings));
        var isOption = (typeof Qt !== "undefined" && key === Qt.Key_Option);

        if (isOption) {
            qmCancelLongTimer();
            qmLongFired = false;
            if (pressed && qmIsOverlayOpen(QM_APP_ID)) qmCloseQuickMenuNow();
            return KeyPolicy.NextPolicy;
        }

        if (!isSettings) return KeyPolicy.NextPolicy;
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
        qmToggleQuickMenu();
        return KeyPolicy.Accepted;
    } catch (e) {
        console.warn("quick-menu keyfilter: " + e);
        return KeyPolicy.NextPolicy;
    }
}
