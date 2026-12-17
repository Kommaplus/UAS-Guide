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
              classC5: false, classC6: false, swarm: false, classIdx: 0,
              classMarked: false }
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
var m1 = matchCategory(mk({ classIdx: 3, classMarked: true }))
eq('C2-marked 2 kg with 30 m distance: A2', m1.verdict.id, 'A2')
var m1b = matchCategory(mk({}))
eq('unmarked 2 kg cannot fly A2: verdict A3', m1b.verdict.id, 'A3')
eq('unmarked 2 kg: A2 row status no', m1b.rows[1].status, 'no')
has('unmarked 2 kg: A2 gate reason cites UAS.OPEN.030(3)', m1b.rows[1].reasons, 'UAS.OPEN.030(3)')
eq('cross-check 2 kg vs classify', classifyOf(mk({})).category, 'A2')

var m2 = matchCategory(mk({ massKg: 0.25 }))
eq('250 g: A1', m2.verdict.id, 'A1')
eq('cross-check 250 g vs classify', classifyOf(mk({ massKg: 0.25 })).category, 'A1')

var m3 = matchCategory(mk({ uninvolved30m: false, lowSpeed5ms: true, classIdx: 3, classMarked: true }))
eq('C2-marked 2 kg low-speed: A2', m3.verdict.id, 'A2')
var m3b = matchCategory(mk({ uninvolved30m: false, lowSpeed5ms: true }))
eq('unmarked 2 kg low-speed: A3 (A2 needs C2)', m3b.verdict.id, 'A3')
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
eq('STS-01 verdict label states the declaration route', m14.verdict.label, 'Specific: STS-01 (declaration)')
eq('PDRA-S01 verdict label states the authorisation route', m15.verdict.label, 'Specific: PDRA-S01 (operational authorisation)')
// Peter's test case: C1 marking, 1.1 kg, 4 m/s, controlled area
var m15b = matchCategory(mk({ massKg: 1.1, nearAssemblies150m: false, speedMs: 4, controlledArea: true, classIdx: 2, classMarked: true }))
eq('C1 with 1.1 kg in controlled area: PDRA-S01 verdict', m15b.verdict.id, 'STS01')
eq('C1 verdict label shows PDRA-S01, not declaration', m15b.verdict.label, 'Specific: PDRA-S01 (operational authorisation)')

var m16 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true, uninvolved30m: false, nearAssemblies150m: false }))
eq('STS-02 as verdict', m16.verdict.id, 'STS02')
eq('cross-check STS-02', stsOf(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true })).scenario, 'STS-02')

var m17 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, uninvolved30m: false, nearAssemblies150m: false }))
eq('PDRA-S02 as verdict', m17.verdict.id, 'STS02')
eq('STS-02 reasons mention PDRA-S02', m17.rows[4].reasons[0].indexOf('PDRA-S02') !== -1, true)
eq('STS-02 verdict label states the declaration route', m16.verdict.label, 'Specific: STS-02 (declaration)')
eq('PDRA-S02 verdict label states the authorisation route', m17.verdict.label, 'Specific: PDRA-S02 (operational authorisation)')

var m18 = matchCategory(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 6, controlledArea: true }))
eq('STS-01 too fast: SORA', m18.verdict.id, 'SORA')
has('STS-01 speed reason', m18.rows[3].reasons, 'max 5 m/s')

// drop blocks the STS rows too, even with everything else in place
var m18b = matchCategory(mk({ massKg: 10, nearAssemblies150m: false, speedMs: 4, controlledArea: true, classC5: true, dropObjects: true }))
eq('drop blocks STS-01 even with C5 and controlled area', m18b.verdict.id, 'SORA')
eq('STS-01 drop reason cites the PDRA exclusion', m18b.rows[3].reasons.join('|').indexOf('PDRA conditions exclude dropping') !== -1, true)
has('STS-01 drop reason mentions the agri exception', m18b.rows[3].reasons, 'agricultural')

