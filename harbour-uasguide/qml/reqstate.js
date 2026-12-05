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

// Escape text for RTF output: backslash and braces are RTF control
// characters, characters above 127 become \'hh (cp1252) or \uN?.
function escRtf(t) {
    var s = String(t === undefined || t === null ? '' : t)
    var out = ''
    for (var i = 0; i < s.length; ++i) {
        var c = s.charCodeAt(i)
        if (c === 92 || c === 123 || c === 125)
            out += '\\' + s.charAt(i)
        else if (c < 128)
            out += s.charAt(i)
        else if (c <= 255)
            out += "\\'" + (c < 16 ? '0' : '') + c.toString(16)
        else
            out += '\\u' + (c > 32767 ? c - 65536 : c) + '?'
    }
    return out
}

// RTF table export. Save as .rtf, open directly in Word or LibreOffice:
// the file opens as a finished, styled table ready to attach or paste
// into an email or document - no browser detour needed.
function exportRtf(entry) {
    var done = countChecked(entry)
    var total = countTotal(entry)
    var missing = total - done
    var o = []
    // Colour table: 1 = green (documented), 2 = red (missing),
    // 3 = grey (mitigation text)
    o.push('{\\rtf1\\ansi\\ansicpg1252\\deff0')
    o.push('{\\fonttbl{\\f0\\fswiss\\fcharset0 Arial;}}')
    o.push('{\\colortbl;\\red63\\green185\\blue80;\\red248\\green81\\blue73;\\red85\\green85\\blue85;}')
    o.push('\\viewkind4\\uc1\\pard\\f0\\fs28\\b UAS GUIDE - REQUIREMENTS AND EVIDENCE\\b0\\fs20\\par')
    o.push('Category: ' + escRtf(entry.label) + '\\par')
    o.push('Documented: ' + done + ' of ' + total + ' requirements\\par')
    o.push('Exported: ' + escRtf(exportStamp()) + '\\par')
    o.push('Legend: DOCUMENTED = documentation available; MISSING = not documented, with its mitigation.\\par')
    o.push('\\par')
    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        o.push('\\fs22\\b ' + escRtf(entry.sections[s].title) + '\\b0\\fs20\\par')
        // Column widths in twips: # / Status / Requirement / Reference / Evidence
        var rowdef = '\\trowd\\trgaph60\\cellx500\\cellx2400\\cellx8000\\cellx9600\\cellx10000'
        o.push(rowdef)
        o.push('\\b #\\b0\\cell\\b Status\\b0\\cell\\b Requirement\\b0\\cell\\b Reference\\b0\\cell\\b Evidence / appendix\\b0\\cell\\row')
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var checked = isChecked(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            var reqRtf = escRtf(it.req)
            if (!checked && it.mit)
                reqRtf += '\\line\\fs16\\cf3 If not documented: ' + escRtf(it.mit) + '\\fs20\\cf0'
            o.push(rowdef)
            o.push(num + '\\cell' +
                   (checked ? '\\cf1\\b DOCUMENTED\\b0\\cf0' : '\\cf2\\b MISSING\\b0\\cf0') + '\\cell' +
                   reqRtf + '\\cell' +
                   escRtf(it.ref) + '\\cell' +
                   (ev !== '' ? escRtf(ev) : '-') + '\\cell\\row')
        }
        o.push('\\pard\\par')
    }
    if (missing === 0)
        o.push('Summary: all ' + total + ' requirements documented.\\par')
    else
        o.push('Summary: ' + missing + ' of ' + total + ' requirements still missing (see the MISSING rows).\\par')
    o.push('\\par' + escRtf(entry.intro) + '\\par')
    o.push('\\parAdvisory only - the class requirements live in the Annex to Delegated Regulation (EU) 2019/945 and the operational rules in Regulation (EU) 2019/947; the SORA references follow JARUS SORA 2.5 (2024).\\par')
    o.push('}')
    return o.join('\r\n')
}
