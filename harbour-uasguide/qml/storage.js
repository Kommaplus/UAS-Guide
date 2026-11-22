// LocalStorage wrapper: one table of assessment results.
.pragma library
.import QtQuick.LocalStorage 2.0 as Sql

function db() {
    return Sql.LocalStorage.openDatabaseSync("UASGuide", "1", "UAS Guide storage", 10000)
}

function init() {
    db().transaction(function (tx) {
        tx.executeSql('CREATE TABLE IF NOT EXISTS results(dt TEXT, category TEXT, reasons TEXT)')
    })
}
init()

function save(category, reasons) {
    var dt = new Date().toISOString()
    db().transaction(function (tx) {
        tx.executeSql('INSERT INTO results VALUES(?,?,?)', [dt, category, JSON.stringify(reasons)])
    })
    return dt
}

function load() {
    var rows = []
    db().readTransaction(function (tx) {
        var res = tx.executeSql('SELECT * FROM results ORDER BY dt DESC')
        for (var i = 0; i < res.rows.length; ++i)
            rows.push({ dt: res.rows.item(i).dt, category: res.rows.item(i).category })
    })
    return rows
}

function remove(dt) {
    db().transaction(function (tx) {
        tx.executeSql('DELETE FROM results WHERE dt = ?', [dt])
    })
}

function clear() {
    db().transaction(function (tx) { tx.executeSql('DELETE FROM results') })
}
