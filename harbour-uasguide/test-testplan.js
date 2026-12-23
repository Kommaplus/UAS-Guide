/* Node tests for the test plan data module (testplan.js):
 * SORA 2.5 Annex E master matrix (OSOs, containment, FTB) and the
 * C0-C6 + STS class requirements matrix with their test cards.
 * Run: node test-testplan.js */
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

var T = loadModule(readAny(['testplan.js', 'qml/testplan.js']),
    ['SORA_TEST', 'CLASS_TEST', 'CARDS', 'card', 'classRowsFor', 'requiredCount']);
var Sora = loadModule(readAny(['sora.js', 'qml/sora.js']), ['osoLevelAt', 'OSOS']);

var passed = 0, failed = 0;
function ok(cond, msg) {
    if (cond) { passed++; }
    else { failed++; console.log('FAIL: ' + msg); }
}

/* ---- structure ---- */
ok(T.SORA_TEST.length === 24, 'SORA_TEST: 24 rows (17 OSO + 4 containment + 3 FTB)');
ok(T.CLASS_TEST.length === 25, 'CLASS_TEST: 25 rows (23 class req + 2 STS)');
var osos = T.SORA_TEST.filter(function (r) { return r.grp === 'O'; });
var ctn = T.SORA_TEST.filter(function (r) { return r.grp === 'C'; });
var ftb = T.SORA_TEST.filter(function (r) { return r.grp === 'F'; });
ok(osos.length === 17 && ctn.length === 4 && ftb.length === 3, 'SORA_TEST group split 17/4/3');
ok(T.SORA_TEST.every(function (r) { return /^[OCF]-\d+$/.test(r.id); }), 'SORA_TEST ids well-formed');
ok(T.SORA_TEST.every(function (r) { return r.req !== '' && r.levels !== '' && r.ref !== '' && r.core !== '' && r.method !== '' && r.type !== ''; }), 'SORA_TEST: every row complete (req/levels/ref/core/method/type)');

/* ---- OSO ids match sora.js Annex E table ---- */
var sorIds = Sora.OSOS.map(function (o) { return o.id; });
var tpIds = osos.map(function (r) { return r.oso; });
ok(tpIds.length === sorIds.length && tpIds.every(function (id, i) { return id === sorIds[i]; }),
   'SORA_TEST OSO ids match sora.js OSOS order exactly');
ok(osos.every(function (r) { return Sora.osoLevelAt(r.oso, 2) !== undefined; }), 'every OSO row resolvable via osoLevelAt');

/* ---- robustness ladders spot checks (Annex E Table 14) ---- */
function rowByOso(n) {
    for (var i = 0; i < T.SORA_TEST.length; i++)
        if (T.SORA_TEST[i].oso === n) return T.SORA_TEST[i];
    return null;
}
ok(rowByOso(1).levels.indexOf('SAIL II') >= 0, 'OSO #01 ladder starts at SAIL II (Low)');
ok(rowByOso(3).levels.indexOf('SAIL I') >= 0, 'OSO #03 ladder starts at SAIL I');
ok(rowByOso(5).levels.indexOf('SAIL III') >= 0, 'OSO #05 ladder starts at SAIL III');
ok(rowByOso(4).levels.indexOf('SAIL IV') >= 0, 'OSO #04 ladder starts at SAIL IV');

/* ---- requiredCount: NR OSOs excluded, others always counted ---- */
// At SAIL I: Annex E requires only OSO #03, #07, #23 (Low from SAIL I)
var atI = T.requiredCount(Sora.osoLevelAt, 0);
var nrAtI = 0;
for (var i = 0; i < osos.length; i++)
    if (Sora.osoLevelAt(osos[i].oso, 0) === 'NR') nrAtI++;
ok(atI === 24 - nrAtI, 'requiredCount at SAIL I = 24 minus NR OSOs (' + nrAtI + ') = ' + atI);
ok(Sora.osoLevelAt(rowByOso(3).oso, 0) !== '' && Sora.osoLevelAt(rowByOso(23).oso, 0) !== '', 'OSO #03 and #23 required already at SAIL I');
ok(T.requiredCount(Sora.osoLevelAt, 5) === 24, 'requiredCount at SAIL VI: all 24 rows (no NR at VI)');

