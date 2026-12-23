// SORA 2.5 logic - Specific Operations Risk Assessment (JARUS, 13.05.2024).
// Implements Phase 1 requirements derivation (Steps 2-9) of the SORA Main Body
// (JAR-DEL-SRM-SORA-MB-2.5): iGRC, ground risk mitigations (Annex B),
// initial/residual ARC, TMPR, SAIL, containment (Annex E) and the OSO
// robustness assignment. Also builds a Phase 1 application summary that
// follows the Annex A (doc 26) risk assessment template, ready to send to
// the competent authority.
// Pure functions only - no Qt imports - so this file can be reused/tested easily.

.pragma library

// ---------------------------------------------------------------- Step 2: iGRC

// SORA 2.5 Main Body Table 3 - population bands (qualitative descriptors).
var POP_BANDS = [
    { key: 'controlled', label: 'Controlled ground area',
      hint: 'Only involved persons; uninvolved persons are not allowed to enter' },
    { key: 'p5', label: '< 5 people/km2 (remote)',
      hint: 'Forests, deserts, large farm parcels; ~1 small building per km2' },
    { key: 'p50', label: '< 50 people/km2 (lightly populated)',
      hint: 'Small farms, residential areas with very large lots' },
    { key: 'p500', label: '< 500 people/km2 (sparsely populated / residential)',
      hint: 'Homes and small businesses with ~1 acre lots' },
    { key: 'p5000', label: '< 5,000 people/km2 (suburban / low density metropolitan)',
      hint: 'Single family homes on small lots, apartment complexes, commercial buildings' },
    { key: 'p50000', label: '< 50,000 people/km2 (high density metropolitan)',
      hint: 'Mostly large multistory buildings, downtown areas' },
    { key: 'p50000p', label: '> 50,000 people/km2 (assemblies of people)',
      hint: 'Densest city areas, large gatherings: stadiums, concerts' }
]

// Main Body Table 2 - intrinsic Ground Risk Class.
// Rows = POP_BANDS index (0..6), columns = UA column (0..4).
// -1 = not part of SORA (certified category).
var IGRC = [
    [1, 1, 2, 3, 3],
    [2, 3, 4, 5, 6],
    [3, 4, 5, 6, 7],
    [4, 5, 6, 7, 8],
    [5, 6, 7, 8, 9],
    [6, 7, 8, 9, 10],
    [7, 8, -1, -1, -1]
]

// Column definitions of Table 2: max characteristic dimension / max speed.
var UA_COLS = [
    { dim: 1,  speed: 25 },
    { dim: 3,  speed: 35 },
    { dim: 8,  speed: 75 },
    { dim: 20, speed: 120 },
    { dim: 40, speed: 200 }
]

// Leftmost Table 2 column matching BOTH the maximum characteristic dimension
// and the maximum speed of the UA (Main Body 4.2.4 guidance).
// Returns -1 if no column applies (dim > 40 m or speed > 200 m/s).
function uaColumn(dimM, speedMs) {
    for (var c = 0; c < UA_COLS.length; ++c) {
        if (dimM <= UA_COLS[c].dim && speedMs <= UA_COLS[c].speed)
            return c
    }
    return -1
}

// Step 2. answers: dimM (max characteristic dimension, m), speedMs, mtomG,
// popIdx (POP_BANDS index).
// Returns { igrc, col, outOfScope, note }.
function computeIgrc(answers) {
    var col = uaColumn(answers.dimM, answers.speedMs)
    if (col === -1)
        return { igrc: -1, col: -1, outOfScope: true,
                 note: 'UA dimension above 40 m or speed above 200 m/s - outside the iGRC table. Use the Annex F quantitative model or discuss the certified category with the authority.' }
    // Table 2 footnote: <= 250 g and <= 25 m/s gives iGRC 1 regardless of population.
    if (answers.mtomG <= 250 && answers.speedMs <= 25)
        return { igrc: 1, col: col, outOfScope: false,
                 note: 'UA <= 250 g with maximum speed <= 25 m/s: iGRC is 1 regardless of population density (Table 2 footnote).' }
    var igrc = IGRC[answers.popIdx][col]
    if (igrc === -1)
        return { igrc: -1, col: col, outOfScope: true,
                 note: 'Grey cell in Table 2 - not part of the SORA methodology. Discuss the certified category with the competent authority.' }
    return { igrc: igrc, col: col, outOfScope: false, note: '' }
}

// ------------------------------------------------------- Step 3: mitigations

// Main Body Table 5 - mitigations for final GRC determination.
// Robustness -> credit. m = { m1a, m1b, m1c, m2 } each
// 'none' | 'low' | 'medium' | 'high' as applicable.
var MIT_CREDIT = {
    m1a: { low: -1, medium: -2 },      // Strategic - Sheltering
    m1b: { medium: -1, high: -2 },     // Strategic - Operational restrictions
    m1c: { low: -1 },                  // Tactical - Ground observation
    m2:  { medium: -1, high: -2 }      // Effects of UA impact dynamics reduced
}

function level(m, key) {
    return (m && m[key] && MIT_CREDIT[key][m[key]]) || 0
}

function mitigationWarnings(m) {
    var w = []
    if (m.m1a === 'medium' && m.m1b && m.m1b !== 'none')
        w.push('Annex B: medium robustness M1(A) sheltering cannot be combined with M1(B) mitigations. Low robustness M1(A) can.')
    if (m.m1c && m.m1c !== 'none' && m.m1c !== 'low')
        w.push('M1(C) ground observation only has a low robustness level (credit -1).')
    return w
}

// Step 3. The final GRC cannot be reduced below the lowest value in the
// applicable Table 2 column (controlled ground area row) by M1 mitigations.
// Final GRC > 7 is out of SORA scope.
function finalGrc(igrc, col, m) {
    var floor = IGRC[0][col]                     // controlled ground area row
    var m1 = level(m, 'm1a') + level(m, 'm1b') + level(m, 'm1c')
    var grc = igrc + m1
    if (grc < floor)
        grc = floor
    grc += level(m, 'm2')
    if (grc < 1)
        grc = 1
    var out = grc > 7
    return { grc: grc, outOfScope: out }
}

function mitigationLine(key, m) {
    var names = {
        m1a: 'M1(A) Strategic - Sheltering',
        m1b: 'M1(B) Strategic - Operational restrictions',
        m1c: 'M1(C) Tactical - Ground observation',
        m2: 'M2 - Effects of UA impact dynamics are reduced'
    }
    var v = m[key]
    if (!v || v === 'none')
        return names[key] + ': none'
    return names[key] + ': ' + v[0].toUpperCase() + v.slice(1) + ' (' + MIT_CREDIT[key][v] + ')'
}

// ------------------------------------------------------- Steps 4-6: air risk

// Step 4 - initial ARC from the airspace questions.
// The 12 Airspace Encounter Classes of Figure 6 / AMC1 to Art. 11 Annex C.1.
// q = { atypical, airportEnv, controlled, tmz, urban, above150m, aboveFL600 }
function initialArc(q) {
    if (q.atypical)
        return 'a'
    if (q.airportEnv)
        return q.controlled ? 'd' : 'c'
    if (q.aboveFL600)
        return 'b'
    if (q.above150m)
        return (q.tmz || q.controlled) ? 'd' : 'c'
    return (q.tmz || q.controlled || q.urban) ? 'c' : 'b'
}

var ARC_LABELS = {
    a: 'ARC a - very low encounter rate (atypical/segregated airspace)',
    b: 'ARC b - low encounter rate (e.g. rural, uncontrolled, low altitude)',
    c: 'ARC c - moderate encounter rate (urban, controlled or TMZ below 150 m)',
    d: 'ARC d - high encounter rate (airport environment, TMZ/controlled above 150 m)'
}

