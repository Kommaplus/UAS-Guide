// Machine test of reqstate.js - the tick state and export builder
// for the technical-requirements checklist (v0.2.14), including the
// relevance filter from category.js reqSections.
// Run: node test-reqstate.js
load = function () {}
var fs = require('fs')
var _src = fs.readFileSync(__dirname + '/qml/reqstate.js', 'utf8')
eval(_src.replace('.pragma library', ''))
_src = fs.readFileSync(__dirname + '/qml/category.js', 'utf8')
eval(_src.replace('.pragma library', ''))

var pass = 0, fail = 0
function eq(name, got, want) {
    var g = JSON.stringify(got), w = JSON.stringify(want)
    if (g === w) { ++pass; console.log('PASS ' + name) }
    else { ++fail; console.log('FAIL ' + name + ': got ' + g + ' want ' + w) }
}
function has(name, hay, needle) {
    eq(name, hay.indexOf(needle) !== -1, true)
}
function lacks(name, hay, needle) {
    eq(name + ' (absent)', hay.indexOf(needle), -1)
}
// The display structure the page builds: the uaReq entry with its
// sections passed through the relevance filter for the entered data.
function disp(id, d) {
    var e = uaReq(id)
    return { id: e.id, label: e.label, intro: e.intro,
             sections: reqSections(e, d) }
}
function titles(e) {
    return e.sections.map(function (s) { return s.title })
}
function joined(e) {
    var t = []
    for (var i = 0; i < e.sections.length; ++i)
        for (var j = 0; j < e.sections[i].items.length; ++j)
            t.push(e.sections[i].items[j].req)
    return t.join(' ')
}

// --- tick state store ---
eq('unchecked by default', isChecked('A2', 0, 0), false)
setChecked('A2', 0, 0, true)
eq('roundtrip after set', isChecked('A2', 0, 0), true)
eq('state is keyed per category', isChecked('A3', 0, 0), false)
setChecked('A2', 0, 0, false)
eq('unset works', isChecked('A2', 0, 0), false)
setChecked('A2', 1, 2, true)
clear('A2')
eq('clear removes the entries of that category', isChecked('A2', 1, 2), false)

// --- counts on a filtered display (no filtering data: raw = display) ---
var a2 = disp('A2', null)
var total2 = countTotal(a2)
eq('total counts every item', total2 > 10, true)
eq('nothing documented initially', countChecked(a2), 0)
setChecked('A2', 0, 0, true)
setChecked('A2', 0, 1, true)
eq('counts two documented', countChecked(a2), 2)

// --- export with mixed ticks ---
var txt = exportText(a2)
has('export header', txt, 'UAS GUIDE - REQUIREMENTS AND EVIDENCE')
has('export category label', txt, 'Category: Open A2')
has('export timestamp', txt, 'Exported: 20')
has('export documented count', txt, 'Documented: 2 of ' + total2 + ' requirements')
has('legend line present', txt, 'Legend: DOCUMENTED = documentation available.')
has('legend line complied', txt, 'COMPLIED = met in practice, documentation still missing')
has('legend line not complied', txt, 'NOT COMPLIED = not met, with its mitigation.')
has('checked item marked DOCUMENTED', txt, 'Status: DOCUMENTED')
has('unchecked item marked NOT COMPLIED', txt, 'Status: NOT COMPLIED')
has('references on own line', txt, '   Reference: Annex Part 3')
has('section title in export', txt, '--- ' + a2.sections[0].title + ' ---')
has('three-part summary line', txt, 'Summary: 2 documented, 0 complied without documentation, ' + (total2 - 2) + ' not complied.')
has('blank line before the summary', txt, '\n\nSummary:')
has('readable UTC stamp', txt, ' UTC')
has('advisory footer in export', txt, 'Advisory only')
has('advisory footer cites 2019/945', txt, '2019/945')

// wrapping: long texts keep their indentation on the follow-up lines
eq('wrapText splits long lines', wrapText('aaaa bbbb cccc dddd', 8).length, 4)
eq('wrapText keeps short text on one line', wrapText('a b c', 40).length, 1)
eq('wrapText keeps every word', wrapText('aaaa bbbb cccc dddd', 8).join('|'), 'aaaa|bbbb|cccc|dddd')
has('mitigation lines indented in export', txt, '\n   If not complied: ')

