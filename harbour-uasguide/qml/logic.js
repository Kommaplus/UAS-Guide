// Open category classification logic.
// Mirrors civil Open A1/A2/A3 (Regulation (EU) 2019/947, Annex Part A:
// UAS.OPEN.020 / UAS.OPEN.030 / UAS.OPEN.040) and the corresponding
// MIL-UAS-OPEN category (EDA Categorization Paper Part B Art. 4).
// Pure functions only - no Qt imports - so this file can be reused/tested easily.

.pragma library

// Returns the highest permitted subcategory given mass in grams.
// 'none' means the operation cannot fit in the Open category by mass alone.
function massClass(massGrams) {
    if (massGrams < 250)    return 'A1-250g'
    if (massGrams < 900)    return 'A1'
    if (massGrams <= 4000)  return 'A2'
    if (massGrams <= 25000) return 'A3'
    return 'none'
}

// Full classification. answers = {
//   massGrams: int, maxSpeedMs: number, vlos: bool, maxHeightOk: bool,
//   overAssemblies: bool, nearAssemblies150m: bool, // can you stay 150m away?
//   uninvolved30m: bool,   // can you keep 30m lateral from uninvolved persons?
//   lowSpeed5ms: bool,     // can you fly in the C2 low-speed mode (<= 3 m/s)?
//   dropObjects: bool,     // dropping/disseminating any objects?
//   bvlos: bool
// }
// Returns { category: 'A1'|'A2'|'A3'|'none', sub: string, reasons: [string] }
function classify(answers) {
    var reasons = []
    var sub = massClass(answers.massGrams)

    // Absolute Open-category limits - any fail sends the operation to Specific (SORA).
    if (sub === 'none')
        reasons.push('UA mass above 25 kg is outside the Open category')
    if (answers.bvlos)
        reasons.push('BVLOS operations are not permitted in the Open category')
    if (!answers.maxHeightOk)
        reasons.push('Operation requires more than 120 m (400 ft) AGL')
    if (answers.dropObjects)
        reasons.push('Dropping or disseminating objects requires the Specific category')
    if (sub !== 'none' && answers.overAssemblies)
        reasons.push('Flight over assemblies of people is never permitted in the Open category')
    if (!answers.vlos)
        reasons.push('Operation is not VLOS (an FPV observer does not count for this simplified check)')

    if (reasons.length > 0)
        return { category: 'none', sub: sub, reasons: reasons }

    // Speed sanity note: C-class UAs are limited around 19 m/s.
    if (answers.maxSpeedMs > 19)
        reasons.push('Note: UA maximum speed above 19 m/s - it cannot be C0/C1/C2 class marked (those classes are limited to 19 m/s). Check if it is C3/C4 - then only A3 applies.')

    // Determine best-fit subcategory. A2-failure falls through to A3,
    // because A3 permits UA up to 25 kg and has no 30 m person rule
    // (only the 150 m distance to residential/commercial/industrial/recreational
    // areas, UAS.OPEN.040(2); assemblies are banned separately by Art. 4(1)(c)).
    if (sub === 'A1-250g')
        return { category: 'A1', sub: sub,
                 reasons: ['May fly close to uninvolved persons, but never over assemblies of people']
                         .concat(reasons) }
    if (sub === 'A1')
        return { category: 'A1', sub: sub,
                 reasons: ['No overflight of uninvolved persons; keep away from assemblies']
                         .concat(reasons) }
    if (sub === 'A2') {
        if (answers.uninvolved30m)
            return { category: 'A2', sub: sub,
                     reasons: ['Keep 30 m lateral distance from uninvolved persons']
                             .concat(reasons) }
        if (answers.lowSpeed5ms)
            return { category: 'A2', sub: sub,
                     reasons: ['Low-speed mode (<= 3 m/s) allows 5 m from uninvolved persons']
                             .concat(reasons) }
        // A2 distance cannot be met - try A3 conditions instead.
        if (answers.nearAssemblies150m)
            return { category: 'A3', sub: 'A3-fallback',
                     reasons: ['A2 is not possible, because you have not confirmed you can keep 30 m (or 5 m in low-speed mode) from uninvolved persons',
                               'A3 conditions apply: fly at least 150 m from residential, commercial, industrial and recreational areas, where no uninvolved persons are expected within range - and never overfly assemblies of people (Art. 4(1)(c))']
                             .concat(reasons) }
        return { category: 'none', sub: sub,
                 reasons: ['You have not confirmed you can keep 30 m (or 5 m in low-speed mode) from uninvolved persons, so A2 is not possible',
                           'A3 is not possible either, because you have not confirmed you can stay 150 m from residential, commercial, industrial and recreational areas']
                         .concat(reasons) }
    }
    if (sub === 'A3') {
        if (answers.nearAssemblies150m)
            return { category: 'A3', sub: sub,
                     reasons: ['Fly at least 150 m from residential, commercial, industrial and recreational areas, where no uninvolved persons are expected within range']
                             .concat(reasons) }
        return { category: 'none', sub: sub,
                 reasons: ['You have not confirmed you can stay 150 m from residential, commercial, industrial and recreational areas, as required by A3']
                         .concat(reasons) }
    }
    return { category: 'none', sub: sub, reasons: reasons }
}


