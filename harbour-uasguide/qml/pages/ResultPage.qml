import QtQuick 2.0
import Sailfish.Silica 1.0
import "../logic.js" as Logic

Dialog {
    id: page

    property var answers: ({})
    property var result: null
    property var stsResult: null

    onResultChanged: {
        if (result && result.category === 'none')
            stsResult = Logic.stsCheck(answers)
    }

    // -- Regulation (EU) 2019/947, Annex Part A: operating rules per subcategory --
    function conditionsFor(category, sub) {
        if (category === 'A1')
            return sub === 'A1-250g'
                ? [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                    'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                    'Never overfly assemblies of people (Art. 4(1)(c), UAS.OPEN.020(1))',
                    'Below 250 g: may briefly overfly uninvolved persons, but never assemblies (UAS.OPEN.020(5)(a), 020(2))',
                    'No dropping or disseminating of objects (Art. 4(1)(f))',
                    'Class C0 or privately built UA (Commission Delegated Regulation (EU) 2019/945)' ]
                : [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                    'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                    'Never overfly uninvolved persons - end the flight if they approach (UAS.OPEN.020)',
                    'Never overfly assemblies of people (Art. 4(1)(c), UAS.OPEN.020(1))',
                    'No dropping or disseminating of objects (Art. 4(1)(f))',
                    'Class C1 (or C0) or privately built UA (Del. Reg. (EU) 2019/945)' ]
        if (category === 'A2')
            return [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                    'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                    'Keep at least 30 m lateral distance from uninvolved persons (UAS.OPEN.030(1))',
                    '  - or 5 m when flying with the C2 low-speed mode selected (max 3 m/s) (UAS.OPEN.030(1)(c))',
                    'Never overfly uninvolved persons or assemblies of people (UAS.OPEN.030(1), Art. 4(1)(c))',
                    'No dropping or disseminating of objects (Art. 4(1)(f))',
                    'UA maximum 4 kg: class C2 marked (UAS.OPEN.030(3))' ]
        if (category === 'A3')
            return [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                    'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                    'Fly at least 150 m horizontally from residential, commercial, industrial and recreational areas (UAS.OPEN.040(2))',
                    'Never overfly assemblies of people - keep a safe lateral distance so the UA cannot drift over them (Art. 4(1)(c), UAS.OPEN.040(1))',
                    'Operate only where no uninvolved persons are expected within the range of the UA (UAS.OPEN.040(1))',
                    'No dropping or disseminating of objects (Art. 4(1)(f))',
                    'UA maximum 25 kg: class C2/C3/C4 marked or privately built (UAS.OPEN.040(4))' ]
        return []
    }

    // -- Del. Reg. (EU) 2019/945: technical product requirements per class --
    function classLabelFor(sub) {
        if (sub === 'A3-fallback') sub = 'A3'
        if (sub === 'A1-250g')
            return [ 'C0: MTOM < 250 g (incl. payload), max speed 19 m/s, height max 120 m by design, electric power only, no sharp edges, safe control (Annex Part 1)',
                     'Reliability and link: predictable lost-link behaviour; no remote ID, geo-awareness or lighting required for C0',
                     'Documentation: CE marking, EU declaration of conformity, C0 class label affixed, user manual + EASA consumer information (Art. 5, 13, 16)',
                     'Means of compliance: harmonised standards EN 4709-001:2026 / -002:2023 / -003:2026 (test thresholds for mass, speed, height, edges, remote ID, geo-awareness) - cited for C0-C4',
                     'Privately built max 250 g: no class requirements - exempt (UAS.OPEN.020(5)(a))' ]
        if (sub === 'A1')
            return [ 'C1: MTOM < 900 g (alternatively: < 80 J head-impact energy at terminal velocity), max speed 19 m/s (Annex Part 2)',
                     'Reliability and link: mechanical strength, predictable behaviour on loss of the C2 link, low-battery warning; direct remote ID, geo-awareness, green flashing light, sound power max 81 dB(A)',
                     'C0 also satisfies A1; C2/C3 may be used in A1 (UAS.OPEN.020(5))',
                     'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                     'Means of compliance: EN 4709-001:2026 (incl. 80 J impact-energy test protocol); C1-C3 conformity assessment needs a notified body',
                     'Privately built max 250 g: no class requirements' ]
        if (sub === 'A2')
            return [ 'C2: MTOM < 4 kg, max speed 19 m/s, selectable low-speed mode (class mode max 3 m/s) (Annex Part 3)',
                     'Reliability and link: C2 link protected against unauthorised access, mechanical strength (propeller/system resilience), direct remote ID, geo-awareness, noise limit',
                     'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                     'Means of compliance: EN 4709-001:2026; C5/C6 (used for STS) are covered by Parts 16/17 and assessed via conformity assessment (Module A with standards, or a notified body)',
                     'Privately built UA cannot fly A2: A2 requires a class C2 marked UA (UAS.OPEN.030(3)) - a privately built UA flies A1 (under 250 g) or A3 instead' ]
        if (sub === 'A3')
            return [ 'C3: MTOM < 25 kg, dimension < 3 m, no class speed cap, controllable in wind/modes (Annex Part 4)',
                     'Reliability and link: lost-link procedure, C2 link protected against unauthorised access (unless tethered), direct remote ID (unless tethered), geo-awareness, sound power level indicated',
                     'C4: MTOM < 25 kg, no class speed cap, direct manual control only - no automatic control modes beyond stabilisation and lost-link assistance, no remote ID/geo-awareness needed (Annex Part 5)',
                     'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                     'Means of compliance: EN 4709-001:2026; C5/C6 (used for STS) are covered by Parts 16/17 and assessed via conformity assessment (Module A with standards, or a notified body)',
                     'Privately built max 25 kg: no class requirements (UAS.OPEN.040(4)(a))' ]
        return []
    }

    // -- Specific category: STS conditions per scenario (Art. 5, Appendix 1) --
    function stsConditionsFor(scenario) {
        if (scenario === 'STS-01')
            return [ 'VLOS at all times (UAS.STS-01.020(1)(a)), max height 120 m (UAS.STS-01.010), ground speed max 5 m/s for an untethered UA (UAS.STS-01.020(1)(d))',
                     'Flight over a controlled ground area: flight geography + contingency area (min 10 m) + ground risk buffer sized per the fixed table, 10-60 m (UAS.STS-01.020(1)(c))',
                     'No uninvolved persons in the operational volume - only involved persons inside the controlled area (UAS.STS-01.020(1)(c), Art. 2(21))',
                     'UA class C5 marked: MTOM max 25 kg, max dimension 3 m, flight termination system (reliable, predictable, independent of the autopilot), selectable speed/height limits, C2 link quality monitoring (Del. Reg. (EU) 2019/945, Part 16)',
                     'Remote pilot: A1/A3 certificate + STS theoretical exam + STS-01 practical skill training (UAS.STS-01.020(1)(e), (2))',
                     'Operator: operations manual with emergency and contingency procedures, insurance, operational declaration to the competent authority (Art. 5)',
                     'Declaration goes to the NAA of the state of registration; a copy to the NAA of the state of operation - the operation may start once the confirmation of receipt and completeness is issued (Art. 5)',
                     'No C5 UA? The same operation may be run under PDRA-S01 (no class label required, but an operational authorisation instead of a declaration)' ]
        if (scenario === 'STS-02')
            return [ 'BVLOS, but the UA is in the pilot\'s sight at launch and recovery; max 1 km from the remote pilot, 2 km with airspace observers (UAS.STS-02.020(4)-(6))',
                     'Sparsely populated environment; controlled ground area with contingency area and ground risk buffer (UAS.STS-02.020(2))',
                     'Max height 120 m; flight visibility above 5 km; pre-programmed contingency procedure when beyond 1 km (UAS.STS-02.020(3), (5))',
                     'UA class C6 marked: MTOM max 25 kg, max ground speed 50 m/s, programmable operational volume containment, independent flight termination forcing descent, programmable trajectory, continuous C2 link monitoring with alerts for degradation and loss (Del. Reg. (EU) 2019/945, Part 17)',
                     'Remote pilot: STS theoretical exam + STS-02 practical training; airspace observers trained and briefed (UAS.STS-02.020(7), (9))',
                     'Operator: operations manual with emergency and contingency procedures, insurance, operational declaration to the competent authority (Art. 5)',
                     'Declaration goes to the NAA of the state of registration; a copy to the NAA of the state of operation - the operation may start once the confirmation of receipt and completeness is issued (Art. 5)',
                     'No C6 UA? The same operation may be run under PDRA-S02 (no class label required, but an operational authorisation instead of a declaration)' ]
        return []
    }

    // -- Declaration checklist (Appendix 2 + 5, Reg. 2019/947) --
    function declarationChecklist() {
        return [ 'Fill in the operational declaration form (Appendix 2): operator registration number, operator name, UAS manufacturer, model and serial number',
                 'Tick the scenario you declare under: STS-01 or STS-02, and confirm insurance cover for every flight',
                 'One declaration can cover several UAS - not used at the same time in the same location, all bearing the correct class label (GM1 Appendix 2)',
                 'Prepare the operations manual per the Appendix 5 template, including emergency and contingency procedures',
                 'Submit the declaration to the NAA of your state of registration (in Denmark: Trafikstyrelsen); keep the confirmation of receipt',
                 'Remote pilot: STS theoretical exam + practical skill training from a recognised entity before operating' ]
    }

    // -- Reg. (EU) 2019/947: operator / remote pilot requirements --
    function operatorFor(category, sub) {
        if (category === 'none')
            return []
        if (category === 'A2')
            return [ 'Register as UAS operator before flying (Art. 14)',
                     'Remote pilot: A2 certificate of competency - theory exam + self-practical training (Art. 8(1), UAS.OPEN.030(2))',
                     'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                     'Mark the UA with the operator registration number (Art. 14(8))' ]
        if (category === 'A1' || category === 'A3')
            return (sub === 'A1-250g')
                ? [ 'Register as UAS operator before flying (Art. 14)',
                    'Below 250 g / C0: read the user manual - no certificate of competency required (Art. 8(1), UAS.OPEN.020(4)(a))',
                    'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                    'Mark the UA with the operator registration number (Art. 14(8))' ]
                : [ 'Register as UAS operator before flying (Art. 14)',
                    'Remote pilot: A1/A3 certificate of competency (online training + exam) - required for A1 with a class C1 UA (UAS.OPEN.020(4)(b)) and for all A3 flights (UAS.OPEN.040(3)) (Art. 8(1))',
                    'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                    'Mark the UA with the operator registration number (Art. 14(8))' ]
        return []
    }

    // -- The user's own input, echoed back for a complete overview --
    function inputSummary(a) {
        var yn = function (b) { return b ? "Yes" : "No" }
        var row = function (label, active) { return { isRow: true, label: label, active: !!active } }
        var m = a.massGrams !== undefined ? a.massGrams : 0
        var s = a.maxSpeedMs !== undefined ? a.maxSpeedMs : 0
        return [ row('UA mass: ' + m + ' g', true),
                 row('Max speed: ' + s + ' m/s', true),
                 row('VLOS: ' + yn(a.vlos), a.vlos),
                 row('Max height 120 m: ' + yn(a.maxHeightOk), a.maxHeightOk),
                 row('Overflies assemblies of people: ' + yn(a.overAssemblies), a.overAssemblies),
                 row('Drops objects: ' + yn(a.dropObjects), a.dropObjects),
                 row('30 m from uninvolved persons: ' + yn(a.uninvolved30m), a.uninvolved30m),
                 row('Low-speed mode (max 3 m/s): ' + yn(a.lowSpeed5ms), a.lowSpeed5ms),
                 row('150 m from residential/commercial/industrial/recreational areas: ' + yn(a.nearAssemblies150m), a.nearAssemblies150m),
                 row('BVLOS: ' + yn(a.bvlos), a.bvlos),
                 row('C5 class marking: ' + yn(a.classC5), a.classC5),
                 row('C6 class marking: ' + yn(a.classC6), a.classC6),
                 row('Controlled ground area: ' + yn(a.controlledArea), a.controlledArea),
                 row('Sparsely populated environment: ' + yn(a.sparselyPopulated), a.sparselyPopulated),
                 row('Within 1 km of remote pilot: ' + yn(a.within1km), a.within1km) ]
    }

    // -- Eksport: samlet vurderingsrapport som tekst --
    function buildReport() {
        var open = result && result.category !== 'none'
        var scen = stsResult ? stsResult.scenario : null
        var L = []
        L.push('UAS GUIDE - ASSESSMENT REPORT')
        L.push('Generated: ' + new Date().toISOString())
        L.push('')
        L.push('=== UA CHARACTERISTICS AND INPUT ===')
        var inp = inputSummary(answers)
        for (var i = 0; i < inp.length; ++i)
            L.push('- ' + inp[i].label)
        L.push('')
        L.push('=== RESULT ===')
        if (open)
            L.push('Fits Open subcategory ' + result.category + (result.sub ? ' (' + result.sub + ')' : ''))
        else if (scen)
            L.push('Fits ' + scen + ' (Specific category)')
        else
            L.push('Does not fit the Open category or a standard scenario - a full SORA authorisation is required (Art. 5(1)-(2))')
        var rs = result ? result.reasons : []
        for (var j = 0; j < rs.length; ++j)
            L.push('- ' + rs[j])
        L.push('')
        L.push('=== OPERATING CONDITIONS ===')
        var conds
        if (open)
            conds = conditionsFor(result.category, result.sub)
        else if (scen)
            conds = stsConditionsFor(scen)
        else
            conds = ['Full SORA operational authorisation needed (Art. 5(1)-(2)) - contact the competent authority']
        for (var k = 0; k < conds.length; ++k)
            L.push('- ' + conds[k])
        L.push('')
        L.push('=== UA CLASS REQUIREMENTS ===')
        var cls
        if (open) {
            cls = classLabelFor(result.sub)
        } else if (scen === 'STS-01' || scen === 'PDRA-S01') {
            cls = [ 'C5 (Annex Part 16, Del. Reg. (EU) 2020/1058): MTOM max 25 kg, max dimension 3 m; not fixed-wing unless tethered',
                    'Flight termination system: reliable, predictable, independent of the automatic flight control system',
                    'Selectable speed limit (max 5 m/s in STS-01) and selectable height limit',
                    'C2 link quality monitoring for the remote pilot',
                    scen === 'PDRA-S01' ? 'No C5 class marking needed - PDRA-S01 grants an operational authorisation instead of a declaration' : 'Conformity: Module A self-declaration (remote ID add-on included)' ]
        } else if (scen === 'STS-02' || scen === 'PDRA-S02') {
            cls = [ 'C6 (Annex Part 17, Del. Reg. (EU) 2020/1058): MTOM max 25 kg, max ground speed 50 m/s',
                    'Containment: means to prevent breaching the horizontal and vertical limits of a programmable operational volume',
                    'Independent flight termination that forces descent and prevents powered horizontal displacement',
                    'Programmable UA trajectory (waypoints fixed in advance) and continuous C2 link monitoring with alerts for degradation and loss',
                    'Position, speed and height data for the remote pilot and airspace observers',
                    scen === 'PDRA-S02' ? 'No C6 class marking needed - PDRA-S02 grants an operational authorisation instead of a declaration' : 'Conformity: Module A self-declaration (remote ID add-on included)' ]
        } else {
            cls = [ 'Class requirements depend on the SORA outcome (SAIL/GRC mitigations) - determined case by case' ]
        }
        for (var c = 0; c < cls.length; ++c)
            L.push('- ' + cls[c])
        L.push('')
        L.push('=== OPERATOR AND PILOT ===')
        var ops
        if (open)
            ops = operatorFor(result.category, result.sub)
        else if (scen)
            ops = stsConditionsFor(scen).slice(4, 7)
        else
            ops = [ 'Operational authorisation application to the competent authority (Art. 5, 12)' ]
        for (var o = 0; o < ops.length; ++o)
            L.push('- ' + ops[o])
        L.push('')
        if (scen && scen.indexOf('STS') === 0) {
            L.push('=== DECLARATION CHECKLIST ===')
            var dc = declarationChecklist()
            for (var d = 0; d < dc.length; ++d)
                L.push('- ' + dc[d])
            L.push('')
        }
        L.push('Generated by UAS Guide v0.2.33. Verify against Reg. (EU) 2019/947 and Del. Reg. (EU) 2019/945.')
        return L.join('\n')
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "Result" }

            // Collapsible "Your input" section - tap the header to show/hide
            Label {
                id: inputHeader
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                property bool expanded: false
                color: Theme.highlightColor
                font.pixelSize: Theme.fontSizeMedium
                text: expanded ? "Your input - tap to hide"
                                : "Your input - tap to show"

                MouseArea {
                    anchors.fill: parent
                    onClicked: inputHeader.expanded = !inputHeader.expanded
                }
            }

            Repeater {
                model: (answers && inputHeader.expanded) ? inputSummary(answers) : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: modelData.active ? Theme.primaryColor : Theme.secondaryColor
                    font.pixelSize: Theme.fontSizeExtraSmall
                    font.bold: modelData.active
                    visible: inputHeader.expanded
                    text: "• " + modelData.label
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                color: result && result.category !== 'none' ? Theme.highlightColor : Theme.errorColor
                font.pixelSize: Theme.fontSizeLarge
                text: !result ? "" : (result.category !== 'none'
                    ? "Fits Open subcategory " + result.category
                    : "Does not fit the Open category - use SORA (Specific)")
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: result && result.sub === 'A3-fallback'
                color: Theme.secondaryHighlightColor
                font.pixelSize: Theme.fontSizeSmall
                text: "Note: assigned via A3 because A2 distance rules could not be met."
            }

            Button {
                text: "Show operating picture"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: result
                onClicked: {
                    var open = result.category !== 'none'
                    var sub = result.sub
                    var scen = stsResult ? stsResult.scenario : null
                    var dist = ''
                    var area = ''
                    var speed = ''
                    var link = answers.vlos ? 'VLOS' : 'BVLOS'
                    if (open && result.category === 'A2') { dist = '30 m'; speed = 'Max 3 m/s in low-speed mode' }
                    if (open && result.category === 'A3') { dist = '150 m' }
                    if (scen === 'STS-01' || scen === 'PDRA-S01') { area = 'Controlled ground area'; link = 'VLOS'; speed = 'Max 5 m/s' }
                    if (scen === 'STS-02' || scen === 'PDRA-S02') { area = 'Controlled ground area'; link = 'BVLOS max 1 km' }
                    var facts
                    if (open)
                        facts = conditionsFor(result.category, sub).slice(0, 4)
                    else if (scen)
                        facts = stsConditionsFor(scen).slice(0, 4)
                    else
                        facts = ['Full SORA operational authorisation needed (Art. 5(1)-(2))']
                    pageStack.push("DiagramPage.qml", {
                        pageTitle: open ? ('Open ' + result.category) : (scen ? scen : 'Specific - SORA'),
                        linkLabel: link, distLabel: dist, areaLabel: area, speedLabel: speed, facts: facts })
                }
            }

            Button {
                text: "Export report"
                anchors.horizontalCenter: parent.horizontalCenter
                preferredWidth: Theme.buttonWidthLarge
                visible: result
                onClicked: pageStack.push("ReportPage.qml", { reportText: buildReport() })
            }

            Repeater {
                model: result ? result.reasons : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.secondaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: modelData
                }
            }

            SectionHeader {
                visible: result && result.category === 'none'
                text: "Specific category - STS and PDRA standard scenarios"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                visible: result && result.category === 'none' && stsResult && !stsResult.scenario
                color: Theme.errorColor
                font.pixelSize: Theme.fontSizeSmall
                text: "None of STS-01, STS-02, PDRA-S01 or PDRA-S02 fits on these answers - the missing requirements are listed below. Full SORA authorisation remains."
            }

            Repeater {
                model: result && result.category === 'none' && stsResult ? stsResult.reasons : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: stsResult && stsResult.scenario ? Theme.highlightColor : Theme.secondaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: modelData
                }
            }

            Repeater {
                model: result && result.category === 'none' && stsResult && stsResult.scenario ? stsConditionsFor(stsResult.scenario) : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.primaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader {
                visible: result && result.category === 'none' && stsResult && stsResult.scenario && stsResult.scenario.indexOf('STS') === 0
                text: "Declaration checklist (Appendix 2 and 5)"
            }

            Repeater {
                model: result && result.category === 'none' && stsResult && stsResult.scenario && stsResult.scenario.indexOf('STS') === 0 ? declarationChecklist() : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.primaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader {
                visible: result && result.category !== 'none'
                text: "Conditions and limitations (EU) 2019/947"
            }

            Repeater {
                model: result ? conditionsFor(result.category, result.sub) : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.primaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: "• " + modelData
                }
            }

            SectionHeader {
                visible: result && result.category !== 'none'
                text: "Product requirements (EU) 2019/945"
            }

            Repeater {
                model: result ? (result.category !== 'none' ? classLabelFor(result.sub) : []) : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.primaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: "• " + modelData
                }
            }

            SectionHeader {
                visible: result && result.category !== 'none'
                text: "Operator and pilot - (EU) 2019/947"
            }

            Repeater {
                model: result ? operatorFor(result.category, result.sub) : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    color: Theme.primaryColor
                    font.pixelSize: Theme.fontSizeSmall
                    text: "• " + modelData
                }
            }

            SectionHeader { text: "Before flying (state operations)" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                color: Theme.secondaryColor
                font.pixelSize: Theme.fontSizeSmall
                text: "This check is advisory. State flights fall outside Regulation (EU) 2019/947; the applicable military framework mirrors the Open category as MIL-UAS-OPEN (EDA Categorization Paper, 2024). Operating rules cite the Annex of Regulation (EU) 2019/947; class product requirements cite Delegated Regulation (EU) 2019/945, means of compliance via the EN 4709-001:2026 harmonised standard series. Confirm the outcome with your military aviation authority before operating."
            }
        }
    }
}
