import QtQuick 2.0
import Sailfish.Silica 1.0
import "../muasta.js" as Muasta
import "../droneprofile.js" as DroneProfile

// Military UAS Technical Approval (v0.2.8): prepare the data for the
// MAA-NOR Form MUASTA (FMA-MAL-30441 ver 3.00). The page collects the
// UAV characteristics (incl. computed kinetic energy and unit
// conversions), shows which documentation blocks 5.19-5.25 apply to the
// selected category, and generates the form data as one text.
// Advisory only: the form itself is completed in the editable PDF.
Page {
    id: page

    property string category: 'Open A1'
    property int dpGen: -1

    // Shared drone profile (v0.1-41): pull the data the other pages have
    // entered when this page opens; push this page's data back on close.
    // "New drone" empties the profile and bumps GEN: everything that is
    // not shared (organisation, serials, winds, temperatures ...) is
    // reset here too.
    onStatusChanged: {
        if (status === PageStatus.Activating) {
            if (DroneProfile.GEN !== dpGen) {
                dpGen = DroneProfile.GEN
                orgReg.text = ""; orgName.text = ""; orgOfficer.text = ""
                pocName.text = ""; pocTel.text = ""; pocEmail.text = ""
                serials.text = ""
                catCombo.currentIndex = 0
                hwField.text = ""; swField.text = ""
                cruiseField.text = ""
                rangeField.text = ""; altField.text = ""
                enduranceField.text = ""; glideField.text = ""
                commRangeField.text = ""; commBandField.text = ""
                envField.text = ""; airspaceField.text = ""
                tMinField.text = ""; tMaxField.text = ""; precipField.text = ""
                whFlight.text = ""; whLaunch.text = ""; whRecovery.text = ""
                wcFlight.text = ""; wcLaunch.text = ""; wcRecovery.text = ""
                wgFlight.text = ""; wgLaunch.text = ""; wgRecovery.text = ""
                docRefsField.text = ""; remarksField.text = ""
                dateField.text = ""; applicantField.text = ""
            }
            manufacturer.text = (DroneProfile.has('manufacturer') && DroneProfile.get('manufacturer') !== "")
                                ? DroneProfile.get('manufacturer') : ""
            model.text = (DroneProfile.has('model') && DroneProfile.get('model') !== "")
                         ? DroneProfile.get('model') : ""
            if (DroneProfile.has('uaType'))
                typeCombo.currentIndex = (DroneProfile.get('uaType') === 4 ||
                                          DroneProfile.get('uaType') === 5) ? 4 : DroneProfile.get('uaType')
            else
                typeCombo.currentIndex = 2
            dimField.text = (DroneProfile.has('dimM') && DroneProfile.get('dimM') > 0)
                            ? String(DroneProfile.get('dimM')) : ""
            mtomField.text = (DroneProfile.has('massKg') && DroneProfile.get('massKg') > 0)
                             ? String(DroneProfile.get('massKg')) : ""
            vmaxField.text = (DroneProfile.has('speedMs') && DroneProfile.get('speedMs') > 0)
                             ? String(DroneProfile.get('speedMs')) : ""
        } else if (status === PageStatus.Deactivating) {
            if (manufacturer.text !== "") DroneProfile.set('manufacturer', manufacturer.text)
            if (model.text !== "") DroneProfile.set('model', model.text)
            if (typeCombo.currentIndex >= 0)
                DroneProfile.set('uaType', typeCombo.currentIndex === 4 ? 5 : typeCombo.currentIndex)
            if (parseNum(dimField.text) > 0) DroneProfile.set('dimM', parseNum(dimField.text))
            if (parseNum(mtomField.text) > 0) DroneProfile.set('massKg', parseNum(mtomField.text))
            if (parseNum(vmaxField.text) > 0) DroneProfile.set('speedMs', parseNum(vmaxField.text))
        }
    }

    function parseNum(s) {
        var v = parseFloat(String(s).replace(/,/g, '.'))
        return isNaN(v) ? 0 : v
    }

    function collect() {
        return {
            orgReg: orgReg.text, orgName: orgName.text,
            orgOfficer: orgOfficer.text,
            pocName: pocName.text, pocTel: pocTel.text, pocEmail: pocEmail.text,
            manufacturer: manufacturer.text, model: model.text,
            uavType: Muasta.MUASTA_UAV_TYPES[typeCombo.currentIndex],
            category: Muasta.MUASTA_CATEGORIES[catCombo.currentIndex],
            serials: serials.text,
            dimM: parseNum(dimField.text), mtomKg: parseNum(mtomField.text),
            hw: hwField.text, sw: swField.text,
            cruiseMs: parseNum(cruiseField.text), vmaxMs: parseNum(vmaxField.text),
            rangeM: parseNum(rangeField.text), altM: parseNum(altField.text),
            enduranceH: parseNum(enduranceField.text), glide: glideField.text,
            commRangeM: parseNum(commRangeField.text), commBand: commBandField.text,
            env: envField.text, airspace: airspaceField.text,
            tMin: tMinField.text, tMax: tMaxField.text,
            precip: parseNum(precipField.text),
            windHead: [parseNum(whFlight.text), parseNum(whLaunch.text), parseNum(whRecovery.text)],
            windCross: [parseNum(wcFlight.text), parseNum(wcLaunch.text), parseNum(wcRecovery.text)],
            windGusts: [parseNum(wgFlight.text), parseNum(wgLaunch.text), parseNum(wgRecovery.text)],
            docRefs: docRefsField.text,
            remarks: remarksField.text,
            date: dateField.text, applicant: applicantField.text
        }
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Military UAS technical approval" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Prepare the data for MAA-NOR Form MUASTA (FMA-MAL-30441 ver 3.00), the Norwegian Military Airworthiness Authority's technical approval certificate for a military UAS. Fill in what you know, check which documentation applies, then generate the form data as one text to type into the editable PDF. The form must be submitted as an editable PDF, and a separate operational approval is always required to operate the UAS."
            }

            // ------------------------------------------------ organisation

            SectionHeader { text: "1. Applicant organisation" }

            TextField { id: orgReg; width: parent.width; placeholderText: "Registration number (provided by MAA-NOR)" }
            TextField { id: orgName; width: parent.width; placeholderText: "Organisation name" }
            TextField { id: orgOfficer; width: parent.width; placeholderText: "Accountable officer/person" }
            TextField { id: pocName; width: parent.width; placeholderText: "Point of contact - name" }
            TextField { id: pocTel; width: parent.width; placeholderText: "Point of contact - telephone"; inputMethodHints: Qt.ImhDigitsOnly }
            TextField { id: pocEmail; width: parent.width; placeholderText: "Point of contact - email"; inputMethodHints: Qt.ImhEmailCharactersOnly }

            // ------------------------------------------------ UAS data

            SectionHeader { text: "2. UAS data" }

            TextField { id: manufacturer; width: parent.width; placeholderText: "Manufacturer" }
            TextField { id: model; width: parent.width; placeholderText: "Model" }

            ComboBox {
                id: typeCombo
                width: parent.width
                label: "Type of UAV"
                currentIndex: 2
                menu: ContextMenu {
                    Repeater {
                        model: Muasta.MUASTA_UAV_TYPES
                        MenuItem { text: modelData }
                    }
                }
            }

            ComboBox {
                id: catCombo
                width: parent.width
                label: "UAV category (BLF Annex 6)"
                currentIndex: 0
                menu: ContextMenu {
                    Repeater {
                        model: Muasta.MUASTA_CATEGORIES
                        MenuItem { text: modelData }
                    }
                }
                onCurrentIndexChanged: page.category = Muasta.MUASTA_CATEGORIES[currentIndex]
            }

            TextField { id: serials; width: parent.width; placeholderText: "Serial number(s) / registration mark (S1 and S2 only)" }

            // ------------------------------------------------ characteristics

            SectionHeader { text: "5. UAV characteristics" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Physical characteristics"
            }

            /* The label above each field carries the unit, so the unit stays
               visible after a value is typed (the placeholder disappears). */
            TextField { id: dimField; width: parent.width; label: "5.1 Max characteristic dimension (m)"; placeholderText: "e.g. 0.9"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: mtomField; width: parent.width; label: "5.2 Maximum take-off mass (kg)"; placeholderText: "e.g. 3.5"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: hwField; width: parent.width; placeholderText: "5.3 HW configuration (part number/version)" }
            TextField { id: swField; width: parent.width; placeholderText: "5.4 SW configuration (control SW version)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Flight envelope / performance"
            }

            TextField { id: cruiseField; width: parent.width; label: "5.5 Cruise airspeed (m/s)"; placeholderText: "e.g. 15"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: vmaxField; width: parent.width; label: "5.6 Maximum airspeed (m/s)"; placeholderText: "e.g. 20"; inputMethodHints: Qt.ImhFormattedNumbersOnly }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.parseNum(vmaxField.text) > 0 && page.parseNum(mtomField.text) > 0
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                text: "5.11 Maximum kinetic energy: " +
                      Muasta.round1(Muasta.kineticEnergyJ(page.parseNum(mtomField.text), page.parseNum(vmaxField.text))) +
                      " J  (E = 1/2 x mass x speed squared)"
            }

            TextField { id: rangeField; width: parent.width; label: "5.7 Maximum range (m)"; placeholderText: "e.g. 4000"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: altField; width: parent.width; label: "5.8 Maximum altitude (m)"; placeholderText: "e.g. 120"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: enduranceField; width: parent.width; label: "5.9 Maximum endurance (hrs)"; placeholderText: "e.g. 0.5"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: glideField; width: parent.width; label: "5.10 Glide ratio (L/D)"; placeholderText: "e.g. 7" }
            TextField { id: commRangeField; width: parent.width; label: "5.12 Communication maximum range (m)"; placeholderText: "e.g. 2000"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            TextField { id: commBandField; width: parent.width; placeholderText: "5.13 Communication frequency band, e.g. 2.4 GHz" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Limitations"
            }

            TextField { id: envField; width: parent.width; placeholderText: "5.14 Operating environment (flight test / operational / other)" }
            TextField { id: airspaceField; width: parent.width; placeholderText: "5.15 Airspace (danger area / civilian / other)" }

            Row {
                width: parent.width
                spacing: Theme.paddingSmall
                TextField { id: tMinField; width: parent.width / 2 - Theme.paddingSmall; label: "5.16 Min. temp (\u00B0C)"; placeholderText: "e.g. -10"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: tMaxField; width: parent.width / 2 - Theme.paddingSmall; label: "5.16 Max. temp (\u00B0C)"; placeholderText: "e.g. 40"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            }

            TextField { id: precipField; width: parent.width; label: "5.17 Max. precipitation (mm/hr)"; placeholderText: "e.g. 4"; inputMethodHints: Qt.ImhFormattedNumbersOnly }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "5.18 Wind limitations (m/s) - fill in all three scenarios for all three wind types"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.highlightColor
                text: "Headwind"
            }
            Row {
                width: parent.width
                spacing: Theme.paddingSmall
                TextField { id: whFlight; width: parent.width / 3 - Theme.paddingSmall; label: "Flight (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: whLaunch; width: parent.width / 3 - Theme.paddingSmall; label: "Launch (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: whRecovery; width: parent.width / 3 - Theme.paddingSmall; label: "Recovery (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            }
            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.highlightColor
                text: "Crosswind"
            }
            Row {
                width: parent.width
                spacing: Theme.paddingSmall
                TextField { id: wcFlight; width: parent.width / 3 - Theme.paddingSmall; label: "Flight (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: wcLaunch; width: parent.width / 3 - Theme.paddingSmall; label: "Launch (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: wcRecovery; width: parent.width / 3 - Theme.paddingSmall; label: "Recovery (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            }
            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.highlightColor
                text: "Gusts"
            }
            Row {
                width: parent.width
                spacing: Theme.paddingSmall
                TextField { id: wgFlight; width: parent.width / 3 - Theme.paddingSmall; label: "Flight (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: wgLaunch; width: parent.width / 3 - Theme.paddingSmall; label: "Launch (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
                TextField { id: wgRecovery; width: parent.width / 3 - Theme.paddingSmall; label: "Recovery (m/s)"; inputMethodHints: Qt.ImhFormattedNumbersOnly }
            }

            // ------------------------------------------------ documentation

            SectionHeader { text: "Documentation (5.19-5.25)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "For " + page.category + " the following blocks apply. Tick each document once you have it - MAA-NOR wants the reference and a copy attached to the application:"
            }

            Repeater {
                model: Muasta.MUASTA_DOC
                Column {
                    width: parent.width
                    visible: modelData.always || Muasta.docApplies(modelData.block, page.category)
                    TextSwitch {
                        width: parent.width
                        text: modelData.block + " " + modelData.label
                        description: modelData.detail
                    }
                }
            }

            TextField { id: docRefsField; width: parent.width; placeholderText: "Document references and revisions (5.19-5.22)" }

            // ------------------------------------------------ remarks + statement

            SectionHeader { text: "6. Remarks and 7. Statement" }

            TextField { id: remarksField; width: parent.width; placeholderText: "Applicant remarks (n/a if none)" }
            TextField { id: dateField; width: parent.width; placeholderText: "Date of application" }
            TextField { id: applicantField; width: parent.width; placeholderText: "Name and position of the applicant" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "7. Applicant statement (included in the generated text): the information is correct to the applicant's knowledge, and any referenced documentation can be presented on request from the MAA-NOR. The application is submitted via DocuLive - do not sign the form itself."
            }

            Button {
                text: "Generate form data"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("ReportPage.qml",
                    { reportText: Muasta.muastaText(page.collect()) })
            }
        }
    }
}