// --- evidence store (v0.2.17) ---
eq('evidence empty by default', getEvidence('A2', 0, 0), '')
setEvidence('A2', 0, 0, 'Bilag 3: weight log')
eq('evidence roundtrip', getEvidence('A2', 0, 0), 'Bilag 3: weight log')
eq('evidence keyed per category', getEvidence('A3', 0, 0), '')
setEvidence('A2', 0, 0, '   ')
eq('blank evidence clears the entry', getEvidence('A2', 0, 0), '')
setEvidence('A2', 1, 2, 'DoC from manufacturer')
clear('A2')
eq('clear removes evidence too', getEvidence('A2', 1, 2), '')
setEvidence('A2', 0, 0, 'Bilag 3: weight log')
var txEv = exportText(a2)
has('evidence appears in the export', txEv, 'Evidence: Bilag 3: weight log')
has('evidence row still counts missing until ticked', txEv, 'Status: NOT COMPLIED')
setChecked('A2', 0, 0, true)
var txEv2 = exportText(a2)
has('ticked evidence row shows DOCUMENTED', txEv2, 'Status: DOCUMENTED')
has('ticked evidence still exported', txEv2, 'Evidence: Bilag 3: weight log')
clear('A2')

// --- PDF export (v0.2.23): a real styled table readable everywhere ---
var a2h = disp('A2', null)
setChecked('A2', 0, 0, true)
setEvidence('A2', 0, 0, 'Bilag 3: weight log')
var hx = exportPdf(a2h)
has('pdf header', hx, '%PDF-1.4')
has('pdf catalog object', hx, '/Type /Catalog')
has('pdf pages tree', hx, '/Type /Pages')
has('pdf font objects', hx, '/BaseFont /Helvetica')
has('pdf bold font', hx, '/Helvetica-Bold')
has('pdf page object', hx, '/Type /Page')
has('pdf a4 media box', hx, '/MediaBox [0 0 595 842]')
has('pdf status cell documented', hx, 'DOCUMENTED')
has('pdf status cell not complied', hx, 'NOT COMPLIED')
has('pdf documented uses green', hx, '0.25 0.75 0.35 rg')
has('pdf not complied uses red', hx, '0.95 0.32 0.29 rg')
has('pdf category', hx, 'Category: Open A2')
has('pdf evidence included', hx, 'Bilag 3:')
has('pdf evidence included part 2', hx, 'weight log')
has('pdf mitigation included', hx, 'If not complied: ')
has('pdf summary line', hx, 'Summary: ')
has('pdf advisory footer', hx, 'Advisory only')
has('pdf xref table', hx, 'xref')
has('pdf trailer', hx, 'trailer')
has('pdf eof marker', hx, '%%EOF')
lacks('pdf has no raw html', hx, '<table>')
lacks('pdf has no raw rtf', hx, '\\rtf1')
// xref offsets must point at the object they describe
function xrefOk(doc) {
    var xr = doc.indexOf('xref\n0 ')
    var count = parseInt(doc.substring(xr + 6), 10)
    var pos = doc.indexOf('\n', xr + 5) + 1
    var off0 = parseInt(doc.substring(pos, pos + 10), 10)
    var ok = off0 === 0
    for (var i = 1; i < count; ++i) {
        var line = doc.substring(pos + i * 20, pos + i * 20 + 20)
        var off = parseInt(line, 10)
        var want = i + ' 0 obj'
        if (doc.substring(off, off + want.length) !== want)
            ok = false
    }
    return ok
}
eq('pdf xref offsets point at their objects', xrefOk(hx), true)
// startxref must point at the xref table
var sx = parseInt(hx.substring(hx.indexOf('startxref\n') + 10), 10)
eq('pdf startxref points at xref', hx.substring(sx, sx + 4), 'xref')
// content stream lengths must match the /Length value
function lenOk(doc) {
    var ok = true
    var re = /<< \/Length (\d+) >>\nstream\n/g
    var m
    while ((m = re.exec(doc)) !== null) {
        var start = m.index + m[0].length
        var want = parseInt(m[1], 10)
        var end = doc.indexOf('\nendstream', start)
        if (end - start + 1 !== want)
            ok = false
    }
    return ok
}
eq('pdf content lengths are exact', lenOk(hx), true)
// escaping: PDF literal strings and Danish letters
has('pdf escapes parentheses', escPdf('a (b) c'), 'a \\(b\\) c')
has('pdf escapes backslash', escPdf('a\\b'), 'a\\\\b')
has('pdf writes ae as octal', escPdf('vægtlog'), 'v\\346gtlog')
has('pdf writes oe as octal', escPdf('ø'), '\\370')
has('pdf writes aa as octal', escPdf('å'), '\\345')
has('pdf writes capital ae as octal', escPdf('Æ'), '\\306')
has('pdf maps en dash to cp1252', escPdf('–'), '\\226')
has('pdf keeps plain ascii', escPdf('OK 123'), 'OK 123')
has('pdf wrap hard-splits long words', pdfWrap('abcdefabcdefabcdef', 6).join('|'), 'abcdef|abcdef|abcdef')
setEvidence('A2', 0, 0, 'måling (vægt) på 2 kg')
var hxDk = exportPdf(a2h)
has('pdf escapes danish evidence', hxDk, 'm\\345ling \\(v\\346gt\\)')
has('pdf escapes danish evidence line 2', hxDk, 'p\\345 2 kg')
setEvidence('A2', 0, 0, 'Bilag 3: weight log')
clear('A2')

