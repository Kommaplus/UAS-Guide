.pragma library

// Cross-category matcher (v0.2.9): given the data you have, which
// category fits best - Open A1/A2/A3, Specific STS-01/STS-02 (or the
// PDRA equivalents), a SORA operational authorisation, or the
// certified category - and what would it take to move to a lighter
// one. Pure functions over the entered data, mirroring the rules in
// logic.js (Reg. (EU) 2019/947, UAS.open.010-.040, UAS.STS-01/02);
// the SORA side comes from sora.js quickCheck on the page.
//
// Input d:
//   massKg: number|null     (null = unknown)
//   speedMs: number|null
//   vlos, bvlos: bool       (EVLOS counts as vlos=false for Open)
//   maxHeightOk: bool       (can stay at/below 120 m)
//   overAssemblies: bool
//   dropObjects: bool
//   uninvolved30m: bool     (can keep 30 m lateral from uninvolved persons)
//   lowSpeed5ms: bool       (can fly in low-speed mode, <= 5 m/s)
//   nearAssemblies150m: bool (can keep 150 m from built-up areas)
//   controlledArea: bool
//   sparselyPopulated: bool
//   within1km: bool
//   classC5: bool, classC6: bool
//   swarm: bool             (more than one UA flown by the same pilot)

// Row order: lightest category first.
var CAT_ROWS = [
    { id: 'A1',    label: 'Open A1' },
    { id: 'A2',    label: 'Open A2' },
    { id: 'A3',    label: 'Open A3' },
    { id: 'STS01', label: 'Specific: STS-01 / PDRA-S01 (declaration)' },
    { id: 'STS02', label: 'Specific: STS-02 / PDRA-S02 (declaration)' },
    { id: 'SORA',  label: 'Specific: SORA operational authorisation' },
    { id: 'CERT',  label: 'Certified category' }
]

function rowLabel(id) {
    for (var i = 0; i < CAT_ROWS.length; ++i) {
        if (CAT_ROWS[i].id === id)
            return CAT_ROWS[i].label
    }
    return id
}

// Absolute limits that block the whole Open category.
function openGateReasons(d) {
    var r = []
    if (d.massKg !== null && d.massKg > 25)
        r.push('UA mass above 25 kg is outside the Open category')
    if (d.bvlos)
        r.push('BVLOS operations are not permitted in the Open category')
    if (!d.vlos)
        r.push('The Open category requires VLOS (an observer does not extend it)')
    if (!d.maxHeightOk)
        r.push('The Open category is limited to 120 m (400 ft)')
    if (d.overAssemblies)
        r.push('No overflight of assemblies of people in the Open category')
    if (d.dropObjects)
        r.push('No dropping or disseminating of objects in the Open category')
    if (d.swarm)
        r.push('The Open category assumes one remote pilot controlling one UA - swarm operations (multiple UA per pilot) need the Specific category (AMC1 UAS.OPEN.060(2)(d))')
    return r
}

