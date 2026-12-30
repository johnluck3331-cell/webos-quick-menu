import QtQuick 2.4

Item {
    id: qm
    objectName: "quickMenuOverlay"
    anchors.fill: parent
    z: 0

    property real s: width > 0 ? width / 1920 : 1
    property string family: "LG Smart UI"
    property bool open: false
    property bool instantOff: false
    property var callbacks: ({})

    property string clockText: ""
    property string contextLabel: ""
    property string hdrBadge: ""
    property int focusRow: 1
    property int focusCol: 0

    property var inputs: [
        { id: "HDMI_1", appId: "com.webos.app.hdmi1", label: "HDMI 1", signal: false, current: false },
        { id: "HDMI_2", appId: "com.webos.app.hdmi2", label: "HDMI 2", signal: false, current: false },
        { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "XBOX", signal: false, current: false },
        { id: "HDMI_4", appId: "com.webos.app.hdmi4", label: "HDMI 4", signal: false, current: false }
    ]

    property int backlight: 70
    property string pictureLabel: "Standard"
    property bool picturePrev: true
    property bool pictureNext: true
    property string dimmingLabel: "Medium"
    property bool dimmingPrev: true
    property bool dimmingNext: true
    property string soundLabel: "Standard"
    property bool soundPrev: true
    property bool soundNext: true
    property bool lgSoundOn: false
    property bool haylouOn: false
    property string sleepLabel: "Off"
    property bool sleepPrev: false
    property bool sleepNext: true
    property bool defaultHomeOn: false
    property string wallpaperLabel: "Aurora"
    property bool wallpaperPrev: true
    property bool wallpaperNext: true
    property bool wallpaperDimOn: false
    property string vpnState: "disconnected"
    property string vpnCountry: ""
    property string vpnCountryCode: ""
    property string vpnIp: ""
    property string vpnQuota: ""
    property string vpnLocation: ""
    property bool gameOptAvailable: false
    property string gameOptSubtitle: "Standard · FreeSync Off"
    property string gameGenreLabel: "Standard"
    property string statusNote: ""

    readonly property string xboxLogoUrl: "file:///var/lib/webos-quick-menu/tweaks/assets/xbox-logo.png?v=7.1.0"

    // Obsidian & Glacier Blue palette
    readonly property color colText: "#F2F5FA"
    readonly property color colMuted: "#9BA9C0"
    readonly property color colSubtle: "#76859E"
    readonly property color colEyebrow: "#7D8DA8"
    readonly property color colCard: "#121826"
    readonly property color colCardBorder: "#202B40"
    readonly property color colDivider: "#1E283D"
    readonly property color colFocus: "#1F2D45"
    readonly property color colFocusBorder: "#E6F0FF"
    readonly property color colAccent: "#5EA8FF"
    readonly property color colAccentBright: "#7CC0FF"
    readonly property color colActiveBg: "#1A2E4D"
    readonly property color colSignal: "#34D399"
    readonly property color colXbox: "#4ADE80"

    visible: opacity > 0
    enabled: open
    opacity: open ? 1 : 0
    Behavior on opacity { enabled: !qm.instantOff; NumberAnimation { duration: 85; easing.type: Easing.OutCubic } }

    onOpenChanged: {
        if (open) {
            idleTimer.restart()
        } else {
            idleTimer.stop()
            noteTimer.stop()
            statusNote = ""
        }
    }

    onStatusNoteChanged: {
        if (statusNote && statusNote.length > 0) {
            noteTimer.restart()
        } else {
            noteTimer.stop()
        }
    }

    function bumpIdle() {
        if (open) idleTimer.restart()
    }

    function cb(name, a, b) {
        if (!callbacks || !callbacks[name]) return
        if (b !== undefined) callbacks[name](a, b)
        else if (a !== undefined) callbacks[name](a)
        else callbacks[name]()
    }

    Timer {
        id: idleTimer
        interval: 60000
        repeat: false
        onTriggered: {
            if (qm.open) qm.cb("onClose")
        }
    }

    Timer {
        id: noteTimer
        interval: 2200
        repeat: false
        onTriggered: qm.statusNote = ""
    }

    // Static GPU-cached vector glyph renderer (painted once on load / color change)
    Component {
        id: glyphComp
        Canvas {
            property string glyph: ""
            property color iconColor: qm.colMuted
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

                var lw = Math.max(1.5, w * 0.085)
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
                    ctx.moveTo(w * 0.31, h * 0.49)
                    ctx.lineTo(w * 0.69, h * 0.49)
                    ctx.stroke()
                } else if (g === "xbox") {
                    ctx.beginPath()
                    ctx.arc(cx, cy, w * 0.36, 0, Math.PI * 2)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.27, h * 0.27)
                    ctx.quadraticCurveTo(w * 0.50, h * 0.48, w * 0.73, h * 0.73)
                    ctx.moveTo(w * 0.73, h * 0.27)
                    ctx.quadraticCurveTo(w * 0.50, h * 0.48, w * 0.27, h * 0.73)
                    ctx.stroke()
                } else if (g === "sun") {
                    ctx.beginPath()
                    ctx.arc(cx, cy, w * 0.19, 0, Math.PI * 2)
                    ctx.stroke()
                    for (var i = 0; i < 8; i++) {
                        var ang = i * Math.PI / 4
                        ctx.beginPath()
                        ctx.moveTo(cx + Math.cos(ang) * w * 0.30, cy + Math.sin(ang) * h * 0.30)
                        ctx.lineTo(cx + Math.cos(ang) * w * 0.40, cy + Math.sin(ang) * h * 0.40)
                        ctx.stroke()
                    }
                } else if (g === "picture") {
                    rrect(w * 0.14, h * 0.22, w * 0.72, h * 0.56, w * 0.08)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.22, h * 0.67)
                    ctx.lineTo(w * 0.42, h * 0.46)
                    ctx.lineTo(w * 0.56, h * 0.60)
                    ctx.lineTo(w * 0.68, h * 0.48)
                    ctx.lineTo(w * 0.78, h * 0.60)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(w * 0.33, h * 0.37, w * 0.055, 0, Math.PI * 2)
                    ctx.fill()
                } else if (g === "dimming") {
                    var sz = w * 0.26
                    var gp = w * 0.10
                    var x0 = (w - (sz * 2 + gp)) * 0.5
                    var y0 = (h - (sz * 2 + gp)) * 0.5
                    rrect(x0, y0, sz, sz, w * 0.06)
                    ctx.fill()
                    rrect(x0 + sz + gp, y0, sz, sz, w * 0.06)
                    ctx.stroke()
                    rrect(x0, y0 + sz + gp, sz, sz, w * 0.06)
                    ctx.stroke()
                    rrect(x0 + sz + gp, y0 + sz + gp, sz, sz, w * 0.06)
                    ctx.fill()
                } else if (g === "sound") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.18, h * 0.40)
                    ctx.lineTo(w * 0.33, h * 0.40)
                    ctx.lineTo(w * 0.50, h * 0.24)
                    ctx.lineTo(w * 0.50, h * 0.76)
                    ctx.lineTo(w * 0.33, h * 0.60)
                    ctx.lineTo(w * 0.18, h * 0.60)
                    ctx.closePath()
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(w * 0.52, cy, w * 0.17, -Math.PI * 0.34, Math.PI * 0.34)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(w * 0.52, cy, w * 0.30, -Math.PI * 0.34, Math.PI * 0.34)
                    ctx.stroke()
                } else if (g === "soundbar") {
                    rrect(w * 0.10, h * 0.36, w * 0.80, h * 0.28, w * 0.09)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(w * 0.28, cy, w * 0.065, 0, Math.PI * 2)
                    ctx.fill()
                    ctx.beginPath()
                    ctx.arc(w * 0.50, cy, w * 0.065, 0, Math.PI * 2)
                    ctx.fill()
                    ctx.beginPath()
                    ctx.arc(w * 0.72, cy, w * 0.065, 0, Math.PI * 2)
                    ctx.fill()
                } else if (g === "earbuds") {
                    ctx.beginPath()
                    ctx.arc(w * 0.33, h * 0.36, w * 0.14, 0, Math.PI * 2)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.37, h * 0.50)
                    ctx.lineTo(w * 0.37, h * 0.76)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(w * 0.67, h * 0.36, w * 0.14, 0, Math.PI * 2)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.63, h * 0.50)
                    ctx.lineTo(w * 0.63, h * 0.76)
                    ctx.stroke()
                } else if (g === "sleep") {
                    ctx.beginPath()
                    ctx.arc(w * 0.52, h * 0.50, w * 0.30, Math.PI * 0.20, Math.PI * 1.82)
                    ctx.quadraticCurveTo(w * 0.44, h * 0.50, w * 0.52 + Math.cos(Math.PI * 0.20) * w * 0.30, h * 0.50 + Math.sin(Math.PI * 0.20) * w * 0.30)
                    ctx.closePath()
                    ctx.stroke()
                } else if (g === "screenoff") {
                    rrect(w * 0.14, h * 0.22, w * 0.72, h * 0.50, w * 0.08)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.38, h * 0.80)
                    ctx.lineTo(w * 0.62, h * 0.80)
                    ctx.moveTo(w * 0.24, h * 0.70)
                    ctx.lineTo(w * 0.76, h * 0.24)
                    ctx.stroke()
                } else if (g === "settings") {
                    ctx.beginPath()
                    ctx.arc(cx, cy, w * 0.15, 0, Math.PI * 2)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(cx, cy, w * 0.29, 0, Math.PI * 2)
                    ctx.stroke()
                    for (var t = 0; t < 8; t++) {
                        var a = t * Math.PI / 4
                        ctx.beginPath()
                        ctx.moveTo(cx + Math.cos(a) * w * 0.29, cy + Math.sin(a) * h * 0.29)
                        ctx.lineTo(cx + Math.cos(a) * w * 0.40, cy + Math.sin(a) * h * 0.40)
                        ctx.stroke()
                    }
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
                    ctx.beginPath()
                    ctx.moveTo(w * 0.44, h * 0.80)
                    ctx.lineTo(w * 0.44, h * 0.58)
                    ctx.lineTo(w * 0.56, h * 0.58)
                    ctx.lineTo(w * 0.56, h * 0.80)
                    ctx.stroke()
                } else if (g === "wallpaper") {
                    rrect(w * 0.14, h * 0.22, w * 0.72, h * 0.56, w * 0.10)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.arc(w * 0.34, h * 0.40, w * 0.065, 0, Math.PI * 2)
                    ctx.fill()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.20, h * 0.70)
                    ctx.lineTo(w * 0.44, h * 0.48)
                    ctx.lineTo(w * 0.60, h * 0.62)
                    ctx.lineTo(w * 0.72, h * 0.50)
                    ctx.lineTo(w * 0.82, h * 0.70)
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
                } else if (g === "gamepad") {
                    rrect(w * 0.12, h * 0.28, w * 0.76, h * 0.44, w * 0.18)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.30, h * 0.44); ctx.lineTo(w * 0.30, h * 0.58)
                    ctx.moveTo(w * 0.23, h * 0.51); ctx.lineTo(w * 0.37, h * 0.51)
                    ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.64, h * 0.46, w * 0.04, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.73, h * 0.55, w * 0.04, 0, Math.PI * 2); ctx.fill()
                } else if (g === "power") {
                    ctx.beginPath()
                    ctx.arc(cx, cy + h * 0.04, w * 0.32, -Math.PI * 0.26, Math.PI * 1.26)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(cx, h * 0.16); ctx.lineTo(cx, h * 0.48)
                    ctx.stroke()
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
                } else if (g === "minus") {
                    ctx.beginPath(); ctx.moveTo(w * 0.24, cy); ctx.lineTo(w * 0.76, cy); ctx.stroke()
                } else if (g === "plus") {
                    ctx.beginPath()
                    ctx.moveTo(cx, h * 0.24); ctx.lineTo(cx, h * 0.76)
                    ctx.moveTo(w * 0.24, cy); ctx.lineTo(w * 0.76, cy)
                    ctx.stroke()
                }
            }
        }
    }

    // Fullscreen click-outside backdrop (soft dim only on Home screen)
    Rectangle {
        anchors.fill: parent
        color: qm.contextLabel === "Home" ? "#6604070D" : "transparent"

        MouseArea {
            anchors.fill: parent
            enabled: qm.open
            onClicked: qm.cb("onClose")
        }
    }

    // Left floating Obsidian & Glacier Blue Control Center dock
    Rectangle {
        id: panel
        x: (qm.open ? 28 : -16) * qm.s
        y: 26 * qm.s
        width: 508 * qm.s
        height: 1028 * qm.s
        radius: 30 * qm.s
        border.width: Math.max(1, Math.round(1.5 * qm.s))
        border.color: "#2B374D"
        antialiasing: true
        gradient: Gradient {
            GradientStop { position: 0.0; color: "#F7111724" }
            GradientStop { position: 0.55; color: "#F70C101A" }
            GradientStop { position: 1.0; color: "#F7080B12" }
        }
        Behavior on x { enabled: !qm.instantOff; NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }

        // Subtle 1px inner top specular edge
        Rectangle {
            anchors.top: parent.top
            anchors.topMargin: Math.max(1, Math.round(qm.s))
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.leftMargin: 32 * qm.s
            anchors.rightMargin: 32 * qm.s
            height: 1
            color: "#24FFFFFF"
        }

        // Swallow clicks on empty panel background so panel stays open
        MouseArea {
            anchors.fill: parent
            enabled: qm.open
            onClicked: qm.bumpIdle()
        }

        Column {
            id: content
            anchors.fill: parent
            anchors.leftMargin: 22 * qm.s
            anchors.rightMargin: 22 * qm.s
            anchors.topMargin: 14 * qm.s
            anchors.bottomMargin: 12 * qm.s
            spacing: (qm.gameOptAvailable ? 6 : 8) * qm.s

            // Header — Clock + Live Audio & Context Pills
            Item {
                width: parent.width
                height: (qm.gameOptAvailable ? 44 : 50) * qm.s

                Text {
                    anchors.left: parent.left
                    anchors.leftMargin: 8 * qm.s
                    anchors.verticalCenter: parent.verticalCenter
                    text: qm.clockText
                    color: qm.colText
                    font.family: qm.family
                    font.pixelSize: 34 * qm.s
                    font.weight: Font.DemiBold
                }

                Row {
                    anchors.right: parent.right
                    anchors.rightMargin: 4 * qm.s
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 8 * qm.s

                    // Active audio output badge
                    Rectangle {
                        visible: qm.lgSoundOn || qm.haylouOn
                        height: 30 * qm.s
                        width: btBadgeRow.width + 20 * qm.s
                        radius: 15 * qm.s
                        color: qm.colActiveBg
                        border.width: Math.max(1, qm.s)
                        border.color: "#3F73B8"
                        antialiasing: true

                        Row {
                            id: btBadgeRow
                            anchors.centerIn: parent
                            spacing: 7 * qm.s

                            Rectangle {
                                width: 7 * qm.s
                                height: 7 * qm.s
                                radius: 3.5 * qm.s
                                color: qm.colAccentBright
                                anchors.verticalCenter: parent.verticalCenter
                                antialiasing: true
                            }
                            Text {
                                text: qm.lgSoundOn ? "LG MINI" : "Haylou"
                                color: "#D6EAFF"
                                font.family: qm.family
                                font.pixelSize: 15 * qm.s
                                font.weight: Font.DemiBold
                                anchors.verticalCenter: parent.verticalCenter
                            }
                        }
                    }

                    // HDR / DV / ALLM signal pill
                    Rectangle {
                        visible: qm.hdrBadge.length > 0
                        height: 30 * qm.s
                        width: hdrText.implicitWidth + 20 * qm.s
                        radius: 15 * qm.s
                        color: qm.hdrBadge === "DV" ? "#261B44" : "#2D220E"
                        border.width: Math.max(1, qm.s)
                        border.color: qm.hdrBadge === "DV" ? "#7C5CE6" : "#C98A28"
                        antialiasing: true

                        Text {
                            id: hdrText
                            anchors.centerIn: parent
                            text: qm.hdrBadge
                            color: qm.hdrBadge === "DV" ? "#DFD4FF" : "#FFE0A3"
                            font.family: qm.family
                            font.pixelSize: 13 * qm.s
                            font.weight: Font.Bold
                        }
                    }

                    // Active foreground app context pill
                    Rectangle {
                        visible: qm.contextLabel.length > 0
                        height: 30 * qm.s
                        width: ctxText.implicitWidth + 22 * qm.s
                        radius: 15 * qm.s
                        color: "#151D2E"
                        border.width: Math.max(1, qm.s)
                        border.color: "#26334A"
                        antialiasing: true

                        Text {
                            id: ctxText
                            anchors.centerIn: parent
                            text: qm.contextLabel
                            color: qm.colMuted
                            font.family: qm.family
                            font.pixelSize: 15 * qm.s
                            font.weight: Font.DemiBold
                        }
                    }
                }
            }

            // Row 0 — 4-Tile Inputs Dock
            Row {
                id: inputsRow
                width: parent.width
                height: (qm.gameOptAvailable ? 76 : 86) * qm.s
                spacing: 10 * qm.s

                Repeater {
                    model: qm.inputs

                    Rectangle {
                        id: inpTile
                        property bool isFocused: qm.focusRow === 0 && qm.focusCol === index
                        property bool isXbox: /xbox/i.test(modelData.label || "")
                        width: (inputsRow.width - 30 * qm.s) / 4
                        height: inputsRow.height
                        radius: 18 * qm.s
                        color: isFocused ? qm.colFocus : (modelData.current ? qm.colActiveBg : qm.colCard)
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : (modelData.current ? qm.colAccent : qm.colCardBorder)
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        // Live signal dot
                        Rectangle {
                            visible: !!modelData.signal
                            width: 8 * qm.s
                            height: 8 * qm.s
                            radius: 4 * qm.s
                            color: inpTile.isXbox ? qm.colXbox : qm.colSignal
                            anchors.top: parent.top
                            anchors.topMargin: 10 * qm.s
                            anchors.right: parent.right
                            anchors.rightMargin: 10 * qm.s
                            antialiasing: true
                        }

                        Column {
                            anchors.centerIn: parent
                            spacing: 6 * qm.s

                            Image {
                                id: inpXboxImg
                                anchors.horizontalCenter: parent.horizontalCenter
                                width: 28 * qm.s
                                height: 28 * qm.s
                                visible: inpTile.isXbox && status === Image.Ready
                                source: inpTile.isXbox ? qm.xboxLogoUrl : ""
                                fillMode: Image.PreserveAspectFit
                                asynchronous: true
                                smooth: true
                                sourceSize.width: 80
                                sourceSize.height: 80
                            }

                            Loader {
                                anchors.horizontalCenter: parent.horizontalCenter
                                width: 28 * qm.s
                                height: 28 * qm.s
                                visible: !inpTile.isXbox || inpXboxImg.status !== Image.Ready
                                opacity: inpTile.isFocused ? 1.0 : (modelData.current ? 0.95 : (modelData.signal ? 0.80 : 0.45))
                                sourceComponent: glyphComp
                                onLoaded: {
                                    item.glyph = inpTile.isXbox ? "xbox" : "hdmi"
                                    item.iconColor = Qt.binding(function () { return modelData.current ? qm.colAccentBright : qm.colText })
                                }
                            }

                            Text {
                                anchors.horizontalCenter: parent.horizontalCenter
                                width: inpTile.width - 12 * qm.s
                                horizontalAlignment: Text.AlignHCenter
                                elide: Text.ElideRight
                                text: modelData.label ? modelData.label : ("HDMI " + (index + 1))
                                color: inpTile.isFocused || modelData.current ? qm.colText : (modelData.signal ? "#C6D1E3" : qm.colMuted)
                                font.family: qm.family
                                font.pixelSize: 16 * qm.s
                                font.weight: Font.DemiBold
                            }
                        }

                        MouseArea {
                            anchors.fill: parent
                            hoverEnabled: true
                            enabled: qm.open
                            onEntered: {
                                qm.bumpIdle()
                                qm.cb("onSelectRow", 0, index)
                            }
                            onClicked: {
                                qm.bumpIdle()
                                qm.cb("onSelectInput", index)
                            }
                        }
                    }
                }
            }

            // Row 10 — Game Optimizer Bar (shown automatically when on HDMI with Game Mode active, e.g. Xbox)
            Row {
                id: gameOptRow
                visible: qm.gameOptAvailable
                width: parent.width
                height: 54 * qm.s
                spacing: 8 * qm.s

                // Col 0 — Launch native LG Game Optimizer overlay
                Rectangle {
                    id: gameOptBtn
                    property bool isFocused: qm.focusRow === 10 && qm.focusCol === 0
                    width: gameOptRow.width - 146 * qm.s
                    height: gameOptRow.height
                    radius: 18 * qm.s
                    color: isFocused ? "#18472D" : "#0F2A1B"
                    border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                    border.color: isFocused ? qm.colFocusBorder : "#2E7D4F"
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 55 } }

                    MouseArea {
                        anchors.fill: parent; hoverEnabled: true; enabled: qm.open && qm.gameOptAvailable
                        onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 10, 0) }
                        onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 10, 0); qm.cb("onActivate", 10, 0) }
                    }

                    Row {
                        anchors.left: parent.left; anchors.leftMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        spacing: 10 * qm.s
                        Rectangle {
                            width: 34 * qm.s; height: 34 * qm.s; radius: 17 * qm.s
                            color: "#153D26"
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true
                            Loader {
                                anchors.centerIn: parent
                                width: 20 * qm.s; height: 20 * qm.s
                                sourceComponent: glyphComp
                                onLoaded: {
                                    item.glyph = "gamepad"
                                    item.iconColor = "#4ADE80"
                                }
                            }
                        }
                        Column {
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 0
                            Text {
                                text: "Game Optimizer"
                                color: "#F5F8FD"
                                font.family: qm.family
                                font.pixelSize: 18 * qm.s
                                font.weight: Font.DemiBold
                            }
                            Text {
                                text: qm.gameOptSubtitle
                                color: "#A6ECC1"
                                font.family: qm.family
                                font.pixelSize: 12 * qm.s
                            }
                        }
                    }

                    Rectangle {
                        anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        height: 28 * qm.s; width: goOpenTxt.implicitWidth + 22 * qm.s; radius: 14 * qm.s
                        color: gameOptBtn.isFocused ? "#246640" : "#163D27"
                        border.width: Math.max(1, qm.s); border.color: "#3DA86A"
                        antialiasing: true
                        Text {
                            id: goOpenTxt
                            anchors.centerIn: parent
                            text: "Open ›"
                            color: "#E8FFF1"
                            font.family: qm.family
                            font.pixelSize: 13 * qm.s
                            font.weight: Font.DemiBold
                        }
                    }
                }

                // Col 1 — Quick Game Genre cycler (Standard / FPS / RPG / RTS)
                Rectangle {
                    id: gameGenreBtn
                    property bool isFocused: qm.focusRow === 10 && qm.focusCol === 1
                    width: 138 * qm.s
                    height: gameOptRow.height
                    radius: 18 * qm.s
                    color: isFocused ? "#18472D" : "#0F2A1B"
                    border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                    border.color: isFocused ? qm.colFocusBorder : "#2E7D4F"
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 55 } }

                    MouseArea {
                        anchors.fill: parent; hoverEnabled: true; enabled: qm.open && qm.gameOptAvailable
                        onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 10, 1) }
                        onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 10, 1); qm.cb("onActivate", 10, 1) }
                    }

                    Column {
                        anchors.centerIn: parent
                        spacing: 0
                        Text {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: "GENRE"
                            color: gameGenreBtn.isFocused ? "#B8FAD0" : "#7FD6A2"
                            font.family: qm.family
                            font.pixelSize: 11 * qm.s
                            font.weight: Font.Bold
                            font.letterSpacing: 1.4 * qm.s
                        }
                        Text {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: qm.gameGenreLabel
                            color: gameGenreBtn.isFocused ? "#FFFFFF" : "#ECFFF3"
                            font.family: qm.family
                            font.pixelSize: 16 * qm.s
                            font.weight: Font.DemiBold
                        }
                    }
                }
            }

            // DISPLAY Section
            Column {
                width: parent.width
                spacing: (qm.gameOptAvailable ? 5 : 7) * qm.s

                Text {
                    x: 8 * qm.s
                    text: "DISPLAY"
                    color: qm.colEyebrow
                    font.family: qm.family
                    font.pixelSize: 13 * qm.s
                    font.weight: Font.Bold
                    font.letterSpacing: 1.8 * qm.s
                }

                Rectangle {
                    width: parent.width
                    height: (qm.gameOptAvailable ? 232 : 246) * qm.s
                    radius: 20 * qm.s
                    color: qm.colCard
                    border.width: Math.max(1, qm.s)
                    border.color: qm.colCardBorder
                    antialiasing: true

                    Column {
                        anchors.fill: parent
                        anchors.margins: 8 * qm.s
                        spacing: 0

                        // Row 1 — Backlight Hero Control
                        Rectangle {
                            id: blRow
                            property bool isFocused: qm.focusRow === 1
                            width: parent.width
                            height: (qm.gameOptAvailable ? 96 : 104) * qm.s
                            radius: 15 * qm.s
                            color: isFocused ? qm.colFocus : "transparent"
                            border.width: isFocused ? Math.max(2, 2.5 * qm.s) : 0
                            border.color: isFocused ? qm.colFocusBorder : "transparent"
                            antialiasing: true
                            Behavior on color { ColorAnimation { duration: 55 } }

                            MouseArea {
                                anchors.fill: parent
                                hoverEnabled: true
                                enabled: qm.open
                                onEntered: {
                                    qm.bumpIdle()
                                    qm.cb("onSelectRow", 1, 0)
                                }
                            }

                            Item {
                                anchors.left: parent.left
                                anchors.right: parent.right
                                anchors.top: parent.top
                                anchors.leftMargin: 16 * qm.s
                                anchors.rightMargin: 10 * qm.s
                                anchors.topMargin: 14 * qm.s
                                height: 42 * qm.s

                                Row {
                                    anchors.left: parent.left
                                    anchors.verticalCenter: parent.verticalCenter
                                    spacing: 12 * qm.s

                                    Loader {
                                        width: 24 * qm.s
                                        height: 24 * qm.s
                                        anchors.verticalCenter: parent.verticalCenter
                                        opacity: blRow.isFocused ? 1.0 : 0.62
                                        sourceComponent: glyphComp
                                        onLoaded: { item.glyph = "sun"; item.iconColor = qm.colAccentBright }
                                    }

                                    Text {
                                        text: "Backlight"
                                        color: qm.colText
                                        font.family: qm.family
                                        font.pixelSize: 22 * qm.s
                                        font.weight: Font.DemiBold
                                        anchors.verticalCenter: parent.verticalCenter
                                    }
                                }

                                Row {
                                    anchors.right: parent.right
                                    anchors.verticalCenter: parent.verticalCenter
                                    spacing: 0

                                    Item {
                                        width: 38 * qm.s
                                        height: 40 * qm.s
                                        Text {
                                            anchors.centerIn: parent
                                            text: "‹"
                                            color: blRow.isFocused ? (qm.backlight > 0 ? qm.colText : "#3D485C") : "#5A657A"
                                            font.family: qm.family
                                            font.pixelSize: 28 * qm.s
                                        }
                                        MouseArea {
                                            anchors.fill: parent
                                            enabled: qm.open
                                            onClicked: {
                                                qm.bumpIdle()
                                                qm.cb("onSelectRow", 1, 0)
                                                qm.cb("onStep", 1, -1)
                                            }
                                        }
                                    }

                                    Text {
                                        width: 50 * qm.s
                                        horizontalAlignment: Text.AlignHCenter
                                        anchors.verticalCenter: parent.verticalCenter
                                        text: String(qm.backlight)
                                        color: blRow.isFocused ? qm.colAccentBright : qm.colText
                                        font.family: qm.family
                                        font.pixelSize: 24 * qm.s
                                        font.weight: Font.DemiBold
                                    }

                                    Item {
                                        width: 38 * qm.s
                                        height: 40 * qm.s
                                        Text {
                                            anchors.centerIn: parent
                                            text: "›"
                                            color: blRow.isFocused ? (qm.backlight < 100 ? qm.colText : "#3D485C") : "#5A657A"
                                            font.family: qm.family
                                            font.pixelSize: 28 * qm.s
                                        }
                                        MouseArea {
                                            anchors.fill: parent
                                            enabled: qm.open
                                            onClicked: {
                                                qm.bumpIdle()
                                                qm.cb("onSelectRow", 1, 0)
                                                qm.cb("onStep", 1, 1)
                                            }
                                        }
                                    }
                                }
                            }

                            // Thick capsule slider
                            Item {
                                id: blTrackArea
                                anchors.left: parent.left
                                anchors.right: parent.right
                                anchors.bottom: parent.bottom
                                anchors.leftMargin: 16 * qm.s
                                anchors.rightMargin: 16 * qm.s
                                anchors.bottomMargin: 16 * qm.s
                                height: 32 * qm.s

                                Rectangle {
                                    anchors.left: parent.left
                                    anchors.right: parent.right
                                    anchors.verticalCenter: parent.verticalCenter
                                    height: 16 * qm.s
                                    radius: 8 * qm.s
                                    color: "#0A0F1A"
                                    border.width: Math.max(1, qm.s)
                                    border.color: "#1B2538"
                                    antialiasing: true

                                    Rectangle {
                                        id: blFill
                                        anchors.left: parent.left
                                        anchors.top: parent.top
                                        anchors.bottom: parent.bottom
                                        width: Math.max(qm.backlight > 0 ? 16 * qm.s : 0, parent.width * Math.max(0, Math.min(1, qm.backlight / 100)))
                                        radius: 8 * qm.s
                                        antialiasing: true
                                        gradient: Gradient {
                                            GradientStop { position: 0.0; color: "#3B82F6" }
                                            GradientStop { position: 1.0; color: "#7CC0FF" }
                                        }
                                        Behavior on width { NumberAnimation { duration: 40; easing.type: Easing.OutCubic } }

                                        // Bright capsule end-cap on focus
                                        Rectangle {
                                            visible: blRow.isFocused && qm.backlight > 0
                                            width: 6 * qm.s
                                            height: 10 * qm.s
                                            radius: 3 * qm.s
                                            color: "#F2F5FA"
                                            anchors.right: parent.right
                                            anchors.rightMargin: 5 * qm.s
                                            anchors.verticalCenter: parent.verticalCenter
                                            antialiasing: true
                                        }
                                    }
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    enabled: qm.open
                                    function setFromX(mx) {
                                        var pct = Math.round(Math.max(0, Math.min(100, (mx / Math.max(1, width)) * 100)))
                                        qm.bumpIdle()
                                        qm.cb("onSelectRow", 1, 0)
                                        qm.cb("onBacklightDrag", pct)
                                    }
                                    onPressed: setFromX(mouse.x)
                                    onPositionChanged: if (pressed) setFromX(mouse.x)
                                }
                            }
                        }

                        // Divider
                        Rectangle {
                            anchors.left: parent.left
                            anchors.right: parent.right
                            anchors.leftMargin: 16 * qm.s
                            anchors.rightMargin: 16 * qm.s
                            height: 1
                            color: qm.colDivider
                            opacity: (qm.focusRow === 1 || qm.focusRow === 2) ? 0 : 1
                        }

                        // Row 2 — Picture Mode
                        Rectangle {
                            id: picRow
                            property bool isFocused: qm.focusRow === 2
                            width: parent.width
                            height: (qm.gameOptAvailable ? 60 : 63) * qm.s
                            radius: 15 * qm.s
                            color: isFocused ? qm.colFocus : "transparent"
                            border.width: isFocused ? Math.max(2, 2.5 * qm.s) : 0
                            border.color: isFocused ? qm.colFocusBorder : "transparent"
                            antialiasing: true
                            Behavior on color { ColorAnimation { duration: 55 } }

                            MouseArea {
                                anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                                onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 2, 0) }
                                onClicked: { qm.bumpIdle(); qm.cb("onActivate", 2) }
                            }

                            Row {
                                anchors.left: parent.left; anchors.leftMargin: 16 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                spacing: 12 * qm.s
                                Loader {
                                    width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                    opacity: picRow.isFocused ? 1.0 : 0.62
                                    sourceComponent: glyphComp
                                    onLoaded: { item.glyph = "picture"; item.iconColor = qm.colAccentBright }
                                }
                                Text {
                                    text: "Picture"; color: qm.colText; font.family: qm.family
                                    font.pixelSize: 22 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                                }
                            }

                            Rectangle {
                                anchors.right: parent.right; anchors.rightMargin: 10 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                width: 214 * qm.s; height: 40 * qm.s; radius: 20 * qm.s
                                color: picRow.isFocused ? "#151F30" : "transparent"
                                border.width: picRow.isFocused ? Math.max(1, qm.s) : 0
                                border.color: "#2F4261"
                                antialiasing: true

                                Row {
                                    anchors.fill: parent
                                    Item {
                                        width: 34 * qm.s; height: parent.height
                                        Text { anchors.centerIn: parent; text: "‹"; color: picRow.isFocused ? (qm.picturePrev ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 2, 0); qm.cb("onStep", 2, -1) } }
                                    }
                                    Text {
                                        width: 146 * qm.s; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; elide: Text.ElideRight
                                        text: qm.pictureLabel; color: picRow.isFocused ? qm.colText : qm.colMuted; font.family: qm.family; font.pixelSize: 19 * qm.s; font.weight: picRow.isFocused ? Font.DemiBold : Font.Normal
                                    }
                                    Item {
                                        width: 34 * qm.s; height: parent.height
                                        Text { anchors.centerIn: parent; text: "›"; color: picRow.isFocused ? (qm.pictureNext ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 2, 0); qm.cb("onStep", 2, 1) } }
                                    }
                                }
                            }
                        }

                        // Divider
                        Rectangle {
                            anchors.left: parent.left
                            anchors.right: parent.right
                            anchors.leftMargin: 16 * qm.s
                            anchors.rightMargin: 16 * qm.s
                            height: 1
                            color: qm.colDivider
                            opacity: (qm.focusRow === 2 || qm.focusRow === 3) ? 0 : 1
                        }

                        // Row 3 — Local Dimming
                        Rectangle {
                            id: dimRow
                            property bool isFocused: qm.focusRow === 3
                            width: parent.width
                            height: (qm.gameOptAvailable ? 60 : 63) * qm.s
                            radius: 15 * qm.s
                            color: isFocused ? qm.colFocus : "transparent"
                            border.width: isFocused ? Math.max(2, 2.5 * qm.s) : 0
                            border.color: isFocused ? qm.colFocusBorder : "transparent"
                            antialiasing: true
                            Behavior on color { ColorAnimation { duration: 55 } }

                            MouseArea {
                                anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                                onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 3, 0) }
                                onClicked: { qm.bumpIdle(); qm.cb("onActivate", 3) }
                            }

                            Row {
                                anchors.left: parent.left; anchors.leftMargin: 16 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                spacing: 12 * qm.s
                                Loader {
                                    width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                    opacity: dimRow.isFocused ? 1.0 : 0.62
                                    sourceComponent: glyphComp
                                    onLoaded: { item.glyph = "dimming"; item.iconColor = qm.colAccentBright }
                                }
                                Text {
                                    text: "Local dimming"; color: qm.colText; font.family: qm.family
                                    font.pixelSize: 22 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                                }
                            }

                            Rectangle {
                                anchors.right: parent.right; anchors.rightMargin: 10 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                width: 178 * qm.s; height: 40 * qm.s; radius: 20 * qm.s
                                color: dimRow.isFocused ? "#151F30" : "transparent"
                                border.width: dimRow.isFocused ? Math.max(1, qm.s) : 0
                                border.color: "#2F4261"
                                antialiasing: true

                                Row {
                                    anchors.fill: parent
                                    Item {
                                        width: 34 * qm.s; height: parent.height
                                        Text { anchors.centerIn: parent; text: "‹"; color: dimRow.isFocused ? (qm.dimmingPrev ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 3, 0); qm.cb("onStep", 3, -1) } }
                                    }
                                    Text {
                                        width: 110 * qm.s; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; elide: Text.ElideRight
                                        text: qm.dimmingLabel; color: dimRow.isFocused ? qm.colText : qm.colMuted; font.family: qm.family; font.pixelSize: 19 * qm.s; font.weight: dimRow.isFocused ? Font.DemiBold : Font.Normal
                                    }
                                    Item {
                                        width: 34 * qm.s; height: parent.height
                                        Text { anchors.centerIn: parent; text: "›"; color: dimRow.isFocused ? (qm.dimmingNext ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 3, 0); qm.cb("onStep", 3, 1) } }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // AUDIO Section
            Column {
                width: parent.width
                spacing: (qm.gameOptAvailable ? 5 : 7) * qm.s

                Text {
                    x: 8 * qm.s
                    text: "AUDIO"
                    color: qm.colEyebrow
                    font.family: qm.family
                    font.pixelSize: 13 * qm.s
                    font.weight: Font.Bold
                    font.letterSpacing: 1.8 * qm.s
                }

                // Row 4 — Sound Mode Card
                Rectangle {
                    id: sndRow
                    property bool isFocused: qm.focusRow === 4
                    width: parent.width
                    height: (qm.gameOptAvailable ? 54 : 60) * qm.s
                    radius: 20 * qm.s
                    color: isFocused ? qm.colFocus : qm.colCard
                    border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                    border.color: isFocused ? qm.colFocusBorder : qm.colCardBorder
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 55 } }

                    MouseArea {
                        anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                        onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 4, 0) }
                        onClicked: { qm.bumpIdle(); qm.cb("onActivate", 4) }
                    }

                    Row {
                        anchors.left: parent.left; anchors.leftMargin: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        spacing: 12 * qm.s
                        Loader {
                            width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: sndRow.isFocused ? 1.0 : 0.62
                            sourceComponent: glyphComp
                            onLoaded: { item.glyph = "sound"; item.iconColor = qm.colAccentBright }
                        }
                        Text {
                            text: "Sound"; color: qm.colText; font.family: qm.family
                            font.pixelSize: 22 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    Rectangle {
                        anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        width: 224 * qm.s; height: 40 * qm.s; radius: 20 * qm.s
                        color: sndRow.isFocused ? "#151F30" : "transparent"
                        border.width: sndRow.isFocused ? Math.max(1, qm.s) : 0
                        border.color: "#2F4261"
                        antialiasing: true

                        Row {
                            anchors.fill: parent
                            Item {
                                width: 34 * qm.s; height: parent.height
                                Text { anchors.centerIn: parent; text: "‹"; color: sndRow.isFocused ? (qm.soundPrev ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 4, 0); qm.cb("onStep", 4, -1) } }
                            }
                            Text {
                                width: 156 * qm.s; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; elide: Text.ElideRight
                                text: qm.soundLabel; color: sndRow.isFocused ? qm.colText : qm.colMuted; font.family: qm.family; font.pixelSize: 19 * qm.s; font.weight: sndRow.isFocused ? Font.DemiBold : Font.Normal
                            }
                            Item {
                                width: 34 * qm.s; height: parent.height
                                Text { anchors.centerIn: parent; text: "›"; color: sndRow.isFocused ? (qm.soundNext ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 4, 0); qm.cb("onStep", 4, 1) } }
                            }
                        }
                    }
                }

                // Row 5 — 2-Column Bluetooth Quick-Tiles
                Row {
                    id: btRow
                    width: parent.width
                    height: (qm.gameOptAvailable ? 84 : 92) * qm.s
                    spacing: 10 * qm.s

                    // Col 0 — LG Sound (LG MINI)
                    Rectangle {
                        id: lgTile
                        property bool isFocused: qm.focusRow === 5 && qm.focusCol === 0
                        width: (btRow.width - 10 * qm.s) / 2
                        height: btRow.height
                        radius: 20 * qm.s
                        color: qm.lgSoundOn ? (isFocused ? "#213A61" : qm.colActiveBg) : (isFocused ? qm.colFocus : qm.colCard)
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : (qm.lgSoundOn ? qm.colAccent : qm.colCardBorder)
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                            onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 5, 0) }
                            onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 5, 0); qm.cb("onActivate", 5, 0) }
                        }

                        // Icon badge
                        Rectangle {
                            anchors.top: parent.top; anchors.topMargin: 14 * qm.s
                            anchors.left: parent.left; anchors.leftMargin: 16 * qm.s
                            width: 38 * qm.s; height: 38 * qm.s; radius: 19 * qm.s
                            color: qm.lgSoundOn ? qm.colAccent : "#1B2436"
                            antialiasing: true
                            Loader {
                                anchors.centerIn: parent; width: 22 * qm.s; height: 22 * qm.s
                                sourceComponent: glyphComp
                                onLoaded: {
                                    item.glyph = "soundbar"
                                    item.iconColor = Qt.binding(function () { return qm.lgSoundOn ? "#08101E" : "#C6D1E3" })
                                }
                            }
                        }

                        // Status pill
                        Rectangle {
                            anchors.top: parent.top; anchors.topMargin: 18 * qm.s
                            anchors.right: parent.right; anchors.rightMargin: 16 * qm.s
                            width: 50 * qm.s; height: 26 * qm.s; radius: 13 * qm.s
                            color: qm.lgSoundOn ? "#264B80" : "#182132"
                            border.width: Math.max(1, qm.s)
                            border.color: qm.lgSoundOn ? qm.colAccent : "#27334A"
                            antialiasing: true
                            Text {
                                anchors.centerIn: parent
                                text: qm.lgSoundOn ? "On" : "Off"
                                color: qm.lgSoundOn ? "#E8F3FF" : qm.colMuted
                                font.family: qm.family; font.pixelSize: 14 * qm.s; font.weight: Font.DemiBold
                            }
                        }

                        Column {
                            anchors.bottom: parent.bottom; anchors.bottomMargin: 10 * qm.s
                            anchors.left: parent.left; anchors.leftMargin: 16 * qm.s
                            spacing: 0
                            Text {
                                text: "LG Sound"; color: qm.colText; font.family: qm.family
                                font.pixelSize: 18 * qm.s; font.weight: Font.DemiBold
                            }
                            Text {
                                text: "LG MINI"; color: qm.lgSoundOn ? "#9BC8FF" : qm.colSubtle; font.family: qm.family
                                font.pixelSize: 13 * qm.s
                            }
                        }
                    }

                    // Col 1 — Haylou (GT7 Neo)
                    Rectangle {
                        id: haylouTile
                        property bool isFocused: qm.focusRow === 5 && qm.focusCol === 1
                        width: (btRow.width - 10 * qm.s) / 2
                        height: btRow.height
                        radius: 20 * qm.s
                        color: qm.haylouOn ? (isFocused ? "#213A61" : qm.colActiveBg) : (isFocused ? qm.colFocus : qm.colCard)
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : (qm.haylouOn ? qm.colAccent : qm.colCardBorder)
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                            onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 5, 1) }
                            onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 5, 1); qm.cb("onActivate", 5, 1) }
                        }

                        // Icon badge
                        Rectangle {
                            anchors.top: parent.top; anchors.topMargin: 14 * qm.s
                            anchors.left: parent.left; anchors.leftMargin: 16 * qm.s
                            width: 38 * qm.s; height: 38 * qm.s; radius: 19 * qm.s
                            color: qm.haylouOn ? qm.colAccent : "#1B2436"
                            antialiasing: true
                            Loader {
                                anchors.centerIn: parent; width: 22 * qm.s; height: 22 * qm.s
                                sourceComponent: glyphComp
                                onLoaded: {
                                    item.glyph = "earbuds"
                                    item.iconColor = Qt.binding(function () { return qm.haylouOn ? "#08101E" : "#C6D1E3" })
                                }
                            }
                        }

                        // Status pill
                        Rectangle {
                            anchors.top: parent.top; anchors.topMargin: 18 * qm.s
                            anchors.right: parent.right; anchors.rightMargin: 16 * qm.s
                            width: 50 * qm.s; height: 26 * qm.s; radius: 13 * qm.s
                            color: qm.haylouOn ? "#264B80" : "#182132"
                            border.width: Math.max(1, qm.s)
                            border.color: qm.haylouOn ? qm.colAccent : "#27334A"
                            antialiasing: true
                            Text {
                                anchors.centerIn: parent
                                text: qm.haylouOn ? "On" : "Off"
                                color: qm.haylouOn ? "#E8F3FF" : qm.colMuted
                                font.family: qm.family; font.pixelSize: 14 * qm.s; font.weight: Font.DemiBold
                            }
                        }

                        Column {
                            anchors.bottom: parent.bottom; anchors.bottomMargin: 10 * qm.s
                            anchors.left: parent.left; anchors.leftMargin: 16 * qm.s
                            spacing: 0
                            Text {
                                text: "Haylou"; color: qm.colText; font.family: qm.family
                                font.pixelSize: 18 * qm.s; font.weight: Font.DemiBold
                            }
                            Text {
                                text: "GT7 Neo"; color: qm.haylouOn ? "#9BC8FF" : qm.colSubtle; font.family: qm.family
                                font.pixelSize: 13 * qm.s
                            }
                        }
                    }
                }

                // Row 11 — LG MINI IR Quick Bar (Power | Vol- | Vol+ | Mute | Func)
                Row {
                    id: irQuickRow
                    width: parent.width
                    height: (qm.gameOptAvailable ? 44 : 48) * qm.s
                    spacing: 6 * qm.s

                    Repeater {
                        model: [
                            { label: "Power", glyph: "power", tone: "danger" },
                            { label: "Vol-", glyph: "minus", tone: "accent" },
                            { label: "Vol+", glyph: "plus", tone: "accent" },
                            { label: "Mute", glyph: "mute", tone: "neutral" },
                            { label: "Func", glyph: "hdmi", tone: "neutral" }
                        ]

                        Rectangle {
                            id: qIrBtn
                            property bool isFocused: qm.focusRow === 11 && qm.focusCol === index
                            property bool isDanger: modelData.tone === "danger"
                            property bool isAccent: modelData.tone === "accent"
                            width: (irQuickRow.width - 24 * qm.s) / 5
                            height: irQuickRow.height
                            radius: 15 * qm.s
                            color: isDanger
                                ? (isFocused ? "#6E1D2A" : "#341219")
                                : (isAccent
                                    ? (isFocused ? "#1E467A" : "#142742")
                                    : (isFocused ? qm.colFocus : qm.colCard))
                            border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                            border.color: isFocused
                                ? qm.colFocusBorder
                                : (isDanger ? "#8F2D3C" : (isAccent ? "#2E5A94" : qm.colCardBorder))
                            antialiasing: true
                            Behavior on color { ColorAnimation { duration: 55 } }

                            MouseArea {
                                anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                                onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 11, index) }
                                onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 11, index); qm.cb("onActivate", 11, index) }
                            }

                            Row {
                                anchors.centerIn: parent
                                spacing: 5 * qm.s
                                Loader {
                                    width: 15 * qm.s; height: 15 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                    opacity: qIrBtn.isFocused ? 1.0 : 0.78
                                    sourceComponent: glyphComp
                                    onLoaded: {
                                        item.glyph = modelData.glyph
                                        item.iconColor = qIrBtn.isDanger ? "#FF9EAA" : (qIrBtn.isAccent ? qm.colAccentBright : "#DCE7F7")
                                    }
                                }
                                Text {
                                    text: modelData.label
                                    color: qIrBtn.isFocused ? "#FFFFFF" : (qIrBtn.isDanger ? "#FFE1E6" : "#DCE7F7")
                                    font.family: qm.family
                                    font.pixelSize: 13 * qm.s
                                    font.weight: Font.DemiBold
                                    anchors.verticalCenter: parent.verticalCenter
                                }
                            }
                        }
                    }
                }
            }

            // SYSTEM Section
            Column {
                width: parent.width
                spacing: (qm.gameOptAvailable ? 5 : 7) * qm.s

                Text {
                    x: 8 * qm.s
                    text: "SYSTEM"
                    color: qm.colEyebrow
                    font.family: qm.family
                    font.pixelSize: 13 * qm.s
                    font.weight: Font.Bold
                    font.letterSpacing: 1.8 * qm.s
                }

                // Row 6 — Sleep timer Card
                Rectangle {
                    id: slpRow
                    property bool isFocused: qm.focusRow === 6
                    property bool isActive: qm.sleepLabel !== "Off"
                    width: parent.width
                    height: (qm.gameOptAvailable ? 50 : 52) * qm.s
                    radius: 20 * qm.s
                    color: isFocused ? qm.colFocus : qm.colCard
                    border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                    border.color: isFocused ? qm.colFocusBorder : (isActive ? "#3A6CA8" : qm.colCardBorder)
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 55 } }

                    MouseArea {
                        anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                        onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 6, 0) }
                        onClicked: { qm.bumpIdle(); qm.cb("onActivate", 6) }
                    }

                    Row {
                        anchors.left: parent.left; anchors.leftMargin: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        spacing: 12 * qm.s
                        Loader {
                            width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: (slpRow.isFocused || slpRow.isActive) ? 1.0 : 0.62
                            sourceComponent: glyphComp
                            onLoaded: { item.glyph = "sleep"; item.iconColor = qm.colAccentBright }
                        }
                        Text {
                            text: "Sleep timer"; color: qm.colText; font.family: qm.family
                            font.pixelSize: 22 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    Rectangle {
                        anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        width: 178 * qm.s; height: 40 * qm.s; radius: 20 * qm.s
                        color: slpRow.isFocused ? "#151F30" : (slpRow.isActive ? "#172A45" : "transparent")
                        border.width: (slpRow.isFocused || slpRow.isActive) ? Math.max(1, qm.s) : 0
                        border.color: slpRow.isActive ? "#3F73B8" : "#2F4261"
                        antialiasing: true

                        Row {
                            anchors.fill: parent
                            Item {
                                width: 34 * qm.s; height: parent.height
                                Text { anchors.centerIn: parent; text: "‹"; color: slpRow.isFocused ? (qm.sleepPrev ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 6, 0); qm.cb("onStep", 6, -1) } }
                            }
                            Text {
                                width: 110 * qm.s; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; elide: Text.ElideRight
                                text: qm.sleepLabel; color: slpRow.isActive ? qm.colAccentBright : (slpRow.isFocused ? qm.colText : qm.colMuted); font.family: qm.family; font.pixelSize: 19 * qm.s; font.weight: (slpRow.isFocused || slpRow.isActive) ? Font.DemiBold : Font.Normal
                            }
                            Item {
                                width: 34 * qm.s; height: parent.height
                                Text { anchors.centerIn: parent; text: "›"; color: slpRow.isFocused ? (qm.sleepNext ? qm.colText : "#3D485C") : "#5A657A"; font.family: qm.family; font.pixelSize: 26 * qm.s }
                                MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 6, 0); qm.cb("onStep", 6, 1) } }
                            }
                        }
                    }
                }

                // Row 7 — WolfWire VPN (live status + Connect/Disconnect)
                Rectangle {
                    id: vpnRow
                    property bool isFocused: qm.focusRow === 7
                    property bool isConnected: qm.vpnState === "connected"
                    property bool isBusy: qm.vpnState === "connecting" || qm.vpnState === "reconnecting" || qm.vpnState === "disconnecting"
                    width: parent.width
                    height: (qm.gameOptAvailable ? 52 : 54) * qm.s
                    radius: 18 * qm.s
                    color: isConnected ? (isFocused ? "#153B2E" : "#102A22") : (isBusy ? (isFocused ? "#352C16" : "#251F10") : (isFocused ? qm.colFocus : qm.colCard))
                    border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                    border.color: isFocused ? qm.colFocusBorder : (isConnected ? "#34D399" : (isBusy ? "#D9A441" : qm.colCardBorder))
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 55 } }

                    MouseArea {
                        anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                        onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 7, 0) }
                        onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 7, 0); qm.cb("onActivate", 7, 0) }
                    }

                    Row {
                        anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        spacing: 11 * qm.s
                        Loader {
                            width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                            opacity: (vpnRow.isConnected || vpnRow.isBusy || vpnRow.isFocused) ? 1.0 : 0.62
                            sourceComponent: glyphComp
                            onLoaded: {
                                item.glyph = "shield"
                                item.iconColor = Qt.binding(function () {
                                    if (vpnRow.isConnected) return "#34D399"
                                    if (vpnRow.isBusy) return "#FBBF24"
                                    return qm.colAccentBright
                                })
                            }
                        }
                        Column {
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 0
                            Text {
                                text: "WolfWire VPN"
                                color: qm.colText
                                font.family: qm.family
                                font.pixelSize: 20 * qm.s
                                font.weight: Font.DemiBold
                            }
                            Text {
                                visible: vpnRow.isConnected || vpnRow.isBusy
                                text: vpnRow.isConnected
                                    ? ((qm.vpnCountry || qm.vpnCountryCode || qm.vpnLocation || "Protected") + (qm.vpnIp.length > 0 ? (" · " + qm.vpnIp) : ""))
                                    : (qm.vpnState === "disconnecting" ? "Disconnecting..." : "Connecting...")
                                color: vpnRow.isConnected ? "#8CE6C2" : "#FCD34D"
                                font.family: qm.family
                                font.pixelSize: 12 * qm.s
                            }
                        }
                    }

                    Row {
                        anchors.right: parent.right; anchors.rightMargin: 16 * qm.s; anchors.verticalCenter: parent.verticalCenter
                        spacing: 10 * qm.s

                        Text {
                            text: vpnRow.isConnected ? (qm.vpnCountryCode.length > 0 ? qm.vpnCountryCode : "On") : (vpnRow.isBusy ? "..." : "Off")
                            color: vpnRow.isConnected ? "#D8FBEF" : (vpnRow.isBusy ? "#FCD34D" : qm.colMuted)
                            font.family: qm.family; font.pixelSize: 16 * qm.s; font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }

                        Rectangle {
                            width: 48 * qm.s; height: 26 * qm.s; radius: 13 * qm.s
                            color: vpnRow.isConnected ? "#10B981" : (vpnRow.isBusy ? "#B48322" : "#182132")
                            border.width: Math.max(1, qm.s)
                            border.color: vpnRow.isConnected ? "#6EE7B7" : (vpnRow.isBusy ? "#FCD34D" : "#2D3B55")
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true

                            Rectangle {
                                width: 18 * qm.s; height: 18 * qm.s; radius: 9 * qm.s
                                y: 4 * qm.s
                                x: ((vpnRow.isConnected || qm.vpnState === "connecting" || qm.vpnState === "reconnecting") ? 26 : 4) * qm.s
                                color: vpnRow.isConnected ? "#06150F" : "#A9B6CC"
                                antialiasing: true
                                Behavior on x { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
                            }
                        }
                    }
                }

                // Row 8 — Wallpaper Switcher (col 0) + Optional Dim toggle (col 1)
                Row {
                    id: wpRow
                    width: parent.width
                    height: (qm.gameOptAvailable ? 50 : 52) * qm.s
                    spacing: 8 * qm.s

                    // Col 0 — Wallpaper preset cycler
                    Rectangle {
                        id: wpCard
                        property bool isFocused: qm.focusRow === 8 && qm.focusCol === 0
                        width: wpRow.width - 96 * qm.s
                        height: wpRow.height
                        radius: 18 * qm.s
                        color: isFocused ? qm.colFocus : qm.colCard
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : qm.colCardBorder
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                            onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0) }
                            onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0); qm.cb("onActivate", 8, 0) }
                        }

                        Row {
                            anchors.left: parent.left; anchors.leftMargin: 18 * qm.s; anchors.verticalCenter: parent.verticalCenter
                            spacing: 10 * qm.s
                            Loader {
                                width: 20 * qm.s; height: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                opacity: wpCard.isFocused ? 1.0 : 0.62
                                sourceComponent: glyphComp
                                onLoaded: { item.glyph = "wallpaper"; item.iconColor = qm.colAccentBright }
                            }
                            Text {
                                text: "Wallpaper"; color: qm.colText; font.family: qm.family
                                font.pixelSize: 20 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                            }
                        }

                        Rectangle {
                            anchors.right: parent.right; anchors.rightMargin: 10 * qm.s; anchors.verticalCenter: parent.verticalCenter
                            width: 192 * qm.s; height: 36 * qm.s; radius: 18 * qm.s
                            color: wpCard.isFocused ? "#151F30" : "transparent"
                            border.width: wpCard.isFocused ? Math.max(1, qm.s) : 0
                            border.color: "#2F4261"
                            antialiasing: true

                            Row {
                                anchors.fill: parent
                                Item {
                                    width: 30 * qm.s; height: parent.height
                                    Text { anchors.centerIn: parent; text: "‹"; color: wpCard.isFocused ? qm.colText : "#5A657A"; font.family: qm.family; font.pixelSize: 22 * qm.s }
                                    MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0); qm.cb("onStep", 8, -1) } }
                                }
                                Text {
                                    width: 132 * qm.s; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; elide: Text.ElideRight
                                    text: qm.wallpaperLabel; color: wpCard.isFocused ? qm.colText : "#A8B8CF"; font.family: qm.family; font.pixelSize: 17 * qm.s; font.weight: wpCard.isFocused ? Font.DemiBold : Font.Normal
                                }
                                Item {
                                    width: 30 * qm.s; height: parent.height
                                    Text { anchors.centerIn: parent; text: "›"; color: wpCard.isFocused ? qm.colText : "#5A657A"; font.family: qm.family; font.pixelSize: 22 * qm.s }
                                    MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0); qm.cb("onStep", 8, 1) } }
                                }
                            }
                        }
                    }

                    // Col 1 — Optional dark readability scrim toggle
                    Rectangle {
                        id: wpDimBtn
                        property bool isFocused: qm.focusRow === 8 && qm.focusCol === 1
                        width: 88 * qm.s
                        height: wpRow.height
                        radius: 18 * qm.s
                        color: qm.wallpaperDimOn ? (isFocused ? "#213A61" : qm.colActiveBg) : (isFocused ? qm.colFocus : qm.colCard)
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : (qm.wallpaperDimOn ? qm.colAccent : qm.colCardBorder)
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                            onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 1) }
                            onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 1); qm.cb("onActivate", 8, 1) }
                        }

                        Column {
                            anchors.centerIn: parent
                            spacing: 0
                            Text {
                                anchors.horizontalCenter: parent.horizontalCenter
                                text: "Dim"
                                color: (qm.wallpaperDimOn || wpDimBtn.isFocused) ? qm.colText : qm.colMuted
                                font.family: qm.family; font.pixelSize: 16 * qm.s; font.weight: Font.DemiBold
                            }
                            Text {
                                anchors.horizontalCenter: parent.horizontalCenter
                                text: qm.wallpaperDimOn ? "On" : "Off"
                                color: qm.wallpaperDimOn ? qm.colAccentBright : qm.colSubtle
                                font.family: qm.family; font.pixelSize: 12 * qm.s
                            }
                        }
                    }
                }

                // Row 9 — 2-Column Footer Action Dock
                Row {
                    id: footerRow
                    width: parent.width
                    height: (qm.gameOptAvailable ? 54 : 56) * qm.s
                    spacing: 10 * qm.s

                    // Col 0 — Screen off
                    Rectangle {
                        id: screenOffBtn
                        property bool isFocused: qm.focusRow === 9 && qm.focusCol === 0
                        width: (footerRow.width - 10 * qm.s) / 2
                        height: footerRow.height
                        radius: 20 * qm.s
                        color: isFocused ? qm.colFocus : qm.colCard
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : qm.colCardBorder
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                            onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 9, 0) }
                            onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 9, 0); qm.cb("onActivate", 9, 0) }
                        }

                        Row {
                            anchors.centerIn: parent
                            spacing: 10 * qm.s
                            Loader {
                                width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                opacity: screenOffBtn.isFocused ? 1.0 : 0.65
                                sourceComponent: glyphComp
                                onLoaded: { item.glyph = "screenoff"; item.iconColor = qm.colAccentBright }
                            }
                            Text {
                                text: "Screen off"; color: screenOffBtn.isFocused ? qm.colText : "#D4DBE8"; font.family: qm.family
                                font.pixelSize: 19 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                            }
                        }
                    }

                    // Col 1 — LG Settings
                    Rectangle {
                        id: settingsBtn
                        property bool isFocused: qm.focusRow === 9 && qm.focusCol === 1
                        width: (footerRow.width - 10 * qm.s) / 2
                        height: footerRow.height
                        radius: 20 * qm.s
                        color: isFocused ? qm.colFocus : qm.colCard
                        border.width: isFocused ? Math.max(2, 2.5 * qm.s) : Math.max(1, qm.s)
                        border.color: isFocused ? qm.colFocusBorder : qm.colCardBorder
                        antialiasing: true
                        Behavior on color { ColorAnimation { duration: 55 } }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                            onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 9, 1) }
                            onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 9, 1); qm.cb("onActivate", 9, 1) }
                        }

                        Row {
                            anchors.centerIn: parent
                            spacing: 10 * qm.s
                            Loader {
                                width: 22 * qm.s; height: 22 * qm.s; anchors.verticalCenter: parent.verticalCenter
                                opacity: settingsBtn.isFocused ? 1.0 : 0.65
                                sourceComponent: glyphComp
                                onLoaded: { item.glyph = "settings"; item.iconColor = qm.colAccentBright }
                            }
                            Text {
                                text: "LG Settings"; color: settingsBtn.isFocused ? qm.colText : "#D4DBE8"; font.family: qm.family
                                font.pixelSize: 19 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter
                            }
                        }
                    }
                }
            }

            // Bottom status toast / micro-hint
            Item {
                width: parent.width
                height: (qm.gameOptAvailable ? 32 : 36) * qm.s

                Rectangle {
                    visible: qm.statusNote.length > 0
                    anchors.centerIn: parent
                    height: 34 * qm.s
                    width: Math.min(parent.width, toastText.implicitWidth + 32 * qm.s)
                    radius: 17 * qm.s
                    color: "#192B47"
                    border.width: Math.max(1, qm.s)
                    border.color: "#4A80C4"
                    antialiasing: true

                    Text {
                        id: toastText
                        anchors.centerIn: parent
                        text: qm.statusNote
                        color: "#EAF3FF"
                        font.family: qm.family
                        font.pixelSize: 16 * qm.s
                        font.weight: Font.DemiBold
                    }
                }

                Text {
                    visible: qm.statusNote.length === 0
                    anchors.centerIn: parent
                    width: parent.width - 12 * qm.s
                    horizontalAlignment: Text.AlignHCenter
                    elide: Text.ElideRight
                    text: "◀ ▶ Adjust   ·   OK Toggle   ·   Hold Settings: LG"
                    color: qm.colSubtle
                    font.family: qm.family
                    font.pixelSize: 15 * qm.s
                }
            }
        }
    }
}
