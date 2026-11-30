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
    if (r < 1)
        r = 1                       // cannot be reduced to ARC a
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
