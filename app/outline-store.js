'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { sortTitles } = require('./order');
const { compileTerm } = require('./search');
const { variantenWeit } = require('./namen-varianten');

const fileKey = book => book.replace(/[^\p{L}\p{N} .'’-]/gu, '_').replace(/\.{2,}/g, '_');
const PAGE_SIZE = 60;
const TALMUD = new Set(['Berakhot', 'Shabbat', 'Eruvin', 'Pesachim', 'Shekalim', 'Rosh Hashanah', 'Yoma', 'Sukkah', 'Beitzah', 'Taanit', 'Megillah', 'Moed Katan', 'Chagigah',
  'Yevamot', 'Ketubot', 'Nedarim', 'Nazir', 'Sotah', 'Gittin', 'Kiddushin', 'Bava Kamma', 'Bava Metzia', 'Bava Batra', 'Sanhedrin', 'Makkot', 'Shevuot', 'Avodah Zarah', 'Horayot',
  'Zevachim', 'Menachot', 'Chullin', 'Bekhorot', 'Arakhin', 'Temurah', 'Keritot', 'Meilah', 'Tamid', 'Niddah']);

// Webfassung: die mitgelieferten Gliederungen liegen für die Suche gebündelt bereit (scripts/build-web-safran.cjs), statt einzeln vom Server.
// source: { dir, later: Set der Dateinamen, die erst danach geladen werden (Talmud, ohne Mizwot), read(name) → Text oder undefined }
let source = null;
const useSource = value => { source = value; };

async function readOutline(dir, name, filter, searching) {
  try {
    const text = (searching && source && dir === source.dir && await source.read(name)) || await fs.readFile(path.join(dir, name), 'utf8');
    if (filter && !text.includes('\\u')) {
      if (filter.mitzvotOnly && !text.includes('"mz"')) return null;
      if (filter.needle) {
        const has = text => filter.needle.some(word => text.includes(word));
        if (!has(text.toLowerCase()) && !has(fold(text))) return null;
      }
    }
    const outline = JSON.parse(text);
    return Array.isArray(outline?.sections) ? outline : null;
  } catch { return null; }
}

async function getOutline(dirs, book) {
  const exact = String(book ?? '').replace(/[^\p{L}\p{N} ,.'’-]/gu, '_').replace(/\.{2,}/g, '_');
  if (!exact) return null;
  for (const dir of dirs) {
    for (const name of new Set([fileKey(exact), exact])) {
      const outline = await readOutline(dir, name + '.json');
      if (outline) return outline;
    }
  }
  return null;
}

async function outlineFiles(dirs) {
  const files = new Map();
  for (const dir of dirs) {
    const names = await fs.readdir(dir, { withFileTypes: true }).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    for (const entry of names) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const name = entry.name.slice(0, -5);
      const key = fileKey(name);
      if (!files.has(key)) files.set(key, []);
      files.get(key).push({ dir, name: entry.name, title: name });
    }
  }
  return sortTitles([...files.values()], candidates => candidates[0].title);
}

const MARKS = /[\u0300-\u036f\u0591-\u05bd\u05bf\u05c1-\u05c2\u05c4-\u05c5\u05c7]/g;
const fold = text => text.normalize('NFD').toLowerCase().replace(MARKS, '').replace(/ß/g, 'ss')
  .replace(/[‐‑‒–—־]/g, '-');

function localized(record, key, lang) {
  const base = record[key] || '';
  return lang === 'he' ? base || record[key + '_en'] || record[key + '_de'] || ''
    : record[key + '_' + lang] || record[key + '_en'] || base;
}

function firstRef(ref, levels) {
  const start = String(ref ?? '').split(/[;,]/, 1)[0].trim().replace(/\s*[-–]\s*\d.*$/, '');
  if (levels === 2 && /^\d+:\d+$/.test(start)) return start + ':1';
  return /^\d+$/.test(start) && levels !== 2 ? start + ':1' : start;
}

function* outlineEntries(sections) {
  function* items(rows, section) {
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      yield { row, section, heading: false, ref: row.ref };
      yield* items(row.sub, section);
    }
  }
  for (const section of sections) {
    if (!section || !Array.isArray(section.items)) continue;
    yield { row: section, section, heading: true, ref: section.items.find(row => row && !row.mz && row.ref)?.ref };
    yield* items(section.items, section);
  }
}

async function searchOutlines(dirs, options, isCancelled = () => false, onPartial = null) {
  const query = String(options.query ?? '').trim().slice(0, 256);
  const kind = options.kind, lang = ['he', 'de', 'en'].includes(options.lang) ? options.lang : 'de';
  const offset = Number.isSafeInteger(options.offset) ? Math.max(0, options.offset) : 0;
  const mitzvah = kind !== 'outlines' && /^#?\s*\d{1,3}$/.test(query) ? Number(query.replace(/^#/, '')) : null;
  const terms = fold(query).split(/\s+/u).filter(Boolean);
  const plainTerms = [];
  const wildcardTerms = [];
  for (const term of terms) {
    if (/^[\p{L}\p{N}*?]+$/u.test(term) && /[*?]/.test(term) && /[\p{L}\p{N}]/u.test(term)) {
      wildcardTerms.push(compileTerm(term));
    } else plainTerms.push(term);
  }
  // Andere Schreibweisen eines Namens gelten als ganzes Wort („Jakob“ findet auch „Yaakov“ und „Jacob“)
  const needles = [...plainTerms, ...wildcardTerms.map(term => term.literal)].map((word, i) => ({ word, also: i < plainTerms.length ? variantenWeit(word) : [] }));
  const prefilter = {
    mitzvotOnly: kind === 'mitzvot' || mitzvah !== null,
    needle: mitzvah === null && needles.filter(term => /^[\p{L}\p{N}-]{3,}$/u.test(term.word)).map(term => [term.word, ...term.also])[0],
  };
  const languages = [...new Set([lang, 'de', 'en', 'he'])];
  if (!terms.length && kind !== 'mitzvot') return { results: [], total: 0, also: [], previous: null, next: null };
  // Der Talmud (feiner gegliedert als alles andere) steht hinten, sonst verdrängt er die übrigen Bücher von der ersten Seite
  const sorted = await outlineFiles(dirs), isTalmud = candidates => TALMUD.has(candidates[0].title);
  const files = [...sorted.filter(candidates => !isTalmud(candidates)), ...sorted.filter(isTalmud)];
  const isLater = candidates => candidates.length === 1 && candidates[0].dir === source.dir && source.later.has(candidates[0].name);
  const first = source ? files.filter(candidates => !isLater(candidates)) : files;
  if (first.length === files.length) return run(files);
  if (prefilter.mitzvotOnly) return run(first);
  if (onPartial && offset === 0) {
    const partial = await run(first);
    if (!isCancelled()) onPartial(partial);
  }
  return run(files);

  async function run(files) {
  const results = [], also = new Map();
  let total = 0;
  for (const candidates of files) {
    if (isCancelled()) break;
    let outline, selected;
    for (const [index, candidate] of candidates.entries()) {
      // A valid local file overrides the bundled one, even if it has no matches.
      outline = await readOutline(candidate.dir, candidate.name, index === candidates.length - 1 ? prefilter : null, true);
      if (outline) { selected = candidate; break; }
    }
    if (!outline) continue;
    const book = typeof outline.book === 'string' && outline.book.trim() ? outline.book : selected.title;
    for (const { row, section, heading, ref } of outlineEntries(outline.sections)) {
      const number = Number(row.mz) || null;
      if ((kind === 'mitzvot' && !number) || (kind === 'outlines' && number)) continue;
      if (mitzvah !== null && number !== mitzvah) continue;
      const key = heading ? 'head' : 'text';
      let matchedLang = lang;
      if (mitzvah === null && terms.length) {
        let previous;
        matchedLang = languages.find(language => {
          const text = [localized(row, key, language), localized(row, 'desc', language), ref].join(' ');
          if (text === previous) return false;
          previous = text;
          const searchable = fold(text);
          let words;
          const wordList = () => (words ||= searchable.match(/[\p{L}\p{N}]+/gu) || []);
          const found = [];
          if (!needles.every(term => {
            if (searchable.includes(term.word)) return true;
            const other = term.also.length && term.also.find(word => searchable.includes(word) && wordList().includes(word));
            if (other) found.push(other);
            return !!other;
          })) return false;
          if (!wildcardTerms.every(term => wordList().some(term.test))) return false;
          for (const word of found) also.set(word, (also.get(word) || 0) + 1);
          return true;
        });
        if (!matchedLang) continue;
      }
      if (total++ < offset || results.length >= PAGE_SIZE) continue;
      const text = localized(row, key, matchedLang);
      const description = localized(row, 'desc', matchedLang);
      const start = firstRef(ref, outline.levels);
      results.push({ book, ref: String(ref ?? ''), target: start ? book + ' ' + start : book,
        text, description, section: heading ? '' : localized(section, 'head', lang), number });
    }
  }
  return { results, total, also: [...also].sort((a, b) => b[1] - a[1]).map(([word]) => word), previous: offset ? Math.max(0, offset - PAGE_SIZE) : null,
    next: offset + PAGE_SIZE < total ? offset + PAGE_SIZE : null };
  }
}

module.exports = { getOutline, searchOutlines, useSource };
