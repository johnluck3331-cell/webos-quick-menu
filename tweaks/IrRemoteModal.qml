import QtQuick 2.4

Item {
    id: irRemoteOverlay
    readonly property var qmHome: parent.homeRef
    readonly property Component homeGlyphComp: parent.glyphCompRef
    anchors.fill: parent

    Rectangle {
        anchors.fill: parent
        color: "#B404070E"
        MouseArea {
            anchors.fill: parent
            enabled: qmHome.irPanelOpen && !qmHome.dimmed
            onClicked: qmHome.cb("onCloseIrPanel")
        }
    }

    Rectangle {
        id: irCard
        anchors.centerIn: parent
        width: 820 * qmHome.s
        height: 570 * qmHome.s
        radius: 30 * qmHome.s
        color: "#F20C121E"
        border.width: Math.max(1, 1.5 * qmHome.s)
        border.color: "#364B6E"
        antialiasing: true

        MouseArea {
            anchors.fill: parent
            enabled: qmHome.irPanelOpen && !qmHome.dimmed
        }

        Rectangle {
            anchors.top: parent.top
            anchors.topMargin: Math.max(1, qmHome.s)
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.leftMargin: 44 * qmHome.s
            anchors.rightMargin: 44 * qmHome.s
            height: 1
            color: "#30FFFFFF"
        }

        // Header
        Item {
            id: irHdr
            x: 38 * qmHome.s
            y: 26 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 62 * qmHome.s

            Column {
                anchors.left: parent.left
                anchors.verticalCenter: parent.verticalCenter
                spacing: 4 * qmHome.s

                Row {
                    spacing: 12 * qmHome.s
                    Text {
                        text: "LG MINI · IR Remote"
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 28 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                    Rectangle {
                        height: 26 * qmHome.s
                        width: irMrcuRow.width + 20 * qmHome.s
                        radius: 13 * qmHome.s
                        color: qmHome.irMrcuReady ? "#133A2E" : "#302612"
                        border.width: Math.max(1, qmHome.s)
                        border.color: qmHome.irMrcuReady ? "#2F9E72" : "#B58732"
                        anchors.verticalCenter: parent.verticalCenter
                        antialiasing: true

                        Row {
                            id: irMrcuRow
                            anchors.centerIn: parent
                            spacing: 7 * qmHome.s
                            Rectangle {
                                width: 7 * qmHome.s; height: 7 * qmHome.s; radius: 3.5 * qmHome.s
                                color: qmHome.irMrcuReady ? "#34D399" : "#FBBF24"
                                anchors.verticalCenter: parent.verticalCenter
                                antialiasing: true
                            }
                            Text {
                                text: qmHome.irMrcuReady ? "Magic Remote Ready" : "Aim Magic Remote"
                                color: qmHome.irMrcuReady ? "#DDFBEF" : "#FDE68A"
                                font.family: qmHome.family
                                font.pixelSize: 13 * qmHome.s
                                font.weight: Font.DemiBold
                                anchors.verticalCenter: parent.verticalCenter
                            }
                        }
                    }
                }

                Text {
                    text: "Point Magic Remote at LG CM4540 · Hold OK on Vol+/− to repeat · " + qmHome.irProfileLabel
                    color: qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 14 * qmHome.s
                }
            }

            Rectangle {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                width: 44 * qmHome.s
                height: 44 * qmHome.s
                radius: 22 * qmHome.s
                color: "#1B263B"
                border.width: Math.max(1, qmHome.s)
                border.color: "#334769"
                antialiasing: true

                Text {
                    anchors.centerIn: parent
                    text: "×"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 22 * qmHome.s
                    font.weight: Font.DemiBold
                }
                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.irPanelOpen && !qmHome.dimmed
                    onClicked: qmHome.cb("onCloseIrPanel")
                }
            }
        }

        // 3 x 3 Verified Working CM4540 IR Button Grid
        Column {
            id: irBtnGrid
            x: 38 * qmHome.s
            y: 108 * qmHome.s
            width: parent.width - 76 * qmHome.s
            spacing: 14 * qmHome.s

            Repeater {
                model: [
                    [
                        { label: "Power", glyph: "power", tone: "danger" },
                        { label: "Mute", glyph: "mute", tone: "neutral" },
                        { label: "Function", glyph: "hdmi", tone: "neutral" }
                    ],
                    [
                        { label: "Vol -", glyph: "minus", tone: "accent" },
                        { label: "Vol +", glyph: "plus", tone: "accent" },
                        { label: "Stop", glyph: "stop", tone: "neutral" }
                    ],
                    [
                        { label: "Prev", glyph: "back", tone: "neutral" },
                        { label: "Play / Pause", glyph: "play", tone: "neutral" },
                        { label: "Next", glyph: "next", tone: "neutral" }
                    ]
                ]

                Row {
                    id: irGridRow
                    property int rIdx: index
                    spacing: 14 * qmHome.s

                    Repeater {
                        model: modelData

                        Rectangle {
                            id: irBtn
                            property bool isFocused: qmHome.irFocusRow === irGridRow.rIdx && qmHome.irFocusCol === index
                            property bool isDanger: modelData.tone === "danger"
                            property bool isAccent: modelData.tone === "accent"
                            width: 238 * qmHome.s
                            height: 94 * qmHome.s
                            radius: 20 * qmHome.s
                            scale: isFocused ? 1.03 : 1.0
                            color: isDanger
                                ? (isFocused ? "#6E1D2A" : "#3E141C")
                                : (isAccent
                                    ? (isFocused ? "#1E467A" : "#152D4F")
                                    : (isFocused ? "#233657" : "#151F31"))
                            border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                            border.color: isFocused
                                ? qmHome.colFocusBorder
                                : (isDanger ? "#A83344" : (isAccent ? "#3A72B8" : "#2A3B58"))
                            antialiasing: true
                            Behavior on scale { NumberAnimation { duration: 70; easing.type: Easing.OutCubic } }
                            Behavior on color { ColorAnimation { duration: 60 } }

                            Row {
                                anchors.centerIn: parent
                                spacing: 12 * qmHome.s
                                Loader {
                                    width: 24 * qmHome.s
                                    height: 24 * qmHome.s
                                    anchors.verticalCenter: parent.verticalCenter
                                    opacity: irBtn.isFocused ? 1.0 : 0.80
                                    sourceComponent: irRemoteOverlay.homeGlyphComp
                                    onLoaded: {
                                        item.glyph = modelData.glyph
                                        item.iconColor = irBtn.isDanger ? "#FFB3BE" : (irBtn.isAccent ? "#9ECEFF" : "#E6EFFC")
                                    }
                                }
                                Text {
                                    text: modelData.label
                                    color: irBtn.isFocused ? "#FFFFFF" : (irBtn.isDanger ? "#FFE1E6" : "#E6EFFC")
                                    font.family: qmHome.family
                                    font.pixelSize: 19 * qmHome.s
                                    font.weight: Font.DemiBold
                                    anchors.verticalCenter: parent.verticalCenter
                                }
                            }

                            MouseArea {
                                anchors.fill: parent
                                hoverEnabled: true
                                enabled: qmHome.irPanelOpen && !qmHome.dimmed
                                onEntered: qmHome.cb("onIrFocus", irGridRow.rIdx, index)
                                onClicked: qmHome.cb("onIrActivate", irGridRow.rIdx, index)
                            }
                        }
                    }
                }
            }
        }

        // Live command feedback line
        Text {
            x: 38 * qmHome.s
            y: 432 * qmHome.s
            width: parent.width - 76 * qmHome.s
            horizontalAlignment: Text.AlignHCenter
            elide: Text.ElideRight
            text: qmHome.irLastSent.length > 0 ? qmHome.irLastSent : "Press any button while aiming Magic Remote at LG CM4540"
            color: qmHome.irLastSent.indexOf("Failed") === 0 ? "#FCA5A5" : "#9EC6FA"
            font.family: qmHome.family
            font.pixelSize: 15 * qmHome.s
            font.weight: Font.DemiBold
        }

        // Footer Row (Row 3: Profile switcher | Auto Wake toggle | Done)
        Row {
            id: irFootRow
            x: 38 * qmHome.s
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 28 * qmHome.s
            spacing: 14 * qmHome.s

            Rectangle {
                id: irProfBtn
                property bool isFocused: qmHome.irFocusRow === 3 && qmHome.irFocusCol === 0
                width: 320 * qmHome.s
                height: 52 * qmHome.s
                radius: 26 * qmHome.s
                color: isFocused ? "#24395C" : "#162135"
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : "#314669"
                antialiasing: true

                Text {
                    anchors.centerIn: parent
                    width: parent.width - 28 * qmHome.s
                    horizontalAlignment: Text.AlignHCenter
                    elide: Text.ElideRight
                    text: qmHome.irBusy ? "Switching Profile..." : ("Profile: " + qmHome.irProfileLabel)
                    color: irProfBtn.isFocused ? "#FFFFFF" : "#DCE7F7"
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.DemiBold
                }
                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.irPanelOpen && !qmHome.dimmed && !qmHome.irBusy
                    onEntered: qmHome.cb("onIrFocus", 3, 0)
                    onClicked: qmHome.cb("onIrActivate", 3, 0)
                }
            }

            Rectangle {
                id: irAutoWakeBtn
                property bool isFocused: qmHome.irFocusRow === 3 && qmHome.irFocusCol === 1
                width: 242 * qmHome.s
                height: 52 * qmHome.s
                radius: 26 * qmHome.s
                color: qmHome.irAutoWake
                    ? (isFocused ? "#1E4B39" : "#123026")
                    : (isFocused ? "#243654" : "#162135")
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (qmHome.irAutoWake ? "#2D7F60" : "#314669")
                antialiasing: true

                Text {
                    anchors.centerIn: parent
                    text: "Auto Wake: " + (qmHome.irAutoWake ? "On" : "Off")
                    color: irAutoWakeBtn.isFocused ? "#FFFFFF" : (qmHome.irAutoWake ? "#D9F7EA" : "#B8C6DC")
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.DemiBold
                }
                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.irPanelOpen && !qmHome.dimmed
                    onEntered: qmHome.cb("onIrFocus", 3, 1)
                    onClicked: qmHome.cb("onIrActivate", 3, 1)
                }
            }

            Rectangle {
                id: irDoneBtn
                property bool isFocused: qmHome.irFocusRow === 3 && qmHome.irFocusCol === 2
                width: 154 * qmHome.s
                height: 52 * qmHome.s
                radius: 26 * qmHome.s
                color: isFocused ? "#274775" : "#1B3357"
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : "#3F6BA8"
                antialiasing: true

                Text {
                    anchors.centerIn: parent
                    text: "Done"
                    color: "#FFFFFF"
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.DemiBold
                }
                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.irPanelOpen && !qmHome.dimmed
                    onEntered: qmHome.cb("onIrFocus", 3, 2)
                    onClicked: qmHome.cb("onIrActivate", 3, 2)
                }
            }
        }
    }
}
