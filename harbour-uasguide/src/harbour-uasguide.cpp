#include <QtQuick>
#include <QQuickView>
#include <QScopedPointer>
#include <QGuiApplication>
#include <sailfishapp/sailfishapp.h>

#include "fileio.h"

int main(int argc, char *argv[])
{
    QScopedPointer<QGuiApplication> app(SailfishApp::application(argc, argv));

    qmlRegisterType<FileIO>("Harbour.UASGuide", 1, 0, "FileIO");

    QScopedPointer<QQuickView> view(SailfishApp::createView());
    view->setSource(SailfishApp::pathTo(QStringLiteral("qml/harbour-uasguide.qml")));
    view->show();

    return app->exec();
}
