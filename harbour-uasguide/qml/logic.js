// Open category classification logic.
// Mirrors civil Open A1/A2/A3 (Regulation (EU) 2019/947 Art. 4) and the
// corresponding MIL-UAS-OPEN category (EDA Categorization Paper Part B Art. 4).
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
//   lowSpeed5ms: bool,      // can you fly in low-speed mode (<= 5 m/s)?
//   dropObjects: bool,     // dropping/disseminating any objects?
//   bvlos: bool
// }
// Returns { category: 'A1'|'A2'|'A3'|'none', sub: string, reasons: [string] }
function classify(answers) {
    var reasons = []
    var sub = massClass(answers.massGrams)

    // Absolute Open-category limits - any fail sends the operation to Specific (SORA).
    if (sub === 'none')
        reasons.push(qsTr('UA mass above 25 kg is outside the Open category'))
    if (answers.bvlos)
        reasons.push(qsTr('BVLOS operations are not permitted in the Open category'))
    if (!answers.maxHeightOk)
        reasons.push(qsTr('Operation requires more than 120 m (400 ft) AGL'))
    if (answers.dropObjects)
        reasons.push(qsTr('Dropping or disseminating objects requires the Specific category'))
    if (sub !== 'none' && answers.overAssemblies)
        reasons.push(qsTr('Flight over assemblies of people is never permitted in the Open category'))
    if (!answers.vlos)
        reasons.push(qsTr('Operation is not VLOS (an FPV observer does not count for this simplified check)'))

    if (reasons.length > 0)
        return { category: 'none', sub: sub, reasons: reasons }

    if (answers.maxSpeedMs > 19)
        reasons.push('Note: UA maximum speed above 19 m/s - check the UA class marking')

    // Determine best-fit subcategory.
    if (sub === 'A1-250g')
        return { category: 'A1', sub: sub,
                 reasons: ['May fly close to uninvolved persons, but never over assemblies of people'] }
    if (sub === 'A1')
        return { category: 'A1', sub: sub,
                 reasons: ['No overflight of uninvolved persons; keep away from assemblies'] }
    if (sub === 'A2') {
        if (answers.uninvolved30m)
            return { category: 'A2', sub: sub,
                     reasons: ['Keep 30 m lateral distance from uninvolved persons'] }
        if (answers.lowSpeed5ms)
            return { category: 'A2', sub: sub,
                     reasons: ['Low-speed mode (<= 5 m/s) allows 5 m from uninvolved persons'] }
        return { category: 'none', sub: sub,
                 reasons: ['Cannot keep the required distance from uninvolved persons for subcategory A2'] }
    }
    if (sub === 'A3') {
        if (answers.nearAssemblies150m)
            return { category: 'A3', sub: sub,
                     reasons: ['Fly at least 150 m from residential, commercial, industrial and recreational areas and assemblies'] }
        return { category: 'none', sub: sub,
                 reasons: ['Cannot keep 150 m from assemblies and built-up areas required by A3'] }
    }
    return { category: 'none', sub: sub, reasons: reasons }
}