var m18c = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true, uninvolved30m: false, nearAssemblies150m: false, dropObjects: true }))
eq('drop blocks STS-02 even with C6', m18c.verdict.id, 'SORA')
has('STS-02 drop reason cites the PDRA exclusion', m18c.rows[4].reasons, 'PDRA conditions exclude dropping')

// Peter's test point 6: drop on + controlled area -> SORA, not PDRA-S01
var m18d = matchCategory(mk({ massKg: 1.1, nearAssemblies150m: false, speedMs: 4, controlledArea: true, dropObjects: true }))
eq('drop + controlled area: SORA verdict', m18d.verdict.id, 'SORA')
has('drop + controlled area: SORA req page shows the FTB drop section', dispTitles('SORA', mk({ dropObjects: true })), 'Drop function')

// Open beats STS when both fit
var m19 = matchCategory(mk({ massKg: 3, speedMs: 4, controlledArea: true, classC5: true, classIdx: 3, classMarked: true }))
eq('Open A2 beats STS-01', m19.verdict.id, 'A2')

// --- unknown data ---
var m20 = matchCategory(mk({ massKg: null }))
eq('unknown mass: verdict stays open', m20.verdict.status, 'unknown')
has('unknown mass listed', m20.missing, 'UA mass')
var m21 = matchCategory(mk({ speedMs: null, classIdx: 3, classMarked: true }))
eq('unknown speed still A2 by mass (C2 marked)', m21.verdict.id, 'A2')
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
eq('A2 cites the C2 low-speed mode UAS.OPEN.030(1)(c)', reqText(uaReq('A2')).join(' ').indexOf('UAS.OPEN.030(1)(c)') !== -1, true)
eq('A2 remote ID and geo-awareness are separate items', reqText(uaReq('A2')).join(' ').indexOf('Direct remote ID and geo-awareness'), -1)
has('A2 remote ID is its own item', reqText(uaReq('A2')), 'Direct remote ID')
has('A2 geo-awareness is its own item', reqText(uaReq('A2')), 'Geo-awareness')
has('A3 cites UAS.OPEN.040(4)(a) privately built', reqText(uaReq('A3')), 'UAS.OPEN.040(4)(a)')
eq('A3 remote ID and geo-awareness are separate items', reqText(uaReq('A3')).join(' ').indexOf('Direct remote ID unless tethered; geo-awareness'), -1)
has('A3 remote ID is its own item', reqText(uaReq('A3')), 'Direct remote ID unless the UA is tethered')
// --- mitigation hints (v0.2.14): how to handle a missing requirement ---
function mitOf(id, reqStart) {
    var e = uaReq(id)
    for (var i = 0; i < e.sections.length; ++i)
        for (var j = 0; j < e.sections[i].items.length; ++j)
            if (e.sections[i].items[j].req.indexOf(reqStart) === 0)
                return e.sections[i].items[j].mit
    return undefined
}
var mitN = 0
for (var mi = 0; mi < UA_REQ.length; ++mi)
    for (var ms = 0; ms < UA_REQ[mi].sections.length; ++ms)
        for (var mm = 0; mm < UA_REQ[mi].sections[ms].items.length; ++mm)
            if (UA_REQ[mi].sections[ms].items[mm].mit)
                ++mitN
eq('most requirements carry a mitigation hint', mitN > 70, true)
eq('A2 remote ID mitigation suggests a controlled area', mitOf('A2', 'Direct remote ID').indexOf('controlled ground area') !== -1, true)
eq('SORA OSO #04 mitigation mentions the FTB route', mitOf('SORA', 'OSO #04').indexOf('FTB route') !== -1, true)
eq('STS01 FTS independence mitigation limits the flight', mitOf('STS01', 'FTS independent').indexOf('controlled ground area') !== -1, true)
eq('route statements carry no mitigation', mitOf('STS01', 'Without C5'), undefined)
eq('mitigation hints are clean strings', (function () {
    for (var i = 0; i < UA_REQ.length; ++i)
        for (var j = 0; j < UA_REQ[i].sections.length; ++j)
            for (var k = 0; k < UA_REQ[i].sections[j].items.length; ++k) {
                var m = UA_REQ[i].sections[j].items[k].mit
                if (m !== undefined && (m.indexOf("'") !== -1 || m.length < 20))
                    return false
            }
    return true
})(), true)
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
eq('SORA has OSO, documentation, drop and swarm sections', uaReq('SORA').sections.length === 4 && sectionByTitle(uaReq('SORA'), 'OSOs') !== null, true)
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

