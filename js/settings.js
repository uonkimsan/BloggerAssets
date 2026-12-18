/* ==========================================================================
   ឯកសារ៖ js/settings.js
   តួនាទី៖ ការកំណត់ UI ទំនើប (សំឡេង ក្រឡាចត្រង្គ របៀបងងឹត អក្សរ Body & Tag ពណ៌ប្រភព) និងថតរូប Canvas
   ========================================================================== */
import { state, Q, esc } from './state.js';
import { COL } from './components.js';
import { draw } from './renderer.js';
import { resetSoundState } from './sound.js';

const KEY = 'rly.settings';
const DEF_COL = { ...COL };
const DEF_OPT = {
  sound: true,
  grid: 'lines',
  pins: true,
  vibrate: true,
  zoom: true,
  libCols: 2,
  listLib: false,
  flow: true,
  dark: null,
  fontFamily: "'Noto Sans Khmer', system-ui, sans-serif",
  bodySize: 14,
  tagSize: 18,
  bodyColor: '',
  fontBold: true,
  fontItalic: false,
  fontUnderline: false
};
const SRC = [
  ['L1', 'ប្រភព L1'], ['L2', 'ប្រភព L2'], ['L3', 'ប្រភព L3'],
  ['N', 'Neutral (N)'], ['PE', 'ដីការពារ PE'], ['P', 'វិជ្ជមាន (+)'], ['M', 'អវិជ្ជមាន (−)']
];
const FONT_CHOICES = [
  ["'Noto Sans Khmer', system-ui, sans-serif", "Noto Sans Khmer (ស្តង់ដារ)"],
  ["'Khmer OS Battambang', sans-serif", "Khmer OS Battambang"],
  ["'Kantumruy Pro', sans-serif", "Kantumruy Pro"],
  ["'Khmer OS Siemreap', sans-serif", "Khmer OS Siemreap"],
  ["'Khmer OS Muol Light', serif", "Khmer OS Muol Light"],
  ["'Inter', Arial, sans-serif", "Inter / Arial (EN)"],
  ["'JetBrains Mono', monospace", "JetBrains Mono (Code)"]
];
let hooks = {};
let activeTab = 'gen'; // 'gen' | 'typo' | 'col'

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ opt: state.opt, col: COL, tag: state.tagCol, pin: state.pinCol })); } catch (_) {}
}

export function load(h) {
  hooks = h || {};
  Object.assign(state.opt, DEF_OPT);
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) {
      Object.assign(state.opt, s.opt);
      Object.assign(COL, s.col);
      state.tagCol = s.tag || '';
      state.pinCol = s.pin || '';
    }
  } catch (_) {}
}

// អនុវត្តការកំណត់ទៅ UI ទាំងមូល (Body & Prefix Name Tag ដោយរក្សាពណ៌ដើមនិមិត្តសញ្ញាអគ្គិសនី)
export function apply() {
  const root = document.documentElement, o = state.opt;
  if (o.dark === null || o.dark === undefined) delete root.dataset.theme; else root.dataset.theme = o.dark ? 'dark' : 'light';
  if (o.sound === false) resetSoundState();

  // បិទ/បើករបារពង្រីកបង្រួម (Zoom Bar) ដោយប្រើ class លើ body ដើម្បីឈ្នះ !important ក្នុង CSS
  document.body.classList.toggle('hide-zoom', o.zoom === false);
  const z = Q('#zm'); if (z) z.style.display = o.zoom === false ? 'none' : '';

  // កំណត់ចំនួនជួរឈរបណ្ណាល័យ (១, ២ ឬ ៣ ជួរឈរ)
  const cols = [1, 2, 3].includes(Number(o.libCols)) ? Number(o.libCols) : (o.listLib ? 1 : 2);
  root.style.setProperty('--lib-cols', String(cols));
  const g = Q('#grid'); if (g) g.classList.toggle('list', cols === 1);

  state.tagCol ? root.style.setProperty('--tag', state.tagCol) : root.style.removeProperty('--tag');
  state.pinCol ? root.style.setProperty('--pin', state.pinCol) : root.style.removeProperty('--pin');

  const ff = o.fontFamily || DEF_OPT.fontFamily;
  const bSize = Math.min(22, Math.max(11, Number(o.bodySize) || 14));
  const tSize = Math.min(36, Math.max(10, Number(o.tagSize) || 18));
  root.style.setProperty('--app-font', ff);
  root.style.setProperty('--app-font-size', bSize + 'px');
  root.style.setProperty('--tag-font-size', tSize + 'px');
  root.style.setProperty('--app-font-weight', o.fontBold !== false ? '700' : '400');
  root.style.setProperty('--app-font-style', o.fontItalic ? 'italic' : 'normal');
  root.style.setProperty('--app-text-dec', o.fontUnderline ? 'underline' : 'none');
  if (o.bodyColor) root.style.setProperty('--body-ink', o.bodyColor);
  else root.style.removeProperty('--body-ink');

  document.querySelectorAll('.leg i').forEach((el, i) => { const k = ['L1', 'L2', 'L3', 'N', 'PE'][i]; if (k) el.style.background = COL[k]; });
  if (hooks.rebuild) hooks.rebuild();
  draw();
}

