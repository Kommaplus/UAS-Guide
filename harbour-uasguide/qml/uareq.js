/* UAS Guide - technical requirements for the UA (shared data module).
 * Consolidates what the unmanned aircraft itself must satisfy per operation
 * context: Open category, STS standard scenarios, SORA operational
 * authorisation, and the applicable standards and conformity routes.
 * Data only + pure functions, ES5, node-testable.
 * Sources: Reg. (EU) 2019/947 (EAR rev. 2026-06-29), Delegated Reg.
 * (EU) 2019/945 and 2020/1058, JARUS SORA 2.5, CEN/ASD-STAN EN 4709 series.
 */
.pragma library

/* Each section: { id, title, intro, items: [{ ref, text, oso? }] }.
 * Items with an 'oso' number refer to a SORA 2.5 Annex E safety objective;
 * the SAIL applicability of each is rendered from sora.js (OSOS table)
 * via osoLevelsText() - single source of truth, no duplicated levels. */
var UA_REQ = [
    {
        id: 'open',
        title: 'Open category - the UA itself',
        intro: 'What the unmanned aircraft must satisfy when you fly in the Open category (A1/A2/A3). The class label is set by the manufacturer; the rest are obligations on the operator and remote pilot that concern the UA.',
        items: [
            { ref: 'UAS.OPEN.020(5)(a), 030(3), 040(4)(a)',
              text: 'Class label or privately built: the UA must be marked as class C0, C1, C2, C3 or C4 (Parts 1-5 of the Annex to Delegated Regulation (EU) 2019/945), or be privately built. Privately built UAS carry no class label and fly under the private-build rules of the Open subcategory instead: below 250 g and 19 m/s in A1, otherwise A3 (privately built UAS cannot be used in A2).' },
            { ref: 'Art. 14, Reg. (EU) 2019/945',
              text: 'CE marking and EU declaration of conformity (DoC) from the manufacturer, covering the class marking, and where applicable the direct remote identification add-on (Part 6). Keep the DoC available; the checklist in this app can document it per drone.' },
            { ref: 'Art. 14(8), Reg. (EU) 2019/947',
              text: 'Registration marking: when the operator is registered, every UA must carry the registration number - painted or affixed so it is visible on the UA, or accessible electronically (for example via a QR code on a UA below 250 g).' },
            { ref: 'UAS.OPEN.060(1)(d)',
              text: 'Condition for flight: the UAS must be in a condition to safely complete the intended flight, and if it has direct remote identification, that must be active and up to date before take-off.' },
            { ref: 'UAS.OPEN.060(1)(e)',
              text: 'Payload: any additional payload must not exceed the MTOM defined by the manufacturer, nor the MTOM limit of the class. This also applies to add-ons such as lights or a remote ID module.' },
            { ref: 'UAS.OPEN.060(2)(g)',
              text: 'Night operations: a green flashing light on the UA must be activated during flight at night. For C1-C3 UAS this light is required by the class itself.' },
            { ref: 'Geo-awareness / remote ID (class level)',
              text: 'Class C1, C2 and C3 UAS have built-in geo-awareness and direct remote identification per Parts 2-4 of Reg. (EU) 2019/945. C0, C4 and privately built UAS do not need them, but add-ons may be fitted voluntarily, and some geographical zones require them as a condition for access.' }
        ]
    },
    {
        id: 'sts',
        title: 'STS standard scenarios (Specific category)',
        intro: 'STS-01 and STS-02 require a specific class marking: C5 for STS-01 and C6 for STS-02 (Parts 16/17 of the Annex, inserted by Reg. (EU) 2020/1058).',
        items: [
            { ref: 'Part 16 (C5), Reg. (EU) 2020/1058',
              text: 'C5 (for STS-01): Part 4 limits (MTOM under 25 kg, dimension under 3 m) plus a reliable, predictable flight termination system independent of the automatic flight control system, a selectable speed limit and height limit, and C2 link quality monitoring for the remote pilot.' },
            { ref: 'Part 17 (C6), Reg. (EU) 2020/1058',
              text: 'C6 (for STS-02): Part 4 limits plus max 50 m/s ground speed, containment within a programmable operational volume, an independent flight termination that forces descent and prevents powered horizontal displacement, a programmable UA trajectory, continuous C2 link monitoring with warnings for degradation and loss, and position, speed and height data for the remote pilot and airspace observers.' },
            { ref: 'UAS.STS-01.020(1)(c)-(d)',
              text: 'STS-01 operating envelope: flight only over a controlled ground area with a contingency area of at least 10-25 m ground risk buffer (per the GRB table by MTOM), and a selectable class C5 speed limit of max 5 m/s ground speed unless tethered.' },
            { ref: 'UAS.STS-02.020(2)-(5)',
              text: 'STS-02 operating envelope: controlled area and sparsely populated ground, visibility above 5 km, UA in sight during launch and recovery, and containment within 1 km (2 km with airspace observers).' },
            { ref: 'PDRA-S01/S02',
              text: 'No C5/C6 label? The same operations can be run under EASA PDRA-S01/S02 with an operational authorisation instead of a declaration - the technical requirements are then agreed with the authority via the PDRA conditions rather than a class marking.' }
        ]
    },
    {
        id: 'sora',
        title: 'Specific category via SORA (operational authorisation)',
        intro: 'Under an operational authorisation with SORA 2.5 there is no class marking requirement: the technical requirements on the UA come from the operational risk assessment, documented as design evidence and containment robustness. Each OSO below shows which SAILs it applies to and at which robustness level (from Main Body Table 14; NR means the objective is not required).',
        items: [
            { ref: 'SORA 2.5, Step 8 + Annex D',
              text: 'Containment: at SAIL III and above the UA needs technical means proportionate to the required containment robustness (Low/Medium/High per Main Body Tables 8-13 and Annex E criteria): geofencing, flight termination or equivalent per Annex D, with the corresponding failure rate evidence and the 1:1 ground risk buffer principle. The FTB route in this app documents the reliability evidence case by case.' },
            { ref: 'SORA 2.5, OSO #02 (Annex E)', oso: 2,
              text: 'UAS manufactured by a competent and/or proven entity: designer and manufacturer competence, production and quality control. Evidence: manufacturer declarations, type and design documentation, production and test records.' },
            { ref: 'SORA 2.5, OSO #03 (Annex E)', oso: 3,
              text: 'UAS maintained by a competent and/or proven entity: maintenance programme, competent maintainers, spare parts control, recorded defects and their rectification. Evidence: maintenance manual, logs, review records.' },
            { ref: 'SORA 2.5, OSO #04 (Annex E)', oso: 4,
              text: 'UAS components essential to safe operations are designed to an Airworthiness Design Standard (ADS). Evidence: list of critical components, design standard declarations (DO-160, CS-23, SC Light-UAS etc.) and design documentation.' },
            { ref: 'SORA 2.5, OSO #05 (Annex E)', oso: 5,
              text: 'UAS is designed considering system safety and reliability: system safety analyses, failure modes, reliability targets. Evidence: FHA/FMEA or equivalent analyses and reliability data. NR at SAIL I-II, but novel or complex designs intended for SAIL II must still be assessed (Table 14 footnote c).' },
            { ref: 'SORA 2.5, OSO #06 (Annex E)', oso: 6,
              text: 'C3 link characteristics are appropriate for the operation: link performance for the intended operation, protection against interference and unauthorised access, and alerting of the remote pilot on link degradation.' },
            { ref: 'SORA 2.5, OSO #07 (Annex E)', oso: 7,
              text: 'Conformity check of the UAS configuration: the individual UA matches the design it was assessed against (as-built configuration), checked before operations and again after repairs or modifications.' },
            { ref: 'SORA 2.5, OSO #18 (Annex E)', oso: 18,
              text: 'Automatic protection of the flight envelope from human errors: geofencing, height limits and automatic flight termination - the technical basis behind the containment requirement in Step 8.' },
            { ref: 'SORA 2.5, OSO #20 (Annex E)', oso: 20,
              text: 'A Human Factors evaluation has been performed and the HMI found appropriate for the mission: the remote pilot interface supports safe operation of the UA in the intended mission.' },
            { ref: 'SORA 2.5, OSO #23 (Annex E)', oso: 23,
              text: 'Environmental conditions for safe operations are defined, measurable and adhered to: the operating envelope (wind, precipitation, temperature, visibility) is stated and respected by the crew.' },
            { ref: 'SORA 2.5, OSO #24 (Annex E)', oso: 24,
              text: 'UAS designed and qualified for adverse environmental conditions: wind, precipitation, temperature extremes. Evidence: design data and qualification test results (environmental testing per DO-160 at higher robustness levels).' },
            { ref: 'DVR / DVP',
              text: 'Airworthiness evidence: without a certified design, operators document airworthiness via a Design Verification Report / Design Verification Plan agreed with the authority (per AMC1 Art. 11), or via a design organisation approval (DOA) in the EASA system.' },
            { ref: 'SC Light-UAS / EN 4709-005/-006/-007',
              text: 'Voluntary means of compliance: EASA SC Light-UAS and the new CEN standards for geocaging, means to terminate flight and general C5/C6 product requirements can be used as recognised technical evidence in the application - the authority decides the final acceptance.' }
        ]
    },
    {
        id: 'standards',
        title: 'Standards and conformity routes',
        intro: 'How the manufacturer demonstrates compliance with the class requirements - relevant when you assess whether a drone is properly CE-marked.',
        items: [
            { ref: 'EN 4709-001:2026',
              text: 'Means of compliance for classes C0-C4 (open category): product requirements and verification, including the 80 J head-impact energy protocol and the 3 m/s low-speed mode test. Cited in the OJEU together with EN 4709-002:2023 (direct remote ID) and EN 4709-003:2026 (geo-awareness) per Implementing Decision (EU) 2026/2539.' },
            { ref: 'EN 4709-005/-006/-007:2026',
              text: 'New CEN/ASD-STAN standards published in 2026: geocaging (flight geography + contingency volume, automatic flight termination on breach), means to terminate flight (independence, no powered horizontal flight after activation, termination distance) and general product requirements for C5/C6. Published but not yet harmonised in the OJEU - voluntary means of compliance.' },
            { ref: 'Conformity assessment',
              text: 'Module A (internal production control, self-declaration) for C0, C4, C5, C6 and the remote ID add-on; classes C1-C3 require a notified body (Modules B+C or H) because they are not covered by self-declaration.' },
            { ref: 'Privately built UAS',
              text: 'Privately built UAS have no class marking and no CE route; they are subject to the Open category private-build rules instead, and the remote pilot is responsible for their safe design and construction (best practice per AMC1 UAS.OPEN.060(1)(d)).' }
        ]
    }
];

