import QtQuick 2.4

Rectangle {
    id: runningPanelOverlay
    readonly property var qmHome: parent.homeRef
    readonly property Component homeGlyphComp: parent.glyphCompRef
    anchors.fill: parent
    color: "#CC04070D"

    Connections {
        target: runningPanelOverlay.qmHome
        onRunningFocusRowChanged: {
            var r = runningPanelOverlay.qmHome.runningFocusRow
            if (r < 0) return
            if (runningPanelOverlay.qmHome.runningTab === 0 && r < runningPanelOverlay.qmHome.runningApps.length) {
                runningListView.positionViewAtIndex(r, ListView.Contain)
            } else if (runningPanelOverlay.qmHome.runningTab === 1 && r < runningPanelOverlay.qmHome.runningDaemons.length) {
                daemonsListView.positionViewAtIndex(r, ListView.Contain)
            }
        }
    }

    MouseArea {
        anchors.fill: parent
        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
        onClicked: qmHome.cb("onCloseRunningPanel")
    }

    Rectangle {
        id: runningCard
        width: 1080 * qmHome.s
        height: 690 * qmHome.s
        radius: 30 * qmHome.s
        anchors.centerIn: parent
        color: "#F20D1422"
        border.width: Math.max(1, 1.5 * qmHome.s)
        border.color: "#2B3D5B"
        antialiasing: true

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
                    text: "Running"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 30 * qmHome.s
                    font.weight: Font.DemiBold
                }
                Text {
                    text: qmHome.runningTab === 0
                        ? (qmHome.runningApps.length > 0
                            ? (qmHome.runningApps.length + (qmHome.runningApps.length === 1 ? " running app" : " running apps"))
                            : "All clear · no background apps running")
                        : (qmHome.daemonRunningCount + " of " + qmHome.runningDaemons.length + " background daemons active · Essential services locked")
                    color: qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                }
            }

            // Segmented Apps | Daemons tab toggle (Row -1)
            Row {
                anchors.right: runDoneBtn.left
                anchors.rightMargin: 14 * qmHome.s
                anchors.verticalCenter: parent.verticalCenter
                spacing: 8 * qmHome.s

                Rectangle {
                    id: tabAppsBtn
                    property bool isFocused: qmHome.runningFocusRow === -1 && qmHome.runningFocusCol === 0
                    property bool isActive: qmHome.runningTab === 0
                    height: 42 * qmHome.s
                    width: tabAppsTxt.implicitWidth + 32 * qmHome.s
                    radius: 21 * qmHome.s
                    color: tabAppsBtn.isActive ? (tabAppsBtn.isFocused ? "#2D5287" : "#1F3B63") : (tabAppsBtn.isFocused ? "#23304A" : "#141C2B")
                    border.width: tabAppsBtn.isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: tabAppsBtn.isFocused ? qmHome.colFocusBorder : (tabAppsBtn.isActive ? "#4A78B5" : "#27354D")
                    antialiasing: true

                    Text {
                        id: tabAppsTxt
                        anchors.centerIn: parent
                        text: "Apps (" + qmHome.runningApps.length + ")"
                        color: tabAppsBtn.isActive ? "#FFFFFF" : qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onRunningFocus", -1, 0)
                        onClicked: qmHome.cb("onSetRunningTab", 0)
                    }
                }

                Rectangle {
                    id: tabDaemonsBtn
                    property bool isFocused: qmHome.runningFocusRow === -1 && qmHome.runningFocusCol === 1
                    property bool isActive: qmHome.runningTab === 1
                    height: 42 * qmHome.s
                    width: tabDaemonsTxt.implicitWidth + 32 * qmHome.s
                    radius: 21 * qmHome.s
                    color: tabDaemonsBtn.isActive ? (tabDaemonsBtn.isFocused ? "#2D5287" : "#1F3B63") : (tabDaemonsBtn.isFocused ? "#23304A" : "#141C2B")
                    border.width: tabDaemonsBtn.isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: tabDaemonsBtn.isFocused ? qmHome.colFocusBorder : (tabDaemonsBtn.isActive ? "#4A78B5" : "#27354D")
                    antialiasing: true

                    Text {
                        id: tabDaemonsTxt
                        anchors.centerIn: parent
                        text: "Daemons (" + qmHome.daemonRunningCount + "/" + qmHome.runningDaemons.length + ")"
                        color: tabDaemonsBtn.isActive ? "#FFFFFF" : qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onRunningFocus", -1, 1)
                        onClicked: qmHome.cb("onSetRunningTab", 1)
                    }
                }
            }

            Rectangle {
                id: runDoneBtn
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

        // Running apps / daemons list
        Item {
            x: 38 * qmHome.s
            y: 112 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 462 * qmHome.s
            clip: true

            Text {
                visible: qmHome.runningTab === 0 && qmHome.runningApps.length === 0
                anchors.centerIn: parent
                text: "No background apps to close."
                color: qmHome.colSubtle
                font.family: qmHome.family
                font.pixelSize: 21 * qmHome.s
            }

            Text {
                visible: qmHome.runningTab === 1 && qmHome.runningDaemons.length === 0
                anchors.centerIn: parent
                text: "Scanning background daemons..."
                color: qmHome.colSubtle
                font.family: qmHome.family
                font.pixelSize: 21 * qmHome.s
            }

            ListView {
                id: daemonsListView
                anchors.fill: parent
                spacing: 10 * qmHome.s
                clip: true
                boundsBehavior: Flickable.StopAtBounds
                model: qmHome.runningDaemons
                visible: qmHome.runningTab === 1 && qmHome.runningDaemons.length > 0

                delegate: Rectangle {
                    id: daemonRow
                    property bool rowFocused: qmHome.runningFocusRow === index
                    property bool isEss: !!modelData.essential
                    property bool isBusy: qmHome.daemonBusyId === modelData.id
                    property bool isOn: !!(modelData.enabled || modelData.running)
                    width: ListView.view.width
                    height: 74 * qmHome.s
                    radius: 18 * qmHome.s
                    color: daemonRow.rowFocused ? "#1B2840" : "#141D2E"
                    border.width: Math.max(1, qmHome.s)
                    border.color: daemonRow.rowFocused ? "#4B6A9B" : "#25344E"
                    antialiasing: true

                    Row {
                        anchors.left: parent.left
                        anchors.leftMargin: 18 * qmHome.s
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 14 * qmHome.s

                        Rectangle {
                            width: 44 * qmHome.s
                            height: 44 * qmHome.s
                            radius: 12 * qmHome.s
                            color: daemonRow.isEss ? "#2B2413" : (modelData.running ? "#132E24" : "#1B2230")
                            border.width: Math.max(1, qmHome.s)
                            border.color: daemonRow.isEss ? "#8A6A22" : (modelData.running ? "#2A7A59" : "#2E3A4F")
                            anchors.verticalCenter: parent.verticalCenter
                            antialiasing: true

                            Rectangle {
                                width: 12 * qmHome.s
                                height: 12 * qmHome.s
                                radius: 6 * qmHome.s
                                anchors.centerIn: parent
                                color: daemonRow.isEss ? "#F5B041" : (modelData.running ? "#34D399" : "#64748B")
                            }
                        }

                        Column {
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 2 * qmHome.s
                            Text {
                                width: 560 * qmHome.s
                                elide: Text.ElideRight
                                text: modelData.title || modelData.id
                                color: qmHome.colText
                                font.family: qmHome.family
                                font.pixelSize: 18 * qmHome.s
                                font.weight: Font.DemiBold
                            }
                            Text {
                                width: 560 * qmHome.s
                                elide: Text.ElideRight
                                text: modelData.subtitle || modelData.desc || modelData.script
                                color: daemonRow.isEss ? "#E9C46A" : (modelData.running ? "#8FE3B5" : qmHome.colSubtle)
                                font.family: qmHome.family
                                font.pixelSize: 13 * qmHome.s
                            }
                        }
                    }

                    Rectangle {
                        id: daemonActBtn
                        anchors.right: parent.right
                        anchors.rightMargin: 16 * qmHome.s
                        anchors.verticalCenter: parent.verticalCenter
                        height: 38 * qmHome.s
                        width: daemonRow.isEss ? 124 * qmHome.s : 112 * qmHome.s
                        radius: 19 * qmHome.s
                        color: daemonRow.isEss ? "#241E12"
                            : (daemonRow.isBusy ? "#222E44"
                            : (daemonRow.isOn ? (daemonRow.rowFocused ? "#62212D" : "#34171D")
                            : (daemonRow.rowFocused ? "#1B523D" : "#123026")))
                        border.width: daemonRow.rowFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                        border.color: daemonRow.rowFocused ? qmHome.colFocusBorder
                            : (daemonRow.isEss ? "#785C22"
                            : (daemonRow.isOn ? "#7A2E3B" : "#2D8563"))
                        antialiasing: true

                        Text {
                            anchors.centerIn: parent
                            text: daemonRow.isEss ? "Essential"
                                : (daemonRow.isBusy ? "Working..."
                                : (daemonRow.isOn ? "Disable" : "Enable"))
                            color: daemonRow.isEss ? "#F3C969"
                                : (daemonRow.isBusy ? qmHome.colMuted
                                : (daemonRow.isOn ? (daemonRow.rowFocused ? "#FFFFFF" : "#FFD2D9")
                                : (daemonRow.rowFocused ? "#FFFFFF" : "#A7F3D0")))
                            font.family: qmHome.family
                            font.pixelSize: 14 * qmHome.s
                            font.weight: Font.DemiBold
                        }

                        MouseArea {
                            anchors.fill: parent
                            hoverEnabled: true
                            enabled: qmHome.runningPanelOpen && qmHome.runningTab === 1 && !qmHome.dimmed
                            onEntered: qmHome.cb("onRunningFocus", index, 0)
                            onClicked: qmHome.cb("onToggleDaemon", modelData.id)
                        }
                    }
                }
            }

            ListView {
                id: runningListView
                anchors.fill: parent
                spacing: 12 * qmHome.s
                clip: true
                boundsBehavior: Flickable.StopAtBounds
                model: qmHome.runningApps
                visible: qmHome.runningTab === 0 && qmHome.runningApps.length > 0

                delegate: Rectangle {
                    id: runRow
                    property bool rowFocused: qmHome.runningFocusRow === index
                    property bool openFocused: rowFocused && qmHome.runningFocusCol === 0
                    property bool closeFocused: rowFocused && qmHome.runningFocusCol === 1
                    width: ListView.view.width
                    height: 76 * qmHome.s
                    radius: 18 * qmHome.s
                    color: rowFocused ? "#1B2840" : "#141D2E"
                    border.width: Math.max(1, qmHome.s)
                    border.color: rowFocused ? "#4B6A9B" : "#25344E"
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
                                visible: !modelData.glyph && !!modelData.icon && status === Image.Ready
                                source: (!modelData.glyph && modelData.icon) ? qmHome.iconUrl(modelData.icon) : ""
                                fillMode: Image.PreserveAspectFit
                                asynchronous: true
                                smooth: true
                                sourceSize.width: 64
                                sourceSize.height: 64
                            }
                            Image {
                                id: runXboxIcon
                                anchors.centerIn: parent
                                width: 30 * qmHome.s
                                height: 30 * qmHome.s
                                visible: !!modelData.isXbox && status === Image.Ready
                                source: modelData.isXbox ? qmHome.xboxLogoUrl : ""
                                fillMode: Image.PreserveAspectFit
                                asynchronous: true
                                smooth: true
                                sourceSize.width: 64
                                sourceSize.height: 64
                            }
                            Loader {
                                anchors.centerIn: parent
                                width: 24 * qmHome.s
                                height: 24 * qmHome.s
                                visible: !!modelData.glyph && (!modelData.isXbox || runXboxIcon.status !== Image.Ready)
                                sourceComponent: runningPanelOverlay.homeGlyphComp
                                onLoaded: {
                                    item.glyph = Qt.binding(function () { return modelData.glyph || "" })
                                    item.iconColor = "#FFFFFF"
                                }
                            }
                            Text {
                                visible: !modelData.glyph && runIcon.status !== Image.Ready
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
                                text: modelData.subtitle ? modelData.subtitle : ((modelData.appType === "web" ? "Web App" : "Native App") + " · " + modelData.id)
                                color: modelData.isInput ? "#8FE3B5" : qmHome.colSubtle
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
                            color: runRow.openFocused ? "#274775" : "#192A44"
                            border.width: runRow.openFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                            border.color: runRow.openFocused ? qmHome.colFocusBorder : "#32527E"
                            antialiasing: true

                            Text {
                                anchors.centerIn: parent
                                text: "Open"
                                color: runRow.openFocused ? "#FFFFFF" : "#D8E9FF"
                                font.family: qmHome.family
                                font.pixelSize: 15 * qmHome.s
                                font.weight: Font.DemiBold
                            }
                            MouseArea {
                                anchors.fill: parent
                                hoverEnabled: true
                                enabled: qmHome.runningPanelOpen && !qmHome.dimmed && !qmHome.launching
                                onEntered: qmHome.cb("onRunningFocus", index, 0)
                                onClicked: qmHome.cb("onLaunchRunningApp", modelData.id)
                            }
                        }

                        Rectangle {
                            height: 38 * qmHome.s
                            width: 86 * qmHome.s
                            radius: 19 * qmHome.s
                            color: runRow.closeFocused ? "#62212D" : "#34171D"
                            border.width: runRow.closeFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                            border.color: runRow.closeFocused ? qmHome.colFocusBorder : "#7A2E3B"
                            antialiasing: true

                            Text {
                                anchors.centerIn: parent
                                text: "Close"
                                color: runRow.closeFocused ? "#FFFFFF" : "#FFD2D9"
                                font.family: qmHome.family
                                font.pixelSize: 15 * qmHome.s
                                font.weight: Font.DemiBold
                            }
                            MouseArea {
                                anchors.fill: parent
                                hoverEnabled: true
                                enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                                onEntered: qmHome.cb("onRunningFocus", index, 1)
                                onClicked: qmHome.cb("onCloseRunningApp", modelData.id, modelData.title)
                            }
                        }
                    }
                }
            }
        }

        // Bottom action bar
        Item {
            id: runFootBar
            property bool barFocused: qmHome.runningFocusRow === (qmHome.runningTab === 1 ? qmHome.runningDaemons.length : qmHome.runningApps.length)
            x: 38 * qmHome.s
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 28 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 54 * qmHome.s

            Row {
                anchors.left: parent.left
                anchors.verticalCenter: parent.verticalCenter
                spacing: 10 * qmHome.s

                Rectangle {
                    property bool isFocused: runFootBar.barFocused && qmHome.runningFocusCol === 0
                    height: 48 * qmHome.s
                    width: 118 * qmHome.s
                    radius: 24 * qmHome.s
                    color: isFocused ? "#243654" : "#182235"
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : "#2E405E"
                    antialiasing: true

                    Text {
                        anchors.centerIn: parent
                        text: "Refresh"
                        color: qmHome.colText
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onRunningFocus", (qmHome.runningTab === 1 ? qmHome.runningDaemons.length : qmHome.runningApps.length), 0)
                        onClicked: qmHome.cb("onRefreshRunningApps")
                    }
                }

                Rectangle {
                    property bool isFocused: runFootBar.barFocused && qmHome.runningFocusCol === 1
                    height: 48 * qmHome.s
                    width: 156 * qmHome.s
                    radius: 24 * qmHome.s
                    color: qmHome.runningApps.length > 0 ? (isFocused ? "#5C2531" : "#381B22") : "#141A26"
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.runningApps.length > 0 ? "#91384A" : "#222D40")
                    antialiasing: true

                    Text {
                        anchors.centerIn: parent
                        text: "Close All Apps"
                        color: qmHome.runningApps.length > 0 ? "#FFD7DF" : qmHome.colSubtle
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed && qmHome.runningApps.length > 0
                        onEntered: qmHome.cb("onRunningFocus", (qmHome.runningTab === 1 ? qmHome.runningDaemons.length : qmHome.runningApps.length), 1)
                        onClicked: qmHome.cb("onCloseAllRunningApps")
                    }
                }

                Rectangle {
                    property bool isFocused: runFootBar.barFocused && qmHome.runningFocusCol === 2
                    height: 48 * qmHome.s
                    width: quickStartRow.width + 34 * qmHome.s
                    radius: 24 * qmHome.s
                    color: qmHome.quickStartOn ? (isFocused ? "#1B4B3A" : "#123127") : (isFocused ? "#243654" : "#161E2E")
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.quickStartOn ? "#2F8A68" : "#2C3B56")
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 100 } }

                    Row {
                        id: quickStartRow
                        anchors.centerIn: parent
                        spacing: 7 * qmHome.s
                        Loader {
                            width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            sourceComponent: runningPanelOverlay.homeGlyphComp
                            onLoaded: {
                                item.glyph = "bolt"
                                item.iconColor = Qt.binding(function () { return qmHome.quickStartOn ? "#5CE6A8" : qmHome.colMuted })
                            }
                        }
                        Text {
                            text: qmHome.quickStartOn ? "Quick Start+: On" : "Quick Start+: Off"
                            color: qmHome.quickStartOn ? "#D9F7EA" : qmHome.colMuted
                            font.family: qmHome.family
                            font.pixelSize: 15 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onRunningFocus", (qmHome.runningTab === 1 ? qmHome.runningDaemons.length : qmHome.runningApps.length), 2)
                        onClicked: qmHome.cb("onToggleQuickStart")
                    }
                }

                Rectangle {
                    property bool isFocused: runFootBar.barFocused && qmHome.runningFocusCol === 3
                    height: 48 * qmHome.s
                    width: syncTimeRow.width + 34 * qmHome.s
                    radius: 24 * qmHome.s
                    color: qmHome.timeSyncing ? "#1E4B39" : (isFocused ? "#23406A" : "#15253B")
                    border.width: (isFocused || qmHome.timeSyncing) ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.timeSyncing ? "#34D399" : "#365C8F")
                    antialiasing: true
                    Behavior on color { ColorAnimation { duration: 100 } }

                    Row {
                        id: syncTimeRow
                        anchors.centerIn: parent
                        spacing: 7 * qmHome.s
                        Loader {
                            width: 17 * qmHome.s; height: 17 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                            sourceComponent: runningPanelOverlay.homeGlyphComp
                            onLoaded: {
                                item.glyph = "clock"
                                item.iconColor = Qt.binding(function () { return qmHome.timeSyncing ? "#6EE7B7" : "#9BC8FF" })
                            }
                        }
                        Text {
                            text: qmHome.timeSyncing ? "Syncing..." : "Sync Tehran Time"
                            color: qmHome.timeSyncing ? "#D9F7EA" : "#E2EEFF"
                            font.family: qmHome.family
                            font.pixelSize: 15 * qmHome.s
                            font.weight: Font.DemiBold
                            anchors.verticalCenter: parent.verticalCenter
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.runningPanelOpen && !qmHome.dimmed && !qmHome.timeSyncing
                        onEntered: qmHome.cb("onRunningFocus", (qmHome.runningTab === 1 ? qmHome.runningDaemons.length : qmHome.runningApps.length), 3)
                        onClicked: qmHome.cb("onSyncTehranTime")
                    }
                }
            }

            Rectangle {
                property bool isFocused: runFootBar.barFocused && qmHome.runningFocusCol === 4
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                height: 48 * qmHome.s
                width: rebootRow.width + 36 * qmHome.s
                radius: 24 * qmHome.s
                color: qmHome.rebootArmed ? "#9B1C2C" : (isFocused ? "#4D2028" : "#2A161A")
                border.width: (qmHome.rebootArmed || isFocused) ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : (qmHome.rebootArmed ? "#FF7B89" : "#6E2E38")
                antialiasing: true
                Behavior on color { ColorAnimation { duration: 100 } }

                Row {
                    id: rebootRow
                    anchors.centerIn: parent
                    spacing: 8 * qmHome.s
                    Loader {
                        width: 18 * qmHome.s; height: 18 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                        sourceComponent: runningPanelOverlay.homeGlyphComp
                        onLoaded: {
                            item.glyph = "power"
                            item.iconColor = Qt.binding(function () { return qmHome.rebootArmed ? "#FFFFFF" : "#FF9BA8" })
                        }
                    }
                    Text {
                        text: qmHome.rebootArmed ? "Confirm Reboot?" : "Reboot TV"
                        color: qmHome.rebootArmed ? "#FFFFFF" : "#FFD2D9"
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                        anchors.verticalCenter: parent.verticalCenter
                    }
                }

                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.runningPanelOpen && !qmHome.dimmed
                    onEntered: qmHome.cb("onRunningFocus", (qmHome.runningTab === 1 ? qmHome.runningDaemons.length : qmHome.runningApps.length), 4)
                    onClicked: qmHome.triggerRebootPress()
                }
            }
        }
    }
}
