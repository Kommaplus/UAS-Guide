// Machine test of category.js - the cross-category matcher.
// Cross-checks verdicts against logic.js (Open + STS engines).
// Run: node test-category.js
load = function () {}
var fs = require('fs')
var _src = fs.readFileSync(__dirname + '/qml/logic.js', 'utf8')
eval(_src.replace('.pragma library', ''))
_src = fs.readFileSync(__dirname + '/qml/category.js', 'utf8')
eval(_src.replace('.pragma library', ''))
_src = fs.readFileSync(__dirname + '/qml/sora.js', 'utf8')
eval(_src.replace('.pragma library', ''))

var pass = 0, fail = 0
function eq(name, got, want) {
    var g = JSON.stringify(got), w = JSON.stringify(want)
    if (g === w) { ++pass; console.log('PASS ' + name) }
    else { ++fail; console.log('FAIL ' + name + ': got ' + g + ' want ' + w) }
}
function has(name, arr, needle) {
    var found = false
    for (var i = 0; i < arr.length; ++i)
        if (arr[i].indexOf(needle) !== -1) found = true
    eq(name, found, true)
}

// default drone: 2 kg, all distances confirmed
function mk(o) {
    var d = { massKg: 2, speedMs: 10, vlos: true, bvlos: false,
              maxHeightOk: true, overAssemblies: false, dropObjects: false,
              uninvolved30m: true, lowSpeed5ms: false, nearAssemblies150m: true,
              controlledArea: false, sparselyPopulated: false, within1km: false,
              classC5: false, classC6: false }
    for (var k in o) d[k] = o[k]
    return d
}
function classifyOf(d) {
    return classify({
        massGrams: Math.round(d.massKg * 1000), maxSpeedMs: d.speedMs,
        vlos: d.vlos, bvlos: d.bvlos, maxHeightOk: d.maxHeightOk,
        overAssemblies: d.overAssemblies, nearAssemblies150m: d.nearAssemblies150m,
        uninvolved30m: d.uninvolved30m, lowSpeed5ms: d.lowSpeed5ms,
        dropObjects: d.dropObjects
    })
}
function stsOf(d) {
    return stsCheck({
        massGrams: Math.round(d.massKg * 1000), maxSpeedMs: d.speedMs,
        vlos: d.vlos, bvlos: d.bvlos, maxHeightOk: d.maxHeightOk,
        controlledArea: d.controlledArea, sparselyPopulated: d.sparselyPopulated,
        within1km: d.within1km, classC5: d.classC5, classC6: d.classC6
    })
}

// --- Open ladder ---
var m1 = matchCategory(mk({}))
eq('2 kg with 30 m distance: A2', m1.verdict.id, 'A2')
eq('cross-check 2 kg vs classify', classifyOf(mk({})).category, 'A2')

var m2 = matchCategory(mk({ massKg: 0.25 }))
eq('250 g: A1', m2.verdict.id, 'A1')
eq('cross-check 250 g vs classify', classifyOf(mk({ massKg: 0.25 })).category, 'A1')

var m3 = matchCategory(mk({ uninvolved30m: false, lowSpeed5ms: true }))
eq('2 kg low-speed: A2', m3.verdict.id, 'A2')
eq('cross-check low-speed vs classify', classifyOf(mk({ uninvolved30m: false, lowSpeed5ms: true })).category, 'A2')

var m4 = matchCategory(mk({ uninvolved30m: false }))
eq('2 kg no distances: A3', m4.verdict.id, 'A3')
eq('cross-check A3-fallback vs classify', classifyOf(mk({ uninvolved30m: false })).category, 'A3')

var m5 = matchCategory(mk({ uninvolved30m: false, nearAssemblies150m: false }))
eq('2 kg nothing confirmed: SORA', m5.verdict.id, 'SORA')
eq('cross-check none vs classify', classifyOf(mk({ uninvolved30m: false, nearAssemblies150m: false })).category, 'none')

var m6 = matchCategory(mk({ massKg: 10 }))
eq('10 kg: A3', m6.verdict.id, 'A3')
eq('cross-check 10 kg vs classify', classifyOf(mk({ massKg: 10 })).category, 'A3')

var m7 = matchCategory(mk({ massKg: 30 }))
eq('30 kg: SORA', m7.verdict.id, 'SORA')
eq('cross-check 30 kg vs classify', classifyOf(mk({ massKg: 30 })).category, 'none')
eq('30 kg missing list empty', m7.missing.length, 0)

var m8 = matchCategory(mk({ massKg: 0.85 }))
eq('850 g: A1', m8.verdict.id, 'A1')

// absolute gates
var m9 = matchCategory(mk({ bvlos: true }))
eq('BVLOS: no Open', m9.verdict.id, 'SORA')
has('BVLOS blocks every Open row', m9.rows.map(function (r) { return r.reasons.join(' ') }), 'BVLOS')

var m10 = matchCategory(mk({ maxHeightOk: false, nearAssemblies150m: false }))
eq('over 120 m: SORA', m10.verdict.id, 'SORA')