export function reset() {
  Object.assign(state.opt, DEF_OPT); Object.assign(COL, DEF_COL); state.tagCol = ''; state.pinCol = '';
  save(); apply();
}

const SETTINGS_STYLE = `<style id="set-ui-css">
  #mb .set-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:4px;background:var(--bg);border:1px solid var(--grid);border-radius:10px;margin-bottom:12px}
  #mb .set-tab{border:0;background:transparent;padding:8px 6px;border-radius:7px;font-size:12.5px;font-weight:700;color:var(--muted);cursor:pointer;transition:all .15s}
  #mb .set-tab:hover{color:var(--ink)}
  #mb .set-tab.act{background:var(--accent);color:#fff!important;box-shadow:0 2px 8px color-mix(in srgb,var(--accent) 40%,transparent)}
  #mb .set-pane{display:none!important;flex-direction:column;gap:10px}
  #mb .set-pane.act{display:flex!important}
  #mb .set-box{background:var(--bg);border:1px solid var(--grid);border-radius:11px;padding:2px 12px;display:flex;flex-direction:column}
  #mb .set-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--grid) 60%,transparent);cursor:pointer;margin:0}
  #mb .set-row:last-child{border-bottom:0}
  #mb .set-lbl{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
  #mb .set-lbl b{font-size:13px;font-weight:600;color:var(--ink)}
  #mb .set-lbl small{font-size:11px;color:var(--muted);font-weight:400;line-height:1.35}
  #mb .set-sw{position:relative;display:inline-block;width:44px;height:24px;flex:none}
  #mb .set-sw input{opacity:0;width:0;height:0;position:absolute}
  #mb .set-sw i{position:absolute;inset:0;background:color-mix(in srgb,var(--muted) 35%,var(--panel));border-radius:99px;transition:background .2s}
  #mb .set-sw i::before{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .2s}
  #mb .set-sw input:checked+i{background:var(--accent)}
  #mb .set-sw input:checked+i::before{transform:translateX(20px)}
  #mb .set-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--panel);padding:3px;border-radius:8px;border:1px solid var(--grid)}
  #mb .set-seg-btn{border:0;background:transparent;padding:6px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;color:var(--muted)}
  #mb .set-seg-btn.act{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--accent)}
  #mb .set-preview{background:var(--bg);border:1px dashed var(--accent);border-radius:11px;padding:12px;text-align:center;display:flex;flex-direction:column;gap:5px}
  #mb .set-select{width:100%;padding:8px 10px;border-radius:8px;background:var(--panel);border:1px solid var(--grid);color:var(--ink);font-size:13px}
  #mb .set-fmt-grp{display:inline-flex;border:1px solid var(--grid);border-radius:8px;overflow:hidden;background:var(--panel);flex:none}
  #mb .fmt-btn{width:36px;height:32px;border:0;background:transparent;cursor:pointer;font-size:13.5px;color:var(--muted)}
  #mb .fmt-btn+.fmt-btn{border-left:1px solid var(--grid)}
  #mb .fmt-btn.act{background:var(--accent);color:#fff!important}
  #mb .set-val-badge{font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:99px;background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent)}
  #mb .set-range{width:100%;height:6px;accent-color:var(--accent);padding:0;border:0;background:transparent;cursor:pointer}
  #mb .set-dots{display:flex;flex-wrap:wrap;gap:9px;padding-top:2px}
  #mb .set-dot{width:24px;height:24px;min-width:24px;min-height:24px;padding:0;border-radius:50%;border:2px solid rgba(148,163,184,.5);cursor:pointer;transition:transform .12s;flex:none}
  #mb .set-dot:hover{transform:scale(1.14)}
  #mb .set-dot.act{border-color:var(--accent);box-shadow:0 0 0 2px var(--panel),0 0 0 4px var(--accent)}
  #mb .set-clr-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
  #mb .set-clr-card{display:flex;flex-direction:column;gap:6px;padding:9px 10px;background:var(--bg);border:1px solid var(--grid);border-radius:9px;cursor:pointer}
  #mb .set-clr-card:hover{border-color:var(--accent)}
  #mb .set-clr-card span{font-size:12px;font-weight:600;color:var(--ink)}
  #mb .set-clr-pill{display:flex;align-items:center;gap:8px}
  #mb .set-clr-pill input[type=color]{width:30px;height:24px;border-radius:6px;padding:0;border:1px solid var(--grid);cursor:pointer;background:none}
  #mb .set-clr-pill code{font-size:11px;color:var(--muted);font-family:'JetBrains Mono',monospace}
  #mb .set-foot{margin-top:12px;padding-top:10px;border-top:1px solid var(--grid);display:flex;justify-content:flex-start}
</style>`;

