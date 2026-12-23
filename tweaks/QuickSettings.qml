/* Redirects webOS 6.5 Settings button (com.webos.app.quicksettings QML overlay) straight to Quick Menu (com.palm.app.settings).
   Bind-mounted over /usr/lib/qml/QuickSettings/QuickSettings.qml; nothing in LG's firmware is modified. */
import QtQuick 2.12
import WebOSServices 1.0
import SystemUIComponent 1.0

StarfishSystemUIWindow {
    id: root

    Service {
        id: launcher
        appId: "com.webos.app.quicksettings"
        service: "com.webos.applicationManager"
        method: "launch"
    }

    Connections {
        target: root.lifeCycleStatus
        onLaunch: {
            if (payload.reason !== "preload") {
                launcher.callService({ "id": "com.palm.app.settings", "params": { "from": "settingsButton" } });
            }
        }
        onClose: {
            if (payload.reason === "powerSuspend") {
                root.exit();
            }
        }
    }
}
