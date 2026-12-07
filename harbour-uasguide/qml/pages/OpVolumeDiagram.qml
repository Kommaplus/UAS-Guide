import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora

// Operational volume diagram (SORA Main Body Figure 2): schematic top view
// + side view of flight geography, contingency volume, ground risk buffer
// and adjacent area, labelled with the entered Step 1 dimensions and the
// computed adjacent-area distance (3 minutes at maximum speed).
// Mirrors the diagram on the web version (opVolumeHtml in app.js).
Column {
    id: root

    property real hFg: 0
    property real hCv: 0
    property real sCv: 0
    property real sGrb: 0
    property real hAv: 0
    property real speedMs: 0
    property string containmentText: ""
    property bool compact: false

    readonly property real adjKm: speedMs > 0 ? Sora.adjacentAreaKm(speedMs) : 0

    spacing: Theme.paddingMedium

    function fmt(v) {
        return v > 0 ? (v + " m") : "not set"
    }

    onHFgChanged: canvas.requestPaint()
    onHCvChanged: canvas.requestPaint()
    onSCvChanged: canvas.requestPaint()
    onSGrbChanged: canvas.requestPaint()
    onHAvChanged: canvas.requestPaint()
    onSpeedMsChanged: canvas.requestPaint()

    Canvas {
        id: canvas
        width: parent.width
        height: width * 1.28
        visible: root.visible
        onVisibleChanged: if (visible) requestPaint()

        onPaint: {
            var ctx = getContext("2d")
            ctx.reset()
            var w = width
            var h = height
            var fs = Math.max(11, Math.round(w * 0.028))
            ctx.font = fs + "px"
            ctx.lineWidth = 1.5

            function rr(x, y, ww, hh, r) {
                ctx.beginPath()
                ctx.moveTo(x + r, y)
                ctx.arcTo(x + ww, y, x + ww, y + hh, r)
                ctx.arcTo(x + ww, y + hh, x, y + hh, r)
                ctx.arcTo(x, y + hh, x, y, r)
                ctx.arcTo(x, y, x + ww, y, r)
                ctx.closePath()
            }

            function text(str, x, y, color, bold) {
                ctx.fillStyle = color || Theme.primaryColor
                ctx.font = (bold ? "bold " : "") + fs + "px"
                ctx.fillText(str, x, y)
            }

            // ------------------------------------------------ top view
            var topH = w * 0.94
            var m = 2

            // adjacent area (dashed)
            ctx.strokeStyle = "#9aa0a8"
            ctx.setLineDash([5, 4])
            rr(m, m, w - 2 * m, topH - 2 * m, 10)
            ctx.stroke()
            text("Adjacent area", m + 8, m + fs + 4, Theme.primaryColor, true)
            ctx.font = fs + "px"
            ctx.fillStyle = Theme.secondaryColor
            ctx.fillText(root.adjKm > 0
                         ? root.adjKm + " km around the operational volume (3 min at max speed)"
                         : "distance depends on the maximum speed",
                         m + 8, m + 2 * fs + 8)

            // ground risk buffer
            ctx.setLineDash([])
            ctx.fillStyle = "rgba(224,164,88,0.28)"
            ctx.strokeStyle = "#e0a458"
            var b = topH * 0.09
            rr(m + b, m + b, w - 2 * (m + b), topH - 2 * (m + b), 8)
            ctx.fill()
            ctx.stroke()
            text("Ground risk buffer", m + b + 8, m + b + fs + 2, Theme.primaryColor, true)
            ctx.font = fs + "px"
            ctx.fillStyle = Theme.secondaryColor
            ctx.fillText("S_GRBmax: " + root.fmt(root.sGrb),
                         m + b + 8, m + b + 2 * fs + 6)

            // contingency volume
            ctx.fillStyle = "rgba(74,127,181,0.30)"
            ctx.strokeStyle = "#5b93cf"
            var c = topH * 0.18
            rr(m + c, m + c, w - 2 * (m + c), topH - 2 * (m + c), 7)
            ctx.fill()
            ctx.stroke()
            text("Contingency volume", m + c + 8, m + c + fs + 2, Theme.primaryColor, true)
            ctx.font = fs + "px"
            ctx.fillStyle = Theme.secondaryColor
            ctx.fillText("S_CVmax: " + root.fmt(root.sCv),
                         m + c + 8, m + c + 2 * fs + 6)

            // flight geography
            var fgm = topH * 0.30
            ctx.fillStyle = "rgba(77,150,96,0.45)"
            ctx.strokeStyle = "#4d9660"
            var fgx = w * 0.17, fgw = w * 0.66, fgh = topH * 0.34
            var fgy = (topH - fgh) / 2
            rr(fgx, fgy, fgw, fgh, 6)
            ctx.fill()
            ctx.stroke()
            text("Flight geography", w / 2 - 55, fgy + fgh / 2 + fs / 3, "#ffffff", true)

            ctx.font = fs + "px"
            ctx.fillStyle = Theme.secondaryColor
            ctx.fillText("Top view", w / 2 - 25, topH + fs + 2)

            // ------------------------------------------------ side view
            var sy = topH + fs + 10
            var sh = h - sy - fs - 6
            var groundY = sy + sh

            // ground line
            ctx.strokeStyle = Theme.secondaryColor
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.moveTo(m, groundY)
            ctx.lineTo(w - m, groundY)
            ctx.stroke()
            ctx.lineWidth = 1.5
            ctx.fillStyle = Theme.secondaryColor
            ctx.fillText("ground", w / 2 - 25, groundY + fs)

            // flight geography ceiling
            var fgTop = groundY - sh * 0.55
            ctx.strokeStyle = "#4d9660"
            ctx.setLineDash([4, 3])
            ctx.beginPath()
            ctx.moveTo(m, fgTop)
            ctx.lineTo(w * 0.8, fgTop)
            ctx.stroke()
            text("H_FGmax: " + root.fmt(root.hFg), w * 0.8 + 6, fgTop + fs / 3, Theme.primaryColor)

            // contingency volume ceiling
            var cvTop = groundY - sh * 0.75
            ctx.strokeStyle = "#5b93cf"
            ctx.beginPath()
            ctx.moveTo(m, cvTop)
            ctx.lineTo(w * 0.8, cvTop)
            ctx.stroke()
            text("H_CVmax: " + root.fmt(root.hCv), w * 0.8 + 6, cvTop - 2, Theme.primaryColor)

            // adjacent volume ceiling
            var avTop = groundY - sh * 0.92
            ctx.strokeStyle = "#9aa0a8"
            ctx.beginPath()
            ctx.moveTo(m, avTop)
            ctx.lineTo(w * 0.8, avTop)
            ctx.stroke()
            text("H_AV: " + root.fmt(root.hAv), w * 0.8 + 6, avTop - 2, Theme.primaryColor)

            ctx.setLineDash([])
        }
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Flight geography: where the operation is planned. Height H_FGmax " + fmt(hFg) + "."
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Contingency volume: surrounds the flight geography - the UA is brought back or the flight ended here. Height H_CVmax " + fmt(hCv) + ", width S_CVmax " + fmt(sCv) + "."
    }

    Label {
        x: Theme.paddingLarge
        width: parent.width - 2 * Theme.paddingLarge
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: "Ground risk buffer: around the contingency volume, sized for the required containment (1:1 rule at low robustness). Width S_GRBmax " + fmt(sGrb) + "."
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
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryColor
        text: adjKm > 0
              ? "Adjacent area / adjacent volume: everything the UA could reach in 3 minutes at maximum speed - " + adjKm + " km laterally, up to H_AV " + fmt(hAv) + " vertically. The population limits here decide the containment robustness (Step 8)."
              : "Adjacent area / adjacent volume: everything the UA could reach in 3 minutes at maximum speed. The population limits here decide the containment robustness (Step 8)."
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
