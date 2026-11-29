#include "fileio.h"

#include <QFile>
#include <QDir>
#include <QTextStream>
#include <QStandardPaths>

FileIO::FileIO(QObject *parent) : QObject(parent) { }

// Skriver den aktuelle tekst (UTF-8) til den angivne sti.
bool FileIO::write(const QString &path) const
{
    QFile file(path);
    if (!file.open(QIODevice::WriteOnly | QIODevice::Truncate | QIODevice::Text))
        return false;
    QTextStream out(&file);
    out.setCodec("UTF-8");
    out << m_text;
    file.close();
    return true;
}

// Documents-mappen paa telefonen.
QString FileIO::documentsPath() const
{
    QString path = QStandardPaths::writableLocation(QStandardPaths::DocumentsLocation);
    if (path.isEmpty())
        path = QDir::homePath() + QLatin1String("/Documents");
    return path;
}

void FileIO::setText(const QString &text)
{
    if (text != m_text) {
        m_text = text;
        emit textChanged();
    }
}
