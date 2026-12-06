/* UAS Guide - web version.
 * Reuses the Sailfish app's shared logic files (logic.js, category.js,
 * sora.js) directly from the repository, so the web app and the
 * Jolla app always evaluate the same rules.
 * Result text tables (operating conditions, product requirements,
 * operator/pilot requirements, STS conditions, declaration checklist)
 * are mirrored from ResultPage.qml.
 */
'use strict';

var QML_BASE = 'harbour-uasguide/qml/';
var Logic = null, Cat = null, Sora = null;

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
        ['sora.js', ['quickCheck', 'QC_AIR', 'analyse']]
    ];
    return Promise.all(files.map(function (f) {
        return fetch(QML_BASE + f[0]).then(function (r) {
            if (!r.ok) throw new Error(f[0] + ': HTTP ' + r.status);
            return r.text();
        }).then(function (t) {
            return loadModule(t, f[1]);
        });
    })).then(function (mods) {
        Logic = mods[0]; Cat = mods[1]; Sora = mods[2];
    });
}

/* ---------- result text tables (mirrored from ResultPage.qml) ---------- */

function conditionsFor(category, sub) {
    if (category === 'A1')
        return sub === 'A1-250g'
            ? [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                'Never overfly assemblies of people (UAS.open.010, UAS.open.020)',
                'Below 250 g: may briefly overfly uninvolved persons, but never assemblies (UAS.open.020)',
                'No dropping or disseminating of objects (UAS.open.010)',
                'Class C0 or privately built UA (Commission Delegated Regulation (EU) 2019/945)' ]
            : [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                'Never overfly uninvolved persons - end the flight if they approach (UAS.open.020)',
                'Never overfly assemblies of people (UAS.open.010, UAS.open.020)',
                'No dropping or disseminating of objects (UAS.open.010)',
                'Class C1 (or C0) or privately built UA (Del. Reg. (EU) 2019/945)' ];
    if (category === 'A2')
        return [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                'Keep at least 30 m lateral distance from uninvolved persons (UAS.open.030)',
                '  - or 5 m when flying with low-speed mode selected, max 5 m/s (UAS.open.030)',
                'Never overfly uninvolved persons or assemblies of people (UAS.open.010, UAS.open.030)',
                'No dropping or disseminating of objects (UAS.open.010)',
                'UA maximum 4 kg: class C2 marked or privately built (UAS.open.030)' ];
    if (category === 'A3')
        return [ 'Keep the UA within VLOS at all times (UAS.open.010)',
                'Maximum height 120 m (400 ft) AGL (UAS.open.010)',
                'Fly at least 150 m horizontally from residential, commercial, industrial and recreational areas (UAS.open.040)',
                'Fly at least 150 m horizontally from assemblies of people (UAS.open.010, UAS.open.040)',
                'Operate only where no uninvolved persons are expected within the range of the UA (UAS.open.040)',
                'No dropping or disseminating of objects (UAS.open.010)',
                'UA maximum 25 kg: class C2/C3/C4 marked or privately built (UAS.open.040)' ];
    return [];
}

