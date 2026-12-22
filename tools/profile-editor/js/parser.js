'use strict';
// C++ parser: imports existing profiles (.hh/.cpp) and our own export (pure, no DOM).

/* ---------- C++ parser (imports existing profiles and our own export) ---------- */
function stripComments(src) {
  let out = '', i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      out += src.slice(i, j + 1); i = j + 1;
    } else if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; }
    else if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; out += ' '; }
    else { out += c; i++; }
  }
  return out;
}
function readArgs(src, i) { // i = index right after '('
  const args = []; let depth = 0, cur = '';
  const n = src.length;
  for (; i < n; i++) {
    const c = src[i];
    if (c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== '"') { if (src[j] === '\\') j++; j++; }
      cur += src.slice(i, j + 1); i = j; continue;
    }
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') {
      if (depth === 0) { if (cur.trim() || args.length) args.push(cur.trim()); return { args, end: i + 1 }; }
      depth--;
    } else if (c === ',' && depth === 0) { args.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  return { args, end: n };
}
function parseCStr(s) {
  const m = /^"((?:[^"\\]|\\.)*)"$/.exec((s || '').trim());
  if (!m) return null;
  return m[1].replace(/\\(.)/g, (x, c) => ({ n: '\n', t: '\t' }[c] ?? c));
}
function parseIntList(s) {
  return s.replace(/[{}]/g, '').split(',').map(x => x.trim()).filter(Boolean).map(Number).filter(Number.isInteger);
}
function parseInt0(s, def) { const v = parseInt(s, 10); return Number.isFinite(v) ? v : def; }

function parseProfile(rawSrc) {
  const src = stripComments(rawSrc);
  const state = emptyProfile();
  const notes = [];
  const cm = /class\s+(\w+)\s*:\s*public\s+ModelProfile/.exec(src) || /(\w+)\s*::\s*LoadModel\s*\(/.exec(src);
  if (cm) state.className = cm[1];

  const re = /std::vector\s*<\s*int\s*>\s+(\w+)\s*=\s*(\{[^}]*\})|new\s+GroupBlock\s*\(|new\s+(\w+Block)\b\s*(?:<[^>]*>)?\s*\(/g;
  let m, group = null;
  while ((m = re.exec(src))) {
    if (m[1]) {
      const existing = findSet(state, m[1]);
      if (existing) existing.pins = parseIntList(m[2]);
      else state.pinSets.push({ name: m[1], pins: parseIntList(m[2]) });
      continue;
    }
    const { args, end } = readArgs(src, re.lastIndex);
    re.lastIndex = end;
    if (!m[3]) { // GroupBlock(id, type)
      const type = (args[1] || '').trim();
      if (GROUP_TYPES[type]) { group = newGroup(type); state.groups.push(group); }
      else { group = null; notes.push(t('imp.groupUnsupported', { type })); }
      continue;
    }
    const blockCls = m[3];
    const btype = CLASS_TO_TYPE[blockCls];
    if (!btype) { notes.push(t('imp.blockUnsupported', { cls: blockCls })); continue; }
    if (!group) { notes.push(t('imp.outsideGroup', { cls: blockCls })); continue; }
    if (btype !== group.type) notes.push(t('imp.converted', { cls: blockCls, type: group.type }));
    let name = parseCStr(args[3]);
    if (name === null) { name = (args[3] || '').trim(); notes.push(t('imp.nameNotString', { name })); }
    const b = newBlock(name);
    const pinArg = (args[2] || '').trim();
    if (pinArg.startsWith('{')) b.pins = parseIntList(pinArg);
    else if (findSet(state, pinArg)) { b.pinSet = pinArg; b.pins = findSet(state, pinArg).pins.slice(); }
    else notes.push(t('imp.pinsUnknown', { name, pins: pinArg }));
    const rest = args.slice(4);
    if (btype === 'controll') b.defaultState = (rest[0] || '').trim() === 'true';
    else if (btype === 'action') {
      const am = /new\s+(\w+)\s*\(/.exec(rest[0] || '');
      b.action = am ? am[1] : 'Action';
      if (!ACTION_BY_CLS[b.action]) { notes.push(t('imp.effectUnknown', { name, action: b.action })); b.action = 'LinearBlinkAction'; }
      b.defaultState = (rest[1] || '').trim() === 'true';
    } else if (btype === 'slider') b.defaultValue = parseInt0(rest[0], 0);
    else if (btype === 'inputSlider') { b.maxValue = parseInt0(rest[0], 180); b.defaultValue = parseInt0(rest[1], 0); }
    group.blocks.push(b);
  }
  state.display = parseDisplay(src, notes);
  return { state, notes };
}
