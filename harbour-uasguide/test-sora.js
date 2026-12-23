// Machine test of sora.js - SORA 2.5 Phase 1 logic.
// Run: node test-sora.js
load = function () {}
var fs = require('fs')
var src = fs.readFileSync(__dirname + '/qml/sora.js', 'utf8')
src = src.replace('.pragma library', '')
eval(src)

var pass = 0, fail = 0
function eq(name, got, want) {
    var g = JSON.stringify(got), w = JSON.stringify(want)
    if (g === w) { ++pass; console.log('PASS ' + name) }
    else { ++fail; console.log('FAIL ' + name + ': got ' + g + ' want ' + w) }
}

// --- Step 2: iGRC (Table 2) ---
eq('iGRC 1m rural', computeIgrc({dimM:0.9, speedMs:15, mtomG:900, popIdx:1}).igrc, 2)
eq('iGRC 1m suburban', computeIgrc({dimM:1, speedMs:20, mtomG:2000, popIdx:4}).igrc, 5)
eq('iGRC 3m populated', computeIgrc({dimM:2.5, speedMs:30, mtomG:12000, popIdx:3}).igrc, 5)  // Table 2 row <500, col 3m
eq('iGRC 8m controlled', computeIgrc({dimM:6, speedMs:60, mtomG:30000, popIdx:0}).igrc, 2)
eq('iGRC 20m dense', computeIgrc({dimM:15, speedMs:100, mtomG:90000, popIdx:5}).igrc, 9)
eq('iGRC 40m assemblies out of SORA', computeIgrc({dimM:35, speedMs:180, mtomG:200000, popIdx:6}).igrc, -1)
eq('iGRC 250g rule', computeIgrc({dimM:0.8, speedMs:16, mtomG:240, popIdx:5}).igrc, 1)
eq('iGRC speed pushes column', computeIgrc({dimM:2.0, speedMs:50, mtomG:5000, popIdx:1}).col, 2) // 3m col speed 35 < 50 -> 8m col
eq('iGRC above 40m out', computeIgrc({dimM:42, speedMs:150, mtomG:100000, popIdx:1}).outOfScope, true)

// --- Step 3: mitigations ---
var m0 = { m1a:'none', m1b:'none', m1c:'none', m2:'none' }
eq('finalGrc no mitigation', finalGrc(6, 2, m0).grc, 6)
eq('finalGrc M1A low', finalGrc(6, 2, {m1a:'low',m1b:'none',m1c:'none',m2:'none'}).grc, 5)
eq('finalGrc M1A med + M2 med', finalGrc(6, 2, {m1a:'medium',m1b:'none',m1c:'none',m2:'medium'}).grc, 3)
eq('finalGrc floor at controlled area (1m)', finalGrc(5, 0, {m1a:'medium',m1b:'high',m1c:'low',m2:'none'}).grc, 1) // igrc 5 -> floor 1
eq('finalGrc floor 3m col', finalGrc(7, 1, {m1a:'medium',m1b:'high',m1c:'low',m2:'none'}).grc, 2) // 7-5=2, floor for 3m col is 1
eq('finalGrc >7 out of scope', finalGrc(8, 3, m0).outOfScope, true)
eq('M1A-med + M1B warning', mitigationWarnings({m1a:'medium',m1b:'medium',m1c:'none',m2:'none'}).length, 1)
eq('M1C only low valid', mitigationWarnings({m1a:'none',m1b:'none',m1c:'high',m2:'none'}).length, 1)

