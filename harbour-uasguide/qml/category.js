.pragma library

// Cross-category matcher (v0.2.9): given the data you have, which
// category fits best - Open A1/A2/A3, Specific STS-01/STS-02 (or the
// PDRA equivalents), a SORA operational authorisation, or the
// certified category - and what would it take to move to a lighter
// one. Pure functions over the entered data, mirroring the rules in
// logic.js (Reg. (EU) 2019/947, UAS.OPEN.010-.040, UAS.STS-01/02);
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
//   lowSpeed5ms: bool       (can fly in the C2 low-speed mode, <= 3 m/s; field name is historical)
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

// Route-specific verdict label: STS-01 needs a C5 class marking, and
// STS-02 a C6 marking. Without the marking the same operation runs as
// PDRA-S01 / PDRA-S02, which is an operational authorisation, not a
// declaration. The verdict states the route the entered data fits.
function verdictLabel(id, d) {
    if (id === 'STS01')
        return (d && d.classC5)
            ? 'Specific: STS-01 (declaration)'
            : 'Specific: PDRA-S01 (operational authorisation)'
    if (id === 'STS02')
        return (d && d.classC6)
            ? 'Specific: STS-02 (declaration)'
            : 'Specific: PDRA-S02 (operational authorisation)'
    return rowLabel(id)
}

// Class/mass consistency: the class marking implies a mass range
// (Annex to Delegated Regulation (EU) 2019/945: C0 under 250 g, C1 under
// 900 g, C2 under 4 kg, C3/C4 under 25 kg). C5/C6 build on the C3
// (Part 4) limits, so they too only cover UAS under 25 kg, and the STS
// scenarios cap the UA at 25 kg. An entered mass outside the range
// means the marking or the mass is wrong. The verdict stays as it is;
// these are warnings for the operator.
function classMassWarnings(d) {
    var w = []
    if (!d || d.massKg === null || d.classIdx === undefined || d.classIdx < 1)
        return w
    var m = d.massKg
    // classIdx: 1 C0, 2 C1, 3 C2, 4 C3, 5 C4, 6 C5, 7 C6
    if (d.classIdx === 1 && m >= 0.25)
        w.push('Class C0 only covers UAS under 250 g, but the mass entered is ' + m + ' kg - check the class label or the mass')
    if (d.classIdx === 2 && m >= 0.9)
        w.push('Class C1 only covers UAS under 900 g, but the mass entered is ' + m + ' kg - check the class label or the mass')
    if (d.classIdx === 3 && m >= 4)
        w.push('Class C2 only covers UAS under 4 kg, but the mass entered is ' + m + ' kg - check the class label or the mass')
    if (d.classIdx >= 4 && m >= 25)
        w.push('Class C3/C4/C5/C6 only cover UAS under 25 kg, but the mass entered is ' + m + ' kg - check the class label or the mass')
    return w
}

