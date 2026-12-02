import QtQuick 2.0
import Sailfish.Silica 1.0

Page {
    id: page

    property var latestResult: null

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

            Button {
                text: "Which category fits? (match)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("MatchPage.qml")
            }

            Button {
                text: "New Open category check"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("UaInfoPage.qml")
            }

            Button {
                text: "SORA 2.5 analysis (Specific)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("SoraOpPage.qml")
            }

            Button {
                text: "SAIL quick check (partial data)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("SoraSailPage.qml")
            }

            Button {
                text: "Reliability without documents (FTB)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("SoraFtbPage.qml")
            }

            Button {
                text: "Military UAS technical approval (MAA-NOR)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("MuastaPage.qml")
            }

            Button {
                text: "Previous assessments"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("HistoryPage.qml")
            }

            Button {
                text: "UA classes C0-C6"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("ClassesPage.qml")
            }

            Button {
                text: "About"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("AboutPage.qml")
            }
        }
    }
}

