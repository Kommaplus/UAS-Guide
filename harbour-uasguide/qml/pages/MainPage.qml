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
            width: parent.width - 6 * Theme.paddingLarge
            x: 3 * Theme.paddingLarge
            spacing: Theme.paddingLarge
            PageHeader { title: "UAS Guide" }

            // Small hovering drone with spinning rotors
            Item {
                width: parent.width
                height: 70

                Item {
                    id: drone
                    width: 180
                    height: 70
                    anchors.horizontalCenter: parent.horizontalCenter

                    // Gentle up-and-down hover
                    SequentialAnimation on y {
                        loops: Animation.Infinite
                        NumberAnimation { from: 0; to: 8; duration: 1400; easing.type: Easing.InOutSine }
                        NumberAnimation { from: 8; to: 0; duration: 1400; easing.type: Easing.InOutSine }
                    }

                    // Body
                    Rectangle {
                        anchors.centerIn: parent
                        width: 44; height: 22; radius: 8
                        color: Theme.highlightBackgroundColor
                    }
                    // Camera gimbal
                    Rectangle {
                        anchors.horizontalCenter: parent.horizontalCenter
                        anchors.bottom: parent.bottom
                        width: 12; height: 10; radius: 3
                        color: Theme.secondaryHighlightColor
                    }
                    // Arms
                    Rectangle { x: 48; y: 14; width: 84; height: 5; radius: 2; color: Theme.highlightDimmerColor }
                    // Rotor hubs
                    Rectangle { x: 50; y: 12; width: 8; height: 8; radius: 4; color: Theme.secondaryHighlightColor }
                    Rectangle { x: 122; y: 12; width: 8; height: 8; radius: 4; color: Theme.secondaryHighlightColor }
                    // Propellers: horizontal blur discs, flickering to suggest spin
                    Rectangle {
                        x: 37; y: 6; width: 34; height: 7; radius: 3
                        color: Theme.primaryColor
                        SequentialAnimation on opacity {
                            loops: Animation.Infinite
                            NumberAnimation { from: 1.0; to: 0.45; duration: 160; easing.type: Easing.InOutSine }
                            NumberAnimation { from: 0.45; to: 1.0; duration: 160; easing.type: Easing.InOutSine }
                        }
                    }
                    Rectangle {
                        x: 109; y: 6; width: 34; height: 7; radius: 3
                        color: Theme.primaryColor
                        SequentialAnimation on opacity {
                            loops: Animation.Infinite
                            NumberAnimation { from: 0.45; to: 1.0; duration: 160; easing.type: Easing.InOutSine }
                            NumberAnimation { from: 1.0; to: 0.45; duration: 160; easing.type: Easing.InOutSine }
                        }
                    }
                }
            }

            SectionHeader { text: "UAS operation categories" }

            // All buttons share the same fixed width, so the front page
            // lines up in a clean column regardless of the text length.
            Button {
                text: "Which category fits? (match)"
                width: parent.width
                onClicked: pageStack.push("MatchPage.qml")
            }

            Button {
                text: "New Open category check"
                width: parent.width
                onClicked: pageStack.push("UaInfoPage.qml")
            }

            Button {
                text: "SORA 2.5 analysis (Specific)"
                width: parent.width
                onClicked: pageStack.push("SoraOpPage.qml")
            }

            Button {
                text: "SAIL quick check (partial data)"
                width: parent.width
                onClicked: pageStack.push("SoraSailPage.qml")
            }

            Button {
                text: "Reliability without documents (FTB)"
                width: parent.width
                onClicked: pageStack.push("SoraFtbPage.qml")
            }

            Button {
                text: "Test plan (SORA + classes)"
                width: parent.width
                onClicked: pageStack.push("TestPlanPage.qml")
            }

            Button {
                text: "Military UAS technical approval (MAA-NOR)"
                width: parent.width
                onClicked: pageStack.push("MuastaPage.qml")
            }

            Button {
                text: "New drone (clear shared data)"
                width: parent.width
                onClicked: {
                    clearRemorse.execute("Clearing shared data", function () {
                        DroneProfile.clear()
                    })
                }
            }

            Button {
                text: "Previous assessments"
                width: parent.width
                onClicked: pageStack.push("HistoryPage.qml")
            }

            Button {
                text: "UA classes C0-C6"
                width: parent.width
                onClicked: pageStack.push("ClassesPage.qml")
            }

            Button {
                text: "Technical requirements for the UA"
                width: parent.width
                onClicked: pageStack.push("UaReqPage.qml")
            }

            Button {
                text: "About"
                width: parent.width
                onClicked: pageStack.push("AboutPage.qml")
            }
        }
    }
}
