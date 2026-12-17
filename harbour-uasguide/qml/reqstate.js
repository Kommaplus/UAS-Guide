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
// Third state (v0.2.30): met in practice but not documented yet. Keeps
// practice and paperwork apart - a very different conversation with the
// authority than a requirement that is not met.
var OK = {}

// Per-drone checklists (v0.2.31): answers can be kept for one specific
// drone in the fleet instead of mixed together. DRONE is the name of
// the drone the checklist is currently for ('' = no specific drone,
// the shared maps above). DRONE_STATE holds one { checked, ok,
// evidence } map-set per drone, keyed 'verdictId:section:item' like the
// shared maps, so a drone keeps its answers under every verdict it has
// been assessed with. Persisting to disk lives in storage.js (SQLite);
// this file stays free of QML imports so it can be tested in node.
var DRONE = ''
var DRONE_STATE = {}

// Select which drone the checklist is for ('' = no specific drone).
// Does not copy any answers; loading them is loadDrone().
function setDrone(name) {
    DRONE = (name === undefined || name === null) ? '' : String(name)
}

function droneName() {
    return DRONE
}

// The map-set the status/evidence functions act on: the shared maps
// when no drone is selected, otherwise this drone's map-set (created
// empty on first use).
function cur() {
    if (DRONE === '')
        return { checked: CHECKED, ok: OK, evidence: EVIDENCE }
    if (!DRONE_STATE[DRONE])
        DRONE_STATE[DRONE] = { checked: {}, ok: {}, evidence: {} }
    return DRONE_STATE[DRONE]
}

// Replace the active drone's answers with JSON saved earlier
// (storage.js hands it in). Malformed JSON quietly gives an empty set.
function loadDrone(name, json) {
    var st = { checked: {}, ok: {}, evidence: {} }
    try {
        var o = JSON.parse(json)
        if (o && typeof o === 'object') {
            if (o.checked && typeof o.checked === 'object')
                st.checked = o.checked
            if (o.ok && typeof o.ok === 'object')
                st.ok = o.ok
            if (o.evidence && typeof o.evidence === 'object')
                st.evidence = o.evidence
        }
    } catch (e) {}
    setDrone(name)
    DRONE_STATE[DRONE] = st
}

// Drop the in-memory state of a removed drone (storage.js has already
// deleted its row). Switching away from it is the caller's job.
function forgetDrone(name) {
    var n = (name === undefined || name === null) ? '' : String(name)
    if (DRONE_STATE[n] !== undefined)
        delete DRONE_STATE[n]
}

// Serialize the active drone's answers for storage.js to save.
function droneJson() {
    return JSON.stringify(cur())
}

function key(id, secIdx, itemIdx) {
    return id + ':' + secIdx + ':' + itemIdx
}

// Status of one requirement: 'doc' (documentation available),
// 'ok' (complied, documentation still missing) or 'missing' (not complied).
function statusOf(id, secIdx, itemIdx) {
    var k = key(id, secIdx, itemIdx)
    var c = cur()
    if (c.checked[k])
        return 'doc'
    if (c.ok[k])
        return 'ok'
    return 'missing'
}

function setStatus(id, secIdx, itemIdx, st) {
    var k = key(id, secIdx, itemIdx)
    var c = cur()
    if (st === 'doc')
        c.checked[k] = true
    else
        delete c.checked[k]
    if (st === 'ok')
        c.ok[k] = true
    else
        delete c.ok[k]
}

// The status button on the requirements page cycles: missing -> ok -> doc.
function cycleStatus(id, secIdx, itemIdx) {
    var st = statusOf(id, secIdx, itemIdx)
    var next = st === 'missing' ? 'ok' : (st === 'ok' ? 'doc' : 'missing')
    setStatus(id, secIdx, itemIdx, next)
    return next
}

function isChecked(id, secIdx, itemIdx) {
    return statusOf(id, secIdx, itemIdx) === 'doc'
}

