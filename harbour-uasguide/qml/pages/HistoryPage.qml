import QtQuick 2.0
import Sailfish.Silica 1.0
import "../storage.js" as Storage

Page {
    id: page

    SilicaListView {
        id: listView
        anchors.fill: parent
        model: ListModel { id: historyModel }

        header: PageHeader { title: "Previous assessments" }

        PullDownMenu {
            MenuItem {
                text: "Clear history"
                onClicked: Remorse.popupAction(page, "Clearing", function () {
                    Storage.clear()
                    historyModel.clear()
                })
            }
        }

        delegate: ListItem {
            id: delegate
            onClicked: pageStack.push("HistoryDetailPage.qml", { dt: dt })
            menu: ContextMenu {
                MenuItem {
                    text: "Delete"
                    onClicked: Remorse.promptAction(delegate, "Deleting", function () {
                        Storage.remove(dt)
                        historyModel.remove(index)
                    })
                }
            }
            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                text: new Date(dt).toLocaleString(Qt.locale(), "dd MMM yyyy hh:mm") +
                       "  -  " +
                       (category.indexOf("SORA") === 0 ? category
                        : category === 'none' ? 'Specific (SORA)' : 'Open ' + category)
                color: delegate.highlighted ? Theme.highlightColor : Theme.primaryColor
            }
        }

        ViewPlaceholder {
            enabled: listView.count === 0
            text: "No previous assessments"
            hintText: "Start a new Open category check or a SORA 2.5 analysis"
        }

        Component.onCompleted: {
            var rows = Storage.load()
            for (var i = rows.length - 1; i >= 0; --i)
                historyModel.append(rows[i])
        }
    }
}