// --- Steps 4-6: air risk ---
eq('ARC atypical', initialArc({atypical:true,airportEnv:false,controlled:false,tmz:false,urban:false,above150m:false,aboveFL600:false}), 'a')
eq('ARC rural low', initialArc({atypical:false,airportEnv:false,controlled:false,tmz:false,urban:false,above150m:false,aboveFL600:false}), 'b')
eq('ARC urban low', initialArc({atypical:false,airportEnv:false,controlled:false,tmz:false,urban:true,above150m:false,aboveFL600:false}), 'c')
eq('ARC airport controlled', initialArc({atypical:false,airportEnv:true,controlled:true,tmz:false,urban:false,above150m:false,aboveFL600:false}), 'd')
eq('ARC airport uncontrolled', initialArc({atypical:false,airportEnv:true,controlled:false,tmz:false,urban:false,above150m:false,aboveFL600:false}), 'c')
eq('ARC TMZ low', initialArc({atypical:false,airportEnv:false,controlled:false,tmz:true,urban:false,above150m:false,aboveFL600:false}), 'c')
eq('ARC controlled above 150', initialArc({atypical:false,airportEnv:false,controlled:true,tmz:false,urban:false,above150m:true,aboveFL600:false}), 'd')
eq('ARC uncontrolled rural above 150', initialArc({atypical:false,airportEnv:false,controlled:false,tmz:false,urban:false,above150m:true,aboveFL600:false}), 'c')
eq('ARC above FL600', initialArc({atypical:false,airportEnv:false,controlled:false,tmz:false,urban:false,above150m:true,aboveFL600:true}), 'b')
eq('residual VLOS b->a blocked', residualArc('b', {vlosCrew:true, other:false}), 'b')
eq('residual VLOS c->b', residualArc('c', {vlosCrew:true, other:false}), 'b')
eq('residual double d->b', residualArc('d', {vlosCrew:true, other:true}), 'b')
eq('note empty c->b VLOS', residualArcNote('c', {vlosCrew:true, other:false}) === '', true)
eq('note set b VLOS capped', residualArcNote('b', {vlosCrew:true, other:false}) !== '', true)
eq('note set c double capped', residualArcNote('c', {vlosCrew:true, other:true}) !== '', true)
eq('note empty a VLOS', residualArcNote('a', {vlosCrew:true, other:false}) === '', true)
eq('TMPR VLOS', tmpr('d', 'VLOS').robustness.indexOf('VLOS') >= 0, true)
eq('TMPR BVLOS c', tmpr('c', 'BVLOS').req, 'Medium')
eq('TMPR BVLOS a', tmpr('a', 'BVLOS').req, 'No requirement')

// --- Step 7: SAIL (Table 7) ---
eq('SAIL grc2 arc a', sailFor(2, 'a').sail, 'I')
eq('SAIL grc2 arc c', sailFor(2, 'c').sail, 'IV')
eq('SAIL grc4 arc b', sailFor(4, 'b').sail, 'III')
eq('SAIL grc5 arc c', sailFor(5, 'c').sail, 'IV')
eq('SAIL grc6 arc a', sailFor(6, 'a').sail, 'V')
eq('SAIL grc6 arc d', sailFor(6, 'd').sail, 'VI')
eq('SAIL grc7 arc b', sailFor(7, 'b').sail, 'VI')
eq('SAIL grc8 out', sailFor(8, 'a').sail, null)
eq('SAIL grc1 treated as 2', sailFor(1, 'a').sail, 'I')

// --- Step 8: containment ---
eq('adjacent 10 m/s -> 5 km', adjacentAreaKm(10), 5)
eq('adjacent 30 m/s -> 5.4 km', adjacentAreaKm(30), 5.4)
eq('adjacent 200 m/s -> 35 km', adjacentAreaKm(200), 35)
eq('table for 1m', containmentTable(0.8, false).id, 8)
eq('table for 3m shelter', containmentTable(2.5, true).id, 9)
eq('table for 3m no shelter', containmentTable(2.5, false).id, 10)
eq('table for 8m', containmentTable(5, false).id, 11)
eq('table for 20m', containmentTable(15, false).id, 12)
eq('table for 40m', containmentTable(30, false).id, 13)
// Main Body example: SAIL III, 3 m UA, shelter, density 1k-4k, assemblies <40k -> Low
var t9 = containmentTable(2.5, true)
eq('MB example SAIL III col3 (<50k,<40k)', containmentLevel(t9, 2, 2).level, 'Low')
eq('T9 SAIL I col2', containmentLevel(t9, 0, 1).level, 'High')
eq('T9 SAIL I col1 OoS', containmentLevel(t9, 0, 0).outOfScope, true)
eq('T11 SAIL I col5 (<50)', containmentLevel(containmentTable(6,false), 0, 4).level, 'Low')
eq('T13 SAIL VI col2 (<50k,40-400k)', containmentLevel(containmentTable(30,false), 5, 1).level, 'Medium')
eq('T13 SAIL I col1 OoS', containmentLevel(containmentTable(30,false), 0, 0).outOfScope, true)
eq('T13 SAIL III col5 Medium', containmentLevel(containmentTable(30,false), 2, 4).level, 'Medium')

