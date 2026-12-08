import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora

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

    // Fields persist across checks (PageStack reuses this page instance),
    // so a half-finished analysis can be picked up again.

    // Prefill from the match page (v0.2.26): the entered UA data fills the
    // fields. Left at 0 when the page is opened from the main menu. The
    // operation type arrives through the shared Sora.HANDOVER object
    // (v0.2.29) instead of a push argument.
    Component.onCompleted: {
        if (dimM > 0)
            dimField.text = String(dimM)
        if (massKg > 0)
            massField.text = String(massKg)
        if (speedMs > 0)
            speedField.text = String(speedMs)
        var h = Sora.HANDOVER
        if (h !== null && h.opTypeIdx > 0)
            opTypeIdx = h.opTypeIdx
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
        answers.grbMethod = grbMethodIdx === 0 ? '1to1' : 'custom'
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
                onTextChanged: speedMs = parseNum(text)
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
                        if (page.grbMethodIdx === 0 && hCv > 0)
                            sGrbField.text = String(hCv)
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

            ComboBox {
                id: grbMethodCombo
                width: parent.width
                label: "Ground risk buffer method (Annex E, Criterion #1)"
                currentIndex: page.grbMethodIdx
                menu: ContextMenu {
                    MenuItem { text: "1:1 principle (default): S_GRBmax = H_CVmax" }
                    MenuItem { text: "Custom width" }
                }
                onCurrentIndexChanged: {
                    page.grbMethodIdx = currentIndex
                    // 1:1 keeps the buffer equal to the operational volume height
                    if (currentIndex === 0 && page.hCv > 0)
                        sGrbField.text = String(page.hCv)
                }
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
                text: "Fill S_GRBmax and S_AV per SORA 2.5"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: {
                    var d = Sora.opVolumeDims(hCv, speedMs)
                    if (d.grb > 0)
                        sGrbField.text = String(d.grb)
                    sAvField.text = String(d.adjM)
                }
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