// Step 5 - strategic mitigations lower the initial ARC.
// VLOS (or pilot-side observer) reduces the ARC by one class, but never to
// ARC a. In ARC d environments an additional agreement with ATC may be
// required (Main Body 4.5.4).
function residualArc(initial, strat) {
    var order = ['a', 'b', 'c', 'd']
    var i = order.indexOf(initial)
    var reductions = 0
    if (strat.vlosCrew)
        ++reductions
    if (strat.other)
        ++reductions
    var r = i - reductions
    if (r < 1) {
        // A strategic mitigation can never reduce the residual ARC to a,
        // but an operation in atypical/segregated airspace already starts
        // at ARC a and stays there (Annex C).
        r = (i === 0) ? 0 : 1
    }
    return order[r]
}

// Note for Step 5: shown when an active strategic mitigation is capped
// because the residual ARC cannot be reduced to a (atypical airspace only).
function residualArcNote(initial, strat) {
    var i = ['a', 'b', 'c', 'd'].indexOf(initial)
    var reductions = (strat.vlosCrew ? 1 : 0) + (strat.other ? 1 : 0)
    if (reductions > 0 && i > 0 && i - reductions < 1)
        return 'Note: the strategic mitigation would reduce the initial ARC by ' +
               reductions + (reductions > 1 ? ' classes' : ' class') +
               ', but the residual ARC cannot be reduced to a. ARC a applies only to ' +
               'atypical/segregated airspace, so the residual ARC remains b.'
    return ''
}

// Step 6 - TMPR (Main Body Table 6). VLOS is an acceptable tactical
// mitigation for all ARC levels; for BVLOS segments the TMPR robustness
// follows the residual ARC.
function tmpr(arc, opType) {
    if (opType === 'VLOS' || opType === 'EVLOS')
        return { req: 'VLOS deconfliction scheme (detect and avoid by the remote crew)',
                 robustness: 'VLOS/EVLOS is an acceptable tactical mitigation for all ARC levels - document the VLOS deconfliction scheme: how traffic is detected and the criteria used to avoid it' }
    var map = {
        a: ['No requirement', 'No requirement'],
        b: ['Low', 'Low'],
        c: ['Medium', 'Medium'],
        d: ['High', 'High']
    }
    var t = map[arc]
    return { req: t[0], robustness: t[1] }
}

// ---------------------------------------------------------- Step 7: SAIL

// Main Body Table 7 - SAIL determination. Rows: final GRC 2-7 (>7 = certified),
// columns: residual ARC a, b, c, d.
var SAIL_TABLE = {
    2: ['I', 'II', 'IV', 'VI'],
    3: ['II', 'II', 'IV', 'VI'],
    4: ['III', 'III', 'IV', 'VI'],
    5: ['IV', 'IV', 'IV', 'VI'],
    6: ['V', 'V', 'V', 'VI'],
    7: ['VI', 'VI', 'VI', 'VI']
}

function sailFor(grc, arc) {
    if (grc > 7)
        return { sail: null, note: 'Final GRC above 7 is outside the scope of SORA - discuss the certified category with the competent authority.' }
    var row = grc < 2 ? SAIL_TABLE[2] : SAIL_TABLE[grc]
    var idx = ['a', 'b', 'c', 'd'].indexOf(arc)
    return { sail: row[idx], note: '' }
}

// ------------------------------------------------------ Step 8: containment

// Tables 8-13. Columns: { density: null (no upper limit) | people/km2,
// assemblies: '>400k' | '40k-400k' | '<40k' }.
// Rows per SAIL index 0..5 (I..VI): 'H' high, 'M' medium, 'L' low,
// 'X' out of scope for that combination.
var CONTAINMENT_TABLES = [
    { id: 8, ua: '1 m UA (< 25 m/s)', shelterAssumed: true,
      cols: [ { density: null,  assemblies: '>400k' },
              { density: 50000, assemblies: '40k-400k' },
              { density: 50000, assemblies: '<40k' } ],
      rows: [ ['H','M','L'], ['H','M','L'], ['M','L','L'], ['L','L','L'], ['L','L','L'], ['L','L','L'] ] },
    { id: 9, ua: '3 m UA (< 35 m/s) - shelter applicable', shelterAssumed: true,
      cols: [ { density: null,  assemblies: '>400k' },
              { density: 50000, assemblies: '40k-400k' },
              { density: 50000, assemblies: '<40k' },
              { density: 5000,  assemblies: '<40k' } ],
      rows: [ ['X','H','M','L'], ['X','H','M','L'], ['X','M','L','L'], ['M','L','L','L'], ['L','L','L','L'], ['L','L','L','L'] ] },
    { id: 10, ua: '3 m UA (< 35 m/s) - shelter not applicable', shelterAssumed: false,
      cols: [ { density: null,  assemblies: '>400k' },
              { density: 50000, assemblies: '40k-400k' },
              { density: 5000,  assemblies: '<40k' },
              { density: 500,   assemblies: '<40k' } ],
      rows: [ ['X','H','M','L'], ['X','H','M','L'], ['X','M','L','L'], ['M','L','L','L'], ['L','L','L','L'], ['L','L','L','L'] ] },
    { id: 11, ua: '8 m UA (< 75 m/s)', shelterAssumed: false,
      cols: [ { density: null,  assemblies: '>400k' },
              { density: 50000, assemblies: '40k-400k' },
              { density: 5000,  assemblies: '<40k' },
              { density: 500,   assemblies: '<40k' },
              { density: 50,    assemblies: '<40k' } ],
      rows: [ ['X','X','H','M','L'], ['X','X','H','M','L'], ['X','X','M','L','L'], ['X','M','L','L','L'], ['M','L','L','L','L'], ['L','L','L','L','L'] ] },
    { id: 12, ua: '20 m UA (< 125 m/s)', shelterAssumed: false,
      cols: [ { density: null,  assemblies: '>400k' },
              { density: 50000, assemblies: '40k-400k' },
              { density: 5000,  assemblies: '<40k' },
              { density: 500,   assemblies: '<40k' },
              { density: 50,    assemblies: '<40k' } ],
      rows: [ ['X','X','X','H','M'], ['X','X','X','H','M'], ['X','X','X','M','L'], ['X','X','M','L','L'], ['X','M','L','L','L'], ['M','L','L','L','L'] ] },
    { id: 13, ua: '40 m UA (< 200 m/s)', shelterAssumed: false,
      cols: [ { density: null,  assemblies: '>400k' },
              { density: 50000, assemblies: '40k-400k' },
              { density: 5000,  assemblies: '<40k' },
              { density: 500,   assemblies: '<40k' },
              { density: 50,    assemblies: '<40k' } ],
      rows: [ ['X','X','X','X','H'], ['X','X','X','X','H'], ['X','X','X','X','M'], ['X','X','X','M','L'], ['X','X','M','L','L'], ['X','M','L','L','L'] ] }
]

// Select the applicable containment table from the UA dimension and,
// for a 3 m UA, whether sheltering applies in the adjacent area.
function containmentTable(dimM, shelterApplicable) {
    if (dimM <= 1)
        return CONTAINMENT_TABLES[0]
    if (dimM <= 3)
        return shelterApplicable ? CONTAINMENT_TABLES[1] : CONTAINMENT_TABLES[2]
    if (dimM <= 8)
        return CONTAINMENT_TABLES[3]
    if (dimM <= 20)
        return CONTAINMENT_TABLES[4]
    return CONTAINMENT_TABLES[5]
}

// Lateral outer limit of the adjacent area: distance flown in 3 minutes at
// maximum speed, never less than 5 km, never more than 35 km.
function adjacentAreaKm(speedMs) {
    var d = 3 * 60 * speedMs / 1000
    if (d < 5) d = 5
    if (d > 35) d = 35
    return Math.round(d * 10) / 10
}

// ---- Operational volume dimensions derived from the SORA 2.5 rules ----

