import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora

// Operational volume diagram (SORA Main Body Figure 2): schematic top view
// + side view of flight geography, contingency volume, ground risk buffer
// and adjacent area. Values are listed in the explanation labels below the
// views (they would overlap each other inside a small nested diagram).
// Built from plain Rectangle/Label items (no Canvas) and #AARRGGBB colors.
// Zone margins are fractions of the WIDTH so the nesting order is always
// correct: adjacent area > ground risk buffer > contingency volume >
// flight geography.
Column {
    id: root

    property real hFg: 0
    property real hCv: 0
    property real sCv: 0
    property real sGrb: 0
    property real hAv: 0
    property real sAv: 0
    property real speedMs: 0
    property string containmentText: ""
    property bool compact: false

    readonly property real adjKm: speedMs > 0 ? Sora.adjacentAreaKm(speedMs) : 0

    spacing: Theme.paddingMedium

    function fmt(v) {
        return v > 0 ? (v + " m") : "not set"
    }

    // ------------------------------------------------ top view
    Item {
        width: parent.width
        height: width * 0.72
        clip: true

        // adjacent area (outermost)
        Rectangle {
            anchors.fill: parent
            radius: 10
            color: "transparent"
            border.color: "#9aa0a8"
            border.width: 2
        }

        // ground risk buffer
        Rectangle {
            anchors.fill: parent
            anchors.margins: parent.width * 0.07
            radius: 8
            color: "#47E0A458"
            border.color: "#e0a458"
            border.width: 1
        }

        // contingency volume
        Rectangle {
            anchors.fill: parent
            anchors.margins: parent.width * 0.15
            radius: 7
            color: "#4D4A7FB5"
            border.color: "#5b93cf"
            border.width: 1
        }

        // flight geography (innermost)
        Rectangle {
            anchors.centerIn: parent
            width: parent.width * 0.40
            height: parent.height * 0.34
            radius: 6
            color: "#734D9660"
            border.color: "#4d9660"
            border.width: 1

            Label {
                anchors.centerIn: parent
                text: "Flight geography"
                font.pixelSize: Theme.fontSizeExtraSmall
                font.bold: true
                color: "#ffffff"
            }
        }
    }

    // ------------------------------------------------ side view
    Item {
        width: parent.width
        height: width * 0.60

        // adjacent volume ceiling
        Rectangle {
            anchors.left: parent.left
            y: parent.height * 0.10
            width: parent.width * 0.62
            height: 2
            color: "#9aa0a8"
        }
        Label {
            anchors.left: parent.left
            anchors.leftMargin: 6
            y: parent.height * 0.10 - height
            text: "H_AV: " + root.fmt(root.hAv)
            font.pixelSize: Theme.fontSizeExtraSmall
        }

        // contingency volume ceiling
        Rectangle {
            anchors.left: parent.left
            y: parent.height * 0.34
            width: parent.width * 0.62
            height: 2
            color: "#5b93cf"
        }
        Label {
            anchors.left: parent.left
            anchors.leftMargin: 6
            y: parent.height * 0.34 - height
            text: "H_CVmax: " + root.fmt(root.hCv)
            font.pixelSize: Theme.fontSizeExtraSmall
        }

        // flight geography ceiling
        Rectangle {
            anchors.left: parent.left
            y: parent.height * 0.58
            width: parent.width * 0.62
            height: 2
            color: "#4d9660"
        }
        Label {
            anchors.left: parent.left
            anchors.leftMargin: 6
            y: parent.height * 0.58 - height
            text: "H_FGmax: " + root.fmt(root.hFg)
            font.pixelSize: Theme.fontSizeExtraSmall
        }

        // ground line
        Rectangle {
            anchors.left: parent.left
            anchors.right: parent.right
            y: parent.height * 0.88
            height: 2
            color: Theme.primaryColor
        }
        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            y: parent.height * 0.88 + 4
            text: "ground"
            font.pixelSize: Theme.fontSizeExtraSmall
            color: Theme.secondaryColor
        }
    }

    // ------------------------------------------------ explanation labels
    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Adjacent area (grey): everything the UA could reach in 3 minutes at maximum speed" +
              (adjKm > 0 ? " - " + adjKm + " km around the operational volume. Width S_AV: " + fmt(sAv) + "." : ".")
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Ground risk buffer (orange): around the contingency volume, sized for the required containment (1:1 rule at low robustness). Width S_GRBmax: " + fmt(sGrb) + "."
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Contingency volume (blue): surrounds the flight geography - the UA is brought back or the flight ended here. Width S_CVmax: " + fmt(sCv) + "."
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Flight geography (green): where the operation is planned. Height H_FGmax: " + fmt(hFg) + "."
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        visible: !compact
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Operational volume = flight geography + contingency volume (with the ground risk buffer around it)."
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        visible: containmentText !== ""
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Required containment robustness: " + containmentText + "."
    }
}
