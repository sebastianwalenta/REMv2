'use strict';
// Top bar, export, import dialog, keyboard shortcuts and boot.

/* ---------- top bar events ---------- */
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
$('#className').addEventListener('input', e => liveEdit(() => { state.className = e.target.value.trim(); }, { canvas: false }));
$('#className').addEventListener('change', endLiveEdit);
$('#btnUndo').onclick = undo;
$('#btnRedo').onclick = redo;
$('#fabView').onclick = () => { ui.view = ui.view === 'mobile' ? 'desktop' : 'mobile'; save(); renderTopbar(); };
$('#fabMode').onclick = () => { ui.mode = ui.mode === 'preview' ? 'edit' : 'preview'; save(); renderTopbar(); renderCanvas(); };
$('#langSwitch').addEventListener('click', e => {
  const b = e.target.closest('[data-lang]');
  if (!b || b.dataset.lang === lang) return;
  setLang(b.dataset.lang);
  refresh();
});
$('#btnNew').onclick = () => {
  if (!confirm(t('confirm.new'))) return;
  mutate(() => { state = emptyProfile(); });
  sel = null; renderProps();
};

function saveHeaderFile() {
  const code = generateHeader(state, { date: new Date().toISOString().slice(0, 10) });
  const blob = new Blob([code], { type: 'text/x-c++hdr;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (IDENT.test(state.className) ? state.className : 'ModelProfile') + '.hh';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return a.download;
}
function downloadHeader() {
  const errs = lastIssues.filter(i => i.level === 'error');
  if (errs.length && !confirm(t('confirm.exportErrors', { n: errs.length }))) {
    setTab('issues'); return;
  }
  const file = saveHeaderFile();
  const cls = IDENT.test(state.className) ? state.className : 'ModelProfile';
  $('#exportSteps').innerHTML = renderExportSteps(file, cls);
  exportDlg.showModal();
}

/* ---------- export dialog ---------- */
const exportDlg = $('#exportDialog');
function snippet(code) {
  return `<div class="ed-snippet"><pre class="ed-code">${esc(code)}</pre>` +
    `<button data-copy="${esc(code)}">${esc(t('exp.copy'))}</button></div>`;
}
function renderExportSteps(file, cls) {
  const f = esc(file);
  const step = (n, title, text, code) =>
    `<li><span class="ed-stepnum">${n}</span><div><h3>${esc(t(title))}</h3><p>${text}</p>${snippet(code)}</div></li>`;
  return `<p class="ed-hint">${t('exp.intro', { file: f })}</p>
    <ol class="ed-steps">
      ${step(1, 'exp.s1Title', t('exp.s1'), 'src/modelprofiles/' + file)}
      ${step(2, 'exp.s2Title', t('exp.s2'), `#include "${file}"`)}
      ${step(3, 'exp.s3Title', t('exp.s3'), `modelProfile = new ${cls}();`)}
      ${step(4, 'exp.s4Title', t('exp.s4'), 'pio run -t upload')}
    </ol>
    <p class="ed-hint">${t('exp.reimport')}</p>`;
}
exportDlg.addEventListener('click', async e => {
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  try { await navigator.clipboard.writeText(btn.dataset.copy); }
  catch (_) { // no clipboard (e.g. file:// in some browsers) - select the text instead
    const r = document.createRange(); r.selectNodeContents(btn.previousElementSibling);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    return;
  }
  btn.textContent = t('exp.copied');
  setTimeout(() => { btn.textContent = t('exp.copy'); }, 1500);
});
$('#exportAgain').onclick = saveHeaderFile;
$('#exportClose').onclick = () => exportDlg.close();
$('#btnExport').onclick = downloadHeader;
$('#btnDownload').onclick = downloadHeader;
$('#btnCopy').onclick = async () => {
  const code = generateHeader(state);
  try { await navigator.clipboard.writeText(code); toast(t('toast.copied')); }
  catch (_) {
    const r = document.createRange(); r.selectNodeContents($('#code'));
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    toast(t('toast.selected'));
  }
};

/* ---------- import ---------- */
const dlg = $('#importDialog');
$('#btnImport').onclick = () => { $('#importText').value = ''; $('#importFiles').value = ''; dlg.showModal(); };
$('#importCancel').onclick = () => dlg.close();
$('#importDo').onclick = async () => {
  let text = $('#importText').value;
  const files = [...$('#importFiles').files];
  for (const f of files) text += '\n' + await f.text();
  if (!text.trim()) { toast(t('toast.importEmpty')); return; }
  const { state: parsed, notes } = parseProfile(text);
  const nBlocks = allBlocks(parsed).length;
  if (!parsed.groups.length) {
    toast(t('toast.importNothing'), 5000);
    return;
  }
  dlg.close();
  mutate(() => { state = parsed; });
  reseedUids();
  sel = null; renderProps();
  toast(t('toast.imported', { g: parsed.groups.length, b: nBlocks, notes: notes.length }), 4000);
  if (notes.length) console.warn('Import notes:\n' + notes.join('\n'));
  if (notes.length) alert(t('import.notesTitle') + '\n\n• ' + notes.join('\n• '));
};

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  const typing = e.target.matches('input[type=text],input[type=number],textarea,select');
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !typing && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
  else if (mod && !typing && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
  else if (mod && e.key.toLowerCase() === 'd' && sel && sel.kind !== 'display') { e.preventDefault(); sel.kind === 'block' ? duplicateBlock(sel.uid) : duplicateGroup(sel.uid); }
  else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); downloadHeader(); }
  else if (!typing && (e.key === 'Delete' || e.key === 'Backspace') && sel && sel.kind !== 'display') { e.preventDefault(); sel.kind === 'block' ? deleteBlock(sel.uid) : deleteGroup(sel.uid); }
  else if (!typing && e.key === 'Escape' && sel) { sel = null; renderCanvas(); renderProps(); }
});

/* ---------- boot ---------- */
applyStaticI18n();
load();
refresh();
window.addEventListener('load', () => {
  // Warn when the device stylesheet could not be loaded (page moved out of the repo).
  const probe = document.createElement('div'); probe.className = 'Box'; device.appendChild(probe);
  const ok = getComputedStyle(probe).borderTopStyle === 'solid';
  probe.remove();
  if (!ok) $('#stage').insertAdjacentHTML('afterbegin', `<div class="ed-cssmissing">${t('cssMissing')}</div>`);
});
