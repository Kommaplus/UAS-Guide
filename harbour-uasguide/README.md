# UAS Guide

A Sailfish OS walkthrough tool for UAS operation category checks, based on
JARUS SORA 2.5 (2024) and the EDA/MAWA Categorization Paper for military
UAS operations (2024).

## Status

**v0.1.0-1** - Open category check: a step-by-step questionnaire that
determines whether an intended UAS operation fits the Open subcategories
A1/A2/A3 (mirrored for state operations as MIL-UAS-OPEN), or requires the
Specific category (SORA). Results are stored locally for later reference.

## Design principles

- Civil rules are the **baseline**: state UAS operations must achieve the
  same safety level as the corresponding civil operation. Missing
  documentation or test evidence (gaps) must either be accepted by the
  authority or turned into operator restrictions until the safety level
  is demonstrated.
- The app is advisory guidance only. It is not a means of compliance and
  does not replace coordination with the competent authority.

## Roadmap

- 0.1.x - Open check with evidence/gap fields per requirement
- 0.2 - SORA first-phase guide (iGRC from population-density input, SAIL,
  containment level)
- 0.3 - Operational Safety Objectives checklist per SAIL (Annex E)
- 0.4 - Export of assessments (JSON/CSV) for authority correspondence

## Building

Sailfish SDK: aarch64 kit, Release, "Build RPM Package For Manual
Deployment". See the spec in `rpm/harbour-uasguide.spec`.

## License

BSD-3-Clause
