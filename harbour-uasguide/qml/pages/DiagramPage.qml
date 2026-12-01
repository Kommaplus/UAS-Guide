import QtQuick 2.0
import Sailfish.Silica 1.0

Page {
    id: page

    // Indparametre saettes fra ResultPage
    property string pageTitle: ""
    property string linkLabel: "VLOS"
    property string distLabel: ""        // fx "30 m" eller "150 m"; tom = ingen person
    property string areaLabel: ""       // fx "Controlled ground area"
    property string speedLabel: ""
    property var facts: []

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingLarge
            PageHeader { title: pageTitle !== "" ? pageTitle : "Operating picture" }

            Canvas {
                id: canvas
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                height: 420

                Component.onCompleted: requestPaint()
                onWidthChanged: requestPaint()
                onHeightChanged: requestPaint()

                onPaint: {
                    var ctx = getContext("2d")
                    var W = width
                    var H = height
                    var ground = H - 80
                    var pilotX = Math.max(60, W * 0.12)
                    var personX = W - 70
                    var uaX = W * 0.48
                    var uaY = ground - 230

                    ctx.clearRect(0, 0, W, H)

                    // Hjaelpefunktioner (ingen setLineDash: Qt-kompatibilitet paa Sailfish)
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
                    var label = function (text, x, y, colr) {
                        ctx.font = "26px sans-serif"
                        ctx.fillStyle = colr
                        ctx.textAlign = "center"
                        ctx.fillText(text, x, y)
                    }
                    var vlabel = function (text, x, y, colr) {
                        ctx.save()
                        ctx.translate(x, y)
                        ctx.rotate(-Math.PI / 2)
                        ctx.font = "26px sans-serif"
                        ctx.fillStyle = colr
                        ctx.textAlign = "center"
                        ctx.fillText(text, 0, 0)
                        ctx.restore()
                    }
                    var alabel = function (text, x, y, ang, colr) {
                        ctx.save()
                        ctx.translate(x, y)
                        ctx.rotate(ang)
                        ctx.font = "26px sans-serif"
                        ctx.fillStyle = colr
                        ctx.textAlign = "center"
                        ctx.fillText(text, 0, -22)
                        ctx.restore()
                    }
                    var stickman = function (x, colr) {
                        ctx.strokeStyle = colr
                        ctx.lineWidth = 3
                        ctx.beginPath(); ctx.arc(x, ground - 46, 7, 0, 6.3); ctx.stroke()      // hoved
                        ctx.beginPath(); ctx.moveTo(x, ground - 39); ctx.lineTo(x, ground - 16); ctx.stroke()  // krop
                        ctx.beginPath(); ctx.moveTo(x - 11, ground - 33); ctx.lineTo(x + 11, ground - 33); ctx.stroke()  // arme
                        ctx.beginPath(); ctx.moveTo(x, ground - 16); ctx.lineTo(x - 8, ground); ctx.moveTo(x, ground - 16); ctx.lineTo(x + 8, ground); ctx.stroke()  // ben
                    }

                    // Grund (jorden)
                    ctx.strokeStyle = Theme.primaryColor
                    ctx.lineWidth = 3
                    ctx.beginPath(); ctx.moveTo(10, ground); ctx.lineTo(W - 10, ground); ctx.stroke()

                    // Kontrolleret jordomraade: skraveret baand paa jorden
                    if (areaLabel !== "") {
                        ctx.fillStyle = Qt.rgba(0.2, 0.7, 0.3, 0.30)
                        ctx.fillRect(pilotX - 30, ground + 6, personX - pilotX + 60, 16)
                        label(areaLabel, (pilotX + personX) / 2, ground + 42, Theme.secondaryHighlightColor)
                    }

                    // Pilot
                    stickman(pilotX, Theme.highlightColor)
                    label("Pilot", pilotX, ground + 42, Theme.secondaryHighlightColor)

                    // Uinvolveret person + afstandslabel
                    if (distLabel !== "") {
                        stickman(personX, Theme.secondaryColor)
                        label("Uninvolved", personX, ground - 60, Theme.secondaryColor)
                        var midX = (uaX + personX) / 2
                        ctx.strokeStyle = Theme.secondaryColor
                        ctx.lineWidth = 2
                        dashLine(uaX, ground - 55, personX - 12, ground - 55, 8)
                        label("\u2265 " + distLabel, midX, ground - 59, Theme.secondaryColor)
                    }

                    // UA (quadcopter)
                    ctx.strokeStyle = Theme.highlightColor
                    ctx.lineWidth = 3
                    ctx.beginPath(); ctx.moveTo(uaX - 22, uaY - 8); ctx.lineTo(uaX + 22, uaY - 8); ctx.stroke()   // arm
                    ctx.beginPath(); ctx.moveTo(uaX, uaY - 8); ctx.lineTo(uaX, uaY + 4); ctx.stroke()              // krop
                    ctx.fillStyle = Theme.highlightColor
                    ctx.beginPath(); ctx.arc(uaX - 22, uaY - 14, 7, 0, 6.3); ctx.fill()
                    ctx.beginPath(); ctx.arc(uaX + 22, uaY - 14, 7, 0, 6.3); ctx.fill()
                    ctx.fillRect(uaX - 6, uaY, 12, 8)     // kamera/battery

                    // Hoejdegraense: stiplet lodret linje UA -> jord med label
                    ctx.strokeStyle = Theme.secondaryHighlightColor
                    ctx.lineWidth = 2
                    dashLine(uaX, uaY + 12, uaX, ground, 10)
                    vlabel("\u2264 120 m", uaX - 22, (uaY + 12 + ground) / 2, Theme.secondaryHighlightColor)

                    // Link-linje pilot -> UA (VLOS / BVLOS)
                    ctx.strokeStyle = Theme.primaryColor
                    ctx.lineWidth = 2
                    dashLine(pilotX + 8, ground - 40, uaX - 26, uaY - 12, 8)
                    var angLink = Math.atan2((uaY - 12) - (ground - 40), (uaX - 26) - (pilotX + 8))
                    alabel(linkLabel, (pilotX + 8 + uaX - 26) / 2, (ground - 40 + uaY - 12) / 2, angLink, Theme.primaryColor)

                    // Fartlabel naer UA
                    if (speedLabel !== "") {
                        label(speedLabel, uaX + 10, uaY - 34, Theme.primaryColor)
                    }
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Schematic - not to scale. The diagram shows the key limits of the assessed operation; see the result page for the full conditions."
            }

            Repeater {
                model: page.facts
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: "\u2726 " + modelData
                }
            }
        }
    }
}
