// Machine test of reqstate.js - the tick state and export builder
// for the technical-requirements checklist (v0.2.13).
// Run: node test-reqstate.js
load = function () {}
var fs = require('fs')
var _src = fs.readFileSync(__dirname + '/qml/reqstate.js', 'utf8')
eval(_src.replace('.pragma library', ''))
_src = fs.readFileSync(__dirname + '/qml/category.js', 'utf8')
eval(_src.replace('.pragma library', ''))

var pass = 0, fail = 0
function eq(name, got, want) {
    var g = JSON.stringify(got), w = JSON.stringify(want)
    if (g === w) { ++pass; console.log('PASS ' + name) }
    else { ++fail; console.log('FAIL ' + name + ': got ' + g + ' want ' + w) }
}
function has(name, hay, needle) {
    eq(name, hay.indexOf(needle) !== -1, true)
}

// --- tick state store ---
eq('unchecked by default', isChecked('A2', 0, 0), false)
setChecked('A2', 0, 0, true)
eq('roundtrip after set', isChecked('A2', 0, 0), true)
eq('state is keyed per category', isChecked('A3', 0, 0), false)
setChecked('A2', 0, 0, false)
eq('unset works', isChecked('A2', 0, 0), false)
setChecked('A2', 1, 2, true)
clear('A2')
eq('clear removes the entries of that category', isChecked('A2', 1, 2), false)

// --- counts on a real UA_REQ entry ---
var a2 = uaReq('A2')
var total2 = countTotal(a2)
eq('total counts every item', total2 > 10, true)
eq('nothing documented initially', countChecked(a2), 0)
setChecked('A2', 0, 0, true)
setChecked('A2', 0, 1, true)
eq('counts two documented', countChecked(a2), 2)

// --- export with mixed ticks ---
var txt = exportText(a2)
has('export header', txt, 'Technical requirements checklist')
has('export category label', txt, 'Open A2')
has('export timestamp', txt, 'Exported: 20')
has('export documented count', txt, '2 of ' + total2 + ' requirements')
has('checked item marked [x]', txt, '[x] ')
has('unchecked item marked [ ]', txt, '[ ] ')
has('references included', txt, '(Annex Part 3)')
has('section title in export', txt, a2.sections[0].title)
has('still-to-document list present', txt, 'Still to document:')
has('advisory footer in export', txt, 'Advisory only')

// --- fully documented export ---
var a1 = uaReq('A1')
for (var s = 0; s < a1.sections.length; ++s)
    for (var i = 0; i < a1.sections[s].items.length; ++i)
        setChecked('A1', s, i, true)
var txt2 = exportText(a1)
has('all documented count', txt2, 'Documented: ' + countTotal(a1) + ' of ' + countTotal(a1) + ' requirements')
has('none missing message', txt2, '(none - all requirements documented)')
clear('A1')

// --- the UNKNOWN entry exports without crashing ---
var unk = uaReq('UNKNOWN')
var txt3 = exportText(unk)
eq('unknown export runs', txt3.length > 0, true)
has('unknown has zero total', txt3, '0 of 0 requirements')

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