var m11 = matchCategory(mk({ overAssemblies: true }))
eq('over assemblies: SORA', m11.verdict.id, 'SORA')

var m12 = matchCategory(mk({ dropObjects: true }))
eq('drop objects: SORA', m12.verdict.id, 'SORA')

var m13 = matchCategory(mk({ vlos: false, bvlos: false }))
eq('EVLOS: not Open', m13.verdict.id, 'SORA')
has('EVLOS blocks with VLOS reason', m13.rows.map(function (r) { return r.reasons.join(' ') }), 'VLOS')

// --- STS ---
var m14 = matchCategory(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 4, controlledArea: true, classC5: true }))
eq('STS-01 as verdict', m14.verdict.id, 'STS01')
eq('cross-check STS-01', stsOf(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 4, controlledArea: true, classC5: true })).scenario, 'STS-01')

var m15 = matchCategory(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 4, controlledArea: true }))
eq('PDRA-S01 as verdict', m15.verdict.id, 'STS01')
eq('STS-01 reasons mention PDRA-S01', m15.rows[3].reasons[0].indexOf('PDRA-S01') !== -1, true)

var m16 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true, uninvolved30m: false, nearAssemblies150m: false }))
eq('STS-02 as verdict', m16.verdict.id, 'STS02')
eq('cross-check STS-02', stsOf(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true })).scenario, 'STS-02')

var m17 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, uninvolved30m: false, nearAssemblies150m: false }))
eq('PDRA-S02 as verdict', m17.verdict.id, 'STS02')
eq('STS-02 reasons mention PDRA-S02', m17.rows[4].reasons[0].indexOf('PDRA-S02') !== -1, true)

var m18 = matchCategory(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 6, controlledArea: true }))
eq('STS-01 too fast: SORA', m18.verdict.id, 'SORA')
has('STS-01 speed reason', m18.rows[3].reasons, 'max 5 m/s')

// Open beats STS when both fit
var m19 = matchCategory(mk({ massKg: 3, speedMs: 4, controlledArea: true, classC5: true }))
eq('Open A2 beats STS-01', m19.verdict.id, 'A2')

// --- unknown data ---
var m20 = matchCategory(mk({ massKg: null }))
eq('unknown mass: verdict stays open', m20.verdict.status, 'unknown')
has('unknown mass listed', m20.missing, 'UA mass')
var m21 = matchCategory(mk({ speedMs: null }))
eq('unknown speed still A2 by mass', m21.verdict.id, 'A2')
has('unknown speed listed for STS', m21.missing, 'Maximum speed')
var m22 = matchCategory(mk({ massKg: null, speedMs: null, bvlos: true }))
eq('BVLOS with unknown mass: SORA', m22.verdict.id, 'SORA')
eq('BVLOS needs both missing entries', m22.missing.length, 2)

// --- targeted changes ---
var m23 = matchCategory(mk({ massKg: 2 }))
has('A1 change says under 900 g', m23.rows[0].changes, 'under 900 g')
var m24 = matchCategory(mk({ massKg: 10 }))
has('A2 change says under 4 kg', m24.rows[1].changes, 'under 4 kg')
var m25 = matchCategory(mk({ massKg: 30 }))
has('A3 change says under 25 kg', m25.rows[2].changes, 'under 25 kg')
var m26 = matchCategory(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 4, controlledArea: true }))
has('STS-01 change says C5', m18.rows[3].changes, 'C5-marked')
var m26b = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: false, uninvolved30m: false, nearAssemblies150m: false }))
eq('STS-02 within 1 km not met: SORA', m26b.verdict.id, 'SORA')
has('STS-02 change says C6', m26b.rows[4].changes, 'C6-marked')
var m27 = matchCategory(mk({ massKg: 30, bvlos: true }))
has('BVLOS change says fly VLOS', m27.rows[0].changes, 'Fly VLOS')

// --- ladder structure ---
eq('row count', m1.rows.length, 6)
eq('row order', m1.rows.map(function (r) { return r.id }).join(','), 'A1,A2,A3,STS01,STS02,SORA')
eq('SORA row is fallback', m1.rows[5].status, 'fallback')
eq('yes rows have no changes', m1.rows[1].changes.length, 0)

// --- integration with the SORA estimate (sora.js quickCheck) ---
var d30 = mk({ massKg: 30, bvlos: true, nearAssemblies150m: false, uninvolved30m: false })
var m28 = matchCategory(d30)
eq('30 kg BVLOS: SORA', m28.verdict.id, 'SORA')
var qc = quickCheck({ dimM: 3, speedMs: 25, mtomG: 30000, opType: 'BVLOS',
                      popIdx: 4, airIdx: 2,
                      m: { m1a: 'none', m1b: 'none', m1c: 'none', m2: 'none' },
                      strat: { vlosCrew: false, other: false } })
eq('quickCheck available for the same data', qc.error, '')
eq('quickCheck gives a ready SAIL', qc.ready, true)
eq('30 kg BVLOS suburban SAIL V', qc.sail, 'V')

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
