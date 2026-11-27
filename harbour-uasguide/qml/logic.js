// Open category classification logic.
// Mirrors civil Open A1/A2/A3 (Regulation (EU) 2019/947, Annex Part A:
// UAS.open.020 / UAS.open.030 / UAS.open.040) and the corresponding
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
//   lowSpeed5ms: bool,     // can you fly in low-speed mode (<= 5 m/s)?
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
        reasons.push('Note: UA maximum speed above 19 m/s - check the UA class marking')

    // Determine best-fit subcategory. A2-failure falls through to A3,
    // because A3 permits UA up to 25 kg and has no 30 m person rule
    // (only the 150 m distance to areas and assemblies, UAS.open.040).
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
                     reasons: ['Low-speed mode (<= 5 m/s) allows 5 m from uninvolved persons']
                             .concat(reasons) }
        // A2 distance cannot be met - try A3 conditions instead.
        if (answers.nearAssemblies150m)
            return { category: 'A3', sub: 'A3-fallback',
                     reasons: ['A2 is not possible, because you have not confirmed you can keep 30 m (or 5 m in low-speed mode) from uninvolved persons',
                               'A3 conditions apply: fly at least 150 m from residential, commercial, industrial and recreational areas and assemblies, where no uninvolved persons are expected within range']
                             .concat(reasons) }
        return { category: 'none', sub: sub,
                 reasons: ['You have not confirmed you can keep 30 m (or 5 m in low-speed mode) from uninvolved persons, so A2 is not possible',
                           'A3 is not possible either, because you have not confirmed you can stay 150 m from assemblies and built-up areas']
                         .concat(reasons) }
    }
    if (sub === 'A3') {
        if (answers.nearAssemblies150m)
            return { category: 'A3', sub: sub,
                     reasons: ['Fly at least 150 m from residential, commercial, industrial and recreational areas and assemblies, where no uninvolved persons are expected within range']
                             .concat(reasons) }
        return { category: 'none', sub: sub,
                 reasons: ['You have not confirmed you can stay 150 m from assemblies and built-up areas, as required by A3']
                         .concat(reasons) }
    }
    return { category: 'none', sub: sub, reasons: reasons }
}