function classLabelFor(sub) {
    if (sub === 'A3-fallback') sub = 'A3';
    if (sub === 'A1-250g')
        return [ 'C0: MTOM < 250 g (incl. payload), max speed 19 m/s, height max 120 m by design, electric power only, no sharp edges, safe control (Annex V)',
                 'Reliability and link: predictable lost-link behaviour; no remote ID, geo-awareness or lighting required for C0',
                 'Documentation: CE marking, EU declaration of conformity, C0 class label affixed, user manual + EASA consumer information (Art. 5, 13, 16)',
                 'Means of compliance: harmonised standards EN 4709-001:2026 / -002:2023 / -003:2026 (test thresholds for mass, speed, height, edges, remote ID, geo-awareness) - cited for C0-C4',
                 'Privately built max 250 g: no class requirements - exempt (Annex V)' ];
    if (sub === 'A1')
        return [ 'C1: MTOM < 900 g (alternatively: < 80 J head-impact energy at terminal velocity), max speed 19 m/s (Annex VI)',
                 'Reliability and link: mechanical strength, predictable behaviour on loss of the C2 link, low-battery warning; direct remote ID, geo-awareness, green flashing light, sound power max 81 dB(A)',
                 'C0 also satisfies A1; C2/C3 may be used in A1 (Annex I)',
                 'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                 'Means of compliance: EN 4709-001:2026 (incl. 80 J impact-energy test protocol); C1-C3 conformity assessment needs a notified body',
                 'Privately built max 250 g: no class requirements' ];
    if (sub === 'A2')
        return [ 'C2: MTOM < 4 kg, max speed 19 m/s, selectable low-speed mode (class mode max 3 m/s; the A2 operational rule uses max 5 m/s) (Annex VII)',
                 'Reliability and link: C2 link protected against unauthorised access, mechanical strength (propeller/system resilience), direct remote ID, geo-awareness, noise limit',
                 'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                 'Means of compliance: EN 4709-001:2026; C5/C6 (used for STS) are covered by Parts 16/17 and assessed via conformity assessment (Module A with standards, or a notified body)',
                 'Privately built max 4 kg: no class label, but pilot then needs the A2 certificate of competency to fly in A2 (UAS.open.060(1)(b))' ];
    if (sub === 'A3')
        return [ 'C3: MTOM < 25 kg, dimension < 3 m, no class speed cap, controllable in wind/modes (Annex VIII)',
                 'Reliability and link: lost-link procedure, C2 link protected against unauthorised access (unless tethered), direct remote ID (unless tethered), geo-awareness, sound power level indicated',
                 'C4: MTOM < 25 kg, no class speed cap, direct manual control only - no automatic control modes beyond stabilisation and lost-link assistance, no remote ID/geo-awareness needed (Annex IX)',
                 'Documentation: CE marking, EU declaration of conformity, class label, manual + consumer info (Art. 13, 16)',
                 'Means of compliance: EN 4709-001:2026; C5/C6 (used for STS) are covered by Parts 16/17 and assessed via conformity assessment (Module A with standards, or a notified body)',
                 'Privately built max 25 kg: no class requirements (UAS.open.060(2))' ];
    return [];
}

