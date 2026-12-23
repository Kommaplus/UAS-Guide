/* Node tests for the OSO SAIL-relevance feature and the complete FTB OSO
 * coverage (17 Annex E OSOs, three routes):
 * sora.js (osoLevelAt, osoRelevanceText, osoLevelsText, FTB_OSO, ftbHours),
 * the Design-related OSOs checklist section in category.js.
 * Run: node test-oso-relevance.js */
'use strict';
var fs = require('fs');
var path = require('path');

function readAny(cands) {
    for (var i = 0; i < cands.length; i++) {
        var p = path.join(__dirname, cands[i]);
        if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
    }
    throw new Error('none of: ' + cands.join(', '));
}

function loadModule(text, names) {
    var factory = new Function(String(text)
        .replace(/^\.pragma library\r?\n/m, '')
        .replace(/^\s*\.import[^\n]*\r?\n/mg, '') + '\n;return {' + names.join(',') + '}');
    return factory();
}

var Sora = loadModule(readAny(['sora.js', 'qml/sora.js']),
    ['OSOS', 'SAIL_ORDER', 'osoLevelsText', 'osoLevelAt', 'osoRelevanceText', 'FTB_OSO', 'ftbHours']);
var Cat = loadModule(readAny(['category.js', 'qml/category.js']),
    ['uaReq', 'reqSections']);

var passed = 0, failed = 0;
function ok(cond, msg) {
    if (cond) { passed++; }
    else { failed++; console.log('FAIL: ' + msg); }
}

/* ---- osoLevelAt ---- */
ok(Sora.osoLevelAt(5, 0) === 'NR' && Sora.osoLevelAt(5, 2) === 'L' && Sora.osoLevelAt(5, 5) === 'H', 'osoLevelAt: OSO #05 NR/L/H by SAIL index');
ok(Sora.osoLevelAt(8, 1) === 'M', 'osoLevelAt(8, SAIL II) = M');
ok(Sora.osoLevelAt(4, 2) === 'NR' && Sora.osoLevelAt(4, 3) === 'L', 'osoLevelAt: OSO #04 NR below SAIL IV, Low at IV');
ok(Sora.osoLevelAt(5, -1) === '' && Sora.osoLevelAt(5, 6) === '', 'osoLevelAt: out-of-range index gives empty string');
ok(Sora.osoLevelAt(99, 2) === '', 'osoLevelAt: unknown id gives empty string');

/* ---- osoRelevanceText (checklist wording) ---- */
ok(Sora.osoRelevanceText(5, 'II') === 'Not required at SAIL II (NR)', 'OSO #05 at SAIL II: ' + Sora.osoRelevanceText(5, 'II'));
ok(Sora.osoRelevanceText(5, 'III') === 'At SAIL III: Low robustness', 'OSO #05 at SAIL III: ' + Sora.osoRelevanceText(5, 'III'));
ok(Sora.osoRelevanceText(5, 'IV') === 'At SAIL IV: Medium robustness', 'OSO #05 at SAIL IV');
ok(Sora.osoRelevanceText(24, 'II') === 'Not required at SAIL II (NR)', 'OSO #24 at SAIL II: NR');
ok(Sora.osoRelevanceText(24, 'III') === 'At SAIL III: Medium robustness', 'OSO #24 at SAIL III: Medium (starts at M)');
ok(Sora.osoRelevanceText(23, 'I') === 'At SAIL I: Low robustness', 'OSO #23 at SAIL I: Low from the start');
ok(Sora.osoRelevanceText(4, 'III') === 'Not required at SAIL III (NR)', 'OSO #04 at SAIL III: NR');
ok(Sora.osoRelevanceText(4, 'IV') === 'At SAIL IV: Low robustness', 'OSO #04 at SAIL IV: Low');
ok(Sora.osoRelevanceText(6, 'I') === 'Not required at SAIL I (NR)' && Sora.osoRelevanceText(6, 'II') === 'At SAIL II: Low robustness', 'OSO #06 crosses over at SAIL II');
ok(Sora.osoRelevanceText(99, 'III') === '' && Sora.osoRelevanceText(5, 'X') === '' && Sora.osoRelevanceText(5, '') === '', 'unknown id / unknown SAIL / empty SAIL give empty string');

/* ---- checklist section in category.js ---- */
var entry = Cat.uaReq('SORA');
ok(!!entry, 'uaReq(SORA) exists');
var secs = Cat.reqSections(entry, null);
var osoSec = null;
for (var i = 0; i < secs.length; i++)
    if (secs[i].title.indexOf('Design-related OSOs') === 0) osoSec = secs[i];
ok(!!osoSec, 'Design-related OSOs section found');
var ids = osoSec.items.map(function (it) { return it.oso; });
ok(ids.join(',') === '2,3,4,5,6,7,18,23,24', 'nine OSO rows with ids 2,3,4,5,6,7,18,23,24, got ' + ids.join(','));
var combined = osoSec.items.filter(function (it) { return it.req.indexOf('#23/#24') >= 0; });
ok(combined.length === 0, 'the old combined OSO #23/#24 row is gone');
ok(osoSec.items.length === 9, 'section has 9 items, got ' + osoSec.items.length);

