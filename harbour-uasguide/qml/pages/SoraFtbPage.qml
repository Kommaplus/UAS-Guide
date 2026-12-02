import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora

// FTB reliability route (v0.2.7, JARUS SORA 2.5 Annex E section E.3):
// how an operator or a vendor proves that the UA - or a specific
// function such as a payload-release (drop) mechanism - is reliable
// without full design documentation, and how safe operations over time
// can justify a higher SAIL. Advisory only; the authority decides.
Page {
    id: page

    property int sailIdx: 2   // default: SAIL III (0 = I ... 3 = IV)
    property var ftbSails: ['I', 'II', 'III', 'IV']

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
                text: "Tap an OSO to see what its FTB alternative criterion covers (all up to SAIL IV):"
            }

            Repeater {
                model: Sora.FTB_OSO
                Column {
                    id: ftbRow
                    width: parent.width
                    property bool expanded: false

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
                            text: modelData.oso + " - FTB alternative"
                        }
                        onClicked: ftbRow.expanded = !ftbRow.expanded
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
        }
    }
}