// Per-category status: 'yes' (fits), 'no' (does not fit, reasons given)
// or 'unknown' (missing data to conclude).
function rowStatus(id, d) {
    var gates = openGateReasons(d)
    var gatesOk = gates.length === 0

    if (id === 'A1') {
        if (!gatesOk) return { status: 'no', reasons: gates }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass to check A1 (under 900 g)'] }
        if (d.massKg < 0.9)
            return { status: 'yes',
                     reasons: [d.massKg < 0.25
                        ? 'Under 250 g (C0/C1 or privately built): may fly close to uninvolved persons, never over assemblies'
                        : 'Under 900 g with C1 marking: no overflight of uninvolved persons'] }
        return { status: 'no', reasons: ['A1 needs a UA under 900 g (under 250 g with C0 marking, 250-900 g with C1 marking)'] }
    }

    if (id === 'A2') {
        if (!gatesOk) return { status: 'no', reasons: gates }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass to check A2 (under 4 kg)'] }
        if (d.massKg > 4)
            return { status: 'no', reasons: ['A2 needs a UA under 4 kg with C2 class marking'] }
        if (d.uninvolved30m)
            return { status: 'yes', reasons: ['C2 UA under 4 kg, 30 m lateral distance from uninvolved persons'] }
        if (d.lowSpeed5ms)
            return { status: 'yes', reasons: ['Low-speed mode (max 5 m/s) allows 5 m from uninvolved persons'] }
        return { status: 'no', reasons: ['A2 requires 30 m lateral distance from uninvolved persons (or 5 m in low-speed mode)'] }
    }

    if (id === 'A3') {
        if (!gatesOk) return { status: 'no', reasons: gates }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass to check A3 (under 25 kg)'] }
        if (d.massKg > 25)
            return { status: 'no', reasons: ['A3 needs a UA under 25 kg'] }
        if (d.nearAssemblies150m)
            return { status: 'yes', reasons: ['Stay 150 m away from residential, commercial, industrial and recreational areas, where no uninvolved persons are expected within range'] }
        return { status: 'no', reasons: ['A3 requires at least 150 m from residential, commercial, industrial and recreational areas and assemblies'] }
    }

    if (id === 'STS01') {
        var r = []
        if (!d.vlos) r.push('STS-01 requires VLOS throughout')
        if (d.bvlos) r.push('STS-01 requires VLOS - the operation needs BVLOS')
        if (!d.maxHeightOk) r.push('STS-01 requires max 120 m')
        if (!d.controlledArea) r.push('STS-01 requires flight over a controlled ground area (only involved persons)')
        if (d.swarm) r.push('STS-01 allows only one unmanned aircraft at a time (UAS.STS-01.040(2)(d)) - no swarm operations under STS-01/PDRA-S01')
        if (r.length > 0) return { status: 'no', reasons: r }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass (STS-01 allows up to 25 kg)'] }
        if (d.massKg > 25) return { status: 'no', reasons: ['STS-01 allows a UA up to 25 kg'] }
        if (d.speedMs === null)
            return { status: 'unknown', reasons: ['Enter the maximum speed (STS-01 ground speed max 5 m/s)'] }
        if (d.speedMs > 5) return { status: 'no', reasons: ['STS-01 requires ground speed max 5 m/s'] }
        return { status: 'yes',
                 reasons: [d.classC5
                    ? 'Fits STS-01: VLOS over a controlled ground area on a C5 UA - declaration (Art. 5)'
                    : 'Fits PDRA-S01: same operation without the C5 label - operational authorisation'] }
    }

    if (id === 'STS02') {
        var r2 = []
        if (!d.maxHeightOk) r2.push('STS-02 requires max 120 m')
        if (!d.controlledArea) r2.push('STS-02 requires a controlled ground area')
        if (!d.sparselyPopulated) r2.push('STS-02 requires a sparsely populated environment')
        if (!d.within1km) r2.push('STS-02 requires max 1 km from the remote pilot (2 km with airspace observers)')
        if (d.swarm) r2.push('STS-02 allows only one unmanned aircraft at a time (UAS.STS-02.040(2)(c)) - no swarm operations under STS-02/PDRA-S02')
        if (r2.length > 0) return { status: 'no', reasons: r2 }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass (STS-02 allows up to 25 kg)'] }
        if (d.massKg > 25) return { status: 'no', reasons: ['STS-02 allows a UA up to 25 kg'] }
        return { status: 'yes',
                 reasons: [d.classC6
                    ? 'Fits STS-02: BVLOS over a controlled ground area, sparsely populated, on a C6 UA - declaration (Art. 5)'
                    : 'Fits PDRA-S02: same operation without the C6 label - operational authorisation'] }
    }

    return { status: 'yes', reasons: [] }
}