// --- appendix list (v0.2.24): evidence collected as a list after the table ---
var a2a = disp('A2', null)
eq('appendix list empty without evidence', evidenceList(a2a).length, 0)
setEvidence('A2', 0, 0, 'Bilag 3: weight log')
setEvidence('A2', 0, 1, 'Bilag 3: weight log')
setEvidence('A2', 1, 0, 'Flight log 12 nov 2026')
var appList = evidenceList(a2a)
eq('appendix list dedupes identical evidence', appList.length, 2)
eq('appendix merged post lists both requirements', appList[0].nums, [1, 2])
eq('appendix keeps global numbering across sections', appList[1].nums, [3])
var txApp = exportText(a2a)
has('txt appendix header', txApp, 'Appendices / evidence referenced:')
has('txt appendix entry', txApp, 'Bilag 3: weight log (requirements 1, 2)')
has('txt appendix entry 2', txApp, 'Flight log 12 nov 2026 (requirement 3)')
eq('txt appendix sits after the summary', txApp.indexOf('Appendices / evidence referenced:') > txApp.indexOf('Summary: '), true)
var hxApp = exportPdf(a2a)
has('pdf appendix heading', hxApp, 'Appendices / evidence referenced')
has('pdf appendix entry', hxApp, 'Bilag 3: weight log \\(requirements 1, 2\\)')
has('pdf appendix entry 2', hxApp, 'Flight log 12 nov 2026 \\(requirement 3\\)')
eq('pdf appendix sits after the summary', hxApp.indexOf('Appendices / evidence referenced') > hxApp.indexOf('Summary: '), true)
setEvidence('A2', 0, 0, 'v\u00e6gtlog 2,4 kg')
setEvidence('A2', 0, 1, '')
setEvidence('A2', 1, 0, '')
has('pdf appendix escapes danish evidence', exportPdf(a2a), 'v\\346gtlog 2,4 kg \\(requirement 1\\)')
has('txt appendix keeps danish evidence', exportText(a2a), 'v\u00e6gtlog 2,4 kg (requirement 1)')
clear('A2')
eq('appendix list empty again after clear', evidenceList(disp('A2', null)).length, 0)