// --- Step 9: OSO ---
eq('OSO count', OSOS.length, 17)
eq('OSO08 SAIL III', OSOS[7].levels[2], 'H')
eq('OSO04 SAIL I', OSOS[3].levels[0], 'NR')
eq('OSO24 SAIL VI', OSOS[16].levels[5], 'H')
eq('OSO05 SAIL II NR (Table 14 fn c)', OSOS[4].levels[1], 'NR')
eq('OSO05 SAIL III L', OSOS[4].levels[2], 'L')
eq('OSO_DESC count', Object.keys(OSO_DESC).length, 17)
eq('OSO_DESC covers all OSOs', OSOS.every(function(o){ return OSO_DESC[o.id] && OSO_DESC[o.id].length > 40 }), true)

// --- Full pipeline: inspection flight, 900 g quad, VLOS, suburban ---
var a1 = {
    operator: 'TestOps', manufacturer: 'ACME', model: 'X1', config: 'Multirotor',
    tethered: false, dimM: 0.9, mtomKg: 0.9, mtomG: 900, speedMs: 15,
    propulsion: 'Electric', opType: 'VLOS', multiUa: false, dangerousGoods: false,
    desc: 'Building inspection', hFg: 100, hCv: 120, sCv: 30, sGrb: 30,
    popIdx: 4, mitigations: {m1a:'low',m1b:'none',m1c:'none',m2:'none'},
    air: {atypical:false,airportEnv:false,controlled:false,tmz:false,urban:true,above150m:false,aboveFL600:false},
    strategic: {vlosCrew:true, other:false},
    shelterAdjacent: false, limitCol: 2
}
var r1 = analyse(a1)
eq('P1 iGRC', r1.igrc.igrc, 5)
eq('P1 final GRC', r1.grc.grc, 4)
eq('P1 residual ARC', r1.residualArc, 'b')
eq('P1 SAIL', r1.sail.sail, 'III')
eq('P1 small UA containment', r1.smallUa, false)
eq('P1 containment', r1.containment.level, 'Low')
var app1 = buildApplication(a1, r1)
eq('P1 app has all steps', ['STEP #2','STEP #3','STEP #4','STEP #5','STEP #6','STEP #7','STEP #8','STEP #9','STEP #10'].every(function(s){return app1.indexOf(s) >= 0}), true)
eq('P1 app signature block', app1.indexOf('Name and signature') >= 0, true)
eq('P1 app A.2 numbering 0.13-0.15', ['0.13 Transport of dangerous goods?', '0.14 Type of operation:', '0.15 Does the remote pilot'].every(function(s){return app1.indexOf(s) >= 0}), true)
eq('P1 app old numbering gone', app1.indexOf('0.10 Type of operation') < 0, true)
eq('P1 app adjacent volume fields', app1.indexOf('Width of the adjacent volume (S_AV)') >= 0, true)

// --- Full pipeline: small 240 g drone -> iGRC 1, low containment auto ---
var a2 = JSON.parse(JSON.stringify(a1)); a2.mtomG = 240; a2.mtomKg = 0.24; a2.popIdx = 5
var r2 = analyse(a2)
eq('P2 iGRC 1', r2.igrc.igrc, 1)
eq('P2 SAIL II (grc1, arc b)', r2.sail.sail, 'II')
eq('P2 small UA low containment', r2.containment.level, 'Low')

