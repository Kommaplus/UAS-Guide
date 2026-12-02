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
              classC5: false, classC6: false, swarm: false }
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

// --- technical UA requirements per verdict (UA_REQ checklist) ---
function itemText(s) {
    var t = []
    for (var j = 0; j < s.items.length; ++j)
        t.push(s.items[j].req + ' [' + s.items[j].ref + ']')
    return t
}
function reqText(e) {
    var t = []
    for (var i = 0; i < e.sections.length; ++i)
        t = t.concat(itemText(e.sections[i]))
    return t
}
function reqRefs(e) {
    var t = reqText(e)
    return t.map(function (x) { return x.replace(/^[^\[]*\[/, '[') })
}
function sectionByTitle(e, needle) {
    for (var i = 0; i < e.sections.length; ++i)
        if (e.sections[i].title.indexOf(needle) !== -1)
            return e.sections[i]
    return null
}

eq('UA_REQ entry count', UA_REQ.length, 7)
eq('UA_REQ ids', UA_REQ.map(function (r) { return r.id }).join(','), 'A1,A2,A3,STS01,STS02,SORA,UNKNOWN')
eq('every item has a requirement and a reference', UA_REQ.every(function (r) {
    return r.sections.every(function (s) {
        return s.items.every(function (it) { return it.req.length > 5 && it.ref.length > 3 })
    })
}), true)
eq('every entry has an intro', UA_REQ.every(function (r) { return r.intro.length > 30 }), true)
eq('uaReq lookup A2', uaReq('A2').label, 'Open A2')
eq('uaReq lookup STS02 first section is Part 17', uaReq('STS02').sections[0].title.indexOf('Part 17') !== -1, true)
eq('uaReq fallback for junk id', uaReq('nope').id, 'UNKNOWN')
eq('uaReq null only if UNKNOWN missing', uaReq('nope') !== null, true)
eq('A1 covers C0 Part 1 and C1 Part 2', uaReq('A1').sections[0].title.indexOf('Part 1') !== -1 && uaReq('A1').sections[1].title.indexOf('Part 2') !== -1, true)
eq('A1 declaration section exists', sectionByTitle(uaReq('A1'), 'Manufacturer declaration') !== null, true)
has('A1 declaration cites DoC Part 11', reqText(uaReq('A1')), 'Part 11')
has('A2 low-speed mode: class limit 3 m/s', reqText(uaReq('A2')), '3 m/s')
eq('A2 cites the 5 m/s rule UAS.open.020(2)(c)', reqText(uaReq('A2')).join(' ').indexOf('UAS.open.020(2)(c)') !== -1, true)
has('A3 cites UAS.open.040 privately built', reqText(uaReq('A3')), 'UAS.open.040')
eq('STS01 has an FTS section', sectionByTitle(uaReq('STS01'), 'Flight termination') !== null, true)
has('STS01 FTS independence', itemText(sectionByTitle(uaReq('STS01'), 'Flight termination')), 'independent')
has('STS01 FTS reduces impact dynamics', itemText(sectionByTitle(uaReq('STS01'), 'Flight termination')), 'impact dynamics')
eq('STS02 has an FTS section', sectionByTitle(uaReq('STS02'), 'Flight termination') !== null, true)
has('STS02 FTS forces descent', itemText(sectionByTitle(uaReq('STS02'), 'Flight termination')), 'descent')
eq('STS02 has a containment section', sectionByTitle(uaReq('STS02'), 'Containment') !== null, true)
has('STS02 max ground speed 50 m/s', reqText(uaReq('STS02')), '50 m/s')
eq('STS01 mentions Part 16 and PDRA-S01', uaReq('STS01').sections[0].title.indexOf('Part 16') !== -1 && uaReq('STS01').intro.indexOf('PDRA-S01') !== -1, true)
has('STS01 declaration offers PDRA-S01 without C5', reqText(uaReq('STS01')), 'PDRA-S01')
has('STS02 declaration offers PDRA-S02 without C6', reqText(uaReq('STS02')), 'PDRA-S02')
has('SORA mentions OSO #04', reqText(uaReq('SORA')), 'OSO #04')
has('SORA cites the FTB route Annex E section E.3', reqRefs(uaReq('SORA')), 'E.3')
eq('SORA has OSO, documentation and swarm sections', uaReq('SORA').sections.length === 3 && sectionByTitle(uaReq('SORA'), 'OSOs') !== null, true)
eq('SORA requirements have a swarm section', sectionByTitle(uaReq('SORA'), 'Swarm') !== null, true)
has('swarm section cites the one-UA rules', itemText(sectionByTitle(uaReq('SORA'), 'Swarm') || { items: [] }), 'UAS.STS-01.040(2)(d)')
eq('A1 has at least three sections', uaReq('A1').sections.length >= 3, true)
eq('UNKNOWN entry has no sections', uaReq('UNKNOWN').sections.length, 0)
has('STS01 FTS cites EN 4709-006', reqText(uaReq('STS01')), 'EN 4709-006')
has('STS02 FTS cites EN 4709-006', reqText(uaReq('STS02')), 'EN 4709-006')
has('STS02 geocaging cites EN 4709-005', reqText(uaReq('STS02')), 'EN 4709-005')
has('C5/C6 product requirements cite EN 4709-007', reqText(uaReq('STS01')).concat(reqText(uaReq('STS02'))), 'EN 4709-007')
has('C5 items cite Reg. (EU) 2020/1058', reqText(uaReq('STS01')), 'Reg. (EU) 2020/1058')
has('C6 items cite Reg. (EU) 2020/1058', reqText(uaReq('STS02')), 'Reg. (EU) 2020/1058')
eq('section titles fit on one line', UA_REQ.every(function (r) {
    return r.sections.every(function (s) { return s.title.length <= 40 })
}), true)

// --- swarm / multiple UA per pilot ---
var m29 = matchCategory(mk({ swarm: true }))
eq('swarm: SORA verdict', m29.verdict.id, 'SORA')
has('swarm reason blocks the Open rows', m29.rows[0].reasons, 'one remote pilot controlling one UA')
has('STS-01 cites the one-UA rule', m29.rows[3].reasons, 'UAS.STS-01.040(2)(d)')
has('STS-02 cites the one-UA rule', m29.rows[4].reasons, 'UAS.STS-02.040(2)(c)')
has('ladder suggests one UA per pilot', m29.rows[0].changes, 'one UA per remote pilot')
has('swarm verdict mentions the fleet', m29.verdict.reasons, 'whole fleet')
var m30 = matchCategory(mk({ swarm: true, massKg: null }))
eq('swarm with unknown mass still SORA', m30.verdict.id, 'SORA')
has('swarm unknown mass still listed', m30.missing, 'UA mass')
var m31 = matchCategory(mk({ swarm: true, speedMs: 4, controlledArea: true, classC5: true }))
eq('swarm blocks STS-01 even with C5 and controlled area', m31.verdict.id, 'SORA')
has('STS-01 swarm reason mentions no swarm ops', m31.rows[3].reasons, 'no swarm operations')

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
