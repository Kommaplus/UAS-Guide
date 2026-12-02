// Machine test of muasta.js - MAA-NOR Form MUASTA support.
// Run: node test-muasta.js
load = function () {}
var fs = require('fs')
var src = fs.readFileSync(__dirname + '/qml/muasta.js', 'utf8')
src = src.replace('.pragma library', '')
eval(src)

var pass = 0, fail = 0
function eq(name, got, want) {
    var g = JSON.stringify(got), w = JSON.stringify(want)
    if (g === w) { ++pass; console.log('PASS ' + name) }
    else { ++fail; console.log('FAIL ' + name + ': got ' + g + ' want ' + w) }
}
function has(name, text, needle) {
    eq(name, text.indexOf(needle) !== -1, true)
}

// --- 5.11 kinetic energy: E = 1/2 x m x v^2 ---
eq('kinetic energy 25 kg at 25 m/s', kineticEnergyJ(25, 25), 7812.5)
eq('kinetic energy 4 kg at 20 m/s', kineticEnergyJ(4, 20), 800)
eq('kinetic energy needs mass', kineticEnergyJ(0, 25), null)
eq('kinetic energy needs speed', kineticEnergyJ(25, 0), null)

// --- unit conversions (form wants m/s (kt) and m (ft)) ---
eq('10 m/s in kt', round1(msToKt(10)), 19.4)
eq('25 m/s in kt', round1(msToKt(25)), 48.6)
eq('100 m in ft', round1(mToFt(100)), 328.1)

// --- documentation matrix (blocks 5.19-5.25) ---
eq('doc block count', MUASTA_DOC.length, 7)
eq('doc blocks', MUASTA_DOC.map(function (d) { return d.block }).join(','),
   '5.19,5.20,5.21,5.22,5.23,5.24,5.25')
eq('5.19 applies to Open A3', docApplies('5.19', 'Open A3'), true)
eq('5.19 applies to Specific S1', docApplies('5.19', 'Specific S1'), true)
eq('5.19 not for Specific S2', docApplies('5.19', 'Specific S2'), false)
eq('5.20 applies to Open A1', docApplies('5.20', 'Open A1'), true)
eq('5.21 applies to Specific S1', docApplies('5.21', 'Specific S1'), true)
eq('5.21 applies to Specific S2', docApplies('5.21', 'Specific S2'), true)
eq('5.21 not for Open A1', docApplies('5.21', 'Open A1'), false)
eq('5.22 only for Specific S2', docApplies('5.22', 'Specific S2'), true)
eq('5.22 not for Specific S1', docApplies('5.22', 'Specific S1'), false)
eq('5.23 always applies', docApplies('5.23', 'Open A1'), true)
eq('5.25 always applies', docApplies('5.25', 'Specific S2'), true)
eq('unknown block never applies', docApplies('5.99', 'Open A1'), false)
eq('doc notes non-empty', MUASTA_DOC.every(function (d) { return d.detail.length > 40 }), true)

// --- form data text ---
var txt = muastaText({
    orgReg: 'R-123', orgName: 'Test Unit', orgOfficer: 'Ola Nordmann',
    pocName: 'Kari', pocTel: '+47 12345678', pocEmail: 'kari@example.no',
    manufacturer: 'Acme', model: 'X-1', uavType: 'Multirotor',
    category: 'Specific S1', serials: 'SN-001',
    dimM: 0.9, mtomKg: 25, hw: 'P/N 100 rev B', sw: 'v2.1',
    cruiseMs: 15, vmaxMs: 25, rangeM: 4000, altM: 120, enduranceH: 0.5,
    glide: 'n/a', commRangeM: 2000, commBand: '2.4 GHz',
    env: 'Operational', airspace: 'Danger area',
    tMin: '-10', tMax: '40', precip: 5,
    windHead: [8, 6, 5], windCross: [4, 3, 3], windGusts: [11, 8, 7],
    docRefs: 'DoC Acme 2026-01 rev 1',
    remarks: 'n/a', date: '2026-12-02', applicant: 'Kari, Avdelingssjef'
})
has('txt has 5.11 with energy', txt, '5.11 Maximum kinetic energy: 7812.5 J')
has('txt has kt conversion', txt, '(48.6 kt)')
has('txt has ft conversion', txt, 'ft')
has('txt has category', txt, '2.4 UAV category (BLF Annex 6): Specific S1')
has('txt 5.19 applies to S1', txt, '5.19 EU C0-C3 Declaration of Conformity: APPLIES to Specific S1')
has('txt 5.21 applies to S1', txt, '5.21 UAS Risk assessment report: APPLIES to Specific S1')
has('txt 5.22 not applicable to S1', txt, '5.22 Design verification report: not applicable to Specific S1')
has('txt has doc refs', txt, 'DoC Acme 2026-01 rev 1')
has('txt has wind flight', txt, 'Headwind: flight 8 m/s (15.6 kt), launch 6 m/s (11.7 kt), recovery 5 m/s (9.7 kt)')
has('txt has statement', txt, 'any referenced documentation can be presented on request')
has('txt has editable pdf note', txt, 'editable PDF')

// --- empty data: fallbacks, no crash ---
var txt2 = muastaText({
    orgReg: '', orgName: '', orgOfficer: '', pocName: '', pocTel: '', pocEmail: '',
    manufacturer: '', model: '', uavType: '', category: 'Open A1', serials: '',
    dimM: 0, mtomKg: 0, hw: '', sw: '',
    cruiseMs: 0, vmaxMs: 0, rangeM: 0, altM: 0, enduranceH: 0, glide: '',
    commRangeM: 0, commBand: '', env: '', airspace: '',
    tMin: '', tMax: '', precip: 0,
    windHead: [0, 0, 0], windCross: [0, 0, 0], windGusts: [0, 0, 0],
    docRefs: '', remarks: '', date: '', applicant: ''
})
has('empty txt marks not filled', txt2, '(not filled)')
has('empty txt energy needs data', txt2, 'needs MTOM and maximum airspeed')
has('empty txt wind not filled', txt2, 'Headwind: flight not filled')
has('empty txt 5.19 applies to Open A1', txt2, '5.19 EU C0-C3 Declaration of Conformity: APPLIES to Open A1')
has('empty txt 5.22 not for Open A1', txt2, '5.22 Design verification report: not applicable to Open A1')
has('empty txt serials n/a', txt2, '2.5 Serial number(s) / registration mark: n/a')

// --- wind text: kt values match the formula ---
eq('windText 8 m/s flight', windText([8, 0, 0]).indexOf('flight 8 m/s (15.6 kt)') !== -1, true)

console.log('')
console.log(pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