// hCv = maximum height of the operational volume (top of the contingency
// volume, m); speedMs = maximum operational speed (m/s).
// 1:1 principle (Annex E section E.4, Criterion #1): the ground risk buffer
// is at least as wide as the maximum height of the operational volume.
// Medium/high containment robustness may require a bigger buffer (the
// authority can ask for a refined size, Main Body 4.8).
// Adjacent area lateral outer limit (Main Body 4.8, Figure 7): the distance
// flown in 3 minutes at maximum cruise speed, minimum 5 km, measured from
// the edge of the operational volume - use it as S_AV (the ground risk
// buffer adds on top of the operational volume, so do not subtract it).
// Special cases (Main Body 4.8): a ground risk buffer larger than the
// adjacent area removes the adjacent area assessment; a buffer above 1 km
// removes the assemblies-of-people consideration.
// Flight geography and contingency volume sizes remain operator-defined
// (Main Body 2.2.2/2.2.3) - SORA does not prescribe numbers for them.
function opVolumeDims(hCv, speedMs) {
    var grb = (hCv > 0) ? hCv : 0
    var rawKm = Math.round((3 * 60 * (speedMs || 0) / 1000) * 10) / 10
    var adjKm = adjacentAreaKm(speedMs || 0)
    var notes = []
    if (grb > 0)
        notes.push('S_GRBmax: at least ' + grb + ' m - the 1:1 principle (Annex E, Criterion #1): the ground risk buffer extends at least as far as the maximum height of the operational volume (H_CVmax = ' + hCv + ' m), so a UA that falls out of control lands outside the operational volume. Medium/high containment robustness may require a bigger buffer.')
    else
        notes.push('Enter H_CVmax (the top of the operational volume) to derive the ground risk buffer from the 1:1 principle.')
    if (speedMs > 0)
        notes.push('Adjacent area outer limit: 3 minutes at maximum speed = ' + rawKm + ' km' +
                   (rawKm < 5 ? ' - raised to the 5 km minimum' : (rawKm > 35 ? ' - limited to the 35 km maximum' : '')) +
                   ' - so ' + adjKm + ' km from the edge of the operational volume (Main Body 4.8). Use it as S_AV = ' + Math.round(adjKm * 1000) + ' m.')
    else
        notes.push('Adjacent area outer limit: ' + adjKm + ' km from the edge of the operational volume (3 minutes at maximum speed, minimum 5 km, Main Body 4.8) - enter the maximum speed for the exact distance. Use it as S_AV.')
    if (grb > 0 && grb >= adjKm * 1000)
        notes.push('With this buffer (' + grb + ' m) the ground risk buffer reaches beyond the adjacent area - the adjacent area assessment is not required (Main Body 4.8).')
    else if (grb > 1000)
        notes.push('With a buffer above 1 km the assemblies-of-people consideration for the adjacent area does not apply (Main Body 4.8).')
    else if (grb > 0)
        notes.push('Assemblies of people within 1 km of the operational volume must be considered (buffer at or below 1 km, Main Body 4.8).')
    notes.push('H_FGmax, H_CVmax, S_CVmax and H_AV are not fixed by SORA 2.5 - size them for the planned flight and your contingency procedures.')
    return { grb: grb, adjKm: adjKm, adjM: adjKm * 1000, notes: notes }
}

/* Consistency warnings for the Step 1 volume dimensions (SORA 2.5 geometry:
   flight geography inside contingency volume, ground risk buffer around the
   operational volume, adjacent area/volume beyond it). */
function opVolumeWarnings(a) {
    var w = []
    var hFg = a.hFg || 0, hCv = a.hCv || 0, sCv = a.sCv || 0
    var sGrb = a.sGrb || 0, hAv = a.hAv || 0, sAv = a.sAv || 0
    if (hFg > 0 && hCv > 0 && hFg > hCv)
        w.push('H_FGmax (' + hFg + ' m) is above H_CVmax (' + hCv + ' m) - the flight geography must lie inside the contingency volume (SORA Main Body 2.2.3).')
    if (hCv > 0 && sGrb > 0 && sGrb < hCv)
        w.push('S_GRBmax (' + sGrb + ' m) is below H_CVmax (' + hCv + ' m) - the 1:1 principle (Annex E, Criterion #1) expects a ground risk buffer at least as wide as the maximum height of the operational volume.')
    if (sGrb > 0 && sAv > 0 && sAv < sGrb)
        w.push('S_AV (' + sAv + ' m) is smaller than S_GRBmax (' + sGrb + ' m) - the adjacent area must extend beyond the ground risk buffer (Main Body 4.8).')
    if (hAv > 0 && hCv > 0 && hAv < hCv)
        w.push('H_AV (' + hAv + ' m) is below H_CVmax (' + hCv + ' m) - the adjacent volume should reach at least as high as the operational volume.')
    return w
}

function containmentLevel(table, sailIdx, colIdx) {
    var v = table.rows[sailIdx][colIdx]
    if (v === 'X')
        return { outOfScope: true, level: '' }
    var names = { H: 'High', M: 'Medium', L: 'Low' }
    return { outOfScope: false, level: names[v] }
}

function limitLabel(col) {
    var d = col.density === null ? 'no upper limit' : ('< ' + col.density + ' people/km2')
    var a = col.assemblies === '>400k' ? 'assemblies > 400k people'
          : col.assemblies === '40k-400k' ? 'assemblies of 40k-400k people'
          : 'assemblies < 40k people'
    return d + ', ' + a
}

// ---- Annex A A.5.2.3: S_CVmax estimate ----
// Horizontal extension of the contingency volume BEYOND the outer edge of
// the flight geography (the contingency volume surrounds the flight
// geography, Main Body 2.2.3): S_CV = S_GNSS + S_Pos + S_K + S_R + S_CM.
// Defaults: S_GNSS 3 m, S_Pos 3 m, S_K 1 m, reaction time 1 s (manual;
// A.5.2.3: "t_R can also be smaller in fully automatic systems (e.g.
// geofence)" - substitute documented values when available).
// configKey: 'airplane' | 'rotor' | 'hybrid' | 'other'.
function estimateScv(configKey, speedMs, reactionSec) {
    var g = 9.81
    var v = speedMs || 0
    if (v <= 0)
        return { value: 0, note: 'Enter the maximum speed first.' }
    var tR = (reactionSec === undefined || reactionSec === null) ? 1 : reactionSec
    var sR = v * tR
    var sCM = 0, desc = ''
    if (configKey === 'airplane') {
        sCM = v * v / (g * Math.tan(30 * Math.PI / 180))
        desc = 'fixed-wing 180-degree turn (bank 30 degrees)'
    } else if (configKey === 'rotor') {
        sCM = 0.5 * v * v / (g * Math.tan(45 * Math.PI / 180))
        desc = 'braking to hover (max pitch 45 degrees)'
    } else if (configKey === 'hybrid') {
        var brake = 0.5 * v * v / g
        var turn = v * v / (g * Math.tan(30 * Math.PI / 180))
        sCM = Math.max(brake, turn)
        desc = 'worst case of braking and 180-degree turn'
    } else {
        sCM = 0.5 * v * v / g
        desc = 'conservative braking assumption'
    }
    var value = Math.round((3 + 3 + 1 + sR + sCM) * 10) / 10
    var reactionNote = 'Reaction time assumed: ' + tR + ' s'
            + (tR < 1 ? ' - below the 1 s manual default; document the geofence/automatic response time (test report, OSO #18 evidence in the CSP).'
                      : ' (manual default).')
    return { value: value,
             note: 'S_CVmax = 3 + 3 + 1 m + ' + sR.toFixed(1) + ' m (' + tR + ' s reaction) + ' +
                   sCM.toFixed(1) + ' m (' + desc + ') = ' + value +
                   ' m, measured from the outer edge of the flight geography (Annex A, A.5.2.3). ' +
                   'Defaults can be substituted with documented values (e.g. geofence reaction time). ' +
                   reactionNote }
}

// Implied maximum reaction time for a manually entered S_CVmax, per Annex A
// A.5.2.3 (inverted): t_R = (S_CV - 7 - S_CM) / V0. Returns seconds rounded
// to 0.01, negative when the band is smaller than the fixed terms plus the
// contingency manoeuvre, null when the inputs are missing.
function impliedReaction(scvM, configKey, speedMs) {
    var g = 9.81
    var v = speedMs || 0
    if (v <= 0 || scvM <= 0)
        return null
    var sCM = (configKey === 'airplane') ? v * v / (g * Math.tan(30 * Math.PI / 180))
            : (configKey === 'hybrid') ? Math.max(0.5 * v * v / g, v * v / (g * Math.tan(30 * Math.PI / 180)))
            : 0.5 * v * v / g
    return Math.round((scvM - 7 - sCM) / v * 100) / 100
}

