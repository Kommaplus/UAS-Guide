#ifndef FILEIO_H
#define FILEIO_H

#include <QObject>

class FileIO : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString text READ text WRITE setText NOTIFY textChanged)

public:
    explicit FileIO(QObject *parent = 0);

    Q_INVOKABLE bool write(const QString &path) const;
    Q_INVOKABLE QString documentsPath() const;

    QString text() const { return m_text; }
    void setText(const QString &text);

signals:
    void textChanged();

private:
    QString m_text;
};

#endif // FILEIO_H
