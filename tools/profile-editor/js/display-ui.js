'use strict';

const OLED_W = 64, OLED_H = 32, OLED_SCALE = 4;
const SAMPLE_TEXT = { ip: '192.168.1.42', host: 'modelname.local', signal: '-58 dBm' };
const TILT_DEMO = ['BOAT_UPRIGHT', 'BOAT_RIGHT_45', 'BOAT_UPRIGHT', 'BOAT_LEFT_45'];
let oledStep = 0;
let previewScreen = null;

function tokenText(tk) { return SAMPLE_TEXT[tk.kind] || oledText(tk.text); }
function tokenLabel(tk) { return tk.kind === 'image' ? t('img.' + tk.image) : tokenText(tk); }
function shownScreen() {
  const d = state.display;
  return ui.mode === 'preview' && previewScreen && availableScreens(d).includes(previewScreen) ? previewScreen : d.start;
}

function renderDisplayBox() {
  const d = state.display;
  const shown = shownScreen();
  const selected = sel && sel.kind === 'display' ? ' sel' : '';
  return `<div class="ed-display${selected}" data-display>
    <div class="ed-gbar ed-ui"><span class="ed-gtitle">${esc(t('display.title'))}</span></div>
    <div class="Box"><div class="fake-border"><div class="status-box display-box">
      <div class="textC">Displej</div>
      <canvas class="ed-oled" width="${OLED_W * OLED_SCALE}" height="${OLED_H * OLED_SCALE}" aria-label="OLED"></canvas>
      <div class="display-row">${availableScreens(d).map(s =>
        `<button class="${s === shown ? 'on' : 'idle'}" data-screen="${s}">${esc(t('screen.' + s))}</button>`).join('')}</div></div>
      <div class="status-box display-box"><div class="textC">V bufferu</div>
      ${d.tokens.map((tk, i) => `<div class="display-row"><span class="display-token">${esc(tokenLabel(tk))} · ${esc(tk.ttl ? tk.ttl + ' s' : t('display.forever'))}</span>
        <button class="off ed-editonly" data-tokendel="${i}">${esc(t('display.remove'))}</button></div>`).join('') || '<div class="display-row">Prázdný</div>'}
    </div></div></div></div>`;
}

