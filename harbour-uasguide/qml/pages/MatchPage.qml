import QtQuick 2.0
import Sailfish.Silica 1.0
import "../logic.js" as Logic
import "../category.js" as Category
import "../sora.js" as Sora
import "../droneprofile.js" as DroneProfile

// Category match (v0.2.9): enter the data you have and see which
// category fits best - Open A1/A2/A3, STS/PDRA, a SORA authorisation
// or the certified category - plus what it would take to move to a
// lighter one. Advisory only.
Page {
    id: page

    property var match: null
    property var qc: null
    property var matchData: null
    property int dpGen: -1

    // Combo indexes are set imperatively (not via a currentIndex binding,
    // which re-fires when the lazy ContextMenu is built and reverts the
    // user's choice). opTypeCombo/grbMethodCombo are re-synced from the
    // profile in onStatusChanged; the others start at 0 here.
    Component.onCompleted: {
        classCombo.currentIndex = 0
        opTypeCombo.currentIndex = 0
        groundCombo.currentIndex = 0
        airCombo.currentIndex = 0
        grbMethodCombo.currentIndex = 0
        recalc()
    }

    // Shared drone profile (v0.1-41): pull the data the other pages
    // have entered when this page opens; push this page's data back
    // when it closes. "New drone" clears the profile, so a missing key
    // means the field is emptied again.
    onStatusChanged: {
        if (status === PageStatus.Activating) {
            // Fields that are not part of the shared profile (class marking,
            // swarm, airspace) reset when "New drone" has cleared the profile.
            if (DroneProfile.GEN !== dpGen) {
                dpGen = DroneProfile.GEN
                classCombo.currentIndex = 0
                swarmSwitch.checked = false
                airCombo.currentIndex = 0
            }
            massField.text = (DroneProfile.has('massKg') && DroneProfile.get('massKg') > 0)
                             ? String(DroneProfile.get('massKg')) : ""
            speedField.text = (DroneProfile.has('speedMs') && DroneProfile.get('speedMs') > 0)
                              ? String(DroneProfile.get('speedMs')) : ""
            dimField.text = (DroneProfile.has('dimM') && DroneProfile.get('dimM') > 0)
                            ? String(DroneProfile.get('dimM')) : ""
            opTypeCombo.currentIndex = DroneProfile.has('opType') ? DroneProfile.get('opType') : 0
            heightSwitch.checked = DroneProfile.has('height120') ? DroneProfile.get('height120') : false
            assembliesSwitch.checked = DroneProfile.has('assemblies') ? DroneProfile.get('assemblies') : false
            dropSwitch.checked = DroneProfile.has('drop') ? DroneProfile.get('drop') : false
            dist30Switch.checked = DroneProfile.has('d30') ? DroneProfile.get('d30') : false
            lowSpeedSwitch.checked = DroneProfile.has('low') ? DroneProfile.get('low') : false
            stay150Switch.checked = DroneProfile.has('d150') ? DroneProfile.get('d150') : false
            controlledSwitch.checked = DroneProfile.has('controlled') ? DroneProfile.get('controlled') : false
            sparselySwitch.checked = DroneProfile.has('sparse') ? DroneProfile.get('sparse') : false
            within1kmSwitch.checked = DroneProfile.has('within1km') ? DroneProfile.get('within1km') : false
            hFgField.text = (DroneProfile.has('hFg') && DroneProfile.get('hFg') > 0)
                            ? String(DroneProfile.get('hFg')) : ""
            hCvField.text = (DroneProfile.has('hCv') && DroneProfile.get('hCv') > 0)
                            ? String(DroneProfile.get('hCv')) : ""
            sCvField.text = (DroneProfile.has('sCv') && DroneProfile.get('sCv') > 0)
                            ? String(DroneProfile.get('sCv')) : ""
            hAvField.text = (DroneProfile.has('hAv') && DroneProfile.get('hAv') > 0)
                            ? String(DroneProfile.get('hAv')) : ""
            grbMethodCombo.currentIndex = DroneProfile.has('grbMethod') ? DroneProfile.get('grbMethod') : 0
            groundCombo.currentIndex = DroneProfile.has('groundIdx') ? DroneProfile.get('groundIdx') + 1 : 0
            recalc()
        } else if (status === PageStatus.Deactivating) {
            var v
            v = parseNum(massField.text); if (v !== null && v > 0) DroneProfile.set('massKg', v)
            v = parseNum(speedField.text); if (v !== null && v > 0) DroneProfile.set('speedMs', v)
            v = parseNum(dimField.text); if (v !== null && v > 0) DroneProfile.set('dimM', v)
            DroneProfile.set('opType', opTypeCombo.currentIndex)
            DroneProfile.set('height120', heightSwitch.checked)
            DroneProfile.set('assemblies', assembliesSwitch.checked)
            DroneProfile.set('drop', dropSwitch.checked)
            DroneProfile.set('d30', dist30Switch.checked)
            DroneProfile.set('low', lowSpeedSwitch.checked)
            DroneProfile.set('d150', stay150Switch.checked)
            DroneProfile.set('controlled', controlledSwitch.checked)
            DroneProfile.set('sparse', sparselySwitch.checked)
            DroneProfile.set('within1km', within1kmSwitch.checked)
            v = parseNum(hFgField.text); if (v !== null && v > 0) DroneProfile.set('hFg', v)
            v = parseNum(hCvField.text); if (v !== null && v > 0) DroneProfile.set('hCv', v)
            v = parseNum(sCvField.text); if (v !== null && v > 0) DroneProfile.set('sCv', v)
            v = parseNum(hAvField.text); if (v !== null && v > 0) DroneProfile.set('hAv', v)
            DroneProfile.set('grbMethod', grbMethodCombo.currentIndex)
            if (grbMethodCombo.currentIndex === 1) {
                v = parseNum(sGrbField2.text)
                if (v !== null && v > 0) DroneProfile.set('sGrb', v)
            } else {
                v = parseNum(hCvField.text)
                if (v !== null && v > 0) DroneProfile.set('sGrb', v)
            }
            // groundIdx is written on every change (write-through, v0.2.32)
        }
    }

    function parseNum(s) {
        var v = parseFloat(String(s).replace(/,/g, '.'))
        return isNaN(v) ? null : v
    }

    function collect() {
        var opType = ['VLOS', 'EVLOS', 'BVLOS'][opTypeCombo.currentIndex]
        var massKg = parseNum(massField.text)
        return {
            massKg: massKg,
            speedMs: parseNum(speedField.text),
            vlos: opType === 'VLOS',
            bvlos: opType === 'BVLOS',
            maxHeightOk: heightSwitch.checked,
            overAssemblies: assembliesSwitch.checked,
            dropObjects: dropSwitch.checked,
            uninvolved30m: dist30Switch.checked,
            lowSpeed5ms: lowSpeedSwitch.checked,
            nearAssemblies150m: stay150Switch.checked,
            controlledArea: controlledSwitch.checked,
            sparselyPopulated: sparselySwitch.checked,
            within1km: within1kmSwitch.checked,
            swarm: swarmSwitch.checked,
            classC5: classCombo.currentIndex === 6,
            classC6: classCombo.currentIndex === 7,
            classMarked: classCombo.currentIndex >= 1 && classCombo.currentIndex <= 5,
            classIdx: classCombo.currentIndex,
            opType: opType,
            dimM: parseNum(dimField.text),
            hFg: parseNum(hFgField.text),
            hCv: parseNum(hCvField.text),
            sCv: parseNum(sCvField.text),
            hAv: parseNum(hAvField.text),
            grbMethodIdx: grbMethodCombo.currentIndex,
            sGrbCustom: parseNum(sGrbField2.text)
        }
    }

    function recalc() {
        var d = collect()
        matchData = d
        match = Category.matchCategory(d)
        // SORA estimate: needs the UAS numbers; ground/air may stay Unknown.
        qc = (d.massKg !== null && d.speedMs !== null)
             ? Sora.quickCheck({
                   dimM: d.dimM !== null ? d.dimM : 0.9,
                   speedMs: d.speedMs,
                   mtomG: Math.round(d.massKg * 1000),
                   opType: d.opType,
                   popIdx: groundCombo.currentIndex - 1,
                   airIdx: airCombo.currentIndex - 1,
                   m: { m1a: 'none', m1b: 'none', m1c: 'none', m2: 'none' },
                   strat: { vlosCrew: d.opType !== 'BVLOS', other: false }
               })
             : null
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Which category fits?" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Fill in what you have. The app shows the category your UAS and operation fit best - Open A1/A2/A3, Specific (STS/PDRA or a SORA authorisation) - and what it would take to move to a lighter category. Anything you cannot confirm counts as not confirmed, and missing data is listed at the bottom."
            }

            // ------------------------------------------------ UA

            SectionHeader { text: "Your UAS" }

            TextField {
                id: massField
                width: parent.width
                label: "Maximum take-off mass (kg)"
                placeholderText: "e.g. 0.9"
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                onTextChanged: page.recalc()
            }

            TextField {
                id: speedField
                width: parent.width
                label: "Maximum speed (m/s)"
                placeholderText: "e.g. 15"
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                onTextChanged: page.recalc()
            }

            TextField {
                id: dimField
                width: parent.width
                label: "Maximum dimension (m)"
                placeholderText: "e.g. 0.9 - used for the SORA estimate"
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                onTextChanged: page.recalc()
            }

            ComboBox {
                id: classCombo
                width: parent.width
                label: "Class marking"
                // No currentIndex binding: it re-fires when the lazy
                // ContextMenu is built and reverts the user's choice.
                menu: ContextMenu {
                    MenuItem { text: "Unknown / not relevant" }
                    MenuItem { text: "C0" }
                    MenuItem { text: "C1" }
                    MenuItem { text: "C2" }
                    MenuItem { text: "C3" }
                    MenuItem { text: "C4" }
                    MenuItem { text: "C5" }
                    MenuItem { text: "C6" }
                }
                onCurrentIndexChanged: page.recalc()
            }

            Repeater {
                model: page.match ? page.match.warnings : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.errorColor
                    text: modelData
                }
            }

            ComboBox {
                id: opTypeCombo
                width: parent.width
                label: "Type of operation"

                menu: ContextMenu {
                    MenuItem { text: "VLOS" }
                    MenuItem { text: "EVLOS (observer)" }
                    MenuItem { text: "BVLOS" }
                }
                onCurrentIndexChanged: page.recalc()
            }

            // ------------------------------------------------ operation

            SectionHeader { text: "Your operation" }

            TextSwitch {
                id: heightSwitch
                text: "Maximum height 120 m or less"
                description: "The Open category and STS are limited to 120 m (400 ft)"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: assembliesSwitch
                text: "Overflight of assemblies of people"
                description: "Tick only if you must fly over assemblies - this blocks the whole Open category"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: dropSwitch
                text: "Dropping objects during flight"
                description: "Dropping or disseminating objects requires the Specific category"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: dist30Switch
                text: "Can keep 30 m from uninvolved persons"
                description: "Lateral distance for A2 (a controlled ground area counts too)"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: lowSpeedSwitch
                text: "Can fly in low-speed mode (max 5 m/s)"
                description: "A2: reduces the distance to uninvolved persons to 5 m"
                onCheckedChanged: page.recalc()
            }

            Repeater {
                model: page.match ? page.match.speedWarnings : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.errorColor
                    text: modelData
                }
            }

            TextSwitch {
                id: stay150Switch
                text: "Can stay 150 m from built-up areas"
                description: "A3: 150 m from residential, commercial, industrial and recreational areas"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: controlledSwitch
                text: "Controlled ground area"
                description: "Only involved persons present - required for STS-01/STS-02"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: sparselySwitch
                text: "Sparsely populated environment"
                description: "Required for STS-02"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: within1kmSwitch
                text: "Within 1 km of the remote pilot"
                description: "STS-02: max 1 km (2 km with airspace observers)"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: swarmSwitch
                text: "Swarm: more than one UA at a time"
                description: "One pilot flying several UA together. Blocks Open, STS and PDRA (one UA per pilot); swarm operations need a Specific-category authorisation"
                onCheckedChanged: page.recalc()
            }

            // ------------------------------------------------ SORA estimate input

            SectionHeader { text: "Ground area and airspace (SORA estimate)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Leave either as Unknown to get a SAIL range instead of an exact SAIL. Only needed for the Specific-category estimate."
            }

            ComboBox {
                id: groundCombo
                width: parent.width
                label: "Operational area on the ground"

                menu: ContextMenu {
                    MenuItem { text: "Unknown / to be decided" }
                    MenuItem { text: "Controlled ground area" }
                    MenuItem { text: "< 5 people/km2 (remote)" }
                    MenuItem { text: "< 50 people/km2 (lightly populated)" }
                    MenuItem { text: "< 500 people/km2 (sparsely populated)" }
                    MenuItem { text: "< 5,000 people/km2 (suburban)" }
                    MenuItem { text: "< 50,000 people/km2 (metropolitan)" }
                    MenuItem { text: "> 50,000 people/km2 (assemblies)" }
                }
                // Write-through (v0.2.32): the ground band follows to every
                // page via the shared profile; "Unknown" clears the key.
                onCurrentIndexChanged: {
                    if (groundCombo.currentIndex > 0)
                        DroneProfile.set('groundIdx', groundCombo.currentIndex - 1)
                    else
                        DroneProfile.unset('groundIdx')
                    page.recalc()
                }
            }

            ComboBox {
                id: airCombo
                width: parent.width
                label: "Airspace environment"

                menu: ContextMenu {
                    MenuItem { text: "Unknown / to be decided" }
                    Repeater {
                        model: Sora.QC_AIR
                        MenuItem { text: modelData.label }
                    }
                }
                onCurrentIndexChanged: page.recalc()
            }

            SectionHeader { text: "Operational volume (SORA estimate)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Optional. These dimensions are shown in the operational volume diagram below. Leave them empty until you have planned the volume."
            }

            Grid {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                columns: 2
                spacing: Theme.paddingMedium

                TextField {
                    id: hFgField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "H_FGmax (m)"
                    placeholderText: "Height flight geography"
                    onTextChanged: page.recalc()
                }
                TextField {
                    id: hCvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "H_CVmax (m)"
                    placeholderText: "Height contingency volume"
                    onTextChanged: {
                        page.recalc()
                        if (grbMethodCombo.currentIndex === 0) {
                            var v = page.parseNum(text)
                            if (v !== null && v > 0)
                                sGrbField2.text = String(v)
                        }
                    }
                }
                TextField {
                    id: sCvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "S_CVmax (m)"
                    placeholderText: "Width contingency volume"
                    onTextChanged: page.recalc()
                }
                TextField {
                    id: hAvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "H_AV (m)"
                    placeholderText: "Height adjacent volume"
                    onTextChanged: page.recalc()
                }
            }

            ComboBox {
                id: grbMethodCombo
                width: parent.width
                label: "Ground risk buffer method (Annex E, Criterion #1)"

                menu: ContextMenu {
                    MenuItem { text: "1:1 principle (default): S_GRBmax = H_CVmax" }
                    MenuItem { text: "Custom width" }
                }
                onCurrentIndexChanged: {
                    page.recalc()
                    if (currentIndex === 0) {
                        var v = page.parseNum(hCvField.text)
                        if (v !== null && v > 0)
                            sGrbField2.text = String(v)
                    }
                }
            }

            TextField {
                id: sGrbField2
                width: parent.width
                visible: grbMethodCombo.currentIndex === 1
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                label: "Custom S_GRBmax (m)"
                placeholderText: "Width ground risk buffer"
                onTextChanged: page.recalc()
            }

            // ------------------------------------------------ result

            SectionHeader { text: "Closest category"; visible: page.match !== null }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.match !== null
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeHuge
                color: Theme.highlightColor
                text: page.match ? (page.match.verdict.status === 'unknown'
                        ? "Cannot conclude yet"
                        : page.match.verdict.label) : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.match !== null && page.match.verdict.status === 'unknown'
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.errorColor
                text: "Fill in the missing data at the bottom to get a definite verdict."
            }

            Repeater {
                model: page.match ? page.match.verdict.reasons : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.secondaryColor
                    text: modelData
                }
            }

            Button {
                text: "Technical requirements for the UA"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.match !== null
                onClicked: pageStack.push("MatchReqPage.qml",
                        { verdictId: page.match.verdict.id, matchData: page.matchData })
            }

            SectionHeader { text: "The category ladder"; visible: page.match !== null }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.match !== null
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Each category, lightest first. Tap one to see why it fits or what blocks it:"
            }

            Repeater {
                model: page.match ? page.match.rows : []
                Column {
                    id: catRow
                    width: parent.width
                    property bool expanded: false

                    BackgroundItem {
                        id: catHeader
                        width: parent.width
                        height: catLabel.implicitHeight + Theme.paddingMedium
                        Label {
                            id: catLabel
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            anchors.verticalCenter: parent.verticalCenter
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeSmall
                            color: catRow.expanded ? Theme.highlightColor : (catHeader.pressed ? Theme.secondaryHighlightColor : Theme.primaryColor)
                            text: (modelData.status === 'yes' ? '[FITS]  ' :
                                   modelData.status === 'unknown' ? '[?]  ' :
                                   modelData.status === 'fallback' ? '[FALLBACK]  ' : '[BLOCKED]  ') + modelData.label
                        }
                        onClicked: catRow.expanded = !catRow.expanded
                    }

                    Repeater {
                        model: modelData.reasons
                        Label {
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            visible: catRow.expanded
                            height: visible ? implicitHeight : 0
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeExtraSmall
                            color: Theme.secondaryColor
                            text: modelData
                        }
                    }
                    Repeater {
                        model: modelData.changes
                        Label {
                            x: Theme.paddingLarge
                            width: parent.width - 2 * Theme.paddingLarge
                            visible: catRow.expanded
                            height: visible ? implicitHeight : 0
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeExtraSmall
                            color: Theme.highlightColor
                            text: "To reach it: " + modelData
                        }
                    }
                }
            }

            SectionHeader {
                text: "Specific category: SORA estimate"
                visible: page.qc !== null && page.qc.error === ''
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && page.qc.ready
                font.pixelSize: Theme.fontSizeLarge
                color: Theme.highlightColor
                text: page.qc ? ("SAIL " + page.qc.sail) : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && !page.qc.ready
                font.pixelSize: Theme.fontSizeLarge
                color: Theme.highlightColor
                text: page.qc ? ("SAIL " + page.qc.range.min + " to " + page.qc.range.max) : ""
            }

            Repeater {
                model: page.qc !== null && page.qc.error === '' && page.qc.reach.length > 0 ? page.qc.reach : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "-> SAIL " + modelData.sail + ": " + modelData.label
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && page.qc.contain !== null
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                text: page.qc ? page.qc.contain.text : ""
            }

            // ------------------------------- operational volume diagram
            OpVolumeDiagram {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && page.qc.contain !== null
                speedMs: page.matchData && page.matchData.speedMs ? page.matchData.speedMs : 0
                hFg: page.matchData && page.matchData.hFg ? page.matchData.hFg : 0
                hCv: page.matchData && page.matchData.hCv ? page.matchData.hCv : 0
                sCv: page.matchData && page.matchData.sCv ? page.matchData.sCv : 0
                hAv: page.matchData && page.matchData.hAv ? page.matchData.hAv : 0
                sGrb: page.matchData
                      ? (page.matchData.grbMethodIdx === 1
                           ? (page.matchData.sGrbCustom ? page.matchData.sGrbCustom : 0)
                           : (page.matchData.hCv ? page.matchData.hCv : 0))
                      : 0
                sAv: page.qc && page.qc.contain ? page.qc.contain.adjacentKm * 1000 : 0
                compact: true
            }

            Button {
                text: "Refine this in the SAIL quick check"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.qc !== null && page.qc.error === ''
                onClicked: {
                    Sora.HANDOVER = { opTypeIdx: opTypeCombo.currentIndex,
                                      groundIdx: groundCombo.currentIndex,
                                      airIdx: airCombo.currentIndex }
                    pageStack.push("SoraSailPage.qml", {
                            dimM: page.matchData.dimM !== null ? page.matchData.dimM : 0.9,
                            massKg: page.matchData.massKg,
                            speedMs: page.matchData.speedMs })
                }
            }

            Button {
                text: "Start the full SORA wizard"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.qc !== null && page.qc.error === ''
                onClicked: {
                    Sora.HANDOVER = { opTypeIdx: opTypeCombo.currentIndex }
                    pageStack.push("SoraOpPage.qml", {
                            dimM: page.matchData.dimM !== null ? page.matchData.dimM : 0.9,
                            massKg: page.matchData.massKg,
                            speedMs: page.matchData.speedMs })
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error !== ''
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.errorColor
                text: page.qc ? page.qc.error : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error !== ''
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Outside SORA's scope this points to the certified category - a certified UA and operator are required."
            }

            SectionHeader {
                text: "Missing data"
                visible: page.match !== null && page.match.missing.length > 0
            }

            Repeater {
                model: page.match ? page.match.missing : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "- " + modelData
                }
            }

            Button {
                text: "Continue in the full check"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("UaInfoPage.qml")
            }
        }
    }
}
