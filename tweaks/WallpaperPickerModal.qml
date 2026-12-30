import QtQuick 2.4

Item {
    id: wpPickerOverlay
    readonly property var qmHome: parent.homeRef
    anchors.fill: parent

    Connections {
        target: wpPickerOverlay.qmHome
        onWpFocusIdxChanged: {
            var idx = wpPickerOverlay.qmHome.wpFocusIdx
            if (idx >= 0 && idx < wpPickerOverlay.qmHome.wallpaperList.length) {
                wpGridView.positionViewAtIndex(idx, GridView.Contain)
            }
        }
    }

    Rectangle {
        anchors.fill: parent
        color: "#A804070D"
        MouseArea {
            anchors.fill: parent
            enabled: qmHome.wpPickerOpen && !qmHome.dimmed
            onClicked: qmHome.cb("onCloseWpPicker")
        }
    }

    Rectangle {
        id: wpCard
        anchors.centerIn: parent
        width: 1260 * qmHome.s
        height: 760 * qmHome.s
        radius: 30 * qmHome.s
        color: "#EC0B111D"
        border.width: Math.max(1, 1.5 * qmHome.s)
        border.color: "#334768"
        antialiasing: true

        MouseArea {
            anchors.fill: parent
            enabled: qmHome.wpPickerOpen && !qmHome.dimmed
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
            x: 38 * qmHome.s
            y: 26 * qmHome.s
            width: parent.width - 76 * qmHome.s
            height: 60 * qmHome.s

            Column {
                anchors.left: parent.left
                anchors.verticalCenter: parent.verticalCenter
                spacing: 4 * qmHome.s

                Text {
                    text: "Wallpapers"
                    color: qmHome.colText
                    font.family: qmHome.family
                    font.pixelSize: 30 * qmHome.s
                    font.weight: Font.DemiBold
                }
                Text {
                    text: qmHome.wallpaperList.length + " themes · OK applies immediately · Current: " + qmHome.wallpaperLabel
                    color: qmHome.colMuted
                    font.family: qmHome.family
                    font.pixelSize: 15 * qmHome.s
                }
            }

            Row {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                spacing: 10 * qmHome.s

                // Header slot -2: Dim toggle
                Rectangle {
                    id: wpDimPill
                    property bool isFocused: qmHome.wpFocusIdx === -2
                    height: 42 * qmHome.s
                    width: wpDimTxt.implicitWidth + 34 * qmHome.s
                    radius: 21 * qmHome.s
                    color: qmHome.wallpaperDimOn ? (isFocused ? "#234B80" : "#183358") : (isFocused ? "#243654" : "#162033")
                    border.width: isFocused ? Math.max(2, 2.5 * qmHome.s) : Math.max(1, qmHome.s)
                    border.color: isFocused ? qmHome.colFocusBorder : (qmHome.wallpaperDimOn ? qmHome.colAccent : "#2E405E")
                    antialiasing: true

                    Text {
                        id: wpDimTxt
                        anchors.centerIn: parent
                        text: qmHome.wallpaperDimOn ? "Dim Scrim: On" : "Dim Scrim: Off"
                        color: (wpDimPill.isFocused || qmHome.wallpaperDimOn) ? "#FFFFFF" : qmHome.colMuted
                        font.family: qmHome.family
                        font.pixelSize: 15 * qmHome.s
                        font.weight: Font.DemiBold
                    }
                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.wpPickerOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onWpFocus", -2)
                        onClicked: qmHome.cb("onToggleWpDim")
                    }
                }

                // Header slot -1: Done
                Rectangle {
                    id: wpDonePill
                    property bool isFocused: qmHome.wpFocusIdx === -1
                    height: 42 * qmHome.s
                    width: 112 * qmHome.s
                    radius: 21 * qmHome.s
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
                        enabled: qmHome.wpPickerOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onWpFocus", -1)
                        onClicked: qmHome.cb("onCloseWpPicker")
                    }
                }
            }
        }

        // 4-Column Thumbnail GridView (low-res 320x180 decoded thumbs, cache:false for tiny RAM)
        GridView {
            id: wpGridView
            x: 34 * qmHome.s
            y: 106 * qmHome.s
            width: parent.width - 68 * qmHome.s
            height: 620 * qmHome.s
            cellWidth: 298 * qmHome.s
            cellHeight: 204 * qmHome.s
            clip: true
            cacheBuffer: 220 * qmHome.s
            boundsBehavior: Flickable.StopAtBounds
            model: qmHome.wallpaperList

            delegate: Item {
                id: wpCell
                property bool isFocused: qmHome.wpFocusIdx === index
                property bool isActive: qmHome.wallpaperId === modelData.id
                width: wpGridView.cellWidth
                height: wpGridView.cellHeight
                z: isFocused ? 5 : 1

                Rectangle {
                    id: wpThumbCard
                    anchors.centerIn: parent
                    width: 280 * qmHome.s
                    height: 184 * qmHome.s
                    radius: 18 * qmHome.s
                    scale: wpCell.isFocused ? 1.035 : 1.0
                    color: "#0C121E"
                    border.width: wpCell.isFocused ? Math.max(2, 3 * qmHome.s) : (wpCell.isActive ? Math.max(2, 2 * qmHome.s) : Math.max(1, qmHome.s))
                    border.color: wpCell.isFocused ? qmHome.colFocusBorder : (wpCell.isActive ? qmHome.colAccent : "#263650")
                    antialiasing: true
                    Behavior on scale { NumberAnimation { duration: 75; easing.type: Easing.OutCubic } }

                    // Thumbnail preview
                    Image {
                        id: wpThumbImg
                        anchors.fill: parent
                        anchors.margins: 3 * qmHome.s
                        visible: !!modelData.url && status === Image.Ready
                        source: modelData.url ? modelData.url : ""
                        fillMode: Image.PreserveAspectCrop
                        asynchronous: true
                        cache: false
                        smooth: true
                        sourceSize.width: 320
                        sourceSize.height: 180
                    }

                    // Solid Obsidian dark card preview when url is empty
                    Rectangle {
                        anchors.fill: parent
                        anchors.margins: 3 * qmHome.s
                        radius: 15 * qmHome.s
                        visible: !modelData.url || wpThumbImg.status !== Image.Ready
                        gradient: Gradient {
                            GradientStop { position: 0.0; color: "#121B2E" }
                            GradientStop { position: 1.0; color: "#06090F" }
                        }
                    }

                    // Bottom label pill scrim
                    Rectangle {
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.bottom: parent.bottom
                        anchors.margins: 3 * qmHome.s
                        height: 40 * qmHome.s
                        color: "#C4080D18"

                        Text {
                            anchors.left: parent.left
                            anchors.leftMargin: 12 * qmHome.s
                            anchors.right: parent.right
                            anchors.rightMargin: 12 * qmHome.s
                            anchors.verticalCenter: parent.verticalCenter
                            elide: Text.ElideRight
                            text: modelData.label || modelData.id
                            color: (wpCell.isFocused || wpCell.isActive) ? "#FFFFFF" : "#D0DDF0"
                            font.family: qmHome.family
                            font.pixelSize: 15 * qmHome.s
                            font.weight: Font.DemiBold
                        }
                    }

                    // Active badge
                    Rectangle {
                        visible: wpCell.isActive
                        anchors.top: parent.top
                        anchors.right: parent.right
                        anchors.topMargin: 10 * qmHome.s
                        anchors.rightMargin: 10 * qmHome.s
                        height: 24 * qmHome.s
                        width: wpActTxt.implicitWidth + 16 * qmHome.s
                        radius: 12 * qmHome.s
                        color: "#1B467C"
                        border.width: Math.max(1, qmHome.s)
                        border.color: "#7CC0FF"
                        antialiasing: true

                        Text {
                            id: wpActTxt
                            anchors.centerIn: parent
                            text: "ACTIVE"
                            color: "#FFFFFF"
                            font.family: qmHome.family
                            font.pixelSize: 10 * qmHome.s
                            font.weight: Font.Bold
                            font.letterSpacing: 1.0 * qmHome.s
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: qmHome.wpPickerOpen && !qmHome.dimmed
                        onEntered: qmHome.cb("onWpFocus", index)
                        onClicked: qmHome.cb("onSelectWallpaper", modelData.id)
                    }
                }
            }
        }
    }
}
