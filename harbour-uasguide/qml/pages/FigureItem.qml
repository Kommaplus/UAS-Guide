import QtQuick 2.0
import Sailfish.Silica 1.0

// Collapsible JARUS SORA 2.5 figure (Main Body). Tap the header row to
// fold the figure out, tap the image to open it in the zoomable
// FigurePage - the source diagrams are wide, so pinch-zoom is needed
// to read the small print on a phone.
Column {
    id: figItem

    property string title: ""
    property string source: ""
    property bool expanded: false

    signal openFigure(string src, string ttl)

    width: parent.width
    spacing: 0

    BackgroundItem {
        id: figHeader
        width: parent.width
        height: figLabel.implicitHeight + Theme.paddingMedium

        Label {
            id: figLabel
            x: Theme.paddingLarge
            width: parent.width - 2 * Theme.paddingLarge
            anchors.verticalCenter: parent.verticalCenter
            wrapMode: Text.Wrap
            font.pixelSize: Theme.fontSizeSmall
            color: figItem.expanded ? Theme.highlightColor
                                    : (figHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
            text: figItem.title
        }
        onClicked: figItem.expanded = !figItem.expanded
    }

    Item {
        width: parent.width
        height: figItem.expanded ? figImage.height : 0
        visible: figItem.expanded
        clip: true

        Image {
            id: figImage
            x: Theme.paddingLarge
            width: parent.width - 2 * Theme.paddingLarge
            height: sourceSize.width > 0
                    ? width * sourceSize.height / sourceSize.width
                    : width * 0.5
            fillMode: Image.PreserveAspectFit
            source: figItem.source
            asynchronous: true
            cache: true
            smooth: true

            MouseArea {
                anchors.fill: parent
                onClicked: figItem.openFigure(figItem.source, figItem.title)
            }
        }
    }
}
