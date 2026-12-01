import QtQuick 2.0
import Sailfish.Silica 1.0

Page {
    id: page

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingLarge
            PageHeader { title: "UA classes C0-C6" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: "Product classes per the Annex to Delegated Regulation (EU) 2019/945. The class label affixed by the manufacturer tells you where the UA may be flown under Regulation (EU) 2019/947 - Open subcategory or Specific standard scenarios."
            }

            SectionHeader { text: "C0 (Part 1) - enables A1" }
            ClassIllustration { klass: "C0" }
            Repeater {
                model: [ 'MTOM < 250 g including payload; max speed 19 m/s in level flight',
                         'Height max 120 m above the take-off point by design; electric power only; follow-me max 50 m',
                         'No sharp edges; predictable lost-link behaviour',
                         'No remote ID, geo-awareness or lighting required' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "C1 (Part 2) - enables A1" }
            ClassIllustration { klass: "C1" }
            Repeater {
                model: [ 'MTOM < 900 g, alternatively < 80 J head-impact energy at terminal velocity; max speed 19 m/s',
                         'Reliability: mechanical strength, predictable behaviour on loss of the C2 link, low-battery warning',
                         'Direct remote ID, geo-awareness, green flashing light',
                         'Sound power max 81 dB(A)' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "C2 (Part 3) - enables A2" }
            ClassIllustration { klass: "C2" }
            Repeater {
                model: [ 'MTOM < 4 kg; max speed 19 m/s',
                         'Selectable low-speed mode: the class mode limits to max 3 m/s (the A2 operational rule uses max 5 m/s)',
                         'Reliability and link: C2 link protected against unauthorised access, mechanical strength (propeller/system resilience)',
                         'Direct remote ID, geo-awareness, noise limits' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "C3 (Part 4) - enables A2 (under 4 kg) and A3" }
            ClassIllustration { klass: "C3" }
            Repeater {
                model: [ 'MTOM < 25 kg; characteristic dimension < 3 m; no class speed cap',
                         'Reliability and link: lost-link procedure, C2 link protected against unauthorised access (unless tethered)',
                         'Direct remote ID (unless tethered), geo-awareness',
                         'Sound power level indicated; controllable in wind and operating modes' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "C4 (Part 5) - enables A3" }
            ClassIllustration { klass: "C4" }
            Repeater {
                model: [ 'MTOM < 25 kg; no class speed cap',
                         'Direct manual control only - no automatic control modes beyond stabilisation and lost-link assistance',
                         'No remote ID or geo-awareness required' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "C5 (Part 16, Reg. 2020/1058) - enables STS-01" }
            ClassIllustration { klass: "C5" }
            Repeater {
                model: [ 'Part 4 limits (MTOM < 25 kg, dimension < 3 m); not fixed-wing unless tethered',
                         'Flight termination system: reliable, predictable, independent of the automatic flight control system',
                         'Selectable speed limit - STS-01 requires max 5 m/s unless tethered; selectable height limit',
                         'C2 link quality monitoring for the remote pilot' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.highlightColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "C6 (Part 17, Reg. 2020/1058) - enables STS-02" }
            ClassIllustration { klass: "C6" }
            Repeater {
                model: [ 'Part 4 limits (MTOM < 25 kg, dimension < 3 m); max ground speed 50 m/s',
                         'Containment: means to prevent breaching the horizontal and vertical limits of a programmable operational volume',
                         'Independent flight termination that forces descent and prevents powered horizontal displacement',
                         'Programmable UA trajectory - the UA can fly a route fixed in advance (waypoints), which makes STS-02 BVLOS operations predictable, documented and contained within the operational volume',
                         'Continuous C2 link monitoring with alerts for link degradation and link loss',
                         'Position, speed and height data for the remote pilot and airspace observers' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.highlightColor
                    text: "\u2726 " + modelData
                }
            }

            SectionHeader { text: "Conformity and standards" }
            Repeater {
                model: [ 'Conformity routes: Module A self-declaration for C0, C4, C5 and C6 (and the remote ID add-on); C1-C3 require a notified body (Modules B+C or H)',
                         'Means of compliance: EN 4709-001:2026 (product requirements and verification, C0-C4), EN 4709-002:2023 (direct remote ID) and EN 4709-003:2026 (geo-awareness) - cited in the OJEU; C5/C6 follow Annex Parts 16/17 directly',
                         'Privately built UAS carry no class label - they fly under the private-build rules of the Open subcategory instead (Reg. (EU) 2019/947, Annex Part A, UAS.open.020-040; e.g. a privately built UAS below 250 g and 19 m/s may overfly uninvolved persons in A1)',
                         'No C5/C6 label? The same operations may be run under EASA PDRA-S01/S02 via an operational authorisation instead of a declaration' ]
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: "\u2022 " + modelData
                }
            }
        }
    }
}