// --- class speed limits: 19 m/s (C0-C2) and 50 m/s (C6) ---
var m32 = matchCategory(mk({ massKg: 1.1, speedMs: 55 }))
eq('1.1 kg at 55 m/s with 150 m confirmed: A3', m32.verdict.id, 'A3')
eq('A1 blocked by mass at 1.1 kg', m32.rows[0].status, 'no')
has('unmarked 1.1 kg at 55 m/s: A2 gate reason cites UAS.OPEN.030(3)', m32.rows[1].reasons, 'UAS.OPEN.030(3)')
var m32b = matchCategory(mk({ massKg: 1.1, speedMs: 55, classIdx: 3, classMarked: true }))
has('A2 blocked by the C2 19 m/s limit', m32b.rows[1].reasons, '19 m/s')
has('A3 verdict notes the speed caveat', m32.verdict.reasons, 'above 19 m/s')
has('A1 change suggests 19 m/s', m32.rows[0].changes, '19 m/s')
has('A2 change suggests 19 m/s', m32.rows[1].changes, '19 m/s')

var m33 = matchCategory(mk({ massKg: 1.1, speedMs: 55, classIdx: 2 }))
eq('A3 with a C1 marking at 55 m/s: SORA', m33.verdict.id, 'SORA')
has('A3 speed reason names the design limit', m33.rows[2].reasons, 'design-limited')
has('A3 change suggests C3/C4 or privately built', m33.rows[2].changes, 'privately built UA for A3')

var m34 = matchCategory(mk({ massKg: 0.8, speedMs: 25 }))
eq('0.8 kg at 25 m/s: A1 is closed', m34.rows[0].status, 'no')
has('A1 speed reason cites UAS.OPEN.020(5)(a)', m34.rows[0].reasons, 'UAS.OPEN.020(5)(a)')
eq('0.8 kg at 25 m/s: verdict A3', m34.verdict.id, 'A3')

var m35 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true, classIdx: 7, speedMs: 55, uninvolved30m: false, nearAssemblies150m: false }))
eq('STS-02 with C6 above 50 m/s: SORA', m35.verdict.id, 'SORA')
has('C6 50 m/s reason', m35.rows[4].reasons, '50 m/s')
has('STS-02 change mentions PDRA-S02', m35.rows[4].changes, 'PDRA-S02')

var m36 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classIdx: 0, speedMs: 55, uninvolved30m: false, nearAssemblies150m: false }))
eq('PDRA-S02 still fits above 50 m/s', m36.verdict.id, 'STS02')
has('STS-02 speed note shown without C6', m36.rows[4].reasons, '50 m/s')

var m37 = matchCategory(mk({ massKg: 1.1, speedMs: 19, classIdx: 3, classMarked: true }))
eq('exactly 19 m/s still fits A2 (C2 marked)', m37.verdict.id, 'A2')
var m38 = matchCategory(mk({ massKg: 5, bvlos: true, controlledArea: true, sparselyPopulated: true, within1km: true, classC6: true, classIdx: 7, speedMs: 50, uninvolved30m: false, nearAssemblies150m: false }))
eq('exactly 50 m/s still fits STS-02', m38.verdict.id, 'STS02')

// --- the class marking must match the subcategory ---
var m39 = matchCategory(mk({ massKg: 0.5, classIdx: 4, speedMs: 10 }))
eq('C3 marking blocks A1', m39.rows[0].status, 'no')
has('A1 class reason cites UAS.OPEN.020(5)(a)', m39.rows[0].reasons, 'UAS.OPEN.020(5)(a)')
eq('C3 marking blocks A2', m39.rows[1].status, 'no')
has('A2 class reason cites UAS.OPEN.030(3)', m39.rows[1].reasons, 'UAS.OPEN.030(3)')
eq('C3 marking with 150 m confirmed: verdict A3', m39.verdict.id, 'A3')
has('A1 change suggests C0/C1', m39.rows[0].changes, 'C0/C1')
has('A2 change suggests C2', m39.rows[1].changes, 'C2-marked')

