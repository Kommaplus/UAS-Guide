import QtQuick 2.0
import Sailfish.Silica 1.0

// Full-screen figure viewer with pinch-zoom and panning.
// The JARUS SORA 2.5 figures are wide diagrams with small print,
// so they need zooming to be readable on a phone.
Page {
    id: page

    property string figSource: ""
    property string figTitle: ""

    PageHeader {
        id: figHeader
        title: page.figTitle
        description: "Pinch to zoom, double-tap to reset"
    }

    Flickable {
        id: flick
        anchors { top: figHeader.bottom; left: parent.left; right: parent.right; bottom: parent.bottom }
        contentWidth: Math.max(width, zoomRoot.width * zoomRoot.scale)
        contentHeight: Math.max(height, zoomRoot.height * zoomRoot.scale)
        clip: true
        boundsBehavior: Flickable.StopAtBounds

        Item {
            id: zoomRoot
            width: flick.width
            height: flick.height

            Image {
                id: figImage
                anchors.centerIn: parent
                width: parent.width
                height: parent.height
                fillMode: Image.PreserveAspectFit
                source: page.figSource
                smooth: true
                cache: true
            }

            PinchArea {
                anchors.fill: parent
                pinch.target: figImage
                pinch.minimumScale: 1.0
                pinch.maximumScale: 6.0
                pinch.dragAxis: Pinch.XAndYAxis
                onPinchFinished: flick.returnToBounds()
            }

            MouseArea {
                anchors.fill: parent
                onDoubleClicked: {
                    figImage.scale = 1.0
                    figImage.x = 0
                    figImage.y = 0
                    flick.returnToBounds()
                }
            }
        }
    }
}