// Ground risk buffer estimate (Annex A A.5.2.4). method: '1to1' or
// 'ballistic' (multirotor/rotorcraft only). Ballistic: S_GRB = V0*sqrt(2*H_CV/g)
// + 0.5*CD; CD is not known here, so the returned value EXCLUDES 0.5*CD and
// the note says to add it. Returns { value, note }.
function estimateGrb(method, hCv, speedMs) {
    if (hCv <= 0)
        return { value: 0, note: 'Enter H_CVmax first.' }
    if (method === 'ballistic') {
        if (speedMs <= 0)
            return { value: 0, note: 'Ballistic needs the maximum speed (V0) - enter it under UA characteristics.' }
        var v = Math.round(speedMs * Math.sqrt(2 * hCv / 9.81) * 10) / 10
        return { value: v,
                 note: 'Ballistic (multirotor/rotorcraft only, Annex A A.5.2.4): S_GRB = V0 x sqrt(2 x H_CVmax / g) = ' + speedMs + ' x sqrt(2 x ' + hCv + ' / 9.81) = ' + v + ' m, plus 0.5 x CD (add half the UA characteristic dimension). The authority may still require the 1:1 width if containment robustness is medium/high (Annex E, Criterion #1).' }
    }
    return { value: hCv,
             note: '1:1 principle (Annex E, Criterion #1): S_GRB = H_CVmax = ' + hCv + ' m (plus 0.5 x CD if applied per Annex A A.5.2.4).' }
}

// Containment (CSP) estimate for the quick check: which robustness level
// the estimated SAIL points at in the applicable containment table
// (Tables 8-13). The adjacent area is not known here, so the level is
// varied over the table's columns; for a 3 m UA sheltering is not
// assumed (worst case: Table 10 instead of Table 9).
function containEstimate(dimM, mtomG, speedMs, sailIdx) {
    var km = adjacentAreaKm(speedMs)
    if (mtomG <= 250)
        return { small: true, tableId: 0, adjacentKm: km, min: 'Low', max: 'Low',
                 text: 'Containment: only low robustness - the UA is 250 g or less, nothing specifically required (Annex E)' }
    var t = containmentTable(dimM, false)
    var rank = { L: 0, M: 1, H: 2 }, names = ['Low', 'Medium', 'High']
    var mn = 99, mx = -1
    for (var c = 0; c < t.cols.length; ++c) {
        var v = t.rows[sailIdx][c]
        if (v === 'X')
            continue
        if (rank[v] < mn)
            mn = rank[v]
        if (rank[v] > mx)
            mx = rank[v]
    }
    if (mx < 0)
        return { small: false, tableId: t.id, adjacentKm: km, min: '', max: '',
                 text: 'Containment (Table ' + t.id + '): out of scope for this UA and SAIL at every adjacent area - discuss the certified category' }
    return { small: false, tableId: t.id, adjacentKm: km,
             min: names[mn], max: names[mx],
             text: 'Containment (Table ' + t.id + '): ' +
                   (mn === mx ? names[mx] : names[mn] + ' to ' + names[mx]) +
                   ' robustness, depending on the adjacent area within ' + km + ' km' }
}

// ----------------------------------------------- Step 9: operational safety

// Main Body Table 14 - recommended OSO robustness per SAIL (I..VI).
// NR = not required, L = Low, M = Medium, H = High.
var OSOS = [
    { id: 1,  text: 'Operator is competent and/or proven',                                            levels: ['NR','L','M','H','H','H'] },
    { id: 2,  text: 'UAS manufactured by competent and/or proven entity',                             levels: ['NR','NR','L','M','H','H'] },
    { id: 3,  text: 'UAS maintained by competent and/or proven entity',                               levels: ['L','L','M','M','H','H'] },
    { id: 4,  text: 'UAS components essential to safe operations are designed to an Airworthiness Design Standard (ADS)', levels: ['NR','NR','NR','L','M','H'] },
    { id: 5,  text: 'UAS is designed considering system safety and reliability',                    levels: ['NR','NR','L','M','H','H'] },
    { id: 6,  text: 'C3 link characteristics are appropriate for the operation',                     levels: ['NR','L','L','M','H','H'] },
    { id: 7,  text: 'Conformity check of the UAS configuration',                                      levels: ['L','L','M','M','H','H'] },
    { id: 8,  text: 'Operational procedures are defined, validated and adhered to',                   levels: ['L','M','H','H','H','H'] },
    { id: 9,  text: 'Remote crew trained and current',                                                levels: ['L','L','M','M','H','H'] },
    { id: 13, text: 'External services supporting UAS operations are adequate to the operation',      levels: ['L','L','M','H','H','H'] },
    { id: 16, text: 'Multi-crew coordination',                                                       levels: ['L','L','M','M','H','H'] },
    { id: 17, text: 'Remote crew is fit to operate',                                                  levels: ['L','L','M','M','H','H'] },
    { id: 18, text: 'Automatic protection of the flight envelope from human errors',                  levels: ['NR','NR','L','M','H','H'] },
    { id: 19, text: 'Safe recovery from human errors',                                                levels: ['NR','NR','L','M','M','H'] },
    { id: 20, text: 'A Human Factors evaluation has been performed and the HMI found appropriate for the mission', levels: ['NR','L','L','M','M','H'] },
    { id: 23, text: 'Environmental conditions for safe operations defined, measurable and adhered to', levels: ['L','L','M','M','H','H'] },
    { id: 24, text: 'UAS designed and qualified for adverse environmental conditions',                levels: ['NR','NR','M','H','H','H'] }
]

// What each OSO covers and what evidence/documentation the authority
// expects in the Comprehensive Safety Portfolio. Annex E structures the
// criteria as procedures, technical (integrity) and training requirements -
// the robustness level (L/M/H) sets how deep that evidence must go.
var OSO_DESC = {
    1:  'Covers the operator organisation: staff competence and experience, safety policy and processes. Evidence: operations manual, CVs/qualification records, training system. Depth of evidence scales with the robustness level (Annex E).',
    2:  'Covers who designed and built the UAS: designer/manufacturer competence, production and quality control. Evidence: manufacturer declarations, type/design documentation, production and test records.',
    3:  'Covers upkeep of the UAS: maintenance programme, competent maintainers, spare parts control, recorded defects and their rectification. Evidence: maintenance manual, logs, review records.',
    4:  'Covers components essential to safe flight: designed to an airworthiness or recognised industry standard. Evidence: list of critical components, design standard declarations, design documentation.',
    5:  'Covers the overall design: system safety analyses, failure modes, reliability targets. Evidence: FHA/FMEA or equivalent analyses, reliability data. NR at SAIL I-II, but novel/complex designs intended for SAIL II must still be assessed (Annex E, Table 14 footnote c).',
    6:  'Covers the command-and-control link: latency, range, integrity, continuity, interference behaviour and link-loss handling. Evidence: link specification, test reports, spectrum/interference analysis.',
    7:  'Covers configuration conformity: each individual UA matches the documented type design. Evidence: conformity inspection records, configuration control.',
    8:  'Covers operational procedures: normal, abnormal and emergency procedures defined, validated and adhered to. Evidence: operations manual, validation results (flight test/simulation), compliance monitoring.',
    9:  'Covers the remote crew: initial and recurrent training, licences/certificates, currency. Evidence: training programme, training records, check results.',
    13: 'Covers external services the operation relies on (weather, NOTAM, tracking/UTM, air traffic services). Evidence: service descriptions, SLAs, reliability data, interface checks.',
    16: 'Covers multi-crew operations: task sharing, communication and coordination between pilot(s) and observers. Evidence: crew coordination procedures and training.',
    17: 'Covers remote crew fitness: health, fatigue and impairment management. Evidence: fitness policy, rest/duty scheme, self-declaration process.',
    18: 'Covers automation protecting the flight envelope from crew errors: geofencing, height/speed limits, automatic return. Evidence: system description, test results.',
    19: 'Covers safe recovery from crew errors: procedures and means to detect and correct a mistake before it escalates. Evidence: recovery procedures, training, system behaviour.',
    20: 'Covers human factors: evaluation of remote-crew workload and HMI/usability. Evidence: human factors evaluation report.',
    23: 'Covers environmental limits: wind, visibility, temperature etc. defined, measurable and adhered to. Evidence: operating envelope, measurement and observation procedures.',
    24: 'Covers the UAS design and qualification for adverse environmental conditions: wind, precipitation, temperature extremes. Evidence: design data, qualification test results.'
}

