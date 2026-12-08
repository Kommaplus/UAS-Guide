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
        id: topView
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

        Label { // width values inside the buffer bands
            x: topView.width * 0.17
            y: topView.height * 0.105
            font.pixelSize: Theme.fontSizeExtraSmall
            color: "#a06a1e"
            text: "S_GRBmax: " + root.fmt(root.sGrb)
        }
        Label {
            x: topView.width * 0.18
            y: topView.height * 0.235
            font.pixelSize: Theme.fontSizeExtraSmall
            color: "#2a5d88"
            text: "S_CVmax: " + root.fmt(root.sCv)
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

    // ------------------------------------------------ 3D view (schematic)
    // Tilted (isometric-style) view: filled diamonds for the footprints,
    // vertical prism edges and ceiling planes for the heights. The plane
    // items are squashed vertically with a Scale transform for the tilt;
    // the labels sit OUTSIDE the squashed item so the text stays sharp.
    // Pure Rectangle/Label items - no Canvas, #AARRGGBB colors only.
    Item {
        id: iso
        width: parent.width
        height: width * 0.9

        // half-diagonal (px) of each zone footprint
        property real eAv:  width * 0.28
        property real eGrb: width * 0.22
        property real eCv:  width * 0.16
        property real eFg:  width * 0.10
        property real cx:   width * 0.5
        property real gy:   height * 0.60   // ground plane centre
        // schematic ceiling heights, drawn only when the value is set
        property real zAv: root.hAv > 0 ? height * 0.22 : 0
        property real zCv: root.hCv > 0 ? height * 0.15 : 0
        property real zFg: root.hFg > 0 ? height * 0.10 : 0
        // vertical tilt factor of the plane item
        property real tilt: 0.75
        // squashed (on-screen) extents used by the labels
        property real eAvV: eAv * tilt
        property real eGrbV: eGrb * tilt
        property real eCvV: eCv * tilt
        property real eFgV: eFg * tilt
        property real zAvV: zAv * tilt
        property real zCvV: zCv * tilt
        property real zFgV: zFg * tilt
        // side of the square that rotates 45 deg into a diamond of half-diagonal e
        function side(e) { return e * 1.4142 }

        Item {
            id: isoPlane
            anchors.fill: parent
            transform: Scale {
                yScale: iso.tilt
                origin.x: iso.cx
                origin.y: iso.gy
            }

            Rectangle { // adjacent area footprint (outline)
                x: iso.cx - iso.side(iso.eAv) / 2
                y: iso.gy - iso.side(iso.eAv) / 2
                width: iso.side(iso.eAv)
                height: width
                rotation: 45
                color: "#14FFFFFF"
                border.color: "#9aa0a8"
                border.width: 2
            }

            Rectangle { // adjacent volume ceiling plane
                visible: iso.zAv > 0
                x: iso.cx - iso.side(iso.eAv) / 2
                y: iso.gy - iso.zAv - iso.side(iso.eAv) / 2
                width: iso.side(iso.eAv)
                height: width
                rotation: 45
                color: "transparent"
                border.color: "#739aa0a8"
                border.width: 1
            }

            Rectangle { // ground risk buffer footprint
                x: iso.cx - iso.side(iso.eGrb) / 2
                y: iso.gy - iso.side(iso.eGrb) / 2
                width: iso.side(iso.eGrb)
                height: width
                rotation: 45
                color: "#47E0A458"
                border.color: "#e0a458"
                border.width: 1
            }

            Rectangle { // contingency volume footprint
                x: iso.cx - iso.side(iso.eCv) / 2
                y: iso.gy - iso.side(iso.eCv) / 2
                width: iso.side(iso.eCv)
                height: width
                rotation: 45
                color: "#4D4A7FB5"
                border.color: "#5b93cf"
                border.width: 1
            }

            Rectangle { // contingency volume ceiling plane
                visible: iso.zCv > 0
                x: iso.cx - iso.side(iso.eCv) / 2
                y: iso.gy - iso.zCv - iso.side(iso.eCv) / 2
                width: iso.side(iso.eCv)
                height: width
                rotation: 45
                color: "transparent"
                border.color: "#8c5b93cf"
                border.width: 1
            }

            Rectangle { // contingency prism edges (4 vertical, translucent blue)
                visible: iso.zCv > 0
                x: iso.cx + iso.eCv - 0.5
                y: iso.gy - iso.zCv
                width: 1
                height: iso.zCv
                color: "#734A7FB5"
            }
            Rectangle {
                visible: iso.zCv > 0
                x: iso.cx - iso.eCv - 0.5
                y: iso.gy - iso.zCv
                width: 1
                height: iso.zCv
                color: "#734A7FB5"
            }
            Rectangle {
                visible: iso.zCv > 0
                x: iso.cx - 0.5
                y: iso.gy - iso.eCv - iso.zCv
                width: 1
                height: iso.zCv
                color: "#734A7FB5"
            }
            Rectangle {
                visible: iso.zCv > 0
                x: iso.cx - 0.5
                y: iso.gy + iso.eCv - iso.zCv
                width: 1
                height: iso.zCv
                color: "#734A7FB5"
            }

            Rectangle { // flight geography footprint
                x: iso.cx - iso.side(iso.eFg) / 2
                y: iso.gy - iso.side(iso.eFg) / 2
                width: iso.side(iso.eFg)
                height: width
                rotation: 45
                color: "#734D9660"
                border.color: "#4d9660"
                border.width: 1
            }

            Rectangle { // flight geography top face
                visible: iso.zFg > 0
                x: iso.cx - iso.side(iso.eFg) / 2
                y: iso.gy - iso.zFg - iso.side(iso.eFg) / 2
                width: iso.side(iso.eFg)
                height: width
                rotation: 45
                color: "#734D9660"
                border.color: "#4d9660"
                border.width: 1
            }

            Rectangle { // flight geography prism edges (4 vertical, green)
                visible: iso.zFg > 0
                x: iso.cx + iso.eFg - 0.75
                y: iso.gy - iso.zFg
                width: 1.5
                height: iso.zFg
                color: "#4d9660"
            }
            Rectangle {
                visible: iso.zFg > 0
                x: iso.cx - iso.eFg - 0.75
                y: iso.gy - iso.zFg
                width: 1.5
                height: iso.zFg
                color: "#4d9660"
            }
            Rectangle {
                visible: iso.zFg > 0
                x: iso.cx - 0.75
                y: iso.gy - iso.eFg - iso.zFg
                width: 1.5
                height: iso.zFg
                color: "#4d9660"
            }
            Rectangle {
                visible: iso.zFg > 0
                x: iso.cx - 0.75
                y: iso.gy + iso.eFg - iso.zFg
                width: 1.5
                height: iso.zFg
                color: "#4d9660"
            }
        }

        // ---- labels (unsquashed, so the text renders sharp) ----

        Label { // adjacent area and its distance
            anchors.horizontalCenter: parent.horizontalCenter
            y: iso.gy - iso.zAvV - iso.eAvV - 26
            font.pixelSize: Theme.fontSizeSmall
            font.bold: true
            color: Theme.primaryColor
            text: "Adjacent area" + (adjKm > 0 ? " - " + adjKm + " km" : "")
        }

        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            y: iso.gy - iso.zFgV - 22
            font.pixelSize: Theme.fontSizeSmall
            font.bold: true
            color: "#a8e6bd"
            text: "Flight geography"
        }

        // height values, stacked down the right side with generous spacing,
        // right-aligned so long texts can never run off the screen
        Label {
            visible: iso.zAv > 0
            anchors.right: parent.right
            anchors.rightMargin: Theme.paddingSmall
            y: iso.gy - iso.zAvV - 40
            font.pixelSize: Theme.fontSizeSmall
            color: Theme.primaryColor
            text: "H_AV: " + root.fmt(root.hAv)
        }
        Label {
            visible: iso.zCv > 0
            anchors.right: parent.right
            anchors.rightMargin: Theme.paddingSmall
            y: iso.gy - iso.zCvV
            font.pixelSize: Theme.fontSizeSmall
            color: "#8fc3ef"
            text: "H_CVmax: " + root.fmt(root.hCv)
        }
        Label {
            visible: iso.zFg > 0
            anchors.right: parent.right
            anchors.rightMargin: Theme.paddingSmall
            y: iso.gy - iso.zFgV + 40
            font.pixelSize: Theme.fontSizeSmall
            color: "#a8e6bd"
            text: "H_FGmax: " + root.fmt(root.hFg)
        }

        // zone names, stacked in the top-left corner (left-aligned, so the
        // first letter can never fall off the screen)
        Label {
            x: Theme.paddingSmall
            y: 4
            font.pixelSize: Theme.fontSizeSmall
            font.bold: true
            color: "#f0b878"
            text: "Ground risk buffer - S_GRBmax: " + root.fmt(root.sGrb)
        }
        Label {
            x: Theme.paddingSmall
            y: 30
            font.pixelSize: Theme.fontSizeSmall
            font.bold: true
            color: "#8fc3ef"
            text: "Contingency volume - S_CVmax: " + root.fmt(root.sCv)
        }

        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            y: parent.height - 28
            font.pixelSize: Theme.fontSizeExtraSmall
            color: Theme.secondaryColor
            text: "3D view (schematic, not to scale)"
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
