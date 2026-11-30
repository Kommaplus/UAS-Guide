import QtQuick 2.0
import Sailfish.Silica 1.0

// Schematic illustration of one UA product class (C0-C6).
// Reused on ClassesPage: set "klass" and the canvas draws the key limits,
// FTS (C5/C6) and containment (C6) in separate zones without overlap.
// Layout is tuned for ~450 px canvas width on Sailfish phones.
Canvas {
    id: classIllustration

    property string klass: "C0"

    x: Theme.paddingLarge
    width: parent.width - 2 * Theme.paddingLarge
    height: klass === "C6" ? 640 : klass === "C5" ? 460 : 340

    Component.onCompleted: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()
    onKlassChanged: requestPaint()

    onPaint: {
        var ctx = getContext("2d")
        var W = width
        var H = height
        var ground = H - 60
        var isC5 = (klass === "C5")
        var isC6 = (klass === "C6")
        var red = Qt.rgba(0.95, 0.32, 0.32, 1.0)

        ctx.clearRect(0, 0, W, H)

        // ---- Helpers (same technique as DiagramPage: no setLineDash) ----
        var dashLine = function (x1, y1, x2, y2, seg) {
            var dx = x2 - x1, dy = y2 - y1
            var len = Math.sqrt(dx * dx + dy * dy)
            var n = Math.max(2, Math.floor(len / (2 * seg)))
            ctx.beginPath()
            for (var i = 0; i < n; i += 2) {
                ctx.moveTo(x1 + dx * (i / n), y1 + dy * (i / n))
                ctx.lineTo(x1 + dx * ((i + 1) / n), y1 + dy * ((i + 1) / n))
            }
            ctx.stroke()
        }
        var text = function (t, x, y, colr, size, align) {
            ctx.font = (size || 20) + "px sans-serif"
            ctx.fillStyle = colr
            ctx.textAlign = align || "left"
            ctx.fillText(t, x, y)
        }
        var arrow = function (x1, y1, x2, y2, colr, lw) {
            ctx.strokeStyle = colr
            ctx.fillStyle = colr
            ctx.lineWidth = lw || 2.5
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
            var ang = Math.atan2(y2 - y1, x2 - x1)
            var s = 8
            ctx.beginPath()
            ctx.moveTo(x2, y2)
            ctx.lineTo(x2 - s * Math.cos(ang - 0.4), y2 - s * Math.sin(ang - 0.4))
            ctx.lineTo(x2 - s * Math.cos(ang + 0.4), y2 - s * Math.sin(ang + 0.4))
            ctx.closePath(); ctx.fill()
        }
        var drone = function (cx, cy, colr) {
            ctx.strokeStyle = colr
            ctx.lineWidth = 3
            ctx.beginPath(); ctx.moveTo(cx - 34, cy - 8); ctx.lineTo(cx + 34, cy - 8); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(cx - 34, cy - 8); ctx.lineTo(cx - 34, cy - 18); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(cx + 34, cy - 8); ctx.lineTo(cx + 34, cy - 18); ctx.stroke()
            ctx.fillStyle = colr
            ctx.beginPath(); ctx.arc(cx - 34, cy - 21, 7.5, 0, 6.3); ctx.fill()
            ctx.beginPath(); ctx.arc(cx + 34, cy - 21, 7.5, 0, 6.3); ctx.fill()
            ctx.fillRect(cx - 11, cy - 6, 22, 12)
        }
        var stickman = function (x, colr) {
            ctx.strokeStyle = colr
            ctx.lineWidth = 2.5
            ctx.beginPath(); ctx.arc(x, ground - 38, 6, 0, 6.3); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(x, ground - 32); ctx.lineTo(x, ground - 14); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(x - 9, ground - 28); ctx.lineTo(x + 9, ground - 28); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(x, ground - 14); ctx.lineTo(x - 7, ground); ctx.moveTo(x, ground - 14); ctx.lineTo(x + 7, ground); ctx.stroke()
        }
        var linkWaves = function (x, colr) {
            ctx.strokeStyle = colr
            ctx.lineWidth = 1.5
            ctx.beginPath(); ctx.arc(x, ground - 28, 13, -0.9, 0.9); ctx.stroke()
            ctx.beginPath(); ctx.arc(x, ground - 28, 21, -0.8, 0.8); ctx.stroke()
        }

        // ---- Class data (short display strings; the bullet list below the
        //      illustration carries the full regulatory wording) ----
        var limits = {
            "C0": { weight: "< 250 g", speed: "19 m/s", height: "120 m", feature: "No remote ID" },
            "C1": { weight: "< 900 g / 80 J", speed: "19 m/s", height: "120 m", feature: "Remote ID + geo" },
            "C2": { weight: "< 4 kg", speed: "19 m/s", height: "120 m", feature: "Low-speed 3 m/s" },
            "C3": { weight: "< 25 kg", speed: "no class cap", height: "120 m", feature: "Remote ID + geo" },
            "C4": { weight: "< 25 kg", speed: "no class cap", height: "120 m", feature: "Manual only" },
            "C5": { weight: "< 25 kg", speed: "5 m/s (STS-01)", height: "per operation", feature: "FTS required" },
            "C6": { weight: "< 25 kg", speed: "50 m/s", height: "per operation", feature: "Containment" }
        }
        var L = limits[klass]

        // ---- Ground ----
        ctx.strokeStyle = Theme.primaryColor
        ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.moveTo(10, ground); ctx.lineTo(W - 10, ground); ctx.stroke()

        // ---- Height limit (green dashed line at x=36; all labels sit in a
        //      consistent column at x=50, i.e. the same distance from the
        //      line, in every class: MTOM on top, then max height) ----
        ctx.strokeStyle = Theme.secondaryHighlightColor
        ctx.lineWidth = 1.5
        dashLine(36, ground, 36, 66, 12)
        ctx.fillStyle = Theme.secondaryHighlightColor
        ctx.beginPath()
        ctx.moveTo(36, 54); ctx.lineTo(29, 68); ctx.lineTo(43, 68)
        ctx.closePath(); ctx.fill()
        text("MTOM", 50, 46, Theme.primaryColor, 16)
        text(L.weight, 50, 70, Theme.primaryColor, 20)
        text("max " + L.height, 50, 130, Theme.secondaryHighlightColor, 18)
        text("max height", 50, 152, Theme.primaryColor, 16)

        // ---- Top right: key feature ----
        text("Key feature", W - 10, 46, Theme.primaryColor, 16, "right")
        text(L.feature, W - 10, 70, Theme.highlightColor, 17, "right")

        // ---- Containment volume (C6 only): dashed frame around the scene ----
        if (isC6) {
            ctx.strokeStyle = Theme.primaryColor
            ctx.lineWidth = 1.5
            dashLine(30, 96, W - 30, 96, 12)
            dashLine(W - 30, 96, W - 30, ground, 12)
            dashLine(W - 30, ground, 30, ground, 12)
            dashLine(30, ground, 30, 96, 12)
            text("containment volume", W / 2, 116, Theme.primaryColor, 16, "center")
            // Trajectory between the red text column and the UA
            ctx.strokeStyle = Theme.secondaryHighlightColor
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.moveTo(185, 205)
            ctx.quadraticCurveTo(212, 170, 240, 205)
            ctx.stroke()
            text("trajectory", 185, 237, Theme.secondaryHighlightColor, 17)
        }

        // ---- UA ----
        var uaX = isC6 ? W * 0.52 : W * 0.60
        var uaY = isC5 ? 150 : isC6 ? 240 : 140
        drone(uaX, uaY, Theme.highlightColor)
        text(klass, uaX + 46, uaY + 6, Theme.highlightColor, 22, "left")

        // ---- Speed arrow ----
        if (!isC5 && !isC6) {
            // C0-C4: under the drone
            var sy = 230
            arrow(uaX - 40, sy, uaX + 46, sy, Theme.highlightColor, 2.5)
            text("max " + L.speed, uaX + 3, sy - 12, Theme.highlightColor, 17, "center")
        } else if (isC5) {
            // C5: bottom-left corner, aligned with the height column
            arrow(50, 350, 170, 350, Theme.highlightColor, 2.5)
            text("max " + L.speed, 50, 336, Theme.highlightColor, 17, "left")
        } else {
            // C6: free upper-right corner of the volume
            arrow(W - 190, 178, W - 66, 178, Theme.highlightColor, 2.5)
            text("max " + L.speed, W - 128, 164, Theme.highlightColor, 17, "center")
        }

        // ---- FTS (C5 and C6): vertical descent below the UA ----
        if (isC5 || isC6) {
            var ftsTop = uaY + 24
            ctx.strokeStyle = red
            ctx.lineWidth = 2.5
            dashLine(uaX, ftsTop, uaX, ground - 16, 12)
            ctx.fillStyle = red
            ctx.beginPath()
            ctx.moveTo(uaX, ground - 3); ctx.lineTo(uaX - 8, ground - 17); ctx.lineTo(uaX + 8, ground - 17)
            ctx.closePath(); ctx.fill()
            // Labels in a clear column to the right of the line
            text("FTS:", uaX + 18, ftsTop + 24, red, 18)
            text("forced descent", uaX + 18, ftsTop + 46, red, 18)
            text("autopilot-independent", uaX + 18, ftsTop + 68, red, 16)
            // Blocked horizontal arrow left of the UA
            arrow(uaX - 44, uaY + 20, uaX - 92, uaY + 20, red, 1.5)
            ctx.lineWidth = 1.5
            ctx.beginPath(); ctx.moveTo(uaX - 98, uaY + 14); ctx.lineTo(uaX - 98, uaY + 26); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(uaX - 106, uaY + 14); ctx.lineTo(uaX - 106, uaY + 26); ctx.stroke()
            // C6: texts above the arrow; C5: below (clear of the height column)
            var by = isC6 ? uaY - 26 : uaY + 44
            text("no powered", 50, by, red, 16)
            text("horizontal move", 50, by + 20, red, 16)
            // Impact note just above the ground, right of the descent line
            text("impact reduced", uaX + 18, ground - 10, red, 16)
        }

        // ---- C6 specifics: ground risk buffer and data link ----
        if (isC6) {
            ctx.fillStyle = Qt.rgba(0.95, 0.32, 0.32, 0.30)
            ctx.fillRect(180, ground + 8, W - 250, 22)
            text("ground risk buffer", 180 + (W - 250) / 2, ground + 24, red, 16, "center")
            text("pos / height / speed", W - 12, ground + 40, Theme.primaryColor, 16, "right")
            text("to pilot + observers", W - 12, ground + 58, Theme.primaryColor, 16, "right")
        }

        // ---- Pilot + C2 link monitoring (C5/C6), bottom left ----
        if (isC5 || isC6) {
            stickman(40, Theme.highlightColor)
            linkWaves(40, Theme.secondaryHighlightColor)
            text("C2 link", 72, ground + 16, Theme.primaryColor, 16)
            text("monitoring", 72, ground + 34, Theme.primaryColor, 16)
        }
    }
}
