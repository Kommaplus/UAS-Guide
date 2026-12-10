import QtQuick 2.0
import Sailfish.Silica 1.0

// Reusable fold-out note: hidden by default, tap toggles the body text.
// Same interaction pattern as the OSO explanations in SoraResultPage:
// title switches to highlight color when unfolded, chevron rotates.
Item {
    id: root

    property string title: ""
    property string text: ""
    property bool expanded: false

    width: parent ? parent.width : Screen.width
    height: headerItem.height + (expanded ? bodyLabel.height + Theme.paddingMedium : 0)

    Behavior on height { NumberAnimation { duration: 150; easing.type: Easing.InOutQuad } }

    BackgroundItem {
        id: headerItem
        width: parent.width
        height: Math.max(implicitHeight, row.height)
        onClicked: root.expanded = !root.expanded

        Row {
            id: row
            x: Theme.horizontalPageMargin
            width: parent.width - 2 * Theme.horizontalPageMargin
            height: titleLabel.height + Theme.paddingSmall * 2
            anchors.verticalCenter: parent.verticalCenter
            spacing: Theme.paddingMedium

            Image {
                id: chevron
                anchors.verticalCenter: parent.verticalCenter
                source: "image://theme/icon-lock-more"
                rotation: root.expanded ? 180 : 0
                Behavior on rotation { NumberAnimation { duration: 150 } }
            }

            Label {
                id: titleLabel
                anchors.verticalCenter: parent.verticalCenter
                width: parent.width - chevron.width - parent.spacing
                wrapMode: Text.WordWrap
                font.pixelSize: Theme.fontSizeSmall
                color: root.expanded ? Theme.highlightColor : Theme.primaryColor
                text: root.title
            }
        }
    }

    Label {
        id: bodyLabel
        visible: root.expanded
        anchors.top: headerItem.bottom
        anchors.topMargin: Theme.paddingSmall
        x: Theme.horizontalPageMargin
        width: parent.width - 2 * Theme.horizontalPageMargin
        wrapMode: Text.WordWrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.highlightColor
        text: root.text
    }
}
