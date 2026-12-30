import QtQuick 2.4

Rectangle {
    id: dockEditorOverlay
    readonly property var qmHome: parent.homeRef
    readonly property Component homeGlyphComp: parent.glyphCompRef
    anchors.fill: parent
    color: "#D004070D"

    function syncScroll() {
        var pane = qmHome.dockEditPane
        var row = qmHome.dockEditRow
        if (pane === 0 && row >= 0 && row < qmHome.dockPinned.length) {
            dockPinnedList.positionViewAtIndex(row, ListView.Contain)
        } else if (pane === 1 && row >= 0 && row < qmHome.dockAvailable.length) {
            dockAvailList.positionViewAtIndex(row, ListView.Contain)
        }
    }

    Connections {
        target: dockEditorOverlay.qmHome
        onDockEditRowChanged: dockEditorOverlay.syncScroll()
        onDockEditPaneChanged: dockEditorOverlay.syncScroll()
    }

    MouseArea {
        anchors.fill: parent
        enabled: qmHome.dockEditorOpen && !qmHome.dimmed
        onClicked: qmHome.cb("onCloseDockEditor")
    }

    Rectangle {
        id: dockEditorCard
        width: 1220 * qmHome.s
        height: 780 * qmHome.s
        radius: 30 * qmHome.s
        anchors.centerIn: parent
        color: "#F40D1422"
        border.width: Math.max(1, 1.5 * qmHome.s)
        border.color: "#2B3D5B"
        antialiasing: true

        MouseArea {
            anchors.fill: parent
            enabled: qmHome.dockEditorOpen && !qmHome.dimmed
        }

        // Header
        Item {
            x: 38 * qmHome.s
            y: 28 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 60 * qmHome.s

            Column {
                anchors.left: parent.left
                anchors.verticalCenter: parent.verticalCenter
                spacing: 4 * qmHome.s

                Text {
                    text: "Customize Home"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 30 * qmHome.s
                    font.weight: Font.DemiBold
                }
                Text {
                    text: qmHome.dockPinned.length + " / " + qmHome.dockMaxCount + " pinned · Order is left to right · All Apps stays last"
                    color: qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                }
            }

            Rectangle {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                height: 40 * qmHome.s
                width: deTopDoneTxt.implicitWidth + 34 * qmHome.s
                radius: 20 * qmHome.s
                color: "#182235"
                border.width: Math.max(1, qmHome.s)
                border.color: "#2E405E"
                antialiasing: true

                Text {
                    id: deTopDoneTxt
                    anchors.centerIn: parent
                    text: "Done"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.DemiBold
                }
                MouseArea {
                    anchors.fill: parent
                    enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                    onClicked: qmHome.cb("onCloseDockEditor")
                }
            }
        }

        // Two-column body: Pinned Order (Left) | Available to Add (Right)
        Item {
            x: 38 * qmHome.s
            y: 106 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 572 * qmHome.s

            // Left Column: Main Home Order
            Column {
                anchors.left: parent.left
                anchors.top: parent.top
                anchors.bottom: parent.bottom
                width: 578 * qmHome.s
                spacing: 12 * qmHome.s

                Text {
                    text: "MAIN HOME ORDER"
                    color: qmHome.colAccentSoft
                    font.family: qmHome.family
                    font.pixelSize: 13 * qmHome.s
                    font.weight: Font.Bold
                    font.letterSpacing: 2.0 * qmHome.s
                }

                Rectangle {
                    width: parent.width
                    height: 540 * qmHome.s
                    radius: 20 * qmHome.s
                    color: "#0A101C"
                    border.width: Math.max(1, qmHome.s)
                    border.color: "#1E2B42"
                    antialiasing: true

                    Text {
                        visible: qmHome.dockPinned.length === 0
                        anchors.centerIn: parent
                        anchors.verticalCenterOffset: -24 * qmHome.s
                        text: "No icons pinned yet.\nAdd apps from the right."
                        horizontalAlignment: Text.AlignHCenter
                        color: qmHome.colSubtle
                        font.family: qmHome.family
                        font.pixelSize: 18 * qmHome.s
                    }

                    ListView {
                        id: dockPinnedList
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.top: parent.top
                        anchors.bottom: allAppsFixedFooter.top
                        anchors.margins: 12 * qmHome.s
                        spacing: 8 * qmHome.s
                        clip: true
                        boundsBehavior: Flickable.StopAtBounds
                        model: qmHome.dockPinned
                        visible: qmHome.dockPinned.length > 0

                        delegate: Rectangle {
                            id: pinRow
                            property bool rowFocused: qmHome.dockEditPane === 0 && qmHome.dockEditRow === index
                            property bool upFocused: rowFocused && qmHome.dockEditCol === 0
                            property bool downFocused: rowFocused && qmHome.dockEditCol === 1
                            property bool rmFocused: rowFocused && qmHome.dockEditCol === 2
                            property bool canUp: index > 0
                            property bool canDown: index < qmHome.dockPinned.length - 1
                            width: ListView.view.width
                            height: 64 * qmHome.s
                            radius: 15 * qmHome.s
                            color: rowFocused ? "#1B2840" : "#121B2B"
                            border.width: Math.max(1, qmHome.s)
                            border.color: rowFocused ? "#4B6A9B" : "#223048"
                            antialiasing: true

                            Row {
                                anchors.left: parent.left
                                anchors.leftMargin: 12 * qmHome.s
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: 12 * qmHome.s

                                Rectangle {
                                    width: 28 * qmHome.s
                                    height: 28 * qmHome.s
                                    radius: 14 * qmHome.s
                                    color: "#1B2B46"
                                    anchors.verticalCenter: parent.verticalCenter
                                    antialiasing: true
                                    Text {
                                        anchors.centerIn: parent
                                        text: String(index + 1)
                                        color: "#9BC8FF"
                                        font.family: qmHome.family
                                        font.pixelSize: 13 * qmHome.s
                                        font.weight: Font.Bold
                                    }
                                }

                                Rectangle {
                                    width: 42 * qmHome.s
                                    height: 42 * qmHome.s
                                    radius: 11 * qmHome.s
                                    color: modelData.tileBg ? modelData.tileBg : "#1E2B42"
                                    anchors.verticalCenter: parent.verticalCenter
                                    antialiasing: true

                                    Image {
                                        id: pinIcon
                                        anchors.centerIn: parent
                                        width: 30 * qmHome.s
                                        height: 30 * qmHome.s
                                        visible: !modelData.glyph && !!modelData.icon && status === Image.Ready
                                        source: (!modelData.glyph && modelData.icon) ? qmHome.iconUrl(modelData.icon) : ""
                                        fillMode: Image.PreserveAspectFit
                                        asynchronous: true
                                        smooth: true
                                        sourceSize.width: 64
                                        sourceSize.height: 64
                                    }
                                    Image {
                                        id: pinXbox
                                        anchors.centerIn: parent
                                        width: 26 * qmHome.s
                                        height: 26 * qmHome.s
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
                                        width: 22 * qmHome.s
                                        height: 22 * qmHome.s
                                        visible: !!modelData.glyph && (!modelData.isXbox || pinXbox.status !== Image.Ready)
                                        sourceComponent: dockEditorOverlay.homeGlyphComp
                                        onLoaded: {
                                            item.glyph = Qt.binding(function () { return modelData.glyph || "" })
                                            item.iconColor = "#FFFFFF"
                                        }
                                    }
                                    Text {
                                        visible: !modelData.glyph && pinIcon.status !== Image.Ready
                                        anchors.centerIn: parent
                                        text: qmHome.initialOf(modelData.title)
                                        color: qmHome.colText
                                        font.family: qmHome.family
                                        font.pixelSize: 17 * qmHome.s
                                        font.weight: Font.Bold
                                    }
                                }

                                Text {
                                    width: 280 * qmHome.s
                                    elide: Text.ElideRight
                                    text: modelData.title || modelData.id
                                    color: qmHome.colText
                                    font.family: qmHome.family
                                    font.pixelSize: 17 * qmHome.s
                                    font.weight: Font.DemiBold
                                    anchors.verticalCenter: parent.verticalCenter
                                }
                            }

                            Row {
                                anchors.right: parent.right
                                anchors.rightMargin: 12 * qmHome.s
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: 8 * qmHome.s

                                Rectangle {
                                    width: 40 * qmHome.s
                                    height: 36 * qmHome.s
                                    radius: 10 * qmHome.s
                                    color: pinRow.upFocused ? "#274775" : (pinRow.canUp ? "#18263D" : "#111824")
                                    border.width: pinRow.upFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                                    border.color: pinRow.upFocused ? qmHome.colFocusBorder : (pinRow.canUp ? "#2E4A73" : "#1E283A")
                                    antialiasing: true
                                    Loader {
                                        anchors.centerIn: parent
                                        width: 18 * qmHome.s; height: 18 * qmHome.s
                                        opacity: pinRow.canUp ? 0.95 : 0.30
                                        sourceComponent: dockEditorOverlay.homeGlyphComp
                                        onLoaded: { item.glyph = "up"; item.iconColor = "#DCEBFF" }
                                    }
                                    MouseArea {
                                        anchors.fill: parent
                                        hoverEnabled: true
                                        enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                                        onEntered: qmHome.cb("onDockEditorFocus", 0, index, 0)
                                        onClicked: if (pinRow.canUp) qmHome.cb("onDockMove", index, -1)
                                    }
                                }

                                Rectangle {
                                    width: 40 * qmHome.s
                                    height: 36 * qmHome.s
                                    radius: 10 * qmHome.s
                                    color: pinRow.downFocused ? "#274775" : (pinRow.canDown ? "#18263D" : "#111824")
                                    border.width: pinRow.downFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                                    border.color: pinRow.downFocused ? qmHome.colFocusBorder : (pinRow.canDown ? "#2E4A73" : "#1E283A")
                                    antialiasing: true
                                    Loader {
                                        anchors.centerIn: parent
                                        width: 18 * qmHome.s; height: 18 * qmHome.s
                                        opacity: pinRow.canDown ? 0.95 : 0.30
                                        sourceComponent: dockEditorOverlay.homeGlyphComp
                                        onLoaded: { item.glyph = "down"; item.iconColor = "#DCEBFF" }
                                    }
                                    MouseArea {
                                        anchors.fill: parent
                                        hoverEnabled: true
                                        enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                                        onEntered: qmHome.cb("onDockEditorFocus", 0, index, 1)
                                        onClicked: if (pinRow.canDown) qmHome.cb("onDockMove", index, 1)
                                    }
                                }

                                Rectangle {
                                    width: 40 * qmHome.s
                                    height: 36 * qmHome.s
                                    radius: 10 * qmHome.s
                                    color: pinRow.rmFocused ? "#62212D" : "#2D161C"
                                    border.width: pinRow.rmFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                                    border.color: pinRow.rmFocused ? qmHome.colFocusBorder : "#722C39"
                                    antialiasing: true
                                    Loader {
                                        anchors.centerIn: parent
                                        width: 17 * qmHome.s; height: 17 * qmHome.s
                                        opacity: pinRow.rmFocused ? 1.0 : 0.78
                                        sourceComponent: dockEditorOverlay.homeGlyphComp
                                        onLoaded: { item.glyph = "minus"; item.iconColor = "#FFD4DC" }
                                    }
                                    MouseArea {
                                        anchors.fill: parent
                                        hoverEnabled: true
                                        enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                                        onEntered: qmHome.cb("onDockEditorFocus", 0, index, 2)
                                        onClicked: qmHome.cb("onDockRemove", index)
                                    }
                                }
                            }
                        }
                    }

                    // Always-last fixed All Apps indicator
                    Rectangle {
                        id: allAppsFixedFooter
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.bottom: parent.bottom
                        anchors.margins: 12 * qmHome.s
                        height: 46 * qmHome.s
                        radius: 13 * qmHome.s
                        color: "#0F1624"
                        border.width: Math.max(1, qmHome.s)
                        border.color: "#1F2D46"
                        antialiasing: true

                        Row {
                            anchors.left: parent.left
                            anchors.leftMargin: 14 * qmHome.s
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 10 * qmHome.s
                            Loader {
                                width: 18 * qmHome.s; height: 18 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                                sourceComponent: dockEditorOverlay.homeGlyphComp
                                onLoaded: { item.glyph = "apps"; item.iconColor = "#6E82A3" }
                            }
                            Text {
                                text: "All Apps · Always last"
                                color: qmHome.colSubtle
                                font.family: qmHome.family
                                font.pixelSize: 15 * qmHome.s
                                font.weight: Font.DemiBold
                                anchors.verticalCenter: parent.verticalCenter
                            }
                        }
                    }
                }
            }

            // Right Column: Available Apps & Inputs to Add
            Column {
                anchors.right: parent.right
                anchors.top: parent.top
                anchors.bottom: parent.bottom
                width: 536 * qmHome.s
                spacing: 12 * qmHome.s

                Text {
                    text: "AVAILABLE TO ADD"
                    color: qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 13 * qmHome.s
                    font.weight: Font.Bold
                    font.letterSpacing: 2.0 * qmHome.s
                }

                Rectangle {
                    width: parent.width
                    height: 540 * qmHome.s
                    radius: 20 * qmHome.s
                    color: "#0A101C"
                    border.width: Math.max(1, qmHome.s)
                    border.color: "#1E2B42"
                    antialiasing: true

                    Text {
                        visible: qmHome.dockAvailable.length === 0
                        anchors.centerIn: parent
                        text: "Everything is pinned."
                        color: qmHome.colSubtle
                        font.family: qmHome.family
                        font.pixelSize: 18 * qmHome.s
                    }

                    ListView {
                        id: dockAvailList
                        anchors.fill: parent
                        anchors.margins: 12 * qmHome.s
                        spacing: 8 * qmHome.s
                        clip: true
                        boundsBehavior: Flickable.StopAtBounds
                        model: qmHome.dockAvailable
                        visible: qmHome.dockAvailable.length > 0

                        delegate: Rectangle {
                            id: availRow
                            property bool rowFocused: qmHome.dockEditPane === 1 && qmHome.dockEditRow === index
                            property bool canAdd: qmHome.dockPinned.length < qmHome.dockMaxCount
                            width: ListView.view.width
                            height: 64 * qmHome.s
                            radius: 15 * qmHome.s
                            color: rowFocused ? "#1B2840" : "#121B2B"
                            border.width: Math.max(1, qmHome.s)
                            border.color: rowFocused ? "#4B6A9B" : "#223048"
                            antialiasing: true

                            Row {
                                anchors.left: parent.left
                                anchors.leftMargin: 12 * qmHome.s
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: 12 * qmHome.s

                                Rectangle {
                                    width: 42 * qmHome.s
                                    height: 42 * qmHome.s
                                    radius: 11 * qmHome.s
                                    color: modelData.tileBg ? modelData.tileBg : "#1E2B42"
                                    anchors.verticalCenter: parent.verticalCenter
                                    antialiasing: true

                                    Image {
                                        id: avIcon
                                        anchors.centerIn: parent
                                        width: 30 * qmHome.s
                                        height: 30 * qmHome.s
                                        visible: !modelData.glyph && !!modelData.icon && status === Image.Ready
                                        source: (!modelData.glyph && modelData.icon) ? qmHome.iconUrl(modelData.icon) : ""
                                        fillMode: Image.PreserveAspectFit
                                        asynchronous: true
                                        smooth: true
                                        sourceSize.width: 64
                                        sourceSize.height: 64
                                    }
                                    Image {
                                        id: avXbox
                                        anchors.centerIn: parent
                                        width: 26 * qmHome.s
                                        height: 26 * qmHome.s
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
                                        width: 22 * qmHome.s
                                        height: 22 * qmHome.s
                                        visible: !!modelData.glyph && (!modelData.isXbox || avXbox.status !== Image.Ready)
                                        sourceComponent: dockEditorOverlay.homeGlyphComp
                                        onLoaded: {
                                            item.glyph = Qt.binding(function () { return modelData.glyph || "" })
                                            item.iconColor = "#FFFFFF"
                                        }
                                    }
                                    Text {
                                        visible: !modelData.glyph && avIcon.status !== Image.Ready
                                        anchors.centerIn: parent
                                        text: qmHome.initialOf(modelData.title)
                                        color: qmHome.colText
                                        font.family: qmHome.family
                                        font.pixelSize: 17 * qmHome.s
                                        font.weight: Font.Bold
                                    }
                                }

                                Column {
                                    anchors.verticalCenter: parent.verticalCenter
                                    spacing: 2 * qmHome.s
                                    Text {
                                        width: 315 * qmHome.s
                                        elide: Text.ElideRight
                                        text: modelData.title || modelData.id
                                        color: qmHome.colText
                                        font.family: qmHome.family
                                        font.pixelSize: 16 * qmHome.s
                                        font.weight: Font.DemiBold
                                    }
                                    Text {
                                        text: modelData.kind || "App"
                                        color: qmHome.colSubtle
                                        font.family: qmHome.family
                                        font.pixelSize: 12 * qmHome.s
                                    }
                                }
                            }

                            Rectangle {
                                anchors.right: parent.right
                                anchors.rightMargin: 12 * qmHome.s
                                anchors.verticalCenter: parent.verticalCenter
                                height: 36 * qmHome.s
                                width: 88 * qmHome.s
                                radius: 18 * qmHome.s
                                color: availRow.canAdd ? (availRow.rowFocused ? "#1E4B39" : "#123026") : "#161D2B"
                                border.width: availRow.rowFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                                border.color: availRow.rowFocused ? qmHome.colFocusBorder : (availRow.canAdd ? "#2D7F60" : "#253044")
                                antialiasing: true

                                Row {
                                    anchors.centerIn: parent
                                    spacing: 5 * qmHome.s
                                    Loader {
                                        width: 14 * qmHome.s; height: 14 * qmHome.s; anchors.verticalCenter: parent.verticalCenter
                                        opacity: availRow.canAdd ? 1.0 : 0.35
                                        sourceComponent: dockEditorOverlay.homeGlyphComp
                                        onLoaded: { item.glyph = "plus"; item.iconColor = "#D9F7EA" }
                                    }
                                    Text {
                                        text: availRow.canAdd ? "Add" : "Full"
                                        color: availRow.canAdd ? "#D9F7EA" : "#55637A"
                                        font.family: qmHome.family
                                        font.pixelSize: 14 * qmHome.s
                                        font.weight: Font.DemiBold
                                        anchors.verticalCenter: parent.verticalCenter
                                    }
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                                    onEntered: qmHome.cb("onDockEditorFocus", 1, index, 0)
                                    onClicked: qmHome.cb("onDockAdd", modelData.id)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Bottom action bar
        Item {
            id: deFootBar
            property bool barFocused: qmHome.dockEditPane === 2
            x: 38 * qmHome.s
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 24 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 50 * qmHome.s

            Rectangle {
                property bool isFocused: deFootBar.barFocused && qmHome.dockEditCol === 0
                anchors.left: parent.left
                anchors.verticalCenter: parent.verticalCenter
                height: 46 * qmHome.s
                width: 184 * qmHome.s
                radius: 23 * qmHome.s
                color: isFocused ? "#243654" : "#182235"
                border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                border.color: isFocused ? qmHome.colFocusBorder : "#2E405E"
                antialiasing: true

                Text {
                    anchors.centerIn: parent
                    text: "Reset Default"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                    font.weight: Font.DemiBold
                }
                MouseArea {
                    anchors.fill: parent
                    hoverEnabled: true
                    enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                    onEntered: qmHome.cb("onDockEditorFocus", 2, 0, 0)
                    onClicked: qmHome.cb("onDockReset")
                }
            }

            Rectangle {
                property bool isFocused: deFootBar.barFocused && qmHome.dockEditCol === 1
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                height: 46 * qmHome.s
                width: 148 * qmHome.s
                radius: 23 * qmHome.s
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
                    enabled: qmHome.dockEditorOpen && !qmHome.dimmed
                    onEntered: qmHome.cb("onDockEditorFocus", 2, 0, 1)
                    onClicked: qmHome.cb("onCloseDockEditor")
                }
            }
        }
    }
}
