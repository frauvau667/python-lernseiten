/* ==========================================================
   Inhalte der Lernseite „15 Textdateien“
   (Der Programmkern steht in js/engine.js.)
   ========================================================== */
(function () {
  'use strict';
  const L = window.Lernseite;
  const { el, esc, highlight, pyFloat, py } = L.util;
  const R = (s) => py.strRepr(s);

  /* ---------- Dateiinhalt mit sichtbaren Zeilenumbrüchen ---------- */
  function showFile(box, content) {
    if (content === null) { box.innerHTML = '<span class="missing">Die Datei existiert nicht.</span>'; return; }
    if (content === '') { box.innerHTML = '<span class="missing">(leere Datei)</span>'; return; }
    box.innerHTML = content.split('\n').map(esc).join('<span class="nl">↵</span>\n');
  }

  /* ==========================================================
     Datei-Labor
     ========================================================== */
  function initFileLab() {
    const body = document.getElementById('fl-body');
    if (!body) return;
    const fileBox = document.getElementById('fl-file');
    const mode = document.getElementById('fl-mode'), act = document.getElementById('fl-act');
    const text = document.getElementById('fl-text'), tw = document.getElementById('fl-tw');
    const code = document.getElementById('fl-code'), log = document.getElementById('fl-log');
    const START = 'Brot\nMilch\n';
    let content;
    const line = (cls, t) => { const d = el('div', cls); d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; };
    const unescape = (s) => s.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    const draw = (changed) => {
      showFile(body, content);
      if (changed) { fileBox.classList.remove('is-changed'); void fileBox.offsetWidth; fileBox.classList.add('is-changed'); }
    };
    const preview = () => {
      tw.hidden = act.value !== 'write';
      const lines = ['with open("notizen.txt", "' + mode.value + '", encoding="utf-8") as file:'];
      if (act.value === 'write') lines.push('    file.write("' + text.value + '")');
      else lines.push('    print(file.read())');
      code.innerHTML = lines.map(highlight).join('\n');
    };
    const reset = () => { content = START; log.innerHTML = ''; line('c-muted', '# notizen.txt enthält ' + R(content)); draw(); preview(); };
    const run = () => {
      const m = mode.value, a = act.value, t = unescape(text.value);
      line('c-in', '>>> ' + code.textContent.split('\n').join('\n... '));
      const before = content;
      // 1. Öffnen
      if ((m === 'r' || m === 'r+') && content === null) {
        line('c-err', "FileNotFoundError: [Errno 2] No such file or directory: 'notizen.txt'");
        line('c-muted', '# Im Modus "' + m + '" muss die Datei bereits existieren.');
        return;
      }
      if (m === 'w' || m === 'w+') {
        content = '';
        line('c-muted', before === null ? '# Datei existierte nicht → wurde neu erstellt.' : '# Modus "' + m + '": Der bisherige Inhalt wurde beim Öffnen gelöscht!');
      }
      if (m === 'a' && content === null) { content = ''; line('c-muted', '# Datei existierte nicht → wurde neu erstellt.'); }
      // 2. Zugriff
      if (a === 'write') {
        if (m === 'r') line('c-err', 'io.UnsupportedOperation: not writable');
        else {
          if (m === 'a') content = content + t;
          else if (m === 'r+') content = t + content.slice(t.length);
          else content = t;
          line('c-muted', '# ' + t.length + ' Zeichen geschrieben' + (m === 'a' ? ' (am Ende angehängt)' : m === 'r+' ? ' (ab dem Anfang, vorhandene Zeichen wurden überschrieben)' : ''));
        }
      } else {
        if (m === 'w' || m === 'a') line('c-err', 'io.UnsupportedOperation: not readable');
        else {
          line('', content);
          line('c-muted', '# read() lieferte ' + R(content) + (m === 'w+' && content === '' ? '  – leer, weil "w+" den Inhalt beim Öffnen gelöscht hat.' : ''));
        }
      }
      line('c-muted', '# Datei geschlossen (Ende des with-Blocks)');
      draw(before !== content);
    };
    [mode, act].forEach((s) => s.addEventListener('change', preview));
    text.addEventListener('input', preview);
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    document.getElementById('fl-run').addEventListener('click', run);
    document.getElementById('fl-reset').addEventListener('click', reset);
    document.getElementById('fl-del').addEventListener('click', () => { content = null; line('c-muted', '# notizen.txt wurde gelöscht'); draw(true); });
    reset();
  }

  /* ==========================================================
     CSV-Labor
     ========================================================== */
  const CSV = 'Stadt;Temperatur;Regen\nSaarlouis;12.5;3.2\nDillingen;11.8;4\nSaarbrücken;13.1;0.5\nMerzig;10.9;6.75\n';

  const isNum = (s) => /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(s);

  // Ausgabe im Stil von tabulate (Format "simple")
  function tabulate(rows, headers) {
    const ncol = Math.max(headers.length, ...rows.map((r) => r.length));
    const cols = [];
    for (let c = 0; c < ncol; c++) {
      const vals = rows.map((r) => (r[c] === undefined ? '' : r[c].trim()));
      const numeric = vals.length && vals.every((v) => v !== '' && isNum(v));
      let cells;
      if (numeric) {
        const hasFloat = vals.some((v) => /[.eE]/.test(v));
        const nums = vals.map((v) => (hasFloat ? String(parseFloat(v)) : String(parseInt(v, 10))));
        const ip = nums.map((n) => n.split('.')[0]), fp = nums.map((n) => (n.includes('.') ? '.' + n.split('.')[1] : ''));
        const wi = Math.max(...ip.map((x) => x.length)), wf = Math.max(...fp.map((x) => x.length));
        cells = nums.map((n, i) => ip[i].padStart(wi) + fp[i].padEnd(wf));
      } else cells = vals;
      const h = headers[c] === undefined ? '' : headers[c];
      const w = Math.max(h.length + 2, ...cells.map((x) => x.length)); // tabulate: mindestens 2 Zeichen mehr als die Überschrift
      cols.push({ numeric, h: numeric ? h.padStart(w) : h.padEnd(w), cells: cells.map((x) => (numeric ? x.padStart(w) : x.padEnd(w))), w });
    }
    const out = [cols.map((c) => c.h).join('  '), cols.map((c) => '-'.repeat(c.w)).join('  ')];
    rows.forEach((_, i) => out.push(cols.map((c) => c.cells[i]).join('  ')));
    return out.map((l) => l.replace(/\s+$/, '')).join('\n');
  }

  function initCsv() {
    const ta = document.getElementById('csv-in');
    if (!ta) return;
    const selLine = document.getElementById('csv-line'), selCol = document.getElementById('csv-col');
    const steps = document.getElementById('csv-steps'), table = document.getElementById('csv-table'), ev = document.getElementById('csv-eval');
    ta.value = CSV.trimEnd();
    let lines = [], headers = [], rows = [];
    const parse = () => {
      const raw = ta.value.replace(/\r/g, '');
      const all = raw.split('\n');
      lines = all.map((l, i) => (i < all.length - 1 ? l + '\n' : l)).filter((l) => l.trim() !== '');
      headers = lines.length ? lines[0].trim().split(';') : [];
      rows = lines.slice(1).map((l) => l.trim().split(';'));
      // Auswahlfelder neu füllen
      const keepL = selLine.value, keepC = selCol.value;
      selLine.innerHTML = ''; selCol.innerHTML = '';
      lines.forEach((l, i) => { const o = el('option'); o.value = i; o.textContent = (i === 0 ? 'Überschrift: ' : 'Zeile ' + i + ': ') + l.trim().slice(0, 20); selLine.appendChild(o); });
      headers.forEach((h, i) => {
        if (rows.length && rows.every((r) => r[i] !== undefined && isNum(r[i]))) { const o = el('option'); o.value = i; o.textContent = h + ' (Index ' + i + ')'; selCol.appendChild(o); }
      });
      if (keepL && +keepL < lines.length) selLine.value = keepL; else if (lines.length > 1) selLine.value = 1;
      if (keepC && selCol.querySelector('option[value="' + keepC + '"]')) selCol.value = keepC;
    };
    const showSteps = () => {
      const i = +selLine.value;
      const l = lines[i];
      if (l === undefined) { steps.textContent = 'Die Datei ist leer.'; return; }
      const s = l.trim(), parts = s.split(';');
      steps.innerHTML =
        (i === 0 ? 'header = file.readline()' : 'line') + '  →  <b>' + esc(R(l)) + '</b><br>' +
        '.strip()  →  <b>' + esc(R(s)) + '</b>  <span class="small">(Zeilenumbruch entfernt)</span><br>' +
        '.split(";")  →  <span class="ok">' + esc(py.repr(parts)) + '</span>  <span class="small">(' + (i === 0 ? 'header' : 'info') + ': Liste mit ' + parts.length + ' Elementen – alles Strings!)</span>';
    };
    const evCode = document.getElementById('csv-eval-code');
    const evOut = document.getElementById('csv-eval-out');
    const showEval = () => {
      if (!selCol.value) {
        evCode.textContent = '';
        evOut.textContent = 'Keine Spalte gefunden, die nur Zahlen enthält.';
        return;
      }
      const c = +selCol.value;
      const name = headers[c];
      const code = [
        'table = []',
        '',
        'with open("wetter.csv", "r", encoding="utf-8") as file:',
        '    header = file.readline().strip().split(";")',
        '    for line in file:',
        '        info = line.strip().split(";")',
        '        table.append(info)',
        '',
        'summe = 0',
        'maximum = 0',
        'for info in table:                  # info ist wieder eine Liste',
        '    wert = float(info[' + c + '])          # Spalte "' + name + '"',
        '    summe = summe + wert',
        '    if wert > maximum:',
        '        maximum = wert',
        '        stadt = info[0]',
        '',
        'print(f"Summe: {round(summe, 2)}")',
        'print(f"Durchschnitt: {round(summe / len(table), 2)}")',
        'print(f"Größter Wert: {maximum} ({stadt})")'
      ];
      evCode.innerHTML = code.map(highlight).join('\n');
      const nums = rows.map((r) => parseFloat(r[c]));
      let sum = 0; nums.forEach((n) => { sum += n; });
      let mi = 0; nums.forEach((n, k) => { if (n > nums[mi]) mi = k; });
      const pr = L.util.pyRound;
      evOut.textContent = 'Summe: ' + pyFloat(pr(sum, 2)) + '\n' +
        'Durchschnitt: ' + pyFloat(pr(sum / nums.length, 2)) + '\n' +
        'Größter Wert: ' + pyFloat(nums[mi]) + ' (' + (rows[mi][0] || '').trim() + ')';
    };
    const update = () => { parse(); showSteps(); table.textContent = lines.length ? tabulate(rows, headers) : ''; showEval(); };
    ta.addEventListener('input', update);
    selLine.addEventListener('change', showSteps);
    selCol.addEventListener('change', showEval);
    update();
  }


  /* ==========================================================
     Was liefert die Schleife? split / DictReader
     ========================================================== */
  function initCsvCompare() {
    const out = document.getElementById('csv-compare-out');
    if (!out) return;
    const ta = document.getElementById('csv-in');
    const btns = document.querySelectorAll('#csv-compare [data-m]');
    let mode = 'split';
    const line = (cls, t) => { const d = el('div', cls); d.textContent = t; out.appendChild(d); };
    const show = () => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
      out.innerHTML = '';
      const lines = ta.value.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
      if (!lines.length) { line('c-muted', '# Die Datei ist leer.'); return; }
      const head = lines[0].trim().split(';');
      const rows = lines.slice(1).map((l) => l.trim().split(';'));
      if (mode === 'split') {
        line('c-in', 'header = file.readline().strip().split(";")');
        line('', '# header = ' + py.repr(head));
        line('c-in', 'for line in file:  info = line.strip().split(";")');
        rows.forEach((r) => line('', '# info = ' + py.repr(r)));
        line('c-muted', '# Jede Zeile wird zur Liste von Strings – Zugriff über den Index, z. B. info[1].');
      } else {
        line('c-in', 'reader = csv.DictReader(file, delimiter=";")');
        line('c-in', 'for entry in reader:');
        rows.forEach((r) => {
          const d = new Map(); head.forEach((h, i) => d.set(h, r[i] === undefined ? null : r[i]));
          line('', '# entry = ' + py.repr(d));
        });
        line('c-muted', '# Die Kopfzeile liefert die Schlüssel, jede weitere Zeile wird zu einem Dictionary – Zugriff über den Namen, z. B. entry["' + (head[1] || '') + '"].');
      }
    };
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; show(); }));
    ta.addEventListener('input', show);
    show();
  }

  /* ==========================================================
     Ganze Dateien schreiben: vier Wege
     ========================================================== */
  const WRITE = {
    txt: {
      name: 'einkauf.txt',
      code: [
        'einkauf = ["Brot", "Milch", "Eier", "Kaffee"]',
        '',
        'with open("einkauf.txt", "w", encoding="utf-8") as file:',
        '    for eintrag in einkauf:',
        '        file.write(eintrag + "\\n")'
      ],
      file: 'Brot\nMilch\nEier\nKaffee\n',
      note: 'Jedes Element der Liste wird zu einer Zeile.'
    },
    csvw: {
      name: 'wetter_neu.csv',
      code: [
        'table = [["Saarlouis", 12.5, 3.2],',
        '         ["Dillingen", 11.8, 4],',
        '         ["Merzig", 10.9, 6.75]]',
        '',
        'with open("wetter_neu.csv", "w", encoding="utf-8") as file:',
        '    file.write("Stadt;Temperatur;Regen\\n")',
        '    for info in table:',
        '        file.write(f"{info[0]};{info[1]};{info[2]}\\n")'
      ],
      file: 'Stadt;Temperatur;Regen\nSaarlouis;12.5;3.2\nDillingen;11.8;4\nMerzig;10.9;6.75\n',
      note: 'Gleiches Prinzip: eine Zeile pro Datensatz. Neu sind nur die Kopfzeile und die Semikolons zwischen den Werten. Zahlen muss man nicht umwandeln – der f-String macht daraus automatisch Text.'
    },
    dictwriter: {
      name: 'wetter_neu.csv',
      code: [
        'import csv',
        '',
        'table = [{"Stadt": "Saarlouis", "Temperatur": 12.5, "Regen": 3.2},',
        '         {"Stadt": "Dillingen", "Temperatur": 11.8, "Regen": 4},',
        '         {"Stadt": "Merzig", "Temperatur": 10.9, "Regen": 6.75}]',
        'spalten = ["Stadt", "Temperatur", "Regen"]',
        '',
        'with open("wetter_neu.csv", "w", encoding="utf-8", newline="") as file:',
        '    writer = csv.DictWriter(file, fieldnames=spalten, delimiter=";")',
        '    writer.writeheader()',
        '    for entry in table:',
        '        writer.writerow(entry)'
      ],
      file: 'Stadt;Temperatur;Regen\nSaarlouis;12.5;3.2\nDillingen;11.8;4\nMerzig;10.9;6.75\n',
      note: 'Die Daten liegen als Dictionaries vor. <code>writeheader()</code> schreibt die Kopfzeile, <code>writerow()</code> je eine Zeile – es entsteht dieselbe Datei.'
    }
  };

  function initWriteCompare() {
    const codeEl = document.getElementById('wc-code');
    if (!codeEl) return;
    const nameEl = document.getElementById('wc-name'), fileEl = document.getElementById('wc-file'), noteEl = document.getElementById('wc-note');
    const btns = document.querySelectorAll('#write-compare [data-w]');
    const show = (k) => {
      const w = WRITE[k];
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === k)));
      codeEl.innerHTML = w.code.map(highlight).join('\n');
      nameEl.textContent = '📄 ' + w.name;
      showFile(fileEl, w.file);
      noteEl.innerHTML = w.note;
    };
    btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.w)));
    show('txt');
  }

  L.onInit(() => { initFileLab(); initCsv(); initCsvCompare(); initWriteCompare(); });

  /* ==========================================================
     Beispiele: Zeilenweise lesen ohne und mit strip()
     ========================================================== */
  function readExample(withStrip) {
    const code = [
      'with open("notizen.txt", "w", encoding="utf-8") as file:',
      '    file.write("Brot\\n")',
      '    file.write("Milch\\n")',
      '',
      'with open("notizen.txt", "r", encoding="utf-8") as file:',
      '    for line in file:'
    ];
    if (withStrip) code.push('        line = line.strip()');
    code.push('        print(line)');
    code.push('print("Ende")');
    const pl = withStrip ? 8 : 7, endL = withStrip ? 9 : 8;
    const notes = {
      1: '<b>Datei zum Schreiben öffnen.</b> Im Modus "w" wird sie neu angelegt (bzw. geleert). Mit <code>as file</code> wird sie im with-Block unter dem Namen <code>file</code> angesprochen.',
      2: '<b>Schreiben:</b> <code>\\n</code> sorgt für einen Zeilenumbruch nach „Brot“.',
      3: '<b>Zweite Zeile</b> schreiben.',
      5: '<b>Datei zum Lesen öffnen.</b> Die erste Datei wurde am Ende des ersten with-Blocks automatisch geschlossen.',
      6: '<b>Zeilenweise lesen:</b> <code>line</code> enthält bei jedem Durchlauf eine Zeile der Datei – <b>einschließlich</b> des <code>\\n</code> am Ende (siehe Arbeitsspeicher).'
    };
    if (withStrip) notes[7] = '<b>strip()</b> entfernt den Zeilenumbruch (und Leerzeichen) am Anfang und Ende der Zeile.';
    notes[pl] = withStrip ? '<b>Ausgabe</b> ohne zusätzliche Leerzeile.' : '<b>Ausgabe:</b> <code>line</code> endet mit <code>\\n</code>, und <code>print()</code> hängt noch einen Zeilenumbruch an – in der Ausgabe entsteht deshalb eine <b>Leerzeile</b>.';
    notes[endL] = '<b>Nach der Schleife.</b>';
    return {
      memory: true,
      code: code.join('\n'),
      lineNotes: notes,
      inputs: [],
      run() {
        const F = 'notizen.txt (Datei)';
        const s = [
          { lines: [1], vars: { file: ['geöffnet: "w"', 'file'], [F]: ["''", 'file'] } },
          { lines: [2], vars: { [F]: ["'Brot\\n'", 'file'] } },
          { lines: [3], vars: { [F]: ["'Brot\\nMilch\\n'", 'file'] } },
          { lines: [1], vars: { file: ['geschlossen', 'file'] } },
          { lines: [5], vars: { file: ['geöffnet: "r"', 'file'] } }
        ];
        // Keine Kommentare in der Konsole während der Schleife – sonst wären die Leerzeilen nicht zu erkennen.
        ['Brot', 'Milch'].forEach((w) => {
          s.push({ lines: [6], vars: { line: ["'" + w + "\\n'", 'str'] } });
          if (withStrip) s.push({ lines: [7], vars: { line: ["'" + w + "'", 'str'] } });
          s.push({ lines: [pl], print: withStrip ? w : w + '\n\u200b' });
        });
        s.push({ lines: [6] });
        s.push({ lines: [5], vars: { file: ['geschlossen', 'file'] } });
        s.push({ lines: [endL], print: 'Ende' });
        return s;
      }
    };
  }
  L.addExamples({ lesen1: readExample(false), lesen2: readExample(true) });

  L.addExamples({
    csv_kopf: { memory: true, code: "with open(\"wetter.csv\", \"r\", encoding=\"utf-8\") as file:\n    header = file.readline().strip().split(\";\")\n    for line in file:\n        info = line.strip().split(\";\")\n        print(f\"{info[0]}: {info[1]} °C\")", lineNotes: {"1": "<b>Datei zum Lesen öffnen.</b>", "2": "<b>Kopfzeile lesen:</b> <code>readline()</code> liest genau eine Zeile – die Überschriften. Sie werden gleich mit <code>strip()</code> und <code>split(\";\")</code> zerlegt und als Liste <code>header</code> gespeichert.", "3": "<b>Schleife über die restlichen Zeilen.</b> Sie beginnt dort, wo <code>readline()</code> aufgehört hat – also bei der zweiten Zeile.", "4": "<b>Zeile zerlegen:</b> <code>info</code> ist eine Liste mit drei Strings.", "5": "<b>Ausgabe:</b> <code>info[0]</code> ist die Stadt, <code>info[1]</code> die Temperatur."}, inputs: [], run() { return [{"lines": [1], "vars": {"file": ["geöffnet: \"r\"", "file"]}}, {"lines": [2], "vars": {"header": ["['Stadt', 'Temperatur', 'Regen']", "list"]}}, {"lines": [3], "vars": {"line": ["'Saarlouis;12.5;3.2\\n'", "str"]}}, {"lines": [4], "vars": {"info": ["['Saarlouis', '12.5', '3.2']", "list"]}}, {"lines": [5], "print": "Saarlouis: 12.5 °C"}, {"lines": [3], "vars": {"line": ["'Dillingen;11.8;4\\n'", "str"]}}, {"lines": [4], "vars": {"info": ["['Dillingen', '11.8', '4']", "list"]}}, {"lines": [5], "print": "Dillingen: 11.8 °C"}, {"lines": [3], "vars": {"line": ["'Saarbrücken;13.1;0.5\\n'", "str"]}}, {"lines": [4], "vars": {"info": ["['Saarbrücken', '13.1', '0.5']", "list"]}}, {"lines": [5], "print": "Saarbrücken: 13.1 °C"}, {"lines": [3], "vars": {"line": ["'Merzig;10.9;6.75\\n'", "str"]}}, {"lines": [4], "vars": {"info": ["['Merzig', '10.9', '6.75']", "list"]}}, {"lines": [5], "print": "Merzig: 10.9 °C"}, {"lines": [3]}, {"lines": [1], "vars": {"file": ["geschlossen", "file"]}, "check": "with-Block zu Ende → Datei automatisch geschlossen"}]; } },
    csv_auswerten: { memory: true, code: "table = []\nwith open(\"wetter.csv\", \"r\", encoding=\"utf-8\") as file:\n    header = file.readline().strip().split(\";\")\n    for line in file:\n        info = line.strip().split(\";\")\n        table.append(info)\n\nsumme = 0\nmax_regen = 0\nfor info in table:\n    summe = summe + float(info[1])\n    if float(info[2]) > max_regen:\n        max_regen = float(info[2])\n        stadt = info[0]\n\nprint(f\"Durchschnitt: {round(summe / len(table), 1)} °C\")\nprint(f\"Am meisten Regen: {stadt} ({max_regen} mm)\")", lineNotes: {"1": "<b>Leere Liste</b> für alle Datensätze.", "3": "<b>Kopfzeile</b> mit <code>readline()</code> lesen – sie wird nicht ausgewertet.", "5": "<b>Zeile zerlegen</b> in die Liste <code>info</code>.", "6": "<b>Anhängen:</b> Die ganze Liste <code>info</code> wird ein Element von <code>table</code>.", "8": "<b>Startwerte</b> für die Summe und den bisher größten Regenwert.", "10": "<b>Schleife über table:</b> <code>info</code> ist bei jedem Durchlauf wieder eine Liste wie <code>['Saarlouis', '12.5', '3.2']</code> – damit arbeiten Sie wie in Kapitel 10.", "11": "<b>Temperatur aufsummieren.</b> Die Werte sind Strings, deshalb <code>float()</code>.", "12": "<b>Vergleich</b> mit dem bisher größten Regenwert.", "13": "<b>Neuer Höchstwert</b> – Wert und Stadt merken.", "16": "<b>Durchschnitt</b> = Summe geteilt durch die Anzahl der Städte (<code>len(table)</code>).", "17": "<b>Ausgabe</b> der Stadt mit dem meisten Regen."}, inputs: [], run() { return [{"lines": [1], "vars": {"table": ["[]", "list"]}}, {"lines": [2], "vars": {"file": ["geöffnet: \"r\"", "file"]}}, {"lines": [3], "vars": {"header": ["['Stadt', 'Temperatur', 'Regen']", "list"]}}, {"lines": [4], "vars": {"line": ["'Saarlouis;12.5;3.2\\n'", "str"]}}, {"lines": [5], "vars": {"info": ["['Saarlouis', '12.5', '3.2']", "list"]}}, {"lines": [6], "vars": {"table": ["[['Saarlouis', '12.5', '3.2']]", "list"]}}, {"lines": [4], "vars": {"line": ["'Dillingen;11.8;4\\n'", "str"]}}, {"lines": [5], "vars": {"info": ["['Dillingen', '11.8', '4']", "list"]}}, {"lines": [6], "vars": {"table": ["[['Saarlouis', '12.5', '3.2'], ['Dillingen', '11.8', '4']]", "list"]}}, {"lines": [4], "vars": {"line": ["'Saarbrücken;13.1;0.5\\n'", "str"]}}, {"lines": [5], "vars": {"info": ["['Saarbrücken', '13.1', '0.5']", "list"]}}, {"lines": [6], "vars": {"table": ["[['Saarlouis', '12.5', '3.2'], ['Dillingen', '11.8', '4']…", "list"]}}, {"lines": [4], "vars": {"line": ["'Merzig;10.9;6.75\\n'", "str"]}}, {"lines": [5], "vars": {"info": ["['Merzig', '10.9', '6.75']", "list"]}}, {"lines": [6]}, {"lines": [4]}, {"lines": [2], "vars": {"file": ["geschlossen", "file"]}, "check": "with-Block zu Ende → Datei automatisch geschlossen"}, {"lines": [8], "vars": {"summe": ["0", "int"]}}, {"lines": [9], "vars": {"max_regen": ["0", "int"]}}, {"lines": [10], "vars": {"info": ["['Saarlouis', '12.5', '3.2']", "list"]}}, {"lines": [11], "vars": {"summe": ["12.5", "float"]}}, {"lines": [12]}, {"lines": [13], "vars": {"max_regen": ["3.2", "float"]}}, {"lines": [14], "vars": {"stadt": ["'Saarlouis'", "str"]}}, {"lines": [10], "vars": {"info": ["['Dillingen', '11.8', '4']", "list"]}}, {"lines": [11], "vars": {"summe": ["24.3", "float"]}}, {"lines": [12]}, {"lines": [13], "vars": {"max_regen": ["4.0", "float"]}}, {"lines": [14], "vars": {"stadt": ["'Dillingen'", "str"]}}, {"lines": [10], "vars": {"info": ["['Saarbrücken', '13.1', '0.5']", "list"]}}, {"lines": [11], "vars": {"summe": ["37.4", "float"]}}, {"lines": [12]}, {"lines": [10], "vars": {"info": ["['Merzig', '10.9', '6.75']", "list"]}}, {"lines": [11], "vars": {"summe": ["48.3", "float"]}}, {"lines": [12]}, {"lines": [13], "vars": {"max_regen": ["6.75", "float"]}}, {"lines": [14], "vars": {"stadt": ["'Merzig'", "str"]}}, {"lines": [10]}, {"lines": [16], "print": "Durchschnitt: 12.1 °C"}, {"lines": [17], "print": "Am meisten Regen: Merzig (6.75 mm)"}]; } },
    csv_dict: { memory: true, code: "import csv\n\nsumme = 0\nanzahl = 0\nwith open(\"wetter.csv\", \"r\", encoding=\"utf-8\") as file:\n    reader = csv.DictReader(file, delimiter=\";\")\n    for entry in reader:\n        temp = float(entry[\"Temperatur\"])\n        print(f\"{entry['Stadt']}: {temp} °C\")\n        summe = summe + temp\n        anzahl = anzahl + 1\n\nprint(f\"Durchschnitt: {round(summe / anzahl, 1)} °C\")", lineNotes: {"1": "<b>Modul csv importieren</b> – gehört zur Standardbibliothek.", "5": "<b>Datei öffnen</b> wie gewohnt.", "6": "<b>DictReader anlegen:</b> <code>delimiter=\";\"</code> nennt das Trennzeichen. Die Kopfzeile liest der <code>reader</code> selbst – sie liefert die Schlüssel.", "7": "<b>Schleife:</b> <code>entry</code> ist bei jedem Durchlauf ein <b>Dictionary</b>, z. B. <code>{'Stadt': 'Saarlouis', 'Temperatur': '12.5', 'Regen': '3.2'}</code>.", "8": "<b>Zugriff über den Spaltennamen.</b> Der Wert ist ein String – deshalb <code>float()</code>.", "9": "<b>Ausgabe</b> von Stadt und Temperatur.", "13": "<b>Durchschnitt</b> ausgeben."}, inputs: [], run() { return [{"lines": [1]}, {"lines": [3], "vars": {"summe": ["0", "int"]}}, {"lines": [4], "vars": {"anzahl": ["0", "int"]}}, {"lines": [5], "vars": {"file": ["geöffnet: \"r\"", "file"]}}, {"lines": [6], "vars": {"reader": ["DictReader", "csv"]}}, {"lines": [7], "vars": {"entry": ["{'Stadt': 'Saarlouis', 'Temperatur': '12.5', 'Regen': '3.2'}", "dict"]}}, {"lines": [8], "vars": {"temp": ["12.5", "float"]}}, {"lines": [9], "print": "Saarlouis: 12.5 °C"}, {"lines": [10], "vars": {"summe": ["12.5", "float"]}}, {"lines": [11], "vars": {"anzahl": ["1", "int"]}}, {"lines": [7], "vars": {"entry": ["{'Stadt': 'Dillingen', 'Temperatur': '11.8', 'Regen': '4'}", "dict"]}}, {"lines": [8], "vars": {"temp": ["11.8", "float"]}}, {"lines": [9], "print": "Dillingen: 11.8 °C"}, {"lines": [10], "vars": {"summe": ["24.3", "float"]}}, {"lines": [11], "vars": {"anzahl": ["2", "int"]}}, {"lines": [7], "vars": {"entry": ["{'Stadt': 'Saarbrücken', 'Temperatur': '13.1', 'Regen': '…", "dict"]}}, {"lines": [8], "vars": {"temp": ["13.1", "float"]}}, {"lines": [9], "print": "Saarbrücken: 13.1 °C"}, {"lines": [10], "vars": {"summe": ["37.4", "float"]}}, {"lines": [11], "vars": {"anzahl": ["3", "int"]}}, {"lines": [7], "vars": {"entry": ["{'Stadt': 'Merzig', 'Temperatur': '10.9', 'Regen': '6.75'}", "dict"]}}, {"lines": [8], "vars": {"temp": ["10.9", "float"]}}, {"lines": [9], "print": "Merzig: 10.9 °C"}, {"lines": [10], "vars": {"summe": ["48.3", "float"]}}, {"lines": [11], "vars": {"anzahl": ["4", "int"]}}, {"lines": [7]}, {"lines": [5], "vars": {"file": ["geschlossen", "file"]}, "check": "with-Block zu Ende → Datei automatisch geschlossen"}, {"lines": [13], "print": "Durchschnitt: 12.1 °C"}]; } },
    schreiben_csv: { memory: true, code: "table = [[\"Saarlouis\", 12.5, 3.2],\n         [\"Dillingen\", 11.8, 4],\n         [\"Merzig\", 10.9, 6.75]]\n\nwith open(\"wetter_neu.csv\", \"w\", encoding=\"utf-8\") as file:\n    file.write(\"Stadt;Temperatur;Regen\\n\")\n    for info in table:\n        file.write(f\"{info[0]};{info[1]};{info[2]}\\n\")\n\nprint(\"wetter_neu.csv wurde gespeichert.\")", lineNotes: {"1": "<b>Daten:</b> Die Liste <code>table</code> enthält für jede Stadt eine Liste.", "5": "<b>Datei zum Schreiben öffnen.</b> Modus <code>\"w\"</code>: Die Datei wird neu angelegt bzw. geleert.", "6": "<b>Kopfzeile</b> schreiben – mit Semikolon als Trennzeichen und <code>\\n</code> am Ende.", "7": "<b>Schleife über table:</b> <code>info</code> ist jeweils eine Liste, z. B. <code>[\"Saarlouis\", 12.5, 3.2]</code>.", "8": "<b>Eine Datenzeile schreiben:</b> Der f-String setzt die drei Werte mit Semikolons dazwischen zusammen. Zahlen werden dabei automatisch zu Text.", "10": "<b>Nach dem with-Block</b> ist die Datei geschlossen und vollständig gespeichert."}, inputs: [], run() { return [{"lines": [1]}, {"lines": [2]}, {"lines": [3]}, {"lines": [1], "vars": {"table": ["[['Saarlouis', 12.5, 3.2], ['Dillingen', 11.8, 4], ['Merz…", "list"]}}, {"lines": [5], "vars": {"file": ["geöffnet: \"w\"", "file"], "wetter_neu.csv (Datei)": ["''", "file"]}}, {"lines": [6], "vars": {"wetter_neu.csv (Datei)": ["'Stadt;Temperatur;Regen\\n'", "file"]}}, {"lines": [7], "vars": {"info": ["['Saarlouis', 12.5, 3.2]", "list"]}}, {"lines": [8], "vars": {"wetter_neu.csv (Datei)": ["'Stadt;Temperatur;Regen\\nSaarlouis;12.5;3.2\\n'", "file"]}}, {"lines": [7], "vars": {"info": ["['Dillingen', 11.8, 4]", "list"]}}, {"lines": [8], "vars": {"wetter_neu.csv (Datei)": ["'Stadt;Temperatur;Regen\\nSaarlouis;12.5;3.2\\nDillingen;11.8;4\\n'", "file"]}}, {"lines": [7], "vars": {"info": ["['Merzig', 10.9, 6.75]", "list"]}}, {"lines": [8], "vars": {"wetter_neu.csv (Datei)": ["'Stadt;Temperatur;Regen\\nSaarlouis;12.5;3.2\\nDillingen;11.8;4\\nMerzig;10.9;6.75\\n'", "file"]}}, {"lines": [7]}, {"lines": [5], "vars": {"file": ["geschlossen", "file"]}, "check": "with-Block zu Ende → Datei automatisch geschlossen"}, {"lines": [10], "print": "wetter_neu.csv wurde gespeichert."}]; } },
    csv_dictwriter: { memory: true, code: "import csv\n\nnoten = [{\"Name\": \"Ada\", \"Mathe\": 1, \"Deutsch\": 2},\n         {\"Name\": \"Alan\", \"Mathe\": 2, \"Deutsch\": 3}]\nspalten = [\"Name\", \"Mathe\", \"Deutsch\"]\n\nwith open(\"noten.csv\", \"w\", encoding=\"utf-8\", newline=\"\") as file:\n    writer = csv.DictWriter(file, fieldnames=spalten, delimiter=\";\")\n    writer.writeheader()\n    for entry in noten:\n        writer.writerow(entry)\n\nprint(\"noten.csv wurde gespeichert.\")", lineNotes: {"1": "<b>Modul csv importieren.</b>", "3": "<b>Daten:</b> eine Liste mit einem Dictionary pro Person (Kapitel 12).", "5": "<b>Spaltennamen</b> – sie bestimmen, welche Schlüssel in welcher Reihenfolge als Spalten geschrieben werden.", "7": "<b>Datei öffnen</b> – zusätzlich mit <code>newline=\"\"</code>. Sonst entstehen unter Windows zwischen den Datensätzen Leerzeilen.", "8": "<b>DictWriter anlegen:</b> das Gegenstück zum <code>DictReader</code>. <code>fieldnames</code> nennt die Spalten, <code>delimiter</code> das Trennzeichen.", "9": "<b>writeheader()</b> schreibt die Kopfzeile aus <code>fieldnames</code>.", "10": "<b>Schleife</b> über alle Dictionaries.", "11": "<b>writerow(entry)</b> schreibt ein Dictionary als eine Zeile. Trennzeichen, Zeilenumbruch und das Umwandeln der Zahlen übernimmt der <code>writer</code>.", "13": "<b>Nach dem with-Block</b> ist die Datei gespeichert."}, inputs: [], run() { return [{"lines": [1]}, {"lines": [3]}, {"lines": [4]}, {"lines": [3], "vars": {"noten": ["[{'Name': 'Ada', 'Mathe': 1, 'Deutsch': 2}, {'Name': 'Ala…", "list"]}}, {"lines": [5], "vars": {"spalten": ["['Name', 'Mathe', 'Deutsch']", "list"]}}, {"lines": [7], "vars": {"file": ["geöffnet: \"w\"", "file"], "noten.csv (Datei)": ["''", "file"]}}, {"lines": [8], "vars": {"writer": ["DictReader", "csv"]}}, {"lines": [9], "vars": {"noten.csv (Datei)": ["'Name;Mathe;Deutsch\\n'", "file"]}}, {"lines": [10], "vars": {"entry": ["{'Name': 'Ada', 'Mathe': 1, 'Deutsch': 2}", "dict"]}}, {"lines": [11], "vars": {"noten.csv (Datei)": ["'Name;Mathe;Deutsch\\nAda;1;2\\n'", "file"]}}, {"lines": [10], "vars": {"entry": ["{'Name': 'Alan', 'Mathe': 2, 'Deutsch': 3}", "dict"]}}, {"lines": [11], "vars": {"noten.csv (Datei)": ["'Name;Mathe;Deutsch\\nAda;1;2\\nAlan;2;3\\n'", "file"]}}, {"lines": [10]}, {"lines": [7], "vars": {"file": ["geschlossen", "file"]}, "check": "with-Block zu Ende → Datei automatisch geschlossen"}, {"lines": [13], "print": "noten.csv wurde gespeichert."}]; } }
  });


  /* ==========================================================
     Quiz
     ========================================================== */
  L.setQuiz([
    { q: 'Was passiert, wenn man eine vorhandene Datei im Modus "w" öffnet?', opts: ['Neuer Text wird angehängt', 'Der bisherige Inhalt wird gelöscht', 'Es gibt einen Fehler', 'Die Datei wird nur gelesen'], a: 1,
      ex: '"w" leert die Datei schon beim Öffnen. Zum Anhängen verwendet man "a".' },
    { q: 'Welcher Modus führt zu einem Fehler, wenn die Datei nicht existiert?', opts: ['"w"', '"a"', '"r"', '"w+"'], a: 2,
      ex: 'Lesen kann man nur aus einer vorhandenen Datei: <code>FileNotFoundError</code>. "w" und "a" erstellen die Datei bei Bedarf.' },
    { q: 'Welchen Vorteil hat die with-Anweisung?', opts: ['Die Datei wird schneller gelesen', 'Die Datei wird automatisch geschlossen', 'Man braucht keinen Dateinamen', 'Die Datei wird verschlüsselt'], a: 1,
      ex: 'Am Ende des with-Blocks schließt Python die Datei automatisch – man kann das Schließen nicht vergessen.' },
    { q: 'Was liefert "Merzig;10.9;6.75\\n".strip().split(";")?', opts: ['["Merzig", 10.9, 6.75]', "['Merzig', '10.9', '6.75']", "['Merzig;10.9;6.75']", "['Merzig', '10.9', '6.75\\n']"], a: 1,
      ex: '<code>strip()</code> entfernt das <code>\\n</code>, <code>split(";")</code> trennt am Semikolon. Alle Teile bleiben <b>Strings</b>.' },
    { q: 'Was ist an dieser Zeile falsch?', code: 'file.write(42)', opts: ['Nichts', 'write() akzeptiert nur Strings', 'Es fehlt encoding', 'write() braucht zwei Argumente'], a: 1,
      ex: 'Zahlen müssen vorher umgewandelt werden: <code>file.write(str(42))</code>.' },
    { q: 'Warum entstehen beim Ausgeben gelesener Zeilen Leerzeilen?', code: 'for line in file:\n    print(line)', opts: ['Die Datei ist fehlerhaft', 'Jede Zeile endet mit \\n und print() fügt noch einen Umbruch hinzu', 'print() gibt immer zwei Zeilen aus', 'Weil die Datei nicht geschlossen wurde'], a: 1,
      ex: 'Abhilfe: <code>print(line.strip())</code>.' },
    { q: 'Wozu dient file.readline() vor der Schleife über eine CSV-Datei?', opts: ['Es liest die Kopfzeile, damit sie nicht mit ausgewertet wird', 'Es löscht die erste Zeile', 'Es liest die ganze Datei', 'Es schließt die Datei'], a: 0,
      ex: 'Die Schleife macht danach mit der zweiten Zeile weiter.' },
    { q: 'table enthält Listen wie [\'Merzig\', \'10.9\', \'6.75\']. Was ist info in der Schleife?', code: 'for info in table:\n    print(info[0])', opts: ['Eine Stadt als String', 'Eine Liste mit den Werten einer Zeile', 'Die ganze Tabelle', 'Eine Zahl'], a: 1,
      ex: 'Jedes Element von <code>table</code> ist eine Liste – <code>info[0]</code> ist dann die Stadt.' },
    { q: 'Was liefert csv.DictReader bei jedem Schleifendurchlauf?', opts: ['Einen String', 'Eine Liste von Strings', 'Ein Dictionary mit den Überschriften als Schlüssel', 'Eine Zahl'], a: 2,
      ex: 'Der <code>DictReader</code> liest die erste Zeile als Schlüssel ein. Jede weitere Zeile wird zu einem Dictionary, z. B. <code>entry["Temperatur"]</code>.' },
    { q: 'Was schreibt writer.writeheader() bei einem csv.DictWriter?', opts: ['Die Kopfzeile aus fieldnames', 'Alle Datenzeilen', 'Nichts – es prüft nur die Datei', 'Die erste Datenzeile doppelt'], a: 0,
      ex: 'Danach schreibt <code>writer.writerow(entry)</code> je ein Dictionary als eine Zeile.' },
    { q: 'Was muss man vor der ersten Verwendung von tabulate tun?', opts: ['Nichts, es gehört zur Standardbibliothek', 'Es mit pip installieren', 'Eine CSV-Datei anlegen', 'Python neu starten'], a: 1,
      ex: '<code>tabulate</code> ist eine externe Bibliothek: <code>py -m pip install tabulate</code>.' }
  ]);
})();