function stsConditionsFor(scenario) {
    if (scenario === 'STS-01')
        return [ 'VLOS at all times, max height 120 m, ground speed max 5 m/s for an untethered UA (UAS.sts.01.010)',
                 'Flight over a controlled ground area: flight geography + contingency area (min 10 m) + ground risk buffer sized per the fixed table, 10-60 m (UAS.sts.01.020)',
                 'No uninvolved persons in the operational volume - only involved persons inside the controlled area (UAS.sts.01.030)',
                 'UA class C5 marked: MTOM max 25 kg, max dimension 3 m, flight termination system (reliable, predictable, independent of the autopilot), selectable speed/height limits, C2 link quality monitoring (Del. Reg. (EU) 2019/945, Part 16)',
                 'Remote pilot: A1/A3 certificate + STS theoretical exam + STS-01 practical skill training (UAS.sts.01.040)',
                 'Operator: operations manual with emergency and contingency procedures, insurance, operational declaration to the competent authority (Art. 5)',
                 'Declaration goes to the NAA of the state of registration; a copy to the NAA of the state of operation - the operation may start once the confirmation of receipt and completeness is issued (Art. 5)',
                 'No C5 UA? The same operation may be run under PDRA-S01 (no class label required, but an operational authorisation instead of a declaration)' ];
    if (scenario === 'STS-02')
        return [ 'BVLOS, but the UA is in the pilot\'s sight at launch and recovery; max 1 km from the remote pilot, 2 km with airspace observers (UAS.sts.02.010)',
                 'Sparsely populated environment; controlled ground area with contingency area and ground risk buffer (UAS.sts.02.020)',
                 'Max height 120 m; flight visibility above 5 km; pre-programmed contingency procedure when beyond 1 km (UAS.sts.02.030)',
                 'UA class C6 marked: MTOM max 25 kg, max ground speed 50 m/s, programmable operational volume containment, independent flight termination forcing descent, programmable trajectory, continuous C2 link monitoring with alerts for degradation and loss (Del. Reg. (EU) 2019/945, Part 17)',
                 'Remote pilot: STS theoretical exam + STS-02 practical training; airspace observers trained and briefed (UAS.sts.02.040)',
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
                 'Remote pilot: A2 certificate of competency - theory exam + self-practical training (Art. 8, UAS.open.060(1)(b))',
                 'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                 'Mark the UA with the operator registration number (Art. 14(5))' ];
    if (category === 'A1' || category === 'A3')
        return (sub === 'A1-250g')
            ? [ 'Register as UAS operator before flying (Art. 14)',
                'Below 250 g / C0: read the user manual - no certificate of competency required (Art. 8(2))',
                'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                'Mark the UA with the operator registration number (Art. 14(5))' ]
            : [ 'Register as UAS operator before flying (Art. 14)',
                'Remote pilot: A1/A3 certificate of competency (online training + exam) required to fly beyond 100 m / above 120 m (Art. 8(2))',
                'Minimum age 16 unless the EASA Member State allows lower (Art. 9)',
                'Mark the UA with the operator registration number (Art. 14(5))' ];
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
             row('Low-speed mode (max 5 m/s): ' + yn(a.lowSpeed5ms), a.lowSpeed5ms),
             row('150 m from assemblies/built-up areas: ' + yn(a.nearAssemblies150m), a.nearAssemblies150m),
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
    else L.push('Does not fit the Open category or a standard scenario - a full SORA authorisation is required (Art. 4)');
    var rs = result ? result.reasons : [];
    for (var j = 0; j < rs.length; ++j) L.push('- ' + rs[j]);
    L.push('');
    L.push('=== OPERATING CONDITIONS ===');
    var conds;
    if (open) conds = conditionsFor(result.category, result.sub);
    else if (scen) conds = stsConditionsFor(scen);
    else conds = ['Full SORA operational authorisation needed (Art. 4) - contact the competent authority'];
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
    else ops = ['Operational authorisation application to the competent authority (Art. 4, 7)'];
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

/* ---------- history (localStorage, mirrors the app's storage) ---------- */

function loadHistory() {
    try { return JSON.parse(localStorage.getItem('uasguide_results') || '[]'); } catch (e) { return []; }
}
function saveHistoryItem(item) {
    var h = loadHistory();
    h.unshift(item);
    if (h.length > 20) h = h.slice(0, 20);
    try { localStorage.setItem('uasguide_results', JSON.stringify(h)); } catch (e) {}
}
function clearHistory() {
    try { localStorage.removeItem('uasguide_results'); } catch (e) {}
    renderHistory();
}

/* ---------- small DOM helpers ---------- */

function el(id) { return document.getElementById(id); }
function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function ul(items, cls) {
    return '<ul class="' + (cls || '') + '">' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
}
function visible(id, show) { el(id).style.display = show ? '' : 'none'; }

/* ---------- Open category check ---------- */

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
         '<div id="oReport" class="report" style="display:none"><pre>' + esc(report) + '</pre>' +
         '<div class="actions"><button id="oCopy">Copy</button>' +
         '<button id="oDownload">Download .txt</button></div></div>';
    el('openResult').innerHTML = h;
    el('oExport').onclick = function () {
        var r = el('oReport');
        r.style.display = r.style.display === 'none' ? '' : 'none';
    };
    el('oCopy').onclick = function () {
        if (navigator.clipboard) navigator.clipboard.writeText(report);
        else el('oReport').querySelector('pre').textContent = report;
    };
    el('oDownload').onclick = function () {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([report], { type: 'text/plain' }));
        a.download = 'uas-guide-assessment.txt';
        a.click();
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
        dimM: parseNum(el('mDim').value)
    };
}

function recalcMatch() {
    var d = collectMatch();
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

    /* Technical requirements checklist for the verdict */
    var entry = Cat.uaReq(match.verdict.id);
    if (entry && entry.sections.length) {
        var secs = Cat.reqSections(entry, d);
        var notes = Cat.reqNotes(entry, d);
        var pre = 'reqBox';
        h += '<h4>Technical requirements for the UA: ' + esc(entry.label) + '</h4>';
        if (notes.length) h += '<p class="small">' + notes.map(esc).join('<br>') + '</p>';
        h += '<p class="small">' + esc(entry.intro) + '</p><div class="reqs">';
        secs.forEach(function (sec) {
            h += '<h5>' + esc(sec.title) + '</h5>';
            sec.items.forEach(function (it) {
                var key = 'tick:' + match.verdict.id + ':' + it.s + ':' + it.i;
                var checked = false;
                try { checked = localStorage.getItem(key) === '1'; } catch (e) {}
                h += '<label class="reqitem"><input type="checkbox" data-key="' + esc(key) + '"' +
                     (checked ? ' checked' : '') + '> <span><strong>' + esc(it.req) + '</strong>' +
                     ' <em>' + esc(it.ref) + '</em>' +
                     (it.mit ? '<br><span class="small">If not: ' + esc(it.mit) + '</span>' : '') +
                     '</span></label>';
            });
        });
        h += '</div>';
    }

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
        h += '<p class="small">Advisory estimate only. The full SORA wizard is available in the UAS Guide app.</p>';
    } else if (qc && qc.error !== '') {
        h += '<h4>Specific category: SORA estimate</h4><p class="warn">' + esc(qc.error) + '</p>' +
             '<p class="small">Outside SORA\'s scope this points to the certified category - a certified UA and operator are required.</p>';
    }

    if (match.missing.length) {
        h += '<h4>Missing data</h4>' + ul(match.missing, 'reasons');
    }
    el('matchResult').innerHTML = h;
    document.querySelectorAll('#matchResult input[type=checkbox][data-key]').forEach(function (c) {
        c.onchange = function () {
            try { localStorage.setItem(c.getAttribute('data-key'), c.checked ? '1' : '0'); } catch (e) {}
        };
    });
}

