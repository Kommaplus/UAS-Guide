.pragma library

// Support for the MAA-NOR Form MUASTA - Military UAS Technical Approval
// (FMA-MAL-30441 ver 3.00): UAV data, computed characteristics (kinetic
// energy, unit conversions) and the documentation matrix of blocks
// 5.19-5.25. Data-only + pure functions, so everything is machine-tested.
// The page provides the wording; muastaText() builds the form data text.

// Type of UAV: the form's pull-down menu has five entries (BLF).
var MUASTA_UAV_TYPES = [
    'Aeroplane (fixed-wing)',
    'Helicopter',
    'Multirotor',
    'Hybrid VTOL',
    'Other'
]

// UAV categories per BLF Annex 6 (EASA-based definition, as referenced
// by the form's blocks 5.19-5.22).
var MUASTA_CATEGORIES = ['Open A1', 'Open A2', 'Open A3', 'Specific S1', 'Specific S2']

// Documentation matrix (blocks 5.19-5.25). applies = categories the
// block is relevant for; always = blocks that apply to every category.
var MUASTA_DOC = [
    { block: '5.19', always: false, applies: ['Open A1', 'Open A2', 'Open A3', 'Specific S1'],
      label: 'EU C0-C3 Declaration of Conformity',
      detail: 'The supplier has marked the UAS with class C0-C3 per Regulation (EU) 2019/945: reference the EU Declaration of Conformity (Part 11 or 12) and attach a copy.' },
    { block: '5.20', always: false, applies: ['Open A1', 'Open A2', 'Open A3', 'Specific S1'],
      label: 'Alternative equivalence documentation (no C0-C3 marking)',
      detail: 'The UAS has no C0-C3 class marking: reference and attach documentation showing equivalence with the C0-C3 criteria.' },
    { block: '5.21', always: false, applies: ['Specific S1', 'Specific S2'],
      label: 'UAS Risk assessment report',
      detail: 'Based on the MAA-NOR template (Form MUASTA attachment 1). MAA-NOR advises sending the template to suppliers during acquisition; without satisfactory answers a positive outcome cannot be guaranteed.' },
    { block: '5.22', always: false, applies: ['Specific S2'],
      label: 'Design verification report',
      detail: 'Based on the MAA-NOR template (Form MUASTA attachment 2), answering the full set of questions. Send it to suppliers during acquisition, as with 5.21.' },
    { block: '5.23', always: true, applies: [],
      label: 'User documentation',
      detail: 'Flight Manual, User/Owner Manual, Maintenance Program, Maintenance Manual, Pre- and Post-flight checklists, Training syllabus - all available documents, also ones not on the list. Attach everything.' },
    { block: '5.24', always: true, applies: [],
      label: 'Documentation management and distribution',
      detail: 'Describe how changes to the user documentation are managed and distributed to the users.' },
    { block: '5.25', always: true, applies: [],
      label: 'Nations where the UAS is in service',
      detail: 'Nations where service can be documented; MAA-NOR uses this to benefit from possible recognition agreements.' }
]

// Does a documentation block apply to a category?
function docApplies(block, category) {
    for (var i = 0; i < MUASTA_DOC.length; ++i) {
        var d = MUASTA_DOC[i]
        if (d.block !== block)
            continue
        if (d.always)
            return true
        for (var j = 0; j < d.applies.length; ++j) {
            if (d.applies[j] === category)
                return true
        }
    }
    return false
}

// 5.11 Maximum kinetic energy in Joule: E = 1/2 x m x v^2 with
// m = MTOM (kg) and v = maximum airspeed (m/s).
function kineticEnergyJ(mtomKg, vMaxMs) {
    if (!(mtomKg > 0) || !(vMaxMs > 0))
        return null
    return 0.5 * mtomKg * vMaxMs * vMaxMs
}

// Unit conversions wanted by the form's parentheses: m/s (kt) and m (ft).
function msToKt(ms) { return ms * 1.943844 }
function mToFt(m) { return m * 3.28084 }

function round1(v) {
    return Math.round(v * 10) / 10
}

// Internal: value or fallback, with unit when filled.
function val(s, unit, fallback) {
    var t = (s === '' || s === null || s === undefined) ? '' : String(s)
    if (t === '')
        return fallback === undefined ? '(not filled)' : fallback
    return unit ? t + ' ' + unit : t
}

// Wind row text: "flight a m/s (x kt), launch b (y kt), recovery c (z kt)".
function windText(arr) {
    var names = ['flight', 'launch', 'recovery']
    var parts = []
    for (var i = 0; i < 3; ++i) {
        var v = (arr && arr[i]) ? arr[i] : null
        if (v === null)
            parts.push(names[i] + ' not filled')
        else
            parts.push(names[i] + ' ' + v + ' m/s (' + round1(msToKt(v)) + ' kt)')
    }
    return parts.join(', ')
}