// --- Full pipeline: BVLOS mapping mission, 3.5 kg fixed wing, rural ---
var a3 = JSON.parse(JSON.stringify(a1))
a3.dimM = 2.2; a3.speedMs = 30; a3.mtomG = 3500; a3.mtomKg = 3.5; a3.opType = 'BVLOS'; a3.config = 'Conventional airplane'
a3.popIdx = 1; a3.mitigations = {m1a:'medium',m1b:'none',m1c:'none',m2:'medium'}
a3.air = {atypical:false,airportEnv:false,controlled:false,tmz:false,urban:false,above150m:false,aboveFL600:false}
a3.strategic = {vlosCrew:false, other:true}
a3.shelterAdjacent = true; a3.limitCol = 2
var r3 = analyse(a3)
eq('P3 iGRC', r3.igrc.igrc, 3)
eq('P3 GRC', r3.grc.grc, 1) // 3 -2 (M1A med) -1 (M2 med) = 0 -> floor col1 = 1
eq('P3 residual ARC b', r3.residualArc, 'b') // other strategic b->a blocked stays b
eq('P3 SAIL', r3.sail.sail, 'II')
eq('P3 TMPR low', r3.tmpr.req, 'Low')
eq('P3 containment table 9', r3.contTable.id, 9)
eq('P3 containment (SAIL II, col2)', r3.containment.level, 'Medium')

// --- Full pipeline: 500 g BVLOS over city near airport -> certified/GRC path ---
var a4 = JSON.parse(JSON.stringify(a1))
a4.dimM = 1.2; a4.mtomG = 500; a4.mtomKg = 0.5; a4.opType = 'BVLOS'; a4.popIdx = 5
a4.mitigations = {m1a:'none',m1b:'none',m1c:'none',m2:'none'}
a4.air = {atypical:false,airportEnv:true,controlled:true,tmz:false,urban:true,above150m:false,aboveFL600:false}
a4.strategic = {vlosCrew:false, other:false}
a4.shelterAdjacent = false; a4.limitCol = 1
var r4 = analyse(a4)
eq('P4 iGRC (1.2m -> 3m col)', r4.igrc.igrc, 7)
eq('P4 GRC', r4.grc.grc, 7)
eq('P4 ARC d', r4.residualArc, 'd')
eq('P4 SAIL VI', r4.sail.sail, 'VI')
eq('P4 TMPR high', r4.tmpr.req, 'High')

// --- SAIL quick check (v0.2.6) ---
var qcM = {m1a:'none',m1b:'none',m1c:'none',m2:'none'}
var qcS = {vlosCrew:false, other:false}

// fully known: 0.9 m / 900 g / 15 m/s over suburban, urban-low airspace
var qc1 = quickCheck({ dimM: 0.9, speedMs: 15, mtomG: 900, opType: 'VLOS',
                       popIdx: 4, airIdx: 2, m: qcM, strat: qcS })
eq('QC1 ready', qc1.ready, true)
eq('QC1 SAIL IV', qc1.sail, 'IV')
eq('QC1 final GRC 5', qc1.grc, 5)
eq('QC1 residual ARC c', qc1.arc, 'c')

// unknown ground area: one option per valid band, range across bands
var qc2 = quickCheck({ dimM: 0.9, speedMs: 15, mtomG: 900, opType: 'VLOS',
                       popIdx: -1, airIdx: 2, m: qcM, strat: qcS })
eq('QC2 not ready', qc2.ready, false)
eq('QC2 ground options 7', qc2.groundOptions.length, 7)
eq('QC2 range IV-VI', qc2.range, { min: 'IV', max: 'VI' })

// GRC 5 stays >= SAIL IV for ARC a-c, so only combinations reach III
var qc3 = qc1
eq('QC3 reach non-empty', qc3.reach.length > 0, true)
var qc3ok = true
for (var i3 = 0; i3 < qc3.reach.length; ++i3)
    if (['I','II','III'].indexOf(qc3.reach[i3].sail) < 0)
        qc3ok = false
eq('QC3 all reach at most III', qc3ok, true)
eq('QC3 all combos (no single change works)', qc3.reach[0].combo, true)

// 3 m UA: sheltering alone drops GRC 6 -> 5, a single change reaching SAIL IV
var qc4 = quickCheck({ dimM: 3, speedMs: 25, mtomG: 3000, opType: 'VLOS',
                       popIdx: 4, airIdx: 2, m: qcM, strat: qcS })
eq('QC4 SAIL V', qc4.sail, 'V')
eq('QC4 first reach is a single change', qc4.reach.length > 0 && qc4.reach[0].combo, false)
eq('QC4 first reach SAIL IV', qc4.reach.length > 0 ? qc4.reach[0].sail : '', 'IV')

