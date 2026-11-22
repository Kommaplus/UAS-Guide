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
            menu: ContextMenu {
                MenuItem {
                    text: "Delete"
                    onClicked: Remorse.promptAction(delegate, "Deleting", function () {
                        Storage.remove(model.dt)
                        historyModel.remove(model.index)
                    })
                }
            }
            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap
                text: new Date(model.dt).toLocaleString(Qt.locale(), "dd MMM yyyy hh:mm") +
                       "  -  " + (model.category === 'none' ? 'Specific (SORA)' : 'Open ' + model.category)
                color: delegate.highlighted ? Theme.highlightColor : Theme.primaryColor
            }
        }

        ViewPlaceholder {
            enabled: listView.count === 0
            text: "No previous assessments"
            hintText: "Start a new Open category check"
        }

        Component.onCompleted: {
            var rows = Storage.load()
            for (var i = 0; i < rows.length; ++i)
                historyModel.append(rows[i])
        }
    }
}
