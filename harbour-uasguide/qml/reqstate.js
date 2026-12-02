.pragma library

// Checklist state for the technical-requirements page (v0.2.13):
// which requirements the user has ticked, stored per verdict category
// and section/item index. Kept in memory for the whole app session,
// so the ticks survive leaving and reopening the page. Also builds the
// plain-text export of the checklist for the operator or manufacturer.

var CHECKED = {}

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

function clear(id) {
    for (var k in CHECKED) {
        if (k.indexOf(id + ':') === 0)
            delete CHECKED[k]
    }
}

function countChecked(entry) {
    var n = 0
    for (var s = 0; s < entry.sections.length; ++s)
        for (var i = 0; i < entry.sections[s].items.length; ++i)
            if (isChecked(entry.id, s, i))
                ++n
    return n
}

function countTotal(entry) {
    var n = 0
    for (var s = 0; s < entry.sections.length; ++s)
        n += entry.sections[s].items.length
    return n
}

// Plain-text export of the checklist with the current tick state,
// ready to email or save from the report page.
function exportText(entry) {
    var done = countChecked(entry)
    var total = countTotal(entry)
    var lines = []
    lines.push('UAS Guide - Technical requirements checklist')
    lines.push('Category: ' + entry.label)
    lines.push('Exported: ' + new Date().toISOString())
    lines.push('Documented: ' + done + ' of ' + total + ' requirements')
    lines.push('')
    for (var s = 0; s < entry.sections.length; ++s) {
        lines.push(entry.sections[s].title)
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            lines.push((isChecked(entry.id, s, i) ? '[x] ' : '[ ] ') +
                       it.req + '  (' + it.ref + ')')
        }
        lines.push('')
    }
    lines.push('Still to document:')
    var missing = 0
    for (var s2 = 0; s2 < entry.sections.length; ++s2) {
        for (var i2 = 0; i2 < entry.sections[s2].items.length; ++i2) {
            if (!isChecked(entry.id, s2, i2)) {
                ++missing
                lines.push(missing + '. ' + entry.sections[s2].items[i2].req +
                           '  (' + entry.sections[s2].items[i2].ref + ')')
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
