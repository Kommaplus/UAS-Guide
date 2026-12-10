.pragma library

// Shared drone profile (v0.1-41): whatever is entered on one page is
// offered on the other pages the next time they open - UAS information,
// operation questions, category match, the SORA wizard and MUASTA all
// draw from this one object. "New drone (clear shared data)" on the main
// page empties it and bumps GEN, so each page can also reset its local
// fields that are not part of the shared profile. Keys stay undefined
// until a value is entered, so an empty field never overwrites a filled
// one on another page.

var P = {}
var GEN = 0

function set(k, v) { P[k] = v }
function get(k) { return P[k] }
function has(k) { return P[k] !== undefined }
// Remove one key without clearing the whole profile ("Unknown" choices).
function unset(k) { delete P[k] }
function clear() { P = {}; GEN = GEN + 1 }

// Locale-tolerant number parsing (comma decimal separator).
function num(s) {
    var v = parseFloat(String(s).replace(/,/g, '.'))
    return isNaN(v) ? 0 : v
}
