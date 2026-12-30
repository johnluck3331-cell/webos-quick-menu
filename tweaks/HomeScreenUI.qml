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
    property int drawerHeaderFocus: -1 // -1: grid, 0: Edit Home, 1: Home
    property bool dockEditorOpen: false
    property var dockPinned: []
    property var dockAvailable: []
    property int dockMaxCount: 7
    property int dockEditPane: 0 // 0: pinned list, 1: available list, 2: footer
    property int dockEditRow: 0
    property int dockEditCol: 0
    property bool runningPanelOpen: false
    property bool wpPickerOpen: false
    property int wpFocusIdx: 0
    property string wallpaperId: "aurora"
    property string wallpaperLabel: "Aurora"
    property var wallpaperList: []
    property bool irPanelOpen: false
    property int irFocusRow: 0
    property int irFocusCol: 0
    property string irCodeset: "R2284"
    property string irProfileLabel: "R2284 · LG MINI"
    property bool irMrcuReady: false
    property bool irBusy: false
    property string irLastSent: ""
    property bool irAutoWake: true
    property int runningTab: 0 // 0: Apps, 1: Daemons
    property var runningApps: []
    property var runningDaemons: []
    property int runningCount: 0
    property int daemonRunningCount: 0
    property string daemonBusyId: ""
    property int runningFocusRow: 0
    property int runningFocusCol: 0
    property bool rebootArmed: false
    property bool timeSyncing: false
    property bool quickStartOn: true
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
        { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "XBOX", signal: false, current: false },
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
    readonly property color colMuted: "#A8B6CE"
    readonly property color colSubtle: "#7585A0"
    readonly property color colFocusBorder: "#EEF5FF"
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
    readonly property string xboxLogoUrl: "file:///var/lib/webos-quick-menu/tweaks/assets/xbox-logo.png?v=7.1.0"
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
            dockEditorOpen = false
            irPanelOpen = false
            wpPickerOpen = false
            drawerHeaderFocus = -1
            statusNote = ""
            if (!launching) drawerOpen = false
        }
    }

    onDockEditorOpenChanged: {
        if (!dockEditorOpen) {
            dockEditPane = 0
            dockEditRow = 0
            dockEditCol = 0
        }
    }

    onRunningPanelOpenChanged: {
        if (!runningPanelOpen) {
            rebootArmTimer.stop()
            rebootArmed = false
            runningFocusRow = 0
            runningFocusCol = 0
        }
    }

    function triggerRebootPress() {
        if (!rebootArmed) {
            rebootArmed = true
            rebootArmTimer.restart()
        } else {
            rebootArmTimer.stop()
            rebootArmed = false
            cb("onRebootTv")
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

    // Live clock updater: runs ONLY while Obsidian Home is open (zero idle CPU)
    Timer {
        id: clockTimer
        interval: 15000
        repeat: true
        running: qmHome.open
        onTriggered: qmHome.cb("onClockTick")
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
                } else if (g === "edit") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.22, h * 0.78)
                    ctx.lineTo(w * 0.26, h * 0.58)
                    ctx.lineTo(w * 0.68, h * 0.16)
                    ctx.lineTo(w * 0.84, h * 0.32)
                    ctx.lineTo(w * 0.42, h * 0.74)
                    ctx.closePath()
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.60, h * 0.24)
                    ctx.lineTo(w * 0.76, h * 0.40)
                    ctx.stroke()
                } else if (g === "plus") {
                    ctx.beginPath()
                    ctx.moveTo(cx, h * 0.24)
                    ctx.lineTo(cx, h * 0.76)
                    ctx.moveTo(w * 0.24, cy)
                    ctx.lineTo(w * 0.76, cy)
                    ctx.stroke()
                } else if (g === "minus") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.26, cy)
                    ctx.lineTo(w * 0.74, cy)
                    ctx.stroke()
                } else if (g === "up") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.26, h * 0.62)
                    ctx.lineTo(cx, h * 0.36)
                    ctx.lineTo(w * 0.74, h * 0.62)
                    ctx.stroke()
                } else if (g === "down") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.26, h * 0.38)
                    ctx.lineTo(cx, h * 0.64)
                    ctx.lineTo(w * 0.74, h * 0.38)
                    ctx.stroke()
                } else if (g === "clock") {
                    ctx.beginPath()
                    ctx.arc(cx, cy, w * 0.36, 0, Math.PI * 2)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(cx, cy)
                    ctx.lineTo(cx, h * 0.28)
                    ctx.moveTo(cx, cy)
                    ctx.lineTo(w * 0.66, cy)
                    ctx.stroke()
                } else if (g === "remote") {
                    rrect(w * 0.30, h * 0.14, w * 0.40, h * 0.72, w * 0.11)
                    ctx.stroke()
                    ctx.beginPath(); ctx.arc(cx, h * 0.34, w * 0.06, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(cx, h * 0.56, w * 0.08, 0, Math.PI * 2); ctx.stroke()
                } else if (g === "mute") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.18, h * 0.40); ctx.lineTo(w * 0.34, h * 0.40)
                    ctx.lineTo(w * 0.52, h * 0.24); ctx.lineTo(w * 0.52, h * 0.76)
                    ctx.lineTo(w * 0.34, h * 0.60); ctx.lineTo(w * 0.18, h * 0.60)
                    ctx.closePath(); ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.64, h * 0.38); ctx.lineTo(w * 0.84, h * 0.62)
                    ctx.moveTo(w * 0.84, h * 0.38); ctx.lineTo(w * 0.64, h * 0.62)
                    ctx.stroke()
                } else if (g === "play") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.30, h * 0.22); ctx.lineTo(w * 0.78, cy); ctx.lineTo(w * 0.30, h * 0.78)
                    ctx.closePath(); ctx.fill()
                } else if (g === "pause") {
                    rrect(w * 0.28, h * 0.24, w * 0.14, h * 0.52, w * 0.04); ctx.fill()
                    rrect(w * 0.58, h * 0.24, w * 0.14, h * 0.52, w * 0.04); ctx.fill()
                } else if (g === "stop") {
                    rrect(w * 0.26, h * 0.26, w * 0.48, h * 0.48, w * 0.07); ctx.fill()
                } else if (g === "next") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.38, h * 0.24); ctx.lineTo(w * 0.66, cy); ctx.lineTo(w * 0.38, h * 0.76)
                    ctx.stroke()
                } else if (g === "rew") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.52, h * 0.26); ctx.lineTo(w * 0.26, cy); ctx.lineTo(w * 0.52, h * 0.74)
                    ctx.moveTo(w * 0.78, h * 0.26); ctx.lineTo(w * 0.52, cy); ctx.lineTo(w * 0.78, h * 0.74)
                    ctx.stroke()
                } else if (g === "wallpaper") {
                    rrect(w * 0.14, h * 0.22, w * 0.72, h * 0.56, w * 0.10)
                    ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.34, h * 0.40, w * 0.065, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.20, h * 0.70); ctx.lineTo(w * 0.44, h * 0.48)
                    ctx.lineTo(w * 0.60, h * 0.62); ctx.lineTo(w * 0.72, h * 0.50); ctx.lineTo(w * 0.82, h * 0.70)
                    ctx.stroke()
                } else if (g === "bolt") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.56, h * 0.14)
                    ctx.lineTo(w * 0.24, h * 0.56)
                    ctx.lineTo(w * 0.50, h * 0.56)
                    ctx.lineTo(w * 0.44, h * 0.86)
                    ctx.lineTo(w * 0.76, h * 0.44)
                    ctx.lineTo(w * 0.50, h * 0.44)
                    ctx.closePath()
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

    // ─── Layer 1: Frosted Obsidian Glass Top Bar (Zone 3 D-Pad Focusable) ───
    Item {
        x: 84 * qmHome.s
        y: 44 * qmHome.s
        width: 1752 * qmHome.s
        height: 58 * qmHome.s
        opacity: qmHome.drawerOpen ? 0.28 : 1
        Behavior on opacity { NumberAnimation { duration: 110 } }

        // Left: Clock + Date frosted glass capsule
        Rectangle {
            anchors.left: parent.left
            anchors.verticalCenter: parent.verticalCenter
            height: 54 * qmHome.s
            width: clockCapRow.width + 44 * qmHome.s
            radius: 27 * qmHome.s
            color: "#9E090E18"
            border.width: Math.max(1, qmHome.s)
            border.color: "#324768"
            antialiasing: true

            Rectangle {
                anchors.top: parent.top
                anchors.topMargin: Math.max(1, qmHome.s)
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.leftMargin: 22 * qmHome.s
                anchors.rightMargin: 22 * qmHome.s
                height: 1
                color: "#2AFFFFFF"
            }

            Row {
                id: clockCapRow
                anchors.centerIn: parent
                spacing: 16 * qmHome.s

                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    text: qmHome.clockText
                    color: "#F8FBFF"
                    font.family: qmHome.family
                    font.pixelSize: 32 * qmHome.s
                    font.weight: Font.DemiBold
                }

                Rectangle {
                    anchors.verticalCenter: parent.verticalCenter
                    width: 1
                    height: 22 * qmHome.s
                    color: "#354B6E"
                }

                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    text: qmHome.dateText
                    color: "#DCE6F5"
                    font.family: qmHome.family
                    font.pixelSize: 16 * qmHome.s
                    font.weight: Font.Normal
                }
            }
        }

        Row {
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            spacing: 10 * qmHome.s

            // Slot 0: Resume active app pill
            Rectangle {
                id: topResumePill
                property bool isFocused: qmHome.focusZone === 3 && qmHome.focusIndex === 0
                visible: qmHome.resumeTitle.length > 0
                height: 44 * qmHome.s
                width: resumeRow.width + 30 * qmHome.s
                radius: 22 * qmHome.s
                scale: isFocused ? 1.05 : 1.0
                color: isFocused ? "#1B3F35" : "#A80E2520"
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : "#34806B"
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 75; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 70 } }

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
                        color: topResumePill.isFocused ? "#FFFFFF" : "#E3FAF2"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                    onEntered: qmHome.cb("onFocus", 3, 0)
                    onClicked: qmHome.cb("onResume")
                }
            }

            // Slot 1: Audio status pill
            Rectangle {
                id: topAudioPill
                property bool isFocused: qmHome.focusZone === 3 && qmHome.focusIndex === 1
                height: 44 * qmHome.s
                width: audioRow.width + 28 * qmHome.s
                radius: 22 * qmHome.s
                scale: isFocused ? 1.05 : 1.0
                color: (qmHome.lgSoundOn || qmHome.haylouOn) ? (isFocused ? "#23436E" : "#B5182C4A") : (isFocused ? "#1E2D47" : "#A80B111E")
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : ((qmHome.lgSoundOn || qmHome.haylouOn) ? "#4B86D1" : "#2D3F5C")
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 75; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 70 } }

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
                        color: (topAudioPill.isFocused || qmHome.lgSoundOn || qmHome.haylouOn) ? "#F2F7FF" : "#C4D1E6"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                    onEntered: qmHome.cb("onFocus", 3, 1)
                    onClicked: qmHome.cb("onOpenQuickMenu")
                }
            }

            // Slot 2: Live WolfWire VPN status pill (clickable Connect / Disconnect)
            Rectangle {
                id: topVpnPill
                property bool isFocused: qmHome.focusZone === 3 && qmHome.focusIndex === 2
                property bool isConnected: qmHome.vpnState === "connected"
                property bool isBusy: qmHome.vpnState === "connecting" || qmHome.vpnState === "reconnecting" || qmHome.vpnState === "disconnecting"
                height: 44 * qmHome.s
                width: vpnPillRow.width + 28 * qmHome.s
                radius: 22 * qmHome.s
                scale: isFocused ? 1.05 : 1.0
                color: isConnected ? (isFocused ? "#174636" : "#BD0E2D23") : (isBusy ? (isFocused ? "#3B2F14" : "#BD2E2410") : (isFocused ? "#1E2D47" : "#A80B111E"))
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (isConnected ? "#34D399" : (isBusy ? "#D9A441" : "#2D3F5C"))
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 75; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 70 } }

                Row {
                    id: vpnPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        opacity: (topVpnPill.isConnected || topVpnPill.isBusy || topVpnPill.isFocused) ? 1.0 : 0.72
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "shield"
                            item.iconColor = Qt.binding(function () {
                                if (topVpnPill.isConnected) return "#34D399"
                                if (topVpnPill.isBusy) return "#FBBF24"
                                return "#FFFFFF"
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
                        color: topVpnPill.isFocused ? "#FFFFFF" : (topVpnPill.isConnected ? "#DDFBEF" : (topVpnPill.isBusy ? "#FDE68A" : "#C4D1E6"))
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                    onEntered: qmHome.cb("onFocus", 3, 2)
                    onClicked: qmHome.cb("onToggleVpn")
                }
            }

            // Network micro-pill (informational, non-focusable)
            Rectangle {
                visible: qmHome.networkType.length > 0
                height: 44 * qmHome.s
                width: netRow.width + 26 * qmHome.s
                radius: 22 * qmHome.s
                color: "#9A0B111E"
                border.width: Math.max(1, qmHome.s)
                border.color: "#283954"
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
                            item.iconColor = "#B8C6DC"
                        }
                    }
                    Text {
                        text: qmHome.networkType
                        color: "#C4D1E6"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }
            }

            // Slot 3: Running Apps & Reboot manager pill (with live count badge)
            Rectangle {
                id: topRunningPill
                property bool isFocused: qmHome.focusZone === 3 && qmHome.focusIndex === 3
                height: 44 * qmHome.s
                width: runPillRow.width + 28 * qmHome.s
                radius: 22 * qmHome.s
                scale: isFocused ? 1.05 : 1.0
                color: (qmHome.runningPanelOpen || isFocused) ? "#1F3559" : "#A80B111E"
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (qmHome.runningPanelOpen ? "#5EA8FF" : "#2D3F5C")
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 75; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 70 } }

                Row {
                    id: runPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        opacity: (qmHome.runningPanelOpen || topRunningPill.isFocused) ? 1.0 : 0.78
                        sourceComponent: homeGlyphComp
                        onLoaded: { item.glyph = "layers"; item.iconColor = "#B8DBFF" }
                    }
                    Text {
                        text: "Running"
                        color: topRunningPill.isFocused ? "#FFFFFF" : "#DCE7F7"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                    Rectangle {
                        visible: qmHome.runningCount > 0
                        height: 20 * qmHome.s
                        width: Math.max(20 * qmHome.s, runCountTxt.implicitWidth + 10 * qmHome.s)
                        radius: 10 * qmHome.s
                        color: "#1E467A"
                        border.width: Math.max(1, qmHome.s)
                        border.color: "#437FC4"
                        anchors.verticalCenter: parent.verticalCenter
                        antialiasing: true

                        Text {
                            id: runCountTxt
                            anchors.centerIn: parent
                            text: String(qmHome.runningCount)
                            color: "#86C5FF"
                            font.family: qmHome.family
                            font.pixelSize: 11 * qmHome.s
                            font.weight: Font.Bold
                        }
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                    onEntered: qmHome.cb("onFocus", 3, 3)
                    onClicked: qmHome.cb("onOpenRunningPanel")
                }
            }

            // Slot 4: Settings gear button (opens Quick Menu)
            Rectangle {
                id: topSettingsPill
                property bool isFocused: qmHome.focusZone === 3 && qmHome.focusIndex === 4
                width: 44 * qmHome.s
                height: 44 * qmHome.s
                radius: 22 * qmHome.s
                scale: isFocused ? 1.06 : 1.0
                color: isFocused ? "#1F3559" : "#A80B111E"
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : "#2D3F5C"
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 75; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 70 } }

                Loader {
                    anchors.centerIn: parent
                    width: 20 * qmHome.s; height: 20 * qmHome.s
                    opacity: topSettingsPill.isFocused ? 1.0 : 0.78
                    sourceComponent: homeGlyphComp
                    onLoaded: { item.glyph = "settings"; item.iconColor = "#FFFFFF" }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                    onEntered: qmHome.cb("onFocus", 3, 4)
                    onClicked: qmHome.cb("onOpenQuickMenu")
                }
            }
        }
    }

    // ─── Layer 2: Ambient Spotlight Hero Stage ───
    Item {
        x: 96 * qmHome.s
        y: 204 * qmHome.s
        width: 1200 * qmHome.s
        height: 298 * qmHome.s
        opacity: qmHome.drawerOpen ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }

        Column {
            anchors.left: parent.left
            anchors.bottom: parent.bottom
            spacing: 14 * qmHome.s

            Row {
                spacing: 10 * qmHome.s

                // Obsidian Glass Category Badge
                Rectangle {
                    height: 28 * qmHome.s
                    width: eyebrowRow.width + 24 * qmHome.s
                    radius: 14 * qmHome.s
                    color: "#BA0A101C"
                    border.width: Math.max(1, qmHome.s)
                    border.color: qmHome.stageTint
                    anchors.verticalCenter: parent.verticalCenter
                    antialiasing: true

                    Row {
                        id: eyebrowRow
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Rectangle {
                            width: 7 * qmHome.s; height: 7 * qmHome.s; radius: 3.5 * qmHome.s
                            color: qmHome.stageTint
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true
                        }
                        Text {
                            text: qmHome.activeDockItem ? (qmHome.activeDockItem.eyebrow || "FEATURED") : "HOME"
                            color: "#F2F7FF"
                            font.family: qmHome.family
                            font.pixelSize: 12 * qmHome.s
                            font.weight: Font.Bold
                            font.letterSpacing: 2.2 * qmHome.s
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }
                }

                Rectangle {
                    visible: !!(qmHome.activeDockItem && (qmHome.activeDockItem.running || qmHome.activeDockItem.signal))
                    height: 28 * qmHome.s
                    width: stageBadgeTxt.implicitWidth + 20 * qmHome.s
                    radius: 14 * qmHome.s
                    color: "#BA102E23"
                    border.width: Math.max(1, qmHome.s)
                    border.color: "#34D399"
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
                color: "#FFFFFF"
                style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                styleColor: "#CC000000"
                font.family: qmHome.family
                font.pixelSize: 82 * qmHome.s
                font.weight: Font.DemiBold
            }

            Text {
                text: qmHome.activeDockItem ? (qmHome.activeDockItem.subtitle || "") : ""
                color: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? "#EBF2FC" : qmHome.colMuted
                style: (qmHome.hasWallpaper && !qmHome.wallpaperDimOn) ? Text.Raised : Text.Normal
                styleColor: "#BA000000"
                font.family: qmHome.family
                font.pixelSize: 24 * qmHome.s
                font.weight: Font.Normal
            }

            Item { width: 1; height: 4 * qmHome.s }

            // Hero Action Row: Open + Contextual Quick Action
            Row {
                spacing: 12 * qmHome.s

                Rectangle {
                    height: 48 * qmHome.s
                    width: openLabel.implicitWidth + 52 * qmHome.s
                    radius: 24 * qmHome.s
                    color: qmHome.launching ? "#1E3A63" : "#BD101B2E"
                    border.width: Math.max(1, 1.5 * qmHome.s)
                    border.color: qmHome.launching ? qmHome.colAccentSoft : qmHome.stageTint
                    antialiasing: true

                    Text {
                        id: openLabel
                        anchors.centerIn: parent
                        text: qmHome.launching ? "Opening..." : ((qmHome.activeDockItem && qmHome.activeDockItem.isDrawer) ? "Browse Apps  ›" : "Open  ›")
                        color: "#FFFFFF"
                        font.family: qmHome.family
                        font.pixelSize: 17 * qmHome.s
                        font.weight: Font.DemiBold
                    }

                    MouseArea {
                        anchors.fill: parent
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onClicked: {
                            if (qmHome.activeDockItem) {
                                qmHome.cb("onActivateItem", 0, qmHome.lastDockIdx, qmHome.activeDockItem.appId || qmHome.activeDockItem.id)
                            }
                        }
                    }
                }

                // Contextual action for WolfWire VPN tile
                Rectangle {
                    visible: !!(qmHome.activeDockItem && qmHome.activeDockItem.id === "com.wolfwire.webos")
                    height: 48 * qmHome.s
                    width: heroVpnTxt.implicitWidth + 44 * qmHome.s
                    radius: 24 * qmHome.s
                    color: qmHome.vpnState === "connected" ? "#B8173F31" : "#B00F1727"
                    border.width: Math.max(1, 1.5 * qmHome.s)
                    border.color: qmHome.vpnState === "connected" ? "#34D399" : "#3E547A"
                    antialiasing: true

                    Text {
                        id: heroVpnTxt
                        anchors.centerIn: parent
                        text: qmHome.vpnState === "connected" ? "Disconnect VPN" : "Connect VPN"
                        color: qmHome.vpnState === "connected" ? "#DDFBEF" : "#DCE7F7"
                        font.family: qmHome.family
                        font.pixelSize: 16 * qmHome.s
                        font.weight: Font.DemiBold
                    }

                    MouseArea {
                        anchors.fill: parent
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onClicked: qmHome.cb("onToggleVpn")
                    }
                }

                // Contextual Edit Home + Wallpapers shortcuts when All Apps tile is highlighted
                Rectangle {
                    visible: !!(qmHome.activeDockItem && qmHome.activeDockItem.isDrawer)
                    height: 48 * qmHome.s
                    width: heroEditRow.width + 40 * qmHome.s
                    radius: 24 * qmHome.s
                    color: "#B00F1727"
                    border.width: Math.max(1, 1.5 * qmHome.s)
                    border.color: "#3E547A"
                    antialiasing: true

                    Row {
                        id: heroEditRow
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Loader {
                            width: 16 * qmHome.s; height: 16 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            sourceComponent: homeGlyphComp
                            onLoaded: { item.glyph = "edit"; item.iconColor = "#B8D4FF" }
                        }
                        Text {
                            text: "Edit Home"
                            color: "#DCE7F7"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onClicked: qmHome.cb("onOpenDockEditor")
                    }
                }

                Rectangle {
                    visible: !!(qmHome.activeDockItem && qmHome.activeDockItem.isDrawer)
                    height: 48 * qmHome.s
                    width: heroWpRow.width + 40 * qmHome.s
                    radius: 24 * qmHome.s
                    color: "#B00F1727"
                    border.width: Math.max(1, 1.5 * qmHome.s)
                    border.color: "#3E547A"
                    antialiasing: true

                    Row {
                        id: heroWpRow
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Loader {
                            width: 16 * qmHome.s; height: 16 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            sourceComponent: homeGlyphComp
                            onLoaded: { item.glyph = "wallpaper"; item.iconColor = "#B8D4FF" }
                        }
                        Text {
                            text: "Wallpapers"
                            color: "#DCE7F7"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onClicked: qmHome.cb("onOpenWpPicker")
                    }
                }
            }
        }
    }

    // ─── Layer 3: Sculpted Auto-Fitting Floating Glass Dock (Zone 0) ───
    Rectangle {
        id: dockShell
        anchors.horizontalCenter: parent.horizontalCenter
        y: 552 * qmHome.s
        width: Math.min(1752 * qmHome.s, dockRow.width + 64 * qmHome.s)
        height: 248 * qmHome.s
        radius: 36 * qmHome.s
        color: qmHome.hasWallpaper ? "#B8090E19" : "#CC0F1623"
        border.width: Math.max(1, qmHome.s)
        border.color: qmHome.hasWallpaper ? "#3B5478" : "#2D3F5C"
        antialiasing: true
        opacity: qmHome.drawerOpen ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }
        Behavior on width { enabled: !qmHome.instantOff; NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }

        // Crisp 1px top glass rim inside shell
        Rectangle {
            anchors.top: parent.top
            anchors.topMargin: Math.max(1, qmHome.s)
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.leftMargin: 42 * qmHome.s
            anchors.rightMargin: 42 * qmHome.s
            height: 1
            color: qmHome.hasWallpaper ? "#40FFFFFF" : "#2CFFFFFF"
        }

        Row {
            id: dockRow
            property int itemCount: qmHome.dockItems ? Math.max(1, qmHome.dockItems.length) : 1
            property real slotGap: (itemCount <= 6 ? 26 : (itemCount === 7 ? 20 : 16)) * qmHome.s
            property real availWidth: 1688 * qmHome.s
            property real slotWidth: Math.min(264 * qmHome.s, (availWidth - Math.max(0, itemCount - 1) * slotGap) / itemCount)
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.top: parent.top
            anchors.topMargin: 28 * qmHome.s
            spacing: slotGap

            Repeater {
                model: qmHome.dockItems

                Item {
                    id: dockSlot
                    property bool isFocused: qmHome.focusZone === 0 && qmHome.focusIndex === index
                    property bool isLaunching: qmHome.launching && !!modelData.appId && qmHome.launchingAppId === modelData.appId
                    width: dockRow.slotWidth
                    height: 194 * qmHome.s
                    z: isFocused ? 10 : 1

                    // Soft GPU alpha halo tinted to the tile (pure translucent rect)
                    Rectangle {
                        x: -7 * qmHome.s
                        y: dockCard.y - 7 * qmHome.s
                        width: dockCard.width + 14 * qmHome.s
                        height: dockCard.height + 14 * qmHome.s
                        radius: 33 * qmHome.s
                        color: dockSlot.isLaunching ? "#4863ACFF" : (modelData.glow ? modelData.glow : "#247CC0FF")
                        opacity: (dockSlot.isFocused || dockSlot.isLaunching) ? 1 : 0
                        scale: (dockSlot.isFocused || dockSlot.isLaunching) ? 1.05 : 1.0
                        antialiasing: true
                        Behavior on opacity { NumberAnimation { duration: 85 } }
                        Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                    }

                    // Clean squircle tile with physical lift (NO clip:true on scaled item, NO nested gradient)
                    Rectangle {
                        id: dockCard
                        y: (dockSlot.isFocused || dockSlot.isLaunching) ? -8 * qmHome.s : 0
                        width: parent.width
                        height: 146 * qmHome.s
                        radius: 26 * qmHome.s
                        scale: (dockSlot.isFocused || dockSlot.isLaunching) ? 1.05 : 1.0
                        color: modelData.tileBg ? modelData.tileBg : "#151D2C"
                        border.width: (dockSlot.isFocused || dockSlot.isLaunching) ? Math.max(2, 3 * qmHome.s) : Math.max(1, qmHome.s)
                        border.color: dockSlot.isLaunching ? qmHome.colAccentSoft : (dockSlot.isFocused ? qmHome.colFocusBorder : "#2E405C")
                        antialiasing: true
                        Behavior on y { NumberAnimation { duration: 85; easing.type: Easing.OutCubic } }
                        Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }

                        // Subtle 1px top inner specular edge
                        Rectangle {
                            anchors.top: parent.top
                            anchors.topMargin: Math.max(1, qmHome.s)
                            anchors.left: parent.left
                            anchors.right: parent.right
                            anchors.leftMargin: 24 * qmHome.s
                            anchors.rightMargin: 24 * qmHome.s
                            height: 1
                            color: "#2CFFFFFF"
                        }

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
                            width: 102 * qmHome.s
                            height: 102 * qmHome.s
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
                            width: 104 * qmHome.s
                            height: 104 * qmHome.s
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
                            width: 54 * qmHome.s
                            height: 54 * qmHome.s
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = Qt.binding(function () { return modelData.glyph || "" })
                                item.iconColor = Qt.binding(function () { return modelData.isXbox ? "#FFFFFF" : "#C8D8F0" })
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
                        id: dockLabel
                        anchors.top: dockCard.bottom
                        anchors.topMargin: 15 * qmHome.s
                        anchors.horizontalCenter: parent.horizontalCenter
                        width: parent.width
                        horizontalAlignment: Text.AlignHCenter
                        elide: Text.ElideRight
                        text: dockSlot.isLaunching ? "Opening..." : (modelData.title || "")
                        color: (dockSlot.isFocused || dockSlot.isLaunching) ? "#FFFFFF" : "#B8C5DB"
                        font.family: qmHome.family
                        font.pixelSize: 17 * qmHome.s
                        font.weight: dockSlot.isFocused ? Font.DemiBold : Font.Normal
                    }

                    // Glowing focus indicator bar beneath label
                    Rectangle {
                        anchors.top: dockLabel.bottom
                        anchors.topMargin: 6 * qmHome.s
                        anchors.horizontalCenter: parent.horizontalCenter
                        width: 34 * qmHome.s
                        height: 3.5 * qmHome.s
                        radius: 2 * qmHome.s
                        color: modelData.tint ? modelData.tint : qmHome.colAccentSoft
                        opacity: (dockSlot.isFocused || dockSlot.isLaunching) ? 1 : 0
                        antialiasing: true
                        Behavior on opacity { NumberAnimation { duration: 85 } }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.cb("onFocus", 0, index)
                        onClicked: qmHome.cb("onActivateItem", 0, index, modelData.appId || modelData.id)
                    }
                }
            }
        }
    }

    // ─── Layer 4: Dual Sculpted Glass Pods — Inputs | Audio & VPN (Zone 1) ───
    Row {
        id: utilRow
        anchors.horizontalCenter: parent.horizontalCenter
        y: 846 * qmHome.s
        height: 70 * qmHome.s
        spacing: 20 * qmHome.s
        opacity: qmHome.drawerOpen ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { enabled: !qmHome.instantOff; NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }

        // Left Pod: HDMI 1..4 (indices 0..3)
        Rectangle {
            width: hdmiPodRow.width + 16 * qmHome.s
            height: 70 * qmHome.s
            radius: 35 * qmHome.s
            color: "#AA0A101C"
            border.width: Math.max(1, qmHome.s)
            border.color: "#2C3E5C"
            antialiasing: true

            Rectangle {
                anchors.top: parent.top
                anchors.topMargin: Math.max(1, qmHome.s)
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.leftMargin: 32 * qmHome.s
                anchors.rightMargin: 32 * qmHome.s
                height: 1
                color: "#28FFFFFF"
            }

            Row {
                id: hdmiPodRow
                anchors.centerIn: parent
                spacing: 8 * qmHome.s

                Repeater {
                    model: qmHome.inputs

                    Rectangle {
                        id: hChip
                        property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === index
                        property bool isXbox: /xbox/i.test(modelData.label || "")
                        width: 178 * qmHome.s
                        height: 54 * qmHome.s
                        radius: 27 * qmHome.s
                        scale: isFocused ? 1.04 : 1.0
                        color: isFocused ? "#20314D" : (modelData.current ? "#193052" : "transparent")
                        border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : (modelData.current ? Math.max(1, qmHome.s) : 0)
                        border.color: isFocused ? qmHome.colFocusBorder : (modelData.current ? qmHome.colAccent : "transparent")
                        antialiasing: true
                        Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutCubic } }
                        Behavior on color { ColorAnimation { duration: 60 } }

                        Row {
                            anchors.centerIn: parent
                            spacing: 9 * qmHome.s
                            Image {
                                id: chipXboxImg
                                anchors.verticalCenter: parent.verticalCenter
                                width: 21 * qmHome.s; height: 21 * qmHome.s
                                visible: hChip.isXbox && status === Image.Ready
                                source: hChip.isXbox ? qmHome.xboxLogoUrl : ""
                                fillMode: Image.PreserveAspectFit
                                smooth: true
                                sourceSize.width: 64
                                sourceSize.height: 64
                            }
                            Loader {
                                width: 21 * qmHome.s; height: 21 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                                visible: !hChip.isXbox || chipXboxImg.status !== Image.Ready
                                opacity: hChip.isFocused ? 1.0 : (modelData.current ? 0.95 : (modelData.signal ? 0.80 : 0.45))
                                sourceComponent: homeGlyphComp
                                onLoaded: {
                                    item.glyph = hChip.isXbox ? "xbox" : "hdmi"
                                    item.iconColor = Qt.binding(function () { return modelData.current ? qmHome.colAccentSoft : "#FFFFFF" })
                                }
                            }
                            Text {
                                text: modelData.label || ("HDMI " + (index + 1))
                                color: (hChip.isFocused || modelData.current) ? "#FFFFFF" : (modelData.signal ? "#DCE6F5" : "#9BAAC2")
                                font.family: qmHome.family
                                font.pixelSize: 16 * qmHome.s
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
                            enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                            onEntered: qmHome.cb("onFocus", 1, index)
                            onClicked: qmHome.cb("onActivateItem", 1, index, modelData.appId)
                        }
                    }
                }
            }
        }

        // Right Pod: Audio & VPN (indices 4..6)
        Rectangle {
            width: ctrlPodRow.width + 16 * qmHome.s
            height: 70 * qmHome.s
            radius: 35 * qmHome.s
            color: "#AA0A101C"
            border.width: Math.max(1, qmHome.s)
            border.color: "#2C3E5C"
            antialiasing: true

            Rectangle {
                anchors.top: parent.top
                anchors.topMargin: Math.max(1, qmHome.s)
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.leftMargin: 32 * qmHome.s
                anchors.rightMargin: 32 * qmHome.s
                height: 1
                color: "#28FFFFFF"
            }

            Row {
                id: ctrlPodRow
                anchors.centerIn: parent
                spacing: 8 * qmHome.s

                // 4: LG MINI
                Rectangle {
                    id: lgChip
                    property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 4
                    width: 184 * qmHome.s
                    height: 54 * qmHome.s
                    radius: 27 * qmHome.s
                    scale: isFocused ? 1.04 : 1.0
                    color: qmHome.lgSoundOn ? (isFocused ? "#23436E" : "#1A3254") : (isFocused ? "#20314D" : "transparent")
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : (qmHome.lgSoundOn ? Math.max(1, qmHome.s) : 0)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.lgSoundOn ? qmHome.colAccent : "transparent")
                    antialiasing: true
                    Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutCubic } }
                    Behavior on color { ColorAnimation { duration: 60 } }

                    Row {
                        anchors.centerIn: parent
                        spacing: 9 * qmHome.s
                        Loader {
                            width: 21 * qmHome.s; height: 21 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: (qmHome.lgSoundOn || lgChip.isFocused) ? 1.0 : 0.65
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = "soundbar"
                                item.iconColor = Qt.binding(function () { return qmHome.lgSoundOn ? qmHome.colAccentSoft : "#FFFFFF" })
                            }
                        }
                        Text {
                            text: "LG MINI"
                            color: (lgChip.isFocused || qmHome.lgSoundOn) ? "#FFFFFF" : "#B8C6DC"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                        Rectangle {
                            width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                            color: qmHome.lgSoundOn ? qmHome.colAccentSoft : "#3C4C66"
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.cb("onFocus", 1, 4)
                        onClicked: qmHome.cb("onActivateItem", 1, 4, "bt:lg")
                    }
                }

                // 5: LG MINI IR Remote modal launcher
                Rectangle {
                    id: irMiniChip
                    property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 5
                    width: 146 * qmHome.s
                    height: 54 * qmHome.s
                    radius: 27 * qmHome.s
                    scale: isFocused ? 1.04 : 1.0
                    color: qmHome.irPanelOpen ? "#23436E" : (isFocused ? "#20314D" : "transparent")
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : (qmHome.irPanelOpen ? Math.max(1, qmHome.s) : 0)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.irPanelOpen ? qmHome.colAccent : "transparent")
                    antialiasing: true
                    Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutCubic } }
                    Behavior on color { ColorAnimation { duration: 60 } }

                    Row {
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Loader {
                            width: 20 * qmHome.s; height: 20 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: (irMiniChip.isFocused || qmHome.irPanelOpen) ? 1.0 : 0.65
                            sourceComponent: homeGlyphComp
                            onLoaded: { item.glyph = "remote"; item.iconColor = qmHome.colAccentSoft }
                        }
                        Text {
                            text: "MINI IR"
                            color: (irMiniChip.isFocused || qmHome.irPanelOpen) ? "#FFFFFF" : "#B8C6DC"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.cb("onFocus", 1, 5)
                        onClicked: qmHome.cb("onActivateItem", 1, 5, "ir:mini")
                    }
                }

                // 6: Haylou
                Rectangle {
                    id: haylouChip
                    property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 6
                    width: 170 * qmHome.s
                    height: 54 * qmHome.s
                    radius: 27 * qmHome.s
                    scale: isFocused ? 1.04 : 1.0
                    color: qmHome.haylouOn ? (isFocused ? "#23436E" : "#1A3254") : (isFocused ? "#20314D" : "transparent")
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : (qmHome.haylouOn ? Math.max(1, qmHome.s) : 0)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.haylouOn ? qmHome.colAccent : "transparent")
                    antialiasing: true
                    Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutCubic } }
                    Behavior on color { ColorAnimation { duration: 60 } }

                    Row {
                        anchors.centerIn: parent
                        spacing: 9 * qmHome.s
                        Loader {
                            width: 21 * qmHome.s; height: 21 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: (qmHome.haylouOn || haylouChip.isFocused) ? 1.0 : 0.65
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = "earbuds"
                                item.iconColor = Qt.binding(function () { return qmHome.haylouOn ? qmHome.colAccentSoft : "#FFFFFF" })
                            }
                        }
                        Text {
                            text: "Haylou"
                            color: (haylouChip.isFocused || qmHome.haylouOn) ? "#FFFFFF" : "#B8C6DC"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                        Rectangle {
                            width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                            color: qmHome.haylouOn ? qmHome.colAccentSoft : "#3C4C66"
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.cb("onFocus", 1, 6)
                        onClicked: qmHome.cb("onActivateItem", 1, 6, "bt:haylou")
                    }
                }

                // 7: WolfWire VPN quick connect/disconnect chip
                Rectangle {
                    id: vpnChip
                    property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 7
                    property bool isConnected: qmHome.vpnState === "connected"
                    property bool isBusy: qmHome.vpnState === "connecting" || qmHome.vpnState === "reconnecting" || qmHome.vpnState === "disconnecting"
                    width: 204 * qmHome.s
                    height: 54 * qmHome.s
                    radius: 27 * qmHome.s
                    scale: isFocused ? 1.04 : 1.0
                    color: isConnected ? (isFocused ? "#184A3A" : "#123429") : (isBusy ? "#2E2410" : (isFocused ? "#20314D" : "transparent"))
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : ((isConnected || isBusy) ? Math.max(1, qmHome.s) : 0)
                    border.color: isFocused ? qmHome.colFocusBorder : (isConnected ? "#34D399" : (isBusy ? "#D9A441" : "transparent"))
                    antialiasing: true
                    Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutCubic } }
                    Behavior on color { ColorAnimation { duration: 60 } }

                    Row {
                        anchors.centerIn: parent
                        spacing: 9 * qmHome.s
                        Loader {
                            width: 20 * qmHome.s; height: 20 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: (vpnChip.isConnected || vpnChip.isBusy || vpnChip.isFocused) ? 1.0 : 0.65
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = "shield"
                                item.iconColor = Qt.binding(function () {
                                    if (vpnChip.isConnected) return "#34D399"
                                    if (vpnChip.isBusy) return "#FBBF24"
                                    return "#FFFFFF"
                                })
                            }
                        }
                        Text {
                            width: Math.min(implicitWidth, 122 * qmHome.s)
                            elide: Text.ElideRight
                            text: vpnChip.isConnected
                                ? (qmHome.vpnCountry && qmHome.vpnCountry.length > 0 ? qmHome.vpnCountry : "VPN On")
                                : (vpnChip.isBusy ? (qmHome.vpnState === "disconnecting" ? "Stopping…" : "Connecting…") : "VPN")
                            color: (vpnChip.isFocused || vpnChip.isConnected) ? "#FFFFFF" : (vpnChip.isBusy ? "#FDE68A" : "#B8C6DC")
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                        Rectangle {
                            width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                            color: vpnChip.isConnected ? "#34D399" : (vpnChip.isBusy ? "#FBBF24" : "#3C4C66")
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.open && !qmHome.dimmed && !qmHome.launching && !qmHome.drawerOpen && !qmHome.runningPanelOpen && !qmHome.dockEditorOpen && !qmHome.irPanelOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.cb("onFocus", 1, 7)
                        onClicked: qmHome.cb("onActivateItem", 1, 7, "vpn:toggle")
                    }
                }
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
                    property int totalRows: Math.max(1, Math.ceil(qmHome.apps.length / 5))
                    property int startRow: qmHome.gridRowOffset + 1
                    property int endRow: Math.min(totalRows, qmHome.gridRowOffset + 3)
                    text: qmHome.apps.length + (qmHome.apps.length === 1 ? " app" : " apps")
                        + (totalRows > 3 ? ("  ·  Rows " + startRow + "–" + endRow + " of " + totalRows) : "")
                    color: qmHome.colSubtle
                    font.family: qmHome.family
                    font.pixelSize: 20 * qmHome.s
                    anchors.verticalCenter: parent.verticalCenter
                }
            }

            Row {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                spacing: 12 * qmHome.s

                // 0: Edit Home button (opens Customize Home dock editor)
                Rectangle {
                    id: drawerEditBtn
                    property bool isFocused: qmHome.drawerOpen && qmHome.drawerHeaderFocus === 0
                    height: 44 * qmHome.s
                    width: editHomeRow.width + 32 * qmHome.s
                    radius: 22 * qmHome.s
                    color: isFocused ? "#23406A" : "#152338"
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : "#345787"
                    antialiasing: true

                    Row {
                        id: editHomeRow
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Loader {
                            width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: drawerEditBtn.isFocused ? 1.0 : 0.78
                            sourceComponent: homeGlyphComp
                            onLoaded: { item.glyph = "edit"; item.iconColor = "#C6DFFF" }
                        }
                        Text {
                            text: "Edit Home"
                            color: drawerEditBtn.isFocused ? "#FFFFFF" : "#DCEBFF"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching && !qmHome.dockEditorOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.drawerHeaderFocus = 0
                        onClicked: qmHome.cb("onOpenDockEditor")
                    }
                }

                // 1: Wallpapers button (opens visual Wallpaper Picker)
                Rectangle {
                    id: drawerWpBtn
                    property bool isFocused: qmHome.drawerOpen && qmHome.drawerHeaderFocus === 1
                    height: 44 * qmHome.s
                    width: wpHdrRow.width + 32 * qmHome.s
                    radius: 22 * qmHome.s
                    color: isFocused ? "#23406A" : "#152338"
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : "#345787"
                    antialiasing: true

                    Row {
                        id: wpHdrRow
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Loader {
                            width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: drawerWpBtn.isFocused ? 1.0 : 0.78
                            sourceComponent: homeGlyphComp
                            onLoaded: { item.glyph = "wallpaper"; item.iconColor = "#C6DFFF" }
                        }
                        Text {
                            text: "Wallpapers"
                            color: drawerWpBtn.isFocused ? "#FFFFFF" : "#DCEBFF"
                            font.family: qmHome.family
                            font.pixelSize: 16 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching && !qmHome.dockEditorOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.drawerHeaderFocus = 1
                        onClicked: qmHome.cb("onOpenWpPicker")
                    }
                }

                // 2: Back to Home button
                Rectangle {
                    id: drawerBackBtn
                    property bool isFocused: qmHome.drawerOpen && qmHome.drawerHeaderFocus === 2
                    height: 44 * qmHome.s
                    width: closeRow.width + 32 * qmHome.s
                    radius: 22 * qmHome.s
                    color: isFocused ? "#243654" : "#151E2E"
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : "#2C3B56"
                    antialiasing: true

                    Row {
                        id: closeRow
                        anchors.centerIn: parent
                        spacing: 8 * qmHome.s
                        Loader {
                            width: 18 * qmHome.s; height: 18 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: drawerBackBtn.isFocused ? 1.0 : 0.80
                            sourceComponent: homeGlyphComp
                            onLoaded: { item.glyph = "back"; item.iconColor = "#FFFFFF" }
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
                        hoverEnabled: true
                        enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching && !qmHome.dockEditorOpen && !qmHome.wpPickerOpen
                        onEntered: qmHome.drawerHeaderFocus = 2
                        onClicked: qmHome.cb("onCloseDrawer")
                    }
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
                        property bool isFocused: qmHome.focusZone === 2 && qmHome.drawerHeaderFocus < 0 && qmHome.focusIndex === index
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
                                visible: !!modelData.pinned
                                height: 20 * qmHome.s
                                width: pinBadgeTxt.implicitWidth + 14 * qmHome.s
                                radius: 10 * qmHome.s
                                color: "#173257"
                                border.width: Math.max(1, qmHome.s)
                                border.color: "#3F73B8"
                                anchors.top: parent.top; anchors.topMargin: 12 * qmHome.s
                                anchors.left: parent.left; anchors.leftMargin: 12 * qmHome.s
                                antialiasing: true

                                Text {
                                    id: pinBadgeTxt
                                    anchors.centerIn: parent
                                    text: "HOME"
                                    color: "#9BC8FF"
                                    font.family: qmHome.family
                                    font.pixelSize: 10 * qmHome.s
                                    font.weight: Font.Bold
                                    font.letterSpacing: 1.0 * qmHome.s
                                }
                            }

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
                            enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching && !qmHome.dockEditorOpen && !qmHome.wpPickerOpen
                            onEntered: {
                                qmHome.drawerHeaderFocus = -1
                                qmHome.cb("onFocus", 2, index)
                            }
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
                enabled: qmHome.drawerOpen && !qmHome.dimmed && !qmHome.launching && !qmHome.dockEditorOpen && !qmHome.wpPickerOpen
                onClicked: qmHome.cb("onToggleDefaultHome")
            }
        }
    }

    // ─── Layer 5b–5e: Lazy-Loaded Modals (0 idle RAM / 0 Canvas FBOs when closed) ───
    Loader {
        id: runningModalLoader
        property var homeRef: qmHome
        property Component glyphCompRef: homeGlyphComp
        anchors.fill: parent
        z: 30
        active: qmHome.runningPanelOpen
        source: active ? "RunningPanelModal.qml?v=8.0.0" : ""
    }

    Loader {
        id: dockEditorLoader
        property var homeRef: qmHome
        property Component glyphCompRef: homeGlyphComp
        anchors.fill: parent
        z: 35
        active: qmHome.dockEditorOpen
        source: active ? "DockEditorModal.qml?v=8.0.0" : ""
    }

    Loader {
        id: wpPickerLoader
        property var homeRef: qmHome
        anchors.fill: parent
        z: 40
        active: qmHome.wpPickerOpen
        source: active ? "WallpaperPickerModal.qml?v=8.0.0" : ""
    }

    Loader {
        id: irRemoteLoader
        property var homeRef: qmHome
        property Component glyphCompRef: homeGlyphComp
        anchors.fill: parent
        z: 45
        active: qmHome.irPanelOpen
        source: active ? "IrRemoteModal.qml?v=8.0.0" : ""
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

        Rectangle {
            visible: qmHome.statusNote.length === 0
            anchors.centerIn: parent
            height: 34 * qmHome.s
            width: hintTxt.implicitWidth + 32 * qmHome.s
            radius: 17 * qmHome.s
            color: "#94090E18"
            border.width: Math.max(1, qmHome.s)
            border.color: "#24334C"
            antialiasing: true

            Text {
                id: hintTxt
                anchors.centerIn: parent
                text: qmHome.wpPickerOpen
                    ? "OK Apply Wallpaper   ·   Arrows Browse   ·   ▲ Dim / Done   ·   Back Close"
                    : (qmHome.irPanelOpen
                        ? "OK Send IR   ·   Hold OK Vol+/− Repeat   ·   Profile Switch   ·   Back Close"
                        : (qmHome.dockEditorOpen
                            ? "OK Apply   ·   Left / Right Switch List   ·   Back Done"
                            : (qmHome.drawerOpen
                                ? "OK Launch   ·   ▲ Edit Home / Wallpapers   ·   Back Home"
                                : "OK Open   ·   ▲ Top Bar   ·   Settings Quick Menu   ·   Hold Home LG Home")))
                color: "#BAC8DE"
                font.family: qmHome.family
                font.pixelSize: 14 * qmHome.s
            }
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