// SAIL applicability of an OSO as text, grouped by consecutive equal
// levels, e.g. OSO #05 -> NR (SAIL I-II), Low (SAIL III), Medium (SAIL IV), High (SAIL V-VI). NR = not required.
var OSO_LEVEL_LABEL = { NR: 'NR', L: 'Low', M: 'Medium', H: 'High' };
function osoLevelsText(id) {
    for (var i = 0; i < OSOS.length; i++) {
        if (OSOS[i].id !== id) continue;
        var lv = OSOS[i].levels, out = [], s = 0;
        for (var k = 1; k <= lv.length; k++) {
            if (k === lv.length || lv[k] !== lv[s]) {
                var range = (s === k - 1) ? ('SAIL ' + SAIL_ORDER[s]) : ('SAIL ' + SAIL_ORDER[s] + '-' + SAIL_ORDER[k - 1]);
                out.push((OSO_LEVEL_LABEL[lv[s]] || lv[s]) + ' (' + range + ')');
                s = k;
            }
        }
        return out.join(', ');
    }
    return '';
}

/* Robustness level code of an OSO at a SAIL index (0-5); '' if unknown. */
function osoLevelAt(id, sailIdx) {
    for (var i = 0; i < OSOS.length; i++) {
        if (OSOS[i].id === id)
            return (sailIdx >= 0 && sailIdx < OSOS[i].levels.length) ? OSOS[i].levels[sailIdx] : '';
    }
    return '';
}

/* Relevance of an OSO at a given SAIL (string 'I'..'VI'), for the
   checklist: 'Not required at SAIL II (NR)' / 'At SAIL III: Low robustness'. */
function osoRelevanceText(id, sail) {
    var idx = SAIL_ORDER.indexOf(sail);
    if (idx < 0) return '';
    var lv = osoLevelAt(id, idx);
    if (lv === '') return '';
    if (lv === 'NR') return 'Not required at SAIL ' + sail + ' (NR)';
    return 'At SAIL ' + sail + ': ' + (OSO_LEVEL_LABEL[lv] || lv) + ' robustness';
}

// Full pipeline. a = all wizard answers (see SoraOpPage/SoraGroundPage/
// SoraAirPage). Returns everything the result page and the application
// builder need.
function analyse(a) {
    var r = {}
    r.igrc = computeIgrc(a)
    r.mitigations = a.mitigations
    r.mitWarnings = mitigationWarnings(a.mitigations)
    r.grc = finalGrc(r.igrc.igrc, r.igrc.col, a.mitigations)
    r.initialArc = initialArc(a.air)
    r.residualArc = residualArc(r.initialArc, a.strategic)
    r.residualNote = residualArcNote(r.initialArc, a.strategic)
    r.tmpr = tmpr(r.residualArc, a.opType)
    r.sail = sailFor(r.grc.grc, r.residualArc)
    var sailIdx = ['I','II','III','IV','V','VI'].indexOf(r.sail.sail)
    r.sailIdx = sailIdx
    r.adjacentKm = adjacentAreaKm(a.speedMs)
    r.smallUa = a.mtomG <= 250
    r.contTable = containmentTable(a.dimM, a.shelterAdjacent)
    r.containment = { outOfScope: false, level: 'Low' }   // default (small UA)
    if (!r.smallUa && sailIdx >= 0 && a.limitCol >= 0)
        r.containment = containmentLevel(r.contTable, sailIdx, a.limitCol)
    return r
}

// --------------------------------------------- Annex A Phase 1 application

function yn(b) { return b ? 'Yes' : 'No' }

