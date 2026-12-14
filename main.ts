// Top-10 word frequency sprint.
//
// Words of up to 11 letters are packed into one exact integer: each letter
// becomes a base-27 digit (a=1 .. z=26) and the word is left-aligned in an
// 11-digit field, so the packed value is unique per word (27^11 < 2^53)
// and plain numeric order on packed values is exactly lexicographic order
// (a missing letter is digit 0, below every letter, so a word that begins
// another sorts first). Counting is an open-addressing table over typed
// arrays keyed by that integer: no string is allocated or hashed for a
// short word, and identity is the integer itself, never a hash alone.
// Longer words (rare, up to thousands of letters) are counted in a Map
// keyed by the word string. The best ten of each side are kept by
// insertion against the current tenth place, then merged.
const fs = require('fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;

// POW27[k] = 27^k, for left-aligning a word of length L by 27^(11-L).
const POW27 = [1, 27, 729, 19683, 531441, 14348907, 387420489, 10460353203,
  282429536481, 7625597484987, 205891132094649, 5559060566555523];

// Table sized to the input: distinct short words stay well under a quarter
// of the byte count in these tests, so the load factor stays low.
let cap = 1024;
while (cap < 262144 && cap * 4 < n) cap *= 2;
const mask = cap - 1;
const keys = new Float64Array(cap);
const cnts = new Int32Array(cap);
const occ = new Int32Array(cap);
let nocc = 0;
const long = new Map();

let code = 0; // base-27 digits of the current word, right-aligned
let len = 0;
let start = 0;

function flush(end) {
  if (len <= 11) {
    const la = code * POW27[11 - len];
    let h = (Math.imul(la | 0, 2654435761) ^
      Math.imul((la / 4294967296) | 0, 2246822519)) & mask;
    let k = keys[h];
    if (k === la) { cnts[h]++; return; }
    if (k !== 0) {
      // Collision: linear probe, bounded so a full table cannot spin.
      let probes = 0;
      do {
        h = (h + 1) & mask;
        k = keys[h];
        if (k === la) { cnts[h]++; return; }
      } while (k !== 0 && ++probes < cap);
      if (k !== 0) { // table full: fall through to the string map
        const w = buf.toString('latin1', start, end);
        long.set(w, (long.get(w) || 0) + 1);
        return;
      }
    }
    keys[h] = la;
    cnts[h] = 1;
    occ[nocc++] = h;
  } else {
    const w = buf.toString('latin1', start, end);
    long.set(w, (long.get(w) || 0) + 1);
  }
}

for (let i = 0; i < n; i++) {
  const c = buf[i];
  if (c >= 97 && c <= 122) {
    if (len === 0) start = i;
    code = code * 27 + (c - 96);
    len++;
  } else if (len !== 0) {
    flush(i);
    code = 0;
    len = 0;
  }
}
if (len !== 0) flush(n);

// Best ten short words: count descending, packed value ascending.
const topLa = new Float64Array(10);
const topC = new Int32Array(10);
let ntop = 0;
for (let j = 0; j < nocc; j++) {
  const h = occ[j];
  const la = keys[h];
  const c = cnts[h];
  if (ntop === 10 && (c < topC[9] || (c === topC[9] && la > topLa[9]))) continue;
  let i = ntop < 10 ? ntop++ : 9;
  while (i > 0 && (topC[i - 1] < c || (topC[i - 1] === c && topLa[i - 1] > la))) {
    topLa[i] = topLa[i - 1];
    topC[i] = topC[i - 1];
    i--;
  }
  topLa[i] = la;
  topC[i] = c;
}

function decode(la) {
  let w = '';
  for (let i = 10; i >= 0; i--) {
    const d = Math.floor(la / POW27[i]) % 27;
    if (d === 0) break;
    w += String.fromCharCode(96 + d);
  }
  return w;
}

const pairs = [];
for (let i = 0; i < ntop; i++) pairs.push([decode(topLa[i]), topC[i]]);

// Best ten long words, same ordering with real string comparison; the
// count check first keeps long shared prefixes out of most comparisons.
if (long.size !== 0) {
  const lt = new Array(10);
  let nlt = 0;
  for (const [w, c] of long) {
    if (nlt === 10) {
      const last = lt[9];
      if (c < last[1] || (c === last[1] && w > last[0])) continue;
    }
    let i = nlt < 10 ? nlt++ : 9;
    while (i > 0 && (lt[i - 1][1] < c || (lt[i - 1][1] === c && lt[i - 1][0] > w))) {
      lt[i] = lt[i - 1];
      i--;
    }
    lt[i] = [w, c];
  }
  for (let i = 0; i < nlt; i++) pairs.push(lt[i]);
  pairs.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  pairs.length = Math.min(pairs.length, 10);
}

let out = '';
for (const [w, c] of pairs) out += w + ' ' + c + '\n';
const outPath = outDir + '/' + name.slice(0, -3) + '.out';
try {
  fs.writeFileSync(outPath, out);
} catch (e) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, out);
}