var m40 = matchCategory(mk({ massKg: 0.5, classIdx: 3, speedMs: 10 }))
eq('C2 marking at 500 g: verdict A2', m40.verdict.id, 'A2')
var m41 = matchCategory(mk({ massKg: 0.5, classIdx: 2, speedMs: 10 }))
eq('C1 marking at 500 g: verdict A1', m41.verdict.id, 'A1')
var m41b = matchCategory(mk({ massKg: 0.5, classIdx: 1, speedMs: 10 }))
eq('C0 marking at 500 g: verdict A1', m41b.verdict.id, 'A1')

var m42 = matchCategory(mk({ massKg: 2, classIdx: 6, classC5: true }))
eq('C5 marking cannot fly Open', m42.verdict.id, 'SORA')
has('A3 class reason for C5', m42.rows[2].reasons, 'C0-C4')
var m42b = matchCategory(mk({ massKg: 2, classIdx: 7, classC6: true }))
eq('C6 marking cannot fly Open', m42b.verdict.id, 'SORA')

var m43 = matchCategory(mk({ massKg: 0.5, classIdx: 4, speedMs: 55 }))
eq('Peters testpunkt 4: C3 at 0.5 kg, 55 m/s: A3', m43.verdict.id, 'A3')
has('A3 speed caveat present', m43.verdict.reasons, 'above 19 m/s')