/* Every checklist OSO row is consistent with the SORA table and its label */
var labelOk = true, applicOk = true;
for (i = 0; i < osoSec.items.length; i++) {
    var it = osoSec.items[i];
    if (it.req.indexOf('OSO #' + (it.oso < 10 ? '0' : '') + it.oso) < 0) labelOk = false;
    if (!Sora.osoLevelsText(it.oso)) applicOk = false;
}
ok(labelOk, 'every row label carries its own OSO number');
ok(applicOk, 'every checklist OSO has a SAIL applicability in sora.js');

/* Label annotations match the actual first required SAIL */
function firstRequired(id) {
    for (var k = 0; k < 6; k++) if (Sora.osoLevelAt(id, k) !== 'NR') return k;
    return -1;
}
var annOk = true;
for (i = 0; i < osoSec.items.length; i++) {
    var it2 = osoSec.items[i], fr = firstRequired(it2.oso);
    if (fr === 0 && it2.req.indexOf('all SAIL') < 0) annOk = false;          // required from SAIL I -> "all SAIL"
    if (fr > 0 && it2.req.indexOf('from SAIL ' + Sora.SAIL_ORDER[fr]) < 0) annOk = false;
}
ok(annOk, 'row labels state the correct first required SAIL (all SAIL / from SAIL X)');

/* NR wording: OSO #05 label keeps the SAIL II novel-design caveat */
var o5 = osoSec.items.filter(function (it) { return it.oso === 5; })[0];
ok(o5 && o5.req.indexOf('SAIL II') >= 0, 'OSO #05 label mentions the SAIL II novel/complex caveat');

/* ---- FTB_OSO: complete coverage of Annex E 2.5 (17 OSOs, verified 22.12.2026) ---- */
ok(Sora.FTB_OSO.length === 17, 'FTB_OSO covers all 17 Annex E OSOs, got ' + Sora.FTB_OSO.length);
var ftbIds = Sora.FTB_OSO.map(function (o) { return o.oso.replace('OSO #', ''); });
ok(ftbIds.slice(0, 5).join(',') === '04,08,16,20,24', 'first five: the explicit FTB alternative criteria (OSO tables)');
ok(ftbIds.slice(5, 8).join(',') === '05,06,18', 'next three: the E.3(c)(iii) induced-failure OSOs #05, #06, #18');
ok(ftbIds.slice(8).join(',') === '01,02,03,07,09,13,17,19,23', 'last nine: the OSOs without an FTB route, got ' + ftbIds.slice(8).join(','));
/* every OSO in Annex E appears exactly once */
var all17 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '13', '16', '17', '18', '19', '20', '23', '24'];
var once = all17.every(function (u) { return ftbIds.indexOf(u) === ftbIds.lastIndexOf(u); });
ok(once, 'every Annex E OSO appears exactly once in FTB_OSO');

/* route field drives the grouping */
var routes = Sora.FTB_OSO.map(function (o) { return o.route; });
ok(routes.slice(0, 5).every(function (r) { return r === 'criterion'; }), 'first five have route=criterion');
ok(routes.slice(5, 8).every(function (r) { return r === 'induced'; }), 'induced-failure trio has route=induced');
ok(routes.slice(8).every(function (r) { return r === 'none'; }), 'last nine have route=none');

var notesOk = Sora.FTB_OSO.every(function (o) { return typeof o.note === 'string' && o.note.length > 40; });
ok(notesOk, 'every FTB_OSO entry has a substantive note');
var induced = Sora.FTB_OSO.slice(5, 8).every(function (o) {
    return o.note.indexOf('E.3(c)(iii)') >= 0 && o.note.indexOf('case-by-case') >= 0;
});
ok(induced, 'the three induced entries reference E.3(c)(iii) and case-by-case acceptance');
var noneOk = Sora.FTB_OSO.slice(8).every(function (o) {
    return o.note.indexOf('No FTB route in Annex E 2.5') === 0 && o.note.indexOf('Instead:') > 0;
});
ok(noneOk, 'every route=none entry opens with No FTB route and states what applies instead');
/* OSO #23 note must point to #24 for the design qualification */
var o23n = Sora.FTB_OSO.filter(function (o) { return o.oso === 'OSO #23'; })[0];
ok(o23n && o23n.note.indexOf('OSO #24') >= 0, 'OSO #23 note cross-references the #24 FTB route');
var o4 = Sora.FTB_OSO[0];
ok(o4.oso === 'OSO #04' && o4.note.indexOf('30,000') >= 0, 'OSO #04 entry keeps the 30,000-hour SAIL IV criterion');

/* FTB is capped at SAIL IV */
ok(Sora.ftbHours('IV') === 30000 && Sora.ftbHours('V') === null, 'ftbHours: defined to SAIL IV, none above');

console.log('test-oso-relevance.js: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