/* Number of sections (sanity for tests). */
function sectionCount() {
    return UA_REQ.length;
}

/* Total number of requirement items. */
function itemCount() {
    var n = 0;
    for (var i = 0; i < UA_REQ.length; i++) n += UA_REQ[i].items.length;
    return n;
}

/* All distinct reference strings, in order of first appearance. */
function allRefs() {
    var seen = {}, out = [];
    for (var i = 0; i < UA_REQ.length; i++) {
        var items = UA_REQ[i].items;
        for (var j = 0; j < items.length; j++) {
            if (!seen[items[j].ref]) { seen[items[j].ref] = true; out.push(items[j].ref); }
        }
    }
    return out;
}

/* Plain-text lines for export (history entries, reports). The SAIL
 * applicability per OSO must be appended by the caller using
 * sora.js osoLevelsText(item.oso) - kept out of this module so the
 * level data lives only in sora.js. */
function reqLines(title) {
    var lines = [title || 'UAS GUIDE - TECHNICAL REQUIREMENTS FOR THE UA', ''];
    for (var i = 0; i < UA_REQ.length; i++) {
        var s = UA_REQ[i];
        lines.push(s.title.toUpperCase());
        lines.push('');
        for (var j = 0; j < s.items.length; j++) {
            lines.push('  [' + s.items[j].ref + ']');
            lines.push('  ' + s.items[j].text);
            lines.push('');
        }
    }
    return lines;
}