// 250 g footnote: iGRC 1; atypical airspace gives SAIL I
var qc5 = quickCheck({ dimM: 0.25, speedMs: 20, mtomG: 250, opType: 'VLOS',
                       popIdx: 4, airIdx: 0, m: qcM, strat: qcS })
eq('QC5 250 g atypical SAIL I', qc5.sail, 'I')

// grey Table 2 cell -> error, not a silent SAIL
var qc6 = quickCheck({ dimM: 25, speedMs: 60, mtomG: 25000, opType: 'VLOS',
                       popIdx: 6, airIdx: 2, m: qcM, strat: qcS })
eq('QC6 grey cell gives error', qc6.error !== '', true)

// both unknown: full range I to VI
var qc7 = quickCheck({ dimM: 0.9, speedMs: 15, mtomG: 900, opType: 'VLOS',
                       popIdx: -1, airIdx: -1, m: qcM, strat: qcS })
eq('QC7 range I-VI', qc7.range, { min: 'I', max: 'VI' })
eq('QC7 air options 7', qc7.airOptions.length, 7)

// 8 m UA: assemblies band is grey and metropolitan goes above GRC 7, both
// stay listed but flagged out of scope; the baseline uses the worst in-scope band
var qc8 = quickCheck({ dimM: 8, speedMs: 30, mtomG: 8000, opType: 'VLOS',
                       popIdx: -1, airIdx: 2, m: qcM, strat: qcS })
eq('QC8 all 7 bands listed', qc8.groundOptions.length, 7)
var qc8ok = 0
for (var i8 = 0; i8 < qc8.groundOptions.length; ++i8)
    if (qc8.groundOptions[i8].ok)
        ++qc8ok
eq('QC8 five bands in scope', qc8ok, 5)
eq('QC8 baseline SAIL VI', qc8.baseSail, 'VI')

// --- containment estimate in the quick check (v0.2.26) ---
// Direct table lookups: which robustness range the estimated SAIL points at.
var ce1 = containEstimate(0.9, 900, 15, 0)
eq('CE1 uses Table 8', ce1.tableId, 8)
eq('CE1 SAIL I spans Low to High', [ce1.min, ce1.max], ['Low', 'High'])
eq('CE1 text names the table', ce1.text.indexOf('Table 8') !== -1, true)

var ce2 = containEstimate(2.5, 3000, 15, 2)
eq('CE2 3 m UA uses Table 10 (shelter not assumed)', ce2.tableId, 10)
eq('CE2 SAIL III spans Low to Medium', [ce2.min, ce2.max], ['Low', 'Medium'])

var ce3 = containEstimate(15, 20000, 30, 0)
eq('CE3 20 m UA uses Table 12', ce3.tableId, 12)
eq('CE3 SAIL I spans Medium to High', [ce3.min, ce3.max], ['Medium', 'High'])

var ce4 = containEstimate(0.9, 200, 15, 1)
eq('CE4 small UA', ce4.small, true)
eq('CE4 text states 250 g', ce4.text.indexOf('250 g') !== -1, true)

// adjacent area: 3 minutes at 15 m/s is 2.7 km, clamped to the 5 km floor
eq('CE5 adjacent area floor', ce1.adjacentKm, 5)

// wired into quickCheck: the estimate follows the baseline SAIL
eq('qc1 contain Low at SAIL IV', [qc1.contain.min, qc1.contain.max], ['Low', 'Low'])
eq('qc1 contain text names Table 8', qc1.contain.text.indexOf('Table 8') !== -1, true)
eq('qc4 contain uses Table 10', qc4.contain.tableId, 10)
eq('qc5 small UA containment', qc5.contain.small, true)
eq('qc6 error has no contain', qc6.contain, null)

// --- handover channel to the quick check / wizard (v0.2.29) ---
eq('HANDOVER starts null', HANDOVER, null)
HANDOVER = { opTypeIdx: 2, groundIdx: 4, airIdx: 2 }
eq('HANDOVER roundtrip', HANDOVER, { opTypeIdx: 2, groundIdx: 4, airIdx: 2 })
HANDOVER = null
eq('HANDOVER clears', HANDOVER, null)


