import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora
import "../droneprofile.js" as DroneProfile

// SORA 2.5 Steps #2-#3 - intrinsic ground risk class (iGRC) and
// final ground risk class with Annex B mitigations.
Dialog {
    id: page

    property var answers: ({})
    property int popIdx: 4
    property int igrcNow: -1
    property int grcNow: -1
    property var notes: []

    function refresh() {
        if (!popCombo || !m1aCombo)
            return
        var probe = { dimM: answers.dimM, speedMs: answers.speedMs,
                      mtomG: answers.mtomG, popIdx: popIdx }
        var r = Sora.computeIgrc(probe)
        igrcNow = r.igrc
        notes = []
        if (r.note)
            notes.push(r.note)
        if (igrcNow > 0) {
            var m = { m1a: m1aCombo.currentValue, m1b: m1bCombo.currentValue,
                      m1c: m1cCombo.currentValue, m2: m2Combo.currentValue }
            var f = Sora.finalGrc(igrcNow, r.col, m)
            grcNow = f.grc
            notes = notes.concat(Sora.mitigationWarnings(m))
            if (f.outOfScope)
                notes.push('Final GRC above 7 - outside the scope of SORA. Discuss the certified category with the competent authority.')
        } else {
            grcNow = -1
        }
    }

    // Criteria per Annex B (JAR-doc 27, release 13.05.2024) for the level
    // currently selected in each mitigation combo.
    function m1aDesc(v) {
        if (v === 'low')
            return "Low (-1): the area generally consists of structures providing shelter and, on average, a vast majority of uninvolved people are expected to be under a structure. Your UA should not be expected to penetrate structures. Claimed from the environment alone, with no operational restrictions added. Can be combined with M1(B)."
        if (v === 'medium')
            return "Medium (-2): as low, plus time-based arguments - you restrict operating times and show that an even greater proportion of uninvolved people are sheltered. Cannot be combined with M1(B) mitigations."
        return "No sheltering claimed. Typical when flying over open-air assemblies of people or areas without shelter."
    }
    function m1bDesc(v) {
        if (v === 'medium')
            return "Medium (-1): space-time restrictions (e.g. a market square when not crowded, industrial area at night or at weekends, temporal density data) show that the actual density during the operation is at least one population band lower than in Step 2 (~90%)."
        if (v === 'high')
            return "High (-2): as medium, but the restrictions lower the at-risk population by at least two population bands (~99%), and the data sources and methods are accepted by the competent authority."
        return "No operational restrictions claimed to reduce the number of people at risk."
    }
    function m1cDesc(v) {
        if (v === 'low')
            return "Low (-1): the remote crew or a system observes the vast majority of the overflown area, identifies uninvolved people and areas of lower risk, and the pilot adjusts the flight path accordingly. Technical means (cameras, ground observers with radios) must allow reliable detection. Only robustness level available."
        return "No ground observation during the operation."
    }
    function m2Desc(v) {
        if (v === 'medium')
            return "Medium (-1): the UA reduces impact lethality or the critical area after loss of control (parachute, autorotation, frangible parts, stalled descent) with supporting evidence from testing, analysis or simulation. Crew trained if activation is manual. Recheck the ground risk buffer if the descent behaviour changes."
        if (v === 'high')
            return "High (-2): as medium with high reliability - typically automatic activation with demonstrated reliability and adequate evidence."
        return "Nothing reduces the UA impact dynamics after loss of control."
    }

    onAccepted: {
        answers.popIdx = popIdx
        // groundIdx is written on every combo change (write-through, v0.2.32)
        answers.mitigations = { m1a: m1aCombo.currentValue, m1b: m1bCombo.currentValue,
                                m1c: m1cCombo.currentValue, m2: m2Combo.currentValue }
        pageStack.push("SoraAirPage.qml", { answers: answers })
    }

    onStatusChanged: {
        if (status === PageStatus.Activating) {
            if (answers.popIdx !== undefined)
                popIdx = answers.popIdx
            // Shared drone profile (v0.1-41): ground density entered on the
            // match page (or vice versa) appears here too.
            if (DroneProfile.has('groundIdx'))
                popIdx = DroneProfile.get('groundIdx')
            popCombo.currentIndex = popIdx
            refresh()
        }
    }

    canAccept: igrcNow > 0

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "SORA 2.5 - Steps 2-3" }

            SectionHeader { text: "Step 2 - Ground risk (Table 2)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Select the highest population density within the iGRC footprint (operational volume + ground risk buffer). If it covers segments with different densities, use the highest."
            }

            FigureItem {
                title: "Figure 5 - Intrinsic GRC footprint (tap image to zoom)"
                source: "../images/fig5-grc-footprint.png"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            ComboBox {
                id: popCombo
                width: parent.width
                label: "Operational area on the ground"
                menu: ContextMenu {
                    // must match Sora.POP_BANDS order
                    MenuItem { text: "Controlled ground area" }
                    MenuItem { text: "< 5 people/km2 (remote)" }
                    MenuItem { text: "< 50 people/km2 (lightly populated)" }
                    MenuItem { text: "< 500 people/km2 (sparsely populated)" }
                    MenuItem { text: "< 5,000 people/km2 (suburban)" }
                    MenuItem { text: "< 50,000 people/km2 (metropolitan)" }
                    MenuItem { text: "> 50,000 people/km2 (assemblies)" }
                }
                onCurrentIndexChanged: {
                    page.popIdx = currentIndex
                    // Write-through (v0.2.32): every band choice here syncs
                    // to the match and SAIL quick check pages via the
                    // shared profile. No "Unknown" entry: the wizard needs
                    // a concrete band for the iGRC.
                    DroneProfile.set('groundIdx', currentIndex)
                    page.refresh()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryHighlightColor
                text: page.igrcNow > 0 ? ("Intrinsic ground risk class: iGRC " + page.igrcNow)
                                       : "No valid iGRC for this combination (see note below)"
            }

            SectionHeader { text: "Step 3 - Ground risk mitigations (Annex B)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Optional step. Pick the robustness level you can substantiate per Annex B - the criteria for the level you select are shown under each box. All mitigations must be applied in numeric order (M1 before M2), and the final GRC can never be reduced below the controlled ground area value of your column."
            }

            FigureItem {
                title: "Figure 7 - Lateral limits, adjacent area (tap image to zoom)"
                source: "../images/fig7-adjacent-area.jpg"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            ComboBox {
                id: m1aCombo
                property string currentValue: 'none'
                width: parent.width
                label: "M1(A) - Sheltering"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Low (-1)" }
                    MenuItem { text: "Medium (-2)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','low','medium'][currentIndex]
                    page.refresh()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: m1aDesc(m1aCombo.currentValue)
            }

            ComboBox {
                id: m1bCombo
                property string currentValue: 'none'
                width: parent.width
                label: "M1(B) - Operational restrictions"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Medium (-1)" }
                    MenuItem { text: "High (-2)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','medium','high'][currentIndex]
                    page.refresh()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: m1bDesc(m1bCombo.currentValue)
            }

            ComboBox {
                id: m1cCombo
                property string currentValue: 'none'
                width: parent.width
                label: "M1(C) - Ground observation"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Low (-1)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','low'][currentIndex]
                    page.refresh()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: m1cDesc(m1cCombo.currentValue)
            }

            ComboBox {
                id: m2Combo
                property string currentValue: 'none'
                width: parent.width
                label: "M2 - Impact dynamics reduced"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Medium (-1)" }
                    MenuItem { text: "High (-2)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','medium','high'][currentIndex]
                    page.refresh()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: m2Desc(m2Combo.currentValue)
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                visible: page.grcNow > 0
                text: "Final ground risk class: GRC " + page.grcNow
            }

            Repeater {
                model: page.notes
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.errorColor
                    text: modelData
                }
            }
        }
    }
}