function setChecked(id, secIdx, itemIdx, b) {
    setStatus(id, secIdx, itemIdx, b ? 'doc' : 'missing')
}

// Evidence text per item: what document, measurement or appendix
// proves the requirement. Empty string when nothing entered.
function getEvidence(id, secIdx, itemIdx) {
    var t = cur().evidence[key(id, secIdx, itemIdx)]
    return t === undefined ? '' : t
}

function setEvidence(id, secIdx, itemIdx, txt) {
    var t = txt === undefined || txt === null ? '' : String(txt).trim()
    var k = key(id, secIdx, itemIdx)
    var c = cur()
    if (t !== '')
        c.evidence[k] = t
    else
        delete c.evidence[k]
}

function clear(id) {
    var c = cur()
    for (var k in c.checked) {
        if (k.indexOf(id + ':') === 0)
            delete c.checked[k]
    }
    for (var o in c.ok) {
        if (o.indexOf(id + ':') === 0)
            delete c.ok[o]
    }
    for (var e in c.evidence) {
        if (e.indexOf(id + ':') === 0)
            delete c.evidence[e]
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

// Requirements met in practice but without documentation (v0.2.30).
function countOk(entry) {
    var n = 0
    for (var s = 0; s < entry.sections.length; ++s)
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            if (statusOf(entry.id, origSec(it, s), origItem(it, i)) === 'ok')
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

// Collect the evidence entries as an ordered, de-duplicated list with
// the requirement numbers that reference each one. Items without
// evidence are skipped; identical evidence texts merge into one post
// listing every requirement they document.
function evidenceList(entry) {
    var list = []
    var byText = {}
    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var ev = getEvidence(entry.id, sec, item)
            if (ev === '')
                continue
            if (byText[ev] === undefined) {
                byText[ev] = list.length
                list.push({ text: ev, nums: [] })
            }
            list[byText[ev]].nums.push(num)
        }
    }
    return list
}

// Plain-text export of the checklist, readable in any email client and
// text file regardless of font: one airy block per requirement with
// the fields on their own labelled lines, blank lines between the
// items, and long texts word-wrapped so the indentation survives
// every mail program. Only the sections the reqSections filter kept
// relevant appear.
function exportText(entry) {
    var done = countChecked(entry)
    var okc = countOk(entry)
    var total = countTotal(entry)
    var notc = total - done - okc
    var lines = []
    lines.push('UAS GUIDE - REQUIREMENTS AND EVIDENCE')
    lines.push('Category: ' + entry.label)
    if (droneName() !== '')
        lines.push('Drone: ' + droneName())
    lines.push('Documented: ' + done + ' of ' + total + ' requirements')
    lines.push('Exported: ' + exportStamp())
    lines.push('')
    lines.push('Legend: DOCUMENTED = documentation available.')
    lines.push('        COMPLIED = met in practice, documentation still missing (find it).')
    lines.push('        NOT COMPLIED = not met, with its mitigation.')
    lines.push('')
    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        lines.push('--- ' + entry.sections[s].title + ' ---')
        lines.push('')
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var st = statusOf(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            // Requirement text on the numbered line, wrapped to width
            var reqLines = wrapText(num + '. ' + it.req, 72)
            lines.push(reqLines[0])
            for (var r = 1; r < reqLines.length; ++r)
                lines.push('   ' + reqLines[r])
            lines.push('   Reference: ' + it.ref)
            lines.push('   Status: ' + (st === 'doc' ? 'DOCUMENTED'
                                   : st === 'ok' ? 'COMPLIED' : 'NOT COMPLIED'))
            if (st === 'ok') {
                var needLines = wrapText('Still needed: documentation proving this - a measurement, test record or appendix.', 66)
                lines.push('   ' + needLines[0])
                for (var n1 = 1; n1 < needLines.length; ++n1)
                    lines.push('   ' + needLines[n1])
            }
            if (ev !== '') {
                var evLines = wrapText('Evidence: ' + ev, 68)
                lines.push('   ' + evLines[0])
                for (var e = 1; e < evLines.length; ++e)
                    lines.push('   ' + evLines[e])
            }
            if (st === 'missing' && it.mit) {
                var mitLines = wrapText('If not complied: ' + it.mit, 66)
                lines.push('   ' + mitLines[0])
                for (var m = 1; m < mitLines.length; ++m)
                    lines.push('   ' + mitLines[m])
            }
            lines.push('')
        }
    }
    if (okc === 0 && notc === 0)
        lines.push('Summary: all ' + total + ' requirements documented.')
    else
        lines.push('Summary: ' + done + ' documented, ' + okc +
                   ' complied without documentation, ' + notc + ' not complied.')
    lines.push('')
    var appList = evidenceList(entry)
    if (appList.length > 0) {
        lines.push('Appendices / evidence referenced:')
        for (var ap = 0; ap < appList.length; ++ap) {
            var numsTxt = appList[ap].nums.join(', ')
            var refTxt = appList[ap].nums.length === 1
                ? '(requirement ' + numsTxt + ')'
                : '(requirements ' + numsTxt + ')'
            var apLines = wrapText((ap + 1) + '. ' + appList[ap].text + ' ' + refTxt, 66)
            lines.push('   ' + apLines[0])
            for (var al = 1; al < apLines.length; ++al)
                lines.push('   ' + apLines[al])
        }
        lines.push('')
    }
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

// Escape text for PDF literal strings: parentheses and backslash get a
// backslash, tab/newline become spaces, Danish letters and common
// punctuation become cp1252 octal escapes, anything else a question mark.
// The result is pure ASCII, so the file byte length equals the string
// length and the PDF cross-reference table stays correct.
function escPdf(t) {
    var s = String(t === undefined || t === null ? '' : t)
    var map = { 8211: '\\226', 8212: '\\227', 8216: '\\221', 8217: '\\222',
                8220: '\\223', 8221: '\\224', 8226: '\\225', 8230: '\\205', 8364: '\\200' }
    var out = ''
    for (var i = 0; i < s.length; ++i) {
        var c = s.charCodeAt(i)
        if (c === 40 || c === 41 || c === 92)
            out += '\\' + s.charAt(i)
        else if (c >= 32 && c < 127)
            out += s.charAt(i)
        else if (c === 9 || c === 10 || c === 13)
            out += ' '
        else if (map[c] !== undefined)
            out += map[c]
        else if (c > 32 && c < 256) {
            var oct = c.toString(8)
            while (oct.length < 3)
                oct = '0' + oct
            out += '\\' + oct
        }
        else
            out += '?'
    }
    return out
}

// Wrap text for a PDF table cell: word wrap, then hard-split any word
// that is still longer than the cell width so nothing overflows.
function pdfWrap(t, maxChars) {
    var wrapped = wrapText(String(t), maxChars)
    var lines = []
    for (var i = 0; i < wrapped.length; ++i) {
        var l = wrapped[i]
        while (l.length > maxChars) {
            lines.push(l.slice(0, maxChars))
            l = l.slice(maxChars)
        }
        lines.push(l)
    }
    return lines
}

// PDF table export (A4, Helvetica). Save as .pdf, open anywhere: on the
// phone, on the PC, in Nextcloud, in any email app - it always shows as
// a finished, styled table with colored status, no special program needed.
function exportPdf(entry) {
    var done = countChecked(entry)
    var okc = countOk(entry)
    var total = countTotal(entry)
    var notc = total - done - okc
    var M = 40, W = 595, H = 842
    // Column x positions: # / Status / Requirement / Reference / Evidence.
    // The Status column is 84 pt wide: bold 9 pt "DOCUMENTED" measures
    // 64.5 pt and "NOT COMPLIED" 71.9 pt in Helvetica-Bold, so both end
    // well before the cell border even if the viewer substitutes a wider
    // font.
    var colX = [M, 58, 142, 402, 482, 555]
    var GREEN = '0.25 0.75 0.35', RED = '0.95 0.32 0.29', AMBER = '0.82 0.56 0.04'
    var GREY = '0.4 0.4 0.4', DARK = '0 0 0'
    var pages = [], cur = '', y = 0

    function drawText(x, baseY, fs, font, col, s) {
        cur += 'BT /' + font + ' ' + fs + ' Tf ' + col + ' rg ' +
               '1 0 0 1 ' + x + ' ' + baseY + ' Tm (' + escPdf(s) + ') Tj ET\n'
    }

    function borders(top, h) {
        var bot = top - h
        cur += '0.75 w\n0.55 0.55 0.55 RG\n'
        cur += colX[0] + ' ' + bot + ' ' + (W - 2 * M) + ' ' + h + ' re S\n'
        for (var c = 1; c < 5; ++c)
            cur += colX[c] + ' ' + bot + ' m ' + colX[c] + ' ' + top + ' l S\n'
    }

    function startPage() {
        cur = ''
        y = H - M - 10
    }

    function endPage() {
        pages.push(cur)
    }

    // A cell holds pre-wrapped lines: [ [text, fs, font, color], ... ]
    function tableRow(cells, bgFill) {
        var maxLines = 0
        for (var c = 0; c < 5; ++c)
            if (cells[c].length > maxLines)
                maxLines = cells[c].length
        var h = Math.max(22, maxLines * 11 + 8)
        if (y - h < M + 26) {
            endPage()
            startPage()
            tableHeader()
        }
        if (bgFill !== '') {
            var bot = y - h
            cur += '0.93 0.93 0.93 rg ' + colX[0] + ' ' + bot + ' ' +
                   (W - 2 * M) + ' ' + h + ' re f\n'
        }
        borders(y, h)
        for (var cc = 0; cc < 5; ++cc) {
            for (var l = 0; l < cells[cc].length; ++l) {
                var ln = cells[cc][l]
                drawText(colX[cc] + 4, y - 4 - ln[1] - l * 11,
                         ln[1], ln[2], ln[3], ln[0])
            }
        }
        y -= h + 3
    }

    function wrapCell(t, cw, fs) {
        var lines = pdfWrap(t, Math.floor((cw - 8) / (fs * 0.52)))
        var out = []
        for (var i = 0; i < lines.length; ++i)
            out.push([lines[i], fs, 'F1', DARK])
        return out
    }

    function tableHeader() {
        var labels = ['#', 'Status', 'Requirement', 'Reference', 'Evidence / appendix']
        var cells = []
        var maxLines = 0
        for (var c = 0; c < 5; ++c) {
            var ls = pdfWrap(labels[c], Math.floor((colX[c + 1] - colX[c] - 8) / (9 * 0.58)))
            if (ls.length > maxLines)
                maxLines = ls.length
            var cell = []
            for (var i = 0; i < ls.length; ++i)
                cell.push([ls[i], 9, 'F2', DARK])
            cells.push(cell)
        }
        var h = Math.max(20, maxLines * 11 + 8)
        var bot = y - h
        cur += '0.93 0.93 0.93 rg ' + colX[0] + ' ' + bot + ' ' +
               (W - 2 * M) + ' ' + h + ' re f\n'
        borders(y, h)
        for (var cc = 0; cc < 5; ++cc)
            for (var l = 0; l < cells[cc].length; ++l)
                drawText(colX[cc] + 4, y - 4 - 9 - l * 11, 9, 'F2', DARK, cells[cc][l][0])
        y -= h + 3
    }

    function flowLine(s, fs, font, col) {
        if (y - 12 < M + 26) {
            endPage()
            startPage()
        }
        drawText(M, y - fs, fs, font, col, s)
        y -= 12
    }

    // ---- page 1: title and meta block ----
    startPage()
    drawText(M, y - 15, 15, 'F2', DARK, 'UAS GUIDE - REQUIREMENTS AND EVIDENCE')
    y -= 28
    flowLine('Category: ' + entry.label, 9, 'F1', DARK)
    if (droneName() !== '')
        flowLine('Drone: ' + droneName(), 9, 'F1', DARK)
    flowLine('Documented: ' + done + ' of ' + total + ' requirements', 9, 'F1', DARK)
    flowLine('Complied without documentation: ' + okc + ' requirements', 9, 'F1', DARK)
    flowLine('Exported: ' + exportStamp(), 9, 'F1', DARK)
    flowLine('Legend: DOCUMENTED = documentation available; COMPLIED = met in practice, documentation still missing;', 9, 'F1', DARK)
    flowLine('NOT COMPLIED = not met, with its mitigation.', 9, 'F1', DARK)
    y -= 8

    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        if (y - 30 < M + 26) {
            endPage()
            startPage()
        }
        drawText(M, y - 11, 11, 'F2', DARK, entry.sections[s].title)
        y -= 16
        tableHeader()
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var st = statusOf(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            var reqCell = wrapCell(it.req, colX[3] - colX[2], 9)
            if (st === 'missing' && it.mit) {
                var mitLines = pdfWrap('If not complied: ' + it.mit,
                                       Math.floor((colX[3] - colX[2] - 12) / (8 * 0.52)))
                for (var ml = 0; ml < mitLines.length; ++ml)
                    reqCell.push([mitLines[ml], 8, 'F1', GREY])
            }
            if (st === 'ok') {
                var needLines = pdfWrap('Documentation still needed: measurement, test record or appendix.',
                                        Math.floor((colX[3] - colX[2] - 12) / (8 * 0.52)))
                for (var nl = 0; nl < needLines.length; ++nl)
                    reqCell.push([needLines[nl], 8, 'F1', GREY])
            }
            var cells = [
                [[String(num), 9, 'F1', DARK]],
                [[st === 'doc' ? 'DOCUMENTED' : st === 'ok' ? 'COMPLIED' : 'NOT COMPLIED',
                   9, 'F2', st === 'doc' ? GREEN : st === 'ok' ? AMBER : RED]],
                reqCell,
                wrapCell(it.ref, colX[4] - colX[3], 8),
                ev !== '' ? wrapCell(ev, colX[5] - colX[4], 8) : [['-', 8, 'F3', GREY]]
            ]
            if (ev !== '') {
                for (var e2 = 0; e2 < cells[4].length; ++e2) {
                    cells[4][e2][2] = 'F3'
                    cells[4][e2][3] = GREY
                }
            }
            tableRow(cells, '', false)
        }
        y -= 6
    }

    if (okc === 0 && notc === 0)
        flowLine('Summary: all ' + total + ' requirements documented.', 9, 'F2', DARK)
    else
        flowLine('Summary: ' + done + ' documented, ' + okc +
                 ' complied without documentation, ' + notc + ' not complied.', 9, 'F2', DARK)

    // ---- appendix list: every evidence entry collected after the table ----
    var appList = evidenceList(entry)
    if (appList.length > 0) {
        y -= 8
        if (y - 30 < M + 26) {
            endPage()
            startPage()
        }
        drawText(M, y - 11, 11, 'F2', DARK, 'Appendices / evidence referenced')
        y -= 16
        for (var ap = 0; ap < appList.length; ++ap) {
            var numsTxt = appList[ap].nums.join(', ')
            var refTxt = appList[ap].nums.length === 1
                ? '(requirement ' + numsTxt + ')'
                : '(requirements ' + numsTxt + ')'
            var apLines = pdfWrap((ap + 1) + '. ' + appList[ap].text + ' ' + refTxt,
                                  Math.floor(515 / 4.68))
            for (var al = 0; al < apLines.length; ++al)
                flowLine(apLines[al], 9, 'F1', DARK)
        }
    }

    y -= 4
    var introLines = pdfWrap(entry.intro, Math.floor(515 / 4.68))
    for (var t2 = 0; t2 < introLines.length; ++t2)
        flowLine(introLines[t2], 9, 'F1', DARK)
    y -= 4
    var adv = 'Advisory only - the class requirements live in the Annex to Delegated ' +
              'Regulation (EU) 2019/945 and the operational rules in Regulation (EU) ' +
              '2019/947; the SORA references follow JARUS SORA 2.5 (2024).'
    var advLines = pdfWrap(adv, Math.floor(515 / 4.16))
    for (var a = 0; a < advLines.length; ++a)
        flowLine(advLines[a], 8, 'F1', GREY)
    endPage()

    // ---- assemble the PDF objects ----
    var n = pages.length
    for (var p = 0; p < n; ++p) {
        var pn = 'Page ' + (p + 1) + ' of ' + n
        pages[p] += 'BT /F1 7 Tf 0.45 0.45 0.45 rg 1 0 0 1 ' + M + ' 26 Tm ' +
                    '(UAS Guide export - advisory guidance only) Tj ET\n'
        pages[p] += 'BT /F1 7 Tf 0.45 0.45 0.45 rg 1 0 0 1 ' +
                    (W - M - pn.length * 3.64) + ' 26 Tm (' + escPdf(pn) + ') Tj ET\n'
    }
    var out = '%PDF-1.4\n'
    var offs = []
    function addObj(id, body) {
        offs[id] = out.length
        out += id + ' 0 obj\n' + body + '\nendobj\n'
    }
    var kids = []
    for (var k = 0; k < n; ++k)
        kids.push((6 + 2 * k) + ' 0 R')
    addObj(1, '<< /Type /Catalog /Pages 2 0 R >>')
    addObj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>')
    addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
    addObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>')
    for (var q = 0; q < n; ++q) {
        var pageId = 6 + 2 * q, contId = pageId + 1
        addObj(pageId, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ' +
                       '/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> ' +
                       '/Contents ' + contId + ' 0 R >>')
        addObj(contId, '<< /Length ' + (pages[q].length + 1) + ' >>\nstream\n' +
                       pages[q] + '\nendstream')
    }
    var maxId = 5 + 2 * n
    var xrefPos = out.length
    out += 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n'
    for (var id = 1; id <= maxId; ++id) {
        var o = String(offs[id])
        while (o.length < 10)
            o = '0' + o
        out += o + ' 00000 n \n'
    }
    out += 'trailer\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R >>\n'
    out += 'startxref\n' + xrefPos + '\n%%EOF'
    return out
}

