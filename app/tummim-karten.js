// „In Tummim erklärt“ in den Wortkarten: zerlegt einen Vers des Kommentars Tummim in seine Erklärungen.
// Läuft in Node (tools/wort-fuer-wort/karten-index.js baut damit tummim-index.js) und als <script> in der Oberfläche (window.TummimKarten);
// beide zählen die Erklärungen gleich, deshalb genügt im Index die Nummer.
(function () {
  'use strict';
  const plain = h => String(h).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  // -> [{ level, head, tail, subs: [HTML] }]; head = fett gesetzter Anfang mit der hebräischen Angabe, tail = Text dahinter
  function split(html) {
    const out = []; let level = '';
    for (const raw of String(html || '').split(/<br\s*\/?>/)) {
      const l = raw.trim(), h = /^<b>(Für [^<]+)<\/b>$/.exec(l);
      if (h) { level = h[1]; continue; }
      if (/^◦/.test(l)) { if (out.length) out[out.length - 1].subs.push(l.replace(/^◦\s*/, '')); continue; }
      if (!/^•/.test(l)) continue;
      const t = l.replace(/^•\s*/, ''), m = /^(<b>.*?<\/b>(?:\s*\([^)]*\))?:?)\s*(.*)$/s.exec(t);
      out.push({ level, head: m ? m[1] : '', tail: m ? m[2] : t, subs: [] });
    }
    return out;
  }
  // Arten in der Reihenfolge der Karte; 0 = reine Formangabe, steht nicht im Index
  const KINDS = ['', 'Deutung', 'Seltenes Wort', 'Herkunft', 'Übersetzungen', 'Textzeugen', 'Bedeutung'];
  const api = { split, plain, KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.TummimKarten = api;
})();