// -- Specific category: standard scenarios (STS) og PDRA --
// STS-01: VLOS over a controlled ground area (populated environment allowed),
//         C5 UA, ground speed max 5 m/s (Reg. (EU) 2019/947 Appendix 1,
//         UAS.STS-01.010-.040; declared per Art. 5).
// STS-02: BVLOS over a controlled ground area in a sparsely populated
//         environment, C6 UA, max 1 km from the pilot (2 km with airspace
//         observers) (UAS.STS-02.010-.050).
// PDRA-S01/S02 (EASA): same operations without the C5/C6 class label,
//         via an operational authorisation instead of a declaration.
function stsCheck(answers) {
    var mass = answers.massGrams || 0
    if (mass > 25000)
        return { scenario: null,
                 reasons: ['UA mass above 25 kg is outside both STS-01 and STS-02 - full SORA operational authorisation needed'] }

    // STS-01 / PDRA-S01
    var r01 = []
    if (!answers.vlos) r01.push('STS-01 requires VLOS throughout the operation')
    if (answers.bvlos) r01.push('STS-01 requires VLOS throughout the operation - the operation requires BVLOS (worst case), so STS-01/PDRA-S01 does not apply')
    if (!answers.maxHeightOk) r01.push('STS-01 requires max height 120 m')
    if ((answers.maxSpeedMs || 0) > 5) r01.push('STS-01 requires ground speed max 5 m/s for an untethered UA')
    if (!answers.controlledArea) r01.push('STS-01 requires flight over a controlled ground area (only involved persons)')
    var ok01 = r01.length === 0
    if (ok01 && answers.classC5)
        return { scenario: 'STS-01',
                 reasons: ['Fits STS-01: VLOS over a controlled ground area on a C5 UA - Specific category via declaration (Art. 5)'] }
    if (ok01)
        return { scenario: 'PDRA-S01',
                 reasons: ['Fits PDRA-S01: same operation as STS-01 without the C5 class label - Specific category via operational authorisation (not a declaration)'] }

    // STS-02 / PDRA-S02
    var r02 = []
    if (!answers.maxHeightOk) r02.push('STS-02 requires max height 120 m')
    if (!answers.controlledArea) r02.push('STS-02 requires a controlled ground area')
    if (!answers.sparselyPopulated) r02.push('STS-02 requires a sparsely populated environment')
    if (!answers.within1km) r02.push('STS-02 requires max 1 km from the remote pilot (2 km with airspace observers)')
    var ok02 = r02.length === 0
    if (ok02 && answers.classC6)
        return { scenario: 'STS-02',
                 reasons: ['Fits STS-02: BVLOS over a controlled ground area in a sparsely populated environment on a C6 UA - Specific category via declaration (Art. 5)'] }
    if (ok02)
        return { scenario: 'PDRA-S02',
                 reasons: ['Fits PDRA-S02: same operation as STS-02 without the C6 class label - Specific category via operational authorisation (not a declaration)'] }

    // Ingen af scenarierne passer - forklar hvilke krav der mangler
    var reasons = r01.slice()
    if (ok01 && !answers.classC5)
        reasons = ['All STS-01 conditions met except the C5 class marking - PDRA-S01 covers this (authorisation instead of declaration)',
                   'Tick "UA is C5 class-marked" only if the UA actually bears the label']
    reasons = reasons.concat(r02)
    if (ok02 && !answers.classC6)
        reasons.push('All STS-02 conditions met except the C6 class marking - PDRA-S02 covers this')
    return { scenario: null, reasons: reasons }
}