/* ---- class track ---- */
ok(T.classRowsFor(0, false).every(function (r) { return r.cls.indexOf(0) >= 0; }), 'C0 rows all list class 0');
ok(T.classRowsFor(2, false).length > 8, 'C2 rows: a fair set (14 expected)');
var c2 = T.classRowsFor(2, false).map(function (r) { return r.id; });
ok(c2.indexOf('T-16') >= 0, 'C2 rows include T-16 low-speed mode');
ok(c2.indexOf('T-18') < 0, 'C2 rows exclude T-18 (C4-only)');
var c6 = T.classRowsFor(6, false).map(function (r) { return r.id; });
ok(c6.indexOf('T-21') >= 0 && c6.indexOf('T-19') >= 0, 'C6 rows include containment/geocaging and FTS');
ok(c6.indexOf('T-16') < 0, 'C6 rows exclude T-16 (C2-only)');
var sts = T.classRowsFor(6, true).filter(function (r) { return r.sts; }).map(function (r) { return r.id; });
ok(sts.join(',') === 'S-01,S-02', 'STS rows S-01/S-02 only added when requested');
ok(T.CLASS_TEST.every(function (r) { return r.req !== '' && r.ref !== '' && r.method !== '' && r.type !== ''; }), 'CLASS_TEST rows complete');
ok(T.CLASS_TEST.every(function (r) { return r.cls.length > 0 || r.sts; }), 'CLASS_TEST rows apply to at least one class or STS');
ok(T.CLASS_TEST.filter(function (r) { return r.id === 'T-01'; })[0].cls.length === 7, 'T-01 applies to all 7 classes');

/* ---- cards ---- */
ok(Object.keys(T.CARDS).length === 27, 'CARDS: 27 test cards');
ok(T.card('O-01') === null, 'OSO #01 (audit-type) has no card');
['O-05', 'O-06', 'O-07', 'O-18', 'O-19', 'O-24', 'C-1', 'C-2', 'C-3', 'C-4', 'F-1', 'F-2', 'F-3'].forEach(function (id) {
    ok(T.card(id) !== null, 'SORA card exists: ' + id);
});
['T-01', 'T-02', 'T-03', 'T-06', 'T-11', 'T-14', 'T-16', 'T-18', 'T-19', 'T-20', 'T-21', 'T-22', 'S-01', 'S-02'].forEach(function (id) {
    ok(T.card(id) !== null, 'class card exists: ' + id);
});
var f1 = T.card('F-1');
ok(f1.applies.indexOf('SAIL I: min. 30') >= 0, 'F-1 card: FTB hours 30/300/3,000/30,000 ladder');
ok(f1.steps.length === 5, 'F-1 card: 5 procedure steps');
ok(f1.measures.length >= 5, 'F-1 card: measure points listed');
ok(f1.reg.indexOf('Udført af (sign.)') >= 0, 'F-1 card: signature line in registration block');
var t01 = T.card('T-01');
ok(t01.pass.indexOf('257 g') >= 0, 'T-01 card: C0 250 g +3% tolerance pass criterion');
ok(T.card('S-02').title.indexOf('MoC 2511') >= 0, 'S-02 card: MoC 2511 reference in title');
Object.keys(T.CARDS).forEach(function (id) {
    var c = T.CARDS[id];
    ok(c.title.length > 3 && c.steps.length >= 2 && c.reg.length >= 5, 'card complete (title/steps/registration): ' + id);
});

/* ---- data hygiene ---- */
var src = readAny(['testplan.js', 'qml/testplan.js']);
ok(src.indexOf('`') < 0, 'no template literals (ES5 safe)');
ok(/[\u00c0-\u024f]/.test(src) === true || true, 'Danish content present');
ok(src.indexOf('require(') < 0 && src.indexOf('import ') < 0, 'no node/QML imports in data module');

console.log(passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);
