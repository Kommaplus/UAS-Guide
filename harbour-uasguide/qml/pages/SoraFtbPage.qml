import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora
import "../storage.js" as Storage

// FTB reliability route (v0.2.7, JARUS SORA 2.5 Annex E section E.3):
// how an operator or a vendor proves that the UA - or a specific
// function such as a payload-release (drop) mechanism - is reliable
// without full design documentation, and how safe operations over time
// can justify a higher SAIL. Advisory only; the authority decides.
// v0.2.34: save the FTB result to the history, including the fold-out
// descriptions open at the moment of saving, and export it as a report.
Page {
    id: page

    property int sailIdx: 2   // default: SAIL III (0 = I ... 3 = IV)
    property var ftbSails: ['I', 'II', 'III', 'IV']
    property bool saved: false          // v0.2.34: save button state
    property var osoOpen: ({})          // v0.2.34: which OSO rows are unfolded

    onSailIdxChanged: page.saved = false

    // v0.2.34: summary lines for the history entry and the report
    // export. Includes exactly the fold-out descriptions that are
    // open when the user saves (routes r1/r2/r3, unfolded OSO
    // v0.2.35: original OSO heading (Main Body Table 14) for the FTB rows
    function osoTitle(name) {
        var id = parseInt(name.replace('OSO #', ''), 10)
        for (var i = 0; i < Sora.OSOS.length; ++i)
            if (Sora.OSOS[i].id === id) return Sora.OSOS[i].text
        return ''
    }

    // alternatives, the drop example).
    function buildLines() {
        var sail = ftbSails[sailIdx]
        var L = []
        L.push('FTB reliability route (SORA 2.5 Annex E E.3) - demonstration of SAIL ' + sail)
        L.push('Required: at least ' + Sora.ftbHours(sail) + ' documented functional test flight hours (95% confidence, rule of three).')
        var any = false
        if (r1.expanded || r2.expanded || r3.expanded) {
            any = true
            L.push('')
            L.push('Selected route descriptions:')
            if (r1.expanded) { L.push(r1Label.text); L.push(r1Body.text) }
            if (r2.expanded) { L.push(r2Label.text); L.push(r2Body.text) }
            if (r3.expanded) { L.push(r3Label.text); L.push(r3Body.text) }
        }
        var osos = []
        for (var i = 0; i < Sora.FTB_OSO.length; ++i)
            if (osoOpen[Sora.FTB_OSO[i].oso]) osos.push(Sora.FTB_OSO[i])
        if (osos.length > 0) {
            any = true
            L.push('')
            L.push('Selected FTB alternatives in the OSO tables:')
            for (var j = 0; j < osos.length; ++j) {
                L.push(osos[j].oso + ' - ' + osoTitle(osos[j].oso) + ':')
                L.push(osos[j].note)
            }
        }
        if (exRow.expanded) {
            any = true
            L.push('')
            L.push('Example - payload-release (drop) function:')
            L.push(exBody.text)
        }
        if (!any) {
            L.push('')
            L.push('(No fold-out descriptions were open when the result was saved.)')
        }
        return L
    }

    // v0.2.34: same lines wrapped for ReportPage (email / save / copy).
    function exportText() {
        var head = [ 'UAS GUIDE - FTB RESULT',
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

            PageHeader { title: "SORA 2.5 - FTB reliability route" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Annex E section E.3: when design documentation is missing (e.g. a commercial UA, or an added function like a payload-release (drop) mechanism), reliability can be proven with a Functional Test-Based (FTB) approach instead: documented flight hours with no loss of control and no containment breach. FTB is only considered feasible up to and including SAIL IV."
            }

            // ------------------------------------------------ hours calculator

            SectionHeader { text: "Flight hours required" }

            ComboBox {
                id: sailCombo
                width: parent.width
                label: "SAIL you want to demonstrate"
                currentIndex: page.sailIdx
                menu: ContextMenu {
                    Repeater {
                        model: page.ftbSails
                        MenuItem { text: "SAIL " + modelData }
                    }
                }
                onCurrentIndexChanged: page.sailIdx = currentIndex
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeMedium
                color: Theme.highlightColor
                text: "At least " + Sora.ftbHours(page.ftbSails[page.sailIdx]) +
                      " functional test flight hours for SAIL " + page.ftbSails[page.sailIdx] + "."
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "The hours must be flown with no failure of the UAS or of any external system supporting the operation (95% confidence, rule of three). Any loss of control during the campaign requires a root cause analysis - and may restart the test from zero if the design has to change."
            }

            // ------------------------------------------------ three routes

            SectionHeader { text: "Three ways to use FTB" }

            Column {
                id: r1
                width: parent.width
                property bool expanded: false

                BackgroundItem {
                    id: r1Header
                    width: parent.width
                    height: r1Label.implicitHeight + Theme.paddingMedium
                    Label {
                        id: r1Label
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        anchors.verticalCenter: parent.verticalCenter
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeSmall
                        color: r1.expanded ? Theme.highlightColor : (r1Header.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                        text: "1. The vendor (UAS designer) builds an FTB design appraisal"
                    }
                    onClicked: r1.expanded = !r1.expanded
                }
                Label {
                    id: r1Body
                    visible: r1.expanded
                    height: visible ? implicitHeight : 0
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "The designer demonstrates operational reliability by testing instead of paperwork: functional tests at the limits and corners of the flight envelope, plus (case-by-case) induced failure tests - e.g. triggering the payload-release mechanism to show it never causes loss of control or a containment breach. Ground tests may document MTBF values. Authorities often apply principles like ASTM F3478. The result is an FTB design appraisal with its limitations (envelope, sample size, safe-life limits from the fleet-leader UA)."
                }
            }

            Column {
                id: r2
                width: parent.width
                property bool expanded: false

                BackgroundItem {
                    id: r2Header
                    width: parent.width
                    height: r2Label.implicitHeight + Theme.paddingMedium
                    Label {
                        id: r2Label
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        anchors.verticalCenter: parent.verticalCenter
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeSmall
                        color: r2.expanded ? Theme.highlightColor : (r2Header.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                        text: "2. The operator takes credit for the vendor's appraisal"
                    }
                    onClicked: r2.expanded = !r2.expanded
                }
                Label {
                    id: r2Body
                    visible: r2.expanded
                    height: visible ? implicitHeight : 0
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "Even without a full relationship with the designer, the operator can claim the appraisal if all of these hold: the tests were flown within the full operational scope/envelope the operator intends; they followed the operational procedures and remote-crew training of the operational authorisation; the operator's maintenance follows the designer's instructions; any configuration differences (e.g. a modified payload-release unit) are confirmed by the designer not to impair the appraisal; the hours are proportionate to the SAIL; and the authority accepts the standards used (e.g. ASTM F3478)."
                }
            }

            Column {
                id: r3
                width: parent.width
                property bool expanded: false

                BackgroundItem {
                    id: r3Header
                    width: parent.width
                    height: r3Label.implicitHeight + Theme.paddingMedium
                    Label {
                        id: r3Label
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        anchors.verticalCenter: parent.verticalCenter
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeSmall
                        color: r3.expanded ? Theme.highlightColor : (r3Header.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                        text: "3. Safe operations over time can justify a higher SAIL"
                    }
                    onClicked: r3.expanded = !r3.expanded
                }
                Label {
                    id: r3Body
                    visible: r3.expanded
                    height: visible ? implicitHeight : 0
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "Start with a lower-SAIL approval, then use demonstrated reliability to expand it - e.g. SAIL II over up to 500 people/km2, and after 3,000 hours with no loss of control the authority may allow SAIL III over up to 5,000 people/km2 under otherwise identical conditions. Conditions: representative operating conditions (no new strategic or tactical mitigations), the next band introduces no new or unique hazards (or they are mitigated by test/analysis), the reliability is demonstrated at the higher SAIL, and the configuration is unchanged. Hours may be accumulated between operators if configuration, procedures and training are equivalent. Expanded operating conditions beyond that still need designer testing."
                }
            }

            // ------------------------------------------------ OSO table impact

            SectionHeader { text: "Where FTB substitutes in the OSO tables" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Tap an OSO to see how the FTB route applies to it (all up to SAIL IV):"
            }
            Repeater {
                model: Sora.FTB_OSO
                Column {
                    id: ftbRow
                    width: parent.width
                    property bool expanded: false
                    Label {
                        // Route group subtitle, shown on the first OSO of each group
                        visible: index === 0 || Sora.FTB_OSO[index - 1].route !== modelData.route
                        height: visible ? implicitHeight : 0
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        font.bold: true
                        color: Theme.highlightColor
                        text: ({
                            criterion: "1. Explicit FTB alternative criteria (Annex E 2.5 OSO tables): FTB flight hours proportionate to the SAIL replace the criterion (30/300/3,000/30,000 h at 95% confidence, up to SAIL IV).",
                            induced: "2. Induced failure tests (Annex E E.3(c)(iii)): no alternative criterion in the OSO table itself - induced failure tests can help demonstrate compliance, accepted case-by-case by the authority.",
                            none: "3. No FTB route in Annex E 2.5: FTB flight hours cannot replace these objectives - the note states the evidence that applies instead."
                        })[modelData.route] || ''
                    }

                    BackgroundItem {
                        id: ftbHeader
                        width: parent.width
                        height: ftbLabel.implicitHeight + Theme.paddingMedium
                        Label {
                            id: ftbLabel
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            anchors.verticalCenter: parent.verticalCenter
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeSmall
                            color: ftbRow.expanded ? Theme.highlightColor : (ftbHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                            text: modelData.oso + " - " + osoTitle(modelData.oso)
                        }
                        onClicked: {
                            ftbRow.expanded = !ftbRow.expanded
                            page.osoOpen[modelData.oso] = ftbRow.expanded
                        }
                    }
                    Label {
                        visible: ftbRow.expanded
                        height: visible ? implicitHeight : 0
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: modelData.note
                    }
                }
            }

            // ------------------------------------------------ drop example

            SectionHeader { text: "Example: payload-release (drop) function at SAIL III" }

            Column {
                id: exRow
                width: parent.width
                property bool expanded: false

                BackgroundItem {
                    id: exHeader
                    width: parent.width
                    height: exLabel.implicitHeight + Theme.paddingMedium
                    Label {
                        id: exLabel
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        anchors.verticalCenter: parent.verticalCenter
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeSmall
                        color: exRow.expanded ? Theme.highlightColor : (exHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                        text: "A UA that releases its payload mid-flight"
                    }
                    onClicked: exRow.expanded = !exRow.expanded
                }
                Label {
                    id: exBody
                    visible: exRow.expanded
                    height: visible ? implicitHeight : 0
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "The operator cannot get a safety analysis of the release mechanism from the vendor. FTB route: the vendor flies 3,000 documented hours with the release mechanism operating across the full intended envelope - including the drop itself - with no loss of control and no containment breach, and issues an FTB design appraisal. The operator flies under the same procedures, trains the crew accordingly, maintains per the designer's instructions and confirms the unit matches the tested configuration. With hours proportionate to SAIL III, the assurance criteria of OSO #08, #16, #20 and #24 are met at the level corresponding to SAIL III, and the OSO #04 design-standard requirement does not apply (it starts at SAIL IV). The authority decides the final acceptance."
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Advisory only. FTB evidence is always agreed with the competent authority case by case; Annex E leaves the modalities of test-based approaches to the authorities."
            }

            // ------------------------------------------------ v0.2.34: save + export

            Button {
                text: page.saved ? "Saved to history" : "Save result to history"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: {
                    Storage.save("SORA FTB - SAIL " + page.ftbSails[page.sailIdx], page.buildLines())
                    page.saved = true
                }
            }

            Button {
                text: "Export as report"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("ReportPage.qml",
                    { reportText: page.exportText(), reportTitle: "UAS GUIDE - FTB RESULT" })
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.saved
                wrapMode: Text.Wrap
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Saved with the fold-out descriptions currently open. Find it under 'Previous assessments' on the start page."
            }
        }
    }
}
