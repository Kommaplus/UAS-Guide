import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora
import "../storage.js" as Storage

// SORA 2.5 Steps #7-#10 - SAIL, containment requirements, OSOs and the
// Phase 1 application summary (Annex A template) for the competent authority.
Page {
    id: page

    property var answers: ({})
    property var result: null
    property var limitLabels: []
    property int limitCol: 0
    property bool shelterAdjacent: false
    property bool saved: false

    function rebuildLabels() {
        var labels = []
        if (!result.smallUa && result.sailIdx >= 0) {
            var t = Sora.containmentTable(answers.dimM, shelterAdjacent)
            for (var c = 0; c < t.cols.length; ++c)
                labels.push(Sora.limitLabel(t.cols[c]))
        }
        limitLabels = labels
    }

    function rebuild() {
        var a = answers
        var r = Sora.analyse(a)
        result = r
        saved = false

        var showShelter = a.dimM > 1 && a.dimM <= 3
        shelterSwitch.visible = showShelter
        if (showShelter)
            shelterAdjacent = a.shelterAdjacent !== undefined ? a.shelterAdjacent : false
        a.shelterAdjacent = shelterAdjacent

        // re-analyse with the settled shelter assumption, then build labels
        result = Sora.analyse(a)
        rebuildLabels()

        if (a.limitCol !== undefined && a.limitCol < limitLabels.length)
            limitCol = a.limitCol
        else
            limitCol = Math.max(0, limitLabels.length - 1)
        a.limitCol = limitCol
        result = Sora.analyse(a)
    }

    function recomputeContainment() {
        var a = answers
        a.shelterAdjacent = shelterAdjacent
        a.limitCol = limitCol
        result = Sora.analyse(a)
        rebuildLabels()
        if (limitCol >= limitLabels.length)
            limitCol = Math.max(0, limitLabels.length - 1)
        a.limitCol = limitCol
        result = Sora.analyse(a)
        saved = false
    }

    function summaryLines() {
        var r = result
        var a = answers
        var L = []
        L.push('UA: ' + a.dimM + ' m, ' + a.mtomKg + ' kg, ' + a.speedMs + ' m/s, ' + a.opType)
        L.push('iGRC ' + r.igrc.igrc + ' -> final GRC ' + r.grc.grc)
        L.push('Initial ARC ' + r.initialArc + ' -> residual ARC ' + r.residualArc)
        L.push('TMPR: ' + r.tmpr.req)
        L.push('SAIL ' + r.sail.sail)
        if (r.smallUa)
            L.push('Containment: Low (UA <= 250 g)')
        else
            L.push('Containment: ' + (r.containment.outOfScope ? 'out of scope' : r.containment.level) +
                   ' (Table ' + r.contTable.id + ', ' + Sora.limitLabel(r.contTable.cols[limitCol]) + ')')
        return L
    }

    onStatusChanged: {
        if (status === PageStatus.Activating)
            rebuild()
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingLarge

            PageHeader { title: "SORA 2.5 - Result" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                visible: !result || result.sail.sail === null
                text: "No SAIL could be derived - the operation is outside the scope of SORA. Discuss the certified category or an alternative method with the competent authority."
            }

            // ------------------------------------------------ Step 7
            SectionHeader { text: "Step 7 - SAIL"; visible: result !== null && result.sail.sail !== null }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: result !== null && result.sail.sail !== null
                font.pixelSize: Theme.fontSizeHuge
                color: Theme.highlightColor
                text: result ? ("SAIL " + result.sail.sail) : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                visible: result !== null && result.sail.sail !== null
                text: result ? ("Final GRC " + result.grc.grc + " x residual ARC " + result.residualArc +
                                " (Main Body Table 7). The SAIL drives the OSO robustness levels and the evidence expected in Phase 2.") : ""
            }

            Repeater {
                model: result ? result.mitWarnings : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.errorColor
                    text: modelData
                }
            }

            // ------------------------------- operational volume diagram
            SectionHeader {
                text: "Operational volume, buffers and adjacent area"
                visible: result !== null && result.sail.sail !== null
            }

            OpVolumeDiagram {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.result !== null && page.result.sail.sail !== null
                hFg: page.answers && page.answers.hFg ? page.answers.hFg : 0
                hCv: page.answers && page.answers.hCv ? page.answers.hCv : 0
                sCv: page.answers && page.answers.sCv ? page.answers.sCv : 0
                sGrb: page.answers && page.answers.sGrb ? page.answers.sGrb : 0
                hAv: page.answers && page.answers.hAv ? page.answers.hAv : 0
                sAv: page.answers && page.answers.sAv ? page.answers.sAv : 0
                speedMs: page.answers && page.answers.speedMs ? page.answers.speedMs : 0
                containmentText: {
                    if (!page.result)
                        return ""
                    if (page.result.smallUa)
                        return "Low (UA of 250 g or less)"
                    if (page.result.containment.outOfScope)
                        return "out of scope for this combination"
                    return page.result.containment.level
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.answers
                         && Sora.opVolumeWarnings(page.answers).length > 0
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.errorColor
                text: page.answers
                      ? Sora.opVolumeWarnings(page.answers).join("\n")
                      : ""
            }

            // ------------------------------------------------ Step 8
            SectionHeader { text: "Step 8 - Containment" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: result ? ("Adjacent area: " + result.adjacentKm + " km from the operational volume (3 minutes at maximum speed, min 5 km, max 35 km).") : ""
            }

            TextSwitch {
                id: shelterSwitch
                text: "Sheltering applies in the adjacent area"
                description: "For a 3 m UA: structures in the adjacent area are expected to shelter people (Table 9 vs Table 10)"
                checked: page.shelterAdjacent
                onCheckedChanged: {
                    page.shelterAdjacent = checked
                    page.recomputeContainment()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                visible: result !== null && result.smallUa
                color: Theme.highlightColor
                text: "UA is 250 g or less: low containment robustness with no required operational limits for the population in the adjacent area."
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                visible: result === null || !result.smallUa
                color: Theme.secondaryColor
                text: "Choose the operational limits you commit to for the adjacent area (average population density and outdoor assemblies within 1 km of the operational volume)."
            }

            ComboBox {
                id: limitCombo
                width: parent.width
                label: "Operational limits (adjacent area)"
                visible: result === null || !result.smallUa
                enabled: result !== null && !result.smallUa && result.sailIdx >= 0 && limitLabels.length > 0
                menu: ContextMenu {
                    Repeater {
                        model: page.limitLabels
                        MenuItem { text: modelData }
                    }
                }
                currentIndex: page.limitCol
                onCurrentIndexChanged: {
                    page.limitCol = currentIndex
                    page.recomputeContainment()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeMedium
                color: result !== null && result.containment.outOfScope ? Theme.errorColor : Theme.highlightColor
                visible: result !== null && !result.smallUa
                text: {
                    if (!result)
                        return ""
                    if (result.containment.outOfScope)
                        return "Out of scope for this combination - adjust the operational limits or the location, or discuss with the authority."
                    return "Required containment robustness: " + result.containment.level
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                visible: result !== null && !result.smallUa
                text: "Criteria per Annex E section E.4: Low - no probable single failure exits the operational volume (or <= 1E-3/FH) + immediate end of flight on exit + 1:1 ground risk buffer. Medium adds: no remote single failure exits the volume (or <= 1E-4/FH) and containment of the ground risk buffer (e.g. independent FTS). High: automated activation and a factor-10 lower exit probability. Medium/high may require a bigger ground risk buffer - recheck Step 2 if so."
            }

            // ------------------------------------------------ Step 9
            SectionHeader { text: "Step 9 - Operational safety objectives" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Required robustness per OSO (Main Body Table 14, criteria per Annex E). Tap an OSO to see what it covers and what evidence is expected:"
            }

            FigureItem {
                title: "Figure 2 - SORA semantic model (tap image to zoom)"
                source: "../images/fig2-semantic-model.png"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            FigureItem {
                title: "Figure 3 - How harms, threats and mitigations connect (tap image to zoom)"
                source: "../images/fig3-semantic-model-graphical.png"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            Repeater {
                model: result !== null && result.sailIdx >= 0 ? Sora.OSOS : []
                Column {
                    id: osoRow
                    width: parent.width
                    property bool expanded: false

                    BackgroundItem {
                        id: osoHeader
                        width: parent.width
                        height: osoLabel.implicitHeight + Theme.paddingMedium

                        Label {
                            id: osoLabel
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            anchors.verticalCenter: parent.verticalCenter
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeSmall
                            color: osoRow.expanded ? Theme.highlightColor
                                  : (modelData.levels[page.result.sailIdx] === 'NR'
                                       ? Theme.secondaryColor   // NR: dimmed, not required
                                       : (osoHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor))
                            text: "OSO#" + (modelData.id < 10 ? '0' : '') + modelData.id + " " +
                                  modelData.text + ": " + modelData.levels[page.result.sailIdx]
                        }
                        onClicked: osoRow.expanded = !osoRow.expanded
                    }

                    Label {
                        visible: osoRow.expanded
                        height: visible ? implicitHeight : 0
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: Sora.OSO_DESC[modelData.id] ? Sora.OSO_DESC[modelData.id] : ""
                    }
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "NR = not required to show to the authority (still consider at low integrity). Address the Cyber Safety Extension OSOs for higher SAIL. Evidence for each OSO goes into the Comprehensive Safety Portfolio (Step 10)."
            }

            // ------------------------------------------------ Step 10 + export
            SectionHeader { text: "Step 10 - Send to the competent authority" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: "The application text follows the SORA 2.5 Annex A (doc 26) risk assessment template: all Phase 1 results with your input, ready to send with the operational authorisation application. In Denmark submit via Trafikstyrelsen's drone portal; military operations follow the national military aviation authority instead. Phase 2 (operations manual, compliance matrix, safety portfolio) must be prepared per Annex A A.3/A.4 before submission."
            }

            Button {
                text: "Generate application text"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("ReportPage.qml",
                    { reportText: Sora.buildApplication(answers, result) })
            }

            Button {
                text: saved ? "Saved to history" : "Save result to history"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                enabled: result !== null && !saved && result.sail.sail !== null
                onClicked: {
                    Storage.save("SORA " + result.sail.sail, summaryLines())
                    saved = true
                }
            }
        }
    }
}