function drawOled() {
  const canvas = document.querySelector('.ed-oled');
  if (!canvas) return;
  const d = state.display, screen = shownScreen();
  let tk = null;
  if (screen === 'static') tk = d.still;
  else if (screen === 'tilt') tk = { kind: 'image', image: TILT_DEMO[oledStep % TILT_DEMO.length] };
  else if (d.tokens.length) tk = d.tokens[oledStep % d.tokens.length];

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!tk) return;
  ctx.fillStyle = ctx.strokeStyle = '#8fd3ff';
  if (tk.kind === 'image') { drawOledImage(ctx, DISPLAY_IMAGES[tk.image]); return; }

  const text = tokenText(tk);
  ctx.lineWidth = OLED_SCALE;
  ctx.strokeRect(OLED_SCALE / 2, OLED_SCALE / 2, canvas.width - OLED_SCALE, canvas.height - OLED_SCALE);
  if (!text) return;
  const charWidth = [6, 5, 4].find(w => w * text.length <= OLED_W - 4) || 4;
  ctx.font = '100px ui-monospace, Consolas, monospace';
  const size = 100 * charWidth * OLED_SCALE / ctx.measureText('0').width;
  ctx.font = `${size}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}
function drawOledImage(ctx, image) {
  const bytes = atob(image.data), stride = Math.ceil(image.w / 8);
  const left = Math.trunc((OLED_W - image.w) / 2), top = Math.trunc((OLED_H - image.h) / 2);
  for (let y = 0; y < image.h; y++) {
    for (let x = 0; x < image.w; x++) {
      if (bytes.charCodeAt(y * stride + (x >> 3)) >> (x & 7) & 1)
        ctx.fillRect((left + x) * OLED_SCALE, (top + y) * OLED_SCALE, OLED_SCALE, OLED_SCALE);
    }
  }
}
setInterval(() => { oledStep++; drawOled(); }, 3000);

const optionList = (items, current, label) =>
  items.map(k => `<option value="${k}"${k === current ? ' selected' : ''}>${esc(label(k))}</option>`).join('');
function tokenFields(tk, key, kinds) {
  let value = '';
  if (tk.kind === 'text') value = `<input type="text" data-tk="${key}" data-field="text" maxlength="${DISPLAY_MAX_TEXT}" value="${esc(tk.text)}" placeholder="${esc(t('display.text'))}" autocomplete="off">`;
  if (tk.kind === 'image') value = `<select data-tk="${key}" data-field="image">${optionList(Object.keys(DISPLAY_IMAGES), tk.image, k => t('img.' + k))}</select>`;
  return `<select data-tk="${key}" data-field="kind">${optionList(kinds, tk.kind, k => t('token.' + k))}</select>${value}`;
}
function renderDisplayProps() {
  const d = state.display;
  const last = d.tokens.length - 1;
  $('#pane-props').innerHTML = `<h2>${esc(t('display.title'))}</h2>
    <div class="ed-row"><label for="dStart">${esc(t('display.start'))}</label>
      <select id="dStart">${optionList(availableScreens(d), d.start, s => t('screen.' + s))}</select></div>
    <div class="ed-row"><label class="ed-check"><input type="checkbox" id="dTilt"${d.tilt ? ' checked' : ''}> ${esc(t('display.tilt'))}</label>
      <span class="ed-hint">${esc(t('display.tiltHint'))}</span></div>
    <h3>${esc(t('screen.static'))}</h3>
    <div class="ed-tokenfields">${tokenFields(d.still, 'still', ['text', 'image'])}</div>
    <h3>${esc(t('screen.buffer'))} (${d.tokens.length}/${DISPLAY_MAX_TOKENS})</h3>
    ${d.tokens.map((tk, i) => `<div class="ed-set">
      <div class="ed-tokenfields">${tokenFields(tk, i, TOKEN_KINDS)}</div>
      <div class="ed-inline">
        ${STATUS_TOKENS[tk.kind] ? '' : `<label class="ed-hint">${esc(t('display.ttl'))} <input type="number" min="0" max="${DISPLAY_MAX_TTL}" data-tk="${i}" data-field="ttl" value="${tk.ttl}"></label>`}
        <span class="ed-spacer"></span>
        <button data-tokenmove="${i}" data-delta="-1" title="${esc(t('canvas.up'))}"${i === 0 ? ' disabled' : ''}>↑</button>
        <button data-tokenmove="${i}" data-delta="1" title="${esc(t('canvas.down'))}"${i === last ? ' disabled' : ''}>↓</button>
        <button data-tokendel="${i}" class="ed-danger" title="${esc(t('display.remove'))}">✕</button>
      </div></div>`).join('')}
    <button data-tokenadd${d.tokens.length >= DISPLAY_MAX_TOKENS ? ' disabled' : ''}>${esc(t('display.add'))}</button>
    <p class="ed-hint">${esc(t('display.hint'))}</p>`;
}

function selectDisplay() {
  if (!(sel && sel.kind === 'display')) sel = { kind: 'display' };
  setTab('props'); renderCanvas(); renderProps();
}
const tokenByKey = key => key === 'still' ? state.display.still : state.display.tokens[+key];
const removeToken = i => mutate(() => { state.display.tokens.splice(i, 1); });

device.addEventListener('click', e => {
  if (!e.target.closest('[data-display]')) return;
  const screen = e.target.closest('[data-screen]'), del = e.target.closest('[data-tokendel]');
  if (ui.mode === 'preview') {
    if (screen) { previewScreen = screen.dataset.screen; oledStep = 0; renderCanvas(); }
    return;
  }
  if (screen && state.display.start !== screen.dataset.screen) mutate(() => { state.display.start = screen.dataset.screen; });
  if (del) removeToken(+del.dataset.tokendel);
  selectDisplay();
});

$('#pane-props').addEventListener('input', e => {
  const { tk, field } = e.target.dataset;
  if (tk === undefined || (field !== 'text' && field !== 'ttl')) return;
  liveEdit(() => { tokenByKey(tk)[field] = field === 'ttl' ? Math.max(0, parseInt(e.target.value, 10) || 0) : e.target.value; });
});
$('#pane-props').addEventListener('change', e => {
  const { tk, field } = e.target.dataset;
  if (e.target.id === 'dStart') mutate(() => { state.display.start = e.target.value; });
  else if (e.target.id === 'dTilt') mutate(() => {
    state.display.tilt = e.target.checked;
    if (!e.target.checked && state.display.start === 'tilt') state.display.start = 'buffer';
  });
  else if (tk !== undefined && field === 'text') {
    const clean = oledText(e.target.value);
    e.target.value = clean;
    if (tokenByKey(tk).text !== clean) { tokenByKey(tk).text = clean; refresh({ panel: false }); }
  } else if (tk !== undefined && field !== 'ttl') mutate(() => {
    const token = tokenByKey(tk);
    token[field] = e.target.value;
    if (STATUS_TOKENS[token.kind]) token.ttl = 0;
  });
});
$('#pane-props').addEventListener('click', e => {
  const move = e.target.closest('[data-tokenmove]'), del = e.target.closest('[data-tokendel]');
  if (e.target.closest('[data-tokenadd]')) {
    mutate(() => { state.display.tokens.push(newToken('text', 'Text')); });
  } else if (del) removeToken(+del.dataset.tokendel);
  else if (move) mutate(() => {
    const i = +move.dataset.tokenmove, list = state.display.tokens;
    list.splice(i + +move.dataset.delta, 0, list.splice(i, 1)[0]);
  });
});
