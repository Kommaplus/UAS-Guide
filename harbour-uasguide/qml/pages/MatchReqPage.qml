import QtQuick 2.0
import Sailfish.Silica 1.0
import "../category.js" as Category

// Technical UA requirements per found category (v0.2.10): what the
// manufacturer must document, with precise references. Reached from
// the category match page via its verdict.
Page {
    id: page

    property string verdictId: 'UNKNOWN'
    property var req: null

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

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
                text: page.req ? page.req.label : ""
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: page.req ? page.req.intro : ""
            }

            Repeater {
                model: page.req ? page.req.sections : []
                Column {
                    width: parent.width
                    spacing: Theme.paddingSmall

                    SectionHeader { text: modelData.title }

                    Repeater {
                        model: modelData.items
                        TextSwitch {
                            width: parent.width
                            text: modelData.req
                            description: modelData.ref
                        }
                    }
                }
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
    Component.onCompleted: updateReq()

    function updateReq() {
        req = Category.uaReq(verdictId)
    }
}
