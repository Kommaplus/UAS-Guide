// LocalStorage wrapper: one table of assessment results plus one table
// of per-drone checklist answers (v0.2.31).
.pragma library
.import QtQuick.LocalStorage 2.0 as Sql

function db() {
    return Sql.LocalStorage.openDatabaseSync("UASGuide", "1", "UAS Guide storage", 10000)
}

function init() {
    db().transaction(function (tx) {
        tx.executeSql('CREATE TABLE IF NOT EXISTS results(dt TEXT, category TEXT, reasons TEXT)')
        tx.executeSql('CREATE TABLE IF NOT EXISTS drones(name TEXT PRIMARY KEY, data TEXT)')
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

// One assessment with its stored summary lines (v0.2.12).
function loadOne(dt) {
    var row = null
    db().readTransaction(function (tx) {
        var res = tx.executeSql('SELECT * FROM results WHERE dt = ?', [dt])
        if (res.rows.length > 0) {
            var item = res.rows.item(0)
            var reasons = []
            try {
                var parsed = JSON.parse(item.reasons)
                if (parsed && parsed.length !== undefined)
                    reasons = parsed
            } catch (e) {
                reasons = []
            }
            row = { dt: item.dt, category: item.category, reasons: reasons }
        }
    })
    return row
}

function remove(dt) {
    db().transaction(function (tx) {
        tx.executeSql('DELETE FROM results WHERE dt = ?', [dt])
    })
}

function clear() {
    db().transaction(function (tx) { tx.executeSql('DELETE FROM results') })
}

// ---- per-drone checklists (v0.2.31) ----
// data holds one JSON blob per drone: the { checked, ok, evidence }
// maps ReqState.droneJson() produces. ReqState stays in charge of the
// content; this file only stores and fetches it.

// Upsert one drone's answers.
function saveDrone(name, dataJson) {
    db().transaction(function (tx) {
        tx.executeSql('INSERT OR REPLACE INTO drones VALUES(?,?)', [name, dataJson])
    })
}

// All drone names, oldest first (insertion order by rowid).
function droneNames() {
    var names = []
    db().readTransaction(function (tx) {
        var res = tx.executeSql('SELECT name FROM drones ORDER BY rowid')
        for (var i = 0; i < res.rows.length; ++i)
            names.push(res.rows.item(i).name)
    })
    return names
}

// One drone's saved JSON blob, or '' when the drone has no saved
// answers yet.
function loadDrone(name) {
    var data = ''
    db().readTransaction(function (tx) {
        var res = tx.executeSql('SELECT data FROM drones WHERE name = ?', [name])
        if (res.rows.length > 0)
            data = res.rows.item(0).data
    })
    return data
}

function removeDrone(name) {
    db().transaction(function (tx) {
        tx.executeSql('DELETE FROM drones WHERE name = ?', [name])
    })
}
