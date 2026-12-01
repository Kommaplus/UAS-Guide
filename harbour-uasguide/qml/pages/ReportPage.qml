import QtQuick 2.0
import Sailfish.Silica 1.0
import Harbour.UASGuide 1.0

Page {
    id: page

    property string reportText: ""
    property string savedPath: ""

    FileIO { id: fileio }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingLarge
            PageHeader { title: "Assessment report" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "The complete assessment - input, result, conditions and class requirements - in one text. Send it directly by email, save it to Documents, or long-press in the text to copy it."
            }

            Button {
                text: "Send by email"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: Qt.openUrlExternally(
                    "mailto:?subject=" + encodeURIComponent("UAS assessment report") +
                    "&body=" + encodeURIComponent(page.reportText))
            }

            Button {
                text: "Save to Documents"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: {
                    var path = fileio.documentsPath() + "/uas-assessment-" +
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
                text: "Saved: " + savedPath + " - attach it in any email app or copy it to your drive."
            }

            TextArea {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                readOnly: true
                wrapMode: Text.WrapAnywhere
                font.pixelSize: Theme.fontSizeExtraSmall
                text: page.reportText
            }
        }
    }
}