// What it would take to reach a category that currently does not fit.
function rowChanges(id, d) {
    var c = []
    if (d.bvlos) c.push('Fly VLOS instead of BVLOS for the Open category')
    if (!d.vlos && !d.bvlos) c.push('Fly VLOS for the Open category')
    if (!d.maxHeightOk) c.push('Keep the maximum height at or below 120 m')
    if (d.overAssemblies) c.push('Stay away from assemblies of people')
    if (d.dropObjects) c.push('Stop dropping or disseminating objects')
    if (d.swarm) c.push('Operate only one UA per remote pilot at a time')
    if (id === 'A1') {
        if (d.massKg === null) c.push('Enter the UA mass - under 900 g fits A1')
        else if (d.massKg >= 0.9) c.push('Use a UA under 900 g (under 250 g: C0/C1, overflight of uninvolved persons allowed only under 250 g; 250-900 g: C1 marking)')
    } else if (id === 'A2') {
        if (d.massKg !== null && d.massKg > 4) c.push('Use a UA under 4 kg with C2 class marking')
        else if (!d.uninvolved30m && !d.lowSpeed5ms) c.push('Keep 30 m lateral distance from uninvolved persons (or fly in low-speed mode, max 5 m/s)')
    } else if (id === 'A3') {
        if (d.massKg !== null && d.massKg > 25) c.push('Use a UA under 25 kg')
        if (!d.nearAssemblies150m) c.push('Fly at least 150 m from residential, commercial, industrial and recreational areas')
    } else if (id === 'STS01') {
        if (!d.controlledArea) c.push('Establish a controlled ground area (only involved persons)')
        if (d.speedMs !== null && d.speedMs > 5) c.push('Limit ground speed to 5 m/s')
        if (!d.vlos) c.push('Fly VLOS (STS-01 does not allow BVLOS)')
        if (!d.classC5) c.push('Use a C5-marked UA for the declaration (without C5: PDRA-S01 authorisation)')
    } else if (id === 'STS02') {
        if (!d.controlledArea) c.push('Establish a controlled ground area')
        if (!d.sparselyPopulated) c.push('Operate in a sparsely populated environment')
        if (!d.within1km) c.push('Stay within 1 km of the remote pilot (2 km with airspace observers)')
        if (!d.classC6) c.push('Use a C6-marked UA for the declaration (without C6: PDRA-S02 authorisation)')
    }
    return c
}

// Missing data that keeps the verdict open.
function missingData(d) {
    var m = []
    if (d.massKg === null) m.push('UA mass (needed for Open A1-A3 and STS)')
    if (d.speedMs === null) m.push('Maximum speed (needed for STS-01 and the SORA estimate)')
    return m
}

// The full match: verdict + ladder. The SORA row is always available as
// the fallback; the certified category applies when the operation is
// outside SORA's scope (the page shows the quickCheck result).
function matchCategory(d) {
    var rows = []
    var firstYes = null
    var firstUnknown = null
    var order = ['A1', 'A2', 'A3', 'STS01', 'STS02']
    for (var i = 0; i < order.length; ++i) {
        var st = rowStatus(order[i], d)
        var row = { id: order[i], label: rowLabel(order[i]),
                    status: st.status, reasons: st.reasons,
                    changes: st.status === 'no' ? rowChanges(order[i], d) : [] }
        rows.push(row)
        if (st.status === 'yes' && firstYes === null)
            firstYes = order[i]
        if (st.status === 'unknown' && firstUnknown === null)
            firstUnknown = order[i]
    }

    var verdict
    if (firstYes !== null) {
        verdict = { id: firstYes, label: rowLabel(firstYes), status: 'yes' }
    } else if (firstUnknown !== null) {
        verdict = { id: firstUnknown, label: rowLabel(firstUnknown), status: 'unknown',
                    reasons: ['Cannot conclude yet - fill in the missing data listed below'] }
    } else {
        verdict = { id: 'SORA', label: rowLabel('SORA'), status: 'yes',
                    reasons: ['Nothing lighter fits: the operation needs a SORA operational authorisation (see the SORA wizard and the SAIL quick check)'] }
    }

    if (d.swarm && verdict.id === 'SORA') {
        verdict.reasons.push('For a swarm the authorisation must cover the whole fleet: cumulative ground risk, containment and failsafe behaviour for every UA, sufficient remote crew, and the pilot must stay able to intervene')
    }

    rows.push({ id: 'SORA', label: rowLabel('SORA'), status: 'fallback',
                reasons: ['Always available as the fallback: operational authorisation based on the SORA risk assessment'],
                changes: [] })

    return { verdict: verdict, rows: rows, missing: missingData(d) }
}

