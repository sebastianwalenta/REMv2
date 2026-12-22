'use strict';
// Data model, constants, ESP32 pin rules and validation (no DOM; texts come from i18n.js).

// Group types the firmware Renderer can draw. Key = BlockTypeEnum value. Label = t('group.<key>').
const GROUP_TYPES = {
  controll:    { cls: 'OnOffBlock',       header: '../objects/ControllBlocks/OnOffBlock.hh',       typeId: 0 },
  action:      { cls: 'ActionBlock',      header: '../objects/ControllBlocks/ActionBlock.hh',      typeId: 3 },
  slider:      { cls: 'SliderBlock',      header: '../objects/ControllBlocks/SliderBlock.hh',      typeId: 5 },
  inputSlider: { cls: 'InputSliderBlock', header: '../objects/ControllBlocks/InputSliderBlock.hh', typeId: 6 },
};
const CLASS_TO_TYPE = Object.fromEntries(Object.entries(GROUP_TYPES).map(([k, v]) => [v.cls, k]));
const groupLabel = type => t('group.' + type);

// Action effects available in src/actions/. New effect = add a line here + 'action.<cls>' in i18n.js.
const ACTIONS = [
  { cls: 'LinearBlinkAction', file: '../actions/LinearBlinkAction.cpp' },
  { cls: 'BlinkAction',       file: '../actions/BlinkAction.cpp' },
  { cls: 'RandomBlinkAction', file: '../actions/RandomBlinkAction.cpp' },
  { cls: 'Action',            file: null },
];
const ACTION_BY_CLS = Object.fromEntries(ACTIONS.map(a => [a.cls, a]));
const actionLabel = cls => t('action.' + cls);

// ESP32 (NodeMCU-32S) GPIO notes. Pins offered in the picker = output capable.
const PICKER_PINS = [0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33];
function pinInfo(p) {
  if (!Number.isInteger(p) || p < 0 || p > 39 || [20, 24, 28, 29, 30, 31].includes(p)) return { lvl: 'error', note: t('pin.missing') };
  if (p >= 6 && p <= 11) return { lvl: 'error', note: t('pin.flash') };
  if (p >= 34) return { lvl: 'error', note: t('pin.inputOnly') };
  if (p === 1) return { lvl: 'warn', note: t('pin.tx') };
  if (p === 3) return { lvl: 'warn', note: t('pin.rx') };
  if (p === 13) return { lvl: 'warn', note: t('pin.sda') };
  if (p === 18) return { lvl: 'warn', note: t('pin.scl') };
  if ([0, 2, 5, 12, 15].includes(p)) return { lvl: 'info', note: t('pin.strap') };
  return { lvl: 'ok', note: '' };
}

let uidCounter = 1;
const uid = () => 'u' + (uidCounter++);

function newBlock(name) {
  return { uid: uid(), name, pins: [], pinSet: null, defaultState: false, defaultValue: 0, maxValue: 180, action: 'LinearBlinkAction' };
}
function newGroup(type) { return { uid: uid(), type, blocks: [] }; }
function emptyProfile() { return { className: 'MyModelProfile', pinSets: [], groups: [], display: defaultDisplay() }; }

function findSet(state, name) { return state.pinSets.find(s => s.name === name) || null; }
function effectivePins(state, b) {
  const set = b.pinSet ? findSet(state, b.pinSet) : null;
  return set ? set.pins : b.pins;
}
function allBlocks(state) { return state.groups.flatMap(g => g.blocks.map(b => ({ g, b }))); }
function uniqueBlockName(state, base) {
  const taken = new Set(allBlocks(state).map(x => x.b.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let i = 2; ; i++) if (!taken.has((base + ' ' + i).toLowerCase())) return base + ' ' + i;
}
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const CPP_RESERVED = new Set(['controll', 'nav', 'status', 'action', 'virt', 'slider', 'inputSlider', 'Groups', 'class', 'int', 'const', 'new', 'return', 'public', 'private', 'std', 'vector', 'auto', 'bool', 'true', 'false', 'void', 'for', 'if', 'else', 'while']);

/* ---------- validation ---------- */
function validate(state) {
  const out = [];
  const add = (level, msg, ref) => out.push({ level, msg, ref });
  const name = state.className;
  if (!IDENT.test(name)) add('error', t('val.classInvalid', { name }));
  else if (['ModelProfile', 'ModelProvider', 'GroupBlock', 'BasicBlock'].includes(name) || CLASS_TO_TYPE[name] || ACTION_BY_CLS[name])
    add('error', t('val.classClash', { name }));
  if (!state.groups.length) add('warn', t('val.noGroups'));

  const setNames = new Set();
  state.pinSets.forEach(s => {
    if (!IDENT.test(s.name) || CPP_RESERVED.has(s.name)) add('error', t('val.setInvalid', { name: s.name }), { set: s.name });
    if (setNames.has(s.name)) add('error', t('val.setDup', { name: s.name }), { set: s.name });
    setNames.add(s.name);
  });

  const names = new Map();
  state.groups.forEach((g, gi) => {
    if (!g.blocks.length) add('warn', t('val.groupEmpty', { n: gi + 1 }), { group: g.uid });
    g.blocks.forEach(b => {
      const ref = { block: b.uid };
      const label = b.name || t('val.unnamed');
      if (!b.name.trim()) add('error', t('val.noName'), ref);
      else {
        const key = b.name.trim().toLowerCase();
        if (names.has(key)) add('error', t('val.nameDup', { name: b.name }), ref);
        names.set(key, true);
      }
      if (/[&?=#%+"<>\\]/.test(b.name)) add('error', t('val.nameChars', { label }), ref);
      if (b.name !== b.name.trim()) add('warn', t('val.nameSpace', { label }), ref);
      if (b.pinSet && !findSet(state, b.pinSet)) add('error', t('val.setMissing', { label, set: b.pinSet }), ref);
      const pins = effectivePins(state, b);
      if (!pins.length) add('warn', t('val.noPins', { label }), ref);
      pins.forEach(p => {
        const i = pinInfo(p);
        if (i.lvl === 'error' || i.lvl === 'warn') add(i.lvl, t('val.pin', { label, pin: p, note: i.note }), ref);
      });
      if (new Set(pins).size !== pins.length) add('warn', t('val.pinDup', { label }), ref);
      if (g.type === 'slider' && (b.defaultValue < 0 || b.defaultValue > 100)) add('error', t('val.sliderRange', { label }), ref);
      if (g.type === 'inputSlider') {
        if (!(b.maxValue > 0)) add('error', t('val.maxPositive', { label }), ref);
        else if (b.defaultValue < 0 || b.defaultValue > b.maxValue) add('error', t('val.inputRange', { label, max: b.maxValue }), ref);
      }
      if (g.type === 'action' && !ACTION_BY_CLS[b.action]) add('error', t('val.unknownEffect', { label, action: b.action }), ref);
    });
  });
  validateDisplay(state.display, add);
  return out;
}