// --- relevance filter reqSections (v0.2.14) ---
function dispTitles(id, d) {
    return reqSections(uaReq(id), d).map(function (s) { return s.title })
}
// no data: nothing can be filtered out
eq('STS01 without data keeps all sections', reqSections(uaReq('STS01'), null).length, uaReq('STS01').sections.length)
eq('SORA without data hides the swarm section (nothing selected)', reqSections(uaReq('SORA'), null).length, 2)
// swarm gating
eq('SORA swarm off: 2 sections', reqSections(uaReq('SORA'), mk({ swarm: false })).length, 2)
eq('SORA swarm on: 3 sections', reqSections(uaReq('SORA'), mk({ swarm: true })).length, 3)
eq('SORA swarm section gated away', dispTitles('SORA', mk({ swarm: false })).join('|').indexOf('Swarm'), -1)
has('SORA swarm section present when on', dispTitles('SORA', mk({ swarm: true })), 'Swarm')
// drop function gating: the Annex E.3 FTB section only when dropping is selected
eq('SORA drop off: 2 sections', reqSections(uaReq('SORA'), mk({ dropObjects: false })).length, 2)
eq('SORA drop on: 3 sections', reqSections(uaReq('SORA'), mk({ dropObjects: true })).length, 3)
eq('SORA drop section gated away', dispTitles('SORA', mk({ dropObjects: false })).join('|').indexOf('Drop function'), -1)
has('SORA drop section present when on', dispTitles('SORA', mk({ dropObjects: true })), 'Drop function')
has('drop section cites the FTB route', itemText(sectionByTitle(uaReq('SORA'), 'Drop function') || { items: [] }), 'E.3')
eq('drop and swarm together: 4 sections', reqSections(uaReq('SORA'), mk({ dropObjects: true, swarm: true })).length, 4)
// A1 mass gating
has('A1 at 0.2 kg keeps C0', dispTitles('A1', mk({ massKg: 0.2 })), 'Class C0')
eq('A1 at 0.2 kg hides C1', dispTitles('A1', mk({ massKg: 0.2 })).join('|').indexOf('Class C1'), -1)
has('A1 at 0.5 kg keeps C1', dispTitles('A1', mk({ massKg: 0.5 })), 'Class C1')
eq('A1 at 0.5 kg hides C0', dispTitles('A1', mk({ massKg: 0.5 })).join('|').indexOf('Class C0'), -1)
has('A1 unknown mass keeps C0', dispTitles('A1', mk({ massKg: null })), 'Class C0')
has('A1 unknown mass keeps C1', dispTitles('A1', mk({ massKg: null })), 'Class C1')
// original indices preserved through the filter
var a1c1 = reqSections(uaReq('A1'), mk({ massKg: 0.5 }))
eq('filtered A1 first C1 item keeps s === 1', a1c1[0].items[0].s, 1)
eq('filtered A1 first C1 item keeps i === 0', a1c1[0].items[0].i, 0)
eq('filtered A1 declaration keeps its original index', a1c1[1].items[0].s, 2)
// every kept item carries its original indices
eq('all filtered items annotated', a1c1.every(function (sec) {
    return sec.items.every(function (it) { return it.s !== undefined && it.i !== undefined })
}), true)
eq('filter keeps the mitigation hint', reqSections(uaReq('A2'), mk({}))[0].items[0].mit !== undefined, true)
// A3 privately built gating
eq('A3 class marked hides privately built', dispTitles('A3', mk({ classMarked: true })).join('|').indexOf('Privately built'), -1)
has('A3 class unknown keeps privately built', dispTitles('A3', mk({ classMarked: false })), 'Privately built')
// A3 C3/C4 gating (menu: 4 = C3, 5 = C4)
has('A3 with C3 keeps the C3 section', dispTitles('A3', mk({ classIdx: 4, classMarked: true })), 'Class C3')
eq('A3 with C3 hides the C4 section', dispTitles('A3', mk({ classIdx: 4, classMarked: true })).join('|').indexOf('Class C4'), -1)
has('A3 with C4 keeps the C4 section', dispTitles('A3', mk({ classIdx: 5, classMarked: true })), 'Class C4')
eq('A3 with C4 hides the C3 section', dispTitles('A3', mk({ classIdx: 5, classMarked: true })).join('|').indexOf('Class C3'), -1)
has('A3 class unknown keeps the C3 section', dispTitles('A3', mk({})), 'Class C3')
has('A3 class unknown keeps the C4 section', dispTitles('A3', mk({})), 'Class C4')
// STS-01/STS-02 route gating: full class checklist with the marking, PDRA route without
has('STS01 with C5 keeps the class checklist', dispTitles('STS01', mk({ classIdx: 6, classC5: true })), 'Class C5 basis')
eq('STS01 with C5 hides the PDRA route', dispTitles('STS01', mk({ classIdx: 6, classC5: true })).join('|').indexOf('PDRA'), -1)
eq('STS01 without C5 shows only the PDRA route', dispTitles('STS01', mk({ classIdx: 1, classC5: false })).length, 1)
has('STS01 without C5 shows the PDRA section', dispTitles('STS01', mk({ classIdx: 1, classC5: false })), 'PDRA-S01')
has('STS02 with C6 keeps the class checklist', dispTitles('STS02', mk({ classIdx: 7, classC6: true })), 'Class C6 basis')
eq('STS02 with C6 hides the PDRA route', dispTitles('STS02', mk({ classIdx: 7, classC6: true })).join('|').indexOf('PDRA'), -1)
eq('STS02 without C6 shows only the PDRA route', dispTitles('STS02', mk({ classIdx: 1, classC6: false })).length, 1)
has('STS02 without C6 shows the PDRA section', dispTitles('STS02', mk({ classIdx: 1, classC6: false })), 'PDRA-S02')
has('STS01 class unknown keeps both routes', dispTitles('STS01', mk({})), 'PDRA')
eq('STS01 has 7 sections in UA_REQ', uaReq('STS01').sections.length, 7)
eq('STS02 has 7 sections in UA_REQ', uaReq('STS02').sections.length, 7)
// reqNotes: shown when the data leaves several options open
has('A1 note when mass unknown', reqNotes(uaReq('A1'), mk({ massKg: null })), 'mass not entered')
eq('A1 no note when mass entered', reqNotes(uaReq('A1'), mk({ massKg: 0.5 })).length, 0)
has('A3 note when class unknown', reqNotes(uaReq('A3'), mk({})), 'Class marking not selected')
eq('A3 no note when class selected', reqNotes(uaReq('A3'), mk({ classIdx: 4, classMarked: true })).length, 0)
has('STS01 note when class unknown', reqNotes(uaReq('STS01'), mk({})), 'both routes')
eq('STS01 no note with C5', reqNotes(uaReq('STS01'), mk({ classIdx: 6, classC5: true })).length, 0)
eq('STS01 no note without C5', reqNotes(uaReq('STS01'), mk({ classIdx: 1, classC5: false })).length, 0)
eq('STS02 no note without C6', reqNotes(uaReq('STS02'), mk({ classIdx: 1, classC6: false })).length, 0)
eq('SORA never needs a note', reqNotes(uaReq('SORA'), mk({})).length, 0)
has('STS01 note also without any data', reqNotes(uaReq('STS01'), null), 'Class marking not selected')

