import QtQuick 2.0
import Sailfish.Silica 1.0

Dialog {
    id: page

    property var answers: ({})
    property int massGrams: 0
    property real maxSpeedMs: 0

    onAccepted: {
        answers.massGrams = massGrams
        answers.maxSpeedMs = maxSpeedMs
        pageStack.push("OpsQuestionsPage.qml", { answers: answers })
    }

    canAccept: massGrams > 0 && maxSpeedMs > 0

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "UA information" }

            SectionHeader { text: "Unmanned aircraft" }

            TextField {
                id: massField
                width: parent.width
                inputMethodHints: Qt.ImhDigitsOnly
                label: "Maximum take-off mass (grams)"
                placeholderText: "e.g. 899"
                onTextChanged: massGrams = parseInt(text) || 0
                EnterKey.iconSource: "image://theme/icon-m-enter-next"
                EnterKey.onActivated: speedField.focus = true
            }

            TextField {
                id: speedField
                width: parent.width
                inputMethodHints: Qt.ImhDigitsOnly
                label: "Maximum speed (m/s)"
                placeholderText: "e.g. 16"
                onTextChanged: maxSpeedMs = parseFloat(text) || 0
                EnterKey.iconSource: "image://theme/icon-m-enter-accept"
                EnterKey.onActivated: page.accept()
            }

            Text {
                width: parent.width - 2 * Theme.paddingLarge
                x: Theme.paddingLarge
                wrapMode: Text.Wrap
                color: Theme.secondaryColor
                font.pixelSize: Theme.fontSizeExtraSmall
                text: "Use the worst-case values of the intended UA and operation."
            }
        }
    }
}
