import QtQuick 2.0
import Sailfish.Silica 1.0
import "../logic.js" as Logic

Dialog {
    id: page

    property var answers: ({})
    property var result: null

    // -- Regulation (EU) 2019/947, Annex Part A: operating rules per subcategory --
    function conditionsFor(category, sub) {
        if (category === 'A1')
            return sub === 'A1-250g'
                ? [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                    'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                    'Never overfly assemblies of people (UAS.open.010, UAS.open.020)',
                    'Below 250 g: may briefly overfly uninvolved persons, but never assemblies (UAS.open.020)',
                    'No dropping or disseminating of objects (UAS.open.010)',
                    'Class C0 or privately built UA (Commission Delegated Regulation (EU) 2019/945)' ]
                : [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                    'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                    'Never overfly uninvolved persons - end the flight if they approach (UAS.open.020)',
                    'Never overfly assemblies of people (UAS.open.010, UAS.open.020)',
                    'No dropping or disseminating of objects (UAS.open.010)',
                    'Class C1 (or C0) or privately built UA (Del. Reg. (EU) 2019/945)' ]
        if (category === 'A2')
            return [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                    'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                    'Keep at least 30 m lateral distance from uninvolved persons (UAS.open.030)',
                    '  - or 5 m when flying with low-speed mode selected, max 5 m/s (UAS.open.030)',
                    'Never overfly uninvolved persons or assemblies of people (UAS.open.010, UAS.open.030)',
                    'No dropping or disseminating of objects (UAS.open.010)',
                    'UA maximum 4 kg: class C2 marked or privately built (UAS.open.030)' ]
        if (category === 'A3')
            return [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                    'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                    'Fly at least 150 m horizontally from residential, commercial, industrial and recreational areas (UAS.open.040)',
                    'Fly at least 150 m horizontally from assemblies of people (UAS.open.010, UAS.open.040)',
                    'Operate only where no uninvolved persons are expected within the range of the UA (UAS.open.040)',
                    'No dropping or disseminating of objects (UAS.open.010)',
                    'UA maximum 25 kg: class C2/C3/C4 marked or privately built (UAS.open.040)' ]
        return []
    }

    // -- Del. Reg. (EU) 2019/945: technical product requirements per class --
    function classLabelFor(sub) {
        if (sub === 'A3-fallback') sub = 'A3'
        if (sub === 'A1-250g')
            return [ 'C0: MTOM < 250 g, max speed 19 m/s, max height 120 m by design, no sharp edges, geo-awareness (zone warning), predictable lost-link behaviour, safe control (Annex V)',
                     'Documentation: CE marking, EU declaration of conformity, C0 class label affixed, user manual + EASA consumer information (Art. 5, 13, 16)',
                     'Means of compliance: harmonised standard EN 4709-001:2026 series (test thresholds for mass, speed, height, edges)',
                     'Privately built max 250 g: no class requirements - exempt (Annex V)' ]
        if (sub === 'A1')
            return [ 'C1: MTOM < 900 g (alternatively: < 80 J head-impact energy at terminal velocity), max speed 19 m/s, direct remote ID, geo-awareness, height warning, noise limit (Annex VI)',
                     'C0 also satisfies A1; C2/C3 may be used in A1 (Annex I)',
                     'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                     'Means of compliance: EN 4709-001:2026 series (incl. 80 J impact-energy test protocol)',
                     'Privately built max 250 g: no class requirements' ]
        if (sub === 'A2')
            return [ 'C2: MTOM < 4 kg, selectable low-speed mode max 5 m/s, direct remote ID, geo-awareness, mechanical strength (propeller/system resilience), noise limit (Annex VII)',
                     'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                     'Means of compliance: EN 4709-001:2026 series',
                     'Privately built max 4 kg: no class label, but pilot then needs the A2 certificate of competency to fly in A2 (UAS.open.060(1)(b))' ]
        if (sub === 'A3')
            return [ 'C3: MTOM < 25 kg, dimension < 3 m, direct remote ID, geo-awareness, lost-link procedure, controllable in wind/modes (Annex VIII)',
                     'C4: MTOM < 25 kg, direct manual control - no automatic control modes beyond stabilisation, no remote ID/geo-awareness needed (Annex IX)',
                     'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                     'Means of compliance: EN 4709-001:2026 series',
                     'Privately built max 25 kg: no class requirements (UAS.open.060(2))' ]
        return []
    }

    // -- Reg. (EU) 2019/947: operator / remote pilot requirements --
    function operatorFor(category, sub) {
        if (category === 'none')
            return []
        if (category === 'A2')
            return [ 'Register as UAS operator before flying (Art. 14)',
                     'Remote pilot: A2 certificate of competency - theory exam + self-practical training (Art. 8, UAS.open.060(1)(b))',
                     'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                     'Mark the UA with the operator registration number (Art. 14(5))' ]
        if (category === 'A1' || category === 'A3')
            return (sub === 'A1-250g')
                ? [ 'Register as UAS operator before flying (Art. 14)',
                    'Below 250 g / C0: read the user manual - no certificate of competency required (Art. 8(2))',
                    'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                    'Mark the UA with the operator registration number (Art. 14(5))' ]
                : [ 'Register as UAS operator before flying (Art. 14)',
                    'Remote pilot: A1/A3 certificate of competency (online training + exam) required to fly beyond 100 m / above 120 m (Art. 8(2))',
                    'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                    'Mark the UA with the operator registration number (Art. 14(5))' ]
        return []
    }

    // -- The user's own input, echoed back for a complete overview --
    function inputSummary(a) {
        var yn = function (b) { return b ? "Yes" : "No" }
        var m = a.massGrams !== undefined ? a.massGrams : 0
        var s = a.maxSpeedMs !== undefined ? a.maxSpeedMs : 0
        return [ 'UA mass: ' + m + ' g',
                 'Max speed: ' + s + ' m/s',
                 'VLOS: ' + yn(a.vlos),
                 'Max height 120 m: ' + yn(a.maxHeightOk),
                 'Overflies assemblies of people: ' + yn(a.overAssemblies),
                 'Drops objects: ' + yn(a.dropObjects),
                 '30 m from uninvolved persons: ' + yn(a.uninvolved30m),
                 'Low-speed mode (max 5 m/s): ' + yn(a.lowSpeed5ms),
                 '150 m from assemblies/built-up areas: ' + yn(a.nearAssemblies150m),
                 'BVLOS: ' + yn(a.bvlos) ]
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
                    color: Theme.secondaryColor
                    font.pixelSize: Theme.fontSizeExtraSmall
                    visible: inputHeader.expanded
                    text: "• " + modelData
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