// --- swarm filter: the section appears only for swarm operations ---
var soraN = disp('SORA', { swarm: false })
var swarmText = 'Swarm / multiple UA per pilot'
eq('no swarm: section absent', titles(soraN).indexOf(swarmText), -1)
eq('no swarm: two sections', soraN.sections.length, 2)
var soraY = disp('SORA', { swarm: true })
has('swarm: section present', titles(soraY).join('|'), swarmText)
eq('swarm: three sections', soraY.sections.length, 3)
var txN = exportText(soraN)
var txY = exportText(soraY)
lacks('no-swarm export hides the swarm section', txN, 'Swarm')
lacks('no-swarm export hides its items', txN, 'cascade')
has('swarm export shows the swarm section', txY, 'Swarm')
has('swarm export shows its items', txY, 'cascade')

// --- drop function filter: the Annex E.3 FTB section only when dropping is selected ---
var soraD = disp('SORA', { dropObjects: true })
has('drop on: section present', titles(soraD).join('|'), 'Drop function')
has('drop export shows the drop design requirement', exportText(soraD), 'covers a drop function')
var soraNoD = disp('SORA', { dropObjects: false })
lacks('drop off: section absent', titles(soraNoD).join('|'), 'Drop function')
lacks('drop-off export hides the drop design requirement', exportText(soraNoD), 'covers a drop function')

// --- A1 filter: only the class matching the entered mass ---
var a1light = disp('A1', { massKg: 0.2 })
has('0.2 kg keeps C0', titles(a1light).join('|'), 'Class C0')
lacks('0.2 kg hides C1', titles(a1light).join('|'), 'Class C1')
var a1heavy = disp('A1', { massKg: 0.5 })
has('0.5 kg keeps C1', titles(a1heavy).join('|'), 'Class C1')
lacks('0.5 kg hides C0', titles(a1heavy).join('|'), 'Class C0')
var a1both = disp('A1', { massKg: null })
has('no mass keeps C0', titles(a1both).join('|'), 'Class C0')
has('no mass keeps C1', titles(a1both).join('|'), 'Class C1')
eq('filtered A1 keeps original indices (s)', a1heavy.sections[0].items[0].s, 1)
eq('filtered A1 keeps original indices (i)', a1heavy.sections[0].items[0].i, 0)
eq('manufacturer declaration section survives', a1heavy.sections[1].items[0].s, 2)
lacks('0.5 kg export hides the C0 follow-me item', exportText(a1heavy), 'follow-me')
has('0.5 kg export shows a C1 item', exportText(a1heavy), 'MTOM under 900 g')
// ticks made on the light UA keep working on the heavy display (same original keys)
setChecked('A1', 1, 0, true)
has('tick under the C1 section still counted', exportText(a1heavy), 'Status: DOCUMENTED')
lacks('filtered-out section not counted as missing', exportText(a1heavy), 'follow-me')
clear('A1')

// --- A3 filter: privately built only while the class is unknown ---
var a3marked = disp('A3', { classMarked: true })
lacks('class marked hides privately built', titles(a3marked).join('|'), 'Privately built')
var a3plain = disp('A3', { classMarked: false })
has('class unknown keeps privately built', titles(a3plain).join('|'), 'Privately built')
var a3null = disp('A3', null)
has('no data keeps privately built', titles(a3null).join('|'), 'Privately built')

// --- STS route filter: C5/C6 class checklist vs the PDRA route ---
var sts5 = disp('STS01', { classIdx: 6, classC5: true })
has('C5 selected keeps the FTS section', titles(sts5).join('|'), 'Flight termination')
lacks('C5 selected hides the PDRA route', titles(sts5).join('|'), 'PDRA')
var stsp = disp('STS01', { classIdx: 1, classC5: false })
eq('no C5: only the PDRA section', stsp.sections.length, 1)
has('no C5: PDRA section shown', titles(stsp).join('|'), 'PDRA-S01')
has('no C5 export mentions the authorisation', exportText(stsp), 'operational authorisation')
lacks('no C5 export hides the class items', exportText(stsp), 'Flight termination')
var sts6 = disp('STS02', { classIdx: 7, classC6: true })
lacks('C6 selected hides the PDRA route', titles(sts6).join('|'), 'PDRA')
has('C6 selected keeps the containment section', titles(sts6).join('|'), 'Containment')
var stsq = disp('STS02', { classIdx: 2, classC6: false })
eq('no C6: only the PDRA section', stsq.sections.length, 1)
has('no C6: PDRA section shown', titles(stsq).join('|'), 'PDRA-S02')