// regression for the residual ARC clamp: atypical airspace stays ARC a
eq('residualArc atypical stays a', residualArc('a', {vlosCrew:false, other:false}), 'a')
eq('residualArc atypical with mitigation stays a', residualArc('a', {vlosCrew:true, other:false}), 'a')
eq('residualArc b with VLOS stays b', residualArc('b', {vlosCrew:true, other:false}), 'b')

// --- SAIL quick check: scenario sweep (v0.2.6) ---
// Cross-validates quickCheck against the full wizard analyse() across a
// systematic grid: one UA per Table 2 column, every population band,
// every representative airspace environment, with and without VLOS.
var sweepN = 0, sweepFail = 0
function sweep(name, cond, detail) {
    ++sweepN
    if (!cond) { ++sweepFail; console.log('SWEEP FAIL ' + name + ': ' + detail) }
}

var SWEEP_UA = [
    { dimM: 0.25, speedMs: 10,  mtomG: 250 },
    { dimM: 0.9,  speedMs: 15,  mtomG: 900 },
    { dimM: 2.5,  speedMs: 30,  mtomG: 3000 },
    { dimM: 7,    speedMs: 70,  mtomG: 20000 },
    { dimM: 19,   speedMs: 110, mtomG: 95000 },
    { dimM: 39,   speedMs: 150, mtomG: 150000 }
]
for (var su = 0; su < SWEEP_UA.length; ++su) {
    var U = SWEEP_UA[su]
    for (var sp = 0; sp <= 6; ++sp) {
        for (var sa = 0; sa < QC_AIR.length; ++sa) {
            for (var ss = 0; ss < 2; ++ss) {
                var st = ss === 1 ? { vlosCrew: true, other: false } : { vlosCrew: false, other: false }
                var mm = { m1a: 'none', m1b: 'none', m1c: 'none', m2: 'none' }
                var detail = 'UA ' + U.dimM + 'm/' + U.speedMs + 'ms/' + U.mtomG + 'g pop ' + sp +
                             ' air ' + sa + (ss ? ' +VLOS' : '')
                var ig = computeIgrc({ dimM: U.dimM, speedMs: U.speedMs, mtomG: U.mtomG, popIdx: sp })
                var qcs = quickCheck({ dimM: U.dimM, speedMs: U.speedMs, mtomG: U.mtomG,
                                       opType: 'VLOS', popIdx: sp, airIdx: sa, m: mm, strat: st })
                var aw = { dimM: U.dimM, speedMs: U.speedMs, mtomG: U.mtomG,
                           mtomKg: U.mtomG / 1000, opType: 'VLOS', popIdx: sp,
                           mitigations: mm, air: QC_AIR[sa].q, strategic: st,
                           shelterAdjacent: false, limitCol: 0 }
                var rw = analyse(aw)
                if (ig.outOfScope) {
                    sweep('grey cell -> quick check error', qcs.error !== '', detail)
                } else if (rw.sail.sail === null) {
                    sweep('GRC above 7 -> quick check error', qcs.error !== '', detail)
                } else {
                    sweep('in-scope -> no error', qcs.error === '', detail)
                    sweep('SAIL matches wizard', qcs.sail === rw.sail.sail,
                           detail + ' qc=' + qcs.sail + ' wizard=' + rw.sail.sail)
                    sweep('GRC matches wizard', qcs.grc === rw.grc.grc,
                           detail + ' qc=' + qcs.grc + ' wizard=' + rw.grc.grc)
                    sweep('ARC matches wizard', qcs.arc === rw.residualArc,
                           detail + ' qc=' + qcs.arc + ' wizard=' + rw.residualArc)
                }
                if (qcs.error === '') {
                    var bIdx = SAIL_ORDER.indexOf(qcs.baseSail)
                    var seenCombo = false, prevIdx = -1, ordered = true
                    for (var rt = 0; rt < qcs.reach.length; ++rt) {
                        var item = qcs.reach[rt]
                        var iIdx = SAIL_ORDER.indexOf(item.sail)
                        sweep('reach stays below base SAIL', iIdx < bIdx, detail + ' item ' + rt)
                        if (item.combo) {
                            seenCombo = true
                            sweep('combo label has separator', item.label.indexOf(' + ') > 0, detail)
                        } else {
                            sweep('single change listed before combos', !seenCombo, detail + ' item ' + rt)
                        }
                        if (iIdx < prevIdx) ordered = false
                        prevIdx = iIdx
                    }
                    sweep('reach sorted by SAIL', ordered, detail)
                }
            }
        }
    }
}
eq('sweep failures', sweepFail, 0)

