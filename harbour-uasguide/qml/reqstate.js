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

// Escape text for the flat ODS spreadsheet: XML entities only,
// Danish letters pass straight through as UTF-8.
function escXml(t) {
    var s = String(t === undefined || t === null ? '' : t)
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

// Flat ODS spreadsheet export (.fods): a single XML file, no zip, so the
// app can write it as plain text. Opens directly in Euro-Office or
// LibreOffice as a real spreadsheet: editable cells, colored status and
// sortable columns - ready for Nextcloud, the PC or an email attachment.
function exportOds(entry) {
    var done = countChecked(entry)
    var total = countTotal(entry)
    var missing = total - done
    var o = []
    o.push('<?xml version="1.0" encoding="UTF-8"?>')
    o.push('<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">')
    var BORDER = 'fo:border="0.5pt solid #999999" fo:wrap-option="wrap"'
    o.push('<office:automatic-styles>')
    o.push('<style:style style:name="cTitle" style:family="table-cell"><style:text-properties fo:font-size="14pt" fo:font-weight="bold"/></style:style>')
    o.push('<style:style style:name="cMeta" style:family="table-cell"/>')
    o.push('<style:style style:name="cHdr" style:family="table-cell"><style:table-cell-properties fo:background-color="#e0e0e0" ' + BORDER + '/><style:text-properties fo:font-weight="bold"/></style:style>')
    o.push('<style:style style:name="cNum" style:family="table-cell"><style:table-cell-properties ' + BORDER + '/></style:style>')
    o.push('<style:style style:name="cTxt" style:family="table-cell"><style:table-cell-properties ' + BORDER + '/></style:style>')
    o.push('<style:style style:name="cDoc" style:family="table-cell"><style:table-cell-properties ' + BORDER + '/><style:text-properties fo:color="#3fb950" fo:font-weight="bold"/></style:style>')
    o.push('<style:style style:name="cMiss" style:family="table-cell"><style:table-cell-properties ' + BORDER + '/><style:text-properties fo:color="#f85149" fo:font-weight="bold"/></style:style>')
    o.push('<style:style style:name="cMit" style:family="table-cell"><style:table-cell-properties ' + BORDER + '/><style:text-properties fo:color="#555555"/></style:style>')
    o.push('<style:style style:name="cEv" style:family="table-cell"><style:table-cell-properties ' + BORDER + '/><style:text-properties fo:color="#555555" fo:font-style="italic"/></style:style>')
    var widths = ['1.2cm', '3.5cm', '2.2cm', '9cm', '4cm', '4cm', '6cm']
    for (var w = 0; w < widths.length; ++w)
        o.push('<style:style style:name="co' + (w + 1) + '" style:family="table-column"><style:column-properties style:column-width="' + widths[w] + '"/></style:style>')
    o.push('</office:automatic-styles>')
    o.push('<office:body>')
    o.push('<office:spreadsheet>')
    o.push('<table:table table:name="Requirements">')
    for (var c = 0; c < widths.length; ++c)
        o.push('<table:table-column table:style-name="co' + (c + 1) + '"/>')

    function metaRow(style, s) {
        o.push('<table:table-row><table:table-cell office:value-type="string" table:style-name="' +
               style + '"><text:p>' + escXml(s) + '</text:p></table:table-cell></table:table-row>')
    }
    function cell(style, s) {
        return '<table:table-cell office:value-type="string" table:style-name="' + style +
               '"><text:p>' + escXml(s) + '</text:p></table:table-cell>'
    }
    function numCell(n) {
        return '<table:table-cell office:value-type="float" office:value="' + n +
               '" table:style-name="cNum"><text:p>' + n + '</text:p></table:table-cell>'
    }

    metaRow('cTitle', 'UAS Guide - Requirements and evidence')
    metaRow('cMeta', 'Category: ' + entry.label)
    metaRow('cMeta', 'Documented: ' + done + ' of ' + total + ' requirements')
    metaRow('cMeta', 'Exported: ' + exportStamp())
    metaRow('cMeta', 'Legend: DOCUMENTED = documentation available; MISSING = not documented, with its suggested mitigation.')
    if (missing === 0)
        metaRow('cMeta', 'Summary: all ' + total + ' requirements documented.')
    else
        metaRow('cMeta', 'Summary: ' + missing + ' of ' + total + ' requirements still missing (see the MISSING rows).')
    metaRow('cMeta', entry.intro)
    metaRow('cMeta', 'Advisory only - the class requirements live in the Annex to Delegated Regulation (EU) 2019/945 and the operational rules in Regulation (EU) 2019/947; the SORA references follow JARUS SORA 2.5 (2024).')
    o.push('<table:table-row><table:table-cell/></table:table-row>')
    o.push('<table:table-row>' +
           cell('cHdr', '#') + cell('cHdr', 'Section') + cell('cHdr', 'Status') +
           cell('cHdr', 'Requirement') + cell('cHdr', 'Reference') +
           cell('cHdr', 'Evidence / appendix') +
           cell('cHdr', 'Suggested mitigation if not documented') +
           '</table:table-row>')
    var num = 0
    for (var s = 0; s < entry.sections.length; ++s) {
        for (var i = 0; i < entry.sections[s].items.length; ++i) {
            var it = entry.sections[s].items[i]
            var sec = origSec(it, s), item = origItem(it, i)
            ++num
            var checked = isChecked(entry.id, sec, item)
            var ev = getEvidence(entry.id, sec, item)
            o.push('<table:table-row>' +
                   numCell(num) +
                   cell('cTxt', entry.sections[s].title) +
                   cell(checked ? 'cDoc' : 'cMiss', checked ? 'DOCUMENTED' : 'MISSING') +
                   cell('cTxt', it.req) +
                   cell('cTxt', it.ref) +
                   cell('cEv', ev) +
                   cell('cMit', (!checked && it.mit) ? it.mit : '') +
                   '</table:table-row>')
        }
    }
    o.push('</table:table>')
    o.push('</office:spreadsheet>')
    o.push('</office:body>')
    o.push('</office:document>')
    return o.join('\n')
}