// Builds the Phase 1 application text following the SORA 2.5 Annex A
// (doc 26) section A.2 risk assessment template.
function buildApplication(a, r) {
    var L = []
    L.push('SPECIFIC OPERATIONAL RISK ASSESSMENT (SORA 2.5)')
    L.push('JARUS SORA Main Body 2.5 (JAR-DEL-SRM-SORA-MB-2.5, 13.05.2024)')
    L.push('Phase 1 - requirements derivation, prepared for the competent authority')
    L.push('')
    L.push('0. DATA OF THE UAS AND OPERATION (Annex A, A.2)')
    L.push('0.1 UAS operator identification: ' + (a.operator || '________________________'))
    L.push('0.2 Manufacturer or type certificate holder: ' + (a.manufacturer || '________________________'))
    L.push('0.3 Model name: ' + (a.model || '________________________'))
    L.push('0.4 Type of UAS configuration: ' + a.config)
    L.push('0.5 Is the UAS tethered during the operation? ' + yn(a.tethered))
    L.push('0.6 Maximum characteristic dimension: ' + a.dimM + ' m')
    L.push('0.7 Maximum take-off mass (MTOM): ' + a.mtomKg + ' kg')
    L.push('0.8 Maximum operational speed: ' + a.speedMs + ' m/s')
    L.push('0.9 Type of propulsion system: ' + a.propulsion)
    L.push('0.10 Number of type certificate or design organisation approval (if available):')
    L.push('     ____________________')
    L.push('0.11 Certificate of airworthiness (if available): ____________________')
    L.push('0.12 Number of noise certificate (if available): ____________________')
    L.push('0.13 Transport of dangerous goods? ' + yn(a.dangerousGoods))
    L.push('0.14 Type of operation: ' + a.opType)
    L.push('0.15 Does the remote pilot control more than one UA simultaneously? ' + yn(a.multiUa))
    L.push('')
    L.push('1. DESCRIPTION OF THE PROPOSED OPERATION (Step #1)')
    L.push('1.1 Short description: ' + (a.desc || '________________________________________'))
    L.push('1.2 Dimensions of the operational volume:')
    L.push('    Height of the flight geography (H_FGmax): ' + (a.hFg || '____') + ' m')
    L.push('    Height of the contingency volume (H_CVmax): ' + (a.hCv || '____') + ' m')
    L.push('    Width of the contingency volume (S_CVmax): ' + (a.sCv || '____') + ' m')
    L.push('    Width of the ground risk buffer (S_GRBmax): ' + (a.sGrb || '____') + ' m')
    if (a.sGrb && a.grbMethod === '1to1')
        L.push('    Sized per the 1:1 principle (Annex E, Criterion #1): the buffer is as wide as the maximum height of the operational volume.')
    else if (a.sGrb && a.grbMethod === 'ballistic')
        L.push('    Sized per the ballistic model (Annex A A.5.2.4, multirotor/rotorcraft): S_GRB = V0 x sqrt(2 x H_CVmax / g) + 0.5 x CD.')
    L.push('    Height of the adjacent volume (H_AV): ' + (a.hAv || '____') + ' m')
    L.push('    Width of the adjacent volume (S_AV): ' + (a.sAv || '____') + ' m')
    L.push('')
    L.push('STEP #2 - INTRINSIC GROUND RISK CLASS')
    L.push('2.1 Type of operational areas on the ground (flight geography +')
    L.push('    contingency volume + ground risk buffer):')
    L.push('    ' + POP_BANDS[a.popIdx].label)
    L.push('2.2 Intrinsic ground risk class: iGRC ' + r.igrc.igrc +
           ' (Main Body Table 2, column ' + (r.igrc.col + 1) + ' of 5)')
    if (r.igrc.note)
        L.push('    Note: ' + r.igrc.note)
    L.push('')
    L.push('STEP #3 - FINAL GROUND RISK CLASS')
    L.push('3.1 Applied ground risk mitigations (Annex B):')
    for (var k = 0; k < ['m1a','m1b','m1c','m2'].length; ++k)
        L.push('    ' + mitigationLine(['m1a','m1b','m1c','m2'][k], a.mitigations))
    for (var w = 0; w < r.mitWarnings.length; ++w)
        L.push('    Warning: ' + r.mitWarnings[w])
    L.push('3.2 Final ground risk class: GRC ' + r.grc.grc)
    if (r.grc.outOfScope)
        L.push('    Final GRC above 7 is outside the scope of SORA (certified category).')
    L.push('')
    L.push('STEP #4 - INITIAL AIR RISK CLASS')
    L.push('4.1 Airspace classification / questions (Figure 6):')
    L.push('    Atypical (e.g. segregated) airspace: ' + yn(a.air.atypical))
    L.push('    Airport/heliport environment: ' + yn(a.air.airportEnv))
    L.push('    Controlled airspace: ' + yn(a.air.controlled))
    L.push('    Mode-S Veil / TMZ: ' + yn(a.air.tmz))
    L.push('    Above 150 m (500 ft) AGL: ' + yn(a.air.above150m))
    L.push('    Above FL600: ' + yn(a.air.aboveFL600))
    L.push('    Urban environment: ' + yn(a.air.urban))
    L.push('4.2 Initial air risk class: ' + r.initialArc)
    L.push('')
    L.push('STEP #5 - STRATEGIC MITIGATIONS AND RESIDUAL ARC')
    L.push('5.1 Strategic mitigations applied: ')
    if (a.strategic.vlosCrew)
        L.push('    VLOS operation (or observer alongside the pilot): ARC reduced by one class')
    if (a.strategic.other)
        L.push('    Other strategic mitigation per Annex C: ARC reduced by one class')
    if (!a.strategic.vlosCrew && !a.strategic.other)
        L.push('    none')
    L.push('5.2 Residual air risk class: ' + r.residualArc)
    if (r.residualNote)
        L.push('    ' + r.residualNote)
    L.push('')
    L.push('STEP #6 - TMPR AND ROBUSTNESS LEVEL')
    L.push('6 Tactical Mitigation Performance Requirement: ' + r.tmpr.req)
    L.push('  Level of robustness: ' + r.tmpr.robustness)
    L.push('')
    L.push('STEP #7 - SAIL DETERMINATION')
    L.push('7 Specific Assurance and Integrity Level: SAIL ' + (r.sail.sail || 'n/a'))
    if (r.sail.note)
        L.push('  ' + r.sail.note)
    L.push('')
    L.push('STEP #8 - CONTAINMENT REQUIREMENTS')
    L.push('8.1 Adjacent area: ' + r.adjacentKm + ' km from the operational volume')
    L.push('    (distance flown in 3 minutes at maximum speed, minimum 5 km, maximum 35 km)')
    if (r.smallUa) {
        L.push('8.2 UA is 250 g or less: low containment robustness, no required')
        L.push('    operational limits for the population in the adjacent area')
    } else {
        L.push('8.2 Applicable table: Table ' + r.contTable.id + ' - ' + r.contTable.ua)
        if (a.limitCol >= 0)
            L.push('    Chosen operational limits: ' + limitLabel(r.contTable.cols[a.limitCol]))
        L.push('8.3 Required containment robustness: ' +
               (r.containment.outOfScope ? 'out of scope for this combination - see Main Body Table ' + r.contTable.id
                                          : r.containment.level))
    }
    L.push('')
    L.push('STEP #9 - OPERATIONAL SAFETY OBJECTIVES')
    L.push('9.1 Required robustness per OSO (Main Body Table 14, criteria per Annex E):')
    if (r.sailIdx >= 0) {
        for (var i = 0; i < OSOS.length; ++i) {
            var o = OSOS[i]
            L.push('    OSO#' + (o.id < 10 ? '0' : '') + o.id + ' ' + o.text + ': ' + o.levels[r.sailIdx])
        }
    } else {
        L.push('    (No SAIL - operation outside SORA scope)')
    }
    L.push('    NR = not required (still recommended to consider at low integrity).')
    L.push('')
    L.push('STEP #10 - COMPREHENSIVE SAFETY PORTFOLIO (PHASE 2)')
    L.push('10.1 Safety portfolio: collect evidence per Annex E for each OSO and the')
    L.push('     containment criteria (Annex E section E.4).')
    L.push('10.2 Compliance matrix: map each requirement to the document and section')
    L.push('     where it is addressed (Annex A section A.4).')
    L.push('10.3 Operations manual per Annex A section A.3 (recommended structure).')
    L.push('     Cyber safety: address the Cyber Safety Extension OSOs for SAIL II and above.')
    L.push('')
    L.push('Place, date: ____________________')
    L.push('Name and signature: ____________________')
    L.push('')
    L.push('References: JARUS SORA Main Body 2.5 (JAR-doc-25), Annex A (JAR-doc-26),')
    L.push('Annex B (JAR-doc-27), Annex E (JAR-doc-28), Regulation (EU) 2019/947 Art. 4, 11.')
    L.push('This summary was prepared with the UAS Guide app. It is advisory guidance')
    L.push('and not a means of compliance. The competent authority validates all Phase 1')
    L.push('results; coordinate before submitting the operational authorisation application.')
    return L.join('\n')
}

// ------------------------------------------ SAIL quick check (v0.2.6)
//
// Advisory tool for the common situation where only part of the data is
// known: "which SAIL do I end up in with what I have, and what would it
// take to reach a lower one?" Uses exactly the Step 2-7 logic of the
// wizard (Tables 2, 5, 6, 7 and Figure 6 / Annex C.1); no new rules.

var SAIL_ORDER = ['I', 'II', 'III', 'IV', 'V', 'VI']

// Handover from the match page to the SAIL quick check and the wizard
// (v0.2.29): the match page fills this shared object right before pushing
// the page; the pushed page reads and clears it in Component.onCompleted.
// A .pragma library is shared between every importer, so this carries the
// choices without extending the page push arguments.
var HANDOVER = null

function qcArcIdx(a) {
    return ['a', 'b', 'c', 'd'].indexOf(a)
}

// Representative airspace environments (Figure 6 / Annex C.1 categories),
// simplified for quick selection. q matches the SoraAirPage question object.
var QC_AIR = [
    { key: 'atypical',     label: 'Atypical/segregated airspace',          q: { atypical: true } },
    { key: 'rural-low',    label: 'Rural, uncontrolled, below 150 m',      q: { urban: false } },
    { key: 'urban-low',    label: 'Urban / TMZ / controlled, below 150 m',  q: { urban: true } },
    { key: 'rural-high',   label: 'Rural, uncontrolled, above 150 m',       q: { above150m: true } },
    { key: 'tmz-high',     label: 'TMZ or controlled, above 150 m',        q: { above150m: true, tmz: true } },
    { key: 'airport-ctl',  label: 'Airport environment, controlled',        q: { airportEnv: true, controlled: true } },
    { key: 'airport-unctl',label: 'Airport environment, uncontrolled',      q: { airportEnv: true, controlled: false } }
]

// One full Step 2-7 pass from a concrete state.
// state = { dimM, speedMs, mtomG, popIdx, airIdx, opType, m, strat }
function qcPass(state) {
    var i = computeIgrc({ dimM: state.dimM, speedMs: state.speedMs,
                          mtomG: state.mtomG, popIdx: state.popIdx })
    if (i.outOfScope)
        return { ok: false, note: i.note }
    var f = finalGrc(i.igrc, i.col, state.m)
    if (f.outOfScope)
        return { ok: false, note: 'Final GRC above 7 - outside the scope of SORA. Discuss the certified category with the competent authority.' }
    var arcI = initialArc(QC_AIR[state.airIdx].q)
    var arcR = residualArc(arcI, state.strat)
    var s = sailFor(f.grc, arcR)
    if (s.sail === null)
        return { ok: false, note: s.note }
    return { ok: true, sail: s.sail, grc: f.grc,
             arcInitial: arcI, arcResidual: arcR,
             tmpr: tmpr(arcR, state.opType).req }
}

