import QtQuick 2.0
import Sailfish.Silica 1.0
import Harbour.UASGuide 1.0
import "../reqstate.js" as ReqState

// Generic report page. With reportText only it shows the one-text
// assessment (email / save / copy). With checkEntry set (v0.2.18, the
// requirements-and-evidence export) it renders a native table instead:
// colored status per requirement, reference, evidence and mitigation
// under each other, thin separators between the rows. pdfText enables
// saving the same table as a styled PDF file for mail and documents.
Page {
    id: page

    property string reportText: ""
    property string reportTitle: "UAS Guide - assessment report"
    property string savedPath: ""
    property var checkEntry: null
    property string pdfText: ""
    property int tblDone: 0
    property int tblOk: 0
    property int tblTotal: 0

    FileIO { id: fileio }

    onCheckEntryChanged: updateTblCounts()

    function updateTblCounts() {
        if (checkEntry !== null && checkEntry !== undefined) {
            tblDone = ReqState.countChecked(checkEntry)
            tblOk = ReqState.countOk(checkEntry)
            tblTotal = ReqState.countTotal(checkEntry)
        } else {
            tblDone = 0
            tblOk = 0
            tblTotal = 0
        }
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingLarge
            PageHeader {
                title: page.checkEntry ? "Requirements and evidence"
                                      : "Assessment report"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                visible: page.checkEntry === null
                text: "The complete assessment - input, result, conditions and class requirements - in one text. Send it directly by email, save it to Documents, or long-press in the text to copy it."
            }

            // -------- native table mode (requirements and evidence) ----
            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.checkEntry !== null
                font.pixelSize: Theme.fontSizeMedium
                color: Theme.highlightColor
                text: page.checkEntry ? page.checkEntry.label : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.checkEntry !== null
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                text: "Documented: " + page.tblDone + ", complied without documentation: " +
                      page.tblOk + ", not complied: " +
                      (page.tblTotal - page.tblDone - page.tblOk) +
                      ", of " + page.tblTotal + " requirements"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.checkEntry !== null
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "DOCUMENTED = documentation available. COMPLIED = met in practice, documentation still missing. NOT COMPLIED = not met, with its mitigation."
            }

            Repeater {
                model: page.checkEntry ? page.checkEntry.sections : []
                Column {
                    width: parent.width

                    SectionHeader { text: modelData.title }

                    Repeater {
                        model: modelData.items
                        Column {
                            width: parent.width

                            property string itemSt: ReqState.statusOf(
                                page.checkEntry.id, modelData.s, modelData.i)
                            property string itemEv: ReqState.getEvidence(
                                page.checkEntry.id, modelData.s, modelData.i)

                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                text: parent.itemSt === 'doc' ? "DOCUMENTED"
                                     : parent.itemSt === 'ok' ? "COMPLIED" : "NOT COMPLIED"
                                color: parent.itemSt === 'doc' ? "#3fb950"
                                      : parent.itemSt === 'ok' ? "#d29922" : "#f85149"
                                font.pixelSize: Theme.fontSizeExtraSmall
                                font.bold: true
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                text: modelData.req
                                font.pixelSize: Theme.fontSizeSmall
                                color: Theme.highlightColor
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                text: modelData.ref
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                visible: parent.itemEv !== ""
                                text: "Evidence: " + parent.itemEv
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.primaryColor
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                visible: parent.itemSt === 'missing' && modelData.mit !== undefined
                                text: "If not complied: " + modelData.mit
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                            }

                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                visible: parent.itemSt === 'ok'
                                text: "Still needed: documentation proving this - a measurement, test record or appendix."
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                            }
                            Rectangle {
                                width: parent.width
                                height: 1
                                color: Theme.secondaryHighlightColor
                                opacity: 0.3
                            }
                        }
                    }
                }
            }

            // -------- buttons ------------------------------------------
            Button {
                text: "Send by email"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: Qt.openUrlExternally(
                    "mailto:?subject=" + encodeURIComponent("UAS assessment report") +
                    "&body=" + encodeURIComponent(page.reportText))
            }

            Button {
                text: "Save table to Documents"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.checkEntry !== null
                onClicked: {
                    var path = fileio.documentsPath() + "/uas-requirements-" +
                               new Date().toISOString().replace(/[:.]/g, "-") + ".pdf"
                    fileio.text = page.pdfText
                    page.savedPath = fileio.write(path) ? path : ""
                }
            }

            Button {
                text: page.checkEntry !== null ? "Save text to Documents" : "Save to Documents"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: {
                    var name = page.checkEntry !== null ? "uas-requirements-" : "uas-assessment-"
                    var path = fileio.documentsPath() + "/" + name +
                               new Date().toISOString().replace(/[:.]/g, "-") + ".txt"
                    fileio.text = page.reportText
                    page.savedPath = fileio.write(path) ? path : ""
                }
            }

            Button {
                text: "Save PDF to Documents"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.checkEntry === null
                onClicked: {
                    var pathPdf = fileio.documentsPath() + "/uas-assessment-" +
                                  new Date().toISOString().replace(/[:.]/g, "-") + ".pdf"
                    fileio.text = ReqState.exportTextPdf(page.reportTitle, page.reportText)
                    page.savedPath = fileio.write(pathPdf) ? pathPdf : ""
                }
            }

            Button {
                text: "Save HTML to Documents"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.checkEntry === null
                onClicked: {
                    var pathHtml = fileio.documentsPath() + "/uas-assessment-" +
                                   new Date().toISOString().replace(/[:.]/g, "-") + ".html"
                    fileio.text = ReqState.exportHtml(page.reportTitle, page.reportText)
                    page.savedPath = fileio.write(pathHtml) ? pathHtml : ""
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: savedPath !== ""
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryHighlightColor
                text: "Saved: " + savedPath + (savedPath.indexOf('.pdf') !== -1
                        ? " - a finished PDF that opens everywhere: on the PC, in Nextcloud, on the phone and in any email."
                        : savedPath.indexOf('.html') !== -1
                        ? " - a finished HTML page that opens in any browser and in Nextcloud."
                        : " - attach it in any email app or copy it to your drive.")
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.pdfText !== "" && savedPath === ""
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "The table file is a PDF: it opens as a finished, styled table in any PDF viewer, also in Nextcloud and on the phone."
            }

            TextArea {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                readOnly: true
                wrapMode: Text.WrapAnywhere
                font.pixelSize: Theme.fontSizeExtraSmall
                visible: page.checkEntry === null
                text: page.reportText
            }
        }
    }
}