// --- A3 C3/C4 filter ---
var a3c3 = disp('A3', { classIdx: 4, classMarked: true })
has('C3 selected keeps the C3 section', titles(a3c3).join('|'), 'Class C3')
lacks('C3 selected hides the C4 section', titles(a3c3).join('|'), 'Class C4')
lacks('C3 selected hides privately built', titles(a3c3).join('|'), 'Privately built')
var a3c4 = disp('A3', { classIdx: 5, classMarked: true })
has('C4 selected keeps the C4 section', titles(a3c4).join('|'), 'Class C4')
lacks('C4 selected hides the C3 section', titles(a3c4).join('|'), 'Class C3')

// --- mitigation hints follow unticked items into the export ---
clear('A2')
var a2m = disp('A2', null)
var tm = exportText(a2m)
has('export lists mitigations for missing items', tm, 'If not complied: ')
has('A2 mass mitigation present while unticked', tm, 'above 4 kg')
setChecked('A2', 0, 0, true) // MTOM under 4 kg
var tm2 = exportText(a2m)
lacks('ticked item drops its mitigation', tm2, 'above 4 kg')
has('other mitigations remain', tm2, 'If not complied: ')
clear('A2')

// --- three statuses (v0.2.30): documented / complied / not complied ---
clear('A2')
var a23 = disp('A2', null)
var t23 = countTotal(a23)
eq('status defaults to missing', statusOf('A2', 0, 0), 'missing')
eq('cycle missing -> ok', cycleStatus('A2', 0, 0), 'ok')
eq('statusOf after first tap', statusOf('A2', 0, 0), 'ok')
eq('cycle ok -> doc', cycleStatus('A2', 0, 0), 'doc')
eq('isChecked follows the doc state', isChecked('A2', 0, 0), true)
eq('cycle doc -> missing', cycleStatus('A2', 0, 0), 'missing')
eq('complied counts once', (function () {
    cycleStatus('A2', 0, 0)   // missing -> ok
    return countOk(a23)
})(), 1)
eq('complied does not count as documented', countChecked(a23), 0)
var tx3 = exportText(a23)
has('complied item marked', tx3, 'Status: COMPLIED')
has('complied needs documentation line', tx3, 'Still needed: documentation proving this')
has('summary counts all three', tx3, 'Summary: 0 documented, 1 complied without documentation, ' + (t23 - 1) + ' not complied.')
var hxOk = exportPdf(a23)
has('pdf status cell complied', hxOk, 'COMPLIED')
has('pdf complied uses amber', hxOk, '0.82 0.56 0.04 rg')
has('pdf complied needs documentation', hxOk, 'Documentation still needed')
has('pdf three-part summary while ok', hxOk, 'Summary: 0 documented, 1 complied without documentation, ' + (t23 - 1) + ' not complied.')
var nOkM = tx3.split('If not complied: ').length - 1
setStatus('A2', 0, 0, 'missing')
var tx3m = exportText(a23)
eq('complied item shows one mitigation fewer',
   tx3m.split('If not complied: ').length - 1 - nOkM, 1)
eq('setStatus replaces cleanly', (function () {
    setStatus('A2', 0, 0, 'doc')
    return statusOf('A2', 0, 0)
})(), 'doc')
eq('doc clears the ok store', countOk(a23), 0)
var hx3 = exportPdf(a23)
has('pdf documented still green', hx3, '0.25 0.75 0.35 rg')
has('pdf three-part summary after doc', hx3, 'Summary: 1 documented, 0 complied without documentation, ' + (t23 - 1) + ' not complied.')
clear('A2')
eq('clear removes the ok entries too', statusOf('A2', 0, 0), 'missing')

// --- fully documented export of a filtered list ---
var a1full = disp('A1', { massKg: 0.2 })
for (var s = 0; s < a1full.sections.length; ++s)
    for (var i = 0; i < a1full.sections[s].items.length; ++i)
        setChecked('A1', a1full.sections[s].items[i].s, a1full.sections[s].items[i].i, true)
