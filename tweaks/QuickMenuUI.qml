import QtQuick 2.4

Item {
    id: qm
    objectName: "quickMenuOverlay"
    anchors.fill: parent
    z: 9999

    property real s: width > 0 ? width / 1920 : 1
    property string family: "LG Smart UI"
    property bool open: false
    property var callbacks: ({})

    property string clockText: ""
    property string contextLabel: ""
    property int focusRow: 1
    property int focusCol: 0

    property var inputs: [
        { id: "HDMI_1", appId: "com.webos.app.hdmi1", label: "HDMI 1", signal: false, current: false },
        { id: "HDMI_2", appId: "com.webos.app.hdmi2", label: "HDMI 2", signal: false, current: false },
        { id: "HDMI_3", appId: "com.webos.app.hdmi3", label: "Xbox", signal: false, current: false },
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
    property string statusNote: ""

    visible: opacity > 0
    enabled: open
    opacity: open ? 1 : 0
    Behavior on opacity { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }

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

    // Fullscreen click-outside backdrop (slight dim only on Home screen)
    Rectangle {
        anchors.fill: parent
        color: qm.contextLabel === "Home" ? "#6B000000" : "transparent"

        MouseArea {
            anchors.fill: parent
            enabled: qm.open
            onClicked: qm.cb("onClose")
        }
    }

    // Left floating NanoCell FALD dark slate panel
    Rectangle {
        id: panel
        x: (qm.open ? 28 : -20) * qm.s
        y: 28 * qm.s
        width: 492 * qm.s
        height: 1024 * qm.s
        radius: 28 * qm.s
        color: "#F20b0d12"
        border.width: Math.max(1, qm.s)
        border.color: "#2d3342"
        antialiasing: true
        Behavior on x { NumberAnimation { duration: 110; easing.type: Easing.OutCubic } }

        // Swallow clicks on empty panel background so panel stays open
        MouseArea {
            anchors.fill: parent
            enabled: qm.open
            onClicked: qm.bumpIdle()
        }

        Column {
            id: content
            anchors.fill: parent
            anchors.leftMargin: 24 * qm.s
            anchors.rightMargin: 24 * qm.s
            anchors.topMargin: 22 * qm.s
            anchors.bottomMargin: 20 * qm.s
            spacing: 10 * qm.s

            // Top Header Bar
            Item {
                width: parent.width
                height: 54 * qm.s

                Text {
                    anchors.left: parent.left
                    anchors.leftMargin: 6 * qm.s
                    anchors.verticalCenter: parent.verticalCenter
                    text: qm.clockText
                    color: "#eaecef"
                    font.family: qm.family
                    font.pixelSize: 28 * qm.s
                    font.weight: Font.DemiBold
                }

                Text {
                    anchors.right: parent.right
                    anchors.rightMargin: 6 * qm.s
                    anchors.verticalCenter: parent.verticalCenter
                    text: qm.contextLabel
                    color: "#8e95a2"
                    font.family: qm.family
                    font.pixelSize: 20 * qm.s
                    font.weight: Font.Normal
                }
            }

            // Row 0 — 4-Tile Compact HDMI Inputs Row
            Row {
                id: inputsRow
                width: parent.width
                height: 82 * qm.s
                spacing: 8 * qm.s

                Repeater {
                    model: qm.inputs

                    Rectangle {
                        width: (inputsRow.width - 24 * qm.s) / 4
                        height: inputsRow.height
                        radius: 14 * qm.s
                        color: "#151924"
                        border.width: 3 * qm.s
                        border.color: (qm.focusRow === 0 && qm.focusCol === index) ? "#eaecef" : (modelData.current ? "#4a5568" : "transparent")
                        antialiasing: true

                        // Active HDMI signal dot
                        Rectangle {
                            visible: !!modelData.signal
                            width: 8 * qm.s
                            height: 8 * qm.s
                            radius: 4 * qm.s
                            color: "#eaecef"
                            anchors.top: parent.top
                            anchors.topMargin: 10 * qm.s
                            anchors.right: parent.right
                            anchors.rightMargin: 10 * qm.s
                            antialiasing: true
                        }

                        Text {
                            anchors.centerIn: parent
                            width: parent.width - 12 * qm.s
                            horizontalAlignment: Text.AlignHCenter
                            elide: Text.ElideRight
                            text: modelData.label ? modelData.label : ("HDMI " + (index + 1))
                            color: (qm.focusRow === 0 && qm.focusCol === index) || modelData.current ? "#eaecef" : "#9aa3b2"
                            font.family: qm.family
                            font.pixelSize: 19 * qm.s
                            font.weight: Font.DemiBold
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

            Item { width: parent.width; height: 4 * qm.s }

            // Row 1 — Backlight (slider + < 70 >)
            Rectangle {
                width: parent.width
                height: 102 * qm.s
                radius: 16 * qm.s
                color: qm.focusRow === 1 ? "#151924" : "transparent"
                border.width: 3 * qm.s
                border.color: qm.focusRow === 1 ? "#eaecef" : "transparent"
                antialiasing: true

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
                    anchors.leftMargin: 20 * qm.s
                    anchors.rightMargin: 12 * qm.s
                    anchors.topMargin: 12 * qm.s
                    height: 44 * qm.s

                    Text {
                        anchors.left: parent.left
                        anchors.verticalCenter: parent.verticalCenter
                        text: "Backlight"
                        color: "#eaecef"
                        font.family: qm.family
                        font.pixelSize: 25 * qm.s
                        font.weight: Font.DemiBold
                    }

                    Row {
                        anchors.right: parent.right
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 0

                        Item {
                            width: 44 * qm.s
                            height: 44 * qm.s
                            Text {
                                anchors.centerIn: parent
                                text: "‹"
                                color: qm.focusRow === 1 ? (qm.backlight > 0 ? "#eaecef" : "#4a5262") : "#6f7787"
                                font.family: qm.family
                                font.pixelSize: 32 * qm.s
                                font.weight: Font.Normal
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
                            width: 54 * qm.s
                            horizontalAlignment: Text.AlignHCenter
                            anchors.verticalCenter: parent.verticalCenter
                            text: String(qm.backlight)
                            color: qm.focusRow === 1 ? "#eaecef" : "#b8beca"
                            font.family: qm.family
                            font.pixelSize: 24 * qm.s
                            font.weight: Font.DemiBold
                        }

                        Item {
                            width: 44 * qm.s
                            height: 44 * qm.s
                            Text {
                                anchors.centerIn: parent
                                text: "›"
                                color: qm.focusRow === 1 ? (qm.backlight < 100 ? "#eaecef" : "#4a5262") : "#6f7787"
                                font.family: qm.family
                                font.pixelSize: 32 * qm.s
                                font.weight: Font.Normal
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

                // Track hitbox
                Item {
                    id: blTrackArea
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.bottom: parent.bottom
                    anchors.leftMargin: 20 * qm.s
                    anchors.rightMargin: 20 * qm.s
                    anchors.bottomMargin: 12 * qm.s
                    height: 30 * qm.s

                    Rectangle {
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.verticalCenter: parent.verticalCenter
                        height: 8 * qm.s
                        radius: 4 * qm.s
                        color: "#1e2330"
                        antialiasing: true

                        Rectangle {
                            anchors.left: parent.left
                            anchors.top: parent.top
                            anchors.bottom: parent.bottom
                            width: parent.width * Math.max(0, Math.min(1, qm.backlight / 100))
                            radius: 4 * qm.s
                            color: "#eaecef"
                            antialiasing: true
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

            // Row 2 — Picture Mode
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 2 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 2 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 2, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 2) }
                }
                Text {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "Picture"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold
                }
                Row {
                    anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "‹"; color: qm.focusRow === 2 ? (qm.picturePrev ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 2, 0); qm.cb("onStep", 2, -1) } }
                    }
                    Text {
                        width: 158 * qm.s; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight; anchors.verticalCenter: parent.verticalCenter
                        text: qm.pictureLabel; color: qm.focusRow === 2 ? "#eaecef" : "#8e95a2"; font.family: qm.family; font.pixelSize: 22 * qm.s
                    }
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "›"; color: qm.focusRow === 2 ? (qm.pictureNext ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 2, 0); qm.cb("onStep", 2, 1) } }
                    }
                }
            }

            // Row 3 — Local Dimming
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 3 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 3 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 3, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 3) }
                }
                Text {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "Local dimming"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold
                }
                Row {
                    anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "‹"; color: qm.focusRow === 3 ? (qm.dimmingPrev ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 3, 0); qm.cb("onStep", 3, -1) } }
                    }
                    Text {
                        width: 118 * qm.s; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight; anchors.verticalCenter: parent.verticalCenter
                        text: qm.dimmingLabel; color: qm.focusRow === 3 ? "#eaecef" : "#8e95a2"; font.family: qm.family; font.pixelSize: 22 * qm.s
                    }
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "›"; color: qm.focusRow === 3 ? (qm.dimmingNext ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 3, 0); qm.cb("onStep", 3, 1) } }
                    }
                }
            }

            // Row 4 — Sound Mode
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 4 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 4 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 4, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 4) }
                }
                Text {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "Sound"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold
                }
                Row {
                    anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "‹"; color: qm.focusRow === 4 ? (qm.soundPrev ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 4, 0); qm.cb("onStep", 4, -1) } }
                    }
                    Text {
                        width: 158 * qm.s; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight; anchors.verticalCenter: parent.verticalCenter
                        text: qm.soundLabel; color: qm.focusRow === 4 ? "#eaecef" : "#8e95a2"; font.family: qm.family; font.pixelSize: 22 * qm.s
                    }
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "›"; color: qm.focusRow === 4 ? (qm.soundNext ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 4, 0); qm.cb("onStep", 4, 1) } }
                    }
                }
            }

            // Row 5 — LG Sound (LG MINI) On/Off switch
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 5 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 5 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 5, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 5) }
                }
                Row {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter; spacing: 10 * qm.s
                    Text { text: "LG Sound"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter }
                    Text { text: "LG MINI"; color: "#5e6673"; font.family: qm.family; font.pixelSize: 18 * qm.s; anchors.verticalCenter: parent.verticalCenter }
                }
                Row {
                    anchors.right: parent.right; anchors.rightMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter; spacing: 12 * qm.s
                    Text { text: qm.lgSoundOn ? "On" : "Off"; color: qm.focusRow === 5 ? "#eaecef" : "#8e95a2"; font.family: qm.family; font.pixelSize: 21 * qm.s; anchors.verticalCenter: parent.verticalCenter }
                    Rectangle {
                        width: 48 * qm.s; height: 26 * qm.s; radius: 13 * qm.s
                        color: qm.lgSoundOn ? "#eaecef" : "transparent"
                        border.width: 2 * qm.s; border.color: qm.lgSoundOn || qm.focusRow === 5 ? "#eaecef" : "#8e95a2"
                        antialiasing: true
                        Rectangle {
                            width: 14 * qm.s; height: 14 * qm.s; radius: 7 * qm.s
                            y: 6 * qm.s
                            x: (qm.lgSoundOn ? 28 : 6) * qm.s
                            color: qm.lgSoundOn ? "#0b0d12" : (qm.focusRow === 5 ? "#eaecef" : "#8e95a2")
                            antialiasing: true
                            Behavior on x { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
                        }
                    }
                }
            }

            // Row 6 — Haylou (GT7 Neo) On/Off switch
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 6 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 6 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 6, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 6) }
                }
                Row {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter; spacing: 10 * qm.s
                    Text { text: "Haylou"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold; anchors.verticalCenter: parent.verticalCenter }
                    Text { text: "GT7 Neo"; color: "#5e6673"; font.family: qm.family; font.pixelSize: 18 * qm.s; anchors.verticalCenter: parent.verticalCenter }
                }
                Row {
                    anchors.right: parent.right; anchors.rightMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter; spacing: 12 * qm.s
                    Text { text: qm.haylouOn ? "On" : "Off"; color: qm.focusRow === 6 ? "#eaecef" : "#8e95a2"; font.family: qm.family; font.pixelSize: 21 * qm.s; anchors.verticalCenter: parent.verticalCenter }
                    Rectangle {
                        width: 48 * qm.s; height: 26 * qm.s; radius: 13 * qm.s
                        color: qm.haylouOn ? "#eaecef" : "transparent"
                        border.width: 2 * qm.s; border.color: qm.haylouOn || qm.focusRow === 6 ? "#eaecef" : "#8e95a2"
                        antialiasing: true
                        Rectangle {
                            width: 14 * qm.s; height: 14 * qm.s; radius: 7 * qm.s
                            y: 6 * qm.s
                            x: (qm.haylouOn ? 28 : 6) * qm.s
                            color: qm.haylouOn ? "#0b0d12" : (qm.focusRow === 6 ? "#eaecef" : "#8e95a2")
                            antialiasing: true
                            Behavior on x { NumberAnimation { duration: 100; easing.type: Easing.OutCubic } }
                        }
                    }
                }
            }

            // Row 7 — Screen off
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 7 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 7 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 7, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 7) }
                }
                Text {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "Screen off"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold
                }
                Text {
                    anchors.right: parent.right; anchors.rightMargin: 24 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "›"; color: qm.focusRow === 7 ? "#eaecef" : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s
                }
            }

            // Row 8 — Sleep timer
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 8 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 8 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 8) }
                }
                Text {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "Sleep timer"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold
                }
                Row {
                    anchors.right: parent.right; anchors.rightMargin: 12 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "‹"; color: qm.focusRow === 8 ? (qm.sleepPrev ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0); qm.cb("onStep", 8, -1) } }
                    }
                    Text {
                        width: 112 * qm.s; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight; anchors.verticalCenter: parent.verticalCenter
                        text: qm.sleepLabel; color: qm.focusRow === 8 ? "#eaecef" : "#8e95a2"; font.family: qm.family; font.pixelSize: 22 * qm.s
                    }
                    Item {
                        width: 44 * qm.s; height: 56 * qm.s
                        Text { anchors.centerIn: parent; text: "›"; color: qm.focusRow === 8 ? (qm.sleepNext ? "#eaecef" : "#4a5262") : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s }
                        MouseArea { anchors.fill: parent; enabled: qm.open; onClicked: { qm.bumpIdle(); qm.cb("onSelectRow", 8, 0); qm.cb("onStep", 8, 1) } }
                    }
                }
            }

            // Row 9 — All Settings (stock LG Settings)
            Rectangle {
                width: parent.width; height: 66 * qm.s; radius: 16 * qm.s
                color: qm.focusRow === 9 ? "#151924" : "transparent"
                border.width: 3 * qm.s; border.color: qm.focusRow === 9 ? "#eaecef" : "transparent"
                antialiasing: true

                MouseArea {
                    anchors.fill: parent; hoverEnabled: true; enabled: qm.open
                    onEntered: { qm.bumpIdle(); qm.cb("onSelectRow", 9, 0) }
                    onClicked: { qm.bumpIdle(); qm.cb("onActivate", 9) }
                }
                Text {
                    anchors.left: parent.left; anchors.leftMargin: 20 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "LG Settings"; color: "#eaecef"; font.family: qm.family; font.pixelSize: 25 * qm.s; font.weight: Font.DemiBold
                }
                Text {
                    anchors.right: parent.right; anchors.rightMargin: 24 * qm.s; anchors.verticalCenter: parent.verticalCenter
                    text: "›"; color: qm.focusRow === 9 ? "#eaecef" : "#6f7787"; font.family: qm.family; font.pixelSize: 32 * qm.s
                }
            }

            // Bottom hint / status note
            Item {
                width: parent.width
                height: 36 * qm.s

                Text {
                    anchors.centerIn: parent
                    width: parent.width - 12 * qm.s
                    horizontalAlignment: Text.AlignHCenter
                    elide: Text.ElideRight
                    text: qm.statusNote.length > 0 ? qm.statusNote : "◀ ▶ Adjust   •   OK Select   •   Hold Settings: LG"
                    color: qm.statusNote.length > 0 ? "#eaecef" : "#5e6673"
                    font.family: qm.family
                    font.pixelSize: 17 * qm.s
                }
            }
        }
    }
}
