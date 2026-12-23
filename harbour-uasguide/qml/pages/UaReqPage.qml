import QtQuick 2.0
import Sailfish.Silica 1.0
import "../uareq.js" as UaReq
import "../sora.js" as Sora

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
            PageHeader { title: "Technical requirements for the UA" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: "What the unmanned aircraft itself must satisfy, per operation context: the Open category, the STS standard scenarios, a SORA operational authorisation, and how manufacturers demonstrate compliance. The class label is only one part - registration marking, lights, payload and link requirements come from Regulation (EU) 2019/947."
            }

            Repeater {
                model: UaReq.UA_REQ

                Column {
                    width: column.width
                    spacing: Theme.paddingSmall

                    SectionHeader { text: modelData.title }

                    Label {
                        x: Theme.paddingLarge
                        width: parent.width - 2 * Theme.paddingLarge
                        wrapMode: Text.Wrap
                        font.pixelSize: Theme.fontSizeExtraSmall
                        color: Theme.secondaryColor
                        text: modelData.intro
                    }

                    Repeater {
                        model: modelData.items

                        Column {
                            width: column.width
                            spacing: 0

                            Label {
                                x: Theme.paddingLarge
                                width: column.width - 2 * Theme.paddingLarge
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeSmall
                                color: Theme.primaryColor
                                text: "\u2726 " + modelData.ref + ": " + modelData.text
                            }

                            // SAIL applicability for OSO items, rendered from
                            // the OSOS table in sora.js (single source of truth)
                            Label {
                                visible: typeof modelData.oso !== "undefined"
                                x: Theme.paddingLarge + Theme.paddingMedium
                                width: column.width - 2 * Theme.paddingLarge - Theme.paddingMedium
                                wrapMode: Text.Wrap
                                font.pixelSize: Theme.fontSizeExtraSmall
                                color: Theme.highlightColor
                                text: typeof modelData.oso !== "undefined"
                                      ? "SAIL applicability: " + Sora.osoLevelsText(modelData.oso)
                                      : ""
                            }
                        }
                    }
                }
            }
        }
    }
}