// --- class/mass consistency warnings (matchCategory result carries them) ---
var mW = matchCategory(mk({ massKg: 1.1, classIdx: 2, classMarked: true }))
eq('Peter case: C1 at 1.1 kg gives one warning', mW.warnings.length, 1)
has('C1 at 1.1 kg warning cites the 900 g limit', mW.warnings, 'under 900 g')
eq('C1 at 0.2 kg no warning', classMassWarnings(mk({ massKg: 0.2, classIdx: 2 })).length, 0)
has('C0 at 300 g warns', classMassWarnings(mk({ massKg: 0.3, classIdx: 1 })), 'under 250 g')
eq('C0 at 249 g no warning', classMassWarnings(mk({ massKg: 0.249, classIdx: 1 })).length, 0)
has('C2 at 5 kg warns', classMassWarnings(mk({ massKg: 5, classIdx: 3 })), 'under 4 kg')
has('C3 at 30 kg warns', classMassWarnings(mk({ massKg: 30, classIdx: 4 })), 'under 25 kg')
has('C4 at 30 kg warns', classMassWarnings(mk({ massKg: 30, classIdx: 5 })), 'under 25 kg')
has('C5 at 30 kg warns (C5 inherits the C3 limits)', classMassWarnings(mk({ massKg: 30, classIdx: 6 })), 'under 25 kg')
has('C6 at 30 kg warns (C6 inherits the C3 limits)', classMassWarnings(mk({ massKg: 30, classIdx: 7 })), 'under 25 kg')
eq('C5 at 1.1 kg no warning (Peter case)', classMassWarnings(mk({ massKg: 1.1, classIdx: 6 })).length, 0)
eq('C6 at 10 kg no warning', classMassWarnings(mk({ massKg: 10, classIdx: 7 })).length, 0)
eq('unknown class no warning', classMassWarnings(mk({ massKg: 10, classIdx: 0 })).length, 0)
eq('unknown mass no warning', classMassWarnings(mk({ massKg: null, classIdx: 2 })).length, 0)
eq('null data no warning', classMassWarnings(null).length, 0)

// --- low-speed mode switch vs speed field consistency ---
var mS = matchCategory(mk({ speedMs: 55, lowSpeed5ms: true }))
eq('Peter case: 55 m/s with low-speed mode on gives one warning', mS.speedWarnings.length, 1)
has('55 m/s warning mentions the confirmed 3 m/s mode', mS.speedWarnings, 'max 3 m/s')
eq('5 m/s with low-speed mode on warns (mode is 3 m/s)', speedModeWarnings(mk({ speedMs: 5, lowSpeed5ms: true })).length, 1)
eq('4 m/s with low-speed mode on warns (mode is 3 m/s)', speedModeWarnings(mk({ speedMs: 4, lowSpeed5ms: true })).length, 1)
eq('3 m/s with low-speed mode on no warning', speedModeWarnings(mk({ speedMs: 3, lowSpeed5ms: true })).length, 0)
eq('fast without the switch no warning', speedModeWarnings(mk({ speedMs: 10, lowSpeed5ms: false })).length, 0)
eq('empty speed field no warning', speedModeWarnings(mk({ speedMs: null, lowSpeed5ms: true })).length, 0)
eq('null data no speed warning', speedModeWarnings(null).length, 0)

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
