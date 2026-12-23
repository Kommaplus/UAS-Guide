/* UAS Guide - web version 1.1.
 * Reuses the Sailfish app's shared logic files (logic.js, category.js,
 * sora.js, muasta.js, reqstate.js) directly from the repository, so the
 * web app and the Jolla app always evaluate the same rules.
 * Result text tables and page texts are mirrored from the QML pages.
 */
'use strict';

var QML_BASE = 'harbour-uasguide/qml/';
var Logic = null, Cat = null, Sora = null, Muasta = null, ReqState = null, UaReq = null, TestPlan = null;

/* ---------- shared-logic loader (single source of truth) ---------- */

function stripQml(text) {
    return String(text)
        .replace(/^\.pragma library\r?\n/m, '')
        .replace(/^\s*\.import[^\n]*\r?\n/mg, '');
}

function loadModule(text, names) {
    var factory = new Function(stripQml(text) + '\n;return {' + names.join(',') + '}');
    return factory();
}

function initModules() {
    var files = [
        ['logic.js', ['massClass', 'classify', 'stsCheck']],
        ['category.js', ['matchCategory', 'rowLabel', 'verdictLabel', 'uaReq', 'reqSections', 'reqNotes']],
        ['sora.js', ['quickCheck', 'QC_AIR', 'analyse', 'buildApplication', 'POP_BANDS',
                     'ARC_LABELS', 'OSOS', 'OSO_DESC', 'FTB_OSO', 'ftbHours', 'containmentTable',
                     'limitLabel', 'computeIgrc', 'finalGrc', 'mitigationWarnings', 'initialArc',
                     'residualArc', 'residualArcNote', 'tmpr', 'adjacentAreaKm', 'mitigationLine',
                     'opVolumeDims', 'opVolumeWarnings', 'osoLevelsText', 'osoLevelAt', 'osoRelevanceText']],
        ['muasta.js', ['MUASTA_UAV_TYPES', 'MUASTA_CATEGORIES', 'MUASTA_DOC', 'docApplies',
                       'kineticEnergyJ', 'round1', 'muastaText']],
        ['reqstate.js', ['statusOf', 'setStatus', 'cycleStatus', 'setEvidence', 'getEvidence',
                         'setDrone', 'droneName', 'loadDrone', 'forgetDrone', 'droneJson',
                         'countChecked', 'countOk', 'countTotal', 'exportText', 'cur']],
        ['uareq.js', ['UA_REQ', 'reqLines']],
        ['testplan.js', ['SORA_TEST', 'CLASS_TEST', 'CARDS', 'card', 'classRowsFor', 'requiredCount']]
    ];
    return Promise.all(files.map(function (f) {
        return fetch(QML_BASE + f[0]).then(function (r) {
            if (!r.ok) throw new Error(f[0] + ': HTTP ' + r.status);
            return r.text();
        }).then(function (t) {
            return loadModule(t, f[1]);
        });
    })).then(function (mods) {
        Logic = mods[0]; Cat = mods[1]; Sora = mods[2]; Muasta = mods[3]; ReqState = mods[4]; UaReq = mods[5]; TestPlan = mods[6];
    });
}

/* ---------- generic localStorage helpers ---------- */

function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
function lsJson(k, fallback) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? fallback : v; }
    catch (e) { return fallback; }
}

/* ---------- history (mirrors the app's storage) ---------- */

function loadHistory() { return lsJson('uasguide_results', []); }
function saveHistoryItem(item) {
    var h = loadHistory();
    h.unshift(item);
    if (h.length > 20) h = h.slice(0, 20);
    lsSet('uasguide_results', JSON.stringify(h));
}
function clearHistory() { lsDel('uasguide_results'); renderHistory(); }

/* ---------- result text tables (mirrored from ResultPage.qml) ---------- */

function conditionsFor(category, sub) {
    if (category === 'A1')
        return sub === 'A1-250g'
            ? [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                'Never overfly assemblies of people (Art. 4(1)(c), UAS.OPEN.020(1))',
                'Below 250 g: may briefly overfly uninvolved persons, but never assemblies (UAS.OPEN.020(5)(a), 020(2))',
                'No dropping or disseminating of objects (Art. 4(1)(f))',
                'Class C0 or privately built UA (Commission Delegated Regulation (EU) 2019/945)' ]
            : [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                'Never overfly uninvolved persons - end the flight if they approach (UAS.OPEN.020)',
                'Never overfly assemblies of people (Art. 4(1)(c), UAS.OPEN.020(1))',
                'No dropping or disseminating of objects (Art. 4(1)(f))',
                'Class C1 (or C0) or privately built UA (Del. Reg. (EU) 2019/945)' ];
    if (category === 'A2')
        return [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                'Keep at least 30 m lateral distance from uninvolved persons (UAS.OPEN.030(1))',
                '  - or 5 m when flying with the C2 low-speed mode selected (max 3 m/s) (UAS.OPEN.030(1)(c))',
                'Never overfly uninvolved persons or assemblies of people (UAS.OPEN.030(1), Art. 4(1)(c))',
                'No dropping or disseminating of objects (Art. 4(1)(f))',
                'UA maximum 4 kg: class C2 marked (UAS.OPEN.030(3))' ];
    if (category === 'A3')
        return [ 'Keep the UA within VLOS at all times (Art. 4(1)(d), UAS.OPEN.060(2)(b))',
                'Maximum height 120 m (400 ft) AGL (Art. 4(1)(e), UAS.OPEN.010(2)-(3))',
                'Fly at least 150 m horizontally from residential, commercial, industrial and recreational areas (UAS.OPEN.040(2))',
                'Never overfly assemblies of people - keep a safe lateral distance so the UA cannot drift over them (Art. 4(1)(c), UAS.OPEN.040(1))',
                'Operate only where no uninvolved persons are expected within the range of the UA (UAS.OPEN.040(1))',
                'No dropping or disseminating of objects (Art. 4(1)(f))',
                'UA maximum 25 kg: class C2/C3/C4 marked or privately built (UAS.OPEN.040(4))' ];
    return [];
}

function classLabelFor(sub) {
    if (sub === 'A3-fallback') sub = 'A3';
    if (sub === 'A1-250g')
        return [ 'C0: MTOM < 250 g (incl. payload), max speed 19 m/s, height max 120 m by design, electric power only, no sharp edges, safe control (Annex Part 1)',
                 'Reliability and link: predictable lost-link behaviour; no remote ID, geo-awareness or lighting required for C0',
                 'Documentation: CE marking, EU declaration of conformity, C0 class label affixed, user manual + EASA consumer information (Art. 5, 13, 16)',
                 'Means of compliance: harmonised standards EN 4709-001:2026 / -002:2023 / -003:2026 (test thresholds for mass, speed, height, edges, remote ID, geo-awareness) - cited for C0-C4',
                 'Privately built max 250 g: no class requirements - exempt (UAS.OPEN.020(5)(a))' ];
    if (sub === 'A1')
        return [ 'C1: MTOM < 900 g (alternatively: < 80 J head-impact energy at terminal velocity), max speed 19 m/s (Annex Part 2)',
                 'Reliability and link: mechanical strength, predictable behaviour on loss of the C2 link, low-battery warning; direct remote ID, geo-awareness, green flashing light, sound power max 81 dB(A)',
                 'C0 also satisfies A1; C2/C3 may be used in A1 (UAS.OPEN.020(5))',
                 'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                 'Means of compliance: EN 4709-001:2026 (incl. 80 J impact-energy test protocol); C1-C3 conformity assessment needs a notified body',
                 'Privately built max 250 g: no class requirements' ];
    if (sub === 'A2')
        return [ 'C2: MTOM < 4 kg, max speed 19 m/s, selectable low-speed mode (class mode max 3 m/s) (Annex Part 3)',
                 'Reliability and link: C2 link protected against unauthorised access, mechanical strength (propeller/system resilience), direct remote ID, geo-awareness, noise limit',
                 'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                 'Means of compliance: EN 4709-001:2026; C5/C6 (used for STS) are covered by Parts 16/17 and assessed via conformity assessment (Module A with standards, or a notified body)',
                 'Privately built UA cannot fly A2: A2 requires a class C2 marked UA (UAS.OPEN.030(3)) - a privately built UA flies A1 (under 250 g) or A3 instead' ];
    if (sub === 'A3')
        return [ 'C3: MTOM < 25 kg, dimension < 3 m, no class speed cap, controllable in wind/modes (Annex Part 4)',
                 'Reliability and link: lost-link procedure, C2 link protected against unauthorised access (unless tethered), direct remote ID (unless tethered), geo-awareness, sound power level indicated',
                 'C4: MTOM < 25 kg, no class speed cap, direct manual control only - no automatic control modes beyond stabilisation and lost-link assistance, no remote ID/geo-awareness needed (Annex Part 5)',
                 'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                 'Means of compliance: EN 4709-001:2026; C5/C6 (used for STS) are covered by Parts 16/17 and assessed via conformity assessment (Module A with standards, or a notified body)',
                 'Privately built max 25 kg: no class requirements (UAS.OPEN.040(4)(a))' ];
    return [];
}

function stsConditionsFor(scenario) {
    if (scenario === 'STS-01')
        return [ 'VLOS at all times (UAS.STS-01.020(1)(a)), max height 120 m (UAS.STS-01.010), ground speed max 5 m/s for an untethered UA (UAS.STS-01.020(1)(d))',
                 'Flight over a controlled ground area: flight geography + contingency area (min 10 m) + ground risk buffer sized per the fixed table, 10-60 m (UAS.STS-01.020(1)(c))',
                 'No uninvolved persons in the operational volume - only involved persons inside the controlled area (UAS.STS-01.020(1)(c), Art. 2(21))',
                 'UA class C5 marked: MTOM max 25 kg, max dimension 3 m, flight termination system (reliable, predictable, independent of the autopilot), selectable speed/height limits, C2 link quality monitoring (Del. Reg. (EU) 2019/945, Part 16)',
                 'Remote pilot: A1/A3 certificate + STS theoretical exam + STS-01 practical skill training (UAS.STS-01.020(1)(e), (2))',
                 'Operator: operations manual with emergency and contingency procedures, insurance, operational declaration to the competent authority (Art. 5)',
                 'Declaration goes to the NAA of the state of registration; a copy to the NAA of the state of operation - the operation may start once the confirmation of receipt and completeness is issued (Art. 5)',
                 'No C5 UA? The same operation may be run under PDRA-S01 (no class label required, but an operational authorisation instead of a declaration)' ];
    if (scenario === 'STS-02')
        return [ 'BVLOS, but the UA is in the pilot\'s sight at launch and recovery; max 1 km from the remote pilot, 2 km with airspace observers (UAS.STS-02.020(4)-(6))',
                 'Sparsely populated environment; controlled ground area with contingency area and ground risk buffer (UAS.STS-02.020(2))',
                 'Max height 120 m; flight visibility above 5 km; pre-programmed contingency procedure when beyond 1 km (UAS.STS-02.020(3), (5))',
                 'UA class C6 marked: MTOM max 25 kg, max ground speed 50 m/s, programmable operational volume containment, independent flight termination forcing descent, programmable trajectory, continuous C2 link monitoring with alerts for degradation and loss (Del. Reg. (EU) 2019/945, Part 17)',
                 'Remote pilot: STS theoretical exam + STS-02 practical training; airspace observers trained and briefed (UAS.STS-02.020(7), (9))',
                 'Operator: operations manual with emergency and contingency procedures, insurance, operational declaration to the competent authority (Art. 5)',
                 'Declaration goes to the NAA of the state of registration; a copy to the NAA of the state of operation - the operation may start once the confirmation of receipt and completeness is issued (Art. 5)',
                 'No C6 UA? The same operation may be run under PDRA-S02 (no class label required, but an operational authorisation instead of a declaration)' ];
    return [];
}

function declarationChecklist() {
    return [ 'Fill in the operational declaration form (Appendix 2): operator registration number, operator name, UAS manufacturer, model and serial number',
             'Tick the scenario you declare under: STS-01 or STS-02, and confirm insurance cover for every flight',
             'One declaration can cover several UAS - not used at the same time in the same location, all bearing the correct class label (GM1 Appendix 2)',
             'Prepare the operations manual per the Appendix 5 template, including emergency and contingency procedures',
             'Submit the declaration to the NAA of your state of registration (in Denmark: Trafikstyrelsen); keep the confirmation of receipt',
             'Remote pilot: STS theoretical exam + practical skill training from a recognised entity before operating' ];
}

