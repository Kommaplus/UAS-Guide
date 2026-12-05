import QtQuick 2.0
import Sailfish.Silica 1.0
import "../category.js" as Category
import "../reqstate.js" as ReqState

// Technical UA requirements per found category (v0.2.14): what the
// manufacturer must document, with precise references. Only the
// sections relevant to the data entered on the match page are shown -
// e.g. the swarm section appears only for swarm operations and STS
// shows either the C5/C6 class checklist or just the PDRA route - and
// a note explains whenever several options remain open. Each requirement
// is answered with one of three statuses (documented / complied without
// documentation / not complied, v0.2.30); the answer state stays stable
// because every item keeps its original section/item
// index under the filter. Reached from the category match page via
// its verdict.
Page {
    id: page

    property string verdictId: 'UNKNOWN'
    property var matchData: null
    property var display: null
    property int documented: 0
    property int compliedNoDoc: 0
    property int total: 0

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Technical requirements for the UA" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeMedium
                color: Theme.highlightColor
                text: page.display ? page.display.label : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: page.display ? page.display.intro : ""
            }

            Repeater {
                model: page.display ? page.display.notes : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.highlightColor
                    text: modelData
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.total > 0
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                text: "Documented: " + page.documented + ", complied without documentation: " +
                      page.compliedNoDoc + ", not complied: " +
                      (page.total - page.documented - page.compliedNoDoc) +
                      ", of " + page.total + " requirements"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.total > 0
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Answer every requirement with one of three statuses: tap 'Change status' to cycle between documented, complied without documentation (you meet it in practice but need proof) and not complied. Evidence / appendix: write what proves each requirement - e.g. 'DoC', 'manual 7.2', 'weighed 12.11' or 'Bilag 3: weight log'. Everything you enter goes into the exported requirements-and-evidence table."
            }

            Repeater {
                model: page.display ? page.display.sections : []
                Column {
                    width: parent.width
                    spacing: Theme.paddingSmall

                    SectionHeader { text: modelData.title }

                    Repeater {
                        model: modelData.items
                        Column {
                            id: itemRow
                            width: parent.width
                            spacing: Theme.paddingSmall

                            property string st: ''
                            Component.onCompleted: st = ReqState.statusOf(page.verdictId, modelData.s, modelData.i)

                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeSmall
                                color: Theme.highlightColor
                                text: modelData.req
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: modelData.ref
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                visible: itemRow.st !== ''
                                font.pixelSize: Theme.fontSizeExtraSmall
                                font.bold: true
                                color: itemRow.st === 'doc' ? '#3fb950'
                                        : itemRow.st === 'ok' ? '#d29922' : '#f85149'
                                text: itemRow.st === 'doc' ? 'Status: DOCUMENTED'
                                     : itemRow.st === 'ok' ? 'Status: COMPLIED - met in practice, documentation still missing'
                                     : 'Status: NOT COMPLIED'
                            }
                            Button {
                                text: "Change status"
                                anchors.horizontalCenter: parent.horizontalCenter
                                preferredWidth: Theme.buttonWidthMedium
                                onClicked: {
                                    itemRow.st = ReqState.cycleStatus(page.verdictId, modelData.s, modelData.i)
                                    page.updateCount()
                                }
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                visible: itemRow.st === 'missing' && modelData.mit !== undefined
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: "If not complied: " + modelData.mit
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                visible: itemRow.st === 'ok'
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: "Still needed: documentation proving this - a measurement, test record or appendix."
                            }
                            TextField {
                                width: parent.width
                                placeholderText: "Evidence / appendix (optional)"
                                text: ReqState.getEvidence(page.verdictId, modelData.s, modelData.i)
                                onTextChanged: ReqState.setEvidence(page.verdictId, modelData.s, modelData.i, text)
                            }
                        }
                    }
                }
            }

            Button {
                text: "Export checklist"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.total > 0
                onClicked: pageStack.push("ReportPage.qml",
                        { checkEntry: page.display,
                          pdfText: ReqState.exportPdf(page.display),
                          reportText: ReqState.exportText(page.display) })
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Advisory only - the class requirements live in the Annex to Delegated Regulation (EU) 2019/945 and the operational rules in Regulation (EU) 2019/947; the SORA references follow JARUS SORA 2.5 (2024)."
            }
        }
    }

    onVerdictIdChanged: updateReq()
    onMatchDataChanged: updateReq()
    Component.onCompleted: updateReq()

    function updateReq() {
        var e = Category.uaReq(verdictId)
        if (e === null) {
            display = null
            updateCount()
            return
        }
        // For STS-01 / STS-02 the page title states the actual route:
        // declaration with a C5 / C6 marking, otherwise PDRA-S0x.
        var lbl = (verdictId === "STS01" || verdictId === "STS02")
            ? Category.verdictLabel(verdictId, matchData) : e.label
        display = { id: e.id, label: lbl, intro: e.intro,
                notes: Category.reqNotes(e, matchData),
                sections: Category.reqSections(e, matchData) }
        updateCount()
    }

    function updateCount() {
        documented = display !== null ? ReqState.countChecked(display) : 0
        compliedNoDoc = display !== null ? ReqState.countOk(display) : 0
        total = display !== null ? ReqState.countTotal(display) : 0
    }
}
