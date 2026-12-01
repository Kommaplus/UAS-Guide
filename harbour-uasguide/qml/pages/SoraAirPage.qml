import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora

// SORA 2.5 Steps #4-#6 - initial ARC (Figure 6 / AMC1 Art. 11),
// strategic mitigations (Step 5) and TMPR (Step 6).
Dialog {
    id: page

    property var answers: ({})
    property var air: ({ atypical: false, airportEnv: false, controlled: false,
                         tmz: false, urban: true, above150m: false, aboveFL600: false })
    property var strategic: ({ vlosCrew: false, other: false })
    property string initialArcNow: ''
    property string residualArcNow: ''
    property string residualNoteNow: ''
    property var tmprNow

    function refresh() {
        initialArcNow = Sora.initialArc(air)
        residualArcNow = Sora.residualArc(initialArcNow, strategic)
        residualNoteNow = Sora.residualArcNote(initialArcNow, strategic)
        tmprNow = Sora.tmpr(residualArcNow, answers.opType)
    }

    onAccepted: {
        answers.air = air
        answers.strategic = strategic
        pageStack.push("SoraResultPage.qml", { answers: answers })
    }

    onStatusChanged: {
        if (status === PageStatus.Activating) {
            if (answers.air !== undefined) {
                air = answers.air
                atypicalSwitch.checked = air.atypical
                airportSwitch.checked = air.airportEnv
                controlledSwitch.checked = air.controlled
                tmzSwitch.checked = air.tmz
                urbanSwitch.checked = air.urban
                above150Switch.checked = air.above150m
                above600Switch.checked = air.aboveFL600
            }
            if (answers.strategic !== undefined) {
                strategic = answers.strategic
                vlosSwitch.checked = strategic.vlosCrew
                otherSwitch.checked = strategic.other
            }
            refresh()
        }
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "SORA 2.5 - Steps 4-6" }

            SectionHeader { text: "Step 4 - Airspace (Figure 6)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Answer for the whole operational volume. If it spans several airspace environments, the highest ARC applies. Prefer official air collision risk maps if your authority provides them (e.g. Dronemap in CZ)."
            }

            FigureItem {
                title: "Figure 6 - ARC assignment process (tap image to zoom)"
                source: "../images/fig6-arc-assignment.png"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            TextSwitch {
                id: atypicalSwitch
                text: "Atypical/segregated airspace"
                description: "E.g. reserved or restricted areas, or very low altitude where manned aircraft never operate - ARC a"
                onCheckedChanged: { air.atypical = checked; page.refresh() }
            }

            TextSwitch {
                id: airportSwitch
                text: "Airport/heliport environment"
                description: "Controlled (class B/C/D) gives ARC d, class E/F/G gives ARC c"
                onCheckedChanged: { air.airportEnv = checked; page.refresh() }
            }

            TextSwitch {
                id: controlledSwitch
                text: "Controlled airspace"
                onCheckedChanged: { air.controlled = checked; page.refresh() }
            }

            TextSwitch {
                id: tmzSwitch
                text: "Mode-S Veil or TMZ"
                onCheckedChanged: { air.tmz = checked; page.refresh() }
            }

            TextSwitch {
                id: above150Switch
                text: "Operation above 150 m (500 ft) AGL"
                onCheckedChanged: { air.above150m = checked; page.refresh() }
            }

            TextSwitch {
                id: above600Switch
                text: "Operation above FL600"
                onCheckedChanged: { air.aboveFL600 = checked; page.refresh() }
            }

            TextSwitch {
                id: urbanSwitch
                text: "Airspace over an urban area"
                checked: true
                onCheckedChanged: { air.urban = checked; page.refresh() }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryHighlightColor
                text: "Initial air risk class: " + (page.initialArcNow !== '' ? Sora.ARC_LABELS[page.initialArcNow] : '')
            }

            SectionHeader { text: "Step 5 - Strategic mitigations (Annex C)" }

            TextSwitch {
                id: vlosSwitch
                text: "VLOS or observer alongside the pilot"
                description: "Reduces the ARC by one class - never to ARC a. In ARC d environments an additional agreement with ATC may be required"
                onCheckedChanged: { strategic.vlosCrew = checked; page.refresh() }
            }

            TextSwitch {
                id: otherSwitch
                text: "Other strategic mitigation per Annex C"
                description: "Operational restrictions (boundaries, time of operation) accepted by the authority - reduces the ARC by one class"
                onCheckedChanged: { strategic.other = checked; page.refresh() }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryHighlightColor
                text: "Residual air risk class: " + (page.residualArcNow !== '' ? Sora.ARC_LABELS[page.residualArcNow] : '')
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.residualNoteNow !== ''
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.highlightColor
                text: page.residualNoteNow
            }

            SectionHeader { text: "Step 6 - TMPR" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Determined automatically from the residual ARC and operation type (Main Body Table 6) - there is nothing to choose here. VLOS/EVLOS: acceptable for all ARCs. BVLOS: ARC a -> No requirement, b -> Low, c -> Medium, d -> High. Only the residual ARC (Step 5) or the operation type can change it."
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: page.tmprNow && String(page.tmprNow.robustness).indexOf('VLOS') === 0 ? Theme.highlightColor : Theme.primaryColor
                text: page.tmprNow ? ("Requirement: " + page.tmprNow.req + "\nRobustness: " + page.tmprNow.robustness) : ""
            }
        }
    }
}
