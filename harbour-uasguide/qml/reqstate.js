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

// Readable timestamp for exports: '2026-12-05 17:45 UTC'.
function exportStamp() {
    function p(n) { return (n < 10 ? '0' : '') + n }
    var d = new Date()
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) +
           ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ' UTC'
}

// Word-wrap at the given width; returns an array of lines.
function wrapText(t, width) {
    var words = String(t).split(' ')
    var lines = [], cur = ''
    for (var w = 0; w < words.length; ++w) {
        var cand = cur === '' ? words[w] : cur + ' ' + words[w]
        if (cand.length > width && cur !== '') {
            lines.push(cur)
            cur = words[w]
        } else {
            cur = cand
        }
    }
    if (cur !== '')
        lines.push(cur)
    return lines
}

// Plain-text export of the checklist, readable in any email client and
// text file regardless of font: one airy block per requirement with
// the fields on their own labelled lines, blank lines between the
// items, and long texts word-wrapped so the indentation survives
// every mail program. Only the sections the reqSections filter kept
// relevant appear.
function exportText(entry) {
    var done = countChecked(entry)
    var total = countTotal(entry)
    var lines = []
    lines.push('UAS GUIDE - REQUIREMENTS AND EVIDENCE')
    lines.push('Category: ' + entry.label)
    lines.push('Documented: ' + done + ' of ' + total + ' requirements')
    lines.push('Exported: ' + exportStamp())
    lines.push('')
    lines.push('Legend: DOCUMENTED = documentation available.')
    lines.push('        MISSING = not documented, with its mitigation.')
    lines.push('')
    var num = 0
    var missing = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        lines.push('--- ' + entry.sections[s].title + ' ---')
        lines.push('')
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var checked = isChecked(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            if (!checked)
                ++missing
            // Requirement text on the numbered line, wrapped to width
            var reqLines = wrapText(num + '. ' + it.req, 72)
            lines.push(reqLines[0])
            for (var r = 1; r < reqLines.length; ++r)
                lines.push('   ' + reqLines[r])
            lines.push('   Reference: ' + it.ref)
            lines.push('   Status: ' + (checked ? 'DOCUMENTED' : 'MISSING'))
            if (ev !== '') {
                var evLines = wrapText('Evidence: ' + ev, 68)
                lines.push('   ' + evLines[0])
                for (var e = 1; e < evLines.length; ++e)
                    lines.push('   ' + evLines[e])
            }
            if (!checked && it.mit) {
                var mitLines = wrapText('If not documented: ' + it.mit, 66)
                lines.push('   ' + mitLines[0])
                for (var m = 1; m < mitLines.length; ++m)
                    lines.push('   ' + mitLines[m])
            }
            lines.push('')
        }
    }
    if (missing === 0)
        lines.push('Summary: all ' + total + ' requirements documented.')
    else
        lines.push('Summary: ' + missing + ' of ' + total + ' requirements still missing (see the MISSING items).')
    lines.push('')
    var introLines = wrapText(entry.intro, 72)
    for (var t = 0; t < introLines.length; ++t)
        lines.push(introLines[t])
    lines.push('')
    var adv = 'Advisory only - the class requirements live in the Annex to Delegated ' +
              'Regulation (EU) 2019/945 and the operational rules in Regulation (EU) ' +
              '2019/947; the SORA references follow JARUS SORA 2.5 (2024).'
    var advLines = wrapText(adv, 72)
    for (var a = 0; a < advLines.length; ++a)
        lines.push(advLines[a])
    return lines.join('\n')
}

// Escape text for HTML output.
function escHtml(t) {
    return String(t === undefined || t === null ? '' : t)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Self-contained HTML export with a real styled table. Save as .html,
// open in a browser and copy the rendered table straight into an email
// or document - the formatting travels with it.
function exportHtml(entry) {
    var done = countChecked(entry)
    var total = countTotal(entry)
    var missing = total - done
    var h = []
    h.push('<!DOCTYPE html>')
    h.push('<html><head><meta charset="utf-8">')
    h.push('<title>UAS Guide - Requirements and evidence</title>')
    h.push('<style>')
    h.push('body{font-family:sans-serif;margin:24px;color:#222}')
    h.push('h1{font-size:20px;margin:0 0 4px}')
    h.push('.meta{color:#666;font-size:13px;margin:2px 0}')
    h.push('table{border-collapse:collapse;width:100%;margin-top:14px;font-size:14px}')
    h.push('th,td{border:1px solid #bbb;padding:6px 8px;text-align:left;vertical-align:top}')
    h.push('th{background:#eee}')
    h.push('.doc{color:#177c2a;font-weight:bold;white-space:nowrap}')
    h.push('.miss{color:#b3261e;font-weight:bold;white-space:nowrap}')
    h.push('.ev{color:#555;font-style:italic}')
    h.push('.mit{color:#555;font-size:12px}')
    h.push('</style></head><body>')
    h.push('<h1>UAS Guide - Requirements and evidence</h1>')
    h.push('<p class="meta">Category: ' + escHtml(entry.label) + '</p>')
    h.push('<p class="meta">Exported: ' + escHtml(exportStamp()) +
           ' - Documented: ' + done + ' of ' + total + ' requirements</p>')
    h.push('<p class="meta">Status: DOCUMENTED = documentation available; MISSING = not documented (with its mitigation)</p>')
    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        h.push('<h2 style="font-size:15px;margin:16px 0 4px">' + escHtml(entry.sections[s].title) + '</h2>')
        h.push('<table><tr><th>#</th><th>Status</th><th>Requirement</th><th>Reference</th><th>Evidence / appendix</th></tr>')
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var checked = isChecked(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            var reqHtml = escHtml(it.req)
            if (!checked && it.mit)
                reqHtml += '<br><span class="mit">If not documented: ' + escHtml(it.mit) + '</span>'
            h.push('<tr><td>' + num + '</td>' +
                   '<td class="' + (checked ? 'doc' : 'miss') + '">' + (checked ? 'DOCUMENTED' : 'MISSING') + '</td>' +
                   '<td>' + reqHtml + '</td>' +
                   '<td>' + escHtml(it.ref) + '</td>' +
                   '<td>' + (ev !== '' ? escHtml(ev) : '-') + '</td></tr>')
        }
        h.push('</table>')
    }
    if (missing === 0)
        h.push('<p class="meta">Missing: (none - all requirements documented)</p>')
    else
        h.push('<p class="meta">Missing: ' + missing + ' of ' + total + ' requirements (see the MISSING rows)</p>')
    h.push('<p class="meta" style="margin-top:14px">' + escHtml(entry.intro) + '</p>')
    h.push('<p class="meta">Advisory only - the class requirements live in the Annex to Delegated Regulation (EU) 2019/945 and the operational rules in Regulation (EU) 2019/947; the SORA references follow JARUS SORA 2.5 (2024).</p>')
    h.push('</body></html>')
    return h.join('\n')
}
