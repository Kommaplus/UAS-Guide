/* Node tests for uareq.js (+ osoLevelsText from sora.js) - run: node test-uareq.js */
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

var UaReq = loadModule(readAny(['uareq.js', 'qml/uareq.js']),
    ['UA_REQ', 'sectionCount', 'itemCount', 'allRefs', 'reqLines']);
var Sora = loadModule(readAny(['sora.js', 'qml/sora.js']),
    ['OSOS', 'SAIL_ORDER', 'osoLevelsText']);

var passed = 0, failed = 0;
function ok(cond, msg) {
    if (cond) { passed++; }
    else { failed++; console.log('FAIL: ' + msg); }
}

/* Structure */
ok(Array.isArray(UaReq.UA_REQ) && UaReq.UA_REQ.length === 4, 'four sections (open, sts, sora, standards)');
ok(UaReq.sectionCount() === 4, 'sectionCount() = 4');
ok(UaReq.itemCount() === 29, 'itemCount() = 29, got ' + UaReq.itemCount());
ok(UaReq.UA_REQ.map(function (s) { return s.id; }).join(',') === 'open,sts,sora,standards', 'section ids in order');

/* Every item has non-empty ref and text */
var allOk = true, i, j, osoItems = [];
for (i = 0; i < UaReq.UA_REQ.length; i++) {
    if (!UaReq.UA_REQ[i].title || !UaReq.UA_REQ[i].intro || !Array.isArray(UaReq.UA_REQ[i].items)) allOk = false;
    for (j = 0; j < UaReq.UA_REQ[i].items.length; j++) {
        var it = UaReq.UA_REQ[i].items[j];
        if (typeof it.ref !== 'string' || it.ref.length < 3) allOk = false;
        if (typeof it.text !== 'string' || it.text.length < 40) allOk = false;
        if (typeof it.oso !== 'undefined') osoItems.push(it.oso);
    }
}
ok(allOk, 'every section has title/intro and every item has ref + text (min 40 chars)');

/* OSO items in the SORA section: each has a SAIL applicability */
ok(osoItems.length === 10, 'ten OSO items present, got ' + osoItems.length);
ok(osoItems.join(',') === '2,3,4,5,6,7,18,20,23,24', 'OSO ids as expected');
var osoOk = true, osoAnnotations = [];
for (i = 0; i < osoItems.length; i++) {
    var t = Sora.osoLevelsText(osoItems[i]);
    if (!t) osoOk = false; else osoAnnotations.push(t);
}
ok(osoOk, 'every OSO item has a non-empty SAIL applicability from sora.js');

/* osoLevelsText: grouping of consecutive levels (verified against Main
   Body Table 14 values as implemented in sora.js since v0.2.3) */
ok(Sora.osoLevelsText(5) === 'NR (SAIL I-II), Low (SAIL III), Medium (SAIL IV), High (SAIL V-VI)',
   'OSO #05: ' + Sora.osoLevelsText(5));
ok(Sora.osoLevelsText(3) === 'Low (SAIL I-II), Medium (SAIL III-IV), High (SAIL V-VI)',
   'OSO #03: ' + Sora.osoLevelsText(3));
ok(Sora.osoLevelsText(24) === 'NR (SAIL I-II), Medium (SAIL III), High (SAIL IV-VI)',
   'OSO #24: ' + Sora.osoLevelsText(24));
ok(Sora.osoLevelsText(4) === 'NR (SAIL I-III), Low (SAIL IV), Medium (SAIL V), High (SAIL VI)',
   'OSO #04: ' + Sora.osoLevelsText(4));
ok(Sora.osoLevelsText(7) === 'Low (SAIL I-II), Medium (SAIL III-IV), High (SAIL V-VI)',
   'OSO #07: ' + Sora.osoLevelsText(7));
ok(Sora.osoLevelsText(8) === 'Low (SAIL I), Medium (SAIL II), High (SAIL III-VI)',
   'OSO #08: ' + Sora.osoLevelsText(8));
ok(Sora.osoLevelsText(99) === '', 'unknown OSO id gives empty string');
ok(osoAnnotations.join('|').indexOf('NR') >= 0, 'at least one OSO has NR at low SAIL (footnote wording visible)');
ok(osoAnnotations.join('|').indexOf('High (SAIL V-VI)') >= 0, 'levels reach High at SAIL V-VI');

/* Key references present (audit-critical) */
var refs = UaReq.allRefs().join('|');
ok(refs.indexOf('Art. 14(8), Reg. (EU) 2019/947') >= 0, 'registration marking reference present');
ok(refs.indexOf('UAS.OPEN.060(2)(g)') >= 0, 'night green flashing light reference present');
ok(refs.indexOf('UAS.OPEN.060(1)(d)') >= 0, 'condition for flight reference present');
ok(refs.indexOf('UAS.OPEN.060(1)(e)') >= 0, 'payload MTOM reference present');
ok(refs.indexOf('Part 16 (C5), Reg. (EU) 2020/1058') >= 0, 'C5 / Part 16 reference present');
ok(refs.indexOf('Part 17 (C6), Reg. (EU) 2020/1058') >= 0, 'C6 / Part 17 reference present');
ok(refs.indexOf('OSO #22') < 0, 'no OSO #22 reference (does not exist in SORA 2.5)');
ok(UaReq.allRefs().length === UaReq.itemCount(), 'allRefs distinct and equal to item count');

/* Content sanity */
var openItems = UaReq.UA_REQ[0].items.map(function (x) { return x.ref + ' ' + x.text; }).join(' ');
ok(openItems.indexOf('privately built') >= 0 && openItems.indexOf('cannot be used in A2') >= 0, 'privately built A2 limitation stated');
ok(openItems.indexOf('green flashing light') >= 0, 'night light requirement stated');
var soraIntro = UaReq.UA_REQ[2].intro;
ok(soraIntro.indexOf('which SAILs it applies to') >= 0, 'SORA section intro explains the SAIL applicability lines');
var stdItems = UaReq.UA_REQ[3].items.map(function (x) { return x.text; }).join(' ');
ok(stdItems.indexOf('2026/2539') >= 0, 'OJEU implementing decision cited');
ok(stdItems.indexOf('not yet harmonised') >= 0, 'EN 4709-005/-006/-007 marked as not harmonised');

/* reqLines export */
var lines = UaReq.reqLines();
ok(lines[0] === 'UAS GUIDE - TECHNICAL REQUIREMENTS FOR THE UA', 'reqLines default header');
ok(lines.join('\n').indexOf('[Art. 14(8), Reg. (EU) 2019/947]') >= 0, 'reqLines includes refs in brackets');
var custom = UaReq.reqLines('MY TITLE');
ok(custom[0] === 'MY TITLE', 'reqLines custom title');

/* ES5 / portability: pure ASCII, no let/const/arrow/template literals in the module */
var src = readAny(['uareq.js', 'qml/uareq.js']);
ok(/^[\x00-\x7F]*$/.test(src), 'module is pure ASCII');
ok(!/\blet\s|\bconst\s|=>|`/.test(src), 'module is ES5 (no let/const/arrow/template literals)');

console.log('test-uareq.js: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