// --- quick check: hand-computed scenarios from the SORA 2.5 tables ---
var h1 = quickCheck({ dimM: 2.5, speedMs: 30, mtomG: 3000, opType: 'VLOS',
                      popIdx: 5, airIdx: 2, m: qcM, strat: qcS })
eq('H1 2.5m metropolitan urban-low GRC 7', h1.grc, 7)
eq('H1 SAIL VI', h1.sail, 'VI')

var h2 = quickCheck({ dimM: 2.5, speedMs: 30, mtomG: 3000, opType: 'VLOS',
                      popIdx: 5, airIdx: 2,
                      m: { m1a: 'none', m1b: 'high', m1c: 'none', m2: 'none' }, strat: qcS })
eq('H2 M1(B) high lowers GRC 7 -> 5', h2.grc, 5)
eq('H2 SAIL IV', h2.sail, 'IV')

var h3a = quickCheck({ dimM: 7, speedMs: 70, mtomG: 20000, opType: 'VLOS',
                       popIdx: 2, airIdx: 1, m: qcM, strat: qcS })
eq('H3 7m lightly populated rural SAIL IV', h3a.sail, 'IV')
var h3d = quickCheck({ dimM: 7, speedMs: 70, mtomG: 20000, opType: 'VLOS',
                       popIdx: 2, airIdx: 4, m: qcM, strat: qcS })
eq('H3 same UA in TMZ above 150 m SAIL VI', h3d.sail, 'VI')

var h4 = quickCheck({ dimM: 0.9, speedMs: 15, mtomG: 900, opType: 'BVLOS',
                      popIdx: 4, airIdx: 0, m: qcM, strat: qcS })
eq('H4 BVLOS atypical SAIL IV', h4.sail, 'IV')
eq('H4 BVLOS atypical TMPR none', h4.tmpr, 'No requirement')

var h5 = quickCheck({ dimM: 19, speedMs: 110, mtomG: 95000, opType: 'VLOS',
                      popIdx: 3, airIdx: 2, m: qcM, strat: qcS })
eq('H5 19m sparsely populated SAIL VI', h5.sail, 'VI')
eq('H5 first reach is a single change', h5.reach.length > 0 && h5.reach[0].combo, false)
eq('H5 first single change reaches SAIL IV (M1(B) high)', h5.reach.length > 0 ? h5.reach[0].sail : '', 'IV')

var h6 = quickCheck({ dimM: 0.25, speedMs: 10, mtomG: 250, opType: 'VLOS',
                      popIdx: 4, airIdx: 2, m: qcM, strat: qcS })
eq('H6 250 g suburban urban-low GRC 1', h6.grc, 1)
eq('H6 SAIL IV (Table 7 starts at GRC 2)', h6.sail, 'IV')

var h7 = quickCheck({ dimM: 39, speedMs: 150, mtomG: 150000, opType: 'VLOS',
                      popIdx: 1, airIdx: 1, m: qcM, strat: qcS })
eq('H7 largest UA in remote rural SAIL V', h7.sail, 'V')
var h7v = quickCheck({ dimM: 39, speedMs: 150, mtomG: 150000, opType: 'VLOS',
                       popIdx: 1, airIdx: 1, m: qcM,
                       strat: { vlosCrew: true, other: false } })
eq('H7 VLOS observer cannot reduce ARC b to a', h7v.arc, 'b')

