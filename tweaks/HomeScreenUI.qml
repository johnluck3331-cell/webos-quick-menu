import QtQuick 2.4

Item {
    id: qmHome
    objectName: "quickMenuHomeOverlay"
    anchors.fill: parent
    z: 9990

    property real s: width > 0 ? width / 1920 : 1
    property string family: "LG Smart UI"
    property bool open: false
    property bool dimmed: false
    property var callbacks: ({})

    property string clockText: ""
    property string dateText: ""
    property string greetingText: ""
    property string resumeAppId: ""
    property string resumeTitle: ""
    property string networkType: ""
    property bool lgSoundOn: false
    property bool haylouOn: false

    property var inputs: [
        { id: "HDMI_1", appId: "com.webos.app.hdmi1", label: "HDMI 1", signal: false, current: false },
        { id: "HDMI_2", appId: "com.webos.app.hdmi2", label: "HDMI 2", signal: false, current: false },
        { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "Xbox", signal: false, current: false },
        { id: "HDMI_4", appId: "com.webos.app.hdmi4", label: "HDMI 4", signal: false, current: false }
    ]
    property var heroItems: []
    property var apps: []

    property int focusZone: 0 // 0: hero, 1: inputs & quick controls (8 tiles), 2: all apps grid
    property int focusIndex: 0
    property int gridRowOffset: 0
    property string statusNote: ""

    // Obsidian & Glacier Blue palette (matches QuickMenuUI v3.1.0)
    readonly property color colText: "#F2F5FA"
    readonly property color colMuted: "#8B97AD"
    readonly property color colSubtle: "#5E6B82"
    readonly property color colEyebrow: "#6C7A93"
    readonly property color colCard: "#111827"
    readonly property color colCardBorder: "#1F2B40"
    readonly property color colFocus: "#1D2940"
    readonly property color colFocusBorder: "#D8E8FF"
    readonly property color colAccent: "#5EA8FF"
    readonly property color colAccentBright: "#7CC0FF"
    readonly property color colActiveBg: "#1A2E4D"
    readonly property color colSignal: "#34D399"
    readonly property color colXbox: "#4ADE80"

    visible: opacity > 0
    enabled: open
    opacity: open ? 1 : 0
    Behavior on opacity { NumberAnimation { duration: 130; easing.type: Easing.OutCubic } }

    onOpenChanged: {
        if (!open) {
            noteTimer.stop()
            statusNote = ""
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

    function cb(name, a, b) {
        if (!callbacks || !callbacks[name]) return
        if (b !== undefined) callbacks[name](a, b)
        else if (a !== undefined) callbacks[name](a)
        else callbacks[name]()
    }

    Timer {
        id: noteTimer
        interval: 2200
        repeat: false
        onTriggered: qmHome.statusNote = ""
    }

    // Static GPU-cached vector glyph component (zero per-frame overhead)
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
                } else if (g === "soundbar") {
                    rrect(w * 0.10, h * 0.36, w * 0.80, h * 0.28, w * 0.09)
                    ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.28, cy, w * 0.065, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.50, cy, w * 0.065, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.72, cy, w * 0.065, 0, Math.PI * 2); ctx.fill()
                } else if (g === "earbuds") {
                    ctx.beginPath(); ctx.arc(w * 0.33, h * 0.36, w * 0.14, 0, Math.PI * 2); ctx.stroke()
                    ctx.beginPath(); ctx.moveTo(w * 0.37, h * 0.50); ctx.lineTo(w * 0.37, h * 0.76); ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.67, h * 0.36, w * 0.14, 0, Math.PI * 2); ctx.stroke()
                    ctx.beginPath(); ctx.moveTo(w * 0.63, h * 0.50); ctx.lineTo(w * 0.63, h * 0.76); ctx.stroke()
                } else if (g === "sliders") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.18, h * 0.30); ctx.lineTo(w * 0.82, h * 0.30)
                    ctx.moveTo(w * 0.18, h * 0.50); ctx.lineTo(w * 0.82, h * 0.50)
                    ctx.moveTo(w * 0.18, h * 0.70); ctx.lineTo(w * 0.82, h * 0.70)
                    ctx.stroke()
                    ctx.beginPath(); ctx.arc(w * 0.36, h * 0.30, w * 0.08, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.66, h * 0.50, w * 0.08, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(w * 0.44, h * 0.70, w * 0.08, 0, Math.PI * 2); ctx.fill()
                } else if (g === "screenoff") {
                    rrect(w * 0.14, h * 0.22, w * 0.72, h * 0.50, w * 0.08)
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(w * 0.38, h * 0.80); ctx.lineTo(w * 0.62, h * 0.80)
                    ctx.moveTo(w * 0.24, h * 0.70); ctx.lineTo(w * 0.76, h * 0.24)
                    ctx.stroke()
                } else if (g === "wifi") {
                    ctx.beginPath(); ctx.arc(cx, h * 0.70, w * 0.07, 0, Math.PI * 2); ctx.fill()
                    ctx.beginPath(); ctx.arc(cx, h * 0.70, w * 0.22, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke()
                    ctx.beginPath(); ctx.arc(cx, h * 0.70, w * 0.38, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke()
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
                        ctx.lineTo(cx + Math.cos(a) * w * 0.40, cy + Math.sin(a) * h * 0.40)
                        ctx.stroke()
                    }
                } else if (g === "play") {
                    ctx.beginPath()
                    ctx.moveTo(w * 0.32, h * 0.22)
                    ctx.lineTo(w * 0.78, h * 0.50)
                    ctx.lineTo(w * 0.32, h * 0.78)
                    ctx.closePath()
                    ctx.fill()
                }
            }
        }
    }

    // Full-screen Obsidian Horizon backdrop (pure gradients, 0 shaders)
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0.0; color: "#FC080B12" }
            GradientStop { position: 0.48; color: "#FC0B101B" }
            GradientStop { position: 1.0; color: "#FC06080E" }
        }

        // Top-left glacier-blue ambient wash
        Rectangle {
            anchors.top: parent.top
            anchors.left: parent.left
            width: parent.width * 0.58
            height: parent.height * 0.42
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#223B82F6" }
                GradientStop { position: 1.0; color: "#00080B12" }
            }
        }

        // Top-right cool slate sheen
        Rectangle {
            anchors.top: parent.top
            anchors.right: parent.right
            width: parent.width * 0.44
            height: parent.height * 0.32
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#1660A5FA" }
                GradientStop { position: 1.0; color: "#00080B12" }
            }
        }

        // Subtle horizon hairline
        Rectangle {
            anchors.top: parent.top
            anchors.left: parent.left
            anchors.right: parent.right
            height: 1
            color: "#1F7CC0FF"
        }

        // Swallow background clicks
        MouseArea {
            anchors.fill: parent
            enabled: qmHome.open && !qmHome.dimmed
        }
    }

    // Top Cinema Status Bar
    Item {
        x: 72 * qmHome.s
        y: 44 * qmHome.s
        width: 1776 * qmHome.s
        height: 72 * qmHome.s

        Row {
            anchors.left: parent.left
            anchors.verticalCenter: parent.verticalCenter
            spacing: 22 * qmHome.s

            Text {
                anchors.verticalCenter: parent.verticalCenter
                text: qmHome.clockText
                color: qmHome.colText
                font.family: qmHome.family
                font.pixelSize: 48 * qmHome.s
                font.weight: Font.DemiBold
            }

            Rectangle {
                anchors.verticalCenter: parent.verticalCenter
                width: 1
                height: 40 * qmHome.s
                color: "#26334A"
            }

            Column {
                anchors.verticalCenter: parent.verticalCenter
                spacing: 2 * qmHome.s

                Text {
                    text: qmHome.dateText
                    color: "#A3B1C8"
                    font.family: qmHome.family
                    font.pixelSize: 19 * qmHome.s
                    font.weight: Font.DemiBold
                }

                Text {
                    text: qmHome.greetingText
                    color: qmHome.colAccentBright
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.Normal
                }
            }
        }

        Row {
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            spacing: 12 * qmHome.s

            // Resume Pill
            Rectangle {
                visible: qmHome.resumeTitle.length > 0
                height: 40 * qmHome.s
                width: resumeRow.width + 28 * qmHome.s
                radius: 20 * qmHome.s
                color: "#13222E"
                border.width: Math.max(1, qmHome.s)
                border.color: "#25594E"
                antialiasing: true

                Row {
                    id: resumeRow
                    anchors.centerIn: parent
                    spacing: 9 * qmHome.s
                    Rectangle {
                        width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                        color: qmHome.colSignal; anchors.verticalCenter: parent.verticalCenter; antialiasing: true
                    }
                    Text {
                        text: "Resume · " + qmHome.resumeTitle
                        color: "#E4FAF2"; font.family: qmHome.family; font.pixelSize: 16 * qmHome.s; font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed
                    onClicked: qmHome.cb("onResume")
                }
            }

            // Audio Output Pill
            Rectangle {
                height: 40 * qmHome.s
                width: audioPillRow.width + 26 * qmHome.s
                radius: 20 * qmHome.s
                color: (qmHome.lgSoundOn || qmHome.haylouOn) ? qmHome.colActiveBg : "#121A2A"
                border.width: Math.max(1, qmHome.s)
                border.color: (qmHome.lgSoundOn || qmHome.haylouOn) ? "#3F73B8" : "#243048"
                antialiasing: true

                Row {
                    id: audioPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Rectangle {
                        width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                        color: (qmHome.lgSoundOn || qmHome.haylouOn) ? qmHome.colAccentBright : qmHome.colSubtle
                        anchors.verticalCenter: parent.verticalCenter; antialiasing: true
                    }
                    Text {
                        text: qmHome.lgSoundOn ? "LG MINI" : (qmHome.haylouOn ? "Haylou" : "TV Speaker")
                        color: (qmHome.lgSoundOn || qmHome.haylouOn) ? "#DCEEFF" : qmHome.colMuted
                        font.family: qmHome.family; font.pixelSize: 16 * qmHome.s; font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }
            }

            // Network Pill
            Rectangle {
                visible: qmHome.networkType.length > 0
                height: 40 * qmHome.s
                width: netPillRow.width + 26 * qmHome.s
                radius: 20 * qmHome.s
                color: "#121A2A"
                border.width: Math.max(1, qmHome.s)
                border.color: "#243048"
                antialiasing: true

                Row {
                    id: netPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 18 * qmHome.s; height: 18 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = Qt.binding(function () { return qmHome.networkType === "LAN" ? "lan" : "wifi" })
                            item.iconColor = qmHome.colMuted
                        }
                    }
                    Text {
                        text: qmHome.networkType
                        color: qmHome.colMuted; font.family: qmHome.family; font.pixelSize: 16 * qmHome.s; font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }
            }

            // Quick Menu / Settings Pill
            Rectangle {
                height: 40 * qmHome.s
                width: setPillRow.width + 28 * qmHome.s
                radius: 20 * qmHome.s
                color: "#141D2F"
                border.width: Math.max(1, qmHome.s)
                border.color: "#2A3955"
                antialiasing: true

                Row {
                    id: setPillRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 18 * qmHome.s; height: 18 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "settings"
                            item.iconColor = "#C9D7EE"
                        }
                    }
                    Text {
                        text: "Settings"
                        color: "#E4ECF8"; font.family: qmHome.family; font.pixelSize: 16 * qmHome.s; font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.open && !qmHome.dimmed
                    onClicked: qmHome.cb("onOpenQuickMenu")
                }
            }
        }
    }

    // Zone 0 — Hero Spotlight Row (4 featured cards)
    Row {
        id: heroRow
        x: 72 * qmHome.s
        y: 142 * qmHome.s
        width: 1776 * qmHome.s
        height: 248 * qmHome.s
        spacing: 24 * qmHome.s

        Repeater {
            model: qmHome.heroItems

            Rectangle {
                id: heroCard
                property bool isFocused: qmHome.focusZone === 0 && qmHome.focusIndex === index
                property bool isLive: !!(modelData.running || modelData.signal)
                width: 426 * qmHome.s
                height: heroRow.height
                radius: 26 * qmHome.s
                z: isFocused ? 10 : 1
                scale: isFocused ? 1.035 : 1.0
                color: isFocused ? "#1A2438" : qmHome.colCard
                border.width: isFocused ? Math.max(2, 3 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : "#223048"
                antialiasing: true
                clip: true
                Behavior on scale { NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 90 } }
                Behavior on border.color { ColorAnimation { duration: 90 } }

                // Subtle accent gradient wash inside card
                Rectangle {
                    anchors.fill: parent
                    radius: parent.radius
                    gradient: Gradient {
                        GradientStop { position: 0.0; color: modelData.accent ? modelData.accent : "#203B82F6" }
                        GradientStop { position: 0.65; color: "#00111827" }
                    }
                }

                // Subtle top specular edge
                Rectangle {
                    anchors.top: parent.top
                    anchors.topMargin: Math.max(1, qmHome.s)
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.leftMargin: 28 * qmHome.s
                    anchors.rightMargin: 28 * qmHome.s
                    height: 1
                    color: "#22FFFFFF"
                }

                // Icon Squircle
                Rectangle {
                    x: 26 * qmHome.s
                    y: 26 * qmHome.s
                    width: 84 * qmHome.s
                    height: 84 * qmHome.s
                    radius: 22 * qmHome.s
                    color: modelData.isInput ? (modelData.isXbox ? "#152B1D" : "#142136") : "#161E2F"
                    border.width: Math.max(1, qmHome.s)
                    border.color: modelData.isInput ? (modelData.isXbox ? "#2E6A44" : "#2D4263") : "#2A3852"
                    antialiasing: true
                    clip: true

                    Image {
                        id: heroImg
                        anchors.fill: parent
                        anchors.margins: 6 * qmHome.s
                        visible: !modelData.isInput && !!modelData.icon && status === Image.Ready
                        source: !modelData.isInput ? qmHome.iconUrl(modelData.icon) : ""
                        fillMode: Image.PreserveAspectFit
                        asynchronous: true
                        smooth: true
                        sourceSize.width: 130
                        sourceSize.height: 130
                    }

                    Loader {
                        visible: !!modelData.isInput
                        anchors.centerIn: parent
                        width: 44 * qmHome.s
                        height: 44 * qmHome.s
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = modelData.isXbox ? "xbox" : "hdmi"
                            item.iconColor = modelData.isXbox ? qmHome.colXbox : qmHome.colAccentBright
                        }
                    }

                    Text {
                        visible: !modelData.isInput && heroImg.status !== Image.Ready
                        anchors.centerIn: parent
                        text: qmHome.initialOf(modelData.title)
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 34 * qmHome.s
                        font.weight: Font.Bold
                    }
                }

                // Badge / Live Pill
                Rectangle {
                    anchors.top: parent.top
                    anchors.topMargin: 28 * qmHome.s
                    anchors.right: parent.right
                    anchors.rightMargin: 24 * qmHome.s
                    height: 28 * qmHome.s
                    width: heroBadgeRow.width + 20 * qmHome.s
                    radius: 14 * qmHome.s
                    color: heroCard.isLive ? "#143026" : "#182336"
                    border.width: Math.max(1, qmHome.s)
                    border.color: heroCard.isLive ? "#2B7A5C" : "#2B3A54"
                    antialiasing: true

                    Row {
                        id: heroBadgeRow
                        anchors.centerIn: parent
                        spacing: 6 * qmHome.s
                        Rectangle {
                            visible: heroCard.isLive
                            width: 7 * qmHome.s; height: 7 * qmHome.s; radius: 3.5 * qmHome.s
                            color: modelData.isXbox ? qmHome.colXbox : qmHome.colSignal
                            anchors.verticalCenter: parent.verticalCenter; antialiasing: true
                        }
                        Text {
                            text: heroCard.isLive ? "Live" : (modelData.badge || "")
                            color: heroCard.isLive ? "#DDF8EC" : "#A9B8D0"
                            font.family: qmHome.family; font.pixelSize: 13 * qmHome.s; font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }
                }

                // Title & Subtitle
                Column {
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.bottom: parent.bottom
                    anchors.leftMargin: 26 * qmHome.s
                    anchors.rightMargin: 26 * qmHome.s
                    anchors.bottomMargin: 26 * qmHome.s
                    spacing: 4 * qmHome.s

                    Text {
                        width: parent.width
                        elide: Text.ElideRight
                        text: modelData.title || ""
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 28 * qmHome.s
                        font.weight: Font.DemiBold
                    }

                    Text {
                        width: parent.width
                        elide: Text.ElideRight
                        text: modelData.subtitle || ""
                        color: heroCard.isFocused ? "#B9C9E3" : qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 17 * qmHome.s
                        font.weight: Font.Normal
                    }
                }

                // Glacier-blue bottom focus bar
                Rectangle {
                    visible: heroCard.isFocused
                    anchors.bottom: parent.bottom
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.leftMargin: 36 * qmHome.s
                    anchors.rightMargin: 36 * qmHome.s
                    height: 4 * qmHome.s
                    radius: 2 * qmHome.s
                    color: qmHome.colAccent
                    antialiasing: true
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.open && !qmHome.dimmed
                    onEntered: qmHome.cb("onFocus", 0, index)
                    onClicked: qmHome.cb("onActivate", 0, index)
                }
            }
        }
    }

    // Zone 1 — Inputs & Quick Controls Strip (8 tiles)
    Item {
        x: 72 * qmHome.s
        y: 416 * qmHome.s
        width: 1776 * qmHome.s
        height: 114 * qmHome.s

        Text {
            x: 4 * qmHome.s
            y: 0
            text: "INPUTS & QUICK CONTROLS"
            color: qmHome.colEyebrow
            font.family: qmHome.family
            font.pixelSize: 13 * qmHome.s
            font.weight: Font.Bold
            font.letterSpacing: 2.0 * qmHome.s
        }

        Row {
            id: stripRow
            y: 30 * qmHome.s
            width: parent.width
            height: 82 * qmHome.s
            spacing: 14 * qmHome.s

            // 0..3: HDMI 1..4
            Repeater {
                model: qmHome.inputs

                Rectangle {
                    id: hTile
                    property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === index
                    property bool isXbox: /xbox/i.test(modelData.label || "")
                    width: (stripRow.width - 98 * qmHome.s) / 8
                    height: stripRow.height
                    radius: 18 * qmHome.s
                    z: isFocused ? 5 : 1
                    scale: isFocused ? 1.03 : 1.0
                    color: isFocused ? qmHome.colFocus : (modelData.current ? qmHome.colActiveBg : qmHome.colCard)
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : (modelData.current ? qmHome.colAccent : qmHome.colCardBorder)
                    antialiasing: true
                    Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                    Behavior on color { ColorAnimation { duration: 90 } }

                    Rectangle {
                        visible: !!modelData.signal
                        width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                        color: hTile.isXbox ? qmHome.colXbox : qmHome.colSignal
                        anchors.top: parent.top; anchors.topMargin: 10 * qmHome.s
                        anchors.right: parent.right; anchors.rightMargin: 10 * qmHome.s
                        antialiasing: true
                    }

                    Row {
                        anchors.centerIn: parent
                        spacing: 10 * qmHome.s
                        Loader {
                            width: 24 * qmHome.s; height: 24 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            sourceComponent: homeGlyphComp
                            onLoaded: {
                                item.glyph = hTile.isXbox ? "xbox" : "hdmi"
                                item.iconColor = Qt.binding(function () {
                                    if (hTile.isFocused) return qmHome.colText
                                    if (modelData.current) return qmHome.colAccentBright
                                    return modelData.signal ? "#C6D1E3" : qmHome.colSubtle
                                })
                            }
                        }
                        Text {
                            text: modelData.label || ("HDMI " + (index + 1))
                            color: (hTile.isFocused || modelData.current) ? qmHome.colText : (modelData.signal ? "#D2DCEB" : qmHome.colMuted)
                            font.family: qmHome.family; font.pixelSize: 18 * qmHome.s; font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent; hoverEnabled: true; enabled: qmHome.open && !qmHome.dimmed
                        onEntered: qmHome.cb("onFocus", 1, index)
                        onClicked: qmHome.cb("onActivate", 1, index)
                    }
                }
            }

            // 4: LG Sound (LG MINI)
            Rectangle {
                id: hLgTile
                property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 4
                width: (stripRow.width - 98 * qmHome.s) / 8
                height: stripRow.height
                radius: 18 * qmHome.s
                z: isFocused ? 5 : 1
                scale: isFocused ? 1.03 : 1.0
                color: qmHome.lgSoundOn ? (isFocused ? "#213A61" : qmHome.colActiveBg) : (isFocused ? qmHome.colFocus : qmHome.colCard)
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (qmHome.lgSoundOn ? qmHome.colAccent : qmHome.colCardBorder)
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 90 } }

                Rectangle {
                    anchors.top: parent.top; anchors.topMargin: 9 * qmHome.s
                    anchors.right: parent.right; anchors.rightMargin: 10 * qmHome.s
                    height: 20 * qmHome.s; width: 38 * qmHome.s; radius: 10 * qmHome.s
                    color: qmHome.lgSoundOn ? "#264B80" : "#182132"
                    antialiasing: true
                    Text {
                        anchors.centerIn: parent
                        text: qmHome.lgSoundOn ? "On" : "Off"
                        color: qmHome.lgSoundOn ? "#E8F3FF" : qmHome.colSubtle
                        font.family: qmHome.family; font.pixelSize: 12 * qmHome.s; font.weight: Font.DemiBold
                    }
                }

                Row {
                    anchors.left: parent.left; anchors.leftMargin: 16 * qmHome.s
                    anchors.verticalCenter: parent.verticalCenter; spacing: 10 * qmHome.s
                    Loader {
                        width: 24 * qmHome.s; height: 24 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "soundbar"
                            item.iconColor = Qt.binding(function () { return qmHome.lgSoundOn ? qmHome.colAccentBright : (hLgTile.isFocused ? qmHome.colText : qmHome.colMuted) })
                        }
                    }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter; spacing: 0
                        Text { text: "LG Sound"; color: qmHome.colText; font.family: qmHome.family; font.pixelSize: 16 * qmHome.s; font.weight: Font.DemiBold }
                        Text { text: "LG MINI"; color: qmHome.lgSoundOn ? "#9BC8FF" : qmHome.colSubtle; font.family: qmHome.family; font.pixelSize: 12 * qmHome.s }
                    }
                }

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qmHome.open && !qmHome.dimmed
                    onEntered: qmHome.cb("onFocus", 1, 4)
                    onClicked: qmHome.cb("onActivate", 1, 4)
                }
            }

            // 5: Haylou (GT7 Neo)
            Rectangle {
                id: hHaylouTile
                property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 5
                width: (stripRow.width - 98 * qmHome.s) / 8
                height: stripRow.height
                radius: 18 * qmHome.s
                z: isFocused ? 5 : 1
                scale: isFocused ? 1.03 : 1.0
                color: qmHome.haylouOn ? (isFocused ? "#213A61" : qmHome.colActiveBg) : (isFocused ? qmHome.colFocus : qmHome.colCard)
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (qmHome.haylouOn ? qmHome.colAccent : qmHome.colCardBorder)
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 90 } }

                Rectangle {
                    anchors.top: parent.top; anchors.topMargin: 9 * qmHome.s
                    anchors.right: parent.right; anchors.rightMargin: 10 * qmHome.s
                    height: 20 * qmHome.s; width: 38 * qmHome.s; radius: 10 * qmHome.s
                    color: qmHome.haylouOn ? "#264B80" : "#182132"
                    antialiasing: true
                    Text {
                        anchors.centerIn: parent
                        text: qmHome.haylouOn ? "On" : "Off"
                        color: qmHome.haylouOn ? "#E8F3FF" : qmHome.colSubtle
                        font.family: qmHome.family; font.pixelSize: 12 * qmHome.s; font.weight: Font.DemiBold
                    }
                }

                Row {
                    anchors.left: parent.left; anchors.leftMargin: 16 * qmHome.s
                    anchors.verticalCenter: parent.verticalCenter; spacing: 10 * qmHome.s
                    Loader {
                        width: 24 * qmHome.s; height: 24 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "earbuds"
                            item.iconColor = Qt.binding(function () { return qmHome.haylouOn ? qmHome.colAccentBright : (hHaylouTile.isFocused ? qmHome.colText : qmHome.colMuted) })
                        }
                    }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter; spacing: 0
                        Text { text: "Haylou"; color: qmHome.colText; font.family: qmHome.family; font.pixelSize: 16 * qmHome.s; font.weight: Font.DemiBold }
                        Text { text: "GT7 Neo"; color: qmHome.haylouOn ? "#9BC8FF" : qmHome.colSubtle; font.family: qmHome.family; font.pixelSize: 12 * qmHome.s }
                    }
                }

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qmHome.open && !qmHome.dimmed
                    onEntered: qmHome.cb("onFocus", 1, 5)
                    onClicked: qmHome.cb("onActivate", 1, 5)
                }
            }

            // 6: Quick Menu
            Rectangle {
                id: hQmTile
                property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 6
                width: (stripRow.width - 98 * qmHome.s) / 8
                height: stripRow.height
                radius: 18 * qmHome.s
                z: isFocused ? 5 : 1
                scale: isFocused ? 1.03 : 1.0
                color: isFocused ? qmHome.colFocus : qmHome.colCard
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : qmHome.colCardBorder
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 90 } }

                Row {
                    anchors.centerIn: parent; spacing: 10 * qmHome.s
                    Loader {
                        width: 24 * qmHome.s; height: 24 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "sliders"
                            item.iconColor = Qt.binding(function () { return hQmTile.isFocused ? qmHome.colAccentBright : "#C6D1E3" })
                        }
                    }
                    Text {
                        text: "Quick Menu"
                        color: hQmTile.isFocused ? qmHome.colText : "#D4DBE8"
                        font.family: qmHome.family; font.pixelSize: 17 * qmHome.s; font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qmHome.open && !qmHome.dimmed
                    onEntered: qmHome.cb("onFocus", 1, 6)
                    onClicked: qmHome.cb("onActivate", 1, 6)
                }
            }

            // 7: Screen off
            Rectangle {
                id: hOffTile
                property bool isFocused: qmHome.focusZone === 1 && qmHome.focusIndex === 7
                width: (stripRow.width - 98 * qmHome.s) / 8
                height: stripRow.height
                radius: 18 * qmHome.s
                z: isFocused ? 5 : 1
                scale: isFocused ? 1.03 : 1.0
                color: isFocused ? qmHome.colFocus : qmHome.colCard
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : qmHome.colCardBorder
                antialiasing: true
                Behavior on scale { NumberAnimation { duration: 90; easing.type: Easing.OutCubic } }
                Behavior on color { ColorAnimation { duration: 90 } }

                Row {
                    anchors.centerIn: parent; spacing: 10 * qmHome.s
                    Loader {
                        width: 24 * qmHome.s; height: 24 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: homeGlyphComp
                        onLoaded: {
                            item.glyph = "screenoff"
                            item.iconColor = Qt.binding(function () { return hOffTile.isFocused ? qmHome.colAccentBright : qmHome.colMuted })
                        }
                    }
                    Text {
                        text: "Screen off"
                        color: hOffTile.isFocused ? qmHome.colText : "#D4DBE8"
                        font.family: qmHome.family; font.pixelSize: 17 * qmHome.s; font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qmHome.open && !qmHome.dimmed
                    onEntered: qmHome.cb("onFocus", 1, 7)
                    onClicked: qmHome.cb("onActivate", 1, 7)
                }
            }
        }
    }

    // Zone 2 — All Apps 6-Column Grid (2-row clipped scrolling viewport)
    Item {
        x: 72 * qmHome.s
        y: 556 * qmHome.s
        width: 1776 * qmHome.s
        height: 422 * qmHome.s

        Item {
            width: parent.width
            height: 22 * qmHome.s

            Text {
                x: 4 * qmHome.s
                anchors.verticalCenter: parent.verticalCenter
                text: "ALL APPS"
                color: qmHome.colEyebrow
                font.family: qmHome.family
                font.pixelSize: 13 * qmHome.s
                font.weight: Font.Bold
                font.letterSpacing: 2.0 * qmHome.s
            }

            Row {
                anchors.right: parent.right
                anchors.rightMargin: 6 * qmHome.s
                anchors.verticalCenter: parent.verticalCenter
                spacing: 12 * qmHome.s

                Text {
                    text: qmHome.apps.length + (qmHome.apps.length === 1 ? " app" : " apps")
                    color: qmHome.colSubtle
                    font.family: qmHome.family
                    font.pixelSize: 14 * qmHome.s
                    font.weight: Font.DemiBold
                }

                Text {
                    visible: qmHome.apps.length > 12
                    text: (qmHome.gridRowOffset > 0 ? "▲" : "△") + " " + ((qmHome.gridRowOffset + 2) * 6 < qmHome.apps.length ? "▼" : "▽")
                    color: qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 13 * qmHome.s
                }
            }
        }

        Item {
            y: 32 * qmHome.s
            width: parent.width
            height: 390 * qmHome.s
            clip: true

            Grid {
                id: appsGrid
                x: 0
                y: 8 * qmHome.s - qmHome.gridRowOffset * 196 * qmHome.s
                width: parent.width
                columns: 6
                rowSpacing: 18 * qmHome.s
                columnSpacing: 18 * qmHome.s
                Behavior on y { NumberAnimation { duration: 130; easing.type: Easing.OutCubic } }

                Repeater {
                    model: qmHome.apps

                    Rectangle {
                        id: appTile
                        property bool isFocused: qmHome.focusZone === 2 && qmHome.focusIndex === index
                        width: 281 * qmHome.s
                        height: 178 * qmHome.s
                        radius: 22 * qmHome.s
                        z: isFocused ? 5 : 1
                        scale: isFocused ? 1.04 : 1.0
                        color: isFocused ? qmHome.colFocus : qmHome.colCard
                        border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                        border.color: isFocused ? qmHome.colFocusBorder : qmHome.colCardBorder
                        antialiasing: true
                        Behavior on scale { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
                        Behavior on color { ColorAnimation { duration: 90 } }
                        Behavior on border.color { ColorAnimation { duration: 90 } }

                        // Running dot
                        Rectangle {
                            visible: !!modelData.running
                            width: 8 * qmHome.s; height: 8 * qmHome.s; radius: 4 * qmHome.s
                            color: qmHome.colAccentBright
                            anchors.top: parent.top; anchors.topMargin: 14 * qmHome.s
                            anchors.right: parent.right; anchors.rightMargin: 14 * qmHome.s
                            antialiasing: true
                        }

                        Column {
                            anchors.centerIn: parent
                            spacing: 14 * qmHome.s

                            Rectangle {
                                anchors.horizontalCenter: parent.horizontalCenter
                                width: 80 * qmHome.s
                                height: 80 * qmHome.s
                                radius: 20 * qmHome.s
                                color: "#182235"
                                border.width: Math.max(1, qmHome.s)
                                border.color: "#27354F"
                                antialiasing: true
                                clip: true

                                Image {
                                    id: appIconImg
                                    anchors.fill: parent
                                    anchors.margins: 4 * qmHome.s
                                    visible: !!modelData.icon && status === Image.Ready
                                    source: qmHome.iconUrl(modelData.icon)
                                    fillMode: Image.PreserveAspectFit
                                    asynchronous: true
                                    smooth: true
                                    sourceSize.width: 130
                                    sourceSize.height: 130
                                }

                                Text {
                                    visible: appIconImg.status !== Image.Ready
                                    anchors.centerIn: parent
                                    text: qmHome.initialOf(modelData.title)
                                    color: qmHome.colText
                                    font.family: qmHome.family
                                    font.pixelSize: 32 * qmHome.s
                                    font.weight: Font.Bold
                                }
                            }

                            Text {
                                anchors.horizontalCenter: parent.horizontalCenter
                                width: appTile.width - 28 * qmHome.s
                                horizontalAlignment: Text.AlignHCenter
                                elide: Text.ElideRight
                                text: modelData.title || modelData.id
                                color: appTile.isFocused ? qmHome.colText : "#D4DBE8"
                                font.family: qmHome.family
                                font.pixelSize: 18 * qmHome.s
                                font.weight: Font.DemiBold
                            }
                        }

                        MouseArea {
                            anchors.fill: parent; hoverEnabled: true; enabled: qmHome.open && !qmHome.dimmed
                            onEntered: qmHome.cb("onFocus", 2, index)
                            onClicked: qmHome.cb("onActivate", 2, index)
                        }
                    }
                }
            }
        }
    }

    // Bottom Status Toast / Micro-Hint
    Item {
        x: 72 * qmHome.s
        y: 1004 * qmHome.s
        width: 1776 * qmHome.s
        height: 38 * qmHome.s

        Rectangle {
            visible: qmHome.statusNote.length > 0
            anchors.centerIn: parent
            height: 36 * qmHome.s
            width: Math.min(parent.width, homeToastText.implicitWidth + 36 * qmHome.s)
            radius: 18 * qmHome.s
            color: "#192B47"
            border.width: Math.max(1, qmHome.s)
            border.color: "#4A80C4"
            antialiasing: true

            Text {
                id: homeToastText
                anchors.centerIn: parent
                text: qmHome.statusNote
                color: "#EAF3FF"
                font.family: qmHome.family
                font.pixelSize: 16 * qmHome.s
                font.weight: Font.DemiBold
            }
        }

        Text {
            visible: qmHome.statusNote.length === 0
            anchors.centerIn: parent
            text: "OK Launch   ·   Settings Quick Menu   ·   Back Return   ·   Hold Home: LG Home"
            color: qmHome.colSubtle
            font.family: qmHome.family
            font.pixelSize: 16 * qmHome.s
        }
    }

    // Subtle dim scrim when Quick Menu is open on top
    Rectangle {
        anchors.fill: parent
        color: "#5504070D"
        opacity: qmHome.dimmed ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
    }
}
