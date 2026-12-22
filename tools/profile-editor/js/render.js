'use strict';
// Rendering: device preview (mirrors firmware Renderer markup), top bar and side panes.

/* ---------- canvas (mirrors Renderer::drawNew / drawSmallBlock markup) ---------- */
function renderBlock(g, b) {
  const s = sel && sel.kind === 'block' && sel.uid === b.uid ? ' sel' : '';
  const name = esc(b.name);
  const head = `<div class="textC">${name}<div class="status-dot">${esc(statusText(g.type, b))}</div></div>`;
  let ctl;
  if (g.type === 'controll' || g.type === 'action') {
    ctl = `<div class="button-line"><a><button class="on" data-act="on">On</button></a><a><button class="off" data-act="off">Off</button></a></div>`;
  } else if (g.type === 'slider') {
    const v = clamp(b.defaultValue, 0, 100);
    ctl = `<div class="button-line"><input type="range" min="0" max="100" value="${v}" class="slider" autocomplete="off" data-act="slider"></div>`;
  } else {
    const max = Math.max(1, b.maxValue | 0), v = clamp(b.defaultValue, 0, max);
    ctl = `<div class="button-line"><input type="range" min="0" max="${max}" value="${v}" class="slider" style="width:70%" autocomplete="off" data-act="range">` +
          `<input type="number" min="0" max="${max}" value="${v}" style="width:25%" autocomplete="off" data-act="num"></div>`;
  }
  return `<div class="controll-box${s}" data-b="${b.uid}" title="${esc(b.name)} – GPIO ${esc(effectivePins(state, b).join(', ') || '—')}">${head}${ctl}</div>`;
}
function renderCanvas() {
  const dev = $('#device');
  const scroll = $('#stage').scrollTop;
  let h = '<h1>REM</h1><div class="container">';
  state.groups.forEach((g, gi) => {
    const gs = sel && sel.kind === 'group' && sel.uid === g.uid ? ' sel' : '';
    h += `<div class="ed-group${gs}" data-g="${g.uid}">`;
    h += `<div class="ed-gbar ed-ui">
      <span class="ed-handle" draggable="true" title="${esc(t('canvas.dragGroup'))}">⋮⋮</span>
      <span class="ed-gtitle" data-gact="select">${esc(t('canvas.group', { n: gi + 1 }))}</span>
      <select data-gtype title="${esc(t('canvas.groupType'))}">${Object.keys(GROUP_TYPES).map(k => `<option value="${k}"${k === g.type ? ' selected' : ''}>${esc(groupLabel(k))}</option>`).join('')}</select>
      <span class="ed-spacer"></span>
      <button data-gact="up" title="${esc(t('canvas.up'))}"${gi === 0 ? ' disabled' : ''}>↑</button>
      <button data-gact="down" title="${esc(t('canvas.down'))}"${gi === state.groups.length - 1 ? ' disabled' : ''}>↓</button>
      <button data-gact="dup" title="${esc(t('canvas.dupGroup'))}">⧉</button>
      <button data-gact="del" class="ed-danger" title="${esc(t('canvas.delGroup'))}">✕</button>
    </div>`;
    h += '<div class="Box"><div class="fake-border">';
    g.blocks.forEach(b => { h += renderBlock(g, b); });
    // Edit-only "add block" tile, sits exactly where the next block will appear.
    h += `<button class="ed-addblock ed-ui" data-gact="add" title="${esc(t('canvas.addBlockTitle'))}" aria-label="${esc(t('canvas.addBlockTitle'))}"><span>+</span></button>`;
    h += '</div></div></div>';
  });
  h += `<div class="ed-addgroup ed-ui">${esc(t('canvas.addGroup'))} ${Object.keys(GROUP_TYPES).map(k => `<button data-addgroup="${k}">+ ${esc(groupLabel(k))}</button>`).join('')}</div>`;
  h += renderDisplayBox();
  h += '</div>';
  dev.innerHTML = h;
  drawOled();
  $('#stage').scrollTop = scroll;
}

