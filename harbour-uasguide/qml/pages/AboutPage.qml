import QtQuick 2.0
import Sailfish.Silica 1.0

Page {
    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height
        VerticalScrollDecorator { }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: "About" }

            Label {
                x: Theme.paddingLarge
                width: parent.width - 2 * Theme.paddingLarge
                wrapMode: Text.Wrap

                text: "UAS Guide 0.1.7\n\nA walkthrough tool for UAS operation category checks with a C0-C6 class reference, based on Regulation (EU) 2019/947 (Open category), JARUS SORA 2.5 (2024) and the EDA/MAWA Categorization Paper for military UAS operations (2024).\n\nThis app is advisory guidance only. It is not a means of compliance and does not replace coordination with the competent authority."
            }
        }
    }
}
