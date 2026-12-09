import QtQuick 2.0
import Sailfish.Silica 1.0
import "../droneprofile.js" as DroneProfile

Page {
    id: page

    property var latestResult: null

    RemorseItem {
        id: clearRemorse
        anchors.verticalCenter: parent.verticalCenter
        width: parent.width
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingLarge
            PageHeader { title: "UAS Guide" }

            SectionHeader { text: "UAS operation categories" }

            // All buttons share the same fixed width, so the front page
            // lines up in a clean column regardless of the text length.
            Button {
                text: "Which category fits? (match)"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("MatchPage.qml")
            }

            Button {
                text: "New Open category check"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("UaInfoPage.qml")
            }

            Button {
                text: "SORA 2.5 analysis (Specific)"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("SoraOpPage.qml")
            }

            Button {
                text: "SAIL quick check (partial data)"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("SoraSailPage.qml")
            }

            Button {
                text: "Reliability without documents (FTB)"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("SoraFtbPage.qml")
            }

            Button {
                text: "Military UAS technical approval (MAA-NOR)"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("MuastaPage.qml")
            }

            Button {
                text: "New drone (clear shared data)"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: {
                    clearRemorse.execute("Clearing shared data", function () {
                        DroneProfile.clear()
                    })
                }
            }

            Button {
                text: "Previous assessments"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("HistoryPage.qml")
            }

            Button {
                text: "UA classes C0-C6"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("ClassesPage.qml")
            }

            Button {
                text: "About"
                width: parent.width - 2 * Theme.paddingLarge
                onClicked: pageStack.push("AboutPage.qml")
            }
        }
    }
}
