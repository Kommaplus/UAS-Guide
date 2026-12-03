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

                text: "UAS Guide 0.2.14\n\nA walkthrough tool for UAS operation category checks with a C0-C6 class reference and a full JARUS SORA 2.5 risk analysis wizard, based on Regulation (EU) 2019/947 (Open and Specific categories), JARUS SORA 2.5 (2024) and the EDA/MAWA Categorization Paper for military UAS operations (2024).\n\nThe category match page takes the data you have and shows which category fits best - Open A1/A2/A3, Specific STS/PDRA or a SORA operational authorisation - plus what it would take to move to a lighter category, and the technical requirements the manufacturer must document for that category. Swarm operations (more than one UA per remote pilot) are handled explicitly: they are outside the Open category assumption and not allowed under STS/PDRA, so they route to a Specific-category authorisation covering the whole fleet. Previous assessments can be opened from the history list to review their stored summary. The technical requirements checklist can be ticked and exported with the tick marks as one text, ready to send to the operator or the manufacturer. Only the requirements relevant to the entered data are shown, and a note explains whenever several options remain open. A drop function, which no class marking covers, appears as its own section with the SORA Annex E.3 functional-test-based reliability route when dropping is selected. Every unticked requirement gets a suggested mitigation or workaround - an operational restriction, a test over a controlled area, a deviation request or an alternative proof such as the FTB route - so a test or development flight can be made possible without exposing people to undue risk, and the suggestions are included in the export. The SORA analysis implements Main Body Steps 1-10 (iGRC and final GRC per Table 2/5, ARC and strategic mitigations, TMPR, SAIL per Table 7, containment per Tables 8-13, OSO robustness per Table 14) and produces a Phase 1 application summary following the Annex A template. The SAIL quick check answers which SAIL you get from partial data and what it takes to reach a lower one. The FTB reliability route (Annex E section E.3) shows how reliability can be proven with functional flight testing instead of design documentation, up to SAIL IV. The military UAS technical approval section prepares the data for MAA-NOR Form MUASTA (Norwegian Military Airworthiness Authority), including the kinetic energy calculation and the documentation matrix of blocks 5.19-5.25.\n\nFigures 1-7 on the SORA pages are reproduced from the JARUS SORA 2.5 Main Body (public release) for illustration purposes; all rights remain with JARUS.\n\nThis app is advisory guidance only. It is not a means of compliance and does not replace coordination with the competent authority."
            }
        }
    }
}