/* ---------- tabs ---------- */

function showTab(name) {
    ['open', 'match', 'about'].forEach(function (t) {
        visible('tab-' + t, t === name);
        var b = el('nav-' + t);
        b.className = t === name ? 'active' : '';
    });
    window.scrollTo(0, 0);
}

/* ---------- init ---------- */

function init() {
    el('nav-open').onclick = function () { showTab('open'); };
    el('nav-match').onclick = function () { showTab('match'); recalcMatch(); };
    el('nav-about').onclick = function () { showTab('about'); };
    el('oRun').onclick = runOpenCheck;
    el('hClear').onclick = clearHistory;

    /* Open check: bind switches to the answers object (defaults as in the app) */
    var binds = [['vlos', 'vlos'], ['height', 'maxHeightOk'], ['drop', 'dropObjects'],
        ['assemblies', 'overAssemblies'], ['d30', 'uninvolved30m'], ['low', 'lowSpeed5ms'],
        ['d150', 'nearAssemblies150m'], ['bvlos', 'bvlos'], ['c5', 'classC5'], ['c6', 'classC6'],
        ['controlled', 'controlledArea'], ['sparse', 'sparselyPopulated'], ['within1km', 'within1km']];
    binds.forEach(function (b) {
        el(b[0]).onchange = function () { openAnswers[b[1]] = el(b[0]).checked; };
    });
    resetOpenAnswers();

    /* Matcher: live recalculation, like the app */
    ['mMass', 'mSpeed', 'mDim', 'mClass', 'mOpType', 'mHeight', 'mAssemblies', 'mDrop',
     'm30', 'mLow', 'm150', 'mControlled', 'mSparse', 'm1km', 'mSwarm', 'mGround', 'mAir']
        .forEach(function (id) {
            el(id).addEventListener('input', recalcMatch);
            el(id).addEventListener('change', recalcMatch);
        });

    var air = el('mAir');
    Sora.QC_AIR.forEach(function (a, i) {
        var o = document.createElement('option');
        o.value = String(i);
        o.textContent = a.label;
        air.appendChild(o);
    });

    renderHistory();
    recalcMatch();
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
