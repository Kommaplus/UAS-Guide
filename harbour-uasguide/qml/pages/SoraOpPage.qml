import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora
import "../droneprofile.js" as DroneProfile

// SORA 2.5 Step #1 - Documentation of the proposed operation.
// Collects the data of the UAS and operation (Annex A, A.2 section 0 and 1).
Dialog {
    // Locale-tolerant number parsing: Sailfish keyboards in da_DK offer a
    // decimal comma, but parseFloat("1,1") === 1. Accept both , and .
    function parseNum(s) {
        var v = parseFloat(String(s).replace(/,/g, '.'))
        return isNaN(v) ? 0 : v
    }
    id: page

    property var answers: ({})
    property string operatorName: ""
    property string manufacturer: ""
    property string model: ""
    property int configIdx: 2
    property int opTypeIdx: 0
    property int propulsionIdx: 0
    property real dimM: 0
    property real massKg: 0
    property real speedMs: 0
    property real hFg: 0
    property real hCv: 0
    property real sCv: 0
    property real sGrb: 0
    property real hAv: 0
    property real sAv: 0
    property int grbMethodIdx: 0
    property string desc: ""
    property string scvNote: ""
    property real reactionSec: 1
    property int dpGen: -1

    // Annex A key for the UA configuration (used by the S_CV/GRB estimates)
    function configKey() {
        return ['airplane','rotor','rotor','hybrid','other','other'][configIdx]
    }

    // Recompute S_GRBmax automatically for the selected method (Annex A A.5.2.4)
    function updateGrb() {
        if (hCv <= 0)
            return
        if (grbMethodIdx === 0)
            sGrbField.text = String(Sora.estimateGrb('1to1', hCv, speedMs).value)
        else if (grbMethodIdx === 1 && speedMs > 0)
            sGrbField.text = String(Sora.estimateGrb('ballistic', hCv, speedMs).value)
    }

    // Live S_CVmax estimate (Annex A A.5.2.3): updates when V0, configuration
    // or reaction time change
    function scvEstimate() {
        return Sora.estimateScv(configKey(), speedMs, reactionSec > 0 ? reactionSec : 1)
    }

    // Fields persist across checks (PageStack reuses this page instance),
    // so a half-finished analysis can be picked up again.

    // Prefill from the match page (v0.2.26): the entered UA data fills the
    // fields. Left at 0 when the page is opened from the main menu. The
    // operation type arrives through the shared Sora.HANDOVER object
    // (v0.2.29) instead of a push argument.
    // The shared drone profile (v0.1-41) wins over the push arguments:
    // data entered on any other page appears here too.
    Component.onCompleted: {
        // "New drone" emptied the profile: reset everything this page
        // keeps for itself (propulsion, switches, description).
        if (DroneProfile.GEN !== dpGen) {
            dpGen = DroneProfile.GEN
            tetheredSwitch.checked = false
            multiUaSwitch.checked = false
            dangerousSwitch.checked = false
            propulsionIdx = 0
            descArea.text = ""
        }
        if (dimM > 0)
            dimField.text = String(dimM)
        if (massKg > 0)
            massField.text = String(massKg)
        if (speedMs > 0)
            speedField.text = String(speedMs)
        var h = Sora.HANDOVER
        if (h !== null && h.opTypeIdx > 0)
            opTypeIdx = h.opTypeIdx
        // The shared drone profile wins over the push arguments, and a
        // missing key (after "New drone") clears the field.
        operatorField.text = (DroneProfile.has('operatorName') && DroneProfile.get('operatorName') !== "")
                             ? DroneProfile.get('operatorName') : ""
        manufacturerField.text = (DroneProfile.has('manufacturer') && DroneProfile.get('manufacturer') !== "")
                                 ? DroneProfile.get('manufacturer') : ""
        modelField.text = (DroneProfile.has('model') && DroneProfile.get('model') !== "")
                          ? DroneProfile.get('model') : ""
        configIdx = DroneProfile.has('uaType') ? DroneProfile.get('uaType') : 2
        if (DroneProfile.has('dimM') && DroneProfile.get('dimM') > 0)
            dimField.text = String(DroneProfile.get('dimM'))
        if (DroneProfile.has('massKg') && DroneProfile.get('massKg') > 0)
            massField.text = String(DroneProfile.get('massKg'))
        if (DroneProfile.has('speedMs') && DroneProfile.get('speedMs') > 0)
            speedField.text = String(DroneProfile.get('speedMs'))
        opTypeIdx = DroneProfile.has('opType') ? DroneProfile.get('opType') : 0
        hFgField.text = (DroneProfile.has('hFg') && DroneProfile.get('hFg') > 0)
                        ? String(DroneProfile.get('hFg')) : ""
        hCvField.text = (DroneProfile.has('hCv') && DroneProfile.get('hCv') > 0)
                        ? String(DroneProfile.get('hCv')) : ""
        sCvField.text = (DroneProfile.has('sCv') && DroneProfile.get('sCv') > 0)
                        ? String(DroneProfile.get('sCv')) : ""
        hAvField.text = (DroneProfile.has('hAv') && DroneProfile.get('hAv') > 0)
                        ? String(DroneProfile.get('hAv')) : ""
        grbMethodIdx = DroneProfile.has('grbMethod') ? DroneProfile.get('grbMethod') : 0
        grbMethodCombo.currentIndex = grbMethodIdx
        sGrbField.text = (DroneProfile.has('sGrb') && DroneProfile.get('sGrb') > 0)
                         ? String(DroneProfile.get('sGrb')) : ""
        sAvField.text = ""
        // Prefill may have loaded H_CVmax/V0 from the profile: apply the
        // selected GRB method to them right away
        page.updateGrb()
    }

    // Push this page's data into the shared drone profile on the way out.
    onStatusChanged: {
        if (status === PageStatus.Deactivating) {
            if (operatorName !== "") DroneProfile.set('operatorName', operatorName)
            if (manufacturer !== "") DroneProfile.set('manufacturer', manufacturer)
            if (model !== "") DroneProfile.set('model', model)
            DroneProfile.set('uaType', configIdx)
            if (dimM > 0) DroneProfile.set('dimM', dimM)
            if (massKg > 0) DroneProfile.set('massKg', massKg)
            if (speedMs > 0) DroneProfile.set('speedMs', speedMs)
            DroneProfile.set('opType', opTypeIdx)
            if (hFg > 0) DroneProfile.set('hFg', hFg)
            if (hCv > 0) DroneProfile.set('hCv', hCv)
            if (sCv > 0) DroneProfile.set('sCv', sCv)
            if (hAv > 0) DroneProfile.set('hAv', hAv)
            if (sGrb > 0) DroneProfile.set('sGrb', sGrb)
            DroneProfile.set('grbMethod', grbMethodIdx)
        }
    }

    onAccepted: {
        var configs = ['Conventional airplane', 'Helicopter', 'Multirotor',
                       'Hybrid/VTOL', 'Lighter than air', 'Other']
        var opTypes = ['VLOS', 'EVLOS', 'BVLOS']
        var propulsions = ['Electric', 'Combustion', 'Hybrid', 'Other']
        answers.operator = operatorName
        answers.manufacturer = manufacturer
        answers.model = model
        answers.config = configs[configIdx]
        answers.opType = opTypes[opTypeIdx]
        answers.propulsion = propulsions[propulsionIdx]
        answers.dimM = dimM
        answers.mtomKg = massKg
        answers.mtomG = Math.round(massKg * 1000)
        answers.speedMs = speedMs
        answers.hFg = hFg
        answers.hCv = hCv
        answers.sCv = sCv
        answers.sGrb = sGrb
        answers.hAv = hAv
        answers.sAv = sAv
        answers.grbMethod = grbMethodIdx === 0 ? '1to1' : (grbMethodIdx === 1 ? 'ballistic' : 'custom')
        answers.desc = desc
        pageStack.push("SoraGroundPage.qml", { answers: answers })
    }

    canAccept: dimM > 0 && massKg > 0 && speedMs > 0

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "SORA 2.5 - Step 1" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Specific Operations Risk Assessment per JARUS SORA 2.5. This wizard derives the Phase 1 requirements (iGRC, GRC, ARC, TMPR, SAIL, containment, OSOs) and produces an application summary that follows the Annex A template. The competent authority validates every result - this is an advisory tool, not a means of compliance."
            }

            FigureItem {
                title: "Figure 1 - The SORA process (tap image to zoom)"
                source: "../images/fig1-sora-process.png"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            FigureItem {
                title: "Figure 4 - The SORA process phases (tap image to zoom)"
                source: "../images/fig4-sora-process-phases.png"
                onOpenFigure: pageStack.push("FigurePage.qml", { figSource: src, figTitle: ttl })
            }

            SectionHeader { text: "UAS and operation (Annex A 0.x)" }

            TextField {
                id: operatorField
                width: parent.width
                label: "UAS operator"
                placeholderText: "Operator identification"
                onTextChanged: operatorName = text
            }

            TextField {
                id: manufacturerField
                width: parent.width
                label: "Manufacturer"
                placeholderText: "Manufacturer or TC holder"
                onTextChanged: manufacturer = text
            }

            TextField {
                id: modelField
                width: parent.width
                label: "Model name"
                placeholderText: "UAS model"
                onTextChanged: model = text
            }

            ComboBox {
                id: configCombo
                width: parent.width
                label: "UAS configuration"
                currentIndex: page.configIdx
                menu: ContextMenu {
                    MenuItem { text: "Conventional airplane" }
                    MenuItem { text: "Helicopter" }
                    MenuItem { text: "Multirotor" }
                    MenuItem { text: "Hybrid/VTOL" }
                    MenuItem { text: "Lighter than air" }
                    MenuItem { text: "Other" }
                }
                onCurrentIndexChanged: page.configIdx = currentIndex
            }

            ComboBox {
                id: opTypeCombo
                width: parent.width
                label: "Type of operation"
                currentIndex: page.opTypeIdx
                menu: ContextMenu {
                    MenuItem { text: "VLOS" }
                    MenuItem { text: "EVLOS (observer)" }
                    MenuItem { text: "BVLOS" }
                }
                onCurrentIndexChanged: page.opTypeIdx = currentIndex
            }

            ComboBox {
                id: propulsionCombo
                width: parent.width
                label: "Propulsion system"
                currentIndex: page.propulsionIdx
                menu: ContextMenu {
                    MenuItem { text: "Electric" }
                    MenuItem { text: "Combustion" }
                    MenuItem { text: "Hybrid" }
                    MenuItem { text: "Other" }
                }
                onCurrentIndexChanged: page.propulsionIdx = currentIndex
            }

            TextSwitch {
                id: tetheredSwitch
                text: "UAS is tethered during the operation"
                onCheckedChanged: answers.tethered = checked
            }

            TextSwitch {
                id: multiUaSwitch
                text: "Remote pilot controls more than one UA simultaneously"
                onCheckedChanged: answers.multiUa = checked
            }

            TextSwitch {
                id: dangerousSwitch
                text: "Transport of dangerous goods"
                onCheckedChanged: answers.dangerousGoods = checked
            }

            SectionHeader { text: "UA characteristics (worst case)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                text: "Maximum characteristic dimension (m)"
                color: Theme.highlightColor
            }
            TextField {
                id: dimField
                width: parent.width
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                placeholderText: "e.g. 0.9 (wingspan, blade diameter or max distance between blade tips)"
                onTextChanged: dimM = parseNum(text)
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                text: "Maximum take-off mass (kg)"
                color: Theme.highlightColor
            }
            TextField {
                id: massField
                width: parent.width
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                placeholderText: "e.g. 0.9"
                onTextChanged: massKg = parseNum(text)
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                text: "Maximum operational speed (m/s)"
                color: Theme.highlightColor
            }
            TextField {
                id: speedField
                width: parent.width
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                placeholderText: "e.g. 15"
                onTextChanged: {
                    speedMs = parseNum(text)
                    page.updateGrb()
                }
            }

            SectionHeader { text: "Operational volume (Step 1, 1.2)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Rounded up to first decimal place. The operational volume is the flight geography plus the contingency volume; the ground risk buffer surrounds it. The adjacent volume extends to the adjacent area (everything the UA could reach in 3 minutes at maximum speed)."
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
                    onTextChanged: hFg = parseNum(text)
                }
                TextField {
                    id: hCvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "H_CVmax (m)"
                    placeholderText: "Height contingency volume"
                    onTextChanged: {
                        hCv = parseNum(text)
                        page.updateGrb()
                    }
                }
                TextField {
                    id: sCvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "S_CVmax (m)"
                    placeholderText: "Width contingency volume"
                    onTextChanged: sCv = parseNum(text)
                }
                TextField {
                    id: sGrbField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "S_GRBmax (m)"
                    placeholderText: "Width ground risk buffer"
                    onTextChanged: sGrb = parseNum(text)
                }
                TextField {
                    id: hAvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "H_AV (m)"
                    placeholderText: "Height adjacent volume"
                    onTextChanged: hAv = parseNum(text)
                }
                TextField {
                    id: sAvField
                    width: parent.width / 2 - Theme.paddingMedium
                    inputMethodHints: Qt.ImhFormattedNumbersOnly
                    label: "S_AV (m)"
                    placeholderText: "Width adjacent volume"
                    onTextChanged: sAv = parseNum(text)
                }
            }

            FoldNote {
                x: Theme.paddingLarge
                width: parent.width - 2 * x
                title: "H_CVmax: total height, not a delta"
                text: "H_CVmax is the TOTAL height of the contingency volume above ground (AGL), not an addition to H_FGmax (JARUS SORA 2.5 Annex A, A.5.2.3):\n\nH_CVmax = H_FGmax + H_AM + H_R + H_CM\n\n- H_AM: altitude measurement error (1 m barometric, 4 m GNSS)\n- H_R: reaction distance (approx. 0.7 x V0 x reaction time; t_R = 1 s manual, less with geofence)\n- H_CM: contingency climb (multirotor 0.5 x V0^2/g, fixed-wing 0.3 x V0^2/g, parachute 0.7 x V0 x time-to-open)\n\nExample: H_FGmax 100 m, multirotor V0 = 10 m/s gives H_CVmax = 100 + 1 + 7 + 5.1 = 113.1 m.\n\nThe 1:1 rule for the ground risk buffer uses this TOTAL: S_GRB = H_CVmax + 0.5 x CD. If you enter only the delta above H_FGmax, the buffer becomes too small."
            }

            FoldNote {
                x: Theme.paddingLarge
                width: parent.width - 2 * x
                title: "How to compute S_CV and S_GRB"
                text: "S_CV, horizontal extension of the contingency volume (Annex A, A.5.2.3):\nS_CV = S_GNSS + S_Pos + S_K + S_R + S_CM\n- S_GNSS 3 m, S_Pos (position holding) 3 m, S_K (map error) 1 m\n- S_R = V0 x t_R (reaction time, 1 s manual; less with geofence)\n- S_CM: multirotor braking 0.5 x V0^2/(g x tan(pitch)), max pitch 45 deg; fixed-wing 180 deg turn V0^2/(g x tan(bank)), bank max 30 deg; parachute V0 x time-to-open\n\nS_CVmax is measured from the OUTER EDGE of the flight geography - the contingency volume surrounds the flight geography (Main Body 2.2.3).\n\nS_GRB, ground risk buffer (Annex A, A.5.2.4), choose one method:\n- 1:1 rule (simplified): S_GRB = H_CVmax + 0.5 x CD\n- Ballistic (multirotor/rotorcraft only): S_GRB = V0 x sqrt(2 x H_CVmax / g) + 0.5 x CD\n- Parachute: S_GRB = V0 x t_P + V_Wind x H_CVmax / V_s (V_Wind min 3 m/s)\n- Fixed-wing, power off: S_GRB = E x H_CVmax (glide ratio E = C_L/C_D); if no gliding is possible, use the 1:1 rule\n\nExample, multirotor V0 = 10 m/s, H_CVmax 113.1 m, CD 1.5 m: 1:1 gives 113.85 m; ballistic gives 48.77 m."
            }

            FoldNote {
                x: Theme.paddingLarge
                width: parent.width - 2 * x
                title: "S_AV: why 5000 m at low speeds?"
                text: "S_AV is the width of the adjacent volume. The lateral outer limit of the adjacent area is the distance the UA can fly in 3 minutes at maximum cruise speed (SORA 2.5 Main Body 2.3.2 (b)) - BUT with fixed limits:\n- Less than 5 km: use 5 km (minimum)\n- Between 5 km and 35 km: use the calculated distance\n- More than 35 km: use 35 km (maximum)\n\nExample: 20 m/s x 180 s = 3600 m, which is below the 5 km minimum, so S_AV = 5000 m. A UA flying 30 m/s gives 5400 m, which is within the band and is used as-is. The minimum exists because the adjacent area also has to cover mapping/buffering effects, not just UA range.\n\nThe inner limit of the adjacent area is the outer limit of the ground risk buffer - the GRB is not part of the adjacent area. So: the distance above is measured from the edge of the OPERATIONAL VOLUME, but the adjacent area itself begins at the OUTER edge of the GRB. Example: 5 km distance with a 500 m wide GRB leaves a 4.5 km wide adjacent area band. If the GRB is wider than the calculated distance, the adjacent area does not exist (JARUS comment response #359)."
            }

            ComboBox {
                id: grbMethodCombo
                width: parent.width
                label: "Ground risk buffer method (Annex A A.5.2.4)"
                // No currentIndex binding: Silica's lazy ContextMenu clobbers
                // bound values (same combo bug as the other pages). The value
                // is set imperatively in Component.onCompleted.
                menu: ContextMenu {
                    MenuItem { text: "1:1 principle (default): S_GRBmax = H_CVmax" }
                    MenuItem { text: "Ballistic (multirotor/rotorcraft): V0 x sqrt(2 x H_CVmax / g)" }
                    MenuItem { text: "Custom width" }
                }
                onCurrentIndexChanged: {
                    page.grbMethodIdx = currentIndex
                    page.updateGrb()
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                visible: page.grbMethodIdx === 1
                text: page.grbMethodIdx === 1 && speedMs > 0 && hCv > 0
                      ? Sora.estimateGrb('ballistic', hCv, speedMs).note
                      : "Ballistic needs V0 and H_CVmax - the buffer fills in automatically when both are entered."
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: Sora.opVolumeDims(hCv, speedMs).notes.join("  ")
            }

            Button {
                text: "Fill S_AV per SORA 2.5 (3 min, 5-35 km)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: {
                    var d = Sora.opVolumeDims(hCv, speedMs)
                    sAvField.text = String(d.adjM)
                }
            }

            TextField {
                id: reactionField
                width: parent.width
                inputMethodHints: Qt.ImhFormattedNumbersOnly
                label: "Reaction time (s) - for the S_CVmax estimate"
                placeholderText: "1 = manual default; e.g. 0.2 with geofence"
                onTextChanged: page.reactionSec = parseNum(text) > 0 ? parseNum(text) : 1
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryHighlightColor
                visible: speedMs > 0
                // Live estimate: changes as soon as V0, configuration or the
                // reaction time change - no button press needed
                text: "Live estimate: S_CVmax = " + page.scvEstimate().value + " m at " +
                      (page.reactionSec > 0 ? page.reactionSec : 1) + " s reaction time (Annex A, A.5.2.3)."
            }

            Button {
                text: "Estimate S_CVmax from V0 (Annex A)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                enabled: speedMs > 0
                onClicked: {
                    var e = page.scvEstimate()
                    sCvField.text = String(e.value)
                    page.scvNote = e.note
                }
            }

            Button {
                text: "Implied reaction time (check band)"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                enabled: speedMs > 0 && sCv > 0
                onClicked: {
                    var t = Sora.impliedReaction(sCv, page.configKey(), speedMs)
                    if (t === null)
                        page.scvNote = "Enter the maximum speed and S_CVmax first."
                    else if (t < 0)
                        page.scvNote = "Not achievable: S_CVmax " + sCv + " m is smaller than the fixed terms (7 m) plus the contingency manoeuvre - the band cannot hold the reaction distance."
                    else
                        page.scvNote = "S_CVmax " + sCv + " m implies a maximum reaction time of " + t + " s (Annex A, A.5.2.3, inverted)." + (t < 1 ? " Below the 1 s manual default - document the geofence/automatic response time (e.g. test report, OSO #18 evidence)." : "")
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.scvNote !== ""
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryHighlightColor
                text: page.scvNote
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: Sora.opVolumeWarnings({ hFg: hFg, hCv: hCv, sCv: sCv, sGrb: sGrb, hAv: hAv, sAv: sAv }).length > 0
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.errorColor
                text: Sora.opVolumeWarnings({ hFg: hFg, hCv: hCv, sCv: sCv, sGrb: sGrb, hAv: hAv, sAv: sAv }).join("\n")
            }

            OpVolumeDiagram {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                hFg: page.hFg
                hCv: page.hCv
                sCv: page.sCv
                sGrb: page.sGrb
                hAv: page.hAv
                sAv: page.sAv
                speedMs: page.speedMs
            }

            SectionHeader { text: "Description of the operation (1.1)" }

            TextArea {
                id: descArea
                width: parent.width
                height: Math.max(Theme.itemSizeLarge, implicitHeight)
                wrapMode: Text.Wrap
                placeholderText: "e.g. transport, inspection, filming, testing - including the locations"
                onTextChanged: desc = text
            }
        }
    }
}
