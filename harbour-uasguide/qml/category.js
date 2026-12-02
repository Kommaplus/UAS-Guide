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

    rows.push({ id: 'SORA', label: rowLabel('SORA'), status: 'fallback',
                reasons: ['Always available as the fallback: operational authorisation based on the SORA risk assessment'],
                changes: [] })

    return { verdict: verdict, rows: rows, missing: missingData(d) }
}
