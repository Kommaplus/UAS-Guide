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

                text: "UAS Guide 0.2.31\n\nA walkthrough tool for UAS operation category checks with a C0-C6 class reference and a full JARUS SORA 2.5 risk analysis wizard, based on Regulation (EU) 2019/947 (Open and Specific categories), JARUS SORA 2.5 (2024) and the EDA/MAWA Categorization Paper for military UAS operations (2024).\n\nThe category match page takes the data you have and shows which category fits best - Open A1/A2/A3, Specific STS/PDRA or a SORA operational authorisation - plus what it would take to move to a lighter category, and the technical requirements the manufacturer must document for that category. The class speed limits are checked too: above 19 m/s only a class C3/C4 UA (no speed limit in the marking) or a privately built UA can fly Open A3, and above 50 m/s ground speed the C6 marking is out of reach (Annex Part 17). Class and mass are cross-checked too: a marking that cannot match the entered mass (C0 under 250 g, C1 under 900 g, C2 under 4 kg, C3 to C6 under 25 kg) gives a warning under the class selector, the low-speed mode confirmation is cross-checked against the entered maximum speed, and the verdict headline states the actual route: a declaration with a C5/C6 marking, otherwise the PDRA-S01/S02 operational authorisation. Swarm operations (more than one UA per remote pilot) are handled explicitly: they are outside the Open category assumption and not allowed under STS/PDRA, so they route to a Specific-category authorisation covering the whole fleet. Dropping of objects is treated the same way: it is banned in the Open category (Art. 4(1)(f)) and the PDRA conditions exclude it (except dropping in connection with agricultural, horticultural or forestry activities), so it routes to a SORA authorisation. Previous assessments can be opened from the history list to review their stored summary. The technical requirements checklist gives every requirement its own evidence field: what document, measurement or appendix (e.g. Bilag 3: weight log) proves it. Each requirement is answered with one of three statuses - documented, complied but not yet documented (practice and paperwork kept apart), or not complied with its mitigation - and the export and the summary line state all three counts separately. Checklists can also be kept per drone: pick a drone from your fleet at the top of the requirements page, and its answers, evidence and export are stored and reloaded separately on the phone, with the drone named in the export. The export renders as a table right in the app, reads as clean status blocks in a plain-text email, and saves to Documents as a styled PDF table that opens everywhere - on the PC, in Nextcloud, on the phone and in any email - ready to send or print. Every evidence entry you have written is also collected into an appendix list at the end of the document, so a short reference in the table (e.g. Bilag 3) is explained once, with the requirement numbers it documents. Only the requirements relevant to the entered data are shown, and a note explains whenever several options remain open. A drop function, which no class marking covers, appears as its own section with the SORA Annex E.3 functional-test-based reliability route when dropping is selected. Every unticked requirement gets a suggested mitigation or workaround - an operational restriction, a test over a controlled area, a deviation request or an alternative proof such as the FTB route - so a test or development flight can be made possible without exposing people to undue risk, and the suggestions are included in the export. The SORA analysis implements Main Body Steps 1-10 (iGRC and final GRC per Table 2/5, ARC and strategic mitigations, TMPR, SAIL per Table 7, containment per Tables 8-13, OSO robustness per Table 14) and produces a Phase 1 application summary following the Annex A template. The SAIL quick check answers which SAIL you get from partial data and what it takes to reach a lower one. The match page's SORA estimate states the containment robustness the estimated SAIL points to (Main Body Tables 8-13) and hands the entered UA data to the SAIL quick check and the full SORA wizard. The FTB reliability route (Annex E section E.3) shows how reliability can be proven with functional flight testing instead of design documentation, up to SAIL IV. The military UAS technical approval section prepares the data for MAA-NOR Form MUASTA (Norwegian Military Airworthiness Authority), including the kinetic energy calculation and the documentation matrix of blocks 5.19-5.25.\n\nFigures 1-7 on the SORA pages are reproduced from the JARUS SORA 2.5 Main Body (public release) for illustration purposes; all rights remain with JARUS.\n\nThis app is advisory guidance only. It is not a means of compliance and does not replace coordination with the competent authority."
            }
        }
    }
}