// Manufacturer-documented technical UA requirements per verdict
// category, as a tickable checklist. Each item = one requirement the
// manufacturer must meet and document (req) with its precise reference
// (ref): Annex to Delegated Regulation (EU) 2019/945 (Parts 1-17),
// Regulation (EU) 2019/947 (UAS.open / UAS.STS), JARUS SORA 2.5
// Main Body Table 14 + Annex E. Data-only; the page renders it.
var UA_REQ = [
    { id: 'A1', label: 'Open A1',
      intro: 'Tick each requirement the manufacturer has documented for the UA class you use (C0 under 250 g, C1 for 250-900 g). The EU Declaration of Conformity and the class label on the UA are the operator\'s proof.',
      sections: [
        { title: 'Class C0 (Part 1) - UA under 250 g',
          items: [
            { req: 'MTOM under 250 g including payload', ref: 'Annex Part 1' },
            { req: 'Max speed 19 m/s in level flight', ref: 'Annex Part 1' },
            { req: 'Height max 120 m above the take-off point by design', ref: 'Annex Part 1' },
            { req: 'Electric power only; follow-me mode max 50 m', ref: 'Annex Part 1' },
            { req: 'No sharp edges; predictable behaviour on loss of the C2 link', ref: 'Annex Part 1' }
          ] },
        { title: 'Class C1 (Part 2) - UA 250-900 g',
          items: [
            { req: 'MTOM under 900 g, alternatively head-impact energy under 80 J at terminal velocity', ref: 'Annex Part 2' },
            { req: 'Max speed 19 m/s', ref: 'Annex Part 2' },
            { req: 'Mechanical strength; predictable behaviour on loss of the C2 link; low-battery warning', ref: 'Annex Part 2' },
            { req: 'Direct remote ID; geo-awareness; green flashing light', ref: 'Annex Part 2' },
            { req: 'Sound power level max 81 dB(A)', ref: 'Annex Part 2' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued and marked with the UAS serial number', ref: 'Annex Part 11, Reg. (EU) 2019/945' },
            { req: 'Class label (C0 or C1) affixed to the UA', ref: 'Annex Parts 1-2' },
            { req: 'Conformity assessment done: C0 by self-declaration (Module A); C1 via a notified body (Modules B+C or H)', ref: 'Reg. (EU) 2019/945' },
            { req: 'Product requirements verified per EN 4709-001:2026', ref: 'Means of compliance, cited in the OJEU' }
          ] }
      ] },
    { id: 'A2', label: 'Open A2',
      intro: 'A2 requires a class C2 marking (Reg. (EU) 2019/947, UAS.open.020). Tick each requirement the manufacturer has documented.',
      sections: [
        { title: 'Class C2 - physical limits (Part 3)',
          items: [
            { req: 'MTOM under 4 kg', ref: 'Annex Part 3' },
            { req: 'Max speed 19 m/s', ref: 'Annex Part 3' }
          ] },
        { title: 'Low-speed mode',
          items: [
            { req: 'Selectable low-speed mode limiting speed to max 3 m/s (the class mode)', ref: 'Annex Part 3' },
            { req: 'Low-speed mode available for the A2 rule: 5 m from uninvolved persons at max 5 m/s', ref: 'UAS.open.020(2)(c)' }
          ] },
        { title: 'Link, remote ID, geo and noise',
          items: [
            { req: 'C2 link protected against unauthorised access', ref: 'Annex Part 3' },
            { req: 'Mechanical strength of propellers and system', ref: 'Annex Part 3' },
            { req: 'Direct remote ID and geo-awareness', ref: 'Annex Part 3' },
            { req: 'Noise limits met', ref: 'Annex Part 3' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued and marked with the UAS serial number', ref: 'Annex Part 11, Reg. (EU) 2019/945' },
            { req: 'Class label (C2) affixed to the UA', ref: 'Annex Part 3' },
            { req: 'Conformity assessment via a notified body (Modules B+C or H)', ref: 'Reg. (EU) 2019/945' },
            { req: 'Verified per EN 4709-001:2026, EN 4709-002:2023 (remote ID), EN 4709-003:2026 (geo-awareness)', ref: 'Means of compliance, cited in the OJEU' }
          ] }
      ] },
    { id: 'A3', label: 'Open A3',
      intro: 'A3 accepts any class C0-C4 UA under 25 kg, or a privately built UA without class label. Tick what the manufacturer has documented.',
      sections: [
        { title: 'Physical limits (Annex Parts 1-5)',
          items: [
            { req: 'MTOM under 25 kg', ref: 'Annex Parts 1-5' },
            { req: 'Class C3: characteristic dimension under 3 m', ref: 'Annex Part 4' }
          ] },
        { title: 'Class C3 specifics (Annex Part 4)',
          items: [
            { req: 'Direct remote ID unless tethered; geo-awareness', ref: 'Annex Part 4' },
            { req: 'C2 link protected against unauthorised access; lost-link procedure', ref: 'Annex Part 4' },
            { req: 'Sound power level indicated; controllable in wind', ref: 'Annex Part 4' }
          ] },
        { title: 'Class C4 specifics (Annex Part 5)',
          items: [
            { req: 'Direct manual control only - no automatic modes beyond stabilisation and lost-link assistance', ref: 'Annex Part 5' },
            { req: 'No remote ID or geo-awareness required', ref: 'Annex Part 5' }
          ] },
        { title: 'Privately built UA (no class label)',
          items: [
            { req: 'Privately built UA allowed in A3 without class label', ref: 'UAS.open.040(1)(e)' },
            { req: 'Privately built under 250 g and max 19 m/s may also fly A1 over uninvolved persons', ref: 'UAS.open.010(1)(c)' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued for class-marked UA', ref: 'Annex Part 11, Reg. (EU) 2019/945' },
            { req: 'Conformity assessment: C0/C4 by self-declaration (Module A); C1-C3 via a notified body', ref: 'Reg. (EU) 2019/945' },
            { req: 'Product requirements verified per EN 4709-001:2026', ref: 'Means of compliance, cited in the OJEU' }
          ] }
      ] },
    { id: 'STS01', label: 'STS-01 / PDRA-S01',
      intro: 'STS-01 requires a class C5 marking (Reg. (EU) 2019/947, UAS.STS-01). Without C5 the same operation runs as PDRA-S01 via an operational authorisation - then this list is recommendations and the design is shown safe in the authorisation instead.',
      sections: [
        { title: 'Class C5 basis - Part 16',
          items: [
            { req: 'MTOM under 25 kg; characteristic dimension under 3 m (Part 4 basis)', ref: 'Annex Part 16, Reg. (EU) 2020/1058' },
            { req: 'Not a fixed-wing UA unless tethered', ref: 'Annex Part 16' }
          ] },
        { title: 'Flight termination system (FTS)',
          items: [
            { req: 'Flight termination system fitted: reliable, predictable', ref: 'Annex Part 16' },
            { req: 'FTS independent of the automatic flight control system', ref: 'Annex Part 16' },
            { req: 'FTS reduces impact dynamics on termination', ref: 'Annex Part 16' },
            { req: 'FTS requirements and verification demonstrated per the European FTS standard: test procedures and acceptance criteria', ref: 'EN 4709-006:2026' }
          ] },
        { title: 'Speed and height limits',
          items: [
            { req: 'Selectable speed limit - STS-01 ground speed max 5 m/s unless tethered', ref: 'UAS.STS-01.010' },
            { req: 'Selectable height limit', ref: 'Annex Part 16' }
          ] },
        { title: 'C2 link',
          items: [
            { req: 'C2 link quality monitoring available to the remote pilot', ref: 'Annex Part 16' }
          ] },
        { title: 'Remote ID and geo-awareness',
          items: [
            { req: 'Direct remote ID and geo-awareness per the Part 4 basis', ref: 'Annex Parts 16 and 4' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued (Module A self-declaration)', ref: 'Annex Part 11, Reg. (EU) 2019/945' },
            { req: 'Part 16 requirements verified: EN 4709-007:2026 specifies C5/C6 product requirements and verification methods (not yet harmonised in the OJEU)', ref: 'EN 4709-007:2026' }
          ] },
        { title: 'PDRA-S01 route (no C5 marking)',
          items: [
            { req: 'Without C5: PDRA-S01 operational authorisation instead of a declaration', ref: 'EASA PDRA' },
            { req: 'Then this checklist is only recommendations - the UA design is shown safe in the operational authorisation', ref: 'EASA PDRA-S01' }
          ] }
      ] },
    { id: 'STS02', label: 'STS-02 / PDRA-S02',
      intro: 'STS-02 requires a class C6 marking (Reg. (EU) 2019/947, UAS.STS-02). Without C6 the same operation runs as PDRA-S02 via an operational authorisation.',
      sections: [
        { title: 'Class C6 basis - Part 17',
          items: [
            { req: 'MTOM under 25 kg; characteristic dimension under 3 m (Part 4 basis)', ref: 'Annex Part 17, Reg. (EU) 2020/1058' },
            { req: 'Max ground speed 50 m/s in horizontal flight', ref: 'Annex Part 17' }
          ] },
        { title: 'Flight termination system (FTS)',
          items: [
            { req: 'Independent flight termination system', ref: 'Annex Part 17' },
            { req: 'FTS forces descent and prevents powered horizontal displacement', ref: 'Annex Part 17' },
            { req: 'FTS requirements and verification demonstrated per the European FTS standard: test procedures and acceptance criteria', ref: 'EN 4709-006:2026' }
          ] },
        { title: 'Containment',
          items: [
            { req: 'Programmable operational volume with means to prevent breaching the horizontal and vertical limits', ref: 'Annex Part 17' },
            { req: 'Programmable UA trajectory (waypoints)', ref: 'Annex Part 17' },
            { req: 'Geocaging verified: flight geography plus contingency volume, unsuitable flight plans rejected, termination triggered on breach of the outer boundaries', ref: 'EN 4709-005:2026' }
          ] },
        { title: 'C2 link',
          items: [
            { req: 'Continuous C2 link monitoring', ref: 'Annex Part 17' },
            { req: 'Alert for link degradation and alert for link loss', ref: 'Annex Part 17' }
          ] },
        { title: 'Crew data and instructions',
          items: [
            { req: 'Position, speed and height data available to the remote pilot and airspace observers', ref: 'Annex Part 17' },
            { req: 'Manufacturer instructions include the termination distance for the ground risk buffer', ref: 'Annex Part 17' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued (Module A self-declaration)', ref: 'Annex Part 11, Reg. (EU) 2019/945' },
            { req: 'Part 17 requirements verified: EN 4709-007:2026 specifies C5/C6 product requirements and verification methods (not yet harmonised in the OJEU)', ref: 'EN 4709-007:2026' }
          ] },
        { title: 'PDRA-S02 route (no C6 marking)',
          items: [
            { req: 'Without C6: PDRA-S02 operational authorisation instead of a declaration', ref: 'EASA PDRA' },
            { req: 'Then this checklist is only recommendations - the UA design is shown safe in the operational authorisation', ref: 'EASA PDRA-S02' }
          ] }
      ] },
    { id: 'SORA', label: 'Specific: SORA operational authorisation',
      intro: 'In the Specific category there are no class markings; instead the UA design is shown safe through the design-related Operational Safety Objectives at the SAIL of the operation (JARUS SORA 2.5, Main Body Table 14, criteria per Annex E). Tick each item the manufacturer or operator can document.',
      sections: [
        { title: 'Design-related OSOs per SAIL (Annex E)',
          items: [
            { req: 'OSO #02: UAS manufactured by a competent and/or proven entity', ref: 'Annex E' },
            { req: 'OSO #03: UAS maintained by a competent and/or proven entity', ref: 'Annex E' },
            { req: 'OSO #04: components essential to safe operations designed to an airworthiness design standard - required from SAIL IV (examples: EASA SC Light-UAS, STANAG 4671/4703, JARUS LURS/LUAS)', ref: 'Annex E' },
            { req: 'OSO #05: designed considering system safety and reliability (safety objectives per JARUS AMC RPAS.1309)', ref: 'Annex E' },
            { req: 'OSO #06: C3 link characteristics appropriate for the operation', ref: 'Annex E' },
            { req: 'OSO #07: conformity check of the UAS configuration', ref: 'Annex E' },
            { req: 'OSO #18: automatic protection of the flight envelope', ref: 'Annex E' },
            { req: 'OSO #23/#24: environmental conditions defined and UA qualified for them (e.g. DO-160)', ref: 'Annex E' }
          ] },
        { title: 'Containment and documentation',
          items: [
            { req: 'Containment design requirements met when applicable (geocaging route available per the European geocaging standard)', ref: 'Annex E E.4; EN 4709-005:2026' },
            { req: 'Without full design documentation: FTB reliability route - 30/300/3,000/30,000 flight hours for SAIL I-IV (see the FTB page)', ref: 'Annex E section E.3' },
            { req: 'Evidence for each OSO compiled into the Comprehensive Safety Portfolio', ref: 'SORA Main Body Step 10' },
            { req: 'Military UAS: technical approval via MAA-NOR Form MUASTA, incl. the design verification report for Specific S2', ref: 'MAA-NOR Form MUASTA block 5.22' }
          ] },
        { title: 'Drop function (no class marking)',
          items: [
            { req: 'No class marking or product standard covers a drop function - the design must be shown safe for the SAIL of the operation', ref: 'SORA Main Body Table 14 / Annex E' },
            { req: 'FTB reliability route for the design-related OSOs: 30/300/3,000/30,000 flight hours for SAIL I-IV at 95% confidence, when full design documentation is not available', ref: 'Annex E section E.3' },
            { req: 'FTB is not feasible above SAIL IV - then the drop mechanism needs full design documentation per an airworthiness design standard', ref: 'Annex E section E.3' },
            { req: 'The drop mechanism is part of the UAS configuration: cover it in the OSO #07 conformity check and the Comprehensive Safety Portfolio', ref: 'SORA Main Body Step 10 / Annex E' }
          ] },
        { title: 'Swarm / multiple UA per pilot',
          items: [
            { req: 'A single UA failure must not cascade to the rest of the fleet: tested coordination and failsafe behaviour', ref: 'SORA Annex E (OSO #05, #18)' },
            { req: 'Operational volume, containment and ground risk buffer must cover every UA of the swarm, and the cumulative ground risk must be assessed', ref: 'SORA Main Body Step 8 / Annex E E.4' },
            { req: 'Enough remote pilots and observers for the number of UA, as defined in the authorisation', ref: 'SORA Annex E (OSO #10-#13)' },
            { req: 'Automated coordination must keep the remote pilot able to intervene - an autonomous operation is one where the pilot cannot intervene (Art. 2(17))', ref: 'Reg. (EU) 2019/947 Art. 2(17)' },
            { req: 'Not available in Open or STS/PDRA: only one UA per remote pilot at a time', ref: 'AMC1 UAS.OPEN.060(2)(d); UAS.STS-01.040(2)(d); UAS.STS-02.040(2)(c)' }
          ] }
      ] },
    { id: 'UNKNOWN', label: 'Requirements depend on the category',
      intro: 'Enter the missing data on the match page for a definite verdict. As an overview: Open needs a class C0-C4 UA (Annex Parts 1-5) or a privately built one; STS needs C5/C6 (Parts 16/17); the Specific category needs the SORA design OSOs (Main Body Table 14, Annex E).',
      sections: [] }
]

// Requirements entry for a verdict id (falls back to the UNKNOWN entry).
function uaReq(id) {
    for (var i = 0; i < UA_REQ.length; ++i) {
        if (UA_REQ[i].id === id)
            return UA_REQ[i]
    }
    for (var j = 0; j < UA_REQ.length; ++j) {
        if (UA_REQ[j].id === 'UNKNOWN')
            return UA_REQ[j]
    }
    return null
}

// Sections of a requirements entry filtered down to what the entered
// data makes relevant (v0.2.14): the swarm section appears only for
// swarm operations, the drop-function section (Annex E.3 FTB route,
// no class marking covers a drop) only when dropping is selected,
// A1 shows only the class matching the entered mass
// (C0 under 250 g, C1 at 250-900 g), A3 shows the C3/C4 sections and
// the privately built section only while the class marking is unknown
// (or that exact class is selected), and STS-01/STS-02 show either the
// full class checklist (C5/C6 marking) or just the PDRA route without
// it. Everything else is kept. Each returned item carries its original
// section/item index (s, i) so the tick state stays stable when
// sections come and go. d may be null (no data entered): then nothing
// can be filtered out and reqNotes explains why.
function reqSections(entry, d) {
    var out = []
    var mass = d ? d.massKg : null
    var classUnknown = !d || d.classIdx === undefined || d.classIdx === 0
    for (var s = 0; s < entry.sections.length; ++s) {
        var sec = entry.sections[s]
        var keep = true
        if (entry.id === 'SORA' && sec.title.indexOf('Swarm') === 0)
            keep = !!(d && d.swarm)
        else if (entry.id === 'SORA' && sec.title.indexOf('Drop function') === 0)
            keep = !!(d && d.dropObjects)
        else if (entry.id === 'A1' && sec.title.indexOf('Class C0') === 0)
            keep = mass === null || mass === undefined || mass < 0.25
        else if (entry.id === 'A1' && sec.title.indexOf('Class C1') === 0)
            keep = mass === null || mass === undefined || mass >= 0.25
        else if (entry.id === 'A3' && sec.title.indexOf('Privately built') === 0)
            keep = !d || !d.classMarked
        else if (entry.id === 'A3' && sec.title.indexOf('Class C3') === 0)
            keep = classUnknown || d.classIdx === 4
        else if (entry.id === 'A3' && sec.title.indexOf('Class C4') === 0)
            keep = classUnknown || d.classIdx === 5
        else if (entry.id === 'STS01' || entry.id === 'STS02') {
            if (classUnknown)
                keep = true
            else {
                var isClass = entry.id === 'STS01' ? !!d.classC5 : !!d.classC6
                var isPdra = sec.title.indexOf('PDRA') === 0
                keep = isClass ? !isPdra : isPdra
            }
        }
        if (!keep)
            continue
        var items = []
        for (var i = 0; i < sec.items.length; ++i)
            items.push({ req: sec.items[i].req, ref: sec.items[i].ref, s: s, i: i })
        out.push({ title: sec.title, items: items })
    }
    return out
}

// Context notes for the requirements page: shown when the entered data
// leaves several options open, so the user understands why more than
// one class or route appears (or why nothing was filtered yet).
function reqNotes(entry, d) {
    var n = []
    var massUnknown = !d || d.massKg === null || d.massKg === undefined
    var classUnknown = !d || d.classIdx === undefined || d.classIdx === 0
    if (entry.id === 'A1' && massUnknown)
        n.push('UA mass not entered - the requirements for both C0 (under 250 g) and C1 (250-900 g) are shown. Enter the mass on the match page to see only the relevant class.')
    if (entry.id === 'A3' && classUnknown)
        n.push('Class marking not selected - the requirements for class C3, class C4 and a privately built UA are all shown. Select the class marking on the match page to narrow the list.')
    if (entry.id === 'STS01' && classUnknown)
        n.push('Class marking not selected - both routes are shown: STS-01 with a C5 marking (declaration) and PDRA-S01 without it (operational authorisation). Select the class marking to narrow the list.')
    if (entry.id === 'STS02' && classUnknown)
        n.push('Class marking not selected - both routes are shown: STS-02 with a C6 marking (declaration) and PDRA-S02 without it (operational authorisation). Select the class marking to narrow the list.')
    return n
}