export function settingsUI() {
  const o = state.opt;
  const dark = o.dark ?? (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  const curBodyCol = o.bodyColor || (dark ? '#f1f5f9' : '#0f172a');
  const curTagCol = state.tagCol || '#0284c7';
  const bSize = o.bodySize || 14;
  const tSize = o.tagSize || 18;
  const curLibCols = [1, 2, 3].includes(Number(o.libCols)) ? Number(o.libCols) : (o.listLib ? 1 : 2);

  const sw = (id, title, sub, on) =>
    `<label class="set-row" for="${id}">` +
      `<div class="set-lbl"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>` +
      `<span class="set-sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></span>` +
    `</label>`;

  const segBtn = (val, lbl) =>
    `<button type="button" class="set-seg-btn ${(o.grid || 'lines') === val ? 'act' : ''}" data-sgrid="${val}">${lbl}</button>`;

  const colBtn = (val, lbl) =>
    `<button type="button" class="set-seg-btn ${curLibCols === val ? 'act' : ''}" data-slibcols="${val}">${lbl}</button>`;

  const fontOpts = FONT_CHOICES.map(([val, lbl]) =>
    `<option value="${esc(val)}" ${o.fontFamily === val ? 'selected' : ''}>${lbl}</option>`
  ).join('');

  const quickCols = ['#f1f5f9', '#0f172a', '#38bdf8', '#10b981', '#eab308', '#f97316', '#ef4444', '#a855f7'];
  const renderSwatches = (attr, cur) => quickCols.map(hex =>
    `<button type="button" class="set-dot ${cur.toLowerCase() === hex ? 'act' : ''}" ${attr}="${hex}" style="background:${hex}"></button>`
  ).join('');

  const clrCard = (id, lbl, val) =>
    `<label class="set-clr-card" for="${id}">` +
      `<span>${lbl}</span>` +
      `<div class="set-clr-pill"><input type="color" id="${id}" value="${val}"><code>${val.toUpperCase()}</code></div>` +
    `</label>`;

  // ផ្ទាំងទី ១៖ ការកំណត់ទូទៅ (General)
  const tabGeneral =
    `<div class="set-pane ${activeTab === 'gen' ? 'act' : ''}" data-spane="gen">` +
      `<div class="set-box">` +
        sw('s-sound', '🔊 សំឡេងឧបករណ៍ (Sound Effects)', 'ឮសំឡេងចុចប៊ូតុង កុងតាក់ ម៉ូទ័រ និងសំឡេងរោទិ៍', o.sound !== false) +
        sw('s-dark', '🌙 របៀបងងឹត (Dark Mode)', 'កាត់បន្ថយពន្លឺចាំងភ្នែកពេលគូរប្លង់', dark) +
        sw('s-flow', '⚡ ចរន្តរត់តាមខ្សែ (Animated Flow)', 'បង្ហាញគ្រាប់អេឡិចត្រុងរត់តាមខ្សែពេល Run', o.flow !== false) +
      `</div>` +
      `<div class="set-box">` +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:8px;cursor:default">` +
          `<div class="set-lbl"><b>📐 ក្រឡាចត្រង្គ (Canvas Grid)</b></div>` +
          `<div class="set-seg">${segBtn('lines', 'បន្ទាត់')}${segBtn('dots', 'ចំណុច')}${segBtn('none', 'គ្មាន')}</div>` +
        `</div>` +
        sw('s-pins', '🔢 បង្ហាញលេខជើង (Terminal Pins)', 'បង្ហាញលេខ 1, 2, 13, 14, A1, A2 លើជើងឧបករណ៍', o.pins) +
        sw('s-zoom', '🔍 របារពង្រីកបង្រួម (Zoom Bar)', 'បង្ហាញប៊ូតុង − ⊡ + នៅជ្រុងខាងក្រោមស្តាំ', o.zoom !== false) +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:8px;cursor:default">` +
          `<div class="set-lbl"><b>▦ ចំនួនជួរឈរបណ្ណាល័យ (Library Columns)</b><small>ជ្រើសរើសបង្ហាញ ១, ២ ឬ ៣ ជួរឈរ</small></div>` +
          `<div class="set-seg">${colBtn(1, '១ ជួរឈរ')}${colBtn(2, '២ ជួរឈរ')}${colBtn(3, '៣ ជួរឈរ')}</div>` +
        `</div>` +
        sw('s-vib', '📳 ញ័រពេលចុច (Haptic Vibration)', 'រំញ័រស្រាលពេលចុចលើទូរស័ព្ទ', o.vibrate) +
      `</div>` +
    `</div>`;

  // ផ្ទាំងទី ២៖ អក្សរ & ស្លាកឈ្មោះ (Typography: Body & Prefix Tag)
  const previewStyle = `font-family:${o.fontFamily || DEF_OPT.fontFamily};font-weight:${o.fontBold !== false ? '700' : '400'};font-style:${o.fontItalic ? 'italic' : 'normal'};text-decoration:${o.fontUnderline ? 'underline' : 'none'}`;
  const tabTypo =
    `<div class="set-pane ${activeTab === 'typo' ? 'act' : ''}" data-spane="typo">` +
      `<div class="set-preview" id="set-typo-prev">` +
        `<div class="set-prev-tag" style="${previewStyle};font-size:${Math.min(26, tSize)}px;color:${curTagCol}">-KM1 · -QF1 · -M1</div>` +
        `<div class="set-prev-body" style="${previewStyle};font-size:${bSize}px;color:${curBodyCol}">គំរូអក្សរទូទៅ (Body Text Preview)</div>` +
      `</div>` +
      `<div class="set-box">` +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:6px;cursor:default">` +
          `<div class="set-lbl"><b>ពុម្ពអក្សរ (Font Family)</b></div>` +
          `<select id="s-ff" class="set-select">${fontOpts}</select>` +
        `</div>` +
        `<div class="set-row" style="cursor:default">` +
          `<div class="set-lbl"><b>ស្ថានភាពអក្សរ</b><small>អនុវត្តទាំង Body & Tag</small></div>` +
          `<div class="set-fmt-grp">` +
            `<button type="button" id="s-bold" class="fmt-btn ${o.fontBold !== false ? 'act' : ''}" style="font-weight:800">B</button>` +
            `<button type="button" id="s-italic" class="fmt-btn ${o.fontItalic ? 'act' : ''}" style="font-style:italic">I</button>` +
            `<button type="button" id="s-under" class="fmt-btn ${o.fontUnderline ? 'act' : ''}" style="text-decoration:underline">U</button>` +
          `</div>` +
        `</div>` +
      `</div>` +
      `<div class="set-box">` +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:6px;cursor:default">` +
          `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px">ទំហំស្លាកឧបករណ៍ (Prefix Tag)</b><span class="set-val-badge" id="lbl-tsize">${tSize} px</span></div>` +
          `<input type="range" id="s-tsize" class="set-range" min="10" max="36" step="1" value="${tSize}">` +
        `</div>` +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:6px;cursor:default">` +
          `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px">ទំហំអក្សរទូទៅ (Body Size)</b><span class="set-val-badge" id="lbl-bsize">${bSize} px</span></div>` +
          `<input type="range" id="s-bsize" class="set-range" min="11" max="22" step="1" value="${bSize}">` +
        `</div>` +
      `</div>` +
      `<div class="set-box">` +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:8px;cursor:default">` +
          `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px">ពណ៌អក្សរទូទៅ (Body Color)</b><div style="display:flex;gap:6px;align-items:center">${o.bodyColor ? `<button type="button" class="b" id="s-bcol-rst" style="padding:2px 8px;font-size:11px">ដើម</button>` : ''}<input type="color" id="s-bcol" value="${esc(curBodyCol)}"></div></div>` +
          `<div class="set-dots">${renderSwatches('data-bdot', curBodyCol)}</div>` +
        `</div>` +
        `<div class="set-row" style="flex-direction:column;align-items:stretch;gap:8px;cursor:default">` +
          `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px">ពណ៌ស្លាកឧបករណ៍ (Tag Color)</b><input type="color" id="c-tag" value="${esc(curTagCol)}"></div>` +
          `<div class="set-dots">${renderSwatches('data-tdot', curTagCol)}</div>` +
        `</div>` +
      `</div>` +
    `</div>`;

  // ផ្ទាំងទី ៣៖ ពណ៌ខ្សែ & ប្រភពភ្លើង (Colors)
  const tabColors =
    `<div class="set-pane ${activeTab === 'col' ? 'act' : ''}" data-spane="col">` +
      `<div class="set-clr-grid">` +
        clrCard('c-pin', 'លេខជើង (Pins)', state.pinCol || '#64748b') +
        SRC.map(([k, l]) => clrCard('c-' + k, l, COL[k])).join('') +
      `</div>` +
    `</div>`;

  return (
    SETTINGS_STYLE +
    `<div class="set-tabs">` +
      `<button type="button" class="set-tab ${activeTab === 'gen' ? 'act' : ''}" data-stab="gen">⚙ ទូទៅ</button>` +
      `<button type="button" class="set-tab ${activeTab === 'typo' ? 'act' : ''}" data-stab="typo">🔤 អក្សរ & Tag</button>` +
      `<button type="button" class="set-tab ${activeTab === 'col' ? 'act' : ''}" data-stab="col">🎨 ពណ៌ខ្សែ</button>` +
    `</div>` +
    `<div class="set-body">${tabGeneral}${tabTypo}${tabColors}</div>` +
    `<div class="set-foot">` +
      `<button type="button" class="b del" id="s-reset">↺ កំណត់ឡើងវិញ</button>` +
    `</div>`
  );
}

export function bindSettings() {
  const rerender = () => { Q('#mb').innerHTML = settingsUI(); bindSettings(); };
  const on = (id, f) => { const el = Q('#' + id); if (el) el.oninput = () => { f(el); save(); apply(); }; };

  document.querySelectorAll('[data-stab]').forEach(btn => {
    btn.onclick = () => { activeTab = btn.dataset.stab; rerender(); };
  });

  document.querySelectorAll('[data-sgrid]').forEach(btn => {
    btn.onclick = () => {
      state.opt.grid = btn.dataset.sgrid;
      save(); apply(); rerender();
    };
  });

  document.querySelectorAll('[data-slibcols]').forEach(btn => {
    btn.onclick = () => {
      state.opt.libCols = Number(btn.dataset.slibcols) || 2;
      state.opt.listLib = state.opt.libCols === 1;
      save(); apply(); rerender();
    };
  });

  on('s-sound', el => state.opt.sound = el.checked);
  on('s-vib', el => { state.opt.vibrate = el.checked; if (el.checked && navigator.vibrate) navigator.vibrate(30); });
  on('s-flow', el => state.opt.flow = el.checked);
  on('s-zoom', el => state.opt.zoom = el.checked);
  on('s-pins', el => state.opt.pins = el.checked);
  on('s-dark', el => { state.opt.dark = el.checked; rerender(); });

  const syncPreview = () => {
    const o = state.opt;
    const prev = Q('#set-typo-prev');
    if (!prev) return;
    const tagEl = prev.querySelector('.set-prev-tag');
    const bodyEl = prev.querySelector('.set-prev-body');
    const ff = o.fontFamily || DEF_OPT.fontFamily;
    const fw = o.fontBold !== false ? '700' : '400';
    const fs = o.fontItalic ? 'italic' : 'normal';
    const td = o.fontUnderline ? 'underline' : 'none';
    if (tagEl) {
      tagEl.style.fontFamily = ff; tagEl.style.fontWeight = fw; tagEl.style.fontStyle = fs; tagEl.style.textDecoration = td;
      tagEl.style.fontSize = Math.min(26, o.tagSize || 18) + 'px';
      tagEl.style.color = state.tagCol || '#0284c7';
    }
    if (bodyEl) {
      bodyEl.style.fontFamily = ff; bodyEl.style.fontWeight = fw; bodyEl.style.fontStyle = fs; bodyEl.style.textDecoration = td;
      bodyEl.style.fontSize = (o.bodySize || 14) + 'px';
      if (o.bodyColor) bodyEl.style.color = o.bodyColor;
    }
  };

  on('s-ff', el => { state.opt.fontFamily = el.value; syncPreview(); });
  on('s-bsize', el => {
    state.opt.bodySize = Number(el.value) || 14;
    if (Q('#lbl-bsize')) Q('#lbl-bsize').textContent = state.opt.bodySize + ' px';
    syncPreview();
  });
  on('s-tsize', el => {
    state.opt.tagSize = Number(el.value) || 18;
    if (Q('#lbl-tsize')) Q('#lbl-tsize').textContent = state.opt.tagSize + ' px';
    syncPreview();
  });
  on('s-bcol', el => { state.opt.bodyColor = el.value; syncPreview(); });
  on('c-tag', el => { state.tagCol = el.value; syncPreview(); });

  document.querySelectorAll('[data-bdot]').forEach(dot => {
    dot.onclick = () => { state.opt.bodyColor = dot.dataset.bdot; save(); apply(); rerender(); };
  });
  document.querySelectorAll('[data-tdot]').forEach(dot => {
    dot.onclick = () => { state.tagCol = dot.dataset.tdot; save(); apply(); rerender(); };
  });

  const bBtn = Q('#s-bold');
  if (bBtn) bBtn.onclick = () => { state.opt.fontBold = !(state.opt.fontBold !== false); bBtn.classList.toggle('act', state.opt.fontBold); save(); apply(); syncPreview(); };
  const iBtn = Q('#s-italic');
  if (iBtn) iBtn.onclick = () => { state.opt.fontItalic = !state.opt.fontItalic; iBtn.classList.toggle('act', state.opt.fontItalic); save(); apply(); syncPreview(); };
  const uBtn = Q('#s-under');
  if (uBtn) uBtn.onclick = () => { state.opt.fontUnderline = !state.opt.fontUnderline; uBtn.classList.toggle('act', state.opt.fontUnderline); save(); apply(); syncPreview(); };
  const bcRst = Q('#s-bcol-rst');
  if (bcRst) bcRst.onclick = () => { state.opt.bodyColor = ''; save(); apply(); rerender(); };

  on('c-pin', el => { state.pinCol = el.value; const code = el.parentElement?.querySelector('code'); if (code) code.textContent = el.value.toUpperCase(); });
  SRC.forEach(([k]) => on('c-' + k, el => { COL[k] = el.value; const code = el.parentElement?.querySelector('code'); if (code) code.textContent = el.value.toUpperCase(); }));

  Q('#s-reset').onclick = () => { reset(); rerender(); };
}

// ថត Canvas ជារូប PNG (បញ្ចូល CSS + ពណ៌ចូលក្នុង SVG មុនបំលែង)
export function capture() {
  const svg = Q('#cv'), r = svg.getBoundingClientRect(), cs = getComputedStyle(document.documentElement);
  const vars = ['--bg', '--panel', '--ink', '--muted', '--grid', '--off', '--on', '--lamp', '--danger', '--accent', '--tag', '--pin']
    .map(v => cs.getPropertyValue(v).trim() ? `${v}:${cs.getPropertyValue(v).trim()}` : '').join(';');
  let css = '';
  for (const sh of document.styleSheets) { try { for (const rule of sh.cssRules) if (rule.cssText.startsWith('svg')) css += rule.cssText; } catch (_) {} }
  const c = svg.cloneNode(true), k = state.v.k;
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.width * 2); c.setAttribute('height', r.height * 2); c.setAttribute('style', vars);
  c.insertAdjacentHTML('afterbegin', `<style>${css}</style><rect x="${state.v.x}" y="${state.v.y}" width="${r.width / k}" height="${r.height / k}" style="fill:var(--panel);stroke:none"/>`);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = r.width * 2; cv.height = r.height * 2;
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (state.proj || 'circuit') + '.png'; a.click(); });
  };
  img.src = url;
}