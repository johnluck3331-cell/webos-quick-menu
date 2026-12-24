import QtQuick 2.4

Item {
    id: qmHome
    objectName: "quickMenuHomeOverlay"
    anchors.fill: parent
    z: 0

    property real s: width > 0 ? width / 1920 : 1
    property string family: "LG Smart UI"
    property bool open: false
    property bool instantOff: false
    property bool dimmed: false
    property bool launching: false
    property string launchingAppId: ""
    property bool drawerOpen: false
    property bool runningPanelOpen: false
    property var runningApps: []
    property bool rebootArmed: false
    property var callbacks: ({})

    property string clockText: ""
    property string dateText: ""
    property string resumeAppId: ""
    property string resumeTitle: ""
    property string networkType: ""
    property string wallpaperUrl: ""
    property bool wallpaperDimOn: false
    property bool lgSoundOn: false
    property bool haylouOn: false
    property bool defaultHomeOn: false
    property string vpnState: "disconnected"
    property string vpnCountry: ""
    property string vpnCountryCode: ""
    property string vpnIp: ""
    property string vpnQuota: ""
    property string vpnLocation: ""

    property var inputs: [
        { id: "HDMI_1", appId: "com.webos.app.hdmi1", label: "HDMI 1", signal: false, current: false },
        { id: "HDMI_2", appId: "com.webos.app.hdmi2", label: "HDMI 2", signal: false, current: false },
        { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "Xbox", signal: false, current: false },
        { id: "HDMI_4", appId: "com.webos.app.hdmi4", label: "HDMI 4", signal: false, current: false }
    ]
    property var dockItems: []
    property var apps: []

    property int focusZone: 0 // 0: floating dock, 1: inputs & audio strip, 2: all apps drawer
    property int focusIndex: 0
    property int gridRowOffset: 0
    property string statusNote: ""

    // Obsidian Glass 2027 palette (strict QtQuick 2.4 #AARRGGBB)
    readonly property color colText: "#F5F8FD"
    readonly property color colMuted: "#95A3BA"
    readonly property color colSubtle: "#5C6B84"
    readonly property color colFocusBorder: "#EAF2FF"
    readonly property color colAccent: "#63ACFF"
    readonly property color colAccentSoft: "#80C0FF"
    readonly property color colSignal: "#34D399"
    readonly property color colXbox: "#4ADE80"

    readonly property var activeDockItem: {
        if (dockItems && dockItems.length > 0) {
            var idx = (focusZone === 0 && focusIndex >= 0 && focusIndex < dockItems.length) ? focusIndex : lastDockIdx
            if (idx >= 0 && idx < dockItems.length) return dockItems[idx]
            return dockItems[0]
        }
        return null
    }
    property int lastDockIdx: 0

    onFocusIndexChanged: {
        if (focusZone === 0 && dockItems && focusIndex >= 0 && focusIndex < dockItems.length) {
            lastDockIdx = focusIndex
        }
    }
    onFocusZoneChanged: {
        drawerOpen = (focusZone === 2)
    }

    readonly property color stageGlow: (activeDockItem && activeDockItem.glow) ? activeDockItem.glow : "#2A3B82F6"
    readonly property color stageTint: (activeDockItem && activeDockItem.tint) ? activeDockItem.tint : "#80C0FF"
    readonly property string xboxLogoUrl: "file:///var/lib/webos-quick-menu/tweaks/assets/xbox-logo.png"
    readonly property bool hasWallpaper: wallpaperUrl.length > 0 && wpImage.status === Image.Ready

    visible: opacity > 0
    enabled: open || launching
    opacity: (open || launching) ? 1 : 0
    Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 120; easing.type: Easing.OutCubic } }

    onOpenChanged: {
        if (!open) {
            noteTimer.stop()
            rebootArmTimer.stop()
            rebootArmed = false
            runningPanelOpen = false
            statusNote = ""
            if (!launching) drawerOpen = false
        }
    }

    onRunningPanelOpenChanged: {
        if (!runningPanelOpen) {
            rebootArmTimer.stop()
            rebootArmed = false
        }
    }

    onStatusNoteChanged: {
        if (statusNote && statusNote.length > 0) noteTimer.restart()
        else noteTimer.stop()
    }

    function iconUrl(p) {
        if (!p) return ""
        return p.indexOf("://") >= 0 ? p : ("file://" + p)
    }

    function initialOf(title) {
        if (!title) return "?"
        return String(title).charAt(0).toUpperCase()
    }

    function cb(name, a, b, c) {
        if (!callbacks || !callbacks[name]) return
        if (c !== undefined) callbacks[name](a, b, c)
        else if (b !== undefined) callbacks[name](a, b)
        else if (a !== undefined) callbacks[name](a)
        else callbacks[name]()
    }

    Timer {
        id: noteTimer
        interval: 2200
        repeat: false
        onTriggered: qmHome.statusNote = ""
    }

    Timer {
        id: rebootArmTimer
        interval: 4000
        repeat: false
        onTriggered: qmHome.rebootArmed = false
    }

    // Minimalist vector glyph renderer (static, GPU-cached, zero runtime cost)
    Component {
        id: homeGlyphComp
        Canvas {
            property string glyph: ""
            property color iconColor: qmHome.colMuted
            antialiasing: true
            onIconColorChanged: requestPaint()
            onGlyphChanged: requestPaint()
            onWidthChanged: if (width > 0) requestPaint()

            onPaint: {
                var ctx = getContext("2d")
                var w = width
                var h = height
                if (w <= 0 || h <= 0) return
                ctx.clearRect(0, 0, w, h)

                var lw = Math.max(1.6, w * 0.085)
                ctx.strokeStyle = iconColor.toString()
                ctx.fillStyle = iconColor.toString()
                ctx.lineWidth = lw
                ctx.lineCap = "round"
                ctx.lineJoin = "round"

                function rrect(x, y, rw, rh, r) {
                    ctx.beginPath()
                    ctx.moveTo(x + r, y)
                    ctx.lineTo(x + rw - r, y)
                    ctx.quadraticCurveTo(x + rw, y, x + rw, y + r)
                    ctx.lineTo(x + rw, y + rh - r)
                    ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh)
                    ctx.lineTo(x + r, y + rh)
                    ctx.quadraticCurveTo(x, y + rh, x, y + rh - r)
                    ctx.lineTo(x, y + r)
                    ctx.quadraticCurveTo(x, y, x + r, y)
                    ctx.closePath()
                }

                var cx = w * 0.5
                var cy = h * 0.5
                var g = glyph

                if (g === "hdmi") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.16, h * 0.30)
                    ctx.lineTo(w * 0.84, h * 0.30)
                    ctx.lineTo(w * 0.84, h * 0.54)
                    ctx.lineTo(w * 0.71, h * 0.72)
                    ctx.lineTo(w * 0.29, h * 0.72)
                    ctx.lineTo(w * 0.16, h * 0.54)
                    ctx.closePath()
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.32, h * 0.50)
                    ctx.lineTo(w * 0.68, h * 0.50)
                    ctx.stroke()
                } else if (g === "xbox") {
                    ctx.beginPath()
                    ctx.arc(cx, cy, w * 0.36, 0, Math.PI * 2)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.27, h * 0.28)
                    ctx.quadraticCurveTo(w * 0.50, h * 0.48, w * 0.73, h * 0.72)
                    ctx.moveTo(w * 0.73, h * 0.28)
                    ctx.quadraticCurveTo(w * 0.50, h * 0.48, w * 0.27, h * 0.72)
                    ctx.stroke()
                } else if (g === "apps") {
                    var sz = w * 0.24
                    var r = w * 0.06
                    rrect(w * 0.20, h * 0.20, sz, sz, r); ctx.stroke()
                    rrect(w * 0.56, h * 0.20, sz, sz, r); ctx.stroke()
                    rrect(w * 0.20, h * 0.56, sz, sz, r); ctx.stroke()
                    rrect(w * 0.56, h * 0.56, sz, sz, r); ctx.fill()
                } else if (g === "soundbar") {
                    rrect(w * 0.10, h * 0.36, w * 0.80, h * 0.28, w * 0.09)
                    ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.29, cy, w * 0.06, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.50, cy, w * 0.06, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.71, cy, w * 0.06, 0, Math.PI * 2); ctx.fill()
                } else if (g === "earbuds") {
                    ctx.beginPath(); ctx.arc(w * 0.33, h * 0.36, w * 0.14, 0, Math.PI * 2); ctx.stroke()
                    ctx.beginPath(); ctx.moveTo(w * 0.37, h * 0.50); ctx.lineTo(w * 0.37, h * 0.76); ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.67, h * 0.36, w * 0.14, 0, Math.PI * 2); ctx.stroke()
                    ctx.beginPath(); ctx.moveTo(w * 0.63, h * 0.50); ctx.lineTo(w * 0.63, h * 0.76); ctx.stroke()
                } else if (g === "wifi") {
                    ctx.beginPath(); ctx.arc(cx, h * 0.72, w * 0.07, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(cx, h * 0.72, w * 0.22, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke()
                    ctx.beginPath(); ctx.arc(cx, h * 0.72, w * 0.38, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke()
                } else if (g === "lan") {
                    rrect(w * 0.20, h * 0.22, w * 0.60, h * 0.54, w * 0.08)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.36, h * 0.46); ctx.lineTo(w * 0.36, h * 0.60)
                    ctx.moveTo(w * 0.50, h * 0.46); ctx.lineTo(w * 0.50, h * 0.60)
                    ctx.moveTo(w * 0.64, h * 0.46); ctx.lineTo(w * 0.64, h * 0.60)
                    ctx.stroke()
                } else if (g === "settings") {
                    ctx.beginPath(); ctx.arc(cx, cy, w * 0.15, 0, Math.PI * 2); ctx.stroke()
                    ctx.beginPath(); ctx.arc(cx, cy, w * 0.29, 0, Math.PI * 2); ctx.stroke()
                    for (var t = 0; t < 8; t++) {
                        var a = t * Math.PI / 4
                        ctx.beginPath()
                        ctx.moveTo(cx + Math.cos(a) * w * 0.29, cy + Math.sin(a) * h * 0.29)
                        ctx.lineTo(cx + Math.cos(a) * w * 0.41, cy + Math.sin(a) * h * 0.41)
                        ctx.stroke()
                    }
                } else if (g === "back") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.62, h * 0.24)
                    ctx.lineTo(w * 0.34, h * 0.50)
                    ctx.lineTo(w * 0.62, h * 0.76)
                    ctx.stroke()
                } else if (g === "shield") {
                    ctx.beginPath()
                    ctx.moveTo(cx, h * 0.14)
                    ctx.lineTo(w * 0.82, h * 0.27)
                    ctx.lineTo(w * 0.80, h * 0.53)
                    ctx.quadraticCurveTo(w * 0.76, h * 0.76, cx, h * 0.88)
                    ctx.quadraticCurveTo(w * 0.24, h * 0.76, w * 0.20, h * 0.53)
                    ctx.lineTo(w * 0.18, h * 0.27)
                    ctx.closePath()
                    ctx.stroke()
                } else if (g === "home") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.16, h * 0.50)
                    ctx.lineTo(cx, h * 0.20)
                    ctx.lineTo(w * 0.84, h * 0.50)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.25, h * 0.47)
                    ctx.lineTo(w * 0.25, h * 0.80)
                    ctx.lineTo(w * 0.75, h * 0.80)
                    ctx.lineTo(w * 0.75, h * 0.47)
                    ctx.stroke()
                } else if (g === "layers") {
                    ctx.beginPath()
                    ctx.moveTo(cx, h * 0.18)
                    ctx.lineTo(w * 0.84, h * 0.36)
                    ctx.lineTo(cx, h * 0.54)
                    ctx.lineTo(w * 0.16, h * 0.36)
                    ctx.closePath()
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.18, h * 0.54)
                    ctx.lineTo(cx, h * 0.70)
                    ctx.lineTo(w * 0.82, h * 0.54)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.18, h * 0.70)
                    ctx.lineTo(cx, h * 0.86)
                    ctx.lineTo(w * 0.82, h * 0.70)
                    ctx.stroke()
                } else if (g === "power") {
                    ctx.beginPath()
                    ctx.arc(cx, cy + h * 0.04, w * 0.32, -Math.PI * 0.26, Math.PI * 1.26)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(cx, h * 0.16)
                    ctx.lineTo(cx, h * 0.48)
                    ctx.stroke()
                }
            }
        }
    }

    // ─── Layer 0: Deep Obsidian Base + Lightweight Wallpaper Engine (0 blur shaders, max 1 decoded image) ───
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0.0; color: "#FC070A10" }
            GradientStop { position: 0.55; color: "#FD090E18" }
            GradientStop { position: 1.0; color: "#FF05070B" }
        }

        // Single async uncached wallpaper layer (cache:false frees previous texture immediately)
        Image {
            id: wpImage
            anchors.fill: parent
            visible: qmHome.hasWallpaper
            source: qmHome.wallpaperUrl
            fillMode: Image.PreserveAspectCrop
            asynchronous: true
            cache: false
            smooth: true
            sourceSize.width: 1920
            sourceSize.height: 1080
        }

        // Readability left-to-right scrim (optional, off by default via wallpaperDimOn)
        Rectangle {
            anchors.top: parent.top
            anchors.bottom: parent.bottom
            anchors.left: parent.left
            width: parent.width * 0.72
            visible: qmHome.hasWallpaper && qmHome.wallpaperDimOn
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#D605080F" }
                GradientStop { position: 0.45; color: "#80060911" }
                GradientStop { position: 1.0; color: "#00060911" }
            }
        }

        // Readability bottom vignette (optional, off by default via wallpaperDimOn)
        Rectangle {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            height: parent.height * 0.56
            visible: qmHome.hasWallpaper && qmHome.wallpaperDimOn
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#00050810" }
                GradientStop { position: 0.52; color: "#78050810" }
                GradientStop { position: 1.0; color: "#DD04060B" }
            }
        }

        // Readability top vignette (optional, off by default via wallpaperDimOn)
        Rectangle {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            height: parent.height * 0.22
            visible: qmHome.hasWallpaper && qmHome.wallpaperDimOn
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#9004060B" }
                GradientStop { position: 1.0; color: "#0004060B" }
            }
        }

        // Dynamic top-left spotlight wash tinted by active dock tile (off on raw wallpaper unless dimmed)
        Rectangle {
            anchors.top: parent.top
            anchors.left: parent.left
            width: parent.width * 0.76
            height: parent.height * 0.68
            opacity: qmHome.hasWallpaper ? (qmHome.wallpaperDimOn ? 0.42 : 0.0) : 1.0
            Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 160 } }
            gradient: Gradient {
                GradientStop {
                    position: 0.0
                    color: qmHome.stageGlow
                }
                GradientStop {
                    position: 1.0
                    color: "#00070A10"
                }
            }
        }

        // Subtle cool horizon glaze on the top-right (Obsidian mode only)
        Rectangle {
            anchors.top: parent.top
            anchors.right: parent.right
            width: parent.width * 0.45
            height: parent.height * 0.40
            visible: !qmHome.hasWallpaper
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#1280B8FF" }
                GradientStop { position: 1.0; color: "#00070A10" }
            }
        }

        // Full-screen input shield — absorbs stray clicks/releases even during app launch
        MouseArea {
            anchors.fill: parent
            enabled: (qmHome.open || qmHome.launching) && !qmHome.dimmed
        }
    }

    // ─── Layer 1: Quiet Minimal Top Bar ───
    Item {
        x: 84 * qmHome.s
        y: 46 * qmHome.s
        width: 1752 * qmHome.s
        height: 58 * qmHome.s
        opacity: qmHome.drawerOpen ? 0.35 : 1
        Behavior on opacity { NumberAnimation { duration: 130 } }

        Row {
            anchors.left: parent.left
            anchors.verticalCenter: parent.verticalCenter
            spacing: 20 * qmHome.s

            Text {
                anchors.verticalCenter: parent.verticalCenter
                text: qmHome.clockText
                color: qmHome.colText
                style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                styleColor: "#99000000"
                font.family: qmHome.family
                font.pixelSize: 42 * qmHome.s
                font.weight: Font.Light
            }

            Rectangle {
                anchors.verticalCenter: parent.verticalCenter
                width: 1
                height: 26 * qmHome.s
                color: "#2C3950"
            }

            Text {
                anchors.verticalCenter: parent.verticalCenter
                text: qmHome.dateText
                color: qmHome.colMuted
                style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                styleColor: "#99000000"
                font.family: qmHome.family
                font.pixelSize: 18 * qmHome.s
                font.weight: Font.Normal
            }
        }

        Row {
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            spacing: 12 * qmHome.s

            // Resume active app pill
            Rectangle {
                visible: qmHome.resumeTitle.length > 0
                height: 40 * qmHome.s
                width: resumeRow.width + 28 * qmHome.s
                radius: 20 * qmHome.s
                color: "#162626"
                border.width: Math.max(1, qmHome.s)
                border.color: "#2A6B5C"
                antialiasing: true

                Row {
                    id: resumeRow
                    anchors.centerIn: parent
                    spacing: 9 * qmHome.s
                    Rectangle {
                        width: 7 * qmHome.s; height: 7 * qmHome.s; radius: 3.5 * qmHome.s
                        color: qmHome.colSignal; anchors.verticalCenter: parent.verticalCenter; antialiasing: true
                    }
                    Text {
                        text: "Resume · " + qmHome.resumeTitle
                        color: "#E3FAF2"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onClicked: qmHome.cb("onResume")
                }
            }

            // Audio status pill
            Rectangle {
                height: 40 * qmHome.s
                width: audioRow.width + 26 * qmHome.s
                radius: 20 * qmHome.s
                color: (qmHome.lgSoundOn || qmHome.haylouOn) ? "#1A2E4D" : "#121826"
                border.width: Math.max(1, qmHome.s)
                border.color: (qmHome.lgSoundOn || qmHome.haylouOn) ? "#457EC7" : "#222E44"
                antialiasing: true

                Row {
                    id: audioRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Rectangle {
                        width: 7 * qmHome.s; height: 7 * qmHome.s; radius: 3.5 * qmHome.s
                        color: (qmHome.lgSoundOn || qmHome.haylouOn) ? qmHome.colAccentSoft : qmHome.colSubtle
                        anchors.verticalCenter: parent.verticalCenter; antialiasing: true
                    }
                    Text {
                        text: qmHome.lgSoundOn ? "LG MINI" : (qmHome.haylouOn ? "Haylou" : "TV Speaker")
                        color: (qmHome.lgSoundOn || qmHome.haylouOn) ? "#E0EEFF" : qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onClicked: qmHome.cb("onOpenQuickMenu")
                }
            }

            // Live WolfWire VPN status pill (clickable Connect / Disconnect)
            Rectangle {
                id: topVpnPill
                property bool isConnected: qmHome.vpnState === "connected"
                property bool isBusy: qmHome.vpnState === "connecting" || qmHome.vpnState === "reconnecting" || qmHome.vpnState === "disconnecting"
                height: 40 * qmHome.s
                width: vpnPillRow.width + 26 * qmHome.s
                radius: 20 * qmHome.s
                color: isConnected ? "#B50E2D23" : (isBusy ? "#B52E2410" : "#9A121826")
                border.width: Math.max(1, qmHome.s)
                border.color: isConnected ? "#34D399" : (isBusy ? "#D9A441" : "#243048")
                antialiasing: true
                Behavior on color { ColorAnimation { duration: 120 } }
                Behavior on border.color { ColorAnimation { duration: 120 } }

                Row {
                    id: vpnPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "shield"
                            item.iconColor = Qt.binding(function () {
                                if (topVpnPill.isConnected) return "#34D399"
                                if (topVpnPill.isBusy) return "#FBBF24"
                                return qmHome.colMuted
                            })
                        }
                    }
                    Text {
                        text: topVpnPill.isConnected
                            ? (qmHome.vpnCountry && qmHome.vpnCountry.length > 0
                                ? (qmHome.vpnCountryCode && qmHome.vpnCountryCode.length > 0 && qmHome.vpnCountry !== qmHome.vpnCountryCode
                                    ? qmHome.vpnCountryCode + " · " + qmHome.vpnCountry
                                    : qmHome.vpnCountry)
                                : "VPN On")
                            : (topVpnPill.isBusy ? (qmHome.vpnState === "disconnecting" ? "Stopping…" : "Connecting…") : "VPN Off")
                        color: topVpnPill.isConnected ? "#DDFBEF" : (topVpnPill.isBusy ? "#FDE68A" : qmHome.colMuted)
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onClicked: qmHome.cb("onToggleVpn")
                }
            }

            // Network micro-pill
            Rectangle {
                visible: qmHome.networkType.length > 0
                height: 40 * qmHome.s
                width: netRow.width + 24 * qmHome.s
                radius: 20 * qmHome.s
                color: "#121826"
                border.width: Math.max(1, qmHome.s)
                border.color: "#222E44"
                antialiasing: true

                Row {
                    id: netRow
                    anchors.centerIn: parent
                    spacing: 7 * qmHome.s
                    Loader {
                        width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = Qt.binding(function () { return qmHome.networkType === "LAN" ? "lan" : "wifi" })
                            item.iconColor = qmHome.colMuted
                        }
                    }
                    Text {
                        text: qmHome.networkType
                        color: qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }
            }

            // Running Apps & Reboot manager pill
            Rectangle {
                id: topRunningPill
                height: 40 * qmHome.s
                width: runPillRow.width + 26 * qmHome.s
                radius: 20 * qmHome.s
                color: qmHome.runningPanelOpen ? "#1B2E4D" : "#141D2E"
                border.width: Math.max(1, qmHome.s)
                border.color: qmHome.runningPanelOpen ? "#5EA8FF" : "#283650"
                antialiasing: true

                Row {
                    id: runPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "layers"
                            item.iconColor = Qt.binding(function () { return qmHome.runningPanelOpen ? "#8BC4FF" : "#D4E0F2" })
                        }
                    }
                    Text {
                        text: "Running"
                        color: "#D4E0F2"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onClicked: qmHome.cb("onOpenRunningPanel")
                }
            }

            // Settings gear button (opens Quick Menu)
            Rectangle {
                width: 40 * qmHome.s
                height: 40 * qmHome.s
                radius: 20 * qmHome.s
                color: "#141D2E"
                border.width: Math.max(1, qmHome.s)
                border.color: "#283650"
                antialiasing: true

                Loader {
                    anchors.centerIn: parent
                    width: 20 * qmHome.s; height: 20 * qmHome.s
                    sourceComponent: homeGlyphComp
                    onLoaded: {
                        item.glyph = "settings"
                        item.iconColor = "#D4E0F2"
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onClicked: qmHome.cb("onOpenQuickMenu")
                }
            }
        }
    }

    // ─── Layer 2: Open Ambient Spotlight Stage (Zero boxes, pure calm) ───
    Item {
        x: 96 * qmHome.s
        y: 210 * qmHome.s
        width: 1200 * qmHome.s
        height: 290 * qmHome.s
        opacity: qmHome.drawerOpen ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 120; easing.type: Easing.OutCubic } }

        Column {
            anchors.left: parent.left
            anchors.bottom: parent.bottom
            spacing: 14 * qmHome.s

            Row {
                spacing: 12 * qmHome.s

                Text {
                    text: qmHome.activeDockItem ? (qmHome.activeDockItem.eyebrow || "FEATURED") : "HOME"
                    color: qmHome.stageTint
                    style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                    styleColor: "#AA000000"
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.Bold
                    font.letterSpacing: 3.2 * qmHome.s
                    anchors.verticalCenter: parent.verticalCenter
                }

                Rectangle {
                    visible: !!(qmHome.activeDockItem && (qmHome.activeDockItem.running || qmHome.activeDockItem.signal))
                    height: 24 * qmHome.s
                    width: stageBadgeTxt.implicitWidth + 18 * qmHome.s
                    radius: 12 * qmHome.s
                    color: "#183329"
                    border.width: 1
                    border.color: "#2C7E5E"
                    anchors.verticalCenter: parent.verticalCenter
                    antialiasing: true

                    Text {
                        id: stageBadgeTxt
                        anchors.centerIn: parent
                        text: (qmHome.activeDockItem && qmHome.activeDockItem.running) ? "RUNNING" : "SIGNAL"
                        color: "#D9F7EA"
                        font.family: qmHome.family
                        font.pixelSize: 11 * qmHome.s
                        font.weight: Font.Bold
                        font.letterSpacing: 1.4 * qmHome.s
                    }
                }
            }

            Text {
                text: qmHome.activeDockItem ? (qmHome.activeDockItem.title || "") : ""
                color: qmHome.colText
                style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                styleColor: "#B0000000"
                font.family: qmHome.family
                font.pixelSize: 80 * qmHome.s
                font.weight: Font.DemiBold
            }

            Text {
                text: qmHome.activeDockItem ? (qmHome.activeDockItem.subtitle || "") : ""
                color: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? "#E2E8F2" : qmHome.colMuted
                style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                styleColor: "#AA000000"
                font.family: qmHome.family
                font.pixelSize: 25 * qmHome.s
                font.weight: Font.Normal
            }

            Item { width: 1; height: 6 * qmHome.s }

            Rectangle {
                height: 46 * qmHome.s
                width: openLabel.implicitWidth + 46 * qmHome.s
                radius: 23 * qmHome.s
                color: qmHome.launching ? "#1E3A63" : (qmHome.hasWallpaper ? "#B218253A" : "#1C2B42")
                border.width: Math.max(1, 1.5 * qmHome.s)
                border.color: qmHome.launching ? qmHome.colAccentSoft : (qmHome.hasWallpaper ? "#5282B8" : "#3C567D")
                antialiasing: true

                Text {
                    id: openLabel
                    anchors.centerIn: parent
                    text: qmHome.launching ? "Opening..." : ((qmHome.activeDockItem && qmHome.activeDockItem.isDrawer) ? "Browse Apps" : "Open")
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 17 * qmHome.s
                    font.weight: Font.DemiBold
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onClicked: {
                        if (qmHome.activeDockItem) {
                            qmHome.cb("onActivateItem", 0, qmHome.lastDockIdx, qmHome.activeDockItem.appId || qmHome.activeDockItem.id)
                        }
                    }
                }
            }
        }
    }

    // ─── Layer 3: Single Floating Glass Dock (Zone 0) ───
    Rectangle {
        id: dockShell
        x: 84 * qmHome.s
        y: 556 * qmHome.s
        width: 1752 * qmHome.s
        height: 242 * qmHome.s
        radius: 36 * qmHome.s
        color: qmHome.hasWallpaper ? "#B00A0F1A" : "#C40F1623"
        border.width: Math.max(1, qmHome.s)
        border.color: qmHome.hasWallpaper ? "#365072" : "#283750"
        antialiasing: true
        opacity: qmHome.drawerOpen ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 120; easing.type: Easing.OutCubic } }

        // Crisp 1px top glass rim inside shell
        Rectangle {
            anchors.top: parent.top
            anchors.topMargin: Math.max(1, qmHome.s)
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.leftMargin: 42 * qmHome.s
            anchors.rightMargin: 42 * qmHome.s
            height: 1
            color: qmHome.hasWallpaper ? "#38FFFFFF" : "#24FFFFFF"
        }

        Row {
            id: dockRow
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.leftMargin: 32 * qmHome.s
            anchors.rightMargin: 32 * qmHome.s
            anchors.topMargin: 28 * qmHome.s
            spacing: 28 * qmHome.s

            Repeater {
                model: qmHome.dockItems

                Item {
                    id: dockSlot
                    property bool isFocused: qmHome.focusZone === 0 && qmHome.focusIndex === index
                    property bool isLaunching: qmHome.launching && !!modelData.appId && qmHome.launchingAppId === modelData.appId
                    width: (dockRow.width - 5 * 28 * qmHome.s) / 6
                    height: 186 * qmHome.s
                    z: isFocused ? 10 : 1

                    // Soft GPU alpha halo (pure translucent rect)
                    Rectangle {
                        x: -6 * qmHome.s
                        y: -6 * qmHome.s
                        width: dockCard.width + 12 * qmHome.s
                        height: dockCard.height + 12 * qmHome.s
                        radius: 32 * qmHome.s
                        color: dockSlot.isLaunching ? "#4463ACFF" : "#247CC0FF"
                        opacity: (dockSlot.isFocused || dockSlot.isLaunching) ? 1 : 0
                        scale: (dockSlot.isFocused || dockSlot.isLaunching) ? 1.04 : 1.0
                        antialiasing: true
                        Behavior on opacity { NumberAnimation { duration: 100 } }
                        Behavior on scale { NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }
                    }

                    // Clean squircle tile (NO clip:true on scaled item, NO nested gradient)
                    Rectangle {
                        id: dockCard
                        width: parent.width
                        height: 148 * qmHome.s
                        radius: 26 * qmHome.s
                        scale: (dockSlot.isFocused || dockSlot.isLaunching) ? 1.04 : 1.0
                        color: modelData.tileBg ? modelData.tileBg : "#151D2C"
                        border.width: (dockSlot.isFocused || dockSlot.isLaunching) ? Math.max(2, 3 * qmHome.s) : Math.max(1, qmHome.s)
                        border.color: dockSlot.isLaunching ? qmHome.colAccentSoft : (dockSlot.isFocused ? qmHome.colFocusBorder : "#26344B")
                        antialiasing: true
                        Behavior on scale { NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }
                        Behavior on border.color { ColorAnimation { duration: 90 } }

                        // Live / Signal dot
                        Rectangle {
                            visible: !!(modelData.running || modelData.signal)
                            width: 9 * qmHome.s
                            height: 9 * qmHome.s
                            radius: 4.5 * qmHome.s
                            color: modelData.isXbox ? qmHome.colXbox : qmHome.colSignal
                            anchors.top: parent.top
                            anchors.topMargin: 14 * qmHome.s
                            anchors.right: parent.right
                            anchors.rightMargin: 14 * qmHome.s
                            antialiasing: true
                        }

                        // App icon (cleanly centered, NO inner box border)
                        Image {
                            id: dockImg
                            anchors.centerIn: parent
                            width: 104 * qmHome.s
                            height: 104 * qmHome.s
                            visible: !modelData.glyph && !!modelData.icon && status === Image.Ready
                            source: (!modelData.glyph && modelData.icon) ? qmHome.iconUrl(modelData.icon) : ""
                            fillMode: Image.PreserveAspectFit
                            asynchronous: true
                            smooth: true
                            sourceSize.width: 130
                            sourceSize.height: 130
                        }

                        // Official high-res white Xbox sphere logo
                        Image {
                            id: dockXboxImg
                            anchors.centerIn: parent
                            width: 84 * qmHome.s
                            height: 84 * qmHome.s
                            visible: !!modelData.isXbox && status === Image.Ready
                            source: modelData.isXbox ? qmHome.xboxLogoUrl : ""
                            fillMode: Image.PreserveAspectFit
                            asynchronous: true
                            smooth: true
                            sourceSize.width: 192
                            sourceSize.height: 192
                        }

                        // Vector glyph for All Apps (and fallback if Xbox image missing)
                        Loader {
                            visible: !!modelData.glyph && (!modelData.isXbox || dockXboxImg.status !== Image.Ready)
                            anchors.centerIn: parent
                            width: 56 * qmHome.s
                            height: 56 * qmHome.s
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = modelData.glyph || ""
                                item.iconColor = modelData.isXbox ? "#FFFFFF" : "#C8D8F0"
                            }
                        }

                        // Letter fallback only if image missing
                        Text {
                            visible: !modelData.glyph && dockImg.status !== Image.Ready
                            anchors.centerIn: parent
                            text: qmHome.initialOf(modelData.title)
                            color: qmHome.colText
                            font.family: qmHome.family
                            font.pixelSize: 44 * qmHome.s
                            font.weight: Font.Bold
                        }
                    }

                    // Crisp label below tile (tvOS style)
                    Text {
                        anchors.top: dockCard.bottom
                        anchors.topMargin: 14 * qmHome.s
                        anchors.horizontalCenter: parent.horizontalCenter
                        width: parent.width
                        horizontalAlignment: Text.AlignHCenter
                        elide: Text.ElideRight
                        text: dockSlot.isLaunching ? "Opening..." : (modelData.title || "")
                        color: (dockSlot.isFocused || dockSlot.isLaunching) ? qmHome.colText : qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 17 * qmHome.s
                        font.weight: dockSlot.isFocused ? Font.DemiBold : Font.Normal
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                        onEntered: qmHome.cb("onFocus", 0, index)
                        onClicked: qmHome.cb("onActivateItem", 0, index, modelData.appId || modelData.id)
                    }
                }
            }
        }
    }

    // ─── Layer 4: Minimal Centered Inputs & Audio Strip (Zone 1) ───
    Row {
        id: utilRow
        anchors.horizontalCenter: parent.horizontalCenter
        y: 848 * qmHome.s
        height: 66 * qmHome.s
        spacing: 14 * qmHome.s
        opacity: qmHome.drawerOpen ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 120; easing.type: Easing.OutCubic } }

        // 0..3: HDMI 1..4
        Repeater {
            model: qmHome.inputs

            Rectangle {
                id: hChip
                property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === index
                property bool isXbox: /xbox/i.test(modelData.label || "")
                width: 192 * qmHome.s
                height: 64 * qmHome.s
                radius: 32 * qmHome.s
                scale: isFocused ? 1.04 : 1.0
                color: isFocused ? "#1E2B42" : (modelData.current ? "#182D4B" : (qmHome.hasWallpaper ? "#A80C121F" : "#111723"))
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (modelData.current ? qmHome.colAccent : (qmHome.hasWallpaper ? "#32445F" : "#233046"))
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 90 } }

                Row {
                    anchors.centerIn: parent
                    spacing: 10 * qmHome.s
                    Image {
                        id: chipXboxImg
                        anchors.verticalCenter: parent.verticalCenter
                        width: 22 * qmHome.s; height: 22 * qmHome.s
                        visible: hChip.isXbox && status === Image.Ready
                        source: hChip.isXbox ? qmHome.xboxLogoUrl : ""
                        fillMode: Image.PreserveAspectFit
                        smooth: true
                        sourceSize.width: 64
                        sourceSize.height: 64
                    }
                    Loader {
                        width: 22 * qmHome.s; height: 22 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        visible: !hChip.isXbox || chipXboxImg.status !== Image.Ready
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = hChip.isXbox ? "xbox" : "hdmi"
                            item.iconColor = Qt.binding(function () {
                                if (hChip.isFocused) return qmHome.colText
                                if (modelData.current) return qmHome.colAccentSoft
                                return modelData.signal ? "#C8D3E6" : qmHome.colSubtle
                            })
                        }
                    }
                    Text {
                        text: modelData.label || ("HDMI " + (index + 1))
                        color: (hChip.isFocused || modelData.current) ? qmHome.colText : (modelData.signal ? "#D2DCEB" : qmHome.colMuted)
                        font.family: qmHome.family
                        font.pixelSize: 17 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                    Rectangle {
                        visible: !!modelData.signal
                        width: 7 * qmHome.s; height: 7 * qmHome.s; radius: 3.5 * qmHome.s
                        color: hChip.isXbox ? qmHome.colXbox : qmHome.colSignal
                        anchors.verticalCenter: parent.verticalCenter
                        antialiasing: true
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                    onEntered: qmHome.cb("onFocus", 1, index)
                    onClicked: qmHome.cb("onActivateItem", 1, index, modelData.appId)
                }
            }
        }

        // Hairline group divider
        Item {
            width: 24 * qmHome.s
            height: 64 * qmHome.s
            Rectangle {
                anchors.centerIn: parent
                width: 1
                height: 30 * qmHome.s
                color: "#283650"
            }
        }

        // 4: LG MINI
        Rectangle {
            id: lgChip
            property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 4
            width: 204 * qmHome.s
            height: 64 * qmHome.s
            radius: 32 * qmHome.s
            scale: isFocused ? 1.04 : 1.0
            color: qmHome.lgSoundOn ? (isFocused ? "#23406A" : "#1A2E4D") : (isFocused ? "#1E2B42" : (qmHome.hasWallpaper ? "#A80C121F" : "#111723"))
            border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
            border.color: isFocused ? qmHome.colFocusBorder : (qmHome.lgSoundOn ? qmHome.colAccent : (qmHome.hasWallpaper ? "#32445F" : "#233046"))
            antialiasing: true
            Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
            Behavior on color { ColorAnimation { duration: 90 } }

            Row {
                anchors.centerIn: parent
                spacing: 10 * qmHome.s
                Loader {
                    width: 22 * qmHome.s; height: 22 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                    sourceComponent: homeGlyphComp
                    onLoaded: {
                        item.glyph = "soundbar"
                        item.iconColor = Qt.binding(function () { return qmHome.lgSoundOn ? qmHome.colAccentSoft : (lgChip.isFocused ? qmHome.colText : qmHome.colMuted) })
                    }
                }
                Text {
                    text: "LG MINI"
                    color: (lgChip.isFocused || qmHome.lgSoundOn) ? qmHome.colText : qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 17 * qmHome.s
                    font.weight: Font.DemiBold
                    anchors.verticalCenter: parent.verticalCenter
                }
                Rectangle {
                    width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                    color: qmHome.lgSoundOn ? qmHome.colAccentSoft : "#34415A"
                    anchors.verticalCenter: parent.verticalCenter
                    antialiasing: true
                }
            }

            MouseArea {
                anchors.fill: parent
                hoverEnabled: true
                enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                onEntered: qmHome.cb("onFocus", 1, 4)
                onClicked: qmHome.cb("onActivateItem", 1, 4, "bt:lg")
            }
        }

        // 5: Haylou
        Rectangle {
            id: haylouChip
            property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 5
            width: 198 * qmHome.s
            height: 64 * qmHome.s
            radius: 32 * qmHome.s
            scale: isFocused ? 1.04 : 1.0
            color: qmHome.haylouOn ? (isFocused ? "#23406A" : "#1A2E4D") : (isFocused ? "#1E2B42" : (qmHome.hasWallpaper ? "#A80C121F" : "#111723"))
            border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
            border.color: isFocused ? qmHome.colFocusBorder : (qmHome.haylouOn ? qmHome.colAccent : (qmHome.hasWallpaper ? "#32445F" : "#233046"))
            antialiasing: true
            Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
            Behavior on color { ColorAnimation { duration: 90 } }

            Row {
                anchors.centerIn: parent
                spacing: 10 * qmHome.s
                Loader {
                    width: 22 * qmHome.s; height: 22 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                    sourceComponent: homeGlyphComp
                    onLoaded: {
                        item.glyph = "earbuds"
                        item.iconColor = Qt.binding(function () { return qmHome.haylouOn ? qmHome.colAccentSoft : (haylouChip.isFocused ? qmHome.colText : qmHome.colMuted) })
                    }
                }
                Text {
                    text: "Haylou"
                    color: (haylouChip.isFocused || qmHome.haylouOn) ? qmHome.colText : qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 17 * qmHome.s
                    font.weight: Font.DemiBold
                    anchors.verticalCenter: parent.verticalCenter
                }
                Rectangle {
                    width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                    color: qmHome.haylouOn ? qmHome.colAccentSoft : "#34415A"
                    anchors.verticalCenter: parent.verticalCenter
                    antialiasing: true
                }
            }

            MouseArea {
                anchors.fill: parent
                hoverEnabled: true
                enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                onEntered: qmHome.cb("onFocus", 1, 5)
                onClicked: qmHome.cb("onActivateItem", 1, 5, "bt:haylou")
            }
        }

        // 6: WolfWire VPN quick connect/disconnect chip
        Rectangle {
            id: vpnChip
            property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 6
            property bool isConnected: qmHome.vpnState === "connected"
            property bool isBusy: qmHome.vpnState === "connecting" || qmHome.vpnState === "reconnecting" || qmHome.vpnState === "disconnecting"
            width: 226 * qmHome.s
            height: 64 * qmHome.s
            radius: 32 * qmHome.s
            scale: isFocused ? 1.04 : 1.0
            color: isConnected ? (isFocused ? "#164234" : "#B00F2D23") : (isBusy ? "#B02E2410" : (isFocused ? "#1E2B42" : (qmHome.hasWallpaper ? "#A80C121F" : "#111723")))
            border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
            border.color: isFocused ? qmHome.colFocusBorder : (isConnected ? "#34D399" : (isBusy ? "#D9A441" : (qmHome.hasWallpaper ? "#32445F" : "#233046")))
            antialiasing: true
            Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
            Behavior on color { ColorAnimation { duration: 90 } }

            Row {
                anchors.centerIn: parent
                spacing: 9 * qmHome.s
                Loader {
                    width: 21 * qmHome.s; height: 21 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                    sourceComponent: homeGlyphComp
                    onLoaded: {
                        item.glyph = "shield"
                        item.iconColor = Qt.binding(function () {
                            if (vpnChip.isConnected) return "#34D399"
                            if (vpnChip.isBusy) return "#FBBF24"
                            return vpnChip.isFocused ? qmHome.colText : qmHome.colMuted
                        })
                    }
                }
                Text {
                    width: Math.min(implicitWidth, 138 * qmHome.s)
                    elide: Text.ElideRight
                    text: vpnChip.isConnected
                        ? (qmHome.vpnCountry && qmHome.vpnCountry.length > 0 ? qmHome.vpnCountry : "VPN On")
                        : (vpnChip.isBusy ? (qmHome.vpnState === "disconnecting" ? "Stopping…" : "Connecting…") : "VPN")
                    color: (vpnChip.isFocused || vpnChip.isConnected) ? qmHome.colText : (vpnChip.isBusy ? "#FDE68A" : qmHome.colMuted)
                    font.family: qmHome.family
                    font.pixelSize: 17 * qmHome.s
                    font.weight: Font.DemiBold
                    anchors.verticalCenter: parent.verticalCenter
                }
                Rectangle {
                    width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                    color: vpnChip.isConnected ? "#34D399" : (vpnChip.isBusy ? "#FBBF24" : "#34415A")
                    anchors.verticalCenter: parent.verticalCenter
                    antialiasing: true
                }
            }

            MouseArea {
                anchors.fill: parent
                hoverEnabled: true
                enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen
                onEntered: qmHome.cb("onFocus", 1, 6)
                onClicked: qmHome.cb("onActivateItem", 1, 6, "vpn:toggle")
            }
        }
    }

    // ─── Layer 5: All Apps Library Sheet (Zone 2) ───
    Rectangle {
        id: drawerOverlay
        anchors.fill: parent
        color: "#F0070B12"
        opacity: qmHome.drawerOpen ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: 140; easing.type: Easing.OutCubic } }

        MouseArea {
            anchors.fill: parent
            enabled: qmHome.drawerOpen && !qmHome.dimmed
        }

        // Drawer header
        Item {
            x: 112 * qmHome.s
            y: 72 * qmHome.s
            width: 1696 * qmHome.s
            height: 58 * qmHome.s

            Row {
                anchors.left: parent.left
                anchors.verticalCenter: parent.verticalCenter
                spacing: 18 * qmHome.s

                Text {
                    text: "All Apps"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 42 * qmHome.s
                    font.weight: Font.DemiBold
                    anchors.verticalCenter: parent.verticalCenter
                }

                Text {
                    text: qmHome.apps.length + (qmHome.apps.length === 1 ? " app" : " apps")
                    color: qmHome.colSubtle
                    font.family: qmHome.family
                    font.pixelSize: 20 * qmHome.s
                    anchors.verticalCenter: parent.verticalCenter
                }
            }

            Rectangle {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                height: 44 * qmHome.s
                width: closeRow.width + 32 * qmHome.s
                radius: 22 * qmHome.s
                color: "#151E2E"
                border.width: Math.max(1, qmHome.s)
                border.color: "#2C3B56"
                antialiasing: true

                Row {
                    id: closeRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 18 * qmHome.s; height: 18 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "back"
                            item.iconColor = "#D4E0F2"
                        }
                    }
                    Text {
                        text: "Home"
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 16 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching
                    onClicked: qmHome.cb("onCloseDrawer")
                }
            }
        }

        // 5-column spacious All Apps Grid (no inner icon frame borders)
        Item {
            x: 112 * qmHome.s
            y: 168 * qmHome.s
            width: 1696 * qmHome.s
            height: 780 * qmHome.s
            clip: true

            Grid {
                id: appsGrid
                x: 16 * qmHome.s
                y: 16 * qmHome.s - qmHome.gridRowOffset * 252 * qmHome.s
                columns: 5
                columnSpacing: 34 * qmHome.s
                rowSpacing: 34 * qmHome.s
                Behavior on y { NumberAnimation { duration: 130; easing.type: Easing.OutCubic } }

                Repeater {
                    model: qmHome.apps

                    Item {
                        id: appCell
                        property bool isFocused: qmHome.focusZone === 2 && qmHome.focusIndex === index
                        property bool isLaunching: qmHome.launching && qmHome.launchingAppId === modelData.id
                        width: 305 * qmHome.s
                        height: 218 * qmHome.s
                        z: isFocused ? 10 : 1

                        Rectangle {
                            id: appCard
                            width: parent.width
                            height: 174 * qmHome.s
                            radius: 26 * qmHome.s
                            scale: (appCell.isFocused || appCell.isLaunching) ? 1.045 : 1.0
                            color: modelData.bgColor ? modelData.bgColor : "#161F30"
                            border.width: (appCell.isFocused || appCell.isLaunching) ? Math.max(2, 3 * qmHome.s) : Math.max(1, qmHome.s)
                            border.color: appCell.isLaunching ? qmHome.colAccentSoft : (appCell.isFocused ? qmHome.colFocusBorder : "#26344B")
                            antialiasing: true
                            Behavior on scale { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
                            Behavior on border.color { ColorAnimation { duration: 90 } }

                            Rectangle {
                                visible: !!modelData.running
                                width: 9 * qmHome.s; height: 9 * qmHome.s; radius: 4.5 * qmHome.s
                                color: qmHome.colSignal
                                anchors.top: parent.top; anchors.topMargin: 14 * qmHome.s
                                anchors.right: parent.right; anchors.rightMargin: 14 * qmHome.s
                                antialiasing: true
                            }

                            Image {
                                id: appImg
                                anchors.centerIn: parent
                                width: 100 * qmHome.s
                                height: 100 * qmHome.s
                                visible: !!modelData.icon && status === Image.Ready
                                source: modelData.icon ? qmHome.iconUrl(modelData.icon) : ""
                                fillMode: Image.PreserveAspectFit
                                asynchronous: true
                                smooth: true
                                sourceSize.width: 130
                                sourceSize.height: 130
                            }

                            Text {
                                visible: appImg.status !== Image.Ready
                                anchors.centerIn: parent
                                text: qmHome.initialOf(modelData.title)
                                color: qmHome.colText
                                font.family: qmHome.family
                                font.pixelSize: 42 * qmHome.s
                                font.weight: Font.Bold
                            }
                        }

                        Text {
                            anchors.top: appCard.bottom
                            anchors.topMargin: 14 * qmHome.s
                            anchors.horizontalCenter: parent.horizontalCenter
                            width: parent.width
                            horizontalAlignment: Text.AlignHCenter
                            elide: Text.ElideRight
                            text: appCell.isLaunching ? "Opening..." : (modelData.title || modelData.id)
                            color: (appCell.isFocused || appCell.isLaunching) ? qmHome.colText : qmHome.colMuted
                            font.family: qmHome.family
                            font.pixelSize: 18 * qmHome.s
                            font.weight: appCell.isFocused ? Font.DemiBold : Font.Normal
                        }

                        MouseArea {
                            anchors.fill: parent
                            hoverEnabled: true
                            enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching
                            onEntered: qmHome.cb("onFocus", 2, index)
                            onClicked: qmHome.cb("onActivateItem", 2, index, modelData.id)
                        }
                    }
                }
            }
        }

        // Advanced default-Home toggle tucked deep inside All Apps drawer (safe from accidental presses)
        Rectangle {
            id: drawerHomeDefPill
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            anchors.rightMargin: 112 * qmHome.s
            anchors.bottomMargin: 86 * qmHome.s
            height: 40 * qmHome.s
            width: drawerDefRow.width + 32 * qmHome.s
            radius: 20 * qmHome.s
            color: qmHome.defaultHomeOn ? "#162A44" : "#121824"
            border.width: Math.max(1, qmHome.s)
            border.color: qmHome.defaultHomeOn ? "#3A6EA8" : "#243147"
            antialiasing: true

            Row {
                id: drawerDefRow
                anchors.centerIn: parent
                spacing: 8 * qmHome.s
                Loader {
                    width: 16 * qmHome.s; height: 16 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                    sourceComponent: homeGlyphComp
                    onLoaded: {
                        item.glyph = "home"
                        item.iconColor = Qt.binding(function () { return qmHome.defaultHomeOn ? "#86C2FF" : qmHome.colSubtle })
                    }
                }
                Text {
                    text: qmHome.defaultHomeOn ? "Default Home: Obsidian" : "Default Home: LG Stock"
                    color: qmHome.defaultHomeOn ? "#D4E8FF" : qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 14 * qmHome.s
                    font.weight: Font.DemiBold
                    anchors.verticalCenter: parent.verticalCenter
                }
            }

            MouseArea {
                anchors.fill: parent
                enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching
                onClicked: qmHome.cb("onToggleDefaultHome")
            }
        }
    }

    // ─── Layer 5b: Running Apps & Reboot TV Modal Sheet ───
    Rectangle {
        id: runningPanelOverlay
        anchors.fill: parent
        color: "#CC04070D"
        opacity: qmHome.runningPanelOpen ? 1 : 0
        visible: opacity > 0
        z: 30
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 130; easing.type: Easing.OutCubic } }

        MouseArea {
            anchors.fill: parent
            enabled: qmHome.runningPanelOpen && !qmHome.dimmed
            onClicked: qmHome.cb("onCloseRunningPanel")
        }

        Rectangle {
            id: runningCard
            width: 920 * qmHome.s
            height: 690 * qmHome.s
            radius: 30 * qmHome.s
            anchors.centerIn: parent
            color: "#F20D1422"
            border.width: Math.max(1, 1.5 * qmHome.s)
            border.color: "#2B3D5B"
            antialiasing: true

            // Swallow clicks inside modal card so backdrop doesn't close it
            MouseArea {
                anchors.fill: parent
                enabled: qmHome.runningPanelOpen && !qmHome.dimmed
            }

            // Header
            Item {
                x: 38 * qmHome.s
                y: 30 * qmHome.s
                width: parent.width - 76 * qmHome.s
                height: 62 * qmHome.s

                Column {
                    anchors.left: parent.left
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 4 * qmHome.s

                    Text {
                        text: "Running Apps"
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 30 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    Text {
                        text: qmHome.runningApps.length > 0
                            ? (qmHome.runningApps.length + (qmHome.runningApps.length === 1 ? " app open in memory" : " apps open in memory"))
                            : "All clear · no background apps running"
                        color: qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 16 * qmHome.s
                    }
                }

                Rectangle {
                    anchors.right: parent.right
                    anchors.verticalCenter: parent.verticalCenter
                    height: 42 * qmHome.s
                    width: runCloseTxt.implicitWidth + 36 * qmHome.s
                    radius: 21 * qmHome.s
                    color: "#182235"
                    border.width: Math.max(1, qmHome.s)
                    border.color: "#2E405E"
                    antialiasing: true

                    Text {
                        id: runCloseTxt
                        anchors.centerIn: parent
                        text: "Done"
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 16 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    MouseArea {
                        anchors.fill: parent
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                        onClicked: qmHome.cb("onCloseRunningPanel")
                    }
                }
            }

            // Running apps list
            Item {
                x: 38 * qmHome.s
                y: 112 * qmHome.s
                width: parent.width - 76 * qmHome.s
                height: 462 * qmHome.s
                clip: true

                Text {
                    visible: qmHome.runningApps.length === 0
                    anchors.centerIn: parent
                    text: "No background apps to close."
                    color: qmHome.colSubtle
                    font.family: qmHome.family
                    font.pixelSize: 21 * qmHome.s
                }

                ListView {
                    anchors.fill: parent
                    spacing: 12 * qmHome.s
                    clip: true
                    boundsBehavior: Flickable.StopAtBounds
                    model: qmHome.runningApps
                    visible: qmHome.runningApps.length > 0

                    delegate: Rectangle {
                        width: ListView.view.width
                        height: 76 * qmHome.s
                        radius: 18 * qmHome.s
                        color: "#141D2E"
                        border.width: Math.max(1, qmHome.s)
                        border.color: "#25344E"
                        antialiasing: true

                        Row {
                            anchors.left: parent.left
                            anchors.leftMargin: 16 * qmHome.s
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 14 * qmHome.s

                            Rectangle {
                                width: 48 * qmHome.s
                                height: 48 * qmHome.s
                                radius: 13 * qmHome.s
                                color: modelData.bgColor ? modelData.bgColor : "#1E2B42"
                                anchors.verticalCenter: parent.verticalCenter
                                antialiasing: true

                                Image {
                                    id: runIcon
                                    anchors.centerIn: parent
                                    width: 34 * qmHome.s
                                    height: 34 * qmHome.s
                                    visible: !!modelData.icon && status === Image.Ready
                                    source: modelData.icon ? qmHome.iconUrl(modelData.icon) : ""
                                    fillMode: Image.PreserveAspectFit
                                    asynchronous: true
                                    smooth: true
                                    sourceSize.width: 64
                                    sourceSize.height: 64
                                }
                                Text {
                                    visible: runIcon.status !== Image.Ready
                                    anchors.centerIn: parent
                                    text: qmHome.initialOf(modelData.title)
                                    color: qmHome.colText
                                    font.family: qmHome.family
                                    font.pixelSize: 20 * qmHome.s
                                    font.weight: Font.Bold
                                }
                            }

                            Column {
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: 2 * qmHome.s
                                Text {
                                    width: 470 * qmHome.s
                                    elide: Text.ElideRight
                                    text: modelData.title || modelData.id
                                    color: qmHome.colText
                                    font.family: qmHome.family
                                    font.pixelSize: 19 * qmHome.s
                                    font.weight: Font.DemiBold
                                }
                                Text {
                                    width: 470 * qmHome.s
                                    elide: Text.ElideRight
                                    text: (modelData.appType === "web" ? "Web App" : "Native App") + " · " + modelData.id
                                    color: qmHome.colSubtle
                                    font.family: qmHome.family
                                    font.pixelSize: 13 * qmHome.s
                                }
                            }
                        }

                        Row {
                            anchors.right: parent.right
                            anchors.rightMargin: 16 * qmHome.s
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 10 * qmHome.s

                            Rectangle {
                                height: 38 * qmHome.s
                                width: 82 * qmHome.s
                                radius: 19 * qmHome.s
                                color: "#192A44"
                                border.width: Math.max(1, qmHome.s)
                                border.color: "#32527E"
                                antialiasing: true

                                Text {
                                    anchors.centerIn: parent
                                    text: "Open"
                                    color: "#D8E9FF"
                                    font.family: qmHome.family
                                    font.pixelSize: 15 * qmHome.s
                                    font.weight: Font.DemiBold
                                }
                                MouseArea {
                                    anchors.fill: parent
                                    enabled: qmHome.runningPanelOpen && !qmHome.dimmed && !qmHome.launching
                                    onClicked: qmHome.cb("onLaunchRunningApp", modelData.id)
                                }
                            }

                            Rectangle {
                                height: 38 * qmHome.s
                                width: 86 * qmHome.s
                                radius: 19 * qmHome.s
                                color: "#34171D"
                                border.width: Math.max(1, qmHome.s)
                                border.color: "#7A2E3B"
                                antialiasing: true

                                Text {
                                    anchors.centerIn: parent
                                    text: "Close"
                                    color: "#FFD2D9"
                                    font.family: qmHome.family
                                    font.pixelSize: 15 * qmHome.s
                                    font.weight: Font.DemiBold
                                }
                                MouseArea {
                                    anchors.fill: parent
                                    enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                                    onClicked: qmHome.cb("onCloseRunningApp", modelData.id, modelData.title)
                                }
                            }
                        }
                    }
                }
            }

            // Bottom action bar
            Item {
                x: 38 * qmHome.s
                anchors.bottom: parent.bottom
                anchors.bottomMargin: 28 * qmHome.s
                width: parent.width - 76 * qmHome.s
                height: 54 * qmHome.s

                Row {
                    anchors.left: parent.left
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 12 * qmHome.s

                    Rectangle {
                        height: 48 * qmHome.s
                        width: 148 * qmHome.s
                        radius: 24 * qmHome.s
                        color: "#182235"
                        border.width: Math.max(1, qmHome.s)
                        border.color: "#2E405E"
                        antialiasing: true

                        Text {
                            anchors.centerIn: parent
                            text: "Refresh"
                            color: qmHome.colText
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                        }
                        MouseArea {
                            anchors.fill: parent
                            enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                            onClicked: qmHome.cb("onRefreshRunningApps")
                        }
                    }

                    Rectangle {
                        height: 48 * qmHome.s
                        width: 176 * qmHome.s
                        radius: 24 * qmHome.s
                        color: qmHome.runningApps.length > 0 ? "#381B22" : "#141A26"
                        border.width: Math.max(1, qmHome.s)
                        border.color: qmHome.runningApps.length > 0 ? "#91384A" : "#222D40"
                        antialiasing: true

                        Text {
                            anchors.centerIn: parent
                            text: "Close All Apps"
                            color: qmHome.runningApps.length > 0 ? "#FFD7DF" : qmHome.colSubtle
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                        }
                        MouseArea {
                            anchors.fill: parent
                            enabled: qmHome.runningPanelOpen && !qmHome.dimmed && qmHome.runningApps.length > 0
                            onClicked: qmHome.cb("onCloseAllRunningApps")
                        }
                    }
                }

                // Safe 2-tap Reboot TV button
                Rectangle {
                    anchors.right: parent.right
                    anchors.verticalCenter: parent.verticalCenter
                    height: 48 * qmHome.s
                    width: rebootRow.width + 42 * qmHome.s
                    radius: 24 * qmHome.s
                    color: qmHome.rebootArmed ? "#9B1C2C" : "#2A161A"
                    border.width: qmHome.rebootArmed ? Math.max(2, 2 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: qmHome.rebootArmed ? "#FF7B89" : "#6E2E38"
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 100 } }

                    Row {
                        id: rebootRow
                        anchors.centerIn: parent
                        spacing: 9 * qmHome.s
                        Loader {
                            width: 19 * qmHome.s; height: 19 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = "power"
                                item.iconColor = Qt.binding(function () { return qmHome.rebootArmed ? "#FFFFFF" : "#FF9BA8" })
                            }
                        }
                        Text {
                            text: qmHome.rebootArmed ? "Confirm Reboot?" : "Reboot TV"
                            color: qmHome.rebootArmed ? "#FFFFFF" : "#FFD2D9"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                        onClicked: {
                            if (!qmHome.rebootArmed) {
                                qmHome.rebootArmed = true
                                rebootArmTimer.restart()
                            } else {
                                rebootArmTimer.stop()
                                qmHome.rebootArmed = false
                                qmHome.cb("onRebootTv")
                            }
                        }
                    }
                }
            }
        }
    }

    // ─── Layer 6: Bottom Status Toast / Micro-Hint ───
    Item {
        x: 84 * qmHome.s
        y: 1006 * qmHome.s
        width: 1752 * qmHome.s
        height: 40 * qmHome.s

        Rectangle {
            visible: qmHome.statusNote.length > 0
            anchors.centerIn: parent
            height: 38 * qmHome.s
            width: Math.min(parent.width, homeToastText.implicitWidth + 36 * qmHome.s)
            radius: 19 * qmHome.s
            color: "#1B2E4D"
            border.width: Math.max(1, qmHome.s)
            border.color: "#4F86CC"
            antialiasing: true

            Text {
                id: homeToastText
                anchors.centerIn: parent
                text: qmHome.statusNote
                color: "#ECF4FF"
                font.family: qmHome.family
                font.pixelSize: 16 * qmHome.s
                font.weight: Font.DemiBold
            }
        }

        Text {
            visible: qmHome.statusNote.length === 0
            anchors.centerIn: parent
            text: qmHome.drawerOpen
                ? "OK Launch   ·   Back Home   ·   Settings Quick Menu"
                : "OK Open   ·   Settings Quick Menu   ·   Hold Home LG Home"
            color: "#505F78"
            font.family: qmHome.family
            font.pixelSize: 15 * qmHome.s
        }
    }

    // Subtle dim scrim when Quick Menu is open on top
    Rectangle {
        anchors.fill: parent
        color: "#6604070D"
        opacity: qmHome.dimmed ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
    }
}