function qcClone(s) {
    return { dimM: s.dimM, speedMs: s.speedMs, mtomG: s.mtomG,
             popIdx: s.popIdx, airIdx: s.airIdx, opType: s.opType,
             m: { m1a: s.m.m1a, m1b: s.m.m1b, m1c: s.m.m1c, m2: s.m.m2 },
             strat: { vlosCrew: s.strat.vlosCrew, other: s.strat.other } }
}

// Most conservative valid ground band for this UA (highest iGRC that stays
// within the SORA scope, -1 if none). Bands above GRC 7 (certified) and grey
// cells are skipped - they are still shown in groundOptions as out of scope.
function qcWorstGround(dimM, speedMs, mtomG) {
    var worst = -1, worstI = -1
    for (var g = 0; g < POP_BANDS.length; ++g) {
        var i = computeIgrc({ dimM: dimM, speedMs: speedMs, mtomG: mtomG, popIdx: g })
        if (i.outOfScope || i.igrc > 7)
            continue
        if (i.igrc > worstI) { worstI = i.igrc; worst = g }
    }
    return worst
}

// Most conservative airspace environment (highest initial ARC).
function qcWorstAir() {
    var worst = 0
    for (var e = 1; e < QC_AIR.length; ++e) {
        if (qcArcIdx(initialArc(QC_AIR[e].q)) > qcArcIdx(initialArc(QC_AIR[worst].q)))
            worst = e
    }
    return worst
}

// All single-change candidates that could plausibly lower the SAIL.
// Each candidate is { slot, label, apply(state) -> state }; a pair is only
// combined when the two slots differ.
function qcCandidates(state) {
    var cand = []
    var names = { m1a: 'sheltering M1(A)', m1b: 'operational restrictions M1(B)',
                  m1c: 'ground observation M1(C)', m2: 'reduced impact dynamics M2' }
    var levels = { m1a: ['low', 'medium'], m1b: ['medium', 'high'],
                   m1c: ['low'], m2: ['medium', 'high'] }
    for (var k in levels) {
        for (var li = 0; li < levels[k].length; ++li) {
            (function (key, lvl) {
                if (MIT_CREDIT[key][lvl] >= level(state.m, key))
                    return
                cand.push({ slot: key,
                            label: 'Claim ' + names[key] + ' at ' + lvl +
                                   ' (' + MIT_CREDIT[key][lvl] + ')',
                            apply: function (s) {
                                var c = qcClone(s)
                                c.m[key] = lvl
                                return c
                            } })
            })(k, levels[k][li])
        }
    }
    if (!state.strat.vlosCrew)
        cand.push({ slot: 'vlos', label: 'Operate VLOS with an observer alongside the pilot (ARC -1)',
                   apply: function (s) { var c = qcClone(s); c.strat.vlosCrew = true; return c } })
    if (!state.strat.other)
        cand.push({ slot: 'other', label: 'Add another strategic mitigation per Annex C (ARC -1)',
                   apply: function (s) { var c = qcClone(s); c.strat.other = true; return c } })

    var colNow = uaColumn(state.dimM, state.speedMs)
    for (var g = 0; g < POP_BANDS.length; ++g) {
        var gi = computeIgrc({ dimM: state.dimM, speedMs: state.speedMs,
                              mtomG: state.mtomG, popIdx: g })
        var bi = computeIgrc({ dimM: state.dimM, speedMs: state.speedMs,
                              mtomG: state.mtomG, popIdx: state.popIdx })
        if (gi.outOfScope || bi.outOfScope || gi.igrc >= bi.igrc)
            continue
        (function (gg) {
            cand.push({ slot: 'ground', label: 'Relocate: operate over ' + POP_BANDS[gg].label,
                       apply: function (s) { var c = qcClone(s); c.popIdx = gg; return c } })
        })(g)
    }
    var baseArc = qcArcIdx(initialArc(QC_AIR[state.airIdx].q))
    for (var e = 0; e < QC_AIR.length; ++e) {
        if (qcArcIdx(initialArc(QC_AIR[e].q)) >= baseArc)
            continue
        (function (ee) {
            cand.push({ slot: 'air', label: 'Relocate: ' + QC_AIR[ee].label,
                       apply: function (s) { var c = qcClone(s); c.airIdx = ee; return c } })
        })(e)
    }
    for (var cc = 0; cc < colNow; ++cc) {
        (function (col) {
            cand.push({ slot: 'ua', label: 'Use a smaller UA: max ' + UA_COLS[col].dim +
                                       ' m and ' + UA_COLS[col].speed + ' m/s',
                       apply: function (s) {
                           var c = qcClone(s)
                           c.dimM = Math.min(c.dimM, UA_COLS[col].dim)
                           c.speedMs = Math.min(c.speedMs, UA_COLS[col].speed)
                           return c
                       } })
        })(cc)
    }
    if (state.mtomG > 250)
        cand.push({ slot: 'ua', label: 'Use a UA of 250 g or less at max 25 m/s (iGRC 1)',
                   apply: function (s) {
                       var c = qcClone(s)
                       c.mtomG = 250
                       c.speedMs = Math.min(c.speedMs, 25)
                       return c
                   } })
    return cand
}

// Partial-input analysis. qc = { dimM, speedMs, mtomG, opType,
//   popIdx: 0..6 or -1 (unknown), airIdx: 0..6 or -1 (unknown),
//   m: { m1a, m1b, m1c, m2 } levels you can already claim,
//   strat: { vlosCrew, other } }
// Returns { ready, sail, range: {min,max}, grc, arc, tmpr, baseSail,
//   unknownGround, unknownAir, groundOptions[], airOptions[], reach[], error }
function quickCheck(qc) {
    var m = qc.m || { m1a: 'none', m1b: 'none', m1c: 'none', m2: 'none' }
    var strat = qc.strat || { vlosCrew: false, other: false }
    var r = { ready: false, sail: null, range: { min: null, max: null },
              grc: 0, arc: '', tmpr: '', baseSail: null, baseGrc: 0, baseArc: '',
              contain: null,
              unknownGround: qc.popIdx < 0, unknownAir: qc.airIdx < 0,
              groundOptions: [], airOptions: [], reach: [], error: '' }

    // Unknown dimensions are resolved to the most conservative VALID choice.
    var pop0 = qc.popIdx, air0 = qc.airIdx
    if (r.unknownGround)
        pop0 = qcWorstGround(qc.dimM, qc.speedMs, qc.mtomG)
    if (r.unknownAir)
        air0 = qcWorstAir()
    if (pop0 < 0) {
        r.error = 'No population band is valid for this UA - the Table 2 cell is grey for every band. Discuss the certified category with the competent authority.'
        return r
    }

    var base = { dimM: qc.dimM, speedMs: qc.speedMs, mtomG: qc.mtomG,
                 popIdx: pop0, airIdx: air0, opType: qc.opType, m: m, strat: strat }
    var b = qcPass(base)
    if (!b.ok) { r.error = b.note; return r }
    r.baseSail = b.sail; r.baseGrc = b.grc; r.baseArc = b.arcResidual
    r.tmpr = b.tmpr
    // Containment estimate at the most conservative valid SAIL
    r.contain = containEstimate(qc.dimM, qc.mtomG, qc.speedMs, SAIL_ORDER.indexOf(b.sail))

    if (!r.unknownGround && !r.unknownAir) {
        r.ready = true
        r.sail = b.sail
        r.grc = b.grc
        r.arc = b.arcResidual
        r.range = { min: b.sail, max: b.sail }
    } else {
        // SAIL range over every valid combination of the unknown dimensions
        var mn = SAIL_ORDER.length - 1, mx = 0
        for (var g = 0; g < POP_BANDS.length; ++g) {
            if (!r.unknownGround && g !== qc.popIdx)
                continue
            for (var e = 0; e < QC_AIR.length; ++e) {
                if (!r.unknownAir && e !== qc.airIdx)
                    continue
                var s = qcClone(base)
                s.popIdx = g
                s.airIdx = e
                var p = qcPass(s)
                if (!p.ok)
                    continue
                var si = SAIL_ORDER.indexOf(p.sail)
                if (si < mn) mn = si
                if (si > mx) mx = si
            }
        }
        r.range = { min: SAIL_ORDER[mn], max: SAIL_ORDER[mx] }
    }

    if (r.unknownGround) {
        for (var g2 = 0; g2 < POP_BANDS.length; ++g2) {
            var gs = qcClone(base)
            gs.popIdx = g2
            var pg = qcPass(gs)
            if (pg.ok)
                r.groundOptions.push({ label: POP_BANDS[g2].label,
                                        sail: pg.sail, grc: pg.grc, ok: true, note: '' })
            else
                r.groundOptions.push({ label: POP_BANDS[g2].label,
                                        sail: '', grc: 0, ok: false, note: pg.note })
        }
    }
    if (r.unknownAir) {
        for (var e2 = 0; e2 < QC_AIR.length; ++e2) {
            var as = qcClone(base)
            as.airIdx = e2
            var pa = qcPass(as)
            if (pa.ok)
                r.airOptions.push({ label: QC_AIR[e2].label,
                                    sail: pa.sail, arc: pa.arcResidual })
        }
    }

    // Ways to reach a lower SAIL: single changes first; if none reaches the
    // next level down, combinations of two changes are searched.
    var baseI = SAIL_ORDER.indexOf(b.sail)
    if (baseI > 0) {
        var target = baseI - 1
        var cand = qcCandidates(base)
        var i, j, p2
        for (i = 0; i < cand.length; ++i) {
            p2 = qcPass(cand[i].apply(base))
            if (p2.ok && SAIL_ORDER.indexOf(p2.sail) < baseI)
                r.reach.push({ label: cand[i].label, sail: p2.sail, combo: false })
        }
        var needPairs = true
        for (i = 0; i < r.reach.length; ++i) {
            if (SAIL_ORDER.indexOf(r.reach[i].sail) <= target)
                needPairs = false
        }
        if (needPairs) {
            for (i = 0; i < cand.length; ++i) {
                for (j = i + 1; j < cand.length; ++j) {
                    if (cand[i].slot === cand[j].slot)
                        continue
                    var pp = qcPass(cand[j].apply(cand[i].apply(base)))
                    if (pp.ok && SAIL_ORDER.indexOf(pp.sail) <= target)
                        r.reach.push({ label: cand[i].label + ' + ' + cand[j].label,
                                       sail: pp.sail, combo: true })
                }
            }
        }
        r.reach.sort(function (a, b2) {
            if (a.combo !== b2.combo)
                return a.combo ? 1 : -1
            var d = SAIL_ORDER.indexOf(a.sail) - SAIL_ORDER.indexOf(b2.sail)
            return d !== 0 ? d : (a.label < b2.label ? -1 : 1)
        })
        if (r.reach.length > 12)
            r.reach = r.reach.slice(0, 12)
    }
    return r
}