// PDF export of a plain-text report (A4, Helvetica): title in bold
// 15 pt, body 10 pt, wrapped lines, page numbers in the footer. Same
// object structure as exportPdf; escPdf keeps the file pure ASCII so
// the xref table stays correct. Used by ReportPage for the text
// exports (assessment, SORA application, FTB result).
function exportTextPdf(title, text) {
    var M = 40, W = 595, H = 842
    var DARK = '0 0 0', GREY = '0.4 0.4 0.4'
    var chars = Math.floor((W - 2 * M) / (10 * 0.52))   // ~99 chars pr. linje
    var pages = [], cur = '', y = 0

    function drawText(x, baseY, fs, font, col, s) {
        cur += 'BT /' + font + ' ' + fs + ' Tf ' + col + ' rg ' +
               '1 0 0 1 ' + x + ' ' + baseY + ' Tm (' + escPdf(s) + ') Tj ET\n'
    }
    function startPage() { cur = ''; y = H - M - 10 }
    function endPage() { pages.push(cur) }
    function flowLine(s, fs, font, col) {
        if (y - 12 < M + 26) {
            endPage()
            startPage()
        }
        drawText(M, y - fs, fs, font, col, s)
        y -= fs + 3.5
    }

    startPage()
    drawText(M, y - 15, 15, 'F2', DARK, String(title === undefined || title === '' ? 'UAS GUIDE' : title))
    y -= 26
    var lines = String(text === undefined || text === null ? '' : text).split('\n')
    for (var i = 0; i < lines.length; ++i) {
        var wrapped = pdfWrap(lines[i], chars)
        for (var j = 0; j < wrapped.length; ++j)
            flowLine(wrapped[j], 10, 'F1', DARK)
    }
    endPage()

    // ---- footer + assemble: same structure as exportPdf ----
    var n = pages.length
    for (var p = 0; p < n; ++p) {
        var pn = 'Page ' + (p + 1) + ' of ' + n
        pages[p] += 'BT /F1 7 Tf 0.45 0.45 0.45 rg 1 0 0 1 ' + M + ' 26 Tm ' +
                    '(UAS Guide export - advisory guidance only) Tj ET\n'
        pages[p] += 'BT /F1 7 Tf 0.45 0.45 0.45 rg 1 0 0 1 ' +
                    (W - M - pn.length * 3.64) + ' 26 Tm (' + escPdf(pn) + ') Tj ET\n'
    }
    var out = '%PDF-1.4\n'
    var offs = []
    function addObj(id, body) {
        offs[id] = out.length
        out += id + ' 0 obj\n' + body + '\nendobj\n'
    }
    var kids = []
    for (var k = 0; k < n; ++k)
        kids.push((6 + 2 * k) + ' 0 R')
    addObj(1, '<< /Type /Catalog /Pages 2 0 R >>')
    addObj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>')
    addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
    addObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>')
    for (var q = 0; q < n; ++q) {
        var pageId = 6 + 2 * q, contId = pageId + 1
        addObj(pageId, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ' +
                       '/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> ' +
                       '/Contents ' + contId + ' 0 R >>')
        addObj(contId, '<< /Length ' + (pages[q].length + 1) + ' >>\nstream\n' +
                       pages[q] + '\nendstream')
    }
    var maxId = 5 + 2 * n
    var xrefPos = out.length
    out += 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n'
    for (var id = 1; id <= maxId; ++id) {
        var o = String(offs[id])
        while (o.length < 10)
            o = '0' + o
        out += o + ' 00000 n \n'
    }
    out += 'trailer\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R >>\n'
    out += 'startxref\n' + xrefPos + '\n%%EOF'
    return out
}