// Low-speed mode switch vs the speed field: the switch confirms the
// operator can limit the UA to 3 m/s (the C2 class low-speed mode). A higher speed
// in the field contradicts that confirmation - the entered data says
// the UA flies faster than the confirmed mode.
function speedModeWarnings(d) {
    var w = []
    if (d && d.lowSpeed5ms && d.speedMs !== null && d.speedMs > 3)
        w.push('The low-speed mode confirmation (max 3 m/s) contradicts the maximum speed entered (' + d.speedMs + ' m/s) - the UA is faster than the confirmed mode')
    return w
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
        if (d.classIdx >= 3)
            return { status: 'no', reasons: ['A1 only covers class C0/C1 UA or a privately built UA under 250 g (UAS.OPEN.020(5)(a)) - the selected class marking cannot fly A1'] }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass to check A1 (under 900 g)'] }
        if (d.massKg < 0.9) {
            if (d.speedMs !== null && d.speedMs > 19)
                return { status: 'no',
                         reasons: ['A1 UA are limited to 19 m/s (C0/C1 design limit; privately built under 250 g per UAS.OPEN.020(5)(a)) - this UA is faster'] }
            return { status: 'yes',
                     reasons: [d.massKg < 0.25
                        ? 'Under 250 g (C0/C1 or privately built): may fly close to uninvolved persons, never over assemblies'
                        : 'Under 900 g with C1 marking: no overflight of uninvolved persons'] }
        }
        return { status: 'no', reasons: ['A1 needs a UA under 900 g (under 250 g with C0 marking, 250-900 g with C1 marking)'] }
    }

    if (id === 'A2') {
        if (!gatesOk) return { status: 'no', reasons: gates }
        if (d.classIdx !== 3)
            return { status: 'no', reasons: ['A2 requires a class C2 marking (UAS.OPEN.030(3)) - the selected class marking cannot fly A2'] }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass to check A2 (under 4 kg)'] }
        if (d.massKg > 4)
            return { status: 'no', reasons: ['A2 needs a UA under 4 kg with C2 class marking'] }
        if (d.speedMs !== null && d.speedMs > 19)
            return { status: 'no', reasons: ['A2 requires a class C2 marking, and C2 UA are limited to 19 m/s (Annex Part 3) - this UA is faster'] }
        if (d.uninvolved30m)
            return { status: 'yes', reasons: ['C2 UA under 4 kg, 30 m lateral distance from uninvolved persons'] }
        if (d.lowSpeed5ms)
            return { status: 'yes', reasons: ['Low-speed mode (max 3 m/s) allows 5 m from uninvolved persons'] }
        return { status: 'no', reasons: ['A2 requires 30 m lateral distance from uninvolved persons (or 5 m in low-speed mode)'] }
    }

    if (id === 'A3') {
        if (!gatesOk) return { status: 'no', reasons: gates }
        if (d.classIdx === 6 || d.classIdx === 7)
            return { status: 'no', reasons: ['Open A3 only covers class C0-C4 UA or a privately built UA (UAS.OPEN.040) - C5/C6 markings belong to the Specific category'] }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass to check A3 (under 25 kg)'] }
        if (d.massKg > 25)
            return { status: 'no', reasons: ['A3 needs a UA under 25 kg'] }
        var fast = d.speedMs !== null && d.speedMs > 19
        if (fast && d.classIdx >= 1 && d.classIdx <= 3)
            return { status: 'no',
                     reasons: ['C0, C1 and C2 class UA are design-limited to 19 m/s (Annex Parts 1-3) - at this speed only a C3/C4 class UA (no speed limit in the marking) or a privately built UA can be used in A3'] }
        if (d.nearAssemblies150m) {
            var r3 = ['Stay 150 m away from residential, commercial, industrial and recreational areas, where no uninvolved persons are expected within range']
            if (fast)
                r3.push('Speed above 19 m/s: only a class C3/C4 UA (no speed limit in the marking) or a privately built UA can be used')
            return { status: 'yes', reasons: r3 }
        }
        return { status: 'no', reasons: ['A3 requires at least 150 m from residential, commercial, industrial and recreational areas and assemblies'] }
    }

    if (id === 'STS01') {
        var r = []
        if (!d.vlos) r.push('STS-01 requires VLOS throughout')
        if (d.bvlos) r.push('STS-01 requires VLOS - the operation needs BVLOS')
        if (!d.maxHeightOk) r.push('STS-01 requires max 120 m')
        if (!d.controlledArea) r.push('STS-01 requires flight over a controlled ground area (only involved persons)')
        if (d.dropObjects) r.push('STS-01/PDRA-S01 does not cover dropping: the PDRA conditions exclude dropping of items (except in connection with agricultural, horticultural or forestry activities), and no class marking covers a drop mechanism - a SORA authorisation is needed (Art. 4(1)(f) bans it in Open)')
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
        if (d.dropObjects) r2.push('STS-02/PDRA-S02 does not cover dropping: the PDRA conditions exclude dropping of items (except in connection with agricultural, horticultural or forestry activities), and no class marking covers a drop mechanism - a SORA authorisation is needed (Art. 4(1)(f) bans it in Open)')
        if (d.swarm) r2.push('STS-02 allows only one unmanned aircraft at a time (UAS.STS-02.040(2)(c)) - no swarm operations under STS-02/PDRA-S02')
        if (r2.length > 0) return { status: 'no', reasons: r2 }
        if (d.massKg === null)
            return { status: 'unknown', reasons: ['Enter the UA mass (STS-02 allows up to 25 kg)'] }
        if (d.massKg > 25) return { status: 'no', reasons: ['STS-02 allows a UA up to 25 kg'] }
        if (d.speedMs !== null && d.speedMs > 50) {
            if (d.classC6)
                return { status: 'no',
                         reasons: ['C6 class UA are limited to 50 m/s ground speed (Annex Part 17) - this UA is faster, so only the PDRA-S02 route or a SORA authorisation remains'] }
            return { status: 'yes',
                     reasons: ['Fits PDRA-S02 without the C6 marking - note that the C6 marking itself is limited to 50 m/s ground speed (Annex Part 17), which this UA exceeds'] }
        }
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
        if (d.classIdx >= 3) c.push('Use a C0/C1 class UA (or a privately built UA under 250 g) for A1')
        if (d.speedMs !== null && d.speedMs > 19) c.push('Use a UA limited to 19 m/s for A1 (C0/C1 design limit)')
        if (d.massKg === null) c.push('Enter the UA mass - under 900 g fits A1')
        else if (d.massKg >= 0.9) c.push('Use a UA under 900 g (under 250 g: C0/C1, overflight of uninvolved persons allowed only under 250 g; 250-900 g: C1 marking)')
    } else if (id === 'A2') {
        if (d.classIdx !== 3) c.push('Use a C2-marked UA for A2')
        if (d.speedMs !== null && d.speedMs > 19) c.push('Use a UA limited to 19 m/s with a C2 marking for A2')
        if (d.massKg !== null && d.massKg > 4) c.push('Use a UA under 4 kg with C2 class marking')
        else if (!d.uninvolved30m && !d.lowSpeed5ms) c.push('Keep 30 m lateral distance from uninvolved persons (or fly in low-speed mode, max 3 m/s)')
    } else if (id === 'A3') {
        if (d.classIdx === 6 || d.classIdx === 7) c.push('Use a C0-C4 class UA or a privately built UA for A3')
        if (d.speedMs !== null && d.speedMs > 19 && d.classIdx >= 1 && d.classIdx <= 3) c.push('Use a C3/C4 class UA (no speed limit in the marking) or a privately built UA for A3 at this speed')
        if (d.massKg !== null && d.massKg > 25) c.push('Use a UA under 25 kg')
        if (!d.nearAssemblies150m) c.push('Fly at least 150 m from residential, commercial, industrial and recreational areas')
    } else if (id === 'STS01') {
        if (!d.controlledArea) c.push('Establish a controlled ground area (only involved persons)')
        if (d.speedMs !== null && d.speedMs > 5) c.push('Limit ground speed to 5 m/s')
        if (!d.vlos) c.push('Fly VLOS (STS-01 does not allow BVLOS)')
        if (!d.classC5) c.push('Use a C5-marked UA for the declaration (without C5: PDRA-S01 authorisation)')
    } else if (id === 'STS02') {
        if (d.speedMs !== null && d.speedMs > 50 && d.classC6) c.push('Use a UA within 50 m/s ground speed for the C6 marking (or run PDRA-S02)')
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
    var yesReasons = null
    var firstUnknown = null
    var order = ['A1', 'A2', 'A3', 'STS01', 'STS02']
    for (var i = 0; i < order.length; ++i) {
        var st = rowStatus(order[i], d)
        var row = { id: order[i], label: rowLabel(order[i]),
                    status: st.status, reasons: st.reasons,
                    changes: st.status === 'no' ? rowChanges(order[i], d) : [] }
        rows.push(row)
        if (st.status === 'yes' && firstYes === null) {
            firstYes = order[i]
            yesReasons = st.reasons
        }
        if (st.status === 'unknown' && firstUnknown === null)
            firstUnknown = order[i]
    }

    var verdict
    if (firstYes !== null) {
        verdict = { id: firstYes, label: verdictLabel(firstYes, d), status: 'yes',
                    reasons: yesReasons }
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

    return { verdict: verdict, rows: rows, missing: missingData(d),
             warnings: classMassWarnings(d),
             speedWarnings: speedModeWarnings(d) }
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
            { req: 'MTOM under 250 g including payload', ref: 'Annex Part 1', mit: 'Hard limit: weigh the UA with payload; above 250 g the C0 rules no longer apply and the flight must follow the C1 (or privately built) rules' },
            { req: 'Max speed 19 m/s in level flight', ref: 'Annex Part 1', mit: 'Limit the speed via the flight control system or fly only in low-speed mode; verify the actual speed in a shakedown flight' },
            { req: 'Height max 120 m above the take-off point by design', ref: 'Annex Part 1', mit: 'Enforce operationally with altitude hold or a fixed climb limit plus a briefed observer, and log the height during the flight test' },
            { req: 'Electric power only; follow-me mode max 50 m', ref: 'Annex Part 1', mit: 'Disable follow-me mode and keep the remote pilot within 50 m of the UA throughout the test' },
            { req: 'No sharp edges; predictable behaviour on loss of the C2 link', ref: 'Annex Part 1', mit: 'Fit propeller guards, test the lost-link behaviour over a controlled area first and keep 30 m from uninvolved persons' }
          ] },
        { title: 'Class C1 (Part 2) - UA 250-900 g',
          items: [
            { req: 'MTOM under 900 g, alternatively head-impact energy under 80 J at terminal velocity', ref: 'Annex Part 2', mit: 'Hard limit: weigh the UA with payload; above 900 g the operation moves to A2 (C2) or A3 instead' },
            { req: 'Max speed 19 m/s', ref: 'Annex Part 2', mit: 'Limit the speed via the flight control system or fly only in low-speed mode; verify the actual speed in a shakedown flight' },
            { req: 'Mechanical strength; predictable behaviour on loss of the C2 link; low-battery warning', ref: 'Annex Part 2', mit: 'Test lost-link and low-battery behaviour over a controlled area and end each flight with ample battery margin' },
            { req: 'Direct remote ID; geo-awareness; green flashing light', ref: 'Annex Part 2', mit: 'Operate only in a controlled ground area without uninvolved persons and request a remote ID and geo-awareness deviation in the authorisation' },
            { req: 'Sound power level max 81 dB(A)', ref: 'Annex Part 2', mit: 'Verify by measurement in a shakedown flight and keep distance to noise-sensitive areas' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued and marked with the UAS serial number', ref: 'Annex Part 11, Reg. (EU) 2019/945', mit: 'A privately built UA under 250 g may fly A1 without a DoC (UAS.OPEN.020(5)(a)); for a class-marked UA the DoC must be obtained from the manufacturer or importer' },
            { req: 'Class label (C0 or C1) affixed to the UA', ref: 'Annex Parts 1-2', mit: 'The label is proof only: the underlying DoC must state the class - keep the documentation available during the operation' },
            { req: 'Conformity assessment done: C0 by self-declaration (Module A); C1 via a notified body (Modules B+C or H)', ref: 'Reg. (EU) 2019/945', mit: 'Without the notified-body assessment the UA is not C1: fly it as privately built under A3, or under 250 g in A1' },
            { req: 'Product requirements verified per EN 4709-001:2026', ref: 'Means of compliance, cited in the OJEU', mit: 'Means of compliance, not mandatory in itself: the DoC plus the class marking is the accepted proof' }
          ] }
      ] },
    { id: 'A2', label: 'Open A2',
      intro: 'A2 requires a class C2 marking (Reg. (EU) 2019/947, UAS.OPEN.030(3)). Tick each requirement the manufacturer has documented.',
      sections: [
        { title: 'Class C2 - physical limits (Part 3)',
          items: [
            { req: 'MTOM under 4 kg', ref: 'Annex Part 3', mit: 'Hard limit: above 4 kg the operation moves to A3 (under 25 kg) or the Specific category' },
            { req: 'Max speed 19 m/s', ref: 'Annex Part 3', mit: 'Limit the speed via the flight control system or fly only in low-speed mode; verify the actual speed in a shakedown flight' }
          ] },
        { title: 'Low-speed mode',
          items: [
            { req: 'Selectable low-speed mode limiting speed to max 3 m/s (the class mode)', ref: 'Annex Part 3', mit: 'Without the class mode the 5 m low-speed benefit is unavailable: keep 30 m lateral distance from uninvolved persons instead' },
            { req: 'Low-speed mode available for the A2 rule: 5 m from uninvolved persons at max 3 m/s (the C2 class mode)', ref: 'UAS.OPEN.030(1)(c); Part 3 point 9', mit: 'Without it: keep 30 m lateral distance from uninvolved persons throughout the flight' }
          ] },
        { title: 'Link, remote ID, geo and noise',
          items: [
            { req: 'C2 link protected against unauthorised access', ref: 'Annex Part 3', mit: 'Keep the flights short-range and line-of-sight and abort on any link degradation observed in the shakedown flights' },
            { req: 'Mechanical strength of propellers and system', ref: 'Annex Part 3', mit: 'Pre-flight inspection after every landing, no flights near the wind limit and worn propellers replaced before the test' },
            { req: 'Direct remote ID', ref: 'Annex Part 3', mit: 'Operate only in a controlled ground area and request a remote ID deviation in the authorisation' },
            { req: 'Geo-awareness', ref: 'Annex Part 3', mit: 'Replace with briefed airspace procedures and a printed chart, and request a geo-awareness deviation in the authorisation' },
            { req: 'Noise limits met', ref: 'Annex Part 3', mit: 'Verify by measurement in a shakedown flight and keep distance to noise-sensitive areas' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued and marked with the UAS serial number', ref: 'Annex Part 11, Reg. (EU) 2019/945', mit: 'Without a C2 DoC the UA cannot be used for A2: fly A3 (150 m from people) or route to the Specific category' },
            { req: 'Class label (C2) affixed to the UA', ref: 'Annex Part 3', mit: 'The label is proof only: the underlying DoC must state class C2 - keep the documentation available during the operation' },
            { req: 'Conformity assessment via a notified body (Modules B+C or H)', ref: 'Reg. (EU) 2019/945', mit: 'Without the notified-body assessment the UA is not C2: fly A3 or request a Specific-category authorisation' },
            { req: 'Verified per EN 4709-001:2026, EN 4709-002:2023 (remote ID), EN 4709-003:2026 (geo-awareness)', ref: 'Means of compliance, cited in the OJEU', mit: 'Means of compliance, not mandatory in itself: the DoC plus the class marking is the accepted proof' }
          ] }
      ] },
    { id: 'A3', label: 'Open A3',
      intro: 'A3 accepts any class C0-C4 UA under 25 kg, or a privately built UA without class label. Tick what the manufacturer has documented.',
      sections: [
        { title: 'Physical limits (Annex Parts 1-5)',
          items: [
            { req: 'MTOM under 25 kg', ref: 'Annex Parts 1-5', mit: 'Hard limit: above 25 kg the operation is outside the Open category and needs a Specific-category authorisation' },
            { req: 'Class C3: characteristic dimension under 3 m', ref: 'Annex Part 4', mit: 'A UA over 3 m cannot be class C3: fly it in A3 as privately built (if under 25 kg) or route to the Specific category' }
          ] },
        { title: 'Class C3 specifics (Annex Part 4)',
          items: [
            { req: 'Direct remote ID unless the UA is tethered', ref: 'Annex Part 4', mit: 'Operate in a controlled ground area away from uninvolved persons and request a remote ID deviation in the authorisation' },
            { req: 'Geo-awareness', ref: 'Annex Part 4', mit: 'Replace with briefed airspace procedures and a printed chart, and request a geo-awareness deviation in the authorisation' },
            { req: 'C2 link protected against unauthorised access; lost-link procedure', ref: 'Annex Part 4', mit: 'Test the lost-link behaviour over a controlled area first and abort early on any link anomaly' },
            { req: 'Sound power level indicated; controllable in wind', ref: 'Annex Part 4', mit: 'Verify in shakedown flights (noise, wind limit) and set an operational wind limit below the observed capability' }
          ] },
        { title: 'Class C4 specifics (Annex Part 5)',
          items: [
            { req: 'Direct manual control only - no automatic modes beyond stabilisation and lost-link assistance', ref: 'Annex Part 5', mit: 'Fly the UA with every automatic mode locked out, or treat it as privately built and document the manual configuration' },
            { req: 'No remote ID or geo-awareness required', ref: 'Annex Part 5' }
          ] },
        { title: 'Privately built UA (no class label)',
          items: [
            { req: 'Privately built UA allowed in A3 without class label', ref: 'UAS.OPEN.040(4)(a)' },
            { req: 'Privately built under 250 g and max 19 m/s may also fly A1 over uninvolved persons', ref: 'UAS.OPEN.020(5)(a)' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued for class-marked UA', ref: 'Annex Part 11, Reg. (EU) 2019/945', mit: 'A privately built UA needs no DoC: keep a builder log and a maintenance record instead' },
            { req: 'Conformity assessment: C0/C4 by self-declaration (Module A); C1-C3 via a notified body', ref: 'Reg. (EU) 2019/945', mit: 'Without class assessment fly the UA as privately built in A3, 150 m from uninvolved persons' },
            { req: 'Product requirements verified per EN 4709-001:2026', ref: 'Means of compliance, cited in the OJEU', mit: 'Means of compliance, not mandatory in itself: the DoC plus the class marking is the accepted proof' }
          ] }
      ] },
    { id: 'STS01', label: 'STS-01 / PDRA-S01',
      intro: 'STS-01 requires a class C5 marking (Reg. (EU) 2019/947, UAS.STS-01). Without C5 the same operation runs as PDRA-S01 via an operational authorisation - then this list is recommendations and the design is shown safe in the authorisation instead.',
      sections: [
        { title: 'Class C5 basis - Part 16',
          items: [
            { req: 'MTOM under 25 kg; characteristic dimension under 3 m (Part 4 basis)', ref: 'Annex Part 16, Reg. (EU) 2020/1058', mit: 'Hard limits for STS-01: above them route the operation to a SORA authorisation' },
            { req: 'Not a fixed-wing UA unless tethered', ref: 'Annex Part 16', mit: 'A fixed-wing UA cannot run as STS-01: route to SORA with an explicit flight termination analysis' }
          ] },
        { title: 'Flight termination system (FTS)',
          items: [
            { req: 'Flight termination system fitted: reliable, predictable', ref: 'Annex Part 16', mit: 'Without an FTS reduce the ground risk with a smaller or slower UA and a larger distance to people, and cover the design risk in the authorisation' },
            { req: 'FTS independent of the automatic flight control system', ref: 'Annex Part 16', mit: 'If independence is unproven, treat any single failure as loss of control: fly only over a controlled ground area with no uninvolved persons' },
            { req: 'FTS reduces impact dynamics on termination', ref: 'Annex Part 16', mit: 'Compensate with lower speed and mass: restrict the test envelope until the impact energy is acceptable' },
            { req: 'FTS requirements and verification demonstrated per the European FTS standard: test procedures and acceptance criteria', ref: 'EN 4709-006:2026', mit: 'Use the standard as guidance for a home test plan; the FTB route (Annex E.3) can document reliability instead' }
          ] },
        { title: 'Speed and height limits',
          items: [
            { req: 'Selectable speed limit - STS-01 ground speed max 5 m/s unless tethered', ref: 'UAS.STS-01.020(1)(d)', mit: 'Enforce 5 m/s operationally: briefed pilots plus logged flight data from the shakedown flights' },
            { req: 'Selectable height limit', ref: 'Annex Part 16', mit: 'Enforce 120 m with altitude hold plus a briefed observer and log the height in the flight records' }
          ] },
        { title: 'C2 link',
          items: [
            { req: 'C2 link quality monitoring available to the remote pilot', ref: 'Annex Part 16', mit: 'Add link-degradation abort criteria to the operations manual and keep the flights short-range in sight' }
          ] },
        { title: 'Remote ID and geo-awareness',
          items: [
            { req: 'Direct remote ID and geo-awareness per the Part 4 basis', ref: 'Annex Parts 16 and 4', mit: 'Operate over a controlled ground area and request a remote ID and geo deviation in the authorisation' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued (Module A self-declaration)', ref: 'Annex Part 11, Reg. (EU) 2019/945', mit: 'Without C5 documentation the flight cannot run as STS-01: use the PDRA-S01 route (operational authorisation) instead' },
            { req: 'Part 16 requirements verified: EN 4709-007:2026 specifies C5/C6 product requirements and verification methods (not yet harmonised in the OJEU)', ref: 'EN 4709-007:2026', mit: 'Not yet harmonised: verify the Part 16 requirements directly in the test plan; the DoC is the accepted proof' }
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
            { req: 'MTOM under 25 kg; characteristic dimension under 3 m (Part 4 basis)', ref: 'Annex Part 17, Reg. (EU) 2020/1058', mit: 'Hard limits for STS-02: above them route the operation to a SORA authorisation' },
            { req: 'Max ground speed 50 m/s in horizontal flight', ref: 'Annex Part 17', mit: 'Hard limit: verify the logged top speed in a shakedown flight before the BVLOS test' }
          ] },
        { title: 'Flight termination system (FTS)',
          items: [
            { req: 'Independent flight termination system', ref: 'Annex Part 17', mit: 'Without an FTS increase the ground risk buffer and reduce speed and mass, and cover the design risk in the authorisation' },
            { req: 'FTS forces descent and prevents powered horizontal displacement', ref: 'Annex Part 17', mit: 'Compensate with lower speed and mass and restrict the test envelope until the impact energy is acceptable' },
            { req: 'FTS requirements and verification demonstrated per the European FTS standard: test procedures and acceptance criteria', ref: 'EN 4709-006:2026', mit: 'Use the standard as guidance for a home test plan; the FTB route (Annex E.3) can document reliability instead' }
          ] },
        { title: 'Containment',
          items: [
            { req: 'Programmable operational volume with means to prevent breaching the horizontal and vertical limits', ref: 'Annex Part 17', mit: 'Without programmable containment increase the ground risk buffer and post spotters at the boundaries, or route to PDRA-S02' },
            { req: 'Programmable UA trajectory (waypoints)', ref: 'Annex Part 17', mit: 'Replace with briefed routes plus an observer who can call an abort, and route to PDRA-S02 if that is not acceptable' },
            { req: 'Geocaging verified: flight geography plus contingency volume, unsuitable flight plans rejected, termination triggered on breach of the outer boundaries', ref: 'EN 4709-005:2026', mit: 'Demonstrate containment in shakedown flights with an automatic failsafe (hover or land) and enlarged buffers' }
          ] },
        { title: 'C2 link',
          items: [
            { req: 'Continuous C2 link monitoring', ref: 'Annex Part 17', mit: 'Abort criteria for link degradation in the operations manual, with short-range phases flown first' },
            { req: 'Alert for link degradation and alert for link loss', ref: 'Annex Part 17', mit: 'Brief the pilot to abort on observed link anomalies and log the link quality during the test' }
          ] },
        { title: 'Crew data and instructions',
          items: [
            { req: 'Position, speed and height data available to the remote pilot and airspace observers', ref: 'Annex Part 17', mit: 'Use an independent tracking unit visible to pilot and observers and log the flight data' },
            { req: 'Manufacturer instructions include the termination distance for the ground risk buffer', ref: 'Annex Part 17', mit: 'Determine the termination distance yourself from the shakedown flights and size the ground risk buffer from it' }
          ] },
        { title: 'Manufacturer declaration',
          items: [
            { req: 'EU Declaration of Conformity issued (Module A self-declaration)', ref: 'Annex Part 11, Reg. (EU) 2019/945', mit: 'Without C6 documentation the flight cannot run as STS-02: use the PDRA-S02 route (operational authorisation) instead' },
            { req: 'Part 17 requirements verified: EN 4709-007:2026 specifies C5/C6 product requirements and verification methods (not yet harmonised in the OJEU)', ref: 'EN 4709-007:2026', mit: 'Not yet harmonised: verify the Part 17 requirements directly in the test plan; the DoC is the accepted proof' }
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
            { req: 'OSO #02: UAS manufactured by a competent and/or proven entity (from SAIL III)', ref: 'Annex E', oso: 2, mit: 'Show competence with builder logs and training records; a documented maintenance programme can stand in for proven entities' },
            { req: 'OSO #03: UAS maintained by a competent and/or proven entity (all SAIL, level rises with SAIL)', ref: 'Annex E', oso: 3, mit: 'Use a documented maintenance and inspection log for every UA before each test flight' },
            { req: 'OSO #04: components essential to safe operations designed to an airworthiness design standard - required from SAIL IV (examples: EASA SC Light-UAS, STANAG 4671/4703, JARUS LURS/LUAS)', ref: 'Annex E', oso: 4, mit: 'Below SAIL IV not required; at SAIL IV or above show equivalence via a design review or compensate with the FTB route and operational limits' },
            { req: 'OSO #05: designed considering system safety and reliability - from SAIL III; novel or complex designs must be assessed already at SAIL II (Table 14 footnote c)', ref: 'Annex E', oso: 5, mit: 'Use the FTB route (Annex E.3) or a simplified failure-mode analysis in the test plan' },
            { req: 'OSO #06: C3 link characteristics appropriate for the operation (from SAIL II)', ref: 'Annex E', oso: 6, mit: 'Demonstrate the link performance in the intended environment with recorded shakedown flights' },
            { req: 'OSO #07: conformity check of the UAS configuration (all SAIL, level rises with SAIL)', ref: 'Annex E', oso: 7, mit: 'Do the check yourself: configuration record, calibrated sensors and documented modifications' },
            { req: 'OSO #18: automatic protection of the flight envelope (from SAIL III)', ref: 'Annex E', oso: 18, mit: 'Restrict the envelope operationally (speed, height, wind limits) and monitor it during the flight test' },
            { req: 'OSO #23: environmental conditions for safe operations defined, measurable and adhered to (all SAIL)', ref: 'Annex E', oso: 23, mit: 'Set a conservative wind and temperature limit from the shakedown flights and stop outside it' },
            { req: 'OSO #24: UA designed and qualified for adverse environmental conditions, e.g. DO-160 (from SAIL III)', ref: 'Annex E', oso: 24, mit: 'Qualification test data, or conservative operational limits plus FTB hours agreed with the authority' }
          ] },
        { title: 'Containment and documentation',
          items: [
            { req: 'Containment design requirements met when applicable (geocaging route available per the European geocaging standard)', ref: 'Annex E E.4; EN 4709-005:2026', mit: 'Without geocaging: enlarged ground risk buffer, spotters at the boundaries and an automatic failsafe (hover or land)' },
            { req: 'Without full design documentation: FTB reliability route - 30/300/3,000/30,000 flight hours for SAIL I-IV (see the FTB page)', ref: 'Annex E section E.3' },
            { req: 'Evidence for each OSO compiled into the Comprehensive Safety Portfolio', ref: 'SORA Main Body Step 10', mit: 'Assemble incrementally: test logs, the conformity record and the OSO assessments are the portfolio' },
            { req: 'Military UAS: technical approval via MAA-NOR Form MUASTA, incl. the design verification report for Specific S2', ref: 'MAA-NOR Form MUASTA block 5.22', mit: 'Agree the evidence level with MAA-NOR early: the design verification report can build on the FTB hours and the test plan' }
          ] },
        { title: 'Drop function (no class marking)',
          items: [
            { req: 'No class marking or product standard covers a drop function - the design must be shown safe for the SAIL of the operation', ref: 'SORA Main Body Table 14 / Annex E' },
            { req: 'FTB reliability route for the design-related OSOs: 30/300/3,000/30,000 flight hours for SAIL I-IV at 95% confidence, when full design documentation is not available', ref: 'Annex E section E.3' },
            { req: 'FTB is not feasible above SAIL IV - then the drop mechanism needs full design documentation per an airworthiness design standard', ref: 'Annex E section E.3' },
            { req: 'The drop mechanism is part of the UAS configuration: cover it in the OSO #07 conformity check and the Comprehensive Safety Portfolio', ref: 'SORA Main Body Step 10 / Annex E', mit: 'Record the drop mechanism configuration and rehearse the drop sequence over a controlled area before the real test' }
          ] },
        { title: 'Swarm / multiple UA per pilot',
          items: [
            { req: 'A single UA failure must not cascade to the rest of the fleet: tested coordination and failsafe behaviour', ref: 'SORA Annex E (OSO #05, #18)', mit: 'Limit the swarm size for the first flights and rehearse one-UA-failure scenarios over a controlled area' },
            { req: 'Operational volume, containment and ground risk buffer must cover every UA of the swarm, and the cumulative ground risk must be assessed', ref: 'SORA Main Body Step 8 / Annex E E.4', mit: 'Start with two UA, enlarge the buffer per UA and brief every crew member on the cumulative risk picture' },
            { req: 'Enough remote pilots and observers for the number of UA, as defined in the authorisation', ref: 'SORA Annex E (OSO #10-#13)', mit: 'One pilot per UA for the first flights, or a reduced swarm size under direct observation' },
            { req: 'Automated coordination must keep the remote pilot able to intervene - an autonomous operation is one where the pilot cannot intervene (Art. 2(17))', ref: 'Reg. (EU) 2019/947 Art. 2(17)', mit: 'Use a mode where every UA can be taken over manually and brief the abort criteria' },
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
        for (var i = 0; i < sec.items.length; ++i) {
            var o = { req: sec.items[i].req, ref: sec.items[i].ref, s: s, i: i }
            if (sec.items[i].mit)
                o.mit = sec.items[i].mit
            if (sec.items[i].oso !== undefined)
                o.oso = sec.items[i].oso
            items.push(o)
        }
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