/* ---------- floating toggle buttons ---------- */
const svgIcon = body => `<svg class="ed-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const FAB_ICONS = {
  desktop: svgIcon('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>'),
  mobile:  svgIcon('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  edit:    svgIcon('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  preview: svgIcon('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
};
// Shows the current state; `alt` highlights the non-default one (mobile / preview).
function setFab(btn, state, alt) {
  if (btn.dataset.state !== state) { btn.dataset.state = state; btn.innerHTML = FAB_ICONS[state]; }
  btn.title = t('fab.' + state);
  btn.setAttribute('aria-label', btn.title);
  btn.classList.toggle('alt', alt);
}

/* ---------- top bar ---------- */
function renderTopbar() {
  const cn = $('#className');
  if (document.activeElement !== cn) cn.value = state.className;
  $('#btnUndo').disabled = !undoStack.length;
  $('#btnRedo').disabled = !redoStack.length;
  setFab($('#fabView'), ui.view === 'mobile' ? 'mobile' : 'desktop', ui.view === 'mobile');
  setFab($('#fabMode'), ui.mode === 'preview' ? 'preview' : 'edit', ui.mode === 'preview');
  document.querySelectorAll('#langSwitch [data-lang]').forEach(b => b.classList.toggle('on-state', b.dataset.lang === lang));
  const dev = $('#device');
  dev.classList.toggle('mobile', ui.view === 'mobile');
  dev.classList.toggle('ed-editing', ui.mode === 'edit');
  dev.classList.toggle('ed-preview', ui.mode === 'preview');
}

/* ---------- properties pane ---------- */
function pinChips(pins, attr) {
  return `<div class="ed-chips">${PICKER_PINS.map(p => {
    const i = pinInfo(p);
    return `<button class="ed-chip lvl-${i.lvl}${pins.includes(p) ? ' sel' : ''}" ${attr}="${p}" title="GPIO ${p}${i.note ? ' – ' + esc(i.note) : ''}">${p}</button>`;
  }).join('')}</div>`;
}
function renderProps() {
  const pane = $('#pane-props');
  if (!sel) {
    pane.innerHTML = `<div class="ed-empty-side">
      <h2>${esc(t('props.none'))}</h2>
      <p>${esc(t('props.noneHint'))}</p>
      <p class="ed-hint">${t('props.tips')}</p></div>`;
    return;
  }
  if (sel.kind === 'display') { renderDisplayProps(); return; }
  if (sel.kind === 'group') {
    const gi = state.groups.findIndex(g => g.uid === sel.uid), g = state.groups[gi];
    pane.innerHTML = `<h2>${esc(t('canvas.group', { n: gi + 1 }))}</h2>
      <div class="ed-row"><label for="pGroupType">${esc(t('props.groupType'))}</label>
        <select id="pGroupType">${Object.keys(GROUP_TYPES).map(k => `<option value="${k}"${k === g.type ? ' selected' : ''}>${esc(groupLabel(k))} (${k})</option>`).join('')}</select>
        <span class="ed-hint">${esc(t('props.groupTypeHint', { cls: GROUP_TYPES[g.type].cls }))}</span></div>
      <div class="ed-hint">${esc(t('props.blockCount', { n: g.blocks.length }))}</div>
      <div class="ed-actions">
        <button data-pact="gadd" class="ed-primary">${esc(t('props.addBlock'))}</button>
        <button data-pact="gdup">${esc(t('props.duplicate'))}</button>
        <button data-pact="gdel" class="ed-danger">${esc(t('props.deleteGroup'))}</button>
      </div>`;
    return;
  }
  const loc = locateBlock(sel.uid);
  const { g, b } = loc;
  const set = b.pinSet ? findSet(state, b.pinSet) : null;
  const pins = effectivePins(state, b);
  let typeSpecific = '';
  if (g.type === 'controll') {
    typeSpecific = `<div class="ed-row"><label class="ed-check"><input type="checkbox" id="pDefState"${b.defaultState ? ' checked' : ''}> ${esc(t('props.defOn'))}</label></div>`;
  } else if (g.type === 'action') {
    typeSpecific = `<div class="ed-row"><label for="pAction">${esc(t('props.effect'))}</label>
        <select id="pAction">${ACTIONS.map(a => `<option value="${a.cls}"${a.cls === b.action ? ' selected' : ''}>${esc(actionLabel(a.cls))}</option>`).join('')}</select>
        <span class="ed-hint">new ${esc(b.action)}()</span></div>
      <div class="ed-row"><label class="ed-check"><input type="checkbox" id="pDefState"${b.defaultState ? ' checked' : ''}> ${esc(t('props.defRun'))}</label></div>`;
  } else if (g.type === 'slider') {
    typeSpecific = `<div class="ed-row"><label>${esc(t('props.defValPct'))}</label>
      <div class="ed-inline"><input type="range" id="pDefValR" min="0" max="100" value="${clamp(b.defaultValue, 0, 100)}"><input type="number" id="pDefVal" min="0" max="100" value="${b.defaultValue}"></div></div>`;
  } else {
    typeSpecific = `<div class="ed-row"><label for="pMax">${esc(t('props.max'))}</label><input type="number" id="pMax" min="1" value="${b.maxValue}"></div>
      <div class="ed-row"><label>${esc(t('props.defVal'))}</label>
      <div class="ed-inline"><input type="range" id="pDefValR" min="0" max="${Math.max(1, b.maxValue)}" value="${clamp(b.defaultValue, 0, b.maxValue)}"><input type="number" id="pDefVal" min="0" max="${b.maxValue}" value="${b.defaultValue}"></div></div>`;
  }
  const setUsers = set ? allBlocks(state).filter(x => x.b.pinSet === set.name).length : 0;
  pane.innerHTML = `<h2>${esc(GROUP_TYPES[g.type].cls)} <span class="ed-hint">${esc(t('props.position', { g: loc.gi + 1, p: loc.bi + 1 }))}</span></h2>
    <div class="ed-row"><label for="pName">${esc(t('props.name'))}</label>
      <input type="text" id="pName" value="${esc(b.name)}" autocomplete="off"></div>
    <div class="ed-row"><label for="pPinSet">${esc(t('props.pins'))}</label>
      <select id="pPinSet">
        <option value="">${esc(t('props.ownPins'))}</option>
        ${state.pinSets.map(s => `<option value="${esc(s.name)}"${s.name === b.pinSet ? ' selected' : ''}>${esc(t('props.setOption', { name: s.name, pins: s.pins.join(',') }))}</option>`).join('')}
      </select>
      ${set ? `<span class="ed-hint">${t('props.sharedSet', { name: esc(set.name), n: setUsers })}</span>` : ''}
    </div>
    <div class="ed-row">
      ${pinChips(pins, 'data-pin')}
      <input type="text" id="pPins" value="${esc(pins.join(', '))}" placeholder="${esc(t('props.pinsPlaceholder'))}" spellcheck="false" style="margin-top:6px;font-family:ui-monospace,Consolas,monospace">
      <span class="ed-hint">${esc(t('props.pinsHint'))}</span>
    </div>
    ${typeSpecific}
    <div class="ed-actions">
      <button data-pact="bdup">${esc(t('props.duplicate'))}</button>
      ${set ? '' : `<button data-pact="toset" title="${esc(t('props.toSetTitle'))}">${esc(t('props.toSet'))}</button>`}
      <button data-pact="bdel" class="ed-danger">${esc(t('props.deleteBlock'))}</button>
    </div>`;
}

/* ---------- pins pane ---------- */
function renderPins() {
  const pane = $('#pane-pins');
  const usage = new Map();
  allBlocks(state).forEach(({ b }) => effectivePins(state, b).forEach(p => {
    if (!usage.has(p)) usage.set(p, []);
    usage.get(p).push(b.name);
  }));
  pane.innerHTML = `<h2>${esc(t('pins.title'))}</h2>
    <p class="ed-hint">${t('pins.intro')}</p>
    ${state.pinSets.map((s, i) => {
      const used = allBlocks(state).filter(x => x.b.pinSet === s.name).length;
      return `<div class="ed-set">
        <div class="ed-inline" style="margin-bottom:6px">
          <input type="text" data-setname="${i}" value="${esc(s.name)}" spellcheck="false" title="${esc(t('pins.varName'))}">
          <button data-setdel="${i}" class="ed-danger" title="${esc(t('pins.delSet'))}">✕</button>
        </div>
        <input type="text" data-setpins="${i}" value="${esc(s.pins.join(', '))}" spellcheck="false" style="width:100%;box-sizing:border-box;font-family:ui-monospace,Consolas,monospace">
        <div class="ed-hint" style="margin-top:4px">${esc(t('pins.usedBy', { n: used }))}</div>
      </div>`;
    }).join('')}
    <button data-setadd>${esc(t('pins.newSet'))}</button>
    <h3>${esc(t('pins.usage'))}</h3>
    ${usage.size ? `<table class="ed-table">${[...usage.keys()].sort((a, b) => a - b).map(p => {
      const i = pinInfo(p);
      const col = i.lvl === 'error' ? 'var(--ed-err)' : i.lvl === 'warn' ? 'var(--ed-warn)' : 'inherit';
      return `<tr><td style="color:${col}">GPIO ${p}</td><td>${usage.get(p).map(esc).join(', ')}${i.note ? `<div class="ed-hint">${esc(i.note)}</div>` : ''}</td></tr>`;
    }).join('')}</table>` : `<p class="ed-hint">${esc(t('pins.empty'))}</p>`}`;
}

/* ---------- issues & code panes ---------- */
let lastIssues = [];
function renderIssues() {
  lastIssues = validate(state);
  const errs = lastIssues.filter(i => i.level === 'error').length;
  const warns = lastIssues.length - errs;
  $('#issueBadge').innerHTML = errs ? `<span class="ed-badge err">${errs}</span>` : warns ? `<span class="ed-badge warn">${warns}</span>` : `<span class="ed-badge ok">✓</span>`;
  $('#pane-issues').innerHTML = lastIssues.length
    ? `<h2>${esc(t('issues.summary', { e: errs, w: warns }))}</h2>` + lastIssues.map((i, k) =>
        `<div class="ed-issue ${i.level}" data-issue="${k}"><span class="ico">${i.level === 'error' ? '✕' : '!'}</span><span>${esc(i.msg)}</span></div>`).join('')
    : `<h2>${esc(t('issues.ok'))}</h2><p class="ed-hint">${esc(t('issues.okHint'))}</p>`;
}
function highlightCpp(code) {
  return esc(code).split('\n').map(line => {
    if (/^\s*\/\//.test(line)) return `<span class="c">${line}</span>`;
    return line
      .replace(/(&quot;(?:[^&]|&(?!quot;))*?&quot;)/g, '<span class="s">$1</span>')
      .replace(/^(\s*#\w+)/, '<span class="p">$1</span>')
      .replace(/\b(class|public|override|return|new|const|true|false|int)\b(?![^<]*<\/span>)/g, '<span class="k">$1</span>')
      .replace(/([\s(,{])(\d+)(?=[,)}\s])/g, '$1<span class="n">$2</span>');
  }).join('\n');
}
function renderCode() {
  $('#code').innerHTML = highlightCpp(generateHeader(state));
  $('#registerSnippet').textContent = `#include "${state.className}.hh"\n\n// ModelProvider::ModelProvider()\nmodelProfile = new ${state.className}();`;
}
