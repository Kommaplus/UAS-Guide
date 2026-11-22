import QtQuick 2.0
import Sailfish.Silica 1.0

Dialog {
    id: page

    property var answers: ({})
    property var result: null

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Result" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                color: result && result.category !== 'none' ? Theme.highlightColor : Theme.errorColor
                font.pixelSize: Theme.fontSizeLarge
                text: !result ? "" : (result.category !== 'none'
                    ? "Fits Open subcategory " + result.category
                    : "Does not fit the Open category - use SORA (Specific)")
            }

            Repeater {
                model: result ? result.reasons : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.secondaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: modelData
                }
            }

            SectionHeader { text: "Before flying (state operations)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                color: Theme.secondaryColor
                font.pixelSize: Theme.fontSizeSmall
                text: "This check is advisory. State flights fall outside Regulation (EU) 2019/947; the applicable military framework mirrors the Open category as MIL-UAS-OPEN (EDA Categorization Paper, 2024). Confirm the outcome with your military aviation authority before operating."
            }
        }
    }
}