// --- Annex E section E.3: FTB reliability route ---
eq('FTB hours SAIL I', ftbHours('I'), 30)
eq('FTB hours SAIL II', ftbHours('II'), 300)
eq('FTB hours SAIL III', ftbHours('III'), 3000)
eq('FTB hours SAIL IV', ftbHours('IV'), 30000)
eq('FTB not feasible SAIL V', ftbHours('V'), null)
eq('FTB not feasible SAIL VI', ftbHours('VI'), null)
eq('FTB invalid sail gives null', ftbHours('X'), null)
eq('FTB OSO count', FTB_OSO.length, 17)
eq('FTB OSO ids', FTB_OSO.map(function (o) { return o.oso }).join(','), 'OSO #04,OSO #08,OSO #16,OSO #20,OSO #24,OSO #05,OSO #06,OSO #18,OSO #01,OSO #02,OSO #03,OSO #07,OSO #09,OSO #13,OSO #17,OSO #19,OSO #23')
eq('FTB OSO notes non-empty', FTB_OSO.every(function (o) { return o.note.length > 40 }), true)
eq('FTB OSO 04 mentions 30,000 h', FTB_OSO[0].note.indexOf('30,000') !== -1, true)

// --- Annex A A.5.2.3: S_CVmax estimate (v0.2.32) ---
eq('SCV multirotor 10 m/s default reaction = Annex A example 22.1 m',
   estimateScv('rotor', 10).value, 22.1)
eq('SCV fixed-wing 30 m/s default reaction = Annex A example 195.9 m',
   estimateScv('airplane', 30).value, 195.9)
eq('SCV multirotor 20 m/s default 1 s = 47.4 m', estimateScv('rotor', 20).value, 47.4)
eq('SCV multirotor 20 m/s geofence 0.2 s = 31.4 m', estimateScv('rotor', 20, 0.2).value, 31.4)
eq('SCV note mentions the flight geography edge',
   estimateScv('rotor', 10).note.indexOf('flight geography') !== -1, true)
eq('SCV note warns below 1 s reaction',
   estimateScv('rotor', 10, 0.2).note.indexOf('geofence') !== -1, true)
eq('SCV missing speed gives 0', estimateScv('rotor', 0).value, 0)
eq('SCV hybrid worst case >= rotor', estimateScv('hybrid', 10).value >= estimateScv('rotor', 10).value, true)

// --- impliedReaction (inverted check) ---
eq('Implied reaction for 31.7 m rotor 20 m/s ~ 0.22 s',
   Math.abs(impliedReaction(31.7, 'rotor', 20) - 0.22) < 0.01, true)
eq('Implied reaction for 47.4 m rotor 20 m/s = 1 s',
   impliedReaction(47.4, 'rotor', 20), 1)
eq('Implied reaction for 22.1 m rotor 10 m/s = 1 s',
   impliedReaction(22.1, 'rotor', 10), 1)
eq('Implied reaction impossible band is negative',
   impliedReaction(20, 'rotor', 20) < 0, true)
eq('Implied reaction missing input gives null', impliedReaction(0, 'rotor', 20), null)

// --- Annex A A.5.2.4: GRB estimate, 1:1 and ballistic (v0.2.32) ---
eq('GRB 1:1 equals H_CVmax', estimateGrb('1to1', 113.1, 10).value, 113.1)
eq('GRB ballistic 1000 m / 20 m/s = 285.7 m',
   Math.abs(estimateGrb('ballistic', 1000, 20).value - 285.7) < 0.1, true)
eq('GRB ballistic 113.1 m / 10 m/s = 48.0 m',
   Math.abs(estimateGrb('ballistic', 113.1, 10).value - 48.0) < 0.1, true)
eq('GRB ballistic note mentions 0.5 x CD',
   estimateGrb('ballistic', 1000, 20).note.indexOf('0.5 x CD') !== -1, true)
eq('GRB ballistic without speed gives 0', estimateGrb('ballistic', 1000, 0).value, 0)
eq('GRB without H_CVmax gives 0', estimateGrb('ballistic', 0, 20).value, 0)
eq('GRB 1:1 note names the principle',
   estimateGrb('1to1', 100, 20).note.indexOf('1:1') !== -1, true)

// application text carries the ballistic method line (v0.2.32)
var a5 = JSON.parse(JSON.stringify(a1))
a5.grbMethod = 'ballistic'
var app5 = buildApplication(a5, r1)
eq('P5 app ballistic line present',
   app5.indexOf('ballistic model (Annex A A.5.2.4') !== -1, true)
var a6 = JSON.parse(JSON.stringify(a1)); a6.grbMethod = '1to1'
var app6 = buildApplication(a6, r1)
eq('P6 app 1:1 line present', app6.indexOf('Sized per the 1:1 principle') !== -1, true)

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