// --- Annex E section E.3: Functional Test-Based (FTB) approach ---
// When design documentation (airworthiness design standard, safety
// analyses, development assurance) is not available - e.g. a commercial
// UA or an added function such as a payload-release (drop) mechanism -
// Annex E allows demonstrating the same safety level through functional
// flight testing instead. Data-only block; the page holds the wording.

// Minimum FTB flight hours per demonstrated SAIL: 95% confidence,
// assuming no failure during the test campaign (rule of three, Annex E
// E.3(c)). FTB is not considered feasible from SAIL V upwards.
var FTB_HOURS = { I: 30, II: 300, III: 3000, IV: 30000 }

// Hours required to demonstrate a given SAIL, or null when FTB cannot
// be used (SAIL V/VI or an invalid value).
function ftbHours(sail) {
    return FTB_HOURS[sail] === undefined ? null : FTB_HOURS[sail]
}

// OSOs and the FTB (functional test-based) route per Annex E 2.5 (verified
// 22.12.2026). route: 'criterion' = explicit alternative criterion in the OSO
// table; 'induced' = induced failure tests per E.3(c)(iii), case-by-case;
// 'none' = no FTB route in Annex E 2.5, note says what applies instead.
var FTB_OSO = [
    { oso: 'OSO #04', route: 'criterion',
      note: 'SAIL IV only: 30,000 FTB flight hours per E.3(c) or E.3(d) can replace the Airworthiness Design Standard (ADS) criterion for components essential to safe operations.' },
    { oso: 'OSO #08', route: 'criterion',
      note: 'Operational procedures: FTB hours proportionate to the SAIL demonstrate that the procedures are adequate at the assurance level corresponding to the SAIL being demonstrated.' },
    { oso: 'OSO #16', route: 'criterion',
      note: 'Multi-crew coordination: FTB hours proportionate to the SAIL fulfil Criterion #1 (procedures) at the corresponding assurance level (e.g. 3,000 h gives Medium for a SAIL III operation).' },
    { oso: 'OSO #20', route: 'criterion',
      note: 'Human-Machine Interface: FTB hours proportionate to the SAIL demonstrate the HMI evaluation at the corresponding assurance level.' },
    { oso: 'OSO #24', route: 'criterion',
      note: 'Adverse-environment qualification: FTB hours proportionate to the SAIL demonstrate the environmental qualification at the corresponding assurance level.' },
    { oso: 'OSO #05', route: 'induced',
      note: 'System safety and reliability + E.4 containment: induced failure tests (E.3(c)(iii), case-by-case) with no loss of control and no containment breach as pass/fail criteria can help demonstrate compliance - not an alternative criterion in the OSO table itself; the authority decides the acceptance.' },
    { oso: 'OSO #06', route: 'induced',
      note: 'C3 link performance: induced failure tests (E.3(c)(iii), case-by-case), e.g. demonstrating the maximum allowable range from the C2 transmitter/receiver in the most likely worst-case conditions.' },
    { oso: 'OSO #18', route: 'induced',
      note: 'Automatic protection of the flight envelope from human errors: induced failure tests (E.3(c)(iii), case-by-case); test modalities are still being defined by the authorities.' },
    { oso: 'OSO #01', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: operator competence/proven track record - safety management system per ICAO Annex 19 principles, trained personnel, occurrence reporting and organisational evidence at the integrity level for the SAIL. FTB flight hours cannot replace this.' },
    { oso: 'OSO #02', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: the manufacturer is shown competent/proven via manufacturing procedures and quality evidence (e.g. documented manufacturing procedures, certificates, organisational history). Flight hours of the operator do not demonstrate manufacturing competence.' },
    { oso: 'OSO #03', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: maintenance evidence - maintenance instructions and requirements defined (covering the designer instructions), executed maintenance and records, qualified maintenance personnel. E.3(c)(ii) presupposes exactly this evidence; FTB hours cannot replace it.' },
    { oso: 'OSO #07', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: a conformity check showing that the UAS configuration used for the operation conforms to the UAS design data considered under the SORA process - documented check and records (pre/post flight inspection is separate, under OSO #08).' },
    { oso: 'OSO #09', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: theoretical and practical training of the remote crew appropriate to the operation, including proficiency checks and currency records at the integrity level for the SAIL. Operational experience does not substitute the training records.' },
    { oso: 'OSO #13', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: assurance for external services critical to safety (e.g. Communication or Navigation Service Providers) - service agreements, reliability/availability data and contractual guarantees from the provider. The operator\'s own flight hours are irrelevant here.' },
    { oso: 'OSO #17', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: a policy defining criteria and means for the remote crew to declare themselves fit before starting their duty (fitness-to-operate scheme). Flight hours cannot demonstrate crew fitness.' },
    { oso: 'OSO #19', route: 'none',
      note: 'No FTB route in Annex E 2.5. Instead: prevention, detection and timely recovery from human errors demonstrated via operational procedures, mitigations and training (e.g. payload securing, antenna deployment). Annex E gives no hour-based alternative for this.' },
    { oso: 'OSO #23', route: 'none',
      note: 'No FTB route in Annex E 2.5 for the definition of environmental limits. Instead: environmental conditions for safe operations are defined, measurable and adhered to via procedures and limits (wind, rain, icing, HIRF etc.). Note: the UA design qualification for those conditions is OSO #24, which does have an FTB route above.' }
]

