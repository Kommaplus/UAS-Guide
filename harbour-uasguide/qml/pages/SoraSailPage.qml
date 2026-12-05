import QtQuick 2.0
import Sailfish.Silica 1.0
import "../sora.js" as Sora

// SAIL quick check (v0.2.6): enter only the data you have available -
// unknown dimensions stay "Unknown" - and the app shows which SAIL you
// end up in, what each open choice would give, and which single change
// or combination of changes would reach a lower SAIL.
// Advisory only: the full wizard produces the application text.
Page {
    id: page

    property real dimM: 0
    property real massKg: 0
    property real speedMs: 0
    property var qc: null
    // Choices carried over from the match page: 0 keeps the "Unknown / to
    // be decided" default, so the main-menu entry behaves as before. They
    // are applied to the combos in Component.onCompleted below, not by
    // bindings (see the comment there).
    property int opTypeIdx: 0
    property int groundIdx: 0
    property int airIdx: 0

    function parseNum(s) {
        var v = parseFloat(String(s).replace(/,/g, '.'))
        return isNaN(v) ? 0 : v
    }

    function recalc() {
        if (!groundCombo || !airCombo || !m1aCombo)
            return
        qc = Sora.quickCheck({
            dimM: dimM,
            speedMs: speedMs,
            mtomG: Math.round(massKg * 1000),
            opType: ['VLOS', 'EVLOS', 'BVLOS'][opTypeCombo.currentIndex],
            popIdx: groundCombo.currentIndex - 1,
            airIdx: airCombo.currentIndex - 1,
            m: { m1a: m1aCombo.currentValue, m1b: m1bCombo.currentValue,
                 m1c: m1cCombo.currentValue, m2: m2Combo.currentValue },
            strat: { vlosCrew: vlosSwitch.checked, other: otherSwitch.checked }
        })
    }

    // Prefill from the match page (v0.2.26): the entered UA data fills the
    // fields; at page completion every combo exists, so recalc runs cleanly.
    // The combo choices are set imperatively here too (v0.2.28): binding
    // currentIndex during construction breaks the page when the menu is
    // still being populated (the airspace menu is built by a Repeater).
    Component.onCompleted: {
        if (dimM > 0)
            dimField.text = String(dimM)
        if (massKg > 0)
            massField.text = String(massKg)
        if (speedMs > 0)
            speedField.text = String(speedMs)
        if (opTypeIdx > 0)
            opTypeCombo.currentIndex = opTypeIdx
        if (groundIdx > 0)
            groundCombo.currentIndex = groundIdx
        if (airIdx > 0)
            airCombo.currentIndex = airIdx
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "SORA 2.5 - SAIL quick check" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Enter only what you know. Anything left as Unknown is varied across its options, so you see the SAIL each choice would give and what it takes to reach a lower one. The full SORA wizard still produces the application text."
            }

            SectionHeader { text: "UAS (what you know)" }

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
                placeholderText: "e.g. 0.9"
                onTextChanged: { page.dimM = parseNum(text); page.recalc() }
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
                onTextChanged: { page.massKg = parseNum(text); page.recalc() }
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
                onTextChanged: { page.speedMs = parseNum(text); page.recalc() }
            }

            ComboBox {
                id: opTypeCombo
                width: parent.width
                label: "Type of operation"
                currentIndex: 0
                menu: ContextMenu {
                    MenuItem { text: "VLOS" }
                    MenuItem { text: "EVLOS" }
                    MenuItem { text: "BVLOS" }
                }
                onCurrentIndexChanged: page.recalc()
            }

            SectionHeader { text: "Ground area and mitigations" }

            ComboBox {
                id: groundCombo
                width: parent.width
                label: "Operational area on the ground"
                currentIndex: 0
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
                onCurrentIndexChanged: page.recalc()
            }

            ComboBox {
                id: m1aCombo
                property string currentValue: 'none'
                width: parent.width
                label: "M1(A) - Sheltering"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Low (-1)" }
                    MenuItem { text: "Medium (-2)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','low','medium'][currentIndex]
                    page.recalc()
                }
            }

            ComboBox {
                id: m1bCombo
                property string currentValue: 'none'
                width: parent.width
                label: "M1(B) - Operational restrictions"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Medium (-1)" }
                    MenuItem { text: "High (-2)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','medium','high'][currentIndex]
                    page.recalc()
                }
            }

            ComboBox {
                id: m1cCombo
                property string currentValue: 'none'
                width: parent.width
                label: "M1(C) - Ground observation"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Low (-1)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','low'][currentIndex]
                    page.recalc()
                }
            }

            ComboBox {
                id: m2Combo
                property string currentValue: 'none'
                width: parent.width
                label: "M2 - Impact dynamics reduced"
                menu: ContextMenu {
                    MenuItem { text: "None" }
                    MenuItem { text: "Medium (-1)" }
                    MenuItem { text: "High (-2)" }
                }
                onCurrentIndexChanged: {
                    currentValue = ['none','medium','high'][currentIndex]
                    page.recalc()
                }
            }

            SectionHeader { text: "Airspace and strategic mitigations" }

            ComboBox {
                id: airCombo
                width: parent.width
                label: "Airspace environment"
                currentIndex: 0
                menu: ContextMenu {
                    MenuItem { text: "Unknown / to be decided" }
                    Repeater {
                        model: Sora.QC_AIR
                        MenuItem { text: modelData.label }
                    }
                }
                onCurrentIndexChanged: page.recalc()
            }

            TextSwitch {
                id: vlosSwitch
                text: "VLOS or observer alongside the pilot"
                description: "Strategic mitigation: reduces the ARC by one class (never to ARC a)"
                onCheckedChanged: page.recalc()
            }

            TextSwitch {
                id: otherSwitch
                text: "Other strategic mitigation per Annex C"
                description: "Operational restrictions accepted by the authority - reduces the ARC by one class"
                onCheckedChanged: page.recalc()
            }

            // ------------------------------------------------ result

            SectionHeader { text: "Your SAIL"; visible: page.qc !== null }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error !== ''
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.errorColor
                text: page.qc ? page.qc.error : ''
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && page.qc.ready
                font.pixelSize: Theme.fontSizeHuge
                color: Theme.highlightColor
                text: page.qc ? ("SAIL " + page.qc.sail) : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && page.qc.ready
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: page.qc ? ("Final GRC " + page.qc.grc + ", residual ARC " + page.qc.arc +
                                 ". TMPR: " + page.qc.tmpr) : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && !page.qc.ready
                font.pixelSize: Theme.fontSizeHuge
                color: Theme.highlightColor
                text: page.qc ? ("SAIL " + page.qc.range.min + " to " + page.qc.range.max) : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && !page.qc.ready
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "The range covers every valid combination of the choices you have not made yet. The lists below show what each open choice gives on its own; the most conservative choice elsewhere is assumed."
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.error === '' && !page.qc.ready
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryHighlightColor
                text: page.qc ? ("Assuming the most conservative case: SAIL " + page.qc.baseSail +
                                 " (final GRC " + page.qc.baseGrc + ", residual ARC " + page.qc.baseArc + "). TMPR: " + page.qc.tmpr) : ""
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

            SectionHeader {
                text: "SAIL per ground area"
                visible: page.qc !== null && page.qc.groundOptions.length > 0
            }

            Repeater {
                model: page.qc ? page.qc.groundOptions : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: modelData.ok ? Theme.primaryColor : Theme.secondaryColor
                    text: modelData.ok
                          ? modelData.label + ": SAIL " + modelData.sail + " (final GRC " + modelData.grc + ")"
                          : modelData.label + ": outside the scope of SORA (certified category or grey Table 2 cell)"
                }
            }

            SectionHeader {
                text: "SAIL per airspace"
                visible: page.qc !== null && page.qc.airOptions.length > 0
            }

            Repeater {
                model: page.qc ? page.qc.airOptions : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.primaryColor
                    text: modelData.label + ": SAIL " + modelData.sail + " (residual ARC " + modelData.arc + ")"
                }
            }

            SectionHeader {
                text: "How to reach a lower SAIL"
                visible: page.qc !== null && page.qc.reach.length > 0
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.qc !== null && page.qc.reach.length > 0
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: page.qc ? ("Starting from SAIL " + page.qc.baseSail +
                                ". Each line is one change (or one combination) that brings the SAIL down - the authority validates every claim in the full wizard:") : ""
            }

            Repeater {
                model: page.qc ? page.qc.reach : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: modelData.combo ? Theme.secondaryColor : Theme.highlightColor
                    text: "-> SAIL " + modelData.sail + ": " + modelData.label
                }
            }

            Button {
                text: "Continue in the full SORA wizard"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                onClicked: pageStack.push("SoraOpPage.qml")
            }
        }
    }
}
