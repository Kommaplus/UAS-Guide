TARGET = harbour-uasguide

CONFIG += sailfishapp

qml_files.files = qml/UASGuideMain.qml \
    qml/cover/UASGuideCover.qml \
    qml/logic.js \
    qml/storage.js \
    qml/pages/MainPage.qml \
    qml/pages/UaInfoPage.qml \
    qml/pages/OpsQuestionsPage.qml \
    qml/pages/ResultPage.qml \
    qml/pages/HistoryPage.qml \
    qml/pages/AboutPage.qml
qml_files.path = /usr/share/$$TARGET/qml
INSTALLS += qml_files

icon_86.files = icons/86.png
icon_86.path = /usr/share/$$TARGET
INSTALLS += icon_86

desktopfile.files = packaging/harbour-uasguide.desktop
desktopfile.path = /usr/share/applications
INSTALLS += desktopfile
