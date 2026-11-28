import QtQuick 2.0
import Sailfish.Silica 1.0

Dialog {
    id: page

    property var answers: ({})
    property int massGrams: 0
    property real maxSpeedMs: 0

    // Bemærk: Formålet er, at UA-oplysningerne (vægt/hastighed) skal
    // huskes på tværs af check - PageStack genbruger denne side-forekomst,
    // så tekstfelterne bevarer automatisk deres indhold.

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

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                text: "Maximum take-off mass (grams)"
                color: Theme.highlightColor
            }

            TextField {
                id: massField
                width: parent.width
                inputMethodHints: Qt.ImhDigitsOnly
                placeholderText: "e.g. 899"
                onTextChanged: massGrams = parseInt(text) || 0
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                text: "Maximum speed (m/s)"
                color: Theme.highlightColor
            }

            TextField {
                id: speedField
                width: parent.width
                inputMethodHints: Qt.ImhDigitsOnly
                placeholderText: "e.g. 16"
                onTextChanged: maxSpeedMs = parseFloat(text) || 0
            }

            Text {
                width: parent.width - 2 * Theme.paddingLarge
                x: Theme.paddingLarge
                wrapMode: Text.Wrap
                color: Theme.secondaryColor
                font.pixelSize: Theme.fontSizeExtraSmall
                text: "Use the worst-case values of the intended UA and operation. Speed: enter the UA maximum speed - not the speed limit you plan to fly with. Exception: a C5 UA with a selectable speed limit may enter the configured limit (e.g. 4 m/s for STS-01), because the class marking guarantees it. Mass: include payload, batteries and any fixed equipment."
            }
        }
    }
}
