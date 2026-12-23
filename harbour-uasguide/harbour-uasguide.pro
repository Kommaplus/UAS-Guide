# NOTICE:
#
# Application name defined in TARGET has a corresponding QML filename.
# If name defined in TARGET is changed, the following needs to be done
# to match new name:
#   - corresponding QML filename must be changed
#   - desktop icon filename must be changed
#   - desktop filename must be changed
#   - icon definition filename in desktop file must be changed
#   - translation filenames have to be changed

# The name of your application
TARGET = harbour-uasguide

CONFIG += sailfishapp sailfishapp_no_booster

SOURCES += src/harbour-uasguide.cpp \
    src/fileio.cpp
HEADERS += src/fileio.h

DISTFILES += qml/cover/CoverPage.qml \
    qml/aureq.js \
    qml/pages/MainPage.qml \
    qml/pages/MatchPage.qml \
    qml/pages/MatchReqPage.qml \
    qml/pages/UaInfoPage.qml \
    qml/pages/OpsQuestionsPage.qml \
    qml/pages/ResultPage.qml \
    qml/pages/HistoryPage.qml \
    qml/pages/HistoryDetailPage.qml \
    qml/pages/AboutPage.qml \
    qml/pages/SoraOpPage.qml \
    qml/pages/SoraGroundPage.qml \
    qml/pages/SoraAirPage.qml \
    qml/pages/SoraResultPage.qml \
    qml/pages/SoraSailPage.qml \
    qml/pages/SoraFtbPage.qml \
    qml/pages/MuastaPage.qml \
    qml/pages/UaReqPage.qml \
    qml/pages/TestPlanPage.qml \
    qml/pages/FigureItem.qml \
    qml/pages/FigurePage.qml \
    qml/pages/FoldNote.qml \
    qml/images/fig1-sora-process.png \
    qml/images/fig2-semantic-model.png \
    qml/images/fig3-semantic-model-graphical.png \
    qml/images/fig4-sora-process-phases.png \
    qml/images/fig5-grc-footprint.png \
    qml/images/fig6-arc-assignment.png \
    qml/images/fig7-adjacent-area.jpg \
    qml/logic.js \
    qml/category.js \
    qml/sora.js \
    qml/muasta.js \
    qml/reqstate.js \
    qml/storage.js \
    qml/uareq.js \
    qml/testplan.js \
    rpm/harbour-uasguide.yaml \
    harbour-uasguide.desktop \

SAILFISHAPP_ICONS = 86x86 108x108 128x128 172x172

# to disable building translations every time, comment out the
# following CONFIG line
CONFIG += sailfishapp_i18n

# German translation is enabled as an example. If you aren't
# planning to localize your app, remember to comment out the
# following TRANSLATIONS line. And also do not forget to
# modify the localized app name in the the .desktop file.
TRANSLATIONS += translations/harbour-uasguide-de.ts

