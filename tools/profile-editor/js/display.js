'use strict';

const DISPLAY_MAX_TOKENS = 8;
const DISPLAY_MAX_TEXT = 15;
const DISPLAY_MAX_TTL = 86400;
const STATUS_TOKENS = { ip: 'ipToken', host: 'hostToken', signal: 'signalToken' };
const TOKEN_KINDS = ['text', 'image', ...Object.keys(STATUS_TOKENS)];
const DISPLAY_SCREENS = ['buffer', 'static', 'tilt'];
const DISPLAY_IMAGES = {
  BOAT_UPRIGHT: { w: 72, h: 20, data: 'AAAAAAgAAAAAAAAAABQAAAAAAAAAABQAAAAAAAAAACIAAAAAAAAAACIAAAAAAAAAAEEAAAAAAAAAAEEAAAAAAAAAAEEAAAAAAAAAgIAAAAAAAAAAgIAAAAAAAAAAgIAAAAAAAAAAgIAAAAAAAAAAgIAAAAAAAAAAgIAAAAAAAAAAgIAAAAAAAAAAAEEAAAAAAAAAAEEAAAAAAAAAAEEAAAAAAAAAAD4AAAAAAAAAAAAAAAAA' },
  BOAT_RIGHT_45: { w: 72, h: 20, data: 'AAAAAAAAAAAAAAAAAABwAAAAAAAAAABOAAAAAAAAAMBBAAAAAAAAACAgAAAAAAAAABggAAAAAAAAAAQgAAAAAAAAAAIQAAAAAAAAAAEQAAAAAAAAgAAQAAAAAAAAQAAIAAAAAAAAQAAEAAAAAAAAIAAEAAAAAAAAEAACAAAAAAAAIAABAAAAAAAAQIAAAAAAAAAAgEAAAAAAAAAAADEAAAAAAAAAAAoAAAAAAAAAAAQAAAAA' },
  BOAT_RIGHT_90: { w: 72, h: 20, data: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P8DAAAAAADADwD8AAAAAAAgAAAADwAAAAAgAAAA8AAAAAAgAAAAAAEAAAAgAAAA8AAAAAAgAAAADwAAAADADwD8AAAAAAAA8P8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' },
  BOAT_LEFT_45: { w: 72, h: 20, data: 'AAAAOAAAAAAAAAAAyAEAAAAAAAAACA4AAAAAAAAAEBAAAAAAAAAAEGAAAAAAAAAAEIAAAAAAAAAAIAABAAAAAAAAIAACAAAAAAAAIAAEAAAAAAAAQAAIAAAAAAAAgAAIAAAAAAAAgAAQAAAAAAAAAAEgAAAAAAAAAAJAAAAAAAAAAAQgAAAAAAAAAAgQAAAAAAAAADAIAAAAAAAAAEAEAAAAAAAAAIACAAAAAAAAAAABAAAA' },
  BOAT_LEFT_90: { w: 72, h: 20, data: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8PAAAAAAAAPwDwAwAAAADwAAAABAAAAAAPAAAABAAAAIAAAAAABAAAAAAPAAAABAAAAADwAAAABAAAAAAAPwDwAwAAAAAAwP8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' },
};

const newToken = (kind = 'text', text = '') => ({ kind, text, image: 'BOAT_UPRIGHT', ttl: 0 });
function defaultDisplay() {
  return {
    start: 'buffer',
    tilt: false,
    still: newToken('text', 'REMv2'),
    tokens: [newToken('text', 'REMv2'), newToken('ip'), newToken('host'), newToken('signal')],
  };
}
function oledText(s) {
  return s.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/^ +/, '').slice(0, DISPLAY_MAX_TEXT);
}
function availableScreens(d) { return DISPLAY_SCREENS.filter(s => s !== 'tilt' || d.tilt); }
function tokenCpp(tk) {
  if (STATUS_TOKENS[tk.kind]) return STATUS_TOKENS[tk.kind] + '()';
  const value = tk.kind === 'image' ? '&' + tk.image : cStr(oledText(tk.text));
  return `DisplayToken(${value}${tk.ttl ? ', ' + tk.ttl * 1000 : ''})`;
}
function displayStatements(d) {
  const out = d.tokens.map(tk => `push(${tokenCpp(tk)})`);
  const still = tokenCpp({ ...d.still, ttl: 0 });
  const setsStill = d.start === 'static' || still !== tokenCpp(defaultDisplay().still);
  if (setsStill) out.push(`showStatic(${still})`);
  if (d.start === 'tilt' || (setsStill && d.start === 'buffer')) out.push(`show(${DISPLAY_SCREENS.indexOf(d.start)})`);
  return out;
}
function displayIsDefault(d) {
  return !d.tilt && displayStatements(d).join() === displayStatements(defaultDisplay()).join();
}

function displayIncludes(d) {
  if (displayIsDefault(d)) return [];
  const out = [];
  if (d.tokens.some(tk => STATUS_TOKENS[tk.kind])) out.push('../display/StatusTokens.hh');
  if (d.tilt || [d.still, ...d.tokens].some(tk => tk.kind === 'image')) out.push('../display/bitmaps/BoatTilt.hh');
  if (d.tilt) out.push('../display/SensorScreen.hh', '../sensors/MPU6050Sensor.hh');
  return out;
}
function displayMethods(d) {
  if (displayIsDefault(d)) return [];
  const L = [];
  if (d.tilt) {
    L.push('',
      '    std::vector<Sensor<GyroAcceleratorDataStruct>*> LoadSensors() override',
      '    {',
      '        movement = new MPU6050Sensor("Movement", 500, DISPLAY_SDA, DISPLAY_SCL);',
      '        return {movement};',
      '    }');
  }
  L.push('', '    void LoadDisplay(DisplayController* display) override', '    {');
  if (d.tilt) L.push(`        display->addScreen(new SensorScreen<GyroAcceleratorDataStruct>("Náklon lodi", movement, pickBoatByTilt));`);
  displayStatements(d).forEach(s => L.push(`        display->${s};`));
  L.push('    }');
  if (d.tilt) L.push('', 'private:', '    Sensor<GyroAcceleratorDataStruct>* movement = nullptr;');
  return L;
}

function parseToken(src) {
  const s = src.trim();
  const status = Object.keys(STATUS_TOKENS).find(k => s === STATUS_TOKENS[k] + '()');
  if (status) return newToken(status);
  const m = /^DisplayToken\s*\(/.exec(s);
  if (!m) return null;
  const { args } = readArgs(s, m[0].length);
  const value = (args[0] || '').trim();
  const tk = newToken();
  const text = parseCStr(value);
  if (text !== null) tk.text = text;
  else if (value[0] === '&' && DISPLAY_IMAGES[value.slice(1)]) { tk.kind = 'image'; tk.image = value.slice(1); }
  else return null;
  tk.ttl = Math.round(parseInt0(args[1], 0) / 1000);
  return tk;
}
function parseDisplay(src, notes) {
  const d = defaultDisplay();
  const start = /\bLoadDisplay\s*\([^)]*\)\s*(?:override)?\s*\{/.exec(src);
  if (!start) return d;
  d.tokens = [];
  const re = /->\s*(push|showStatic|show|addScreen)\s*\(/g;
  re.lastIndex = start.index;
  let m;
  while ((m = re.exec(src))) {
    const { args, end } = readArgs(src, re.lastIndex);
    const whole = src.slice(re.lastIndex, end).replace(/\)\s*$/, '');
    re.lastIndex = end;
    if (m[1] === 'show') d.start = DISPLAY_SCREENS[parseInt0(args[0], 0)] || 'buffer';
    else if (m[1] === 'addScreen') {
      if (/pickBoatByTilt/.test(whole)) d.tilt = true;
      else notes.push(t('imp.displayUnknown', { code: whole.trim() }));
    } else {
      const tk = parseToken(whole);
      if (!tk) notes.push(t('imp.displayUnknown', { code: whole.trim() }));
      else if (m[1] === 'push') d.tokens.push(tk);
      else { d.still = tk; d.start = 'static'; }
    }
  }
  if (d.start === 'tilt' && !d.tilt) d.start = 'buffer';
  return d;
}

function validateDisplay(d, add) {
  const ref = { display: true };
  if (d.tokens.length > DISPLAY_MAX_TOKENS) add('error', t('val.displayFull', { max: DISPLAY_MAX_TOKENS }), ref);
  if (d.start === 'buffer' && !d.tokens.length) add('warn', t('val.displayEmpty'), ref);
  [d.still, ...d.tokens].forEach(tk => {
    if (tk.kind === 'text' && !oledText(tk.text)) add('error', t('val.displayText'), ref);
    if (!(tk.ttl >= 0 && tk.ttl <= DISPLAY_MAX_TTL)) add('error', t('val.displayTtl', { max: DISPLAY_MAX_TTL }), ref);
  });
}
