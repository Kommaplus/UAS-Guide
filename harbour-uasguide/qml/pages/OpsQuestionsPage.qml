import QtQuick 2.0
import Sailfish.Silica 1.0
import "../logic.js" as Logic
import "../storage.js" as Storage

Dialog {
    id: page

    property var answers: ({})  // passed in from UaInfoPage, extended here

    onStatusChanged: {
        if (status === PageStatus.Activating) {
            // Nulstil alle kontakter til udgangspunktet ved hver ny aktivering
            vlosSwitch.checked = true
            heightSwitch.checked = true
            dropSwitch.checked = false
            assembliesSwitch.checked = false
            distance30Switch.checked = false
            lowSpeedSwitch.checked = false
            distance150Switch.checked = false
            bvlosSwitch.checked = false
            c5Switch.checked = false
            c6Switch.checked = false
            controlledSwitch.checked = false
            sparseSwitch.checked = false
            within1kmSwitch.checked = false
            answers.vlos = true
            answers.maxHeightOk = true
            answers.dropObjects = false
            answers.overAssemblies = false
            answers.uninvolved30m = false
            answers.lowSpeed5ms = false
            answers.nearAssemblies150m = false
            answers.bvlos = false
            answers.classC5 = false
            answers.classC6 = false
            answers.controlledArea = false
            answers.sparselyPopulated = false
            answers.within1km = false
        }
    }

    onAccepted: {
        var res = Logic.classify(answers)
        Storage.save(res.category, res.reasons)
        pageStack.replace("ResultPage.qml", { answers: answers, result: res })
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Operation questions" }

            SectionHeader { text: "How will you fly?" }

            TextSwitch {
                id: vlosSwitch
                text: "Operation is VLOS"
                description: "The remote pilot keeps the UA in unaided visual contact"
                checked: true
                onCheckedChanged: answers.vlos = checked
            }

            TextSwitch {
                id: heightSwitch
                text: "Operation stays at or below 120 m AGL"
                description: "400 ft above ground, the height limit of the Open category"
                checked: true
                onCheckedChanged: answers.maxHeightOk = checked
            }

            TextSwitch {
                id: dropSwitch
                text: "Objects will be dropped or disseminated"
                onCheckedChanged: answers.dropObjects = checked
            }

            SectionHeader { text: "Proximity to people" }

            TextSwitch {
                id: assembliesSwitch
                text: "Flight goes over assemblies of people"
                description: "Sports events, gatherings, crowds - never allowed in Open"
                onCheckedChanged: answers.overAssemblies = checked
            }

            TextSwitch {
                id: distance30Switch
                text: "Can keep 30 m lateral distance from uninvolved persons"
                description: "Needed for subcategory A2 (5 m in low-speed mode)"
                onCheckedChanged: answers.uninvolved30m = checked
            }

            TextSwitch {
                id: lowSpeedSwitch
                text: "Can fly in low-speed mode (<= 5 m/s)"
                description: "Reduces the A2 distance to 5 m"
                onCheckedChanged: answers.lowSpeed5ms = checked
            }

            TextSwitch {
                id: distance150Switch
                text: "Can stay 150 m from assemblies and built-up areas"
                description: "Residential, commercial, industrial, recreational areas - needed for A3"
                onCheckedChanged: answers.nearAssemblies150m = checked
            }

            SectionHeader { text: "Visibility" }

            TextSwitch {
                id: bvlosSwitch
                text: "Operation requires BVLOS"
                description: "Beyond visual line of sight sends the operation to the Specific category"
                onCheckedChanged: answers.bvlos = checked
            }

            SectionHeader { text: "Specific category - STS standard scenarios" }

            TextSwitch {
                id: c5Switch
                text: "UA is C5 class-marked"
                description: "Class marking per Del. Reg. (EU) 2019/945 - required for STS-01"
                onCheckedChanged: answers.classC5 = checked
            }

            TextSwitch {
                id: c6Switch
                text: "UA is C6 class-marked"
                description: "Required for STS-02"
                onCheckedChanged: answers.classC6 = checked
            }

            TextSwitch {
                id: controlledSwitch
                text: "Flight over a controlled ground area"
                description: "Only involved persons present; area cordoned and controlled - required for both STS"
                onCheckedChanged: answers.controlledArea = checked
            }

            TextSwitch {
                id: sparseSwitch
                text: "Sparsely populated environment"
                description: "Required for STS-02"
                onCheckedChanged: answers.sparselyPopulated = checked
            }

            TextSwitch {
                id: within1kmSwitch
                text: "UA stays within 1 km of the remote pilot"
                description: "2 km is allowed with airspace observers - STS-02"
                onCheckedChanged: answers.within1km = checked
            }
        }
    }
}
