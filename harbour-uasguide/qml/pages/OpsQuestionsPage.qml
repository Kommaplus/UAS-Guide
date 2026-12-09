import QtQuick 2.0
import Sailfish.Silica 1.0
import "../logic.js" as Logic
import "../storage.js" as Storage
import "../droneprofile.js" as DroneProfile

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
            // Træk derefter den fælles drone-profil ind, hvor der er data
            if (DroneProfile.has('opType')) {
                bvlosSwitch.checked = DroneProfile.get('opType') === 2
                vlosSwitch.checked = DroneProfile.get('opType') !== 2
            }
            if (DroneProfile.has('height120')) heightSwitch.checked = DroneProfile.get('height120')
            if (DroneProfile.has('drop')) dropSwitch.checked = DroneProfile.get('drop')
            if (DroneProfile.has('assemblies')) assembliesSwitch.checked = DroneProfile.get('assemblies')
            if (DroneProfile.has('d30')) distance30Switch.checked = DroneProfile.get('d30')
            if (DroneProfile.has('low')) lowSpeedSwitch.checked = DroneProfile.get('low')
            if (DroneProfile.has('d150')) distance150Switch.checked = DroneProfile.get('d150')
            if (DroneProfile.has('controlled')) controlledSwitch.checked = DroneProfile.get('controlled')
            if (DroneProfile.has('sparse')) sparseSwitch.checked = DroneProfile.get('sparse')
            if (DroneProfile.has('within1km')) within1kmSwitch.checked = DroneProfile.get('within1km')
            answers.vlos = vlosSwitch.checked
            answers.maxHeightOk = heightSwitch.checked
            answers.dropObjects = dropSwitch.checked
            answers.overAssemblies = assembliesSwitch.checked
            answers.uninvolved30m = distance30Switch.checked
            answers.lowSpeed5ms = lowSpeedSwitch.checked
            answers.nearAssemblies150m = distance150Switch.checked
            answers.bvlos = bvlosSwitch.checked
            answers.classC5 = c5Switch.checked
            answers.classC6 = c6Switch.checked
            answers.controlledArea = controlledSwitch.checked
            answers.sparselyPopulated = sparseSwitch.checked
            answers.within1km = within1kmSwitch.checked
        } else if (status === PageStatus.Deactivating) {
            // Gem svarene i den fælles drone-profil
            DroneProfile.set('opType', bvlosSwitch.checked ? 2 : (vlosSwitch.checked ? 0 : 1))
            DroneProfile.set('height120', heightSwitch.checked)
            DroneProfile.set('drop', dropSwitch.checked)
            DroneProfile.set('assemblies', assembliesSwitch.checked)
            DroneProfile.set('d30', distance30Switch.checked)
            DroneProfile.set('low', lowSpeedSwitch.checked)
            DroneProfile.set('d150', distance150Switch.checked)
            DroneProfile.set('controlled', controlledSwitch.checked)
            DroneProfile.set('sparse', sparseSwitch.checked)
            DroneProfile.set('within1km', within1kmSwitch.checked)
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
