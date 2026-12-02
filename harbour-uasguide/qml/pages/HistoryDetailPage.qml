import QtQuick 2.0
import Sailfish.Silica 1.0
import "../storage.js" as Storage

// Detail view (v0.2.12) for a saved assessment from the history
// list: the stored category plus the summary lines captured when
// the assessment was saved.
Page {
    id: page

    property string dt: ""
    property var entry: null

    function catLabel(c) {
        return c.indexOf("SORA") === 0 ? c
             : (c === 'none' ? 'Specific (SORA)' : 'Open ' + c)
    }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader {
                title: page.entry ? page.catLabel(page.entry.category) : "Assessment"
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: page.entry
                      ? new Date(page.entry.dt).toLocaleString(Qt.locale(), "dd MMM yyyy hh:mm")
                      : ""
            }

            Repeater {
                model: page.entry !== null ? page.entry.reasons : []
                Label {
                    x: Theme.paddingLarge
                    width: parent.width - 2 * Theme.paddingLarge
                    wrapMode: Text.Wrap
                    font.pixelSize: Theme.fontSizeSmall
                    color: Theme.primaryColor
                    text: modelData
                }
            }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                visible: page.entry !== null && page.entry.reasons.length === 0
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: "No stored details for this assessment."
            }
        }
    }

    Component.onCompleted: page.entry = Storage.loadOne(dt)
}
