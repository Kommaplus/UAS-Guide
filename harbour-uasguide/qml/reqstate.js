.pragma library

// Checklist state for the technical-requirements page (v0.2.14):
// which requirements the user has ticked, stored per verdict category
// and the ORIGINAL section/item index, so the ticks survive both page
// changes and the relevance filter (which may drop sections). Kept in
// memory for the whole app session. Since v0.2.17 each item also
// carries an evidence text (what proves the item, or a reference to an
// appendix such as 'Bilag 3: vaegtlog'), and the export is a
// requirements-and-evidence table.

var CHECKED = {}
var EVIDENCE = {}

function key(id, secIdx, itemIdx) {
    return id + ':' + secIdx + ':' + itemIdx
}

function isChecked(id, secIdx, itemIdx) {
    return !!CHECKED[key(id, secIdx, itemIdx)]
}

function setChecked(id, secIdx, itemIdx, b) {
    if (b)
        CHECKED[key(id, secIdx, itemIdx)] = true
    else
        delete CHECKED[key(id, secIdx, itemIdx)]
}

// Evidence text per item: what document, measurement or appendix
// proves the requirement. Empty string when nothing entered.
function getEvidence(id, secIdx, itemIdx) {
    var t = EVIDENCE[key(id, secIdx, itemIdx)]
    return t === undefined ? '' : t
}

function setEvidence(id, secIdx, itemIdx, txt) {
    var t = txt === undefined || txt === null ? '' : String(txt).trim()
    var k = key(id, secIdx, itemIdx)
    if (t !== '')
        EVIDENCE[k] = t
    else
        delete EVIDENCE[k]
}

function clear(id) {
    for (var k in CHECKED) {
        if (k.indexOf(id + ':') === 0)
            delete CHECKED[k]
    }
    for (var e in EVIDENCE) {
        if (e.indexOf(id + ':') === 0)
            delete EVIDENCE[e]
    }
}

// Original indices of an item: the reqSections filter annotates every
// item with its original section/item index (s, i) so the tick state
// stays stable when sections are filtered out; raw entries fall back
// to the loop indices.
function origSec(it, s) {
    return it.s !== undefined ? it.s : s
}

function origItem(it, i) {
    return it.i !== undefined ? it.i : i
}

function countChecked(entry) {
    var n = 0
    for (var s = 0; s < entry.sections.length; ++s)
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            if (isChecked(entry.id, origSec(it, s), origItem(it, i)))
                ++n
        }
    return n
}

function countTotal(entry) {
    var n = 0
    for (var s = 0; s < entry.sections.length; ++s)
        n += entry.sections[s].items.length
    return n
}

// Plain-text export of the checklist as a requirements-and-evidence
// table, ready to email or paste into the application to the operator,
// manufacturer or authority. Evidence texts and appendix references
// entered per item appear in the table; unticked items are listed with
// their mitigation below. Only the sections the reqSections filter
// kept relevant appear in the export.
function exportText(entry) {
    var done = countChecked(entry)
    var total = countTotal(entry)
    var lines = []
    lines.push('UAS Guide - Requirements and evidence table')
    lines.push('Category: ' + entry.label)
    lines.push('Exported: ' + new Date().toISOString())
    lines.push('Documented: ' + done + ' of ' + total + ' requirements')
    lines.push('Status: Documented = manufacturer/owner documentation available; Missing = not documented (see the mitigations below).')
    lines.push('')
    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        lines.push(entry.sections[s].title)
        lines.push('| # | Requirement | Reference | Status | Evidence / appendix |')
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var checked = isChecked(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            lines.push('| ' + num + ' | ' + it.req + ' | ' + it.ref + ' | ' +
                       (checked ? 'Documented' : 'Missing') + ' | ' +
                       (ev !== '' ? ev : '-') + ' |')
        }
        lines.push('')
    }
    lines.push('Still to document:')
    var missing = 0
    for (var s2 = 0; s2 < entry.sections.length; ++s2) {
        for (var i2 = 0; i2 < entry.sections[s2].items.length; ++i2) {
            var it2 = entry.sections[s2].items[i2]
            if (!isChecked(entry.id, origSec(it2, s2), origItem(it2, s2))) {
                ++missing
                lines.push(missing + '. ' + it2.req + '  (' + it2.ref + ')')
                if (it2.mit)
                    lines.push('    Mitigation: ' + it2.mit)
            }
        }
    }
    if (missing === 0)
        lines.push('(none - all requirements documented)')
    lines.push('')
    lines.push(entry.intro)
    lines.push('Advisory only - the class requirements live in the Annex to Delegated ' +
               'Regulation (EU) 2019/945 and the operational rules in Regulation (EU) ' +
               '2019/947; the SORA references follow JARUS SORA 2.5 (2024).')
    return lines.join('\n')
}