// Build the form data text (blocks 1-7) from the entered data d.
function muastaText(d) {
    var L = []
    L.push('MILITARY UAS TECHNICAL APPROVAL - FORM DATA')
    L.push('MAA-NOR Form MUASTA (FMA-MAL-30441 ver 3.00), prepared with UAS Guide')
    L.push('')
    L.push('1. Applicant organisation data')
    L.push('1.1 Registration number: ' + val(d.orgReg))
    L.push('1.2 Organisation name: ' + val(d.orgName))
    L.push('1.3 Accountable officer/person: ' + val(d.orgOfficer))
    L.push('1.4 Point of contact: ' + val(d.pocName) +
           (d.pocTel ? ', tel. ' + d.pocTel : '') +
           (d.pocEmail ? ', email ' + d.pocEmail : ''))
    L.push('')
    L.push('2. UAS data')
    L.push('2.1 Manufacturer: ' + val(d.manufacturer))
    L.push('2.2 Model: ' + val(d.model))
    L.push('2.3 Type of UAV: ' + val(d.uavType))
    L.push('2.4 UAV category (BLF Annex 6): ' + val(d.category))
    L.push('2.5 Serial number(s) / registration mark: ' + val(d.serials, '', 'n/a'))
    L.push('')
    L.push('5. UAV characteristics')
    L.push('Physical characteristics')
    L.push('5.1 Max characteristic dimension: ' + val(d.dimM, 'm'))
    L.push('5.2 Maximum take-off mass: ' + val(d.mtomKg, 'kg'))
    L.push('5.3 HW configuration: ' + val(d.hw))
    L.push('5.4 SW configuration: ' + val(d.sw))
    L.push('Flight envelope / performance')
    if (d.cruiseMs)
        L.push('5.5 Cruise airspeed: ' + d.cruiseMs + ' m/s (' + round1(msToKt(d.cruiseMs)) + ' kt)')
    else
        L.push('5.5 Cruise airspeed: (not filled)')
    if (d.vmaxMs)
        L.push('5.6 Maximum airspeed: ' + d.vmaxMs + ' m/s (' + round1(msToKt(d.vmaxMs)) + ' kt)')
    else
        L.push('5.6 Maximum airspeed: (not filled)')
    L.push('5.7 Maximum range: ' + val(d.rangeM, 'm'))
    if (d.altM)
        L.push('5.8 Maximum altitude: ' + d.altM + ' m (' + Math.round(mToFt(d.altM)) + ' ft)')
    else
        L.push('5.8 Maximum altitude: (not filled)')
    L.push('5.9 Maximum endurance: ' + val(d.enduranceH, 'hrs'))
    L.push('5.10 Glide ratio (L/D): ' + val(d.glide))
    var e = kineticEnergyJ(d.mtomKg, d.vmaxMs)
    if (e !== null)
        L.push('5.11 Maximum kinetic energy: ' + round1(e) + ' J ' +
               '(E = 1/2 x ' + d.mtomKg + ' kg x (' + d.vmaxMs + ' m/s)^2)')
    else
        L.push('5.11 Maximum kinetic energy: (not filled - needs MTOM and maximum airspeed)')
    L.push('5.12 Communication maximum range: ' + val(d.commRangeM, 'm'))
    L.push('5.13 Communication frequency band: ' + val(d.commBand))
    L.push('Limitations')
    L.push('5.14 Operating environment: ' + val(d.env))
    L.push('5.15 Airspace: ' + val(d.airspace))
    L.push('5.16 Temperature limitations: ' +
           (d.tMin !== null && d.tMax !== null && d.tMin !== '' && d.tMax !== ''
                ? 'Min. ' + d.tMin + ' C, Max. ' + d.tMax + ' C' : '(not filled)'))
    L.push('5.17 Precipitation limitation: ' + val(d.precip, 'mm/hr max'))
    L.push('5.18 Wind limitations (m/s (kt)):')
    L.push('    Headwind: ' + windText(d.windHead))
    L.push('    Crosswind: ' + windText(d.windCross))
    L.push('    Gusts: ' + windText(d.windGusts))
    L.push('Documentation and international recognition')
    L.push('Document references provided: ' + val(d.docRefs, '', 'n/a'))
    for (var i = 0; i < MUASTA_DOC.length; ++i) {
        var b = MUASTA_DOC[i]
        var applies = b.always || docApplies(b.block, d.category)
        L.push(b.block + ' ' + b.label + ': ' +
               (applies ? 'APPLIES to ' + d.category : 'not applicable to ' + d.category) +
               '. ' + b.detail)
    }
    L.push('')
    L.push('6. Applicant remarks: ' + val(d.remarks, '', 'n/a'))
    L.push('7. Applicant statement: I declare that the information provided is correct to my knowledge, and that any referenced documentation can be presented on request from the MAA-NOR.')
    L.push('    Date: ' + val(d.date))
    L.push('    Name and position: ' + val(d.applicant))
    L.push('')
    L.push('Notes: submit the form as an editable PDF (MAA-NOR adds blocks 3 and 4).')
    L.push('Classify per Sikkerhetsloven section 5-3 if the content requires it.')
    L.push('A separate operational approval is required to operate the UAS.')
    return L.join('\n')
}
