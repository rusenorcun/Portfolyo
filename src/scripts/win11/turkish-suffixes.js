/**
 * A small noun inflector for Turkish: vowel harmony, buffer letters and
 * consonant softening. Drives the demo in the Education panel and the
 * terminal's `ek` command.
 */

const VOWELS = 'aeıioöuü';
const VOICELESS = 'fstkçşhp';
const SOFT = { p: 'b', 'ç': 'c', t: 'd' };

export const ROOTS = [
  { word: 'ev' },
  { word: 'kitap', soft: true },
  { word: 'göz' },
  { word: 'okul' },
  { word: 'araba' },
  { word: 'ağaç', soft: true },
  { word: 'çocuk', soft: true },
  { word: 'renk', soft: true }
];

const last = s => s[s.length - 1];
const isVowel = c => VOWELS.includes(c);
const lastVowel = s => [...s].reverse().find(isVowel) || 'e';
const twoWay = s => ('aıou'.includes(lastVowel(s)) ? 'a' : 'e');
const fourWay = s => ({ a: 'ı', 'ı': 'ı', e: 'i', i: 'i', o: 'u', u: 'u', 'ö': 'ü', 'ü': 'ü' })[lastVowel(s)];
const hard = s => (VOICELESS.includes(last(s)) ? 't' : 'd');

// "renk" softens to g after n, any other k to ğ
function soften(word) {
  const c = last(word);
  if (c === 'k') return word.slice(0, -1) + (word.at(-2) === 'n' ? 'g' : 'ğ');
  return word.slice(0, -1) + (SOFT[c] || c);
}

const POSSESSIVE = {
  ben: s => (isVowel(last(s)) ? 'm' : `${fourWay(s)}m`),
  sen: s => (isVowel(last(s)) ? 'n' : `${fourWay(s)}n`),
  o: s => (isVowel(last(s)) ? `s${fourWay(s)}` : fourWay(s)),
  biz: s => `${isVowel(last(s)) ? '' : fourWay(s)}m${fourWay(s)}z`,
  siz: s => `${isVowel(last(s)) ? '' : fourWay(s)}n${fourWay(s)}z`
};

// `n` is the pronominal n that follows the third person possessive
const CASES = {
  i: (s, n) => `${n ? 'n' : isVowel(last(s)) ? 'y' : ''}${fourWay(s)}`,
  e: (s, n) => `${n ? 'n' : isVowel(last(s)) ? 'y' : ''}${twoWay(s)}`,
  de: (s, n) => `${n ? 'n' : ''}${n ? 'd' : hard(s)}${twoWay(s)}`,
  den: (s, n) => `${n ? 'n' : ''}${n ? 'd' : hard(s)}${twoWay(s)}n`,
  in: s => `${isVowel(last(s)) ? 'n' : ''}${fourWay(s)}n`
};

export const PERSONS = Object.keys(POSSESSIVE);
export const CASE_KEYS = Object.keys(CASES);

export function inflect(rootWord, { plural = false, person = null, kase = null } = {}) {
  const root = ROOTS.find(r => r.word === rootWord) || { word: rootWord };
  const parts = [{ kind: 'root', text: root.word }];
  let word = root.word;

  const add = (kind, text) => {
    if (root.soft && parts.length === 1 && isVowel(text[0])) {
      parts[0].text = word = soften(word);
      parts[0].softened = true;
    }
    parts.push({ kind, text });
    word += text;
  };

  if (plural) add('plural', `l${twoWay(word)}r`);
  if (person) add('person', POSSESSIVE[person](word));
  if (kase) add('case', CASES[kase](word, person === 'o'));
  return { word, parts };
}