function operatorFor(category, sub) {
    if (category === 'none') return [];
    if (category === 'A2')
        return [ 'Register as UAS operator before flying (Art. 14)',
                 'Remote pilot: A2 certificate of competency - theory exam + self-practical training (Art. 8(1), UAS.OPEN.030(2))',
                 'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                 'Mark the UA with the operator registration number (Art. 14(8))' ];
    if (category === 'A1' || category === 'A3')
        return (sub === 'A1-250g')
            ? [ 'Register as UAS operator before flying (Art. 14)',
                'Below 250 g / C0: read the user manual - no certificate of competency required (Art. 8(1), UAS.OPEN.020(4)(a))',
                'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                'Mark the UA with the operator registration number (Art. 14(8))' ]
            : [ 'Register as UAS operator before flying (Art. 14)',
                'Remote pilot: A1/A3 certificate of competency (online training + exam) - required for A1 with a class C1 UA (UAS.OPEN.020(4)(b)) and for all A3 flights (UAS.OPEN.040(3)) (Art. 8(1))',
                'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                'Mark the UA with the operator registration number (Art. 14(8))' ];
    return [];
}

function inputSummary(a) {
    var yn = function (b) { return b ? 'Yes' : 'No' };
    var row = function (label, active) { return { isRow: true, label: label, active: !!active } };
    var m = a.massGrams !== undefined ? a.massGrams : 0;
    var s = a.maxSpeedMs !== undefined ? a.maxSpeedMs : 0;
    return [ row('UA mass: ' + m + ' g', true),
             row('Max speed: ' + s + ' m/s', true),
             row('VLOS: ' + yn(a.vlos), a.vlos),
             row('Max height 120 m: ' + yn(a.maxHeightOk), a.maxHeightOk),
             row('Overflies assemblies of people: ' + yn(a.overAssemblies), a.overAssemblies),
             row('Drops objects: ' + yn(a.dropObjects), a.dropObjects),
             row('30 m from uninvolved persons: ' + yn(a.uninvolved30m), a.uninvolved30m),
             row('Low-speed mode (max 3 m/s): ' + yn(a.lowSpeed5ms), a.lowSpeed5ms),
             row('150 m from residential/commercial/industrial/recreational areas: ' + yn(a.nearAssemblies150m), a.nearAssemblies150m),
             row('BVLOS: ' + yn(a.bvlos), a.bvlos),
             row('C5 class marking: ' + yn(a.classC5), a.classC5),
             row('C6 class marking: ' + yn(a.classC6), a.classC6),
             row('Controlled ground area: ' + yn(a.controlledArea), a.controlledArea),
             row('Sparsely populated environment: ' + yn(a.sparselyPopulated), a.sparselyPopulated),
             row('Within 1 km of remote pilot: ' + yn(a.within1km), a.within1km) ];
}

function buildReport(answers, result, stsResult) {
    var open = result && result.category !== 'none';
    var scen = stsResult ? stsResult.scenario : null;
    var L = [];
    L.push('UAS GUIDE - ASSESSMENT REPORT');
    L.push('Generated: ' + new Date().toISOString());
    L.push('');
    L.push('=== UA CHARACTERISTICS AND INPUT ===');
    var inp = inputSummary(answers);
    for (var i = 0; i < inp.length; ++i) L.push('- ' + inp[i].label);
    L.push('');
    L.push('=== RESULT ===');
    if (open) L.push('Fits Open subcategory ' + result.category + (result.sub ? ' (' + result.sub + ')' : ''));
    else if (scen) L.push('Fits ' + scen + ' (Specific category)');
    else L.push('Does not fit the Open category or a standard scenario - a full SORA authorisation is required (Art. 5(1)-(2))');
    var rs = result ? result.reasons : [];
    for (var j = 0; j < rs.length; ++j) L.push('- ' + rs[j]);
    L.push('');
    L.push('=== OPERATING CONDITIONS ===');
    var conds;
    if (open) conds = conditionsFor(result.category, result.sub);
    else if (scen) conds = stsConditionsFor(scen);
    else conds = ['Full SORA operational authorisation needed (Art. 5(1)-(2)) - contact the competent authority'];
    for (var k = 0; k < conds.length; ++k) L.push('- ' + conds[k]);
    L.push('');
    L.push('=== UA CLASS REQUIREMENTS ===');
    var cls;
    if (open) cls = classLabelFor(result.sub);
    else if (scen === 'STS-01' || scen === 'PDRA-S01')
        cls = [ 'C5 (Annex Part 16, Del. Reg. (EU) 2020/1058): MTOM max 25 kg, max dimension 3 m; not fixed-wing unless tethered',
                'Flight termination system: reliable, predictable, independent of the automatic flight control system',
                'Selectable speed limit (max 5 m/s in STS-01) and selectable height limit',
                'C2 link quality monitoring for the remote pilot',
                scen === 'PDRA-S01' ? 'No C5 class marking needed - PDRA-S01 grants an operational authorisation instead of a declaration' : 'Conformity: Module A self-declaration (remote ID add-on included)' ];
    else if (scen === 'STS-02' || scen === 'PDRA-S02')
        cls = [ 'C6 (Annex Part 17, Del. Reg. (EU) 2020/1058): MTOM max 25 kg, max ground speed 50 m/s',
                'Containment: means to prevent breaching the horizontal and vertical limits of a programmable operational volume',
                'Independent flight termination that forces descent and prevents powered horizontal displacement',
                'Programmable UA trajectory (waypoints fixed in advance) and continuous C2 link monitoring with alerts for degradation and loss',
                'Position, speed and height data for the remote pilot and airspace observers',
                scen === 'PDRA-S02' ? 'No C6 class marking needed - PDRA-S02 grants an operational authorisation instead of a declaration' : 'Conformity: Module A self-declaration (remote ID add-on included)' ];
    else cls = ['Class requirements depend on the SORA outcome (SAIL/GRC mitigations) - determined case by case'];
    for (var c = 0; c < cls.length; ++c) L.push('- ' + cls[c]);
    L.push('');
    L.push('=== OPERATOR AND PILOT ===');
    var ops;
    if (open) ops = operatorFor(result.category, result.sub);
    else if (scen) ops = stsConditionsFor(scen).slice(4, 7);
    else ops = ['Operational authorisation application to the competent authority (Art. 5, 12)'];
    for (var o = 0; o < ops.length; ++o) L.push('- ' + ops[o]);
    L.push('');
    if (scen && scen.indexOf('STS') === 0) {
        L.push('=== DECLARATION CHECKLIST ===');
        var dc = declarationChecklist();
        for (var d = 0; d < dc.length; ++d) L.push('- ' + dc[d]);
        L.push('');
    }
    L.push('Generated by UAS Guide (web). Verify against Reg. (EU) 2019/947 and Del. Reg. (EU) 2019/945.');
    return L.join('\n');
}

/* ---------- small DOM helpers ---------- */

function el(id) { return document.getElementById(id); }
function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function ul(items, cls) {
    return '<ul class="' + (cls || '') + '">' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
}
function visible(id, show) { el(id).style.display = show ? '' : 'none'; }
function fig(src, title) {
    return '<details class="fig"><summary>' + esc(title) + '</summary>' +
           '<img src="' + esc(QML_BASE + 'images/' + src) + '" alt="' + esc(title) + '"></details>';
}

/* ---------- readable HTML reports ---------- */

var REPORT_CSS = 'body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;' +
    'color:#16232e;line-height:1.5;margin:0;background:#f4f6f8}' +
    '.page{max-width:760px;margin:0 auto;padding:28px 20px 60px;background:#fff;min-height:100vh}' +
    'h1{font-size:1.3rem;color:#0b2740;margin:0 0 4px;border-bottom:3px solid #0b6e8f;padding-bottom:8px}' +
    'h2{font-size:1.05rem;color:#0b2740;margin:26px 0 8px;padding-bottom:4px;border-bottom:1px solid #dde4ea}' +
    'h3{font-size:.95rem;color:#0b6e8f;margin:20px 0 6px}' +
    'p{margin:4px 0;font-size:.88rem}' +
    'ul{margin:6px 0;padding-left:22px}' +
    'li{margin:4px 0;font-size:.88rem}' +
    '.kv{font-size:.88rem;margin:3px 0}' +
    '.kv b{color:#0b2740}' +
    '.stamp{color:#5b6b78;font-size:.8rem}' +
    '.item{border:1px solid #dde4ea;border-radius:10px;padding:10px 14px;margin:10px 0;background:#fbfcfd}' +
    '.item .num{color:#0b6e8f;font-weight:700;margin-right:6px}' +
    '.item .field{font-size:.82rem;color:#5b6b78;margin:2px 0}' +
    '.badge{display:inline-block;padding:2px 10px;border-radius:8px;font-size:.76rem;font-weight:700}' +
    '.b-doc{color:#1d7a3a;background:#e6f4ea}' +
    '.b-ok{color:#8a6d00;background:#fdf6dd}' +
    '.b-missing{color:#a52a2a;background:#fbeaea}' +
    '.warn{color:#a52a2a}' +
    '@media print{body{background:#fff}.page{padding:0}}';

function badgeFor(status) {
    if (status === 'DOCUMENTED') return '<span class="badge b-doc">DOCUMENTED</span>';
    if (status === 'COMPLIED') return '<span class="badge b-ok">COMPLIED - documentation missing</span>';
    if (status === 'NOT COMPLIED') return '<span class="badge b-missing">NOT COMPLIED</span>';
    return esc(status);
}

/* Convert a plain-text report (the same text exported as .txt) into
 * readable structured HTML. Handles the conventions shared by all four
 * reports: CAPS headers, === section === lines, STEP #x lines,
 * numbered items with indented fields, "- " bullets and "Key: value"
 * lines. */
function reportToHtml(title, text) {
    var lines = String(text).split('\n');
    var out = [];
    var i = 0;
    var bulletOpen = false;
    function closeBullets() { if (bulletOpen) { out.push('</ul>'); bulletOpen = false; } }
    function bullets(items) {
        if (!bulletOpen) { out.push('<ul>'); bulletOpen = true; }
        out.push('<li>' + esc(items) + '</li>');
    }
    while (i < lines.length) {
        var ln = lines[i];
        var t = ln.trim();
        if (t === '') { closeBullets(); i++; continue; }

        /* numbered requirement item: "N. text" followed by indented fields */
        var m = t.match(/^(\d+)\.\s+(.*)$/);
        if (m && lines[i + 1] !== undefined && /^\s{3}\S/.test(lines[i + 1])) {
            closeBullets();
            var card = '<div class="item"><span class="num">' + m[1] + '.</span><b>' + esc(m[2]) + '</b>';
            i++;
            while (i < lines.length && /^\s{3}\S/.test(lines[i])) {
                var f = lines[i].trim();
                var fm = f.match(/^(Reference|Status|Evidence|Still needed|Note):\s*(.*)$/);
                if (fm && fm[1] === 'Status') card += '<div class="field">' + fm[1] + ': ' + badgeFor(fm[2]) + '</div>';
                else if (fm) card += '<div class="field"><b>' + fm[1] + ':</b> ' + esc(fm[2]) + '</div>';
                else card += '<div class="field">' + esc(f) + '</div>';
                i++;
            }
            card += '</div>';
            out.push(card);
            continue;
        }

        if (/^===\s*(.+?)\s*===?$/.test(t)) {
            closeBullets();
            out.push('<h2>' + esc(t.replace(/^===?\s*|\s*===?$/g, '')) + '</h2>');
        } else if (/^---\s*(.+?)\s*---$/.test(t)) {
            closeBullets();
            out.push('<h3>' + esc(t.replace(/^---\s*|\s*---$/g, '')) + '</h3>');
        } else if (/^STEP #/.test(t)) {
            closeBullets();
            out.push('<h3>' + esc(t) + '</h3>');
        } else if (i === 0 || (i < 3 && t === t.toUpperCase() && t.indexOf(':') < 0 && t.length > 6)) {
            closeBullets();
            out.push('<h1>' + esc(t) + '</h1>');
        } else if (/^-\s/.test(t)) {
            bullets(t.replace(/^-\s*/, ''));
        } else {
            /* key: value line gets a bold key */
            var kv = t.match(/^([A-Z0-9][^:]{2,70}):\s+(.+)$/);
            if (kv && !/^https?:/.test(kv[1]))
                out.push((bulletOpen ? '' : '') + '<p class="kv"><b>' + esc(kv[1]) + ':</b> ' + esc(kv[2]) + '</p>');
            else
                out.push('<p>' + esc(t) + '</p>');
        }
        i++;
    }
    closeBullets();
    return '<div class="page"><h1>' + esc(title) + '</h1>' +
           '<p class="stamp">Generated by UAS Guide (web) - ' + esc(new Date().toLocaleString()) + '</p>' +
           out.join('\n') + '</div>';
}

/* Standalone, self-contained HTML document for download / print. */
function reportDoc(title, text) {
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>' + esc(title) + '</title>\n<style>' + REPORT_CSS + '</style>\n</head>\n<body>' +
        reportToHtml(title, text) + '\n</body>\n</html>';
}

/* Report container: readable HTML view + copy/plain-text + both downloads. */
var reportSeq = 0;
/* Minimal standalone PDF writer (A4, Helvetica): title 15 pt, body
   10 pt, wrapped lines, page numbers. Pure ASCII via cp1252 octal
   escapes so the byte length equals the string length and the xref
   table stays correct - same approach as the app's reqstate.js. */
function pdfEsc(t) {
    var s = String(t === undefined || t === null ? '' : t), out = '';
    for (var i = 0; i < s.length; ++i) {
        var c = s.charCodeAt(i);
        if (c === 40 || c === 41 || c === 92) out += '\\' + s.charAt(i);
        else if (c >= 32 && c < 127) out += s.charAt(i);
        else if (c === 9 || c === 10 || c === 13) out += ' ';
        else if (c > 32 && c < 256) { var o = c.toString(8); while (o.length < 3) o = '0' + o; out += '\\' + o; }
        else out += '?';
    }
    return out;
}

function reportPdf(title, text) {
    var M = 40, W = 595, H = 842, chars = Math.floor((W - 2 * M) / 5.2);
    var pages = [], cur = '', y = 0;
    function draw(x, by, fs, f, s) {
        cur += 'BT /' + f + ' ' + fs + ' Tf 0 0 0 rg 1 0 0 1 ' + x + ' ' + by +
               ' Tm (' + pdfEsc(s) + ') Tj ET\n';
    }
    function start() { cur = ''; y = H - M - 10; }
    function flow(s, fs) {
        if (y - 12 < M + 26) { pages.push(cur); start(); }
        draw(M, y - fs, fs, 'F1', s);
        y -= fs + 3.5;
    }
    function wrap(t) {
        var out = [], line = '';
        String(t).split(' ').forEach(function (w) {
            while (w.length > chars) {
                if (line) { out.push(line); line = ''; }
                out.push(w.slice(0, chars)); w = w.slice(chars);
            }
            if ((line + (line ? ' ' : '') + w).length > chars) { out.push(line); line = w; }
            else line += (line ? ' ' : '') + w;
        });
        out.push(line);
        return out;
    }
    start();
    draw(M, y - 15, 15, 'F2', String(title || 'UAS Guide'));
    y -= 26;
    String(text || '').split('\n').forEach(function (l) {
        wrap(l).forEach(function (wl) { flow(wl, 10); });
    });
    pages.push(cur);
    var n = pages.length;
    for (var p = 0; p < n; ++p) {
        var pn = 'Page ' + (p + 1) + ' of ' + n;
        pages[p] += 'BT /F1 7 Tf 0.45 0.45 0.45 rg 1 0 0 1 ' + M + ' 26 Tm ' +
                    '(UAS Guide export - advisory guidance only) Tj ET\n';
        pages[p] += 'BT /F1 7 Tf 0.45 0.45 0.45 rg 1 0 0 1 ' +
                    (W - M - pn.length * 3.64) + ' 26 Tm (' + pdfEsc(pn) + ') Tj ET\n';
    }
    var out = '%PDF-1.4\n', offs = [];
    function addObj(id, body) {
        offs[id] = out.length;
        out += id + ' 0 obj\n' + body + '\nendobj\n';
    }
    var kids = [];
    for (var k = 0; k < n; ++k) kids.push((6 + 2 * k) + ' 0 R');
    addObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    addObj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
    addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    addObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');
    for (var q = 0; q < n; ++q) {
        var pid = 6 + 2 * q;
        addObj(pid, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ' +
                    '/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ' + (pid + 1) + ' 0 R >>');
        addObj(pid + 1, '<< /Length ' + (pages[q].length + 1) + ' >>\nstream\n' + pages[q] + '\nendstream');
    }
    var maxId = 5 + 2 * n, xrefPos = out.length;
    out += 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n';
    for (var id = 1; id <= maxId; ++id) {
        var o = String(offs[id]);
        while (o.length < 10) o = '0' + o;
        out += o + ' 00000 n \n';
    }
    out += 'trailer\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    return out;
}

function wireReport(container, text, title) {
    var ttl = title || 'UAS Guide report';
    var id = 'rp' + (++reportSeq);
    container.innerHTML = '<div class="reportView">' + reportToHtml(ttl, text) + '</div>' +
        '<div class="actions"><button class="copyBtn">Copy as text</button>' +
        '<button class="txtBtn">Download .txt</button>' +
        '<button class="htmlBtn">Download .html</button>' +
        '<button class="pdfBtn">Download .pdf</button></div>';
    container.querySelector('.copyBtn').onclick = function () {
        if (navigator.clipboard) navigator.clipboard.writeText(text);
    };
    container.querySelector('.txtBtn').onclick = function () {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        a.download = 'uas-guide-report.txt';
        a.click();
    };
    container.querySelector('.htmlBtn').onclick = function () {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([reportDoc(ttl, text)], { type: 'text/html' }));
        a.download = 'uas-guide-report.html';
        a.click();
    };
    container.querySelector('.pdfBtn').onclick = function () {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([reportPdf(ttl, text)], { type: 'application/pdf' }));
        a.download = 'uas-guide-report.pdf';
        a.click();
    };
}

/* ---------- Open category check (unchanged from v1.0) ---------- */

var openAnswers = null;

function resetOpenAnswers() {
    openAnswers = { massGrams: 0, maxSpeedMs: 0, vlos: true, maxHeightOk: true,
        dropObjects: false, overAssemblies: false, uninvolved30m: false, lowSpeed5ms: false,
        nearAssemblies150m: false, bvlos: false, classC5: false, classC6: false,
        controlledArea: false, sparselyPopulated: false, within1km: false };
}

function readOpenInputs() {
    openAnswers.massGrams = parseInt(el('oMass').value, 10) || 0;
    openAnswers.maxSpeedMs = parseFloat(el('oSpeed').value.replace(',', '.')) || 0;
    return openAnswers.massGrams > 0 && openAnswers.maxSpeedMs > 0;
}

function runOpenCheck() {
    if (!readOpenInputs()) {
        el('openResult').innerHTML = '<p class="warn">Enter the UA mass and maximum speed first.</p>';
        return;
    }
    var res = Logic.classify(openAnswers);
    var sts = (res.category === 'none') ? Logic.stsCheck(openAnswers) : null;
    var open = res.category !== 'none';

    saveHistoryItem({ t: new Date().toISOString(),
        verdict: open ? ('Open ' + res.category + (res.sub && res.sub !== res.category ? ' (' + res.sub + ')' : ''))
                      : (sts && sts.scenario ? sts.scenario : 'Specific - SORA'),
        answers: openAnswers });

    var h = '<p class="verdict ' + (open ? 'ok' : 'bad') + '">' +
        (open ? 'Fits Open subcategory ' + esc(res.category) + (res.sub === 'A3-fallback' ? ' (assigned via A3)' : '')
              : 'Does not fit the Open category - use SORA (Specific)') + '</p>';
    h += ul(res.reasons, 'reasons');
    if (!open && sts) {
        h += '<h4>Specific category - standard scenarios</h4>';
        if (!sts.scenario)
            h += '<p class="warn">None of STS-01, STS-02, PDRA-S01 or PDRA-S02 fits on these answers. Full SORA authorisation remains.</p>';
        h += ul(sts.reasons, 'reasons');
        if (sts.scenario) h += ul(stsConditionsFor(sts.scenario), 'conds');
        if (sts.scenario && sts.scenario.indexOf('STS') === 0) {
            h += '<h4>Declaration checklist (Appendix 2 and 5)</h4>';
            h += ul(declarationChecklist(), 'conds');
        }
    }
    if (open) {
        h += '<h4>Conditions and limitations (EU) 2019/947</h4>' + ul(conditionsFor(res.category, res.sub), 'conds');
        h += '<h4>Product requirements (EU) 2019/945</h4>' + ul(classLabelFor(res.sub), 'conds');
        h += '<h4>Operator and pilot (EU) 2019/947</h4>' + ul(operatorFor(res.category, res.sub), 'conds');
    }
    h += '<h4>Before flying (state operations)</h4>' +
        '<p class="small">This check is advisory. State flights fall outside Regulation (EU) 2019/947; the applicable military framework mirrors the Open category as MIL-UAS-OPEN (EDA Categorization Paper, 2024). Confirm the outcome with your aviation authority before operating.</p>';
    var report = buildReport(openAnswers, res, sts);
    h += '<div class="actions"><button id="oExport">Export report</button>' +
         '<button id="oNew">New check</button></div>' +
         '<div id="oReport" class="report" style="display:none"></div>';
    el('openResult').innerHTML = h;
    el('oExport').onclick = function () {
        var r = el('oReport');
        if (r.style.display === 'none') { wireReport(r, report, 'UAS Guide - Assessment report'); r.style.display = ''; }
        else r.style.display = 'none';
    };
    el('oNew').onclick = function () {
        resetOpenAnswers();
        el('oMass').value = ''; el('oSpeed').value = '';
        document.querySelectorAll('#openForm input[type=checkbox]').forEach(function (c) { c.checked = false; });
        el('vlos').checked = true; el('height').checked = true;
        el('openResult').innerHTML = '';
    };
    renderHistory();
}

function renderHistory() {
    var h = loadHistory();
    var box = el('history');
    if (!h.length) { box.innerHTML = ''; visible('historyWrap', false); return; }
    visible('historyWrap', true);
    box.innerHTML = h.map(function (i) {
        return '<li><span class="hdate">' + esc(i.t.slice(0, 16).replace('T', ' ')) + '</span> - ' + esc(i.verdict) + '</li>';
    }).join('');
}

/* ---------- Technical requirements for the UA (static reference tab) ---------- */

function renderUaReq() {
    var box = el('uaReqBox');
    if (!UaReq) return;
    box.innerHTML = UaReq.UA_REQ.map(function (s) {
        return '<h4>' + esc(s.title) + '</h4>' +
            '<p class="intro">' + esc(s.intro) + '</p>' +
            '<ul class="conds">' + s.items.map(function (it) {
                return '<li><b>' + esc(it.ref) + '</b>: ' + esc(it.text) +
                    (it.oso ? '<br><span class="small"><i>SAIL applicability: ' +
                        esc(Sora.osoLevelsText(it.oso)) + '</i></span>' : '') + '</li>';
            }).join('') + '</ul>';
    }).join('');
}

/* ---------- Operational volume diagram (SORA Main Body Figure 2) ---------- */

/* Schematic top view + side view of the operational volume, ground risk
 * buffer and adjacent area, labelled with the entered Step 1 dimensions
 * and the computed adjacent-area distance. a = { hFg, hCv, sCv, sGrb,
 * hAv, sAv, speedMs } (numbers, 0/undefined = not set); o = { adjacentKm,
 * containment, sail, compact }. */
function opVolumeHtml(a, o) {
    a = a || {};
    o = o || {};
    var adjKm = o.adjacentKm || (a.speedMs ? Sora.adjacentAreaKm(a.speedMs) : null);
    function f(v, unit) {
        return (typeof v === 'number' && v > 0) ? (v + ' ' + unit) : 'not set';
    }
    function lbl(x, y, strong, rest, fill) {
        return '<text x="' + x + '" y="' + y + '" font-size="12" fill="' + (fill || '#333') + '">' +
               '<tspan font-weight="bold">' + esc(strong) + '</tspan>' +
               (rest ? esc(' - ' + rest) : '') + '</text>';
    }
    function val(x, y, text) {
        return '<text x="' + x + '" y="' + y + '" font-size="11" fill="#666">' + esc(text) + '</text>';
    }
    /* --- top view (plan) --- */
    var s = '<svg viewBox="0 0 660 330" role="img" aria-label="Operational volume diagram" ' +
            'style="width:100%;max-width:660px;height:auto;display:block;margin:0.4rem auto 0.6rem;border:1px solid #d8dce2;border-radius:8px;background:#fff">';
    s += '<text x="165" y="305" text-anchor="middle" font-size="11" fill="#888">Top view</text>';
    s += '<text x="495" y="305" text-anchor="middle" font-size="11" fill="#888">Side view</text>';
    s += '<rect x="12" y="12" width="306" height="282" rx="16" fill="none" stroke="#9aa0a8" stroke-width="1.5" stroke-dasharray="6 4"/>';
    s += lbl(22, 30, 'Adjacent area');
    s += val(22, 45, adjKm ? adjKm + ' km around the operational volume (3 min at max speed)' : 'distance depends on the maximum speed');
    s += '<rect x="42" y="52" width="246" height="212" rx="12" fill="#fff3e0" stroke="#e0a458" stroke-width="1.5"/>';
    s += lbl(52, 70, 'Ground risk buffer');
    s += val(52, 85, 'S_GRBmax: ' + f(a.sGrb, 'm'));
    s += '<rect x="76" y="94" width="178" height="128" rx="10" fill="#e3edf7" stroke="#4a7fb5" stroke-width="1.5"/>';
    s += lbl(86, 112, 'Contingency volume');
    s += val(86, 127, 'S_CVmax: ' + f(a.sCv, 'm'));
    s += '<rect x="112" y="132" width="106" height="52" rx="6" fill="#e2f2e6" stroke="#4d9660" stroke-width="1.5"/>';
    s += '<text x="165" y="162" text-anchor="middle" font-size="12" font-weight="bold" fill="#2c5d3a">Flight geography</text>';
    /* --- side view (section) --- */
    s += '<line x1="352" y1="284" x2="648" y2="284" stroke="#666" stroke-width="2"/>';
    s += '<text x="500" y="298" text-anchor="middle" font-size="11" fill="#888">ground</text>';
    s += '<rect x="380" y="188" width="150" height="96" fill="#e2f2e6" stroke="#4d9660"/>';
    s += '<line x1="352" y1="188" x2="552" y2="188" stroke="#4d9660" stroke-dasharray="4 3"/>';
    s += lbl(560, 192, 'H_FGmax', f(a.hFg, 'm'), '#2c5d3a');
    s += '<rect x="364" y="128" width="182" height="156" fill="none" stroke="#4a7fb5" stroke-dasharray="5 3"/>';
    s += '<line x1="352" y1="128" x2="584" y2="128" stroke="#4a7fb5" stroke-dasharray="4 3"/>';
    s += lbl(352, 122, 'H_CVmax', f(a.hCv, 'm'), '#2a5d88');
    s += '<rect x="352" y="72" width="210" height="212" fill="none" stroke="#9aa0a8" stroke-dasharray="6 4"/>';
    s += '<line x1="352" y1="72" x2="618" y2="72" stroke="#9aa0a8" stroke-dasharray="4 3"/>';
    s += lbl(352, 66, 'H_AV (adjacent volume)', f(a.hAv, 'm'), '#555');
    s += '</svg>';

    /* --- 3D view (isometric, schematic, not to scale) --- */
    var CX = 270, GY = 296, WAA = 150, WGRB = 110, WCV = 75, WFG = 42;
    var zAv = a.hAv > 0 ? 92 : 0, zCv = a.hCv > 0 ? 64 : 0, zFg = a.hFg > 0 ? 44 : 0;
    function p3(x, y, z) { return [CX + (x - y) * 0.866, GY - (x + y) * 0.5 - (z || 0)]; }
    function rhomb(w, z, fill, stroke, dash, sw) {
        var c = [[w, w], [w, -w], [-w, -w], [-w, w]].map(function (pt) {
            var q = p3(pt[0], pt[1], z);
            return q[0].toFixed(1) + ',' + q[1].toFixed(1);
        });
        return '<polygon points="' + c.join(' ') + '"' + (fill ? ' fill="' + fill + '"' : ' fill="none"') +
               ' stroke="' + stroke + '" stroke-width="' + (sw || 1) + '"' +
               (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    }
    function edge3(x, y, z1, z2, stroke, dash) {
        var a1 = p3(x, y, z1), b1 = p3(x, y, z2);
        return '<line x1="' + a1[0].toFixed(1) + '" y1="' + a1[1].toFixed(1) + '" x2="' + b1[0].toFixed(1) + '" y2="' + b1[1].toFixed(1) + '" stroke="' + stroke + '" stroke-width="1"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    }
    function lblStart(x, y, strong, rest, fill) {
        return '<text x="' + x + '" y="' + y + '" text-anchor="start" font-size="11" fill="' + (fill || '#333') + '">' +
               '<tspan font-weight="bold">' + esc(strong) + '</tspan>' +
               (rest ? esc(' - ' + rest) : '') + '</text>';
    }
    var s3 = '<svg viewBox="0 0 660 486" role="img" aria-label="Operational volume 3D view" ' +
             'style="width:100%;max-width:660px;height:auto;display:block;margin:0.6rem auto 0.4rem;border:1px solid #d8dce2;border-radius:8px;background:#fff">';
    s3 += '<text x="330" y="474" text-anchor="middle" font-size="11" fill="#888">3D view (schematic, not to scale)</text>';
    /* ground footprints, outermost first */
    s3 += rhomb(WAA, 0, '#f5f6f7', '#9aa0a8', '6 4', 1.5);
    s3 += rhomb(WGRB, 0, '#fff3e0', '#e0a458', null, 1);
    s3 += rhomb(WCV, 0, '#e3edf7', '#4a7fb5', null, 1);
    s3 += rhomb(WFG, 0, '#e2f2e6', '#4d9660', null, 1);
    /* flight geography prism (solid green) */
    if (zFg > 0) {
        [[WFG, WFG], [WFG, -WFG], [-WFG, -WFG], [-WFG, WFG]].forEach(function (c) {
            s3 += edge3(c[0], c[1], 0, zFg, '#4d9660');
        });
        s3 += rhomb(WFG, zFg, '#e2f2e6', '#4d9660', null, 1.5);
    }
    /* contingency volume prism (dashed blue) */
    if (zCv > 0) {
        [[WCV, WCV], [WCV, -WCV], [-WCV, -WCV], [-WCV, WCV]].forEach(function (c) {
            s3 += edge3(c[0], c[1], 0, zCv, '#4a7fb5', '4 3');
        });
        s3 += rhomb(WCV, zCv, null, '#4a7fb5', '5 3', 1);
    }
    /* adjacent volume ceiling plane (dashed grey) */
    if (zAv > 0)
        s3 += rhomb(WAA, zAv, null, '#9aa0a8', '6 4', 1);
    /* zone labels at each band's top corner */
    s3 += lbl(CX + 10, GY - WAA - 4, 'Adjacent area',
        adjKm ? adjKm + ' km' + (a.sAv ? ', S_AV ' + Math.round(a.sAv) + ' m' : '') : 'distance depends on speed', '#555');
    s3 += lbl(CX + 10, GY - WGRB - 4, 'Ground risk buffer', 'S_GRBmax: ' + f(a.sGrb, 'm'), '#a06a1e');
    s3 += lbl(CX + 10, GY - WCV - 4, 'Contingency volume', 'S_CVmax: ' + f(a.sCv, 'm'), '#2a5d88');
    /* flight geography label on its top face (or footprint when no height) */
    s3 += '<text x="' + CX + '" y="' + (GY - zFg - 14) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#2c5d3a">Flight geography</text>';
    s3 += '<text x="' + CX + '" y="' + (GY - zFg + 2) + '" text-anchor="middle" font-size="11" fill="#2c5d3a">H_FGmax: ' + esc(f(a.hFg, 'm')) + '</text>';
    /* height labels at the right corners of the ceiling planes
     * (H_FGmax is already labelled on the flight geography top face) */
    if (zAv > 0)
        s3 += lblStart(CX + 266, GY - zAv + 4, 'H_AV', f(a.hAv, 'm'), '#555');
    if (zCv > 0)
        s3 += lblStart(CX + 136, GY - zCv + 4, 'H_CVmax', f(a.hCv, 'm'), '#2a5d88');
    s3 += '</svg>';
    /* --- legend --- */
    var li = [];
    li.push('<strong>Flight geography</strong>: where the operation is planned. Height H_FGmax ' + esc(f(a.hFg, 'm')) + '.');
    li.push('<strong>Contingency volume</strong>: surrounds the flight geography - the UA is brought back or the flight ended here. Height H_CVmax ' + esc(f(a.hCv, 'm')) + ', width S_CVmax ' + esc(f(a.sCv, 'm')) + '.');
    li.push('<strong>Ground risk buffer</strong>: around the contingency volume, sized for the required containment (1:1 rule at low robustness). Width S_GRBmax ' + esc(f(a.sGrb, 'm')) + '.');
    li.push('<strong>Operational volume</strong> = flight geography + contingency volume (+ its ground risk buffer around it).');
    li.push('<strong>Adjacent area / adjacent volume</strong>: everything the UA could reach in 3 minutes at maximum speed - ' +
            (adjKm ? '<strong>' + adjKm + ' km</strong> laterally' : 'distance depends on the maximum speed') +
            ', up to H_AV ' + esc(f(a.hAv, 'm')) + ' vertically. The population limits here decide the containment robustness (Step 8).');
    if (o.containment)
        li.push('<strong>Required containment robustness</strong>: ' + esc(o.containment) + '.');
    var h = '<h4>Operational volume, buffers and adjacent area</h4>' + s + s3;
    if (!o.compact)
        h += '<p class="small">Schematic view (not to scale). Enter the real dimensions in Step 1 of the wizard to see them here and in the application text.</p>';
    h += '<ul class="reasons">' + li.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>';
    return h;
}

/* ---------- Which category fits? (matcher) ---------- */

function parseNum(s) {
    var v = parseFloat(String(s).replace(/,/g, '.'));
    return isNaN(v) ? null : v;
}

function collectMatch() {
    var opIdx = parseInt(el('mOpType').value, 10);
    var classIdx = parseInt(el('mClass').value, 10);
    var opType = ['VLOS', 'EVLOS', 'BVLOS'][opIdx];
    return {
        massKg: parseNum(el('mMass').value),
        speedMs: parseNum(el('mSpeed').value),
        vlos: opType === 'VLOS',
        bvlos: opType === 'BVLOS',
        maxHeightOk: el('mHeight').checked,
        overAssemblies: el('mAssemblies').checked,
        dropObjects: el('mDrop').checked,
        uninvolved30m: el('m30').checked,
        lowSpeed5ms: el('mLow').checked,
        nearAssemblies150m: el('m150').checked,
        controlledArea: el('mControlled').checked,
        sparselyPopulated: el('mSparse').checked,
        within1km: el('m1km').checked,
        swarm: el('mSwarm').checked,
        classC5: classIdx === 6,
        classC6: classIdx === 7,
        classMarked: classIdx >= 1 && classIdx <= 5,
        classIdx: classIdx,
        opType: opType,
        dimM: parseNum(el('mDim').value),
        hFg: parseNum(el('mHfg').value),
        hCv: parseNum(el('mHcv').value),
        sCv: parseNum(el('mScv').value),
        hAv: parseNum(el('mHav').value),
        grbMethod: el('mGrb').value,
        sGrbCustom: parseNum(el('mSgrb').value)
    };
}

var lastMatchData = null;

function recalcMatch() {
    /* Do not re-render while the user types evidence into the checklist */
    var ae = document.activeElement;
    if (ae && el('matchResult').contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'))
        return;
    var d = collectMatch();
    lastMatchData = d;
    var match = Cat.matchCategory(d);
    var qc = (d.massKg !== null && d.speedMs !== null)
        ? Sora.quickCheck({ dimM: d.dimM !== null ? d.dimM : 0.9, speedMs: d.speedMs,
            mtomG: Math.round(d.massKg * 1000), opType: d.opType,
            popIdx: parseInt(el('mGround').value, 10) - 1,
            airIdx: parseInt(el('mAir').value, 10) - 1,
            m: { m1a: 'none', m1b: 'none', m1c: 'none', m2: 'none' },
            strat: { vlosCrew: d.opType !== 'BVLOS', other: false } })
        : null;
    renderMatch(d, match, qc);
}

function renderMatch(d, match, qc) {
    var h = '';
    if (match.warnings.length) h += '<p class="warn">' + match.warnings.map(esc).join('<br>') + '</p>';
    if (match.speedWarnings.length) h += '<p class="warn">' + match.speedWarnings.map(esc).join('<br>') + '</p>';

    h += '<h4>Closest category</h4>';
    h += '<p class="verdict ' + (match.verdict.status === 'unknown' ? 'warnv' : 'ok') + '">' +
        (match.verdict.status === 'unknown' ? 'Cannot conclude yet' : esc(match.verdict.label)) + '</p>';
    if (match.verdict.status === 'unknown')
        h += '<p class="warn">Fill in the missing data at the bottom to get a definite verdict.</p>';
    h += ul(match.verdict.reasons, 'reasons');

    h += '<div class="actions"><button id="mReqBtn">Technical requirements for the UA</button></div>' +
         '<div id="reqPanel"></div>';

    h += '<h4>The category ladder</h4><p class="small">Each category, lightest first. Tap one to see why it fits or what blocks it:</p>';
    h += match.rows.map(function (row) {
        var badge = row.status === 'yes' ? '[FITS]' : row.status === 'unknown' ? '[?]' :
                    row.status === 'fallback' ? '[FALLBACK]' : '[BLOCKED]';
        var cls = row.status === 'yes' ? 'rowyes' : row.status === 'no' ? 'rowno' : 'rowunk';
        var body = row.reasons.concat(row.changes.map(function (c) { return 'To reach it: ' + c; }));
        return '<details class="ladder ' + cls + '"><summary>' + esc(badge + '  ' + row.label) + '</summary>' +
               ul(body, 'reasons') + '</details>';
    }).join('');

    if (qc && qc.error === '') {
        h += '<h4>Specific category: SORA estimate</h4>';
        h += '<p class="verdict ok">SAIL ' + (qc.ready ? esc(qc.sail) : esc(qc.range.min) + ' to ' + esc(qc.range.max)) + '</p>';
        if (!qc.ready && qc.reach.length) {
            h += '<p class="small">Ways to reach a lower SAIL:</p>' + ul(qc.reach.map(function (r) {
                return 'to SAIL ' + r.sail + ': ' + r.label;
            }), 'reasons');
        }
        if (qc.contain) h += '<p class="small">' + esc(qc.contain.text) + '</p>';
        var adjKm2 = qc.contain ? qc.contain.adjacentKm : null;
        var volA = {
            hFg: d.hFg, hCv: d.hCv, sCv: d.sCv, hAv: d.hAv,
            sGrb: d.grbMethod === 'custom' ? d.sGrbCustom
                : (d.grbMethod === 'ballistic' && d.hCv > 0 && d.speedMs > 0
                   ? Math.round(d.speedMs * Math.sqrt(2 * d.hCv / 9.81) * 10) / 10
                   : d.hCv),
            sAv: adjKm2 ? Math.round(adjKm2 * 1000) : null,
            speedMs: d.speedMs
        };
        h += opVolumeHtml(volA, { adjacentKm: adjKm2, compact: true });
        h += '<p class="small">Advisory estimate only. The full SORA wizard is on the SORA tab.</p>';
    } else if (qc && qc.error !== '') {
        h += '<h4>Specific category: SORA estimate</h4><p class="warn">' + esc(qc.error) + '</p>' +
             '<p class="small">Outside SORA\'s scope this points to the certified category - a certified UA and operator are required.</p>';
    }

    if (match.missing.length) {
        h += '<h4>Missing data</h4>' + ul(match.missing, 'reasons');
    }
    el('matchResult').innerHTML = h;
    el('mReqBtn').onclick = function () { renderReqPanel(match.verdict.id, d); };
}

/* ---------- Technical requirements checklist (MatchReqPage mirror) ---------- */

function droneList() { return lsJson('uasguide_drones', []); }

function hydrateSharedReqState() {
    var saved = lsJson('uasguide_req_shared', null);
    if (!saved) return;
    Object.keys(saved.checked || {}).forEach(function (k) {
        var p = k.split(':');
        ReqState.setStatus(p[0], p[1], p[2], 'doc');
    });
    Object.keys(saved.ok || {}).forEach(function (k) {
        var p = k.split(':');
        ReqState.setStatus(p[0], p[1], p[2], 'ok');
    });
    Object.keys(saved.evidence || {}).forEach(function (k) {
        var p = k.split(':');
        if (saved.evidence[k]) ReqState.setEvidence(p[0], p[1], p[2], saved.evidence[k]);
    });
}

function saveReqStateNow() {
    if (ReqState.droneName() !== '')
        lsSet('uasguide_drone:' + ReqState.droneName(), ReqState.droneJson());
    else {
        var c = ReqState.cur();
        lsSet('uasguide_req_shared', JSON.stringify({ checked: c.checked, ok: c.ok, evidence: c.evidence }));
    }
}

var reqVerdictId = 'UNKNOWN';

function renderReqPanel(verdictId, matchData) {
    reqVerdictId = verdictId;
    var entry = Cat.uaReq(verdictId);
    var panel = el('reqPanel');
    if (!entry) { panel.innerHTML = ''; return; }
    var lbl = (verdictId === 'STS01' || verdictId === 'STS02')
        ? Cat.verdictLabel(verdictId, matchData) : entry.label;
    var secs = Cat.reqSections(entry, matchData);
    var notes = Cat.reqNotes(entry, matchData);

    var h = '<h4>Technical requirements for the UA: ' + esc(lbl) + '</h4>';
    h += '<p class="small">' + esc(entry.intro) + '</p>';

    /* Drone selector */
    var drones = droneList();
    var cur = ReqState.droneName();
    h += '<label class="field" for="reqDroneSel">Checklist for:</label>' +
         '<select id="reqDroneSel"><option value="">No specific drone</option>' +
         drones.map(function (n) { return '<option value="' + esc(n) + '"' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') +
         '</select>' +
         '<div class="actions"><input type="text" id="reqNewDrone" placeholder="New drone name, e.g. Hexa 1">' +
         '<button id="reqAddDrone">Add drone</button>' +
         '<button id="reqDelDrone">Remove current</button></div>' +
         '<p class="small">Keep this checklist per drone: each drone keeps its own answers and evidence in this browser, and the export says which drone it is for. \'No specific drone\' is the shared checklist.</p>';

    if (verdictId === 'SORA') {
        var ts = lsJson('uasguide_req_sail', null) || '';
        var sailOpts = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
        h += '<label class="field" for="reqSailSel">Aiming at SAIL (OSO relevance):</label>' +
             '<select id="reqSailSel">' + sailOpts.map(function (s) {
                 return '<option value="' + s + '"' + (s === ts ? ' selected' : '') + '>' +
                     (s === '' ? 'Unknown / decide later' : 'SAIL ' + s) + '</option>';
             }).join('') + '</select>' +
             '<p class="small">Pick the SAIL you are aiming at: each design-related OSO then shows whether it is required at that SAIL and at which robustness level. The full applicability is shown under every OSO row.</p>';
    }

    if (notes.length) h += '<p class="note">' + notes.map(esc).join('<br>') + '</p>';

    h += '<p class="reqcount" id="reqCount"></p>' +
         '<p class="small">Answer every requirement with one of three statuses: tap \'Change status\' to cycle between documented, complied without documentation (you meet it in practice but need proof) and not complied. Evidence / appendix: write what proves each requirement - e.g. \'DoC\', \'manual 7.2\', \'weighed 12.11\' or \'Bilag 3: weight log\'. Everything you enter goes into the exported requirements-and-evidence table.</p><div class="reqs" id="reqList"></div>' +
         '<div class="actions"><button id="reqExport">Export checklist</button></div>' +
         '<div id="reqExportBox" class="report" style="display:none"></div>' +
         '<p class="small">Advisory only - the class requirements live in the Annex to Delegated Regulation (EU) 2019/945 and the operational rules in Regulation (EU) 2019/947; the SORA references follow JARUS SORA 2.5 (2024).</p>';
    panel.innerHTML = h;

    renderReqItems(entry, secs, matchData);

    el('reqDroneSel').onchange = function () { selectDrone(el('reqDroneSel').value, verdictId, matchData); };
    if (verdictId === 'SORA') {
        el('reqSailSel').onchange = function () {
            var s = el('reqSailSel').value;
            if (s) lsSet('uasguide_req_sail', JSON.stringify(s)); else lsDel('uasguide_req_sail');
            renderReqItems(entry, secs, matchData);
        };
    }
    el('reqAddDrone').onclick = function () {
        var nm = el('reqNewDrone').value.trim();
        if (!nm) return;
        var dl = droneList();
        if (dl.indexOf(nm) < 0) { dl.push(nm); lsSet('uasguide_drones', JSON.stringify(dl)); lsSet('uasguide_drone:' + nm, '{"checked":{},"ok":{},"evidence":{}}'); }
        selectDrone(nm, verdictId, matchData);
    };
    el('reqDelDrone').onclick = function () {
        var n = ReqState.droneName();
        if (!n) return;
        if (!window.confirm('Remove \'' + n + '\' and its saved answers?')) return;
        lsDel('uasguide_drone:' + n);
        ReqState.forgetDrone(n);
        lsSet('uasguide_drones', JSON.stringify(droneList().filter(function (x) { return x !== n; })));
        selectDrone('', verdictId, matchData);
    };
    el('reqExport').onclick = function () {
        var box = el('reqExportBox');
        var display = buildReqDisplay(entry, matchData);
        wireReport(box, ReqState.exportText(display), 'UAS Guide - Requirements and evidence');
        box.style.display = '';
    };
}

function buildReqDisplay(entry, matchData) {
    var lbl = (reqVerdictId === 'STS01' || reqVerdictId === 'STS02')
        ? Cat.verdictLabel(reqVerdictId, matchData) : entry.label;
    return { id: entry.id, label: lbl, intro: entry.intro,
             notes: Cat.reqNotes(entry, matchData),
             sections: Cat.reqSections(entry, matchData) };
}

function selectDrone(name, verdictId, matchData) {
    ReqState.setDrone(name);
    if (name !== '') ReqState.loadDrone(name, lsGet('uasguide_drone:' + name) || '{"checked":{},"ok":{},"evidence":{}}');
    renderReqPanel(verdictId, matchData);
    if (name !== '') el('reqDroneSel').value = name;
}

function renderReqItems(entry, secs, matchData) {
    var h = '';
    var sailSel = el('reqSailSel') ? el('reqSailSel').value : '';
    secs.forEach(function (sec) {
        h += '<h5>' + esc(sec.title) + '</h5>';
        sec.items.forEach(function (it) {
            var st = ReqState.statusOf(reqVerdictId, it.s, it.i);
            var ev = ReqState.getEvidence(reqVerdictId, it.s, it.i) || '';
            h += '<div class="reqitem2"' + (it.oso !== undefined && Sora.osoRelevanceText(it.oso, sailSel).indexOf('Not required') === 0 ? ' style="opacity:0.45"' : '') + ' data-s="' + it.s + '" data-i="' + it.i + '">' +
                 '<div class="reqtext"><strong>' + esc(it.req) + '</strong> <em>' + esc(it.ref) + '</em>' +
                 (st === 'missing' && it.mit !== undefined ? '<br><span class="small">If not complied: ' + esc(it.mit) + '</span>' : '') +
                 (st === 'ok' ? '<br><span class="small">Still needed: documentation proving this - a measurement, test record or appendix.</span>' : '') +
                 (it.oso !== undefined
                     ? '<br><span class="small">SAIL applicability: ' + esc(Sora.osoLevelsText(it.oso)) + '</span>' +
                       (Sora.osoRelevanceText(it.oso, sailSel)
                           ? '<br><span class="small"' +
                             (Sora.osoRelevanceText(it.oso, sailSel).indexOf('Not required') === 0
                                 ? ' style="color:var(--mut)"' : '') +
                             '><b>' + esc(Sora.osoRelevanceText(it.oso, sailSel)) + '</b></span>'
                           : '')
                     : '') +
                 '</div>' +
                 '<div class="status st-' + st + '">' +
                 (st === 'doc' ? 'DOCUMENTED' : st === 'ok' ? 'COMPLIED - met in practice, documentation still missing' : 'NOT COMPLIED') +
                 '</div>' +
                 '<div class="actions"><button class="cycleBtn">Change status</button></div>' +
                 '<input type="text" class="evField" placeholder="Evidence / appendix (optional)" value="' + esc(ev) + '">' +
                 '</div>';
        });
    });
    el('reqList').innerHTML = h;

    var done = ReqState.countChecked({ sections: secs, id: reqVerdictId });
    var okc = ReqState.countOk({ sections: secs, id: reqVerdictId });
    var total = ReqState.countTotal({ sections: secs, id: reqVerdictId });
    el('reqCount').textContent = 'Documented: ' + done + ', complied without documentation: ' + okc +
        ', not complied: ' + (total - done - okc) + ', of ' + total + ' requirements';

    el('reqList').querySelectorAll('.cycleBtn').forEach(function (b) {
        b.onclick = function () {
            var row = b.closest('.reqitem2');
            ReqState.cycleStatus(reqVerdictId, row.getAttribute('data-s'), row.getAttribute('data-i'));
            saveReqStateNow();
            renderReqItems(entry, secs, matchData);
        };
    });
    el('reqList').querySelectorAll('.evField').forEach(function (f) {
        f.addEventListener('input', function () {
            var row = f.closest('.reqitem2');
            ReqState.setEvidence(reqVerdictId, row.getAttribute('data-s'), row.getAttribute('data-i'), f.value);
            saveReqStateNow();
        });
    });
}

/* ---------- SORA 2.5 wizard (SoraOp/Ground/Air/Result mirror) ---------- */

var soraA = null;

function resetSoraAnswers() {
    soraA = {
        operator: '', manufacturer: '', model: '',
        config: 'Multirotor', opType: 'VLOS', propulsion: 'Electric',
        tethered: false, dangerousGoods: false, multiUa: false,
        dimM: 0, mtomKg: 0, mtomG: 0, speedMs: 0,
        hFg: 0, hCv: 0, sCv: 0, sGrb: 0, hAv: 0, sAv: 0,
        desc: '',
        popIdx: 4,
        mitigations: { m1a: 'none', m1b: 'none', m1c: 'none', m2: 'none' },
        air: { atypical: false, airportEnv: false, controlled: false, tmz: false, urban: true, above150m: false, aboveFL600: false },
        strategic: { vlosCrew: false, other: false },
        shelterAdjacent: false,
        limitCol: -1
    };
}

var MIT_DESC = {
    m1a: { none: 'No sheltering claimed. Typical when flying over open-air assemblies of people or areas without shelter.',
           low: 'Low (-1): the area generally consists of structures providing shelter and, on average, a vast majority of uninvolved people are expected to be under a structure. Your UA should not be expected to penetrate structures. Claimed from the environment alone, with no operational restrictions added. Can be combined with M1(B).',
           medium: 'Medium (-2): as low, plus time-based arguments - you restrict operating times and show that an even greater proportion of uninvolved people are sheltered. Cannot be combined with M1(B) mitigations.' },
    m1b: { none: 'No operational restrictions claimed to reduce the number of people at risk.',
           medium: 'Medium (-1): space-time restrictions (e.g. a market square when not crowded, industrial area at night or at weekends, temporal density data) show that the actual density during the operation is at least one population band lower than in Step 2 (~90%).',
           high: 'High (-2): as medium, but the restrictions lower the at-risk population by at least two population bands (~99%), and the data sources and methods are accepted by the competent authority.' },
    m1c: { none: 'No ground observation during the operation.',
           low: 'Low (-1): the remote crew or a system observes the vast majority of the overflown area, identifies uninvolved people and areas of lower risk, and the pilot adjusts the flight path accordingly. Technical means (cameras, ground observers with radios) must allow reliable detection. Only robustness level available.' },
    m2: { none: 'Nothing reduces the UA impact dynamics after loss of control.',
          medium: 'Medium (-1): the UA reduces impact lethality or the critical area after loss of control (parachute, autorotation, frangible parts, stalled descent) with supporting evidence from testing, analysis or simulation. Crew trained if activation is manual. Recheck the ground risk buffer if the descent behaviour changes.',
          high: 'High (-2): as medium with high reliability - typically automatic activation with demonstrated reliability and adequate evidence.' }
};

function numField(id) { return parseFloat(String(el(id).value).replace(/,/g, '.')) || 0; }

function collectSoraStep1() {
    soraA.operator = el('sOperator').value;
    soraA.manufacturer = el('sManufacturer').value;
    soraA.model = el('sModel').value;
    var configs = ['Conventional airplane', 'Helicopter', 'Multirotor', 'Hybrid/VTOL', 'Lighter than air', 'Other'];
    var propulsions = ['Electric', 'Combustion', 'Hybrid', 'Other'];
    var opTypes = ['VLOS', 'EVLOS', 'BVLOS'];
    soraA.config = configs[parseInt(el('sConfig').value, 10)];
    soraA.opType = opTypes[parseInt(el('sOpType').value, 10)];
    soraA.propulsion = propulsions[parseInt(el('sPropulsion').value, 10)];
    soraA.tethered = el('sTethered').checked;
    soraA.dangerousGoods = el('sDangerous').checked;
    soraA.multiUa = el('sMultiUa').checked;
    soraA.dimM = numField('sDim');
    soraA.mtomKg = numField('sMass');
    soraA.mtomG = Math.round(soraA.mtomKg * 1000);
    soraA.speedMs = numField('sSpeed');
    soraA.hFg = numField('sHFg');
    soraA.hCv = numField('sHCv');
    soraA.sCv = numField('sSCv');
    soraA.sGrb = numField('sSGrb');
    soraA.hAv = numField('sHAv');
    soraA.sAv = numField('sSAv');
    soraA.grbMethod = el('sGrbMethod').value;
    soraA.desc = el('sDesc').value;
    soraA.popIdx = parseInt(el('sPop').value, 10);
}

function recalcSora() {
    collectSoraStep1();

    /* SORA 2.5 volume-size suggestions (1:1 rule + adjacent area) */
    var sug = Sora.opVolumeDims(soraA.hCv, soraA.speedMs);
    el('sSugHint').innerHTML = sug.notes.map(function (n) { return esc(n); }).join('<br>');
    var volWarn = Sora.opVolumeWarnings(soraA);
    el('sVolWarn').innerHTML = volWarn.map(function (w) { return '<p class="warn">' + esc(w) + '</p>'; }).join('');
    /* Live operational volume diagram under the Step 1 inputs (web v1.3.2) */
    el('sVolDiagram').innerHTML = opVolumeHtml(soraA, { compact: true });
    ['m1a', 'm1b', 'm1c', 'm2'].forEach(function (k) {
        soraA.mitigations[k] = el('s' + k).value;
        var dEl = el('s' + k + 'Desc');
        if (dEl) dEl.textContent = MIT_DESC[k][soraA.mitigations[k]] || '';
    });
    ['atypical', 'airportEnv', 'controlled', 'tmz', 'urban', 'above150m', 'aboveFL600'].forEach(function (k) {
        soraA.air[k] = el('sAir_' + k).checked;
    });
    soraA.strategic.vlosCrew = el('sVlos').checked;
    soraA.strategic.other = el('sOther').checked;
    soraA.shelterAdjacent = el('sShelter').checked;

    /* Live intermediate displays */
    var ig = null, grc = null;
    if (soraA.dimM > 0 && soraA.speedMs > 0 && soraA.mtomG > 0) {
        ig = Sora.computeIgrc({ dimM: soraA.dimM, speedMs: soraA.speedMs, mtomG: soraA.mtomG, popIdx: soraA.popIdx });
        el('sIgrc').textContent = 'Intrinsic ground risk class: iGRC ' + ig.igrc +
            (ig.note ? '  (' + ig.note + ')' : '');
        grc = Sora.finalGrc(ig.igrc, ig.col, soraA.mitigations);
        el('sGrc').textContent = 'Final ground risk class: GRC ' + grc.grc;
        var notes = (ig.note ? [ig.note] : []).concat(Sora.mitigationWarnings(soraA.mitigations));
        if (grc.outOfScope)
            notes.push('Final GRC above 7 - outside the scope of SORA. Discuss the certified category with the competent authority.');
        el('sGrcNotes').innerHTML = notes.map(function (n) { return '<p class="warn">' + esc(n) + '</p>'; }).join('');
    } else {
        el('sIgrc').textContent = 'Enter dimension, mass and speed to compute the iGRC.';
        el('sGrc').textContent = '';
        el('sGrcNotes').innerHTML = '';
    }
    var iArc = Sora.initialArc(soraA.air);
    var rArc = Sora.residualArc(iArc, soraA.strategic);
    el('sInitialArc').textContent = 'Initial air risk class: ' + Sora.ARC_LABELS[iArc];
    el('sResidualArc').textContent = 'Residual air risk class: ' + Sora.ARC_LABELS[rArc];
    var note = Sora.residualArcNote(iArc, soraA.strategic);
    el('sArcNote').textContent = note || '';
    var tm = Sora.tmpr(rArc, soraA.opType);
    el('sTmpr').textContent = 'Requirement: ' + tm.req + '  |  Robustness: ' + tm.robustness;

    /* Result: settle limitCol, then analyse */
    var valid = soraA.dimM > 0 && soraA.mtomKg > 0 && soraA.speedMs > 0;
    var shelterRow = el('sShelterRow');
    if (soraA.dimM > 1 && soraA.dimM <= 3) shelterRow.style.display = '';
    else shelterRow.style.display = 'none';

    if (!valid) {
        el('soraResult').innerHTML = '<p class="warn">Fill in the UAS data (Step 1) to derive the SAIL and the containment requirements.</p>';
        return;
    }
    var t = Sora.containmentTable(soraA.dimM, soraA.shelterAdjacent);
    var labels = t.cols.map(function (c) { return Sora.limitLabel(c); });
    var sel = el('sLimit');
    if (sel.options.length !== labels.length || Array.prototype.some.call(sel.options, function (o, i) { return o.textContent !== labels[i]; })) {
        sel.innerHTML = labels.map(function (l, i) { return '<option value="' + i + '">' + esc(l) + '</option>'; }).join('');
    }
    if (soraA.limitCol < 0 || soraA.limitCol >= labels.length) soraA.limitCol = Math.max(0, labels.length - 1);
    sel.value = String(soraA.limitCol);
    if (el('sLimitRow')) visible('sLimitRow', soraA.mtomG > 250);

    var r = Sora.analyse(soraA);
    renderSoraResult(r, t, labels);
    lsSet('uasguide_sora_input', JSON.stringify({
        operator: soraA.operator, manufacturer: soraA.manufacturer, model: soraA.model,
        config: soraA.config, opType: soraA.opType, propulsion: soraA.propulsion,
        tethered: soraA.tethered, dangerousGoods: soraA.dangerousGoods, multiUa: soraA.multiUa,
        dimM: soraA.dimM, mtomKg: soraA.mtomKg, speedMs: soraA.speedMs,
        hFg: soraA.hFg, hCv: soraA.hCv, sCv: soraA.sCv, sGrb: soraA.sGrb, hAv: soraA.hAv, sAv: soraA.sAv,
        desc: soraA.desc, popIdx: soraA.popIdx, mitigations: soraA.mitigations,
        air: soraA.air, strategic: soraA.strategic, shelterAdjacent: soraA.shelterAdjacent,
        limitCol: soraA.limitCol
    }));
}

function renderSoraResult(r, contTable, labels) {
    var h = '';
    if (r.sail.sail === null) {
        h += '<p class="warn">No SAIL could be derived - the operation is outside the scope of SORA. Discuss the certified category or an alternative method with the competent authority.</p>';
        el('soraResult').innerHTML = h;
        return;
    }
    h += '<h4>Step 7 - SAIL</h4>';
    h += '<p class="verdict ok">SAIL ' + esc(r.sail.sail) + '</p>';
    h += '<p class="small">Final GRC ' + r.grc.grc + ' x residual ARC ' + r.residualArc +
         ' (Main Body Table 7). The SAIL drives the OSO robustness levels and the evidence expected in Phase 2.</p>';
    r.mitWarnings.forEach(function (w) { h += '<p class="warn">' + esc(w) + '</p>'; });
    Sora.opVolumeWarnings(soraA).forEach(function (w) { h += '<p class="warn">' + esc(w) + '</p>'; });

    h += opVolumeHtml(soraA, {
        adjacentKm: r.adjacentKm,
        containment: r.smallUa ? 'Low (UA of 250 g or less)' :
            (r.containment.outOfScope ? 'out of scope for this combination' : r.containment.level)
    });

    h += '<h4>Step 8 - Containment</h4>';
    h += '<p class="small">Adjacent area: ' + r.adjacentKm + ' km from the operational volume (3 minutes at maximum speed, min 5 km, max 35 km).</p>';
    if (r.smallUa) {
        h += '<p class="verdict ok">UA is 250 g or less: low containment robustness with no required operational limits for the population in the adjacent area.</p>';
    } else {
        h += '<p class="small">Choose the operational limits you commit to for the adjacent area (average population density and outdoor assemblies within 1 km of the operational volume).</p>';
        if (r.containment.outOfScope)
            h += '<p class="verdict bad">Out of scope for this combination - adjust the operational limits or the location, or discuss with the authority.</p>';
        else
            h += '<p class="verdict ok">Required containment robustness: ' + esc(r.containment.level) + ' (Table ' + contTable.id + ', ' + esc(labels[soraA.limitCol]) + ')</p>';
        h += '<p class="small">Criteria per Annex E section E.4: Low - no probable single failure exits the operational volume (or <= 1E-3/FH) + immediate end of flight on exit + 1:1 ground risk buffer. Medium adds: no remote single failure exits the volume (or <= 1E-4/FH) and containment of the ground risk buffer (e.g. independent FTS). High: automated activation and a factor-10 lower exit probability. Medium/high may require a bigger ground risk buffer - recheck Step 2 if so.</p>';
    }

    h += '<h4>Step 9 - Operational safety objectives</h4>';
    h += '<p class="small">Required robustness per OSO (Main Body Table 14, criteria per Annex E). Tap an OSO to see what it covers and what evidence is expected:</p>';
    if (r.sailIdx >= 0) {
        h += Sora.OSOS.map(function (o) {
            var id = 'OSO#' + (o.id < 10 ? '0' : '') + o.id + ' ' + o.text + ': ' + o.levels[r.sailIdx];
            return '<details class="ladder"><summary>' + esc(id) + '</summary>' +
                   '<p class="small">' + esc(Sora.OSO_DESC[o.id] || '') + '</p></details>';
        }).join('');
        h += '<p class="small">NR = not required to show to the authority (still consider at low integrity). Address the Cyber Safety Extension OSOs for higher SAIL. Evidence for each OSO goes into the Comprehensive Safety Portfolio (Step 10).</p>';
    }

    h += '<h4>Step 10 - Send to the competent authority</h4>';
    h += '<p class="small">The application text follows the SORA 2.5 Annex A (doc 26) risk assessment template: all Phase 1 results with your input, ready to send with the operational authorisation application. In Denmark submit via Trafikstyrelsen\'s drone portal; military operations follow the national military aviation authority instead. Phase 2 (operations manual, compliance matrix, safety portfolio) must be prepared per Annex A A.3/A.4 before submission.</p>';
    h += '<div class="actions"><button id="sAppBtn">Generate application text</button>' +
         '<button id="sSaveBtn">Save result to history</button></div>' +
         '<div id="sAppBox" class="report" style="display:none"></div>';
    el('soraResult').innerHTML = h;
    el('sAppBtn').onclick = function () {
        var box = el('sAppBox');
        wireReport(box, Sora.buildApplication(soraA, r), 'SORA 2.5 - Phase 1 application');
        box.style.display = '';
    };
    el('sSaveBtn').onclick = function () {
        saveHistoryItem({ t: new Date().toISOString(),
            verdict: 'SORA ' + r.sail.sail + ' (GRC ' + r.grc.grc + ', ARC ' + r.residualArc + ')',
            answers: null });
        el('sSaveBtn').textContent = 'Saved to history';
        renderHistory();
    };
}

/* ---------- FTB reliability route (SoraFtbPage mirror) ---------- */

var FTB_ROUTES = [
    ['1. The vendor (UAS designer) builds an FTB design appraisal',
     'The designer demonstrates operational reliability by testing instead of paperwork: functional tests at the limits and corners of the flight envelope, plus (case-by-case) induced failure tests - e.g. triggering the payload-release mechanism to show it never causes loss of control or a containment breach. Ground tests may document MTBF values. Authorities often apply principles like ASTM F3478. The result is an FTB design appraisal with its limitations (envelope, sample size, safe-life limits from the fleet-leader UA).'],
    ['2. The operator takes credit for the vendor\'s appraisal',
     'Even without a full relationship with the designer, the operator can claim the appraisal if all of these hold: the tests were flown within the full operational scope/envelope the operator intends; they followed the operational procedures and remote-crew training of the operational authorisation; the operator\'s maintenance follows the designer\'s instructions; any configuration differences (e.g. a modified payload-release unit) are confirmed by the designer not to impair the appraisal; the hours are proportionate to the SAIL; and the authority accepts the standards used (e.g. ASTM F3478).'],
    ['3. Safe operations over time can justify a higher SAIL',
     'Start with a lower-SAIL approval, then use demonstrated reliability to expand it - e.g. SAIL II over up to 500 people/km2, and after 3,000 hours with no loss of control the authority may allow SAIL III over up to 5,000 people/km2 under otherwise identical conditions. Conditions: representative operating conditions (no new strategic or tactical mitigations), the next band introduces no new or unique hazards (or they are mitigated by test/analysis), the reliability is demonstrated at the higher SAIL, and the configuration is unchanged. Hours may be accumulated between operators if configuration, procedures and training are equivalent. Expanded operating conditions beyond that still need designer testing.']
];

/* v0.2.35: original OSO heading (Main Body Table 14) for the FTB rows */
function osoTitle(name) {
    var id = parseInt(name.replace('OSO #', ''), 10);
    for (var i = 0; i < Sora.OSOS.length; ++i)
        if (Sora.OSOS[i].id === id) return Sora.OSOS[i].text;
    return '';
}

function recalcFtb() {
    var sails = ['I', 'II', 'III', 'IV'];
    var s = sails[parseInt(el('fSail').value, 10)];
    el('fHours').textContent = 'At least ' + Sora.ftbHours(s) + ' functional test flight hours for SAIL ' + s + '.';
    el('fHoursNote').textContent = 'The hours must be flown with no failure of the UAS or of any external system supporting the operation (95% confidence, rule of three). Any loss of control during the campaign requires a root cause analysis - and may restart the test from zero if the design has to change.';
    var routeHeads = {
        criterion: '<p class="small"><b>1. Explicit FTB alternative criteria (Annex E 2.5 OSO tables):</b> FTB flight hours proportionate to the SAIL replace the criterion (30/300/3,000/30,000 h at 95% confidence, up to SAIL IV).</p>',
        induced: '<p class="small"><b>2. Induced failure tests (Annex E E.3(c)(iii)):</b> no alternative criterion in the OSO table itself - induced failure tests can help demonstrate compliance, accepted case-by-case by the authority.</p>',
        none: '<p class="small"><b>3. No FTB route in Annex E 2.5:</b> FTB flight hours cannot replace these objectives - the note states the evidence that applies instead.</p>'
    };
    var h = '';
    Sora.FTB_OSO.forEach(function (o, i) {
        if (i === 0 || Sora.FTB_OSO[i - 1].route !== o.route)
            h += routeHeads[o.route] || '';
        h += '<details class="ladder"><summary>' + esc(o.oso + ' - ' + osoTitle(o.oso)) + '</summary>' +
             '<p class="small">' + esc(o.note) + '</p></details>';
    });
    el('fOsoList').innerHTML = h;
}

/* Collect the FTB result with the fold-out descriptions currently open
   (mirrors SoraFtbPage.buildLines). DOM order matches FTB_ROUTES and
   Sora.FTB_OSO, so the texts come from the data arrays. */
function ftbCollect() {
    var sails = ['I', 'II', 'III', 'IV'];
    var s = sails[parseInt(el('fSail').value, 10)] || 'III';
    var L = ['FTB reliability route (SORA 2.5 Annex E E.3) - demonstration of SAIL ' + s,
             'Required: at least ' + Sora.ftbHours(s) + ' documented functional test flight hours (95% confidence, rule of three).'];
    var routes = el('fRoutes').querySelectorAll('details');
    var i, any = false;
    for (i = 0; i < routes.length; ++i) if (routes[i].open) { any = true; break; }
    if (any) {
        L.push('');
        L.push('Selected route descriptions:');
        for (i = 0; i < routes.length; ++i)
            if (routes[i].open && FTB_ROUTES[i]) { L.push(FTB_ROUTES[i][0]); L.push(FTB_ROUTES[i][1]); }
    }
    var osos = el('fOsoList').querySelectorAll('details');
    var oany = false;
    for (i = 0; i < osos.length; ++i) if (osos[i].open) { oany = true; break; }
    if (oany) {
        L.push('');
        L.push('Selected FTB alternatives in the OSO tables:');
        for (i = 0; i < osos.length; ++i)
            if (osos[i].open && Sora.FTB_OSO[i]) { L.push(Sora.FTB_OSO[i].oso + ' - ' + osoTitle(Sora.FTB_OSO[i].oso) + ':'); L.push(Sora.FTB_OSO[i].note); }
    }
    var ex = el('fExample').querySelector('details');
    if (ex && ex.open) {
        any = true;
        L.push('');
        L.push('Example - payload-release (drop) function:');
        var p = ex.querySelector('p');
        if (p) L.push(p.textContent);
    }
    if (!any && !oany) {
        L.push('');
        L.push('(No fold-out descriptions were open when the result was saved.)');
    }
    return L;
}

/* ---------- MUASTA (MuastaPage mirror) ---------- */

function muastaNum(id) { return parseFloat(String(el(id).value).replace(/,/g, '.')) || 0; }

function muastaCollect() {
    return {
        orgReg: el('muOrgReg').value, orgName: el('muOrgName').value,
        orgOfficer: el('muOrgOfficer').value,
        pocName: el('muPocName').value, pocTel: el('muPocTel').value, pocEmail: el('muPocEmail').value,
        manufacturer: el('muManufacturer').value, model: el('muModel').value,
        uavType: Muasta.MUASTA_UAV_TYPES[parseInt(el('muType').value, 10)],
        category: Muasta.MUASTA_CATEGORIES[parseInt(el('muCat').value, 10)],
        serials: el('muSerials').value,
        dimM: muastaNum('muDim'), mtomKg: muastaNum('muMtom'),
        hw: el('muHw').value, sw: el('muSw').value,
        cruiseMs: muastaNum('muCruise'), vmaxMs: muastaNum('muVmax'),
        rangeM: muastaNum('muRange'), altM: muastaNum('muAlt'),
        enduranceH: muastaNum('muEndurance'), glide: el('muGlide').value,
        commRangeM: muastaNum('muCommRange'), commBand: el('muCommBand').value,
        env: el('muEnv').value, airspace: el('muAirspace').value,
        tMin: el('muTMin').value, tMax: el('muTMax').value,
        precip: muastaNum('muPrecip'),
        windHead: [muastaNum('muWhFlight'), muastaNum('muWhLaunch'), muastaNum('muWhRecovery')],
        windCross: [muastaNum('muWcFlight'), muastaNum('muWcLaunch'), muastaNum('muWcRecovery')],
        windGusts: [muastaNum('muWgFlight'), muastaNum('muWgLaunch'), muastaNum('muWgRecovery')],
        docRefs: el('muDocRefs').value,
        remarks: el('muRemarks').value,
        date: el('muDate').value, applicant: el('muApplicant').value
    };
}

function recalcMuasta() {
    var mass = muastaNum('muMtom'), vmax = muastaNum('muVmax');
    var ke = el('muKe');
    if (mass > 0 && vmax > 0) {
        ke.textContent = '5.11 Maximum kinetic energy: ' + Muasta.round1(Muasta.kineticEnergyJ(mass, vmax)) +
                        ' J  (E = 1/2 x mass x speed squared)';
        ke.style.display = '';
    } else ke.style.display = 'none';

    var cat = Muasta.MUASTA_CATEGORIES[parseInt(el('muCat').value, 10)];
    var ticks = lsJson('uasguide_muasta_docs', {});
    var h = '<p class="small">For ' + esc(cat) + ' the following blocks apply. Tick each document once you have it - MAA-NOR wants the reference and a copy attached to the application:</p>';
    h += Muasta.MUASTA_DOC.filter(function (d) { return d.always || Muasta.docApplies(d.block, cat); })
        .map(function (d) {
            return '<label class="switch"><input type="checkbox" class="muDocTick" data-block="' + esc(d.block) + '"' +
                   (ticks[d.block] ? ' checked' : '') + '><span><span class="t">' + esc(d.block + ' ' + d.label) + '</span><br><span class="d">' + esc(d.detail) + '</span></span></label>';
        }).join('');
    el('muDocList').innerHTML = h;
    el('muDocList').querySelectorAll('.muDocTick').forEach(function (c) {
        c.onchange = function () {
            var t = lsJson('uasguide_muasta_docs', {});
            t[c.getAttribute('data-block')] = c.checked;
            lsSet('uasguide_muasta_docs', JSON.stringify(t));
        };
    });

    /* persist the form */
    var d = muastaCollect();
    lsSet('uasguide_muasta_input', JSON.stringify(d));
}

function muastaRestore() {
    var d = lsJson('uasguide_muasta_input', null);
    if (!d) return;
    var map = { muOrgReg: d.orgReg, muOrgName: d.orgName, muOrgOfficer: d.orgOfficer,
        muPocName: d.pocName, muPocTel: d.pocTel, muPocEmail: d.pocEmail,
        muManufacturer: d.manufacturer, muModel: d.model, muSerials: d.serials,
        muHw: d.hw, muSw: d.sw, muGlide: d.glide, muCommBand: d.commBand,
        muEnv: d.env, muAirspace: d.airspace, muTMin: d.tMin, muTMax: d.tMax,
        muDocRefs: d.docRefs, muRemarks: d.remarks, muDate: d.date, muApplicant: d.applicant };
    Object.keys(map).forEach(function (k) { if (el(k) && map[k] !== undefined && map[k] !== null) el(k).value = map[k]; });
    var nums = { muDim: d.dimM, muMtom: d.mtomKg, muCruise: d.cruiseMs, muVmax: d.vmaxMs,
        muRange: d.rangeM, muAlt: d.altM, muEndurance: d.enduranceH, muCommRange: d.commRangeM,
        muPrecip: d.precip, muWhFlight: d.windHead && d.windHead[0], muWhLaunch: d.windHead && d.windHead[1],
        muWhRecovery: d.windHead && d.windHead[2], muWcFlight: d.windCross && d.windCross[0],
        muWcLaunch: d.windCross && d.windCross[1], muWcRecovery: d.windCross && d.windCross[2],
        muWgFlight: d.windGusts && d.windGusts[0], muWgLaunch: d.windGusts && d.windGusts[1],
        muWgRecovery: d.windGusts && d.windGusts[2] };
    Object.keys(nums).forEach(function (k) { if (el(k) && nums[k]) el(k).value = String(nums[k]); });
    if (d.uavType && Muasta.MUASTA_UAV_TYPES.indexOf(d.uavType) >= 0)
        el('muType').value = String(Muasta.MUASTA_UAV_TYPES.indexOf(d.uavType));
    if (d.category && Muasta.MUASTA_CATEGORIES.indexOf(d.category) >= 0)
        el('muCat').value = String(Muasta.MUASTA_CATEGORIES.indexOf(d.category));
}

/* ---------- cross-tab shared drone data ----------
   Whatever you type in one tab (mass, dimensions, BVLOS, drop, volume, ...)
   is mirrored into the corresponding field of every other tab. Fields are
   grouped by concept; changing any field propagates the normalised value
   to the rest of the group. Synthetic events carry __sync = true so the
   propagation stops after one hop (no echo loops). */

function syncFire(id, type) {
    var ev = new Event(type, { bubbles: true });
    ev.__sync = true;
    el(id).dispatchEvent(ev);
}

function syncTxt(id) {
    return { id: id,
             get: function () { return el(id).value; },
             set: function (v) { if (el(id).value !== v) { el(id).value = v; syncFire(id, 'input'); } } };
}
function syncNum(id) {
    return { id: id,
             get: function () { var v = parseNum(el(id).value); return v > 0 ? String(v) : ''; },
             set: function (v) {
                 var n = (v === '') ? '' : String(parseFloat(v));
                 if (el(id).value !== n) { el(id).value = n; syncFire(id, 'input'); } } };
}
function syncMass(id, scale) {                 /* scale: field value x scale = kg */
    return { id: id,
             get: function () { var v = parseNum(el(id).value); return v > 0 ? String(v * scale) : ''; },
             set: function (kg) {
                 var n = (kg === '') ? '' :
                     (scale === 1 ? String(Math.round(parseFloat(kg) * 1000) / 1000)
                                   : String(Math.round(parseFloat(kg) / scale)));
                 if (el(id).value !== n) { el(id).value = n; syncFire(id, 'input'); } } };
}
function syncChk(id) {
    return { id: id,
             get: function () { return el(id).checked; },
             set: function (v) { if (el(id).checked !== v) { el(id).checked = v; syncFire(id, 'change'); } } };
}
function syncSel(id) {
    return { id: id,
             get: function () { return el(id).value; },
             set: function (v) { if (el(id).value !== v) { el(id).value = v; syncFire(id, 'change'); } } };
}

var SYNC_GROUPS = [
    /* mass: Open check in grams, the rest in kg */
    { fields: [syncMass('oMass', 0.001), syncMass('mMass', 1), syncMass('sMass', 1), syncMass('muMtom', 1)] },
    { fields: [syncNum('oSpeed'), syncNum('mSpeed'), syncNum('sSpeed'), syncNum('muVmax')] },
    { fields: [syncNum('mDim'), syncNum('sDim'), syncNum('muDim')] },
    { fields: [syncTxt('sManufacturer'), syncTxt('muManufacturer')] },
    { fields: [syncTxt('sModel'), syncTxt('muModel')] },
    { fields: [syncTxt('sOperator'), syncTxt('muOrgName')] },
    /* SORA operational volume, shared with the matcher */
    { fields: [syncNum('mHfg'), syncNum('sHFg')] },
    { fields: [syncNum('mHcv'), syncNum('sHCv')] },
    { fields: [syncNum('mScv'), syncNum('sSCv')] },
    { fields: [syncNum('mHav'), syncNum('sHAv')] },
    { fields: [syncNum('mSgrb'), syncNum('sSGrb')] },
    { fields: [syncSel('mGrb'), syncSel('sGrbMethod')] },
    /* checkboxes shared between the Open check and the matcher */
    { fields: [syncChk('height'), syncChk('mHeight')] },
    { fields: [syncChk('drop'), syncChk('mDrop')] },
    { fields: [syncChk('assemblies'), syncChk('mAssemblies')] },
    { fields: [syncChk('d30'), syncChk('m30')] },
    { fields: [syncChk('low'), syncChk('mLow')] },
    { fields: [syncChk('d150'), syncChk('m150')] },
    { fields: [syncChk('controlled'), syncChk('mControlled')] },
    { fields: [syncChk('sparse'), syncChk('mSparse')] },
    { fields: [syncChk('within1km'), syncChk('m1km')] },
    /* operation type: VLOS / EVLOS / BVLOS selects + the Open tab checkbox pair */
    { fields: [
        syncSel('mOpType'),
        syncSel('sOpType'),
        { ids: ['vlos', 'bvlos'],
          get: function () { return el('bvlos').checked ? '2' : (el('vlos').checked ? '0' : '1'); },
          getFrom: function (id) {
              if (id === 'bvlos') return el('bvlos').checked ? '2' : (el('vlos').checked ? '0' : '1');
              return el('vlos').checked ? '0' : (el('bvlos').checked ? '2' : '1'); },
          set: function (v) {
              if (v === '2') { if (!el('bvlos').checked) { el('bvlos').checked = true; syncFire('bvlos', 'change'); }
                               if (el('vlos').checked) { el('vlos').checked = false; syncFire('vlos', 'change'); } }
              else { if (el('bvlos').checked) { el('bvlos').checked = false; syncFire('bvlos', 'change'); }
                     var wantVlos = (v === '0');
                     if (el('vlos').checked !== wantVlos) { el('vlos').checked = wantVlos; syncFire('vlos', 'change'); } } } }
    ] },
    /* UA configuration: SORA 0-5 (4 = LTA, 5 = other) vs MUASTA 0-4 (4 = other) */
    { fields: [
        syncSel('sConfig'),
        { id: 'muType', get: function () { var v = el('muType').value; return (v === '4') ? '5' : v; },
          set: function (v) { var m = (v === '4' || v === '5') ? '4' : v;
                               if (el('muType').value !== m) { el('muType').value = m; syncFire('muType', 'change'); } } }
    ] },
    /* ground density: matcher 0 = unknown (propagates nothing), 1-7 vs SORA POP_BANDS 0-6 */
    { fields: [
        { id: 'mGround', get: function () { var v = el('mGround').value; return (v === '0') ? null : String(parseInt(v, 10) - 1); },
          set: function (v) { var m = String(parseInt(v, 10) + 1);
                              if (el('mGround').value !== m) { el('mGround').value = m; syncFire('mGround', 'change'); } } },
        syncSel('sPop')
    ] }
];

var SYNC_INDEX = {};
SYNC_GROUPS.forEach(function (g) {
    g.fields.forEach(function (f) { f.__group = g; (f.ids || [f.id]).forEach(function (i) { SYNC_INDEX[i] = f; }); });
});

function syncHandler(e) {
    if (e.__sync) return;
    var f = e.target && SYNC_INDEX[e.target.id];
    if (!f) return;
    var norm = f.getFrom ? f.getFrom(e.target.id) : f.get();
    if (norm === null || norm === undefined) return;
    f.__group.fields.forEach(function (other) {
        if (other !== f) other.set(norm);
    });
    /* a pseudo-field covering several inputs (e.g. the vlos/bvlos pair)
       also normalises its own inputs so they stay consistent */
    if (f.ids && f.ids.length > 1) f.set(norm);
}

function initSync() {
    document.addEventListener('input', syncHandler);
    document.addEventListener('change', syncHandler);
}

/* ---------- new drone: reset every tab to the initial defaults ---------- */
var FORM_DEFAULTS = null;

function snapshotDefaults() {
    FORM_DEFAULTS = [];
    ['tab-open', 'tab-match', 'tab-sora', 'tab-ftb', 'tab-muasta'].forEach(function (sec) {
        el(sec).querySelectorAll('input, select, textarea').forEach(function (f) {
            FORM_DEFAULTS.push([f, f.type === 'checkbox' ? f.checked : f.value]);
        });
    });
}

function resetAllTabs() {
    if (!window.confirm('Start over with a new drone? All entries in every tab are cleared.')) return;
    FORM_DEFAULTS.forEach(function (d) {
        if (d[0].type === 'checkbox') d[0].checked = d[1];
        else d[0].value = d[1];
    });
    lsDel('uasguide_sora_input');
    lsDel('uasguide_muasta_input');
    lsDel('uasguide_muasta_docs');
    lsDel('uasguide_req_sail');
    lsDel('uasguide_tp_sail');
    lsDel('uasguide_tp_class');
    lsDel('uasguide_tp_sts');
    resetOpenAnswers();
    resetSoraAnswers();
    el('openResult').innerHTML = '';
    el('matchResult').innerHTML = '';
    el('soraResult').innerHTML = '';
    el('muReport').style.display = 'none';
    el('mSgrb').style.display = 'none';
    el('mSgrbLabel').style.display = 'none';
    recalcMatch();
    recalcSora();
    recalcFtb();
    recalcMuasta();
    showTab('open');
}



var TABS = ['open', 'match', 'sora', 'ftb', 'muasta', 'uareq', 'testplan', 'about'];

function showTab(name) {
    TABS.forEach(function (t) {
        visible('tab-' + t, t === name);
        var b = el('nav-' + t);
        b.className = t === name ? 'active' : '';
    });
    window.scrollTo(0, 0);
}

/* ---------- test plan (SORA + class matrices, v0.2.36) ---------- */

/* Compose a test card (or the matrix fallback) as HTML. */
function tpCardHtml(row) {
    var c = TestPlan.card(row.id);
    var h = '';
    if (c === null) {
        h += '<br><b>Kernekrav:</b> ' + esc(row.core) +
             '<br><b>Konservativ metode:</b> ' + esc(row.method) +
             '<br><b>Referencer:</b> ' + esc(row.ref) +
             '<br><i>(Dokumentationstype: ingen separat testkort-skabelon - bevisfoeres via ovenstaaende metode.)</i>';
        return h;
    }
    if (c.applies) h += '<br><b>Gælder:</b> ' + esc(c.applies);
    if (c.refs) h += '<br><b>Referencer:</b> ' + esc(c.refs);
    if (c.prereq) h += '<br><b>Forudsætninger / udstyr:</b> ' + esc(c.prereq);
    if (c.pass) h += '<br><b>Pass-kriterier:</b> ' + esc(c.pass);
    if (c.steps.length) {
        h += '<br><b>Fremgangsmåde:</b><ol>' + c.steps.map(function (s) {
            return '<li>' + esc(s) + '</li>';
        }).join('') + '</ol>';
    }
    if (c.measures.length) {
        h += '<b>Målepunkter:</b><ul>' + c.measures.map(function (m) {
            return '<li>' + esc(m[0]) + (m[1] ? ' [' + esc(m[1]) + ']' : '') + '</li>';
        }).join('') + '</ul>';
    }
    if (c.reg.length) {
        h += '<b>Registrering:</b><ul>' + c.reg.map(function (r) {
            return '<li>' + esc(r) + ':</li>';
        }).join('') + '</ul>';
    }
    return h;
}

function renderTestPlan() {
    if (!TestPlan || !el('tpBox')) return;
    /* one-time: restore the last selection and wire the controls */
    if (!el('tpSail').dataset.bound) {
        var sv = lsJson('uasguide_tp_sail', null);
        if (sv !== null) el('tpSail').value = sv;
        var cv = lsJson('uasguide_tp_class', null);
        if (cv !== null) el('tpClass').value = cv;
        var tv = lsJson('uasguide_tp_sts', null);
        if (tv !== null) el('tpSts').checked = tv;
        ['tpSail', 'tpClass'].forEach(function (id) {
            el(id).onchange = function () {
                var v = el(id).value;
                if (v === '') lsDel(id === 'tpSail' ? 'uasguide_tp_sail' : 'uasguide_tp_class');
                else lsSet(id === 'tpSail' ? 'uasguide_tp_sail' : 'uasguide_tp_class', JSON.stringify(v));
                renderTestPlan();
            };
        });
        el('tpSts').onchange = function () {
            lsSet('uasguide_tp_sts', JSON.stringify(el('tpSts').checked));
            renderTestPlan();
        };
        el('tpSail').dataset.bound = '1';
    }
    var sail = el('tpSail').value;
    var cls = el('tpClass').value;
    var sts = el('tpSts').checked;
    var sailIdx = ['I', 'II', 'III', 'IV', 'V', 'VI'].indexOf(sail);
    var classNames = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
    var h = '';
    /* risk track */
    var reqCount = 0, nrCount = 0;
    h += '<h4>Risk track - SORA 2.5 Annex E (' + TestPlan.SORA_TEST.length + ' rows)</h4>';
    h += '<p class="small">OSO robustness per SAIL follows the Annex E table; dimmed rows are not required at the selected SAIL (document the exclusion as NR). Tap a row for its test card.</p><ul class="ladder">';
    TestPlan.SORA_TEST.forEach(function (r) {
        var nr = r.oso && sailIdx >= 0 && Sora.osoLevelAt(r.oso, sailIdx) === 'NR';
        if (nr) nrCount++; else reqCount++;
        var rel = (r.oso && sailIdx >= 0)
            ? '<br><span class="small"><b>' + esc(Sora.osoRelevanceText(r.oso, sail)) + '</b></span>' : '';
        h += '<details class="ladder"' + (nr ? ' style="opacity:0.45"' : '') + '><summary>' +
             esc(r.id + ' - ' + r.req + ' [' + r.type + ']') + rel + '</summary><p class="small">' +
             '<b>Robusthed:</b> ' + esc(r.levels) + tpCardHtml(r) + '</p></details>';
    });
    h += '</ul>';
    if (sailIdx >= 0) {
        h += '<p class="small">' + reqCount + ' of ' + TestPlan.SORA_TEST.length +
             ' risk-track rows are required at SAIL ' + esc(sail) + ' (excluded ' + nrCount + ').</p>';
    }
    /* class track */
    if (cls !== '') {
        var ci = parseInt(cls, 10);
        var rows = TestPlan.classRowsFor(ci, sts);
        h += '<h4>Class track - ' + classNames[ci] + (sts ? ' + STS' : '') + ' (' + rows.length + ' rows)</h4>';
        h += '<p class="small">Product requirements per Delegated Regulation (EU) 2019/945 and the EN 4709 series.</p><ul class="ladder">';
        rows.forEach(function (r) {
            h += '<details class="ladder"><summary>' + esc(r.id + ' - ' + r.req + ' [' + r.type + ']') + '</summary><p class="small">' +
                 '<b>Klasser:</b> ' + esc(r.classes) +
                 (r.limit ? '<br><b>Grænse / pass-kriterium:</b> ' + esc(r.limit) : '') +
                 '<br><b>Metode:</b> ' + esc(r.method) + tpCardHtml(r) + '</p></details>';
        });
        h += '</ul>';
    } else {
        h += '<h4>Class track</h4><p class="small">Pick a class marking above to see the product requirements that must be verified for it.</p>';
    }
    el('tpBox').innerHTML = h;
}

/* ---------- init ---------- */

function init() {
    snapshotDefaults();   /* pristine defaults, captured before any session restore */
    TABS.forEach(function (t) {
        el('nav-' + t).onclick = function () {
            showTab(t);
            if (t === 'match') recalcMatch();
            if (t === 'sora') recalcSora();
            if (t === 'ftb') recalcFtb();
            if (t === 'muasta') recalcMuasta();
            if (t === 'uareq') renderUaReq();
            if (t === 'testplan') renderTestPlan();
        };
    });
    el('oRun').onclick = runOpenCheck;
    el('hClear').onclick = clearHistory;

    var binds = [['vlos', 'vlos'], ['height', 'maxHeightOk'], ['drop', 'dropObjects'],
        ['assemblies', 'overAssemblies'], ['d30', 'uninvolved30m'], ['low', 'lowSpeed5ms'],
        ['d150', 'nearAssemblies150m'], ['bvlos', 'bvlos'], ['c5', 'classC5'], ['c6', 'classC6'],
        ['controlled', 'controlledArea'], ['sparse', 'sparselyPopulated'], ['within1km', 'within1km']];
    binds.forEach(function (b) {
        el(b[0]).onchange = function () { openAnswers[b[1]] = el(b[0]).checked; };
    });
    resetOpenAnswers();

    ['mMass', 'mSpeed', 'mDim', 'mClass', 'mOpType', 'mHeight', 'mAssemblies', 'mDrop',
     'm30', 'mLow', 'm150', 'mControlled', 'mSparse', 'm1km', 'mSwarm', 'mGround', 'mAir',
     'mHfg', 'mHcv', 'mScv', 'mHav', 'mSgrb', 'mGrb']
        .forEach(function (id) {
            el(id).addEventListener('input', recalcMatch);
            el(id).addEventListener('change', recalcMatch);
        });
    /* Show the custom S_GRBmax field only for the custom method */
    el('mGrb').addEventListener('change', function () {
        var cust = el('mGrb').value === 'custom';
        el('mSgrb').style.display = cust ? '' : 'none';
        el('mSgrbLabel').style.display = cust ? '' : 'none';
    });

    /* SORA wizard bindings */
    var soraIds = ['sOperator', 'sManufacturer', 'sModel', 'sConfig', 'sOpType', 'sPropulsion',
        'sTethered', 'sDangerous', 'sMultiUa', 'sDim', 'sMass', 'sSpeed',
        'sHFg', 'sHCv', 'sSCv', 'sGrbMethod', 'sSGrb', 'sHAv', 'sSAv', 'sDesc', 'sPop',
        'sm1a', 'sm1b', 'sm1c', 'sm2',
        'sAir_atypical', 'sAir_airportEnv', 'sAir_controlled', 'sAir_tmz', 'sAir_urban',
        'sAir_above150m', 'sAir_aboveFL600', 'sVlos', 'sOther', 'sShelter', 'sLimit'];
    soraIds.forEach(function (id) {
        el(id).addEventListener('input', recalcSora);
        el(id).addEventListener('change', recalcSora);
    });

    /* 1:1 principle: S_GRBmax = H_CVmax; ballistic (multirotor/rotorcraft,
       Annex A A.5.2.4): S_GRB = V0 x sqrt(2 x H_CVmax / g) + 0.5 x CD
       (0.5 x CD is not included - add half the UA characteristic dimension) */
    function grbFollow() {
        var m = el('sGrbMethod').value;
        var hCv = numField('sHCv');
        if (m === '1to1') {
            if (hCv > 0) el('sSGrb').value = String(hCv);
        } else if (m === 'ballistic') {
            var v0 = numField('sSpeed');
            if (hCv > 0 && v0 > 0)
                el('sSGrb').value = String(Math.round(v0 * Math.sqrt(2 * hCv / 9.81) * 10) / 10);
        }
    }
    el('sGrbMethod').addEventListener('change', grbFollow);
    el('sHCv').addEventListener('input', grbFollow);
    el('sSpeed').addEventListener('input', grbFollow);

    /* Fill S_AV from the SORA 2.5 rules; S_GRBmax follows the chosen method */
    el('sSugBtn').onclick = function () {
        var sug = Sora.opVolumeDims(soraA.hCv, soraA.speedMs);
        el('sSAv').value = String(sug.adjM);
        grbFollow();
        recalcSora();
    };

    /* Restore a previous SORA session */
    resetSoraAnswers();
    var sv = lsJson('uasguide_sora_input', null);
    if (sv) {
        ['operator', 'manufacturer', 'model', 'config', 'opType', 'propulsion', 'tethered',
         'dangerousGoods', 'multiUa', 'dimM', 'mtomKg', 'speedMs', 'hFg', 'hCv', 'sCv',
         'sGrb', 'hAv', 'sAv', 'desc', 'popIdx', 'mitigations', 'air', 'strategic',
         'shelterAdjacent', 'limitCol'].forEach(function (k) {
            if (sv[k] !== undefined) soraA[k] = sv[k];
        });
        el('sOperator').value = soraA.operator; el('sManufacturer').value = soraA.manufacturer;
        el('sModel').value = soraA.model; el('sDesc').value = soraA.desc;
        var configs = ['Conventional airplane', 'Helicopter', 'Multirotor', 'Hybrid/VTOL', 'Lighter than air', 'Other'];
        var propulsions = ['Electric', 'Combustion', 'Hybrid', 'Other'];
        var opTypes = ['VLOS', 'EVLOS', 'BVLOS'];
        el('sConfig').value = String(Math.max(0, configs.indexOf(soraA.config)));
        el('sPropulsion').value = String(Math.max(0, propulsions.indexOf(soraA.propulsion)));
        el('sOpType').value = String(Math.max(0, opTypes.indexOf(soraA.opType)));
        el('sTethered').checked = !!soraA.tethered;
        el('sDangerous').checked = !!soraA.dangerousGoods;
        el('sMultiUa').checked = !!soraA.multiUa;
        el('sDim').value = soraA.dimM || ''; el('sMass').value = soraA.mtomKg || '';
        el('sSpeed').value = soraA.speedMs || '';
        el('sHFg').value = soraA.hFg || ''; el('sHCv').value = soraA.hCv || '';
        el('sSCv').value = soraA.sCv || ''; el('sSGrb').value = soraA.sGrb || '';
        el('sHAv').value = soraA.hAv || ''; el('sSAv').value = soraA.sAv || '';
        el('sPop').value = String(soraA.popIdx);
        el('sm1a').value = soraA.mitigations.m1a; el('sm1b').value = soraA.mitigations.m1b;
        el('sm1c').value = soraA.mitigations.m1c; el('sm2').value = soraA.mitigations.m2;
        ['atypical', 'airportEnv', 'controlled', 'tmz', 'urban', 'above150m', 'aboveFL600'].forEach(function (k) {
            el('sAir_' + k).checked = !!soraA.air[k];
        });
        el('sVlos').checked = !!soraA.strategic.vlosCrew;
        el('sOther').checked = !!soraA.strategic.other;
        el('sShelter').checked = !!soraA.shelterAdjacent;
    }

    /* FTB bindings */
    el('fSail').addEventListener('change', recalcFtb);
    el('fSaveBtn').onclick = function () {
        var sails = ['I', 'II', 'III', 'IV'];
        var s = sails[parseInt(el('fSail').value, 10)] || 'III';
        saveHistoryItem({ t: new Date().toISOString(),
            verdict: 'SORA FTB - SAIL ' + s, answers: null });
        el('fSaveBtn').textContent = 'Saved to history';
        renderHistory();
    };
    el('fRepBtn').onclick = function () {
        var box = el('fResultBox');
        wireReport(box, ftbCollect().join('\n'), 'SORA 2.5 - FTB result');
        box.style.display = '';
    };

    /* MUASTA bindings */
    var muIds = ['muOrgReg', 'muOrgName', 'muOrgOfficer', 'muPocName', 'muPocTel', 'muPocEmail',
        'muManufacturer', 'muModel', 'muType', 'muCat', 'muSerials', 'muDim', 'muMtom', 'muHw',
        'muSw', 'muCruise', 'muVmax', 'muRange', 'muAlt', 'muEndurance', 'muGlide', 'muCommRange',
        'muCommBand', 'muEnv', 'muAirspace', 'muTMin', 'muTMax', 'muPrecip',
        'muWhFlight', 'muWhLaunch', 'muWhRecovery', 'muWcFlight', 'muWcLaunch', 'muWcRecovery',
        'muWgFlight', 'muWgLaunch', 'muWgRecovery', 'muDocRefs', 'muRemarks', 'muDate', 'muApplicant'];
    muIds.forEach(function (id) {
        el(id).addEventListener('input', recalcMuasta);
        el(id).addEventListener('change', recalcMuasta);
    });
    el('muGenerate').onclick = function () {
        var box = el('muReport');
        wireReport(box, Muasta.muastaText(muastaCollect()), 'Military UAS technical approval - form data');
        box.style.display = '';
    };
    muastaRestore();

    /* Requirements checklist: restore shared state */
    hydrateSharedReqState();

    /* Air environment options on the matcher */
    var air = el('mAir');
    Sora.QC_AIR.forEach(function (a, i) {
        var o = document.createElement('option');
        o.value = String(i + 1);
        o.textContent = a.label;
        air.appendChild(o);
    });
    /* SORA ground combo hints */
    var sPop = el('sPop');
    sPop.innerHTML = Sora.POP_BANDS.map(function (b, i) {
        return '<option value="' + i + '">' + esc(b.label) + '</option>';
    }).join('');
    sPop.value = String(soraA.popIdx);
    var hint = el('sPopHint');
    function popHint() {
        var i = parseInt(el('sPop').value, 10);
        hint.textContent = (isNaN(i) || !Sora.POP_BANDS[i]) ? '' : (Sora.POP_BANDS[i].hint || '');
    }
    el('sPop').addEventListener('change', popHint);
    if (!el('sPop').value) el('sPop').value = '0';
    popHint();

    /* FTB figures/routes are static; render routes once */
    el('fRoutes').innerHTML = FTB_ROUTES.map(function (r) {
        return '<details class="ladder"><summary>' + esc(r[0]) + '</summary><p class="small">' + esc(r[1]) + '</p></details>';
    }).join('');
    el('fExample').innerHTML = '<details class="ladder"><summary>A UA that releases its payload mid-flight</summary><p class="small">The operator cannot get a safety analysis of the release mechanism from the vendor. FTB route: the vendor flies 3,000 documented hours with the release mechanism operating across the full intended envelope - including the drop itself - with no loss of control and no containment breach, and issues an FTB design appraisal. The operator flies under the same procedures, trains the crew accordingly, maintains per the designer\'s instructions and confirms the unit matches the tested configuration. With hours proportionate to SAIL III, the assurance criteria of OSO #08, #16, #20 and #24 are met at the level corresponding to SAIL III, and the OSO #04 design-standard requirement does not apply (it starts at SAIL IV). The authority decides the final acceptance.</p></details>';

    renderUaReq();
    renderHistory();
    recalcMatch();
    recalcSora();
    recalcFtb();
    recalcMuasta();
    initSync();
    el('nav-reset').onclick = resetAllTabs;
    showTab('open');
}

if (typeof document !== 'undefined') {
    initModules().then(function () {
        document.removeEventListener('DOMContentLoaded', init);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
        else init();
    }).catch(function (e) {
        var msg = 'Could not load the shared rule files from harbour-uasguide/qml/ (' + e.message + '). ' +
            'This page must be served from the repository root (GitHub Pages: Settings > Pages > Deploy from a branch, main, / (root)), ' +
            'with index.html and app.js in the repository root next to the harbour-uasguide folder.';
        if (el('appError')) {
            el('appError').textContent = msg;
            visible('appError', true);
        } else {
            document.body.insertAdjacentHTML('afterbegin', '<p class="warn">' + msg + '</p>');
        }
    });
}