var txt2 = exportText(a1full)
has('all documented count', txt2, 'Documented: ' + countTotal(a1full) + ' of ' + countTotal(a1full) + ' requirements')
has('none missing message', txt2, 'Summary: all ')
lacks('full-tick export hides filtered-out C1 items', txt2, '81 dB(A)')
clear('A1')

// --- the UNKNOWN entry exports without crashing ---
var unk = disp('UNKNOWN', null)
var txt3 = exportText(unk)
eq('unknown export runs', txt3.length > 0, true)
has('unknown has zero total', txt3, '0 of 0 requirements')

// ---- per-drone checklists (v0.2.31) ----
// Drone tests use their own fake id 'D1' and fresh drone names, so the
// shared-store tests above are untouched.
eq('drone name defaults to shared', droneName(), '')
setDrone('Alpha')
eq('setDrone stores the name', droneName(), 'Alpha')
eq('fresh drone starts missing', statusOf('D1', 0, 0), 'missing')
setStatus('D1', 0, 0, 'doc')
setEvidence('D1', 0, 0, 'Alpha log')
setDrone('')
eq('shared store untouched by drone', statusOf('D1', 0, 0), 'missing')
eq('shared evidence untouched', getEvidence('D1', 0, 0), '')
setDrone('Alpha')
eq('drone keeps its answers', statusOf('D1', 0, 0), 'doc')
eq('drone keeps its evidence', getEvidence('D1', 0, 0), 'Alpha log')
eq('cycle inside the drone store', cycleStatus('D1', 1, 0), 'ok')
eq('cycled into ok', statusOf('D1', 1, 0), 'ok')
setDrone('')
eq('cycle did not touch shared', statusOf('D1', 1, 0), 'missing')

// JSON roundtrip through what storage.js would save and reload.
setDrone('Alpha')
var djs = droneJson()
eq('drone json has the three maps', JSON.parse(djs),
   { checked: { 'D1:0:0': true }, ok: { 'D1:1:0': true },
     evidence: { 'D1:0:0': 'Alpha log' } })
setDrone('Beta')
eq('second drone is fresh too', statusOf('D1', 0, 0), 'missing')
loadDrone('Alpha', djs)
eq('loadDrone selects the drone', droneName(), 'Alpha')
eq('loadDrone restores status', statusOf('D1', 0, 0), 'doc')
eq('loadDrone restores evidence', getEvidence('D1', 0, 0), 'Alpha log')
loadDrone('Bad', 'this is not json')
eq('bad json gives empty store', statusOf('D1', 0, 0), 'missing')
eq('bad json still selects the drone', droneName(), 'Bad')

// clear() only touches the active drone's store.
setDrone('Alpha')
setStatus('D1', 5, 5, 'doc')
setEvidence('D1', 5, 5, 'alpha note')
setDrone('Beta')
setStatus('D1', 5, 5, 'ok')
setDrone('Alpha')
clear('D1')
eq('clear works inside drone store', statusOf('D1', 5, 5), 'missing')
eq('clear removed drone evidence too', getEvidence('D1', 5, 5), '')
setDrone('Beta')
eq('clear left the other drone alone', statusOf('D1', 5, 5), 'ok')

// forgetDrone drops the in-memory copy of a removed drone.
forgetDrone('Alpha')
setDrone('')
eq('forget keeps shared usable', statusOf('D1', 1, 0), 'missing')
setDrone('Alpha')
eq('forgotten drone starts fresh', statusOf('D1', 0, 0), 'missing')

// The export header names the active drone, nothing when shared.
var djEntry = { id: 'X9', label: 'Test cat', intro: '',
    sections: [{ title: 'S', items: [{ req: 'r', ref: 'x', s: 0, i: 0 }] }] }
setStatus('X9', 0, 0, 'doc')
setEvidence('X9', 0, 0, 'alpha dox')
has('text export names the drone', exportText(djEntry), 'Drone: Alpha')
has('pdf export names the drone', exportPdf(djEntry), 'Drone: Alpha')
setDrone('')
lacks('no drone line when shared', exportText(djEntry), 'Drone: Alpha')
lacks('no drone line in pdf when shared', exportPdf(djEntry), 'Drone: Alpha')

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
