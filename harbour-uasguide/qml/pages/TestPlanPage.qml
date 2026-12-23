import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora
import "../testplan.js" as TestPlan
import "../droneprofile.js" as DroneProfile
import "../storage.js" as Storage

// Test plan page (v0.2.36): the two Peter Laustsen test workbooks tied
// to the app's verdict data. Two tracks: the risk track (SORA 2.5
// Annex E master matrix: OSOs, containment criteria, FTB cards)
// filtered by the SAIL you are aiming at - OSO rows not required at
// that SAIL are dimmed and excluded from the export - and the class
// track (C0-C6 product requirements per Delegated Regulation (EU)
// 2019/945 and the EN 4709 series, plus the STS declaration rows)
// filtered by the selected class marking. Every row with a test card
// folds out into the full card: applies, references, prerequisites,
// pass criteria, step-by-step procedure, measure points and the
// registration block. Exports as a report and saves to the history.
Page {
    id: page

    property string targetSail: ''   // shared via the drone profile
    property int classIdx: -1        // -1 = no class selected
    property bool withSts: false
    property bool saved: false
    property var cardOpen: ({})      // which cards are unfolded (export)

    property var sailNames: ['I', 'II', 'III', 'IV', 'V', 'VI']
    property var classNames: ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6']

    onTargetSailChanged: page.saved = false
    onClassIdxChanged: page.saved = false

    function sailIdx() {
        return sailNames.indexOf(targetSail)
    }

    // Is this risk-track row required at the selected SAIL?
    function rowRequired(row) {
        if (targetSail === '')
            return true                     // no SAIL chosen: show all, nothing dimmed
        if (row.oso === '')
            return true                     // containment and FTB rows always count
        return Sora.osoLevelAt(row.oso, sailIdx()) !== 'NR'
    }

    // Full text of a test card, composed for the fold-out and export.
    function cardText(row) {
        var c = TestPlan.card(row.id)
        var L = []
        if (c === null) {
            // Documentation / audit-type rows have no card: the matrix
            // columns carry the conservative method instead.
            L.push('Kernekrav: ' + row.core)
            L.push('Konservativ metode: ' + row.method)
            L.push('Referencer: ' + row.ref)
            L.push('(Dokumentationstype: ingen separat testkort-skabelon - bevisføres via ovenstaaende metode.)')
            return L.join('\n')
        }
        if (c.applies !== '') L.push('Gælder: ' + c.applies)
        if (c.refs !== '') L.push('Referencer: ' + c.refs)
        if (c.prereq !== '') L.push('Forudsætninger / udstyr: ' + c.prereq)
        if (c.pass !== '') L.push('Pass-kriterier: ' + c.pass)
        if (c.steps.length > 0) {
            var s = []
            for (var i = 0; i < c.steps.length; ++i)
                s.push((i + 1) + '. ' + c.steps[i])
            L.push('Fremgangsmåde:\n' + s.join('\n'))
        }
        if (c.measures.length > 0) {
            var m = []
            for (var j = 0; j < c.measures.length; ++j)
                m.push('- ' + c.measures[j][0] + (c.measures[j][1] !== '' ? ' [' + c.measures[j][1] + ']' : ''))
            L.push('Målepunkter:\n' + m.join('\n'))
        }
        if (c.reg.length > 0) {
            var r = []
            for (var k = 0; k < c.reg.length; ++k)
                r.push('- ' + c.reg[k] + ':')
            L.push('Registrering:\n' + r.join('\n'))
        }
        return L.join('\n')
    }

    // Export lines: the selected test plan with all required rows.
    // Cards are included fully when their fold-out is open, and
    // marked [closed] (still listed with references) otherwise.
    function buildLines() {
        var L = []
        L.push('TEST PLAN - UAS Guide')
        L.push('Risk track: SORA 2.5 Annex E master matrix (OSOs, containment, FTB).')
        L.push('Class track: C0-C6 + STS product requirements (Del. Reg. (EU) 2019/945, EN 4709 series).')
        L.push('')
        L.push('Selected: SAIL ' + (targetSail === '' ? '(not chosen - all rows shown)' : targetSail) +
                ', class ' + (classIdx < 0 ? '(none selected)' : classNames[classIdx]) +
                (withSts ? ', STS operation' : ''))
        var excl = []
        var req = 0
        L.push('')
        L.push('--- Risk track (SORA 2.5 Annex E) ---')
        for (var i = 0; i < TestPlan.SORA_TEST.length; ++i) {
            var row = TestPlan.SORA_TEST[i]
            if (targetSail !== '' && !rowRequired(row)) {
                excl.push(row.id + ' ' + row.req + ' (not required at SAIL ' + targetSail + ')')
                continue
            }
            req++
            var lvl = row.oso !== '' && targetSail !== ''
                    ? ' | ' + Sora.osoRelevanceText(row.oso, targetSail)
                    : ''
            L.push('')
            L.push(row.id + ' - ' + row.req + ' [' + row.type + ']' + lvl)
            L.push('Robusthed: ' + row.levels)
            if (cardOpen[row.id])
                L.push(cardText(row))
            else
                L.push('[closed] ' + row.ref)
        }
        if (excl.length > 0) {
            L.push('')
            L.push('Excluded (not required at SAIL ' + targetSail + '):')
            for (var e = 0; e < excl.length; ++e) L.push('- ' + excl[e])
        }
        var crows = classIdx >= 0 ? TestPlan.classRowsFor(classIdx, withSts) : []
        if (crows.length > 0) {
            L.push('')
            L.push('--- Class track (' + classNames[classIdx] + (withSts ? ' + STS' : '') + ') ---')
            for (var c = 0; c < crows.length; ++c) {
                var cr = crows[c]
                L.push('')
                L.push(cr.id + ' - ' + cr.req + ' [' + cr.type + ']')
                L.push('Klasser: ' + cr.classes)
                if (cr.limit !== '') L.push('Grænse / pass-kriterium: ' + cr.limit)
                L.push('Metode: ' + cr.method)
                if (cardOpen[cr.id])
                    L.push(cardText(cr))
                else
                    L.push('[closed] ' + cr.ref + ' | ' + cr.std)
            }
        }
        L.push('')
        L.push('Rows required in the risk track: ' + req +
                (excl.length > 0 ? ' (excluded ' + excl.length + ' not required at SAIL ' + targetSail + ')' : ''))
        L.push('Advisory only - the competent authority decides the final acceptance of every test and evidence.')
        return L
    }

    function exportText() {
        var head = [ 'UAS GUIDE - TEST PLAN',
                     'Generated: ' + new Date().toISOString(),
                     '' ]
        return head.concat(buildLines()).join('\n')
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Test plan (SORA + class)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Two tracks, one documentation line. The risk track shows the SORA 2.5 Annex E master test matrix - the 17 OSOs, the 4 containment criteria and the 3 FTB cards. The class track shows the C0-C6 product requirements of Delegated Regulation (EU) 2019/945 (EN 4709 series) plus the STS declaration rows. Pick the SAIL you are aiming at and your class marking: OSO rows not required at that SAIL are dimmed and left out of the export. Tap a row to fold out its test card."
            }

            // ------------------------------------------------ selectors

            SectionHeader { text: "Select the operation" }

            ComboBox {
                id: sailBox
                width: parent.width
                label: "Aiming at SAIL:"
                menu: ContextMenu {
                    MenuItem {
                        text: "Unknown / decide later"
                        onClicked: { page.targetSail = ''; DroneProfile.unset('targetSail') }
                    }
                    Repeater {
                        model: page.sailNames
                        MenuItem {
                            text: "SAIL " + modelData
                            onClicked: {
                                page.targetSail = modelData
                                DroneProfile.set('targetSail', modelData)
                            }
                        }
                    }
                }
                Component.onCompleted: {
                    if (DroneProfile.has('targetSail'))
                        page.targetSail = DroneProfile.get('targetSail')
                    var idx = page.sailNames.indexOf(page.targetSail)
                    if (idx >= 0) sailBox.currentIndex = idx + 1
                }
            }

            ComboBox {
                id: classBox
                width: parent.width
                label: "UA class marking:"
                menu: ContextMenu {
                    MenuItem {
                        text: "No class / privately built"
                        onClicked: page.classIdx = -1
                    }
                    Repeater {
                        model: page.classNames
                        MenuItem {
                            text: modelData
                            onClicked: page.classIdx = index
                        }
                    }
                }
            }

            TextSwitch {
                id: stsSwitch
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                text: "STS operation (adds the declaration rows S-01/S-02)"
                onCheckedChanged: page.withSts = checked
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.targetSail !== ''
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                text: TestPlan.requiredCount(Sora.osoLevelAt, page.sailIdx()) +
                      " of " + TestPlan.SORA_TEST.length +
                      " risk-track rows are required at SAIL " + page.targetSail + "."
            }

            // ------------------------------------------------ risk track

            SectionHeader { text: "Risk track - SORA 2.5 Annex E" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "OSO robustness per SAIL follows the app's Annex E table; the conservative core requirement and verification method come from the test matrix. Dimmed rows are not required at the selected SAIL - they stay visible so the exclusion can be documented ('NR jf. Table 14')."
            }

            Repeater {
                model: TestPlan.SORA_TEST
                Column {
                    id: riskRow
                    width: parent.width
                    spacing: Theme.paddingSmall
                    property bool expanded: false
                    property bool notReq: !page.rowRequired(modelData)
                    opacity: notReq ? 0.45 : 1.0

                    BackgroundItem {
                        id: riskHeader
                        width: parent.width
                        height: riskLabel.implicitHeight + Theme.paddingMedium
                        Label {
                            id: riskLabel
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            anchors.verticalCenter: parent.verticalCenter
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeSmall
                            color: riskRow.expanded ? Theme.highlightColor : (riskHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                            text: modelData.id + " - " + modelData.req + " [" + modelData.type + "]"
                        }
                        onClicked: {
                            riskRow.expanded = !riskRow.expanded
                            page.cardOpen[modelData.id] = riskRow.expanded
                            page.saved = false
                        }
                    }
                    Label {
                        visible: modelData.oso !== ''
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: "SAIL applicability: " + (modelData.oso !== '' ? Sora.osoLevelsText(modelData.oso) : "")
                    }
                    Label {
                        visible: page.targetSail !== '' && modelData.oso !== ''
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        font.bold: true
                        color: riskRow.notReq ? Theme.secondaryColor : Theme.highlightColor
                        text: page.targetSail !== '' && modelData.oso !== ''
                              ? (riskRow.notReq ? Sora.osoRelevanceText(modelData.oso, page.targetSail) + " - excluded from the export"
                                                : Sora.osoRelevanceText(modelData.oso, page.targetSail))
                              : ""
                    }
                    Label {
                        visible: riskRow.expanded
                        height: visible ? implicitHeight : 0
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: riskRow.expanded ? page.cardText(modelData) : ""
                    }
                }
            }

            // ------------------------------------------------ class track

            SectionHeader { visible: page.classIdx >= 0; text: "Class track - " + (page.classIdx >= 0 ? page.classNames[page.classIdx] : "") }

            Label {
                visible: page.classIdx < 0
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Pick a class marking above to see the product requirements that must be verified for it. Requirements without a test card are documentation-type: the matrix method column states the conservative verification."
            }

            Repeater {
                model: page.classIdx >= 0 ? TestPlan.classRowsFor(page.classIdx, page.withSts) : []
                Column {
                    id: classRow
                    width: parent.width
                    spacing: Theme.paddingSmall
                    property bool expanded: false

                    BackgroundItem {
                        id: classHeader
                        width: parent.width
                        height: classLabel.implicitHeight + Theme.paddingMedium
                        Label {
                            id: classLabel
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            anchors.verticalCenter: parent.verticalCenter
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeSmall
                            color: classRow.expanded ? Theme.highlightColor : (classHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                            text: modelData.id + " - " + modelData.req + " [" + modelData.type + "]"
                        }
                        onClicked: {
                            classRow.expanded = !classRow.expanded
                            page.cardOpen[modelData.id] = classRow.expanded
                            page.saved = false
                        }
                    }
                    Label {
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: "Klasser: " + modelData.classes + " | " + modelData.std
                    }
                    Label {
                        visible: classRow.expanded && modelData.limit !== ''
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.highlightColor
                        text: "Grænse / pass-kriterium: " + modelData.limit
                    }
                    Label {
                        visible: classRow.expanded
                        height: visible ? implicitHeight : 0
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: classRow.expanded ? page.cardText(modelData) : ""
                    }
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Advisory only - every test campaign and its evidence are accepted by the competent authority; FTB and induced-failure test flights may need a specific flight test authorisation (Annex E E.3(b)(iv))."
            }

            // ------------------------------------------------ save + export

            Button {
                text: page.saved ? "Saved to history" : "Save result to history"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: {
                    Storage.save("TEST PLAN - SAIL " + (page.targetSail === '' ? "n/a" : page.targetSail) +
                                 " / " + (page.classIdx < 0 ? "no class" : page.classNames[page.classIdx]),
                                 page.buildLines())
                    page.saved = true
                }
            }

            Button {
                text: "Export as report"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("ReportPage.qml",
                    { reportText: page.exportText(), reportTitle: "UAS GUIDE - TEST PLAN" })
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.saved
                wrapMode: Text.Wrap
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Saved with the cards currently open. Find it under 'Previous assessments' on the start page."
            }
        }
    }
}
