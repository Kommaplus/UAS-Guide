import QtQuick 2.0
import Sailfish.Silica 1.0
import "../category.js" as Category
import "../reqstate.js" as ReqState
import "../storage.js" as Storage
import "../sora.js" as Sora
import "../droneprofile.js" as DroneProfile

// Technical UA requirements per found category (v0.2.14): what the
// manufacturer must document, with precise references. Only the
// sections relevant to the data entered on the match page are shown -
// e.g. the swarm section appears only for swarm operations and STS
// shows either the C5/C6 class checklist or just the PDRA route - and
// a note explains whenever several options remain open. Each requirement
// is answered with one of three statuses (documented / complied without
// documentation / not complied, v0.2.30); the answer state stays stable
// because every item keeps its original section/item
// index under the filter. Reached from the category match page via
// its verdict.
Page {
    id: page

    property string verdictId: 'UNKNOWN'
    property var matchData: null
    property var display: null
    property int documented: 0
    property int compliedNoDoc: 0
    property int total: 0
    // Per-drone checklists (v0.2.31): droneList holds the saved drone
    // names, mirDrone mirrors ReqState.droneName() so bindings can
    // react to it, stateRev is bumped whenever the visible statuses or
    // evidence texts must be re-read (drone switch, status change).
    property var droneList: []
    property string mirDrone: ''
    property int stateRev: 0
    property bool newDroneOpen: false
    // Target SAIL for the OSO relevance lines (v0.2.35): shared via the
    // drone profile, so the choice follows the drone across pages.
    property string targetSail: ''

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        PullDownMenu {
            MenuItem {
                text: "Remove '" + page.mirDrone + "'"
                visible: page.mirDrone !== ''
                onClicked: page.removeCurrentDrone()
            }
        }


        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Technical requirements for the UA" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeMedium
                color: Theme.highlightColor
                text: page.display ? page.display.label : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: page.display ? page.display.intro : ""
            }

            ComboBox {
                id: droneBox
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                label: "Checklist for:"
                currentIndex: 0
                menu: ContextMenu {
                    MenuItem {
                        text: "No specific drone"
                        onClicked: page.selectDrone('')
                    }
                    Repeater {
                        model: page.droneList
                        MenuItem {
                            text: modelData
                            onClicked: page.selectDrone(modelData)
                        }
                    }
                    MenuItem {
                        text: "New drone..."
                        onClicked: page.newDroneOpen = true
                    }
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Keep this checklist per drone: pick one from your fleet, or add a new one. Each drone keeps its own answers and evidence on this phone, and its export says which drone it is for. 'No specific drone' is the shared checklist."
            }

            ComboBox {
                id: sailBox
                visible: page.verdictId === 'SORA'
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                label: "Aiming at SAIL (OSO relevance):"
                menu: ContextMenu {
                    MenuItem {
                        text: "Unknown / decide later"
                        onClicked: { page.targetSail = ''; DroneProfile.unset('targetSail') }
                    }
                    Repeater {
                        model: ['SAIL I', 'SAIL II', 'SAIL III', 'SAIL IV', 'SAIL V', 'SAIL VI']
                        MenuItem {
                            text: modelData
                            onClicked: {
                                page.targetSail = modelData.charAt(5)
                                DroneProfile.set('targetSail', page.targetSail)
                            }
                        }
                    }
                }
                Component.onCompleted: {
                    if (DroneProfile.has('targetSail'))
                        page.targetSail = DroneProfile.get('targetSail')
                    var idx = ['I', 'II', 'III', 'IV', 'V', 'VI'].indexOf(page.targetSail)
                    if (idx >= 0) sailBox.currentIndex = idx + 1
                }
            }

            Label {
                visible: page.verdictId === 'SORA'
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Pick the SAIL you are aiming at: each design-related OSO then shows whether it is required at that SAIL and at which robustness level. The full applicability is shown under every OSO row."
            }

            Column {
                visible: page.newDroneOpen
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                spacing: Theme.paddingSmall

                TextField {
                    id: newName
                    width: parent.width
                    placeholderText: "Drone name, e.g. 'Hexa 1' or 'C2 trainer'"
                    label: "Name of the drone"
                    EnterKey.onClicked: { page.addDrone(newName.text); newName.focus = false }
                }
                Row {
                    spacing: Theme.paddingSmall
                    Button {
                        text: "Add"
                        preferredWidth: Theme.buttonWidthMedium
                        onClicked: page.addDrone(newName.text)
                    }
                    Button {
                        text: "Cancel"
                        preferredWidth: Theme.buttonWidthMedium
                        onClicked: { page.newDroneOpen = false; newName.text = ''; page.syncCombo(page.mirDrone) }
                    }
                }
            }

            Repeater {
                model: page.display ? page.display.notes : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.highlightColor
                    text: modelData
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.total > 0
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.highlightColor
                text: "Documented: " + page.documented + ", complied without documentation: " +
                      page.compliedNoDoc + ", not complied: " +
                      (page.total - page.documented - page.compliedNoDoc) +
                      ", of " + page.total + " requirements"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: page.total > 0
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Answer every requirement with one of three statuses: tap 'Change status' to cycle between documented, complied without documentation (you meet it in practice but need proof) and not complied. Evidence / appendix: write what proves each requirement - e.g. 'DoC', 'manual 7.2', 'weighed 12.11' or 'Bilag 3: weight log'. Everything you enter goes into the exported requirements-and-evidence table."
            }

            Repeater {
                model: page.display ? page.display.sections : []
                Column {
                    width: parent.width
                    spacing: Theme.paddingSmall

                    SectionHeader { text: modelData.title }

                    Repeater {
                        model: modelData.items
                        Column {
                            id: itemRow
                            width: parent.width
                            spacing: Theme.paddingSmall

                            // Binding, not a snapshot: re-reads whenever
                            // page.stateRev changes (status button or a
                            // drone switch), so a newly loaded drone's
                            // statuses appear at once.
                            property string st: {
                                page.stateRev
                                return ReqState.statusOf(page.verdictId, modelData.s, modelData.i)
                            }

                            Connections {
                                target: page
                                onStateRevChanged: {
                                    var e = ReqState.getEvidence(page.verdictId, modelData.s, modelData.i)
                                    if (evField.text !== e)
                                        evField.text = e
                                }
                            }

                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeSmall
                                color: Theme.highlightColor
                                text: modelData.req
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: modelData.ref
                            }
                            // SAIL applicability for OSO rows, from the OSOS
                            // table in sora.js (single source of truth)
                            Label {
                                visible: typeof modelData.oso !== "undefined"
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: typeof modelData.oso !== "undefined"
                                      ? "SAIL applicability: " + Sora.osoLevelsText(modelData.oso)
                                      : ""
                            }
                            // Relevance at the target SAIL: required rows are
                            // highlighted, not-required rows dimmed
                            Label {
                                visible: page.targetSail !== '' && typeof modelData.oso !== "undefined"
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                font.bold: true
                                color: Sora.osoLevelAt(modelData.oso,
                                            ['I', 'II', 'III', 'IV', 'V', 'VI'].indexOf(page.targetSail)) === 'NR'
                                        ? Theme.secondaryColor : Theme.highlightColor
                                text: page.targetSail !== '' && typeof modelData.oso !== "undefined"
                                      ? Sora.osoRelevanceText(modelData.oso, page.targetSail)
                                      : ""
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                visible: itemRow.st !== ''
                                font.pixelSize: Theme.fontSizeExtraSmall
                                font.bold: true
                                color: itemRow.st === 'doc' ? '#3fb950'
                                        : itemRow.st === 'ok' ? '#d29922' : '#f85149'
                                text: itemRow.st === 'doc' ? 'Status: DOCUMENTED'
                                     : itemRow.st === 'ok' ? 'Status: COMPLIED - met in practice, documentation still missing'
                                     : 'Status: NOT COMPLIED'
                            }
                            Button {
                                text: "Change status"
                                anchors.horizontalCenter: parent.horizontalCenter
                                preferredWidth: Theme.buttonWidthMedium
                                onClicked: {
                                    ReqState.cycleStatus(page.verdictId, modelData.s, modelData.i)
                                    page.saveDroneNow()
                                    page.stateRev++
                                    page.updateCount()
                                }
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                visible: itemRow.st === 'missing' && modelData.mit !== undefined
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: "If not complied: " + modelData.mit
                            }
                            Label {
                                x: Theme.paddingLarge
                                width: parent.width - 2 * Theme.paddingLarge
                                visible: itemRow.st === 'ok'
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.secondaryColor
                                text: "Still needed: documentation proving this - a measurement, test record or appendix."
                            }
                            TextField {
                                id: evField
                                width: parent.width
                                placeholderText: "Evidence / appendix (optional)"
                                text: ReqState.getEvidence(page.verdictId, modelData.s, modelData.i)
                                onTextChanged: {
                                    ReqState.setEvidence(page.verdictId, modelData.s, modelData.i, text)
                                    page.saveDroneNow()
                                }
                            }
                        }
                    }
                }
            }

            Button {
                text: "Export checklist"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: page.total > 0
                onClicked: pageStack.push("ReportPage.qml",
                        { checkEntry: page.display,
                          pdfText: ReqState.exportPdf(page.display),
                          reportText: ReqState.exportText(page.display) })
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: "Advisory only - the class requirements live in the Annex to Delegated Regulation (EU) 2019/945 and the operational rules in Regulation (EU) 2019/947; the SORA references follow JARUS SORA 2.5 (2024)."
            }
        }
    }

    onVerdictIdChanged: updateReq()
    onMatchDataChanged: updateReq()
    Component.onCompleted: {
        droneList = Storage.droneNames()
        var cur = ReqState.droneName()
        if (cur !== '' && droneList.indexOf(cur) < 0)
            cur = ''
        mirDrone = cur
        syncCombo(cur)
        updateReq()
    }

    // Switch the checklist to one drone (or back to the shared one with
    // ''). Loads that drone's saved answers, then bumps stateRev so
    // every row re-reads its status and evidence.
    function selectDrone(name) {
        ReqState.setDrone(name)
        if (name !== '')
            ReqState.loadDrone(name, Storage.loadDrone(name))
        mirDrone = ReqState.droneName()
        syncCombo(mirDrone)
        stateRev++
        updateCount()
    }

    // Write-through: every answer change is saved to the phone at once.
    function saveDroneNow() {
        if (ReqState.droneName() !== '')
            Storage.saveDrone(ReqState.droneName(), ReqState.droneJson())
    }

    function addDrone(nm) {
        nm = (nm === undefined || nm === null) ? '' : nm.trim()
        if (nm === '')
            return
        if (droneList.indexOf(nm) < 0) {
            Storage.saveDrone(nm, '{"checked":{},"ok":{},"evidence":{}}')
            droneList = Storage.droneNames()
        }
        selectDrone(nm)
        newDroneOpen = false
        newName.text = ''
    }

    function removeCurrentDrone() {
        var n = mirDrone
        if (n === '')
            return
        Remorse.popupAction(page, "Removing '" + n + "'", function () {
            Storage.removeDrone(n)
            ReqState.forgetDrone(n)
            page.droneList = Storage.droneNames()
            page.selectDrone('')
        })
    }

    function syncCombo(name) {
        if (name === '' || droneList.indexOf(name) < 0) {
            droneBox.currentIndex = 0
            return
        }
        droneBox.currentIndex = 1 + droneList.indexOf(name)
    }

    function updateReq() {
        var e = Category.uaReq(verdictId)
        if (e === null) {
            display = null
            updateCount()
            return
        }
        // For STS-01 / STS-02 the page title states the actual route:
        // declaration with a C5 / C6 marking, otherwise PDRA-S0x.
        var lbl = (verdictId === "STS01" || verdictId === "STS02")
            ? Category.verdictLabel(verdictId, matchData) : e.label
        display = { id: e.id, label: lbl, intro: e.intro,
                notes: Category.reqNotes(e, matchData),
                sections: Category.reqSections(e, matchData) }
        updateCount()
    }

    function updateCount() {
        documented = display !== null ? ReqState.countChecked(display) : 0
        compliedNoDoc = display !== null ? ReqState.countOk(display) : 0
        total = display !== null ? ReqState.countTotal(display) : 0
    }
}