// Standalone HTML export of a plain-text report: one styled page that
// opens in any browser (PC, Nextcloud, phone), the title as heading
// and one paragraph per line so the line structure is preserved.
function exportHtml(title, text) {
    function escHtml(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    }
    var t = String(title === undefined || title === '' ? 'UAS Guide' : title)
    var lines = String(text === undefined || text === null ? '' : text).split('\n')
    var body = ''
    for (var i = 0; i < lines.length; ++i)
        body += '  <p>' + (lines[i].length ? escHtml(lines[i]) : '&nbsp;') + '</p>\n'
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
           '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
           '<title>' + escHtml(t) + '</title>\n<style>\n' +
           'body { font-family: system-ui, sans-serif; max-width: 46rem; margin: 2rem auto; padding: 0 1rem; color: #1c1c1c; line-height: 1.5; }\n' +
           'h1 { font-size: 1.2rem; }\n' +
           'p { margin: 0 0 .55rem; white-space: pre-wrap; }\n' +
           '</style>\n</head>\n<body>\n' +
           '  <h1>' + escHtml(t) + '</h1>\n' + body +
           '  <p style="color:#777; font-size:.8rem; margin-top:2rem">Generated by UAS Guide - advisory guidance only.</p>\n' +
           '</body>\n</html>'
}
