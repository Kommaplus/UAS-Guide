import QtQuick 2.0
import Sailfish.Silica 1.0
import Harbour.UASGuide 1.0
import "../reqstate.js" as ReqState

// Generic report page. With reportText only it shows the one-text
// assessment (email / save / copy). With checkEntry set (v0.2.18, the
// requirements-and-evidence export) it renders a native table instead:
// colored status per requirement, reference, evidence and mitigation
// under each other, thin separators between the rows. odsText enables
// saving the same table as a flat ODS spreadsheet for mail and documents.
Page {
    id: page

    property string reportText: ""
    property string savedPath: ""
    property var checkEntry: null
    property string odsText: ""
    property int tblDone: 0
    property int tblTotal: 0

    FileIO { id: fileio }

    onCheckEntryChanged: updateTblCounts()

    function updateTblCounts() {
        if (checkEntry !== null && checkEntry !== undefined) {
            tblDone = ReqState.countChecked(checkEntry)
            tblTotal = ReqState.countTotal(checkEntry)
        } else {
            tblDone = 0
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
                text: "Documented: " + page.tblDone + " of " + page.tblTotal +
                      " requirements"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.checkEntry !== null
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "DOCUMENTED = documentation available. MISSING = not documented, with its mitigation."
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

                            property bool itemChecked: ReqState.isChecked(
                                page.checkEntry.id, modelData.s, modelData.i)
                            property string itemEv: ReqState.getEvidence(
                                page.checkEntry.id, modelData.s, modelData.i)

                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                text: parent.itemChecked ? "DOCUMENTED" : "MISSING"
                                color: parent.itemChecked ? "#3fb950" : "#f85149"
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
                                visible: !parent.itemChecked && modelData.mit !== undefined
                                text: "If not documented: " + modelData.mit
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
                               new Date().toISOString().replace(/[:.]/g, "-") + ".fods"
                    fileio.text = page.odsText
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

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: savedPath !== ""
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryHighlightColor
                text: "Saved: " + savedPath + (savedPath.indexOf('.fods') !== -1
                        ? " - opens in Euro-Office or LibreOffice as an editable spreadsheet with colored status, ready for Nextcloud or email."
                        : " - attach it in any email app or copy it to your drive.")
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.odsText !== "" && savedPath === ""
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "The table file is a spreadsheet (.fods): it opens in Euro-Office or LibreOffice with editable cells and colored status."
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
