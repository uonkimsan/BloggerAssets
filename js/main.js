/* ==========================================================================
   ឯកសារ៖ js/main.js
   តួនាទី៖ ចំណុចចាប់ផ្តើមកម្មវិធី ភ្ជាប់ Event ចុច/អូស Undo/Redo ការរក្សាទុក
          ផ្ទាំង 2 Tabs (បណ្ណាល័យ Dropdown & លក្ខណៈសម្បត្តិ) ២ ភាសា KM/EN
          គាំទ្រការចាប់ទាញអូសដាក់គែមឆ្វេង/ស្តាំ (0px), Drag & Drop និង 1/2/3 Columns
   ========================================================================== */
import { state, Q, esc, encodeMcc, decodeMcc } from './state.js';
import { G, D, tp, hitE, dseg, pinOf, IEC_KIND, iecPins } from './components.js';
import { tick, stat } from './solver.js';
import { draw, addWire, addPolyline, fitScreen, fixWires } from './renderer.js';
import { EXAMPLES } from './examples.js';
import { rerouteMoved, dragSegment, netSig, cleanWires, occupied, startMove, planMove, guidesFor, chainOf, mergeLeg } from './wiring.js';
import { load as loadSettings, apply as applySettings, settingsUI, bindSettings, save as saveSettings } from './settings.js';
import { initShell, setRunUi, toggleLang, toggleTheme, keysHelp, refresh as refreshShell } from './shell.js';
import { LIBRARY_CATEGORIES, getOrderedLibraryKeys, applyLibraryConfig } from './library.js';
import { playSfx, resetSoundState } from './sound.js';
import { exportUI, bindExportUI, exportPDF, exportPNG, exportJPG } from './export.js';
import { ensureSheet, sheetSettingsUI, bindSheetSettings } from './sheet.js';
import { openWorkspaceUI, saveToWorkspace } from './workspace.js';
import { getLicenseStatus, requirePro, licenseUI, bindLicenseUI, checkAdminKeyGen, FREE_MAX_ELS } from './license.js';

const vib = (ms = 12) => { if (state.opt.vibrate && navigator.vibrate) navigator.vibrate(ms); };

let drawerOpen = false;
let drawerPinned = false;
let drawerSide = 'right'; // 'right' | 'left'
let activeTab = 'lib';    // 'lib' | 'prop'
let iecListOpen = true;
let tmListOpen = true;
let setListOpen = false;
let tagSearchQuery = '';
const openCats = new Set();

const isEn = () => state.opt?.lang === 'en';
const UI_TXT = (km, en) => (isEn() ? en : km);

const IEC_81346_GROUPS = [
  { title: 'CONTACTORS AND RELAYS', items: [
    ['KM', 'មេកុងតាក់ទ័រ (Main Contactor)'], ['KA', 'រ៉េឡេជំនួយ (Auxiliary Relay)'],
    ['KT', 'រ៉េឡេកំណត់ពេល (Timer Relay)'], ['K', 'រ៉េឡេ / កុងតាក់ទ័រទូទៅ']
  ]},
  { title: 'PROTECTION', items: [
    ['Q', 'ឧបករណ៍ផ្តាច់សៀគ្វី (Switching Device)'], ['QF', 'ប្រេកគ័រ (Circuit Breaker)'],
    ['QM', 'ប្រេកគ័រម៉ូទ័រ (Motor Breaker / MPCB)'], ['QS', 'កុងតាក់ផ្តាច់ចរន្ត (Isolator / Disconnector)'],
    ['F', 'ហ្វុយស៊ីប / រ៉េឡេកម្ដៅ (Fuse / Overload)'], ['FA', 'ឧបករណ៍ការពាររន្ទះ / លើសតង់ស្យុង']
  ]},
  { title: 'COMMAND AND SIGNALING', items: [
    ['S', 'កុងតាក់បញ្ជាទូទៅ (Switch)'], ['SA', 'កុងតាក់ជ្រើសរើស (Selector Switch)'],
    ['SB', 'ប៊ូតុងចុច (Push Button)'], ['SQ', 'កុងតាក់កង់រមៀល (Limit Switch)'],
    ['SP', 'កុងតាក់សម្ពាធ (Pressure Switch)'], ['ST', 'កុងតាក់សីតុណ្ហភាព (Thermostat)'],
    ['SF', 'កុងតាក់លំហូរ (Flow Switch)'], ['SL', 'កុងតាក់កម្រិតទឹក (Level Switch)'],
    ['H', 'ចង្កៀងសញ្ញា (Pilot Light)'], ['HA', 'សំឡេងរោទិ៍ (Buzzer / Siren / Alarm)']
  ]},
  { title: 'MACHINES AND ACTUATORS', items: [
    ['M', 'ម៉ូទ័រអគ្គិសនី (Electric Motor)'], ['YV', 'វ៉ាល់សូលេណូអ៊ីត (Solenoid Valve)'],
    ['Y', 'មេដែកអគ្គិសនី / ហ្វ្រាំង (Electromagnet / Brake)']
  ]},
  { title: 'TRANSFORMERS AND POWER SUPPLY', items: [
    ['T', 'ត្រង់ស្វូម៉ាទ័រ (Transformer)'], ['TC', 'ត្រង់ស្វូបញ្ជា (Control Transformer)'],
    ['TV', 'ត្រង់ស្វូវាស់តង់ស្យុង (Voltage Transformer)'], ['G', 'ម៉ាស៊ីនភ្លើង / ប្រភពថាមពល (Generator)'],
    ['GB', 'អាគុយ (Battery)']
  ]},
  { title: 'VARIABLE FREQUENCY DRIVES AND CONVERTERS', items: [
    ['U', 'អាំងវែកទ័រ / ឧបករណ៍បំប្លែង (VFD / Inverter)'], ['UG', 'ឧបករណ៍បំប្លែងភ្លើង DC (Rectifier / PSU)']
  ]},
  { title: 'INSTRUMENTATION AND SENSORS', items: [
    ['B', 'សេនស័រទូទៅ (Transducer / Sensor)'], ['BG', 'សេនស័រទីតាំង / Proximity'],
    ['BM', 'សេនស័រសំណើម'], ['BR', 'សេនស័រល្បឿន / Encoder'],
    ['BP', 'សេនស័រសម្ពាធ'], ['BF', 'សេនស័រលំហូរ'], ['BL', 'សេនស័រកម្រិត']
  ]},
  { title: 'MEASUREMENT', items: [
    ['P', 'ឧបករណ៍វាស់ស្ទង់ទូទៅ (Meter)'], ['PA', 'អំពែម៉ែត្រ (Ammeter)'],
    ['PV', 'វ៉ុលម៉ែត្រ (Voltmeter)'], ['PW', 'វ៉ាត់ម៉ែត្រ (Wattmeter)'], ['PF', 'កុងទ័រថាមពល (kWh Meter)']
  ]},
  { title: 'CONNECTION AND WIRING', items: [
    ['X', 'បណ្តុំជើងតខ្សែ (Terminal Block)'], ['XS', 'ព្រីភ្លើង (Socket Outlet)'],
    ['XP', 'ឌុយភ្លើង (Plug)'], ['W', 'ខ្សែភ្លើង / កាប (Cable / Busbar)']
  ]},
  { title: 'AUTOMATION', items: [
    ['A', 'ឧបករណ៍ស្វ័យប្រវត្តិកម្ម / PLC'], ['AT', 'ម៉ូឌុលបញ្ជា (Control Module)']
  ]},
  { title: 'PASSIVE COMPONENTS', items: [
    ['R', 'រេស៊ីស្តង់ (Resistor)'], ['L', 'អាំងឌុចតង់ (Inductor)'], ['C', 'កុងដង់សាទ័រ (Capacitor)']
  ]},
  { title: 'ELECTRONICS', items: [
    ['V', 'ឌីយ៉ូត / សឺមីកុងឌុចទ័រ (Diode / Semiconductor)'], ['VD', 'ឌីយ៉ូត Zener / LED'],
    ['VT', 'ត្រង់ស៊ីស្ទ័រ / Thyristor']
  ]},
  { title: 'OTHER', items: [
    ['E', 'ឧបករណ៍កម្ដៅ / ភ្លើងបំភ្លឺ (Heating / Lighting)'], ['N', 'ខ្សែ Neutral / ឧបករណ៍ជំនួយ'],
    ['Z', 'តម្រង / ឧបករណ៍ទប់រលក (Filter / Limiter)'], ['XX', 'ឧបករណ៍ទូទៅ / ផ្សេងៗ (General)']
  ]}
];

function traceTerminalConnections(targetEl, idx) {
  const pts = tp(targetEl);
  const startPt = pts[idx];
  if (!startPt) return { connected: false, targets: [] };

  const startKey = startPt[0] + ',' + startPt[1];
  const adj = new Map();
  const addEdge = (a, b) => {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  };
  state.wires.forEach(([x1, y1, x2, y2]) => addEdge(x1 + ',' + y1, x2 + ',' + y2));
  if (!adj.has(startKey)) return { connected: false, targets: [] };

  const visited = new Set([startKey]);
  const queue = [startKey];
  while (queue.length) {
    const cur = queue.shift();
    (adj.get(cur) || []).forEach(nxt => {
      if (!visited.has(nxt)) { visited.add(nxt); queue.push(nxt); }
    });
  }

  const targets = [];
  state.els.forEach(other => {
    tp(other).forEach((p, oIdx) => {
      if (other.id === targetEl.id && oIdx === idx) return;
      const k = p[0] + ',' + p[1];
      if (!visited.has(k)) return;
      const od = D[other.type] || {};
      const oTag = other.tag ? other.tag.replace(/^-+/, '') : '';
      const oPin = pinOf(other, oIdx);
      if (od.k === 'S') targets.push(oPin || od.n || oTag || 'Source');
      else if (oTag) targets.push(oPin ? `${oTag}.${oPin}` : oTag);
      else targets.push(oPin ? `${od.nm || other.type}:${oPin}` : (od.nm || other.type));
    });
  });

  return { connected: visited.size > 1, targets: [...new Set(targets)] };
}

function splitIecTag(tag) {
  const clean = String(tag || '').trim().replace(/^-+/, '');
  const m = clean.match(/^([A-Za-z]+)([0-9]*.*)$/);
  if (!m) return { prefix: clean, num: '' };
  return { prefix: m[1].toUpperCase(), num: m[2] || '' };
}

function nextIecNum(prefix, selfId) {
  let n = 1;
  while (state.els.some(el => el.id !== selfId && String(el.tag || '').replace(/^-+/, '').toUpperCase() === prefix + n)) n++;
  return String(n);
}

function findDuplicateTagEl(newTag, selfId) {
  const selfEl = state.els.find(el => el.id === selfId);
  const selfDef = selfEl ? D[selfEl.type] : null;
  if (selfDef && (selfDef.k === 'A' || selfDef.link)) return null;
  const clean = String(newTag || '').trim().replace(/^-+/, '').toUpperCase();
  if (!clean) return null;
  return state.els.find(el => {
    if (el.id === selfId) return false;
    const od = D[el.type];
    if (!od || od.k === 'A' || od.link) return false;
    if (selfDef && ((selfDef.k === 'C' && od.k === 'T') || (selfDef.k === 'T' && od.k === 'C'))) return false;
    return String(el.tag || '').trim().replace(/^-+/, '').toUpperCase() === clean;
  }) || null;
}

function warnDuplicateTag(targetEl, rawNewTag, dupEl, prevTag = '') {
  const clean = String(rawNewTag || '').trim().replace(/^-+/, '');
  const dispTag = '-' + clean;
  const parsed = splitIecTag(clean);
  const autoTag = parsed.prefix ? (parsed.prefix + nextIecNum(parsed.prefix, targetEl.id)).slice(0, 8) : '';
  const fallbackTag = autoTag || prevTag;
  const dupName = D[dupEl.type]?.nm || dupEl.type;

  targetEl.tag = fallbackTag;
  renderDrawer();
  draw();

  modal(
    UI_TXT('⚠️ មិនអាចប្រើឈ្មោះ Tag ជាន់គ្នាបានទេ!', '⚠️ Duplicate Tag Name!'),
    `<div style="font-size:13px;line-height:1.65;margin-bottom:14px">
      ${UI_TXT('ឈ្មោះ', 'Tag')} <b style="color:var(--danger)">${esc(dispTag)}</b> ${UI_TXT('កំពុងត្រូវបានប្រើប្រាស់ដោយឧបករណ៍', 'is already used by')} <b>${esc(dupName)}</b>!<br>
      <span style="color:var(--muted);font-size:12px">${UI_TXT('តាមស្តង់ដារ IEC ឧបករណ៍នីមួយៗត្រូវមានឈ្មោះសម្គាល់ដាច់ដោយឡែកពីគ្នា។', 'Per IEC standards, each device tag should be unique.')}</span>
    </div>
    <div class="row" style="justify-content:flex-end;gap:8px">
      ${autoTag ? `<button type="button" class="b pri" id="dup-use-auto">✓ ${UI_TXT('ប្តូរទៅ', 'Use')} (-${esc(autoTag)})</button>` : ''}
    </div>`,
    () => {
      const btnAuto = Q('#dup-use-auto');
      if (btnAuto) {
        btnAuto.onclick = () => { targetEl.tag = autoTag; A.mclose(); renderDrawer(); draw(); };
      }
    }
  );
}

const ser = () => JSON.stringify({
  app: 'SimuMCC', version: 2, name: state.proj,
  sheet: ensureSheet(), els: state.els, wires: state.wires, nid: state.nid
}, null, 2);

function tbar() { window.__simuSheet = ensureSheet(); refreshShell(); }
function push() { state.hist.push(ser()); if (state.hist.length > 80) state.hist.shift(); state.fut = []; tbar(); }
function restore(s) {
  const d = JSON.parse(s);
  state.els = d.els; state.wires = d.wires; state.nid = d.nid;
  state.sel = null; state.selW = -1; state.tapWireStart = null;
  renderDrawer(); draw(); tbar();
}
const undo = () => { if (state.hist.length) { state.fut.push(ser()); restore(state.hist.pop()); } };
const redo = () => { if (state.fut.length) { state.hist.push(ser()); restore(state.fut.pop()); } };

const LS = {
  get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set: (k, x) => { try { localStorage.setItem(k, x); } catch (_) {} },
  del: k => { try { localStorage.removeItem(k); } catch (_) {} },
  keys: () => { try { return Object.keys(localStorage).filter(k => k.startsWith('rly:')); } catch (_) { return []; } }
};

let toastTimer = null;
function notify(msg, type = 'info') {
  stat(msg);
  let box = Q('#simu-toast');
  if (!box) { box = document.createElement('div'); box.id = 'simu-toast'; document.body.appendChild(box); }
  const bg = type === 'warn' ? '#d97706' : (type === 'ok' ? '#059669' : '#0284c7');
  box.style.cssText =
    `position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:99999;` +
    `padding:9px 16px;border-radius:12px;background:${bg};color:#fff;` +
    `font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.38);` +
    `max-width:calc(100vw - 24px);text-align:center;pointer-events:none;transition:opacity .2s`;
  box.textContent = msg;
  box.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.style.opacity = '0'; stat(); }, 2400);
}

function openLicenseDialog(blockedFeature = '') {
  closeMenuOnly();
  const st = getLicenseStatus();
  modal(
    st.isPro ? UI_TXT('👑 អាជ្ញាប័ណ្ណ SimuMCC PRO', '👑 SimuMCC PRO License') : UI_TXT('👑 ដំឡើងទៅជា SimuMCC PRO', '👑 Upgrade to SimuMCC PRO'),
    licenseUI(blockedFeature),
    () => {
      bindLicenseUI(res => {
        A.mclose();
        refreshShell();
        notify(`🎉 ${res.plan}`, 'ok');
      }, modal);
    }
  );
}

function wmHint() {
  stat(state.wp
    ? UI_TXT('ចុចបន្ថែមចំណុចកែងខ្សែ · ចុច ✓ Confirm ដើម្បីបញ្ចប់', 'Tap points to route wire · Tap ✓ Confirm to finish')
    : UI_TXT('Smart Wire៖ ចុចលើជើងឧបករណ៍ ឬកន្លែងណាមួយដើម្បីចាប់ផ្តើម', 'Smart Wire: Tap anywhere or a terminal to start'));
}

function syncWireBar() {
  let bar = Q('#wire-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'wire-bar';
    bar.hidden = true;
    bar.innerHTML =
      `<button type="button" class="wb-cancel" id="wb-cancel">✕ Cancel</button>` +
      `<button type="button" class="wb-ortho" id="wb-ortho">∟ 90°</button>` +
      `<button type="button" class="wb-confirm" id="wb-confirm">✓ Confirm</button>`;
    const wrap = Q('#wrap');
    if (wrap) wrap.appendChild(bar);
    Q('#wb-cancel').onclick = () => setWireMode(false);
    Q('#wb-ortho').onclick = () => {
      state.smartOrtho = state.smartOrtho === false ? true : false;
      Q('#wb-ortho').textContent = state.smartOrtho ? '∟ 90°' : '╱ Free';
      draw();
    };
    Q('#wb-confirm').onclick = () => {
      if (state.wp && state.wp.length >= 2) { push(); addPolyline(state.wp, state.smartOrtho !== false); vib(10); }
      setWireMode(false);
    };
  }
  bar.hidden = !state.wireMode || !!state.sim;
  const orthoBtn = Q('#wb-ortho');
  if (orthoBtn) orthoBtn.textContent = state.smartOrtho !== false ? '∟ 90°' : '╱ Free';
}

function setWireMode(on) {
  state.wireMode = on;
  state.wp = null; state.wcur = null; state.mode = null; state.tapWireStart = null;
  if (state.smartOrtho === undefined) state.smartOrtho = true;
  const b = Q('#wm'); if (b) b.classList.toggle('on', on);
  syncWireBar();
  if (on) { state.sel = null; state.selW = -1; renderDrawer(); wmHint(); } else stat();
  refreshShell();
  draw();
}

function run() {
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (state.wireMode) setWireMode(false);
  state.tapWireStart = null;
  closeMenuOnly();
  if (!drawerPinned) drawerOpen = false;
  state.sim = !state.sim;
  document.body.classList.toggle('simulating', state.sim);
  if (state.sim) {
    state.out = {}; state.acc = {}; state.pressed.clear(); state.sel = null; state.selW = -1; state.last = 0;
    state.genMode = {}; state.genSel = null;
    tick();
    state.tm = setInterval(tick, 50);
  } else {
    clearInterval(state.tm);
    resetSoundState();
    state.live = null; state.out = {}; state.acc = {}; state.latchPrev = {};
    state.pressed.clear(); state.tog.clear(); state.tripped.clear();
    state.multiPos = {}; state.genMode = {}; state.genSel = null;
  }
  setRunUi(state.sim);
  renderDrawer(); draw(); stat();
}

function place(t, customText = '', dropGrid = null) {
  if (state.sim) { notify(UI_TXT('⚠ កំពុងដំណើរការ Simulation — សូមបញ្ឈប់ជាមុនសិន', '⚠ Stop simulation first'), 'warn'); return; }
  const lic = getLicenseStatus();
  if (!lic.isPro && state.els.length >= FREE_MAX_ELS) {
    openLicenseDialog(UI_TXT(`ដាក់ឧបករណ៍លើសពី ${FREE_MAX_ELS} គ្រឿង`, `More than ${FREE_MAX_ELS} components`));
    return;
  }
  if (!Number.isFinite(state.v.k) || state.v.k <= 0) state.v.k = 0.8;
  if (!Number.isFinite(state.v.x)) state.v.x = -40;
  if (!Number.isFinite(state.v.y)) state.v.y = -40;
  push(); vib();
  state.tapWireStart = null;
  const svg = Q('#cv'), d = D[t], r = svg.getBoundingClientRect();
  const vw = r.width || window.innerWidth || 800;
  const vh = r.height || window.innerHeight || 600;
  const isHoriz2Pin = d.k !== 'M' && d.t && d.t.length === 2 && d.t[0][1] === d.t[1][1] && d.t[0][0] !== d.t[1][0];
  const defR = isHoriz2Pin ? 1 : 0;

  const x = dropGrid ? dropGrid[0] : Math.round((state.v.x + vw / state.v.k / 2) / G);
  const y = dropGrid ? dropGrid[1] : Math.round((state.v.y + vh / state.v.k / 2) / G);
  const autoTag = d.pre ? (d.pre + nextIecNum(d.pre, -1)).slice(0, 8) : '';
  state.els.push({
    id: state.nid, type: t, x, y, r: defR, tag: autoTag, sec: 3, locked: false,
    ...(d.isText ? { text: customText || UI_TXT('កត់សម្គាល់', 'Note'), fontFamily: "'Noto Sans Khmer', sans-serif", fontColor: '#38bdf8', fontSize: 14 } : {})
  });
  state.sel = state.nid++; state.selW = -1;
  renderDrawer(); draw();
}

const termKeys = () => new Set(state.els.flatMap(tp).map(p => p[0] + ',' + p[1]));
function reorder(front) {
  const i = state.els.findIndex(e => e.id == state.sel);
  if (i >= 0) { push(); const [e] = state.els.splice(i, 1); front ? state.els.push(e) : state.els.unshift(e); }
  else if (state.selW >= 0 && state.wires[state.selW]) {
    push();
    const set = new Set(chainOf(state.wires, termKeys(), state.selW));
    const moved = state.wires.filter((_, j) => set.has(j)), rest = state.wires.filter((_, j) => !set.has(j));
    const k = moved.indexOf(state.wires[state.selW]);
    state.wires = front ? rest.concat(moved) : moved.concat(rest);
    state.selW = (front ? rest.length : 0) + k;
  } else return;
  renderDrawer(); draw();
}

function closeMenuOnly() {
  const menuEl = Q('#menu'); if (menuEl) menuEl.hidden = true;
  const bd = Q('#bd'); if (bd) bd.hidden = true;
}

// តម្រឹមផ្ទាំងឱ្យដល់គែមទាំងសងខាង (ឆ្វេង និង ស្តាំ 0px) ដោយគ្មានស្រមោល ឬគែមក្រាស់
function applyDrawerSideLayout() {
  const dock = Q('#prop-dock');
  const sh = Q('#sheet');
  const isLeft = drawerSide === 'left';
  const dockW = 44;
  const curCols = [1, 2, 3].includes(Number(state.opt?.libCols)) ? Number(state.opt.libCols) : (state.opt?.listLib ? 1 : 2);
  const preferredW = activeTab === 'lib' && curCols === 3 ? 420 : 350;
  const availW = Math.max(220, window.innerWidth - dockW);
  const drawerW = Math.min(preferredW, availW);

  if (dock) {
    dock.style.top = '0px';
    dock.style.bottom = '0px';
    dock.style.borderRadius = '0px';
    dock.style.boxShadow = 'none';
    dock.style.left = isLeft ? '0px' : 'auto';
    dock.style.right = isLeft ? 'auto' : '0px';
    dock.style.borderLeft = isLeft ? '0' : '1px solid var(--grid)';
    dock.style.borderRight = isLeft ? '1px solid var(--grid)' : '0';
  }
  if (sh && !sh.classList.contains('gen-float')) {
    sh.style.top = '0px';
    sh.style.bottom = '0px';
    sh.style.width = drawerW + 'px';
    sh.style.maxWidth = availW + 'px';
    sh.style.borderRadius = '0px';
    sh.style.boxShadow = 'none';
    sh.style.left = isLeft ? dockW + 'px' : 'auto';
    sh.style.right = isLeft ? 'auto' : dockW + 'px';
    sh.style.borderLeft = isLeft ? '0' : '1px solid var(--grid)';
    sh.style.borderRight = isLeft ? '1px solid var(--grid)' : '0';
  }
}

function setDrawerSide(side) {
  drawerSide = side === 'left' ? 'left' : 'right';
  applyDrawerSideLayout();
}

function openUnifiedDrawer(tab = null, forceOpen = true) {
  closeMenuOnly();
  if (tab === 'lib' || tab === 'prop') activeTab = tab;
  if (forceOpen) drawerOpen = true;
  renderDrawer();
}

function toggleUnifiedDrawer(tab) {
  closeMenuOnly();
  if (tab === 'lib' || tab === 'prop') {
    if (drawerOpen && activeTab === tab && !drawerPinned) {
      drawerOpen = false;
    } else {
      activeTab = tab;
      drawerOpen = true;
    }
  } else {
    drawerOpen = !drawerOpen;
  }
  renderDrawer();
}

function ensureUnifiedDrawerUI() {
  if (!Q('#unified-tabs-css')) {
    const st = document.createElement('style');
    st.id = 'unified-tabs-css';
    st.textContent = `
      #lib-dock, #lib[hidden] { display: none !important; }
      body.hide-zoom #zm { display: none !important; }
      #prop-dock {
        position: absolute; top: 0; right: 0; bottom: 0; z-index: 25;
        width: 44px; display: flex; flex-direction: column; align-items: center; gap: 6px;
        background: var(--panel); border: 0; border-left: 1px solid var(--grid);
        border-radius: 0; padding: 6px 4px; box-shadow: none;
      }
      #prop-toggle {
        width: 36px; height: 36px; border: 1px solid transparent; border-radius: 8px;
        background: transparent; color: var(--ink); display: flex; align-items: center;
        justify-content: center; cursor: pointer; position: relative;
      }
      #prop-toggle:hover, #prop-toggle.act {
        background: color-mix(in srgb, var(--accent) 20%, transparent);
        border-color: var(--accent); color: var(--accent);
      }
      #prop-toggle.has-sel::after {
        content: ''; position: absolute; top: 5px; right: 5px;
        width: 7px; height: 7px; border-radius: 50%; background: var(--accent);
      }
      #sheet:not(.gen-float) {
        position: absolute; top: 0; right: 44px; bottom: 0; left: auto;
        width: min(350px, calc(100vw - 44px)); z-index: 24;
        background: var(--panel); border: 0; border-left: 1px solid var(--grid); border-radius: 0;
        box-shadow: none; display: flex; flex-direction: column; overflow: hidden; padding: 0;
      }
      #sheet[hidden] { display: none !important; }
      #sheet .prop-hdr { cursor: grab; touch-action: none; }
      #sheet .prop-hdr.dragging { cursor: grabbing; }
      #sheet .prop-title { pointer-events: none; }
      .ud-dock-hint {
        position: fixed; top: 44px; bottom: 28px; width: 64px; z-index: 45;
        pointer-events: none; display: none; align-items: center; justify-content: center;
        border: 2px dashed var(--accent); background: color-mix(in srgb, var(--accent) 18%, transparent);
        color: var(--accent); font-weight: 800; font-size: 12px; writing-mode: vertical-rl;
        border-radius: 12px;
      }
      .ud-dock-hint.left { left: 6px; }
      .ud-dock-hint.right { right: 6px; }
      .ud-dock-hint.show { display: flex; }
      .ud-tabbar {
        display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
        padding: 6px 8px; background: color-mix(in srgb, var(--bg) 75%, var(--panel));
        border-bottom: 1px solid var(--grid); flex: none;
      }
      .ud-tab {
        border: 1px solid transparent; border-radius: 8px; padding: 7px 8px;
        background: transparent; color: var(--muted); font-size: 12.5px; font-weight: 700;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      }
      .ud-tab:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 6%, transparent); }
      .ud-tab.act {
        background: var(--accent); color: #ffffff !important; border-color: var(--accent);
        box-shadow: 0 2px 8px color-mix(in srgb, var(--accent) 35%, transparent);
      }
      .ud-lib-controls {
        display: flex; flex-direction: column; gap: 6px;
        padding: 8px; border-bottom: 1px solid var(--grid); flex: none;
        background: color-mix(in srgb, var(--bg) 45%, var(--panel));
      }
      .ud-lib-controls select {
        width: 100%; height: 34px; padding: 4px 8px;
        border-radius: 8px; border: 1px solid var(--grid);
        background: var(--bg); color: var(--ink); font-size: 12.5px; font-weight: 700;
      }
      .ud-lib-controls .lib-search-wrap,
      .lib-search-wrap {
        position: relative; display: flex; align-items: center; width: 100%;
      }
      .ud-lib-controls .lib-search-wrap svg,
      .lib-search-wrap svg {
        position: absolute; left: 10px; top: 50%; transform: translateY(-50%);
        width: 15px !important; height: 15px !important;
        color: var(--muted); stroke: currentColor; fill: none;
        pointer-events: none; flex: none;
      }
      .ud-lib-controls input {
        width: 100%; height: 36px; padding: 4px 10px 4px 32px !important;
        border-radius: 8px; border: 1px solid var(--grid);
        background: var(--bg); color: var(--ink); font-size: 13px;
      }
      .ud-lib-controls input:focus { outline: none; border-color: var(--accent); }
      .acc-group { border-bottom: 1px solid color-mix(in srgb, var(--grid) 75%, transparent); }
      .acc-hdr {
        width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 10px; background: transparent; border: 0; color: var(--ink);
        cursor: pointer; font-family: inherit; text-align: left;
      }
      .acc-hdr:hover { background: color-mix(in srgb, var(--ink) 5%, transparent); }
      .acc-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
      .acc-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
      .acc-title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .acc-right { display: flex; align-items: center; gap: 10px; flex: none; color: var(--muted); font-size: 13px; font-weight: 600; }
      .acc-arrow { font-size: 13px; transition: transform 0.18s ease; display: inline-block; }
      .acc-group.open .acc-arrow { transform: rotate(180deg); }
      .acc-items {
        display: none; gap: 6px; padding: 4px 8px 10px; width: 100%;
      }
      .acc-group.open .acc-items { display: grid !important; }
      /* ១ ជួរឈរ៖ បង្ហាញទាំងរូប SVG និងចំណងជើងនៅខាងស្តាំដូច Simurelay */
      .acc-items[data-cols="1"] {
        grid-template-columns: minmax(0, 1fr) !important;
        gap: 2px; padding: 2px 0 8px;
      }
      .acc-items[data-cols="1"] .tile {
        flex-direction: row; justify-content: flex-start; align-items: center;
        gap: 12px; min-height: 46px; padding: 5px 12px;
        border: 0; border-radius: 0; background: transparent;
      }
      .acc-items[data-cols="1"] .tile:hover { background: color-mix(in srgb, var(--accent) 12%, transparent); }
      .acc-items[data-cols="1"] .tile svg { width: 34px; height: 34px; flex: none; }
      .acc-items[data-cols="1"] .tile-lbl {
        display: block; font-size: 13px; font-weight: 500; color: var(--ink);
        text-align: left; white-space: normal; line-height: 1.3;
      }
      /* ២ ជួរឈរ & ៣ ជួរឈរ៖ បង្ហាញតែរូប Icons SVG រាងការ៉េ ៤ ជ្រុង គ្មានអក្សរខាងក្នុង */
      .acc-items[data-cols="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
      .acc-items[data-cols="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
      .acc-items[data-cols="2"] .tile,
      .acc-items[data-cols="3"] .tile {
        aspect-ratio: 1 / 1; display: flex; align-items: center; justify-content: center;
        padding: 8px; border: 1px solid var(--grid); background: var(--bg);
        border-radius: 8px; cursor: pointer; min-width: 0; overflow: hidden;
      }
      .acc-items[data-cols="2"] .tile:hover,
      .acc-items[data-cols="3"] .tile:hover { border-color: var(--accent); }
      .acc-items[data-cols="2"] .tile svg { width: 46px; height: 46px; pointer-events: none; max-width: 100%; }
      .acc-items[data-cols="3"] .tile svg { width: 38px; height: 38px; pointer-events: none; max-width: 100%; }
      .acc-items[data-cols="2"] .tile-lbl,
      .acc-items[data-cols="3"] .tile-lbl { display: none !important; }
    `;
    document.head.appendChild(st);
  }

  if (!Q('#ud-hint-left')) {
    const hl = document.createElement('div');
    hl.id = 'ud-hint-left';
    hl.className = 'ud-dock-hint left';
    hl.textContent = '◀ LEFT EDGE';
    document.body.appendChild(hl);
  }
  if (!Q('#ud-hint-right')) {
    const hr = document.createElement('div');
    hr.id = 'ud-hint-right';
    hr.className = 'ud-dock-hint right';
    hr.textContent = 'RIGHT EDGE ▶';
    document.body.appendChild(hr);
  }

  const sh = Q('#sheet');
  const ctrl = sh?.querySelector('.prop-ctrl');
  if (ctrl && !Q('#ud-flip-side')) {
    const flipBtn = document.createElement('button');
    flipBtn.type = 'button';
    flipBtn.id = 'ud-flip-side';
    flipBtn.textContent = '⇄';
    flipBtn.onclick = ev => {
      ev.stopPropagation();
      setDrawerSide(drawerSide === 'right' ? 'left' : 'right');
    };
    ctrl.insertBefore(flipBtn, ctrl.firstChild);
  }

  if (sh && !sh.querySelector('.ud-tabbar')) {
    const hdr = sh.querySelector('.prop-hdr');
    const body = Q('#sh-body');
    const tabBar = document.createElement('div');
    tabBar.className = 'ud-tabbar';
    tabBar.innerHTML =
      `<button type="button" class="ud-tab" id="ud-tab-lib" data-ud-tab="lib">📦 <span id="ud-tab-lib-lbl">បណ្ណាល័យ</span></button>` +
      `<button type="button" class="ud-tab" id="ud-tab-prop" data-ud-tab="prop">⚙ <span id="ud-tab-prop-lbl">លក្ខណៈសម្បត្តិ</span></button>`;
    if (hdr && hdr.nextSibling) sh.insertBefore(tabBar, hdr.nextSibling);
    else if (body) sh.insertBefore(tabBar, body);

    sh.querySelectorAll('[data-ud-tab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.dataset.udTab;
        drawerOpen = true;
        renderDrawer();
      };
    });
  }

  const hdr = sh?.querySelector('.prop-hdr');
  if (hdr && !hdr.dataset.dragBound) {
    hdr.dataset.dragBound = '1';
    let dragState = null;

    hdr.addEventListener('pointerdown', ev => {
      if (ev.target.closest('button')) return;
      if (!sh || sh.hidden || sh.classList.contains('gen-float')) return;
      ev.preventDefault();
      hdr.setPointerCapture(ev.pointerId);
      const rect = sh.getBoundingClientRect();
      dragState = {
        ptrId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        width: rect.width,
        height: rect.height,
        moved: false
      };
    });

    hdr.addEventListener('pointermove', ev => {
      if (!dragState || ev.pointerId !== dragState.ptrId) return;
      const dx = ev.clientX - dragState.startX;
      const dy = ev.clientY - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) > 6) {
        dragState.moved = true;
        hdr.classList.add('dragging');
        sh.style.right = 'auto';
        sh.style.bottom = 'auto';
        sh.style.borderRadius = '12px';
        sh.style.width = dragState.width + 'px';
        sh.style.height = dragState.height + 'px';
      }
      if (!dragState.moved) return;

      const maxX = Math.max(0, window.innerWidth - dragState.width);
      const maxY = Math.max(40, window.innerHeight - dragState.height - 24);
      const nx = Math.max(0, Math.min(maxX, dragState.origLeft + dx));
      const ny = Math.max(40, Math.min(maxY, dragState.origTop + dy));
      sh.style.left = nx + 'px';
      sh.style.top = ny + 'px';

      const midX = nx + dragState.width / 2;
      Q('#ud-hint-left')?.classList.toggle('show', midX < window.innerWidth * 0.45);
      Q('#ud-hint-right')?.classList.toggle('show', midX >= window.innerWidth * 0.45);
    });

    const finishDrag = ev => {
      if (!dragState || ev.pointerId !== dragState.ptrId) return;
      const wasMoved = dragState.moved;
      const curLeft = parseFloat(sh.style.left || dragState.origLeft);
      const midX = curLeft + dragState.width / 2;
      dragState = null;
      hdr.classList.remove('dragging');
      Q('#ud-hint-left')?.classList.remove('show');
      Q('#ud-hint-right')?.classList.remove('show');

      if (!wasMoved) return;
      sh.style.width = '';
      sh.style.height = '';
      sh.style.top = '';
      sh.style.bottom = '';
      setDrawerSide(midX < window.innerWidth / 2 ? 'left' : 'right');
    };

    hdr.addEventListener('pointerup', finishDrag);
    hdr.addEventListener('pointercancel', finishDrag);
  }
}

function updateDrawerLabels() {
  ensureUnifiedDrawerUI();
  applyDrawerSideLayout();
  const titleSpan = Q('#sheet .prop-title span');
  if (titleSpan) titleSpan.textContent = UI_TXT('បណ្ណាល័យ & លក្ខណៈសម្បត្តិ', 'Library & Properties');
  const flipBtn = Q('#ud-flip-side');
  if (flipBtn) flipBtn.title = UI_TXT('ប្តូរទៅគែមឆ្វេង / គែមស្តាំ', 'Snap to Left / Right Edge');
  const libLbl = Q('#ud-tab-lib-lbl');
  if (libLbl) libLbl.textContent = UI_TXT('បណ្ណាល័យ', 'Library');
  const propLbl = Q('#ud-tab-prop-lbl');
  if (propLbl) propLbl.textContent = UI_TXT('លក្ខណៈសម្បត្តិ', 'Properties');
  const tLib = Q('#ud-tab-lib');
  if (tLib) tLib.classList.toggle('act', activeTab === 'lib');
  const tProp = Q('#ud-tab-prop');
  if (tProp) tProp.classList.toggle('act', activeTab === 'prop');
}

function renderLibraryTabContent(body) {
  const lang = isEn() ? 'en' : 'km';
  applyLibraryConfig(D, lang);

  const prevQ = Q('#ud-lib-q')?.value || '';
  const qLower = prevQ.trim().toLowerCase();
  const orderedKeys = getOrderedLibraryKeys(D);
  const grouped = new Map();
  LIBRARY_CATEGORIES.forEach(c => grouped.set(c.id, []));

  orderedKeys.forEach(t => {
    const d = D[t];
    if (!d) return;
    const catId = grouped.has(d.k) ? d.k : 'X';
    const matches = !qLower ||
      String(d.nm || '').toLowerCase().includes(qLower) ||
      String(t).toLowerCase().includes(qLower);
    if (matches) grouped.get(catId).push(t);
  });

  const curCols = [1, 2, 3].includes(Number(state.opt?.libCols)) ? Number(state.opt.libCols) : (state.opt?.listLib ? 1 : 2);

  const renderTile = t => {
    const d = D[t];
    const [b0, b1, b2, b3] = d.bb || [-30, -30, 30, 30];
    const isHoriz2Pin = d.k !== 'M' && d.t && d.t.length === 2 && d.t[0][1] === d.t[1][1] && d.t[0][0] !== d.t[1][0];
    const libR = isHoriz2Pin ? 1 : 0;
    const e = { type: t, r: libR, x: 0, y: 0, tag: '', id: -1, sec: 3 };
    const vb = libR === 1 ? `${-b3 - 2} ${b0 - 2} ${b3 - b1 + 4} ${b2 - b0 + 4}` : `${b0 - 2} ${b1 - 2} ${b2 - b0 + 4} ${b3 - b1 + 4}`;
    const st0 = { on: 0, cl: D[t].c ? D[t].c(e) : 0, pr: 0, a: 0 };
    const inner = libR === 1 ? `<g transform="rotate(90)">${d.d(e, st0)}</g>` : d.d(e, st0);
    return `<button type="button" class="tile" data-add="${t}" data-k="${d.k}" data-nm="${esc(d.nm)}" title="${esc(d.nm)}">` +
      `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet"><g class="lib-sym">${inner}</g></svg>` +
      (curCols === 1 ? `<span class="tile-lbl">${esc(d.nm)}</span>` : '') +
      `</button>`;
  };

  const groupsHtml = LIBRARY_CATEGORIES.map(cat => {
    const items = grouped.get(cat.id) || [];
    if (qLower && !items.length) return '';
    const isOpen = qLower ? items.length > 0 : openCats.has(cat.id);
    const title = lang === 'en' ? cat.en : cat.km;
    return `<div class="acc-group ${isOpen ? 'open' : ''}" data-acc-cat="${cat.id}">` +
      `<button type="button" class="acc-hdr" data-acc-toggle="${cat.id}" style="border-left:4px solid ${isOpen ? (cat.color || 'var(--accent)') : 'transparent'}">` +
        `<span class="acc-left"><span class="acc-dot" style="background:${cat.color || '#0ea5e9'}"></span><span class="acc-title">${esc(title)}</span></span>` +
        `<span class="acc-right"><span>${items.length}</span><span class="acc-arrow">⌄</span></span>` +
      `</button>` +
      `<div class="acc-items" data-cols="${curCols}" style="grid-template-columns:repeat(${curCols}, minmax(0, 1fr))">${items.map(renderTile).join('')}</div>` +
    `</div>`;
  }).join('');

  body.innerHTML =
    `<div class="ud-lib-controls">
      <div class="lib-search-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
        <input id="ud-lib-q" type="search" value="${esc(prevQ)}" placeholder="${esc(UI_TXT('ស្វែងរកឧបករណ៍...', 'Search elements...'))}" autocomplete="off">
      </div>
    </div>
    <div id="ud-lib-list">${groupsHtml}</div>`;

  const qInp = Q('#ud-lib-q');
  if (qInp) {
    qInp.oninput = () => {
      const pos = qInp.selectionStart;
      renderLibraryTabContent(body);
      const nextInp = Q('#ud-lib-q');
      if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
    };
  }

  body.querySelectorAll('[data-acc-toggle]').forEach(btn => {
    btn.onclick = () => {
      const cid = btn.dataset.accToggle;
      if (openCats.has(cid)) openCats.delete(cid); else openCats.add(cid);
      renderLibraryTabContent(body);
    };
  });

  body.querySelectorAll('.tile svg').forEach(svgEl => {
    const g = svgEl.querySelector('.lib-sym');
    if (!g) return;
    try {
      const box = g.getBBox();
      if (box.width > 0 && box.height > 0) {
        const pad = Math.max(box.width, box.height) * 0.14 + 4;
        svgEl.setAttribute('viewBox', `${box.x - pad} ${box.y - pad} ${box.width + pad * 2} ${box.height + pad * 2}`);
      }
    } catch (_) {}
  });
}

function renderPropertiesTabContent(body) {
  const e = state.els.find(a => a.id == state.sel);
  if (!e && state.selW < 0) {
    body.innerHTML = renderTagSearchBox() +
      `<div class="prop-card" style="text-align:center;padding:22px 12px;color:var(--muted)">
        <div style="font-size:24px;margin-bottom:6px">👆</div>
        <div style="font-size:13px;font-weight:700;color:var(--ink);margin-bottom:4px">${UI_TXT('មិនទាន់បានជ្រើសរើសឧបករណ៍', 'No component selected')}</div>
        <div style="font-size:12px">${UI_TXT('សូមចុចលើឧបករណ៍នៅលើផ្ទាំងគូរ ឬស្វែងរកតាម Tag ខាងលើ។', 'Click a component on canvas or search by Tag above.')}</div>
      </div>`;
    bindTagSearchBox();
    return;
  }

  if (!e) {
    body.innerHTML = renderTagSearchBox() +
      `<div class="prop-card">
        <div class="prop-sec-lbl">${UI_TXT('ខ្សែភ្លើង', 'Wire Segment')} #${state.selW + 1}</div>
        <div style="font-size:12px;color:var(--muted)">${UI_TXT('ចុចលុបលើរបារឧបករណ៍ ឬចុច Del។', 'Use Delete on toolbar or press Del.')}</div>
      </div>`;
    bindTagSearchBox();
    return;
  }

  const d = D[e.type];
  if (d.isText) {
    const curFont = e.fontFamily || "'Noto Sans Khmer', sans-serif";
    const curCol = e.fontColor || '#38bdf8';
    const curSize = e.fontSize ?? 14;
    const fontOpts = [
      ["'Noto Sans Khmer', sans-serif", "Noto Sans Khmer"],
      ["'Khmer OS Battambang', sans-serif", "Khmer OS Battambang"],
      ["'Khmer OS Muol Light', serif", "Khmer OS Muol Light"],
      ["'Khmer OS Siemreap', sans-serif", "Khmer OS Siemreap"],
      ["'Kantumruy Pro', sans-serif", "Kantumruy Pro"],
      ["'Moul', serif", "Moul"],
      ["'Inter', Arial, sans-serif", "Inter / Arial (EN)"],
      ["'JetBrains Mono', monospace", "JetBrains Mono"]
    ].map(([val, lbl]) => `<option value="${esc(val)}" ${curFont === val ? 'selected' : ''}>${lbl}</option>`).join('');

    body.innerHTML =
      `<div class="prop-card"><div style="font-weight:700;font-size:14px;color:var(--accent)">${esc(d.nm)} ${e.locked ? UI_TXT('(ជាប់សោរ)', '(Locked)') : ''}</div></div>` +
      `<div class="prop-card">
        <div class="prop-sec-lbl">${UI_TXT('កែប្រែអក្សរ', 'Text Properties')}</div>
        <div class="prop-field"><span>${UI_TXT('ខ្លឹមសារអត្ថបទ', 'Text Content')}</span><input id="txt-val" value="${esc(e.text || '')}"></div>
        <div class="prop-field"><span>${UI_TXT('ពុម្ពអក្សរ', 'Font Family')}</span><select id="txt-font">${fontOpts}</select></div>
        <div class="prop-grid2">
          <div class="prop-field"><span>${UI_TXT('ទំហំ (px)', 'Size (px)')}</span><input id="txt-size" type="number" min="0" max="120" step="1" value="${curSize}"></div>
          <div class="prop-field"><span>${UI_TXT('ពណ៌អក្សរ', 'Text Color')}</span><input id="txt-col" type="color" value="${esc(curCol)}" style="height:33px;padding:2px"></div>
        </div>
      </div>`;

    const tv = Q('#txt-val'); if (tv) { tv.onfocus = push; tv.oninput = () => { e.text = tv.value.slice(0, 80); draw(); }; }
    const tf = Q('#txt-font'); if (tf) { tf.onchange = () => { push(); e.fontFamily = tf.value; draw(); }; }
    const tc = Q('#txt-col'); if (tc) { tc.onfocus = push; tc.oninput = () => { e.fontColor = tc.value; draw(); }; }
    const ts = Q('#txt-size'); if (ts) { ts.onfocus = push; ts.oninput = () => { e.fontSize = Math.min(120, Math.max(0, Number(ts.value) || 0)); draw(); }; }
    return;
  }

  const termPts = d.t || [];
  const connStates = termPts.map((_, idx) => traceTerminalConnections(e, idx));
  const connectedCount = connStates.filter(x => x.connected).length;
  const totalCount = termPts.length;
  const catObj = LIBRARY_CATEGORIES.find(c => c.id === d.k);
  const catLabel = catObj ? (isEn() ? catObj.en : catObj.km) : (d.k || '');

  let html = renderTagSearchBox() +
    `<div class="prop-card">
      <div style="font-weight:700;font-size:14px;color:var(--accent)">${esc(e.tag ? (e.tag.startsWith('-') ? e.tag : '-' + e.tag) + ' ' : '')}${esc(d.nm)} ${e.locked ? UI_TXT('(ជាប់សោរ)', '(Locked)') : ''}</div>
      <div style="font-size:11px;color:var(--muted)">${esc(catLabel)} • ${totalCount} ${UI_TXT('ជើង', 'terminals')}</div>
    </div>`;

  if (d.pre !== undefined || d.tm) {
    const parsedTag = splitIecTag(e.tag);
    html += `<div class="prop-card"><div class="prop-sec-lbl">${UI_TXT('ស្លាកសម្គាល់ IEC 81346 & ការកំណត់', 'IEC 81346 Tag & Settings')}</div>`;
    if (d.pre !== undefined) {
      html += `<div class="iec-tag-row">
        <div class="prop-field"><span>Prefix</span><input id="tg-pre" value="${esc(parsedTag.prefix)}" maxlength="50" placeholder="KM"></div>
        <div class="prop-field"><span>#</span><input id="tg-num" value="${esc(parsedTag.num)}" maxlength="50" placeholder="1"></div>
        <button type="button" class="b pri" id="tg-apply" style="height:31px">Apply</button>
      </div>`;
    }
    if (d.tm) {
      html += `<div class="prop-field" style="margin-top:4px"><span>${UI_TXT('ម៉ោងកំណត់ (វិនាទី)', 'Delay (seconds)')}</span><input id="sc" type="number" min="0" step="0.5" value="${e.sec}"></div>`;
    }
    html += `</div>`;

    if (d.k === 'L') {
      const defLampMap = { lamp: '#eab308', lampRun: '#10b981', lampStop: '#ef4444', lampTrip: '#f59e0b', lampBlue: '#3b82f6', lampWhite: '#f8fafc', ic_lampBlink: '#eab308' };
      const curLampCol = e.lampColor || defLampMap[e.type] || '#eab308';
      const presets = ['#ef4444', '#10b981', '#eab308', '#f59e0b', '#3b82f6', '#f8fafc', '#a855f7', '#ec4899'].map(hex =>
        `<button type="button" class="lamp-sw ${curLampCol.toLowerCase() === hex.toLowerCase() ? 'act' : ''}" data-lamp-col="${hex}" style="width:24px;height:24px;border-radius:50%;background:${hex};border:2px solid ${curLampCol.toLowerCase() === hex.toLowerCase() ? 'var(--accent)' : 'rgba(148,163,184,.5)'};cursor:pointer"></button>`
      ).join('');

      html += `<div class="prop-card">
        <div class="prop-sec-lbl">🎨 ${UI_TXT('ពណ៌អំពូលសញ្ញា', 'Indicator Color')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          ${presets}
          <input type="color" id="lamp-col-pick" value="${esc(curLampCol)}" style="width:30px;height:26px;padding:1px;border-radius:6px;border:1px solid var(--grid);cursor:pointer;background:transparent">
          ${e.lampColor ? `<button type="button" class="b" id="lamp-col-reset" style="padding:3px 7px;font-size:11px">${UI_TXT('ដើម', 'Reset')}</button>` : ''}
        </div>
      </div>`;
    }

    if (d.k === 'P') {
      const curRating = e.rating || '16 A';
      const curCurve = e.curve || 'Curve C';
      const ratings = ['2 A', '4 A', '6 A', '10 A', '16 A', '20 A', '25 A', '32 A', '40 A', '50 A', '63 A', '80 A', '100 A'];
      const curves = ['Curve B', 'Curve C', 'Curve D', 'Class 10A', 'gG / aM'];
      html += `<div class="prop-card">
        <button type="button" class="iec-acc-hdr" id="set-acc-btn">
          <span>⚙ ${UI_TXT('ការកំណត់', 'Settings')}: ${esc(curRating)} · ${esc(curCurve)}</span>
          <span>${setListOpen ? '▲' : '▼'}</span>
        </button>
        <div id="set-body" ${setListOpen ? '' : 'hidden'} style="display:${setListOpen ? 'flex' : 'none'};flex-direction:column;gap:8px;margin-top:6px">
          <div class="prop-grid2">
            <div class="prop-field"><span>${UI_TXT('ចរន្តអតិបរមា', 'Rating')}</span><select id="el-rating">${ratings.map(r => `<option value="${r}" ${curRating === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
            <div class="prop-field"><span>${UI_TXT('ខ្សែកោង', 'Curve')}</span><select id="el-curve">${curves.map(c => `<option value="${c}" ${curCurve === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          </div>
        </div>
      </div>`;
    }

    if (d.pre !== undefined) {
      const grpHtml = IEC_81346_GROUPS.map(g =>
        `<div>
          <div class="iec-grp-title">${g.title}</div>
          <div class="iec-chips">
            ${g.items.map(([code, desc]) =>
              `<button type="button" class="iec-chip ${parsedTag.prefix === code ? 'act' : ''}" data-iec-pre="${code}" title="${esc(desc)}">${code}</button>`
            ).join('')}
          </div>
        </div>`
      ).join('');

      html += `<div class="prop-card">
        <button type="button" class="iec-acc-hdr" id="iec-acc-btn">
          <span>🏷 IEC 81346 Prefixes</span>
          <span>${iecListOpen ? '▲' : '▼'}</span>
        </button>
        <div class="iec-groups" id="iec-groups" ${iecListOpen ? '' : 'hidden'}>${grpHtml}</div>
      </div>`;
    }
  }

  if (totalCount > 0) {
    const roleLabel = d.k === 'P' || d.k === 'T' || d.k === 'M' ? 'Power' : (d.k === 'S' ? 'Source' : 'Control');
    const allOk = connectedCount === totalCount;
    const statusRows = termPts.map((_, idx) => {
      const st = connStates[idx];
      const pName = pinOf(e, idx) || String(idx + 1);
      const destText = st.connected ? (st.targets.length ? st.targets.join(', ') : 'Connected') : UI_TXT('មិនទាន់តភ្ជាប់', 'Not connected');
      return `<div class="tm-row ${st.connected ? 'ok' : 'no'}">
        <div class="tm-row-left"><span>${st.connected ? '🔗' : '⚠️'}</span><span>${esc(pName)}</span><small>(${roleLabel})</small></div>
        <div class="tm-row-right">${esc(destText)}</div>
      </div>`;
    }).join('');

    const pinsEditHtml = pinUI(e, d);
    html += `<div class="prop-card">
      <button type="button" class="iec-acc-hdr" id="tm-acc-btn">
        <span>🔌 Terminals</span>
        <span class="tm-badge ${allOk ? 'all' : 'miss'}">${connectedCount} of ${totalCount} connected ${tmListOpen ? '▲' : '▼'}</span>
      </button>
      <div id="tm-body" ${tmListOpen ? '' : 'hidden'} style="display:${tmListOpen ? 'flex' : 'none'};flex-direction:column;gap:8px;margin-top:6px">
        <div class="tm-status-list">${statusRows}</div>
        ${pinsEditHtml ? `<div style="border-top:1px solid var(--grid);padding-top:8px">${pinsEditHtml}</div>` : ''}
      </div>
    </div>`;
  }

  body.innerHTML = html;
  bindTagSearchBox();

  const tgPre = Q('#tg-pre'), tgNum = Q('#tg-num'), tgApply = Q('#tg-apply');
  const applyTagInputs = () => {
    if (!tgPre) return;
    const pre = tgPre.value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    let num = tgNum ? tgNum.value.trim() : '';
    if (pre && !num) { num = nextIecNum(pre, e.id); if (tgNum) tgNum.value = num; }
    const prevTag = e.tag;
    const candidateTag = (pre + num).slice(0, 50);
    const dupEl = findDuplicateTagEl(candidateTag, e.id);
    push();
    if (dupEl) { vib(15); warnDuplicateTag(e, candidateTag, dupEl, prevTag); return; }
    e.tag = candidateTag;
    vib(8); renderDrawer(); draw();
  };
  if (tgApply) tgApply.onclick = applyTagInputs;
  if (tgPre) tgPre.onkeydown = ev => { if (ev.key === 'Enter') applyTagInputs(); };
  if (tgNum) tgNum.onkeydown = ev => { if (ev.key === 'Enter') applyTagInputs(); };

  body.querySelectorAll('[data-iec-pre]').forEach(chip => {
    chip.onclick = () => {
      const code = chip.dataset.iecPre;
      const curNum = (tgNum && tgNum.value.trim()) ? tgNum.value.trim() : nextIecNum(code, e.id);
      const prevTag = e.tag;
      const candidateTag = (code + curNum).slice(0, 8);
      const dupEl = findDuplicateTagEl(candidateTag, e.id);
      push();
      if (dupEl) { vib(15); warnDuplicateTag(e, candidateTag, dupEl, prevTag); return; }
      e.tag = candidateTag;
      vib(8); renderDrawer(); draw();
    };
  });

  const accBtn = Q('#iec-acc-btn'); if (accBtn) accBtn.onclick = () => { iecListOpen = !iecListOpen; renderDrawer(); };
  const tmAccBtn = Q('#tm-acc-btn'); if (tmAccBtn) tmAccBtn.onclick = () => { tmListOpen = !tmListOpen; renderDrawer(); };
  const setAccBtn = Q('#set-acc-btn'); if (setAccBtn) setAccBtn.onclick = () => { setListOpen = !setListOpen; renderDrawer(); };

  const elRating = Q('#el-rating'); if (elRating) elRating.onchange = () => { push(); e.rating = elRating.value; renderDrawer(); };
  const elCurve = Q('#el-curve'); if (elCurve) elCurve.onchange = () => { push(); e.curve = elCurve.value; renderDrawer(); };

  body.querySelectorAll('[data-lamp-col]').forEach(btn => {
    btn.onclick = () => { push(); e.lampColor = btn.dataset.lampCol; vib(8); renderDrawer(); draw(); };
  });
  const lampPick = Q('#lamp-col-pick');
  if (lampPick) {
    lampPick.onfocus = push;
    lampPick.oninput = () => { e.lampColor = lampPick.value; draw(); };
    lampPick.onchange = () => renderDrawer();
  }
  const lampReset = Q('#lamp-col-reset');
  if (lampReset) lampReset.onclick = () => { push(); delete e.lampColor; renderDrawer(); draw(); };

  const sc = Q('#sc'); if (sc) { sc.onfocus = push; sc.oninput = () => { e.sec = Math.max(0, +sc.value || 0); draw(); }; }
  bindPins(e, d);
}

function renderDrawer() {
  ensureUnifiedDrawerUI();
  updateDrawerLabels();

  const sh = Q('#sh') || Q('#sheet');
  const body = Q('#sh-body') || sh;
  const propToggleBtn = Q('#prop-toggle');
  refreshShell();
  if (!sh) return;

  if (state.sim) {
    if (propToggleBtn) propToggleBtn.classList.remove('has-sel');
    const gen = state.els.find(a => a.id == state.genSel && (a.type === 'ic_generator3ph' || a.type === 'ic_switch3p0' || a.type === 'ic_switch3p'));
    sh.hidden = !gen;
    sh.classList.toggle('gen-float', !!gen);
    if (gen) {
      if (gen.type === 'ic_generator3ph') {
        const m = (state.genMode && state.genMode[gen.id]) || 'OFF';
        body.innerHTML = `<div class="gen-bar">` +
          `<button type="button" class="gb ${m === 'AUTO' ? 'act' : ''}" data-gm="AUTO">AUTO</button>` +
          `<button type="button" class="gb ${m === 'ON' ? 'act' : ''}" data-gm="ON">ON</button>` +
          `<button type="button" class="gb ${m === 'OFF' ? 'act' : ''}" data-gm="OFF">OFF</button>` +
          `</div>`;
      } else if (gen.type === 'ic_switch3p0') {
        const p = (state.multiPos && state.multiPos[gen.id]) ?? 0;
        body.innerHTML = `<div class="gen-bar">` +
          `<button type="button" class="gb ${p === 0 ? 'act' : ''}" data-sw3="0">I</button>` +
          `<button type="button" class="gb ${p === 1 ? 'act' : ''}" data-sw3="1">0</button>` +
          `<button type="button" class="gb ${p === 2 ? 'act' : ''}" data-sw3="2">II</button>` +
          `</div>`;
      } else {
        const p = (state.multiPos && state.multiPos[gen.id]) || 0;
        body.innerHTML = `<div class="gen-bar">` +
          `<button type="button" class="gb ${p === 0 ? 'act' : ''}" data-sw3="0">I</button>` +
          `<button type="button" class="gb ${p === 1 ? 'act' : ''}" data-sw3="1">II</button>` +
          `<button type="button" class="gb ${p === 2 ? 'act' : ''}" data-sw3="2">III</button>` +
          `</div>`;
      }
    }
    return;
  }

  sh.classList.remove('gen-float');
  applyDrawerSideLayout();
  const e = state.els.find(a => a.id == state.sel);
  const hasSelection = !!(e || state.selW >= 0);
  if (propToggleBtn) {
    propToggleBtn.classList.toggle('has-sel', hasSelection);
    propToggleBtn.classList.toggle('act', drawerOpen);
  }

  if (!drawerOpen && !drawerPinned) {
    sh.hidden = true;
    return;
  }
  sh.hidden = false;

  if (activeTab === 'lib') renderLibraryTabContent(body);
  else renderPropertiesTabContent(body);
}

function renderTagSearchBox() {
  const q = tagSearchQuery.trim().toLowerCase();
  let resHtml = '';
  if (q) {
    const matches = state.els.filter(item => {
      const tg = String(item.tag || '').toLowerCase();
      const nm = String(D[item.type]?.nm || '').toLowerCase();
      const pins = (D[item.type]?.t || []).map((_, i) => pinOf(item, i).toLowerCase()).join(' ');
      return tg.includes(q) || nm.includes(q) || `${tg}:${pins}`.includes(q) || `${tg}.${pins}`.includes(q);
    }).slice(0, 8);

    resHtml = `<div class="prop-search-res">` + (matches.length
      ? matches.map(m => {
          const disp = m.tag ? (m.tag.startsWith('-') ? m.tag : '-' + m.tag) : D[m.type]?.nm;
          return `<button type="button" class="prop-search-item" data-jump-id="${m.id}"><b>${esc(disp)}</b><small style="color:var(--muted)">${esc(D[m.type]?.nm || '')}</small></button>`;
        }).join('')
      : `<div style="font-size:11px;color:var(--muted);padding:4px">${UI_TXT('រកមិនឃើញ', 'Not found')} "${esc(tagSearchQuery)}"</div>`) + `</div>`;
  }
  return `<div class="prop-card">
    <div class="prop-search-wrap">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
      <input id="prop-tag-search" value="${esc(tagSearchQuery)}" placeholder="${esc(UI_TXT('ស្វែងរក Tag (ឧ. KM1, Q1, F1)...', 'Search Tag (e.g. KM1, Q1, F1)...'))}">
    </div>
    ${resHtml}
  </div>`;
}

function bindTagSearchBox() {
  const inp = Q('#prop-tag-search');
  if (inp) {
    inp.oninput = () => {
      const pos = inp.selectionStart;
      tagSearchQuery = inp.value;
      renderDrawer();
      const nextInp = Q('#prop-tag-search');
      if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
    };
  }
  document.querySelectorAll('[data-jump-id]').forEach(btn => {
    btn.onclick = () => {
      const id = Number(btn.dataset.jumpId);
      const target = state.els.find(x => x.id === id);
      if (!target) return;
      state.sel = id; state.selW = -1;
      const svg = Q('#cv'), r = svg.getBoundingClientRect();
      state.v.x = target.x * G - (r.width || 800) / state.v.k / 2;
      state.v.y = target.y * G - (r.height || 600) / state.v.k / 2;
      vib(8); renderDrawer(); draw();
    };
  });
}

function pinUI(e, d) {
  if (!d.pins || !(d.t || []).length) return '';
  const kind = IEC_KIND[e.type];
  const pick = kind
    ? `<div class="prop-field" style="margin-bottom:6px"><span>${UI_TXT('ស្តង់ដារ IEC', 'IEC Standard')}</span><select id="iec"><option value="">${UI_TXT('ជ្រើសរើសលេខជើង…', 'Select pin numbers…')}</option>${[1, 2, 3, 4].map(n => `<option value="${n}">${iecPins(kind, n).join(' / ')}</option>`).join('')}</select></div>`
    : '';
  const grid = `<div class="prop-grid2">` +
    d.t.map((_, i) => `<div class="prop-field"><span>${UI_TXT('ជើងទី', 'Pin')} ${i + 1}</span><input class="pin" data-i="${i}" value="${esc(pinOf(e, i))}" maxlength="4"></div>`).join('') +
    `</div>`;
  return pick + grid;
}

function bindPins(e, d) {
  document.querySelectorAll('#sh .pin, #sheet .pin').forEach(inp => {
    inp.onfocus = push;
    inp.oninput = () => { e.pins = e.pins || [...(d.pins || [])]; e.pins[+inp.dataset.i] = inp.value.slice(0, 4); draw(); };
  });
  const ie = Q('#iec');
  if (ie) ie.onchange = () => { const n = +ie.value; if (!n) return; push(); e.pins = iecPins(IEC_KIND[e.type], n); renderDrawer(); draw(); };
}

function panel(m) {
  const menuEl = Q('#menu'); if (menuEl) menuEl.hidden = m !== 'menu';
  const bd = Q('#bd'); if (bd) bd.hidden = m !== 'menu';
  if (m === 'lib') openUnifiedDrawer('lib', true);
  else if (m === 'prop') openUnifiedDrawer('prop', true);
  if (m === 'menu' && Q('#pn')) Q('#pn').textContent = state.proj;
}

function modal(t, h, f) { Q('#mt').textContent = t; Q('#mb').innerHTML = h; Q('#md').hidden = false; if (f) f(); }

function load(d) {
  if (!d || !Array.isArray(d.els) || !Array.isArray(d.wires)) throw new Error('bad json');
  const els = d.els.map(e => ({
    id: +e.id || 0, type: e.type in D ? e.type : 'lamp',
    x: Number(e.x) || 0, y: Number(e.y) || 0, r: ((+e.r | 0) % 4 + 4) % 4,
    tag: String(e.tag ?? '').slice(0, 8), sec: +e.sec || 0, locked: !!e.locked,
    ...(e.lampColor ? { lampColor: String(e.lampColor).slice(0, 20) } : {}),
    ...(e.rating ? { rating: String(e.rating).slice(0, 12) } : {}),
    ...(e.curve ? { curve: String(e.curve).slice(0, 16) } : {}),
    ...(e.text !== undefined ? { text: String(e.text).slice(0, 80) } : {}),
    ...(e.fontFamily ? { fontFamily: String(e.fontFamily).slice(0, 60) } : {}),
    ...(e.fontColor ? { fontColor: String(e.fontColor).slice(0, 20) } : {}),
    ...(e.fontSize !== undefined ? { fontSize: Math.min(120, Math.max(0, Number(e.fontSize))) } : {}),
    ...(Array.isArray(e.pins) ? { pins: e.pins.slice(0, 6).map(x => String(x).slice(0, 4)) } : {})
  }));
  const wires = d.wires.map(w => w.map(x => Number(x) || 0)).filter(w => w.length === 4 && (w[0] !== w[2] || w[1] !== w[3]));
  if (state.sim) run();
  push();
  if (d.sheet && typeof d.sheet === 'object') state.sheet = { ...ensureSheet(), ...d.sheet };
  window.__simuSheet = ensureSheet();
  state.els = els; state.wires = wires; state.nid = Math.max(0, ...els.map(e => e.id)) + 1;
  state.sel = null; state.selW = -1; state.tapWireStart = null; renderDrawer(); fitScreen();
}

function loadExample(key) {
  if (state.sim) run();
  push();
  EXAMPLES[key].build();
  state.proj = EXAMPLES[key].name; state.fileHandle = null;
  state.sel = null; state.selW = -1; state.tapWireStart = null; renderDrawer(); fitScreen();
}

const MCC_PICKER_OPTS = {
  types: [{ description: 'Motor Control Center Circuit (*.mcc)', accept: { 'application/x-mcc': ['.mcc'], 'application/json': ['.mcc'] } }],
  excludeAcceptAllOption: false
};

function sanitizeFileName(name) {
  const clean = (name || 'project').replace(/[\\/:*?"<>|]/g, '_').trim();
  return clean.toLowerCase().endsWith('.mcc') ? clean : clean + '.mcc';
}

async function saveMccToDisk(forceSaveAs = false) {
  closeMenuOnly();
  const data = encodeMcc(ser());
  if (window.showSaveFilePicker) {
    try {
      let handle = !forceSaveAs ? state.fileHandle : null;
      if (!handle) {
        handle = await window.showSaveFilePicker({ ...MCC_PICKER_OPTS, suggestedName: sanitizeFileName(state.proj) });
        state.fileHandle = handle;
      }
      const writable = await handle.createWritable();
      await writable.write(data);
      await writable.close();
      state.proj = handle.name.replace(/\.mcc$/i, '');
      state.savedAt = new Date();
      LS.set('rly:' + state.proj, ser());
      vib(12); refreshShell(); notify('✓ ' + handle.name, 'ok');
      return;
    } catch (err) { if (err.name === 'AbortError') return; }
  }
  const fileName = sanitizeFileName(state.proj);
  const blob = new Blob([data], { type: 'application/x-mcc;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  state.savedAt = new Date(); LS.set('rly:' + state.proj, ser());
  vib(12); refreshShell(); notify('✓ ' + fileName, 'ok');
}

function readMccText(text, fileName) {
  const parsed = decodeMcc(text);
  load(parsed);
  state.proj = (fileName ? fileName.replace(/\.mcc$/i, '') : '') || parsed.name || UI_TXT('គម្រោង MCC', 'MCC Project');
  state.savedAt = new Date();
  vib(12); refreshShell(); notify('✓ ' + (fileName || state.proj + '.mcc'), 'ok');
}

async function openMccFromDisk() {
  closeMenuOnly();
  if (window.showOpenFilePicker) {
    try {
      const [handle] = await window.showOpenFilePicker({ ...MCC_PICKER_OPTS, multiple: false });
      if (!handle) return;
      const file = await handle.getFile();
      const text = await file.text();
      state.fileHandle = handle;
      readMccText(text, file.name);
      return;
    } catch (err) { if (err.name === 'AbortError') return; }
  }
  const inp = Q('#mcc-input');
  if (inp) { inp.value = ''; inp.click(); }
}

const A = {
  menu: () => panel('menu'),
  lib: () => {
    if (state.sim) { notify(UI_TXT('⚠ បញ្ឈប់ Simulation ជាមុនសិន', '⚠ Stop simulation first'), 'warn'); return; }
    toggleUnifiedDrawer('lib');
  },
  run, undo, redo,
  zin: () => zoomC(1.25), zout: () => zoomC(0.8), fit: fitScreen,
  close: () => { closeMenuOnly(); drawerOpen = false; renderDrawer(); },
  mclose: () => Q('#md').hidden = true,
  license: () => openLicenseDialog(''),
  capture() {
    if (!requirePro(UI_TXT('នាំចេញ PDF / PNG / JPG', 'Export PDF / PNG / JPG'), openLicenseDialog)) return;
    closeMenuOnly();
    modal(UI_TXT('នាំចេញឯកសារ PDF (HD) / PNG / JPG', 'Export HD PDF / PNG / JPG'), exportUI(), () => {
      bindExportUI(fmt => { A.mclose(); notify(`✓ ${fmt}...`, 'ok'); });
    });
  },
  exportpdf: () => { if (requirePro('PDF (HD)', openLicenseDialog)) exportPDF(); },
  exportpng: () => { if (requirePro('PNG', openLicenseDialog)) exportPNG(); },
  exportjpg: () => { if (requirePro('JPG', openLicenseDialog)) exportJPG(); },
  fullscr() { A.mclose(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); },
  fit2() { A.mclose(); fitScreen(); },
  openfile: () => openMccFromDisk(),
  savefile() { saveToWorkspace(state.proj, ser()); refreshShell(); notify('✓ ' + state.proj, 'ok'); },
  savefileas: () => A.saveas(),
  text: () => { if (!state.sim) place('txt', UI_TXT('ចំណាំ', 'Note')); },
  addtext: () => { if (!state.sim) place('txt', UI_TXT('ចំណាំ', 'Note')); },
  copy() {
    const e = state.els.find(a => a.id == state.sel);
    if (!e) { notify(UI_TXT('សូមជ្រើសរើសឧបករណ៍ជាមុនសិន', 'Select a component first'), 'warn'); return; }
    state.clip = JSON.parse(JSON.stringify(e));
    vib(10); notify('✓ ' + (e.tag || D[e.type]?.nm || ''), 'ok');
  },
  paste() {
    if (state.sim) { notify(UI_TXT('⚠ បញ្ឈប់ Simulation ជាមុនសិន', '⚠ Stop simulation first'), 'warn'); return; }
    if (!state.clip) { notify(UI_TXT('មិនទាន់មានទិន្នន័យចម្លងទេ', 'Clipboard empty'), 'warn'); return; }
    const lic = getLicenseStatus();
    if (!lic.isPro && state.els.length >= FREE_MAX_ELS) { openLicenseDialog(UI_TXT(`លើសពី ${FREE_MAX_ELS} គ្រឿង`, `Exceeds ${FREE_MAX_ELS} items`)); return; }
    push();
    const svg = Q('#cv'), r = svg.getBoundingClientRect();
    const cx = Math.round((state.v.x + (r.width || 800) / state.v.k / 2) / G);
    const cy = Math.round((state.v.y + (r.height || 600) / state.v.k / 2) / G);
    const c = { ...JSON.parse(JSON.stringify(state.clip)), id: state.nid, x: cx, y: cy, locked: false };
    const cd = D[c.type];
    if (cd && cd.pre !== undefined) {
      const parsed = splitIecTag(c.tag);
      const basePre = parsed.prefix || cd.pre;
      c.tag = (basePre + nextIecNum(basePre, -1)).slice(0, 8);
    }
    state.els.push(c); state.sel = state.nid++; state.selW = -1;
    vib(10); renderDrawer(); draw(); notify('✓ ' + (c.tag ? '-' + c.tag : ''), 'ok');
  },
  delany() {
    if (state.sim) { notify(UI_TXT('⚠ បញ្ឈប់ Simulation ជាមុនសិន', '⚠ Stop simulation first'), 'warn'); return; }
    if (state.sel != null) A.del();
    else if (state.selW >= 0) A.delw();
    else notify(UI_TXT('សូមជ្រើសរើសឧបករណ៍ ឬខ្សែភ្លើង', 'Select a component or wire'), 'warn');
  },
  rot() {
    if (state.sim) { notify(UI_TXT('⚠ បញ្ឈប់ Simulation ជាមុនសិន', '⚠ Stop simulation first'), 'warn'); return; }
    const e = state.els.find(a => a.id == state.sel);
    if (!e) { notify(UI_TXT('សូមជ្រើសរើសឧបករណ៍', 'Select a component'), 'warn'); return; }
    if (e.locked) { notify(UI_TXT('🔒 ឧបករណ៍ជាប់សោរ', 'Component locked'), 'warn'); return; }
    if (D[e.type]?.isText) { push(); e.r = (e.r + 1) % 4; vib(10); renderDrawer(); draw(); return; }
    const mv = startMove(state.wires, e, state.els, tp), r0 = e.r;
    e.r = (r0 + 1) % 4;
    const cand = planMove(mv, e, e.x, e.y, state.els, tp);
    e.r = r0;
    if (!cand) { notify(UI_TXT('មិនអាចបង្វិលនៅទីនេះបានទេ', 'Cannot rotate here'), 'warn'); return; }
    push(); e.r = (r0 + 1) % 4; state.wires = cand; state.selW = -1;
    vib(10); renderDrawer(); draw();
  },
  lock() {
    const e = state.els.find(a => a.id == state.sel);
    if (!e) { notify(UI_TXT('សូមជ្រើសរើសឧបករណ៍', 'Select a component'), 'warn'); return; }
    push(); e.locked = !e.locked; vib(10);
    notify(e.locked ? UI_TXT('🔒 បានចាក់សោរ', 'Locked') : UI_TXT('🔓 បានដោះសោរ', 'Unlocked'), e.locked ? 'warn' : 'ok');
    renderDrawer(); draw();
  },
  grid() {
    const order = ['lines', 'dots', 'none'];
    const idx = order.indexOf(state.opt.grid || 'lines');
    state.opt.grid = order[(idx + 1) % order.length];
    saveSettings({ rebuild: () => {} }); applySettings(); refreshShell();
  },
  tgrid() { A.grid(); },
  snap() {
    state.opt.snap = state.opt.snap === false ? true : false;
    saveSettings({ rebuild: () => {} }); refreshShell();
    notify('Snap: ' + (state.opt.snap ? 'ON' : 'OFF'));
  },
  hidetags() {
    state.opt.hideTags = !state.opt.hideTags;
    document.body.classList.toggle('hide-tags', !!state.opt.hideTags);
    saveSettings({ rebuild: () => {} }); refreshShell();
  },
  theme() { toggleTheme(); },
  lang() { toggleLang(); },
  keys() { closeMenuOnly(); modal(UI_TXT('ផ្លូវកាត់ក្តារចុច', 'Keyboard Shortcuts'), keysHelp()); },
  dup() {
    const e = state.els.find(a => a.id == state.sel); if (!e) return;
    push();
    const c = { ...e, pins: e.pins && [...e.pins], id: state.nid, x: e.x + 1, y: e.y + 1, locked: false };
    const cd = D[c.type];
    if (cd && cd.pre !== undefined) {
      const parsed = splitIecTag(c.tag);
      const basePre = parsed.prefix || cd.pre;
      c.tag = (basePre + nextIecNum(basePre, -1)).slice(0, 8);
    }
    state.els.push(c); state.sel = state.nid++; renderDrawer(); draw();
  },
  front: () => reorder(true), back: () => reorder(false),
  wiremode() { if (state.sim) return; setWireMode(!state.wireMode); },
  del() {
    if (state.selW >= 0 && state.sel == null) { A.delw(); return; }
    const e = state.els.find(a => a.id == state.sel); if (!e) return;
    if (e.locked) { notify(UI_TXT('🔒 ឧបករណ៍ជាប់សោរ', 'Component locked'), 'warn'); return; }
    push();
    const ePts = tp(e), tk = termKeys(), delWireIdx = new Set();
    ePts.forEach(([px, py]) => {
      const endWires = [];
      state.wires.forEach((w, idx) => { if ((w[0] == px && w[1] == py) || (w[2] == px && w[3] == py)) endWires.push([idx, w]); });
      if (!endWires.length) return;
      if (endWires.length === 2) {
        const [[, w1], [, w2]] = endWires;
        if ((w1[1] === w1[3] && w2[1] === w2[3]) || (w1[0] === w1[2] && w2[0] === w2[2])) return;
      }
      endWires.forEach(([idx]) => chainOf(state.wires, tk, idx).forEach(ci => delWireIdx.add(ci)));
    });
    state.wires = state.wires.filter((_, idx) => !delWireIdx.has(idx));
    state.els = state.els.filter(x => x.id != state.sel);
    state.sel = null; state.selW = -1; state.tapWireStart = null;
    renderDrawer(); draw();
  },
  delw() { push(); const set = new Set(chainOf(state.wires, termKeys(), state.selW)); state.wires = state.wires.filter((_, j) => !set.has(j)); state.selW = -1; renderDrawer(); draw(); },
  exm() {
    closeMenuOnly();
    const html = Object.entries(EXAMPLES).map(([k, ex]) => `
      <div style="border:1px solid var(--grid);border-radius:8px;padding:10px;margin-bottom:8px;background:var(--bg)">
        <div style="font-weight:700;color:var(--accent);margin-bottom:4px">${ex.name}</div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px">${ex.desc}</div>
        <button class="b pri" data-ex="${k}">${UI_TXT('បើកសៀគ្វីនេះ', 'Open Circuit')}</button>
      </div>`).join('');
    modal(UI_TXT('★ សៀគ្វីឧទាហរណ៍', 'Example Circuits'), html);
  },
  newp() { closeMenuOnly(); push(); state.els = []; state.wires = []; state.nid = 1; state.proj = UI_TXT('គម្រោងថ្មី', 'New Project'); state.fileHandle = null; state.sel = null; state.selW = -1; state.tapWireStart = null; renderDrawer(); draw(); refreshShell(); },
  save() { A.savefile(); },
  saveas() { closeMenuOnly(); modal(UI_TXT('រក្សាទុកជាឈ្មោះថ្មី (.mcc)', 'Save As (.mcc)'), `<div class="row"><input id="nm" style="flex:1" value="${esc(state.proj)}"><button class="b pri" data-a="doas">${UI_TXT('រក្សាទុក', 'Save')}</button></div>`); },
  doas() { const n = Q('#nm').value.trim(); if (n) { state.proj = n; A.mclose(); saveMccToDisk(true); } },
  ws() {
    closeMenuOnly();
    openWorkspaceUI({
      saveCurrent(name) { saveToWorkspace(name, ser()); refreshShell(); notify('✓ ' + name, 'ok'); },
      createNew(name) {
        push(); state.els = []; state.wires = []; state.nid = 1; state.proj = name || UI_TXT('គម្រោងថ្មី', 'New Project'); state.fileHandle = null;
        state.sel = null; state.selW = -1; state.tapWireStart = null;
        saveToWorkspace(state.proj, ser()); renderDrawer(); draw(); refreshShell();
      },
      importFile() { openMccFromDisk(); },
      openProject(dataObj, name) { load(dataObj); state.proj = name || dataObj.name || 'MCC'; state.fileHandle = null; refreshShell(); notify('✓ ' + state.proj, 'ok'); },
      openExample(exKey) { loadExample(exKey); },
      onChanged() { refreshShell(); }
    });
  },
  more() { modal(UI_TXT('ផ្សេងៗ / JSON', 'More / JSON'), `<div class="row"><button class="b pri" data-a="openfile">📂 ${UI_TXT('បើក .mcc', 'Open .mcc')}</button><button class="b pri" data-a="savefileas">💾 ${UI_TXT('រក្សាទុក .mcc', 'Save .mcc')}</button><button class="b" data-a="capture">📷 ${UI_TXT('នាំចេញ', 'Export')}</button><button class="b" data-a="fullscr">⛶ ${UI_TXT('ពេញអេក្រង់', 'Fullscreen')}</button><button class="b" data-a="fit2">⊡ ${UI_TXT('សមនឹងខ្លឹមសារ', 'Fit Content')}</button></div><div class="row"><button class="b del" data-a="newp">${UI_TXT('លុបទាំងអស់', 'Clear All')}</button></div><textarea id="ta">${ser()}</textarea><div class="row"><button class="b pri" data-a="imp">${UI_TXT('នាំចូល', 'Import')}</button></div>`); },
  imp() { try { load(decodeMcc(Q('#ta').value)); A.mclose(); } catch (_) { notify(UI_TXT('ទិន្នន័យមិនត្រឹមត្រូវ', 'Invalid data'), 'warn'); } },
  about() {
    panel();
    const en = isEn();
    const rowSt = 'display:flex;align-items:center;gap:12px;padding:11px 10px;border-bottom:1px solid var(--grid);text-decoration:none;color:var(--ink);cursor:pointer;background:transparent;border-left:none;border-right:none;border-top:none;width:100%;text-align:left;font-family:inherit';
    const icoSt = 'width:22px;height:22px;stroke:var(--accent);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0';

    const T = en ? {
      title: 'About', ver: 'Version 2.0.0',
      desc: 'Build and simulate industrial electrical control panels and motor starter circuits according to IEC standards.',
      platforms: '📱 Android  •  🍎 iOS  •  💻 Windows / Web',
      emailLbl: 'Contact Us (Email)', phoneLbl: 'Contact Us (Phone / Telegram)',
      reportLbl: 'Report a Problem', reportSub: 'Send a bug report or feature request',
      privacyLbl: 'Privacy Policy', termsLbl: 'Terms of Use',
      simWarnTitle: 'It is only a simulation',
      simWarnSub: 'This application is intended for educational, training, and circuit design purposes only.',
      copy: '© 2026 SimuMCC V2 • Developed by Kimsan', back: '← Back',
      privTitle: 'Privacy Policy',
      privBody: `<p><b>1. Local Data Storage:</b><br>All circuit projects (.mcc) and settings are stored locally on your device (Offline Local Storage). Your circuit designs are never uploaded to external servers.</p>
                 <p style="margin-top:8px"><b>2. Personal Information:</b><br>This application does not require account registration and does not collect personal user data.</p>
                 <p style="margin-top:8px"><b>3. Contact:</b><br>If you have any questions regarding privacy, please contact <b>kimsan710.c506x@hotmail.com</b> or <b>+855 93 737 710</b>.</p>`,
      termTitle: 'Terms of Use',
      termBody: `<p><b>1. Purpose of Use:</b><br><b>SimuMCC</b> is designed as an educational and engineering tool for learning, teaching, and designing electrical control circuits.</p>
                 <p style="margin-top:8px"><b>2. Safety Disclaimer:</b><br>Simulation results do not replace real-world electrical safety inspections on site. All physical panel installations must strictly follow national electrical codes and safety regulations.</p>`,
      repTitle: 'Report a Problem', repSub2: 'Please describe the issue you encountered or suggest a new feature:',
      repPh: 'Write details here...', repSend: '✉ Send via Email', repDefMsg: 'Report a problem in SimuMCC'
    } : {
      title: 'អំពីកម្មវិធី', ver: 'ជំនាន់ទី 2.0.0',
      desc: 'កម្មវិធីគូរប្លង់ និងក្លែងធ្វើសៀគ្វីបញ្ជាម៉ូទ័រឧស្សាហកម្ម តាមស្តង់ដារអន្តរជាតិ IEC ជាភាសាខ្មែរ។',
      platforms: '📱 Android  •  🍎 iOS  •  💻 Windows / Web',
      emailLbl: 'ទំនាក់ទំនងតាមអ៊ីមែល', phoneLbl: 'លេខទូរស័ព្ទទំនាក់ទំនង / Telegram',
      reportLbl: 'រាយការណ៍បញ្ហា', reportSub: 'ផ្ញើរបាយការណ៍កំហុស ឬសំណូមពរបន្ថែមមុខងារ',
      privacyLbl: 'គោលការណ៍ឯកជនភាព', termsLbl: 'លក្ខខណ្ឌប្រើប្រាស់',
      simWarnTitle: 'សម្រាប់តែការក្លែងធ្វើសាកល្បងប៉ុណ្ណោះ',
      simWarnSub: 'កម្មវិធីនេះប្រើប្រាស់សម្រាប់ជាជំនួយក្នុងការសិក្សា និងរចនាប្លង់សៀគ្វីអគ្គិសនីប៉ុណ្ណោះ។',
      copy: '© 2026 SimuMCC V2 • អភិវឌ្ឍដោយ គឹមសាន (Kimsan)', back: '← ត្រឡប់ក្រោយ',
      privTitle: 'គោលការណ៍ឯកជនភាព',
      privBody: `<p><b>១. ការរក្សាទុកទិន្នន័យ (Local Storage)៖</b><br>រាល់គម្រោងសៀគ្វី (.mcc) និងការកំណត់ទាំងអស់ត្រូវបានរក្សាទុកនៅលើឧបករណ៍របស់អ្នកផ្ទាល់ (Offline) ដោយគ្មានការបញ្ជូនទិន្នន័យសៀគ្វីរបស់អ្នកទៅកាន់ Server ខាងក្រៅឡើយ។</p>
                 <p style="margin-top:8px"><b>២. ព័ត៌មានផ្ទាល់ខ្លួន៖</b><br>កម្មវិធីមិនទាមទារការចុះឈ្មោះគណនី ឬប្រមូលទិន្នន័យផ្ទាល់ខ្លួនរបស់អ្នកប្រើប្រាស់ទេ។</p>
                 <p style="margin-top:8px"><b>៣. ទំនាក់ទំនង៖</b><br>ប្រសិនបើមានសំណួរអំពីគោលការណ៍ឯកជនភាព សូមទាក់ទងមកកាន់ <b>kimsan710.c506x@hotmail.com</b> ឬ <b>+855 93 737 710</b>។</p>`,
      termTitle: 'លក្ខខណ្ឌប្រើប្រាស់',
      termBody: `<p><b>១. គោលបំណងប្រើប្រាស់៖</b><br>កម្មវិធី <b>SimuMCC</b> ត្រូវបានបង្កើតឡើងសម្រាប់ជាជំនួយក្នុងការសិក្សា ការបង្រៀន និងការគូរប្លង់សៀគ្វីបញ្ជាអគ្គិសនី។</p>
                 <p style="margin-top:8px"><b>២. ការទទួលខុសត្រូវសុវត្ថិភាព៖</b><br>លទ្ធផលនៃការក្លែងធ្វើ (Simulation) មិនអាចជំនួសការត្រួតពិនិត្យសុវត្ថិភាពអគ្គិសនីជាក់ស្តែងនៅការដ្ឋានបានទេ។ រាល់ការតម្លើងទូភ្លើងពិតប្រាកដ ត្រូវអនុវត្តតាមបទដ្ឋានបច្ចេកទេស និងសុវត្ថិភាពអគ្គិសនីយ៉ាងតឹងរ៉ឹង។</p>`,
      repTitle: 'រាយការណ៍បញ្ហា', repSub2: 'សូមពិពណ៌នាអំពីបញ្ហាដែលអ្នកបានជួបប្រទះ ឬមុខងារដែលចង់ស្នើបន្ថែម៖',
      repPh: 'សរសេរព័ត៌មានលម្អិតនៅទីនេះ...', repSend: '✉ ផ្ញើទៅកាន់អ៊ីមែល', repDefMsg: 'រាយការណ៍បញ្ហាក្នុងកម្មវិធី SimuMCC'
    };

    const showMainAbout = () => {
      modal(
        T.title,
        `<div style="text-align:center;padding:6px 4px 14px;border-bottom:1px solid var(--grid)">
          <div style="width:54px;height:54px;margin:0 auto 10px;border-radius:14px;background:linear-gradient(135deg,#0284c7,#0d9488);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(2,132,199,.35)">
            <svg viewBox="0 0 24 24" style="width:30px;height:30px;stroke:#fff;fill:none;stroke-width:2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          </div>
          <div style="font-size:19px;font-weight:700;color:var(--ink)">SimuMCC V2</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">${T.ver}</div>
          <div style="font-size:13px;color:var(--ink);margin-top:8px;line-height:1.6">${T.desc}</div>
          <div style="margin-top:8px;font-size:11px;color:var(--muted)">${T.platforms}</div>
        </div>

        <div style="display:flex;flex-direction:column">
          <a href="mailto:kimsan710.c506x@hotmail.com?subject=SimuMCC%20-%20Contact" style="${rowSt}">
            <svg viewBox="0 0 24 24" style="${icoSt}"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
            <div style="flex:1;min-width:0">
              <div style="font-size:13px;font-weight:700">${T.emailLbl}</div>
              <div style="font-size:12px;color:var(--accent);word-break:break-all">kimsan710.c506x@hotmail.com</div>
            </div>
          </a>

          <a href="tel:+85593737710" style="${rowSt}">
            <svg viewBox="0 0 24 24" style="${icoSt}"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <div style="flex:1">
              <div style="font-size:13px;font-weight:700">${T.phoneLbl}</div>
              <div style="font-size:12px;color:var(--accent)">+855 93 737 710</div>
            </div>
          </a>

          <button type="button" id="ab-report" style="${rowSt}">
            <svg viewBox="0 0 24 24" style="${icoSt}"><path d="M8 2l1.88 1.88M14.12 3.88L16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z"/><path d="M12 20v-9M6.53 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M20.97 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>
            <div style="flex:1">
              <div style="font-size:13px;font-weight:700">${T.reportLbl}</div>
              <div style="font-size:11px;color:var(--muted)">${T.reportSub}</div>
            </div>
            <span style="color:var(--muted);font-size:14px">›</span>
          </button>

          <button type="button" id="ab-privacy" style="${rowSt}">
            <svg viewBox="0 0 24 24" style="${icoSt}"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4M12 16h.01"/></svg>
            <div style="flex:1;font-size:13px;font-weight:700">${T.privacyLbl}</div>
            <span style="color:var(--muted);font-size:14px">›</span>
          </button>

          <button type="button" id="ab-terms" style="${rowSt}">
            <svg viewBox="0 0 24 24" style="${icoSt}"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>
            <div style="flex:1;font-size:13px;font-weight:700">${T.termsLbl}</div>
            <span style="color:var(--muted);font-size:14px">›</span>
          </button>

          <div style="display:flex;align-items:center;gap:12px;padding:11px 10px;color:#f59e0b">
            <svg viewBox="0 0 24 24" style="width:22px;height:22px;stroke:#f59e0b;fill:none;stroke-width:2;flex-shrink:0"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <div style="font-size:12px;line-height:1.45">
              <b>${T.simWarnTitle}</b><br>
              <span style="color:var(--muted)">${T.simWarnSub}</span>
            </div>
          </div>
        </div>

        <div style="text-align:center;font-size:11px;color:var(--muted);margin-top:8px">
          ${T.copy}
        </div>`,
        () => {
          Q('#ab-privacy').onclick = () => {
            modal(
              T.privTitle,
              `<div style="font-size:13px;line-height:1.65;color:var(--ink)">
                ${T.privBody}
                <div class="row" style="margin-top:12px"><button type="button" class="b pri" id="ab-back">${T.back}</button></div>
              </div>`,
              () => { Q('#ab-back').onclick = showMainAbout; }
            );
          };

          Q('#ab-terms').onclick = () => {
            modal(
              T.termTitle,
              `<div style="font-size:13px;line-height:1.65;color:var(--ink)">
                ${T.termBody}
                <div class="row" style="margin-top:12px"><button type="button" class="b pri" id="ab-back2">${T.back}</button></div>
              </div>`,
              () => { Q('#ab-back2').onclick = showMainAbout; }
            );
          };

          Q('#ab-report').onclick = () => {
            modal(
              T.repTitle,
              `<div style="font-size:13px;line-height:1.6">
                <p style="margin-bottom:8px;color:var(--muted)">${T.repSub2}</p>
                <textarea id="rep-txt" placeholder="${T.repPh}" style="min-height:95px"></textarea>
                <div class="row" style="justify-content:space-between;margin-top:10px">
                  <button type="button" class="b" id="ab-back3">${T.back}</button>
                  <button type="button" class="b pri" id="rep-send">${T.repSend}</button>
                </div>
              </div>`,
              () => {
                Q('#ab-back3').onclick = showMainAbout;
                Q('#rep-send').onclick = () => {
                  const msg = Q('#rep-txt').value.trim() || T.repDefMsg;
                  window.open(`mailto:kimsan710.c506x@hotmail.com?subject=SimuMCC%20Bug%20Report&body=${encodeURIComponent(msg)}`);
                  A.mclose();
                };
              }
            );
          };
        }
      );
    };

    showMainAbout();
  },
  set() { closeMenuOnly(); modal(UI_TXT('ការកំណត់', 'Settings'), settingsUI(), bindSettings); },
  pagesize() {
    if (!requirePro(UI_TXT('ស៊ុមក្រដាសប្លង់ ISO 5457', 'ISO 5457 Sheet'), openLicenseDialog)) return;
    closeMenuOnly();
    modal(UI_TXT('ទំហំក្រដាសប្លង់ (Sheet ISO 5457)', 'Page / Sheet Size (ISO 5457)'), sheetSettingsUI(), () => {
      bindSheetSettings(shouldFit => {
        window.__simuSheet = ensureSheet();
        if (shouldFit) fitScreen(); else draw();
        refreshShell();
      });
    });
  }
};

function zoomAt(cx, cy, f) {
  const svg = Q('#cv'), r = svg.getBoundingClientRect();
  const curK = (Number.isFinite(state.v.k) && state.v.k > 0) ? state.v.k : 0.8;
  const curX = Number.isFinite(state.v.x) ? state.v.x : -40;
  const curY = Number.isFinite(state.v.y) ? state.v.y : -40;
  const k = Math.min(5.0, Math.max(0.1, curK * f));
  const wx = curX + (cx - r.left) / curK, wy = curY + (cy - r.top) / curK;
  state.v.k = k; state.v.x = wx - (cx - r.left) / k; state.v.y = wy - (cy - r.top) / k;
  refreshShell();
}
function zoomC(f) { const r = Q('#cv').getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, f); draw(); }

window.addEventListener('DOMContentLoaded', () => {
  const svg = Q('#cv');
  const getK = () => (Number.isFinite(state.v.k) && state.v.k > 0) ? state.v.k : 0.8;
  const pos = ev => {
    const r = svg.getBoundingClientRect();
    const k = getK();
    const vx = Number.isFinite(state.v.x) ? state.v.x : -40;
    const vy = Number.isFinite(state.v.y) ? state.v.y : -40;
    return [vx + (ev.clientX - r.left) / k, vy + (ev.clientY - r.top) / k];
  };
  const snapAt = (px, py) => {
    if (state.opt.snap === false) return null;
    const R = Math.min(34, Math.max(16, 24 / getK()));
    let best = null, bd = R;
    state.els.forEach(e => tp(e).forEach(([a, b]) => { const d = Math.hypot(px - a * G, py - b * G); if (d < bd) { bd = d; best = [a, b]; } }));
    state.wires.forEach(([x1, y1, x2, y2]) => [[x1, y1], [x2, y2]].forEach(([a, b]) => { const d = Math.hypot(px - a * G, py - b * G); if (d < bd) { bd = d; best = [a, b]; } }));
    return best;
  };
  const snap = (px, py) => snapAt(px, py) || [Math.round(px / G), Math.round(py / G)];

  const R0 = () => Math.min(26, Math.max(14, 20 / getK()));
  const termHit = (px, py) => { let best = null, bd = R0(); [...state.els].reverse().forEach(e => tp(e).forEach(p => { const d = Math.hypot(px - p[0] * G, py - p[1] * G); if (d < bd) { bd = d; best = { p, e }; } })); return best; };
  const nodeAt = (px, py) => { let best = null, bd = R0(); state.wires.forEach(w => [[w[0], w[1]], [w[2], w[3]]].forEach(p => { const d = Math.hypot(px - p[0] * G, py - p[1] * G); if (d < bd) { bd = d; best = p; } })); return best; };

  const isConn = p => {
    const endWires = state.wires.filter(w => (w[0] == p[0] && w[1] == p[1]) || (w[2] == p[0] && w[3] == p[1]));
    if (!endWires.length) return false;
    if (endWires.length === 2) {
      const [w1, w2] = endWires;
      const straight = (w1[1] === w1[3] && w2[1] === w2[3]) || (w1[0] === w1[2] && w2[0] === w2[2]);
      if (straight) {
        const otherKeys = endWires.map(w => (w[0] == p[0] && w[1] == p[1]) ? (w[2] + ',' + w[3]) : (w[0] + ',' + w[1]));
        const allOtherTerms = new Set(state.els.flatMap(tp).map(q => q[0] + ',' + q[1]));
        allOtherTerms.delete(p[0] + ',' + p[1]);
        if (otherKeys.every(ok => allOtherTerms.has(ok))) return false;
      }
    }
    return true;
  };
  const elHasWire = e => tp(e).some(p => isConn(p));

  const moveEl = (md, e, nx, ny) => {
    if (D[e.type]?.isText || !elHasWire(e)) { e.x = nx; e.y = ny; return; }
    if (!md.mv) md.mv = startMove(state.wires, e, state.els, tp);
    const cand = planMove(md.mv, e, nx, ny, state.els, tp);
    if (cand) state.wires = cand;
    else {
      const oldT = tp(e).map(p => [...p]);
      e.x = nx; e.y = ny;
      state.wires = cleanWires(rerouteMoved(state.wires, oldT, tp(e), occupied(state.els.flatMap(tp), state.wires), termKeys()));
    }
  };
  const segMode = (i, px, py) => ({ k: 'seg', i, g0: [Math.round(px / G), Math.round(py / G)], snap: null, pushed: 0 });
  const allTerms = () => state.els.flatMap(tp);

  const pointAt = (px, py) => {
    const k = getK();
    let best = null, bd = Math.min(38, Math.max(18, 28 / k));
    state.els.forEach(e => tp(e).forEach(p => { const d = Math.hypot(px - p[0] * G, py - p[1] * G); if (d < bd) { bd = d; best = p; } }));
    state.wires.forEach(w => [[w[0], w[1]], [w[2], w[3]]].forEach(p => { const d = Math.hypot(px - p[0] * G, py - p[1] * G); if (d < bd) { bd = d; best = p; } }));
    if (best) return best;
    const wi = state.wires.findIndex(w => dseg(px, py, w) < 14 / k + 5);
    if (wi >= 0) {
      const gx = Math.round(px / G), gy = Math.round(py / G), w = state.wires[wi];
      if ((w[1] == w[3] && gy == w[1] && gx > Math.min(w[0], w[2]) && gx < Math.max(w[0], w[2])) || (w[0] == w[2] && gx == w[0] && gy > Math.min(w[1], w[3]) && gy < Math.max(w[1], w[3]))) return [gx, gy];
    }
    return null;
  };
  const wmPoint = (p, isEnd) => {
    const last = state.wp[state.wp.length - 1];
    if (p[0] == last[0] && p[1] == last[1]) { state.wp.length > 1 ? state.wp.pop() : (state.wp = null); wmHint(); return; }
    if (isEnd) { push(); addPolyline([...state.wp, p], state.smartOrtho !== false); state.wp = null; vib(8); wmHint(); }
    else { state.wp.push(p); wmHint(); }
  };
  const wmMove = (ev, px, py) => {
    const m = state.mode;
    if (!m.down && Math.hypot(ev.clientX - m.x, ev.clientY - m.y) > 8) m.panning = true;
    if (m.panning) { state.v.x = m.ox - (ev.clientX - m.x) / state.v.k; state.v.y = m.oy - (ev.clientY - m.y) / state.v.k; }
    else state.wcur = pointAt(px, py) || [Math.round(px / G), Math.round(py / G)];
  };
  const wmUp = ev => {
    const m = state.mode; if (m.panning) return;
    const [px, py] = pos(ev), hit = pointAt(px, py), up = hit || [Math.round(px / G), Math.round(py / G)];
    const moved = Math.hypot(ev.clientX - m.x, ev.clientY - m.y) > 8;
    state.wcur = null;
    if (!state.wp) {
      if (!m.down) return;
      state.wp = [m.down];
      if (moved && up + '' != m.down + '') wmPoint(up, !!hit); else wmHint();
    } else wmPoint(up, !!hit);
  };

  const propToggleBtn = Q('#prop-toggle'), propPinBtn = Q('#prop-pin'), propCloseBtn = Q('#prop-close');
  if (propToggleBtn) propToggleBtn.onclick = () => { propToggleBtn.blur(); toggleUnifiedDrawer(); };
  if (propPinBtn) propPinBtn.onclick = () => { propPinBtn.blur(); drawerPinned = !drawerPinned; propPinBtn.classList.toggle('act', drawerPinned); if (drawerPinned) drawerOpen = true; renderDrawer(); };
  if (propCloseBtn) propCloseBtn.onclick = () => { propCloseBtn.blur(); drawerOpen = false; drawerPinned = false; if (propPinBtn) propPinBtn.classList.remove('act'); renderDrawer(); };

  window.addEventListener('resize', () => {
    if (!Q('#sheet')?.classList.contains('gen-float')) applyDrawerSideLayout();
  });

  ['#tb', '#statusbar'].forEach(sel => {
    const bar = Q(sel); if (!bar) return;
    bar.addEventListener('wheel', ev => {
      if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX) && bar.scrollWidth > bar.clientWidth) { ev.preventDefault(); bar.scrollLeft += ev.deltaY; }
    }, { passive: false });
  });

  svg.onwheel = ev => { ev.preventDefault(); zoomAt(ev.clientX, ev.clientY, ev.deltaY < 0 ? 1.15 : 1 / 1.15); draw(); };

  const mccInput = Q('#mcc-input');
  if (mccInput) {
    mccInput.onchange = async ev => {
      const file = ev.target.files?.[0]; if (!file) return;
      try { const text = await file.text(); state.fileHandle = null; readMccText(text, file.name); }
      catch (_) { notify(UI_TXT('មិនអាចបើកឯកសារ .mcc បានទេ', 'Cannot open .mcc file'), 'warn'); }
    };
  }

  svg.addEventListener('dragover', ev => ev.preventDefault());
  svg.addEventListener('drop', async ev => {
    ev.preventDefault();
    const file = ev.dataTransfer?.files?.[0]; if (!file) return;
    try { const text = await file.text(); state.fileHandle = null; readMccText(text, file.name); }
    catch (_) { notify(UI_TXT('ឯកសារមិនត្រឹមត្រូវ', 'Invalid .mcc file'), 'warn'); }
  });

  const isPhoneDevice = () => {
    const ua = navigator.userAgent || '';
    if (/iPad|Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return false;
    if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return false;
    if (/iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry/i.test(ua)) return true;
    return Math.min(window.innerWidth, window.innerHeight) < 600;
  };

  svg.onpointerdown = ev => {
    svg.setPointerCapture(ev.pointerId);
    state.ptr.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (state.ptr.size == 2) { state.mode = null; const [a, b] = [...state.ptr.values()]; state.pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return; }
    const [px, py] = pos(ev);
    state.cursor = [px, py];
    const selEl = state.els.find(a => a.id == state.sel && hitE(a, px, py));
    const e = selEl || [...state.els].reverse().find(a => hitE(a, px, py));
    const pan = () => ({ k: 'pan', x: ev.clientX, y: ev.clientY, ox: state.v.x, oy: state.v.y });

    if (state.sim) {
      if (e) {
        const tpName = e.type.toLowerCase();
        if (tpName === 'ic_generator3ph') {
          state.genSel = (state.genSel === e.id) ? null : e.id;
          state.genMode = state.genMode || {};
          if (!state.genMode[e.id]) state.genMode[e.id] = 'OFF';
          vib(); renderDrawer(); draw(); return;
        }
        if (tpName === 'ol3' || tpName === 'olnc' || tpName === 'olno' || tpName.startsWith('ic_overload')) {
          const willTrip = !state.tripped.has(e.tag);
          willTrip ? state.tripped.add(e.tag) : state.tripped.delete(e.tag);
          playSfx(willTrip ? 'mcbTrip' : 'mcbOn', 0.75);
          vib(); tick(); return;
        }
        if (tpName === 'ic_switch3p' || tpName === 'ic_switch3p0') {
          state.genSel = (state.genSel === e.id) ? null : e.id;
          state.multiPos = state.multiPos || {};
          if (state.multiPos[e.id] === undefined) state.multiPos[e.id] = 0;
          playSfx('toggle', 0.65);
          vib(); tick(); renderDrawer(); return;
        }
        if (tpName.startsWith('btn') || tpName.startsWith('ic_button')) {
          state.pressed.add(e.id); playSfx('btnOn', 0.7); vib(); tick(); return;
        }
        const edef = D[e.type];
        if (edef && (edef.k === 'W' || edef.k === 'P') && edef.c) {
          const willClose = !state.tog.has(e.id);
          willClose ? state.tog.add(e.id) : state.tog.delete(e.id);
          if (edef.k === 'P') playSfx(willClose ? 'mcbOn' : 'mcbOff', 0.75);
          else if (tpName.includes('roller')) playSfx('limit', 0.65);
          else playSfx('toggle', 0.65);
          vib(); tick(); return;
        }
      }
      if (state.genSel != null) { state.genSel = null; renderDrawer(); draw(); }
      state.mode = pan(); return;
    }

    if (state.wireMode) { state.mode = { k: 'wm', x: ev.clientX, y: ev.clientY, ox: state.v.x, oy: state.v.y, down: pointAt(px, py), panning: false }; return; }
    const th = termHit(px, py), nd = !th && nodeAt(px, py);
    const hw = state.wires.findIndex(w => dseg(px, py, w) < 9 / getK() + 3);

    if (isPhoneDevice()) {
      const targetPt = th ? th.p : (nd || pointAt(px, py));
      if (state.tapWireStart) {
        const startPt = state.tapWireStart;
        state.tapWireStart = null;
        if (targetPt && (targetPt[0] !== startPt[0] || targetPt[1] !== startPt[1])) {
          push(); addWire(startPt, targetPt); vib(10); stat('✓ ' + UI_TXT('តភ្ជាប់ខ្សែរួចរាល់', 'Wire connected')); draw(); return;
        }
        stat();
        if (!targetPt && !e) { state.mode = pan(); draw(); return; }
      } else if (th && !isConn(th.p)) {
        state.tapWireStart = th.p; state.sel = th.e.id; state.selW = -1;
        vib(10); stat('🔌 ' + UI_TXT('ចុចលើជើងគោលដៅ', 'Tap destination terminal')); renderDrawer(); draw(); return;
      }
    }

    if (!th && !e && hw >= 0 && state.selW >= 0 && chainOf(state.wires, termKeys(), state.selW).includes(hw)) { state.sel = null; state.mode = segMode(hw, px, py); }
    else if (th && isConn(th.p)) {
      state.sel = th.e.id; state.selW = -1;
      if (th.e.locked) notify(UI_TXT('🔒 ឧបករណ៍ជាប់សោរ', 'Component locked'), 'warn');
      state.mode = th.e.locked ? pan() : { k: 'drag', e: th.e, dx: px - th.e.x * G, dy: py - th.e.y * G, pushed: 0 };
    }
    else if (th) { state.selW = -1; state.mode = { k: 'wire', a: th.p, c: th.p, e: th.e }; }
    else if (nd && !e) state.mode = { k: 'wire', a: nd, c: nd };
    else if (e) {
      state.sel = e.id; state.selW = -1;
      if (e.locked) notify(UI_TXT('🔒 ឧបករណ៍ជាប់សោរ', 'Component locked'), 'warn');
      state.mode = e.locked ? pan() : { k: 'drag', e, dx: px - e.x * G, dy: py - e.y * G, pushed: 0 };
    }
    else { state.selW = hw; state.sel = null; state.mode = hw >= 0 ? segMode(hw, px, py) : pan(); }
    renderDrawer(); draw();
  };

  svg.onpointermove = ev => {
    const [px, py] = pos(ev);
    state.cursor = [px, py];
    refreshShell();
    if (!state.ptr.has(ev.pointerId)) return;
    state.ptr.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (state.ptr.size == 2) {
      const [a, b] = [...state.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / state.pinch); state.pinch = d; draw(); return;
    }
    if (!state.mode) return;
    if (state.mode.k == 'wm') { wmMove(ev, px, py); draw(); return; }
    if (state.mode.k == 'pan') { state.v.x = state.mode.ox - (ev.clientX - state.mode.x) / state.v.k; state.v.y = state.mode.oy - (ev.clientY - state.mode.y) / state.v.k; }
    else if (state.mode.k == 'drag') {
      if (state.mode.e.locked) return;
      if (!state.mode.pushed) { push(); state.mode.pushed = 1; }
      const nx = Math.round((px - state.mode.dx) / G), ny = Math.round((py - state.mode.dy) / G), m = state.mode.e;
      if (nx != m.x || ny != m.y) moveEl(state.mode, m, nx, ny);
      state.guides = guidesFor(m, state.els, tp);
    } else if (state.mode.k == 'seg') {
      const m = state.mode;
      if (!m.snap) { const w = state.wires[m.i]; if (!w || (w[0] == w[2] && w[1] == w[3])) return; const mg = mergeLeg(state.wires, termKeys(), m.i); m.i = mg.i; state.wires = mg.wires; state.selW = mg.i; m.snap = state.wires.map(x => [...x]); m.sig = netSig(m.snap, allTerms()); }
      const horiz = m.snap[m.i][1] == m.snap[m.i][3];
      const d = horiz ? Math.round(py / G) - m.g0[1] : Math.round(px / G) - m.g0[0];
      const res = d === 0 ? { wires: m.snap.map(x => [...x]), sel: m.i } : dragSegment(m.snap, m.i, d, allTerms());
      if (netSig(res.wires, allTerms()) === m.sig) { if (!m.pushed && d !== 0) { push(); m.pushed = 1; } state.wires = res.wires; state.selW = res.sel; }
    } else state.mode.c = snap(px, py);
    draw();
  };

  svg.onpointerup = svg.onpointercancel = ev => {
    state.ptr.delete(ev.pointerId); if (state.ptr.size < 2) state.pinch = null;
    if (state.mode && state.mode.k == 'wm') { wmUp(ev); state.mode = null; draw(); return; }
    const m = state.mode;
    if (m && m.k == 'wire') {
      if (m.a + '' != m.c + '') { push(); addWire(m.a, m.c); vib(8); }
      else if (m.e) { state.sel = m.e.id; state.selW = -1; renderDrawer(); }
      else { state.selW = state.wires.findIndex(w => (w[0] == m.a[0] && w[1] == m.a[1]) || (w[2] == m.a[0] && w[3] == m.a[1])); state.sel = null; renderDrawer(); }
    }
    if (m && m.k == 'drag' && m.pushed) fixWires();
    state.guides = null; state.mode = null;
    if (state.sim && state.pressed.size) { state.pressed.clear(); playSfx('btnOff', 0.6); tick(); }
    draw();
  };

  const shBody = Q('#sh-body');
  let libTip = Q('#lib-tip');
  if (!libTip) { libTip = document.createElement('div'); libTip.id = 'lib-tip'; libTip.hidden = true; document.body.appendChild(libTip); }

  let tipTimer = null;
  const showTip = tile => {
    if (!tile || !tile.dataset.nm) { libTip.hidden = true; return; }
    const r = tile.getBoundingClientRect();
    libTip.textContent = tile.dataset.nm;
    libTip.style.cssText =
      'position:fixed;z-index:99999;transform:translateY(-100%);padding:6px 12px;border-radius:8px;' +
      'background:var(--accent,#0284c7);color:#fff;font-size:13px;font-weight:700;white-space:nowrap;' +
      'max-width:calc(100vw - 16px);overflow:hidden;text-overflow:ellipsis;' +
      'pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,.35);left:8px;' +
      `top:${Math.max(44, r.top - 6)}px;`;
    libTip.hidden = false;
    const tipW = libTip.offsetWidth;
    const idealLeft = r.left + r.width / 2 - tipW / 2;
    libTip.style.left = Math.max(8, Math.min(window.innerWidth - tipW - 8, idealLeft)) + 'px';
    clearTimeout(tipTimer);
    if (isPhoneDevice()) tipTimer = setTimeout(() => { libTip.hidden = true; }, 1600);
  };
  const hideTip = () => { clearTimeout(tipTimer); libTip.hidden = true; };

  if (shBody) {
    shBody.addEventListener('pointerover', ev => { const tile = ev.target.closest('.tile[data-nm]'); if (tile && ev.pointerType === 'mouse') showTip(tile); });
    shBody.addEventListener('click', ev => { const tile = ev.target.closest('.tile[data-nm]'); if (tile && isPhoneDevice()) showTip(tile); });
    shBody.addEventListener('pointerout', ev => { if (ev.pointerType === 'mouse' && !shBody.contains(ev.relatedTarget)) hideTip(); });
    shBody.addEventListener('scroll', hideTip, { passive: true });
  }

  let libDrag = null;
  const clearLibDrag = () => { if (libDrag?.ghost) libDrag.ghost.remove(); libDrag = null; };

  if (shBody) {
    shBody.addEventListener('pointerdown', ev => {
      const tile = ev.target.closest('.tile[data-add]');
      if (tile && ev.pointerType !== 'mouse') { showTip(tile); setTimeout(hideTip, 1200); }
      if (state.sim || ev.button !== 0 || isPhoneDevice()) return;
      if (tile) libDrag = { type: tile.dataset.add, ptrId: ev.pointerId, x0: ev.clientX, y0: ev.clientY, ghost: null, dragging: false };
    });
  }
  window.addEventListener('pointermove', ev => {
    if (!libDrag || ev.pointerId !== libDrag.ptrId) return;
    if (!libDrag.dragging && Math.hypot(ev.clientX - libDrag.x0, ev.clientY - libDrag.y0) > 10) {
      libDrag.dragging = true; hideTip();
      const g = document.createElement('div');
      g.textContent = D[libDrag.type]?.nm || libDrag.type;
      g.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;padding:6px 12px;border-radius:8px;background:var(--accent);color:#fff;font-size:12px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.3);transform:translate(-50%,-50%)';
      document.body.appendChild(g); libDrag.ghost = g;
    }
    if (libDrag.ghost) { libDrag.ghost.style.left = ev.clientX + 'px'; libDrag.ghost.style.top = ev.clientY + 'px'; }
  });
  window.addEventListener('pointerup', ev => {
    if (!libDrag || ev.pointerId !== libDrag.ptrId) return;
    const cur = libDrag; clearLibDrag();
    if (cur.dragging) {
      const r = svg.getBoundingClientRect(), shRect = Q('#sheet')?.getBoundingClientRect();
      const overDrawer = shRect && !Q('#sheet').hidden && ev.clientX >= shRect.left && ev.clientX <= shRect.right && ev.clientY >= shRect.top && ev.clientY <= shRect.bottom;
      if (!overDrawer && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        const [px, py] = pos(ev);
        place(cur.type, '', [Math.round(px / G), Math.round(py / G)]);
      }
    }
  });
  window.addEventListener('pointercancel', clearLibDrag);

  loadSettings({ rebuild: renderDrawer });
  applySettings();
  ensureUnifiedDrawerUI();
  const initLic = getLicenseStatus();
  window.__simuPro = initLic.isPro;
  initShell(A, { refreshSheet: renderDrawer, rebuildLib: renderDrawer });
  checkAdminKeyGen(modal);

  const SIM_ALLOWED_ACTIONS = new Set([
    'run', 'savefile', 'savefileas', 'capture', 'exportpdf', 'exportpng', 'exportjpg', 'saveas', 'doas',
    'zin', 'zout', 'fit', 'fit2', 'fullscr', 'mclose', 'close'
  ]);

  document.onclick = ev => {
    const gm = ev.target.closest('[data-gm]');
    if (gm && state.sim && state.genSel != null) {
      state.genMode = state.genMode || {}; state.genMode[state.genSel] = gm.dataset.gm;
      playSfx('toggle', 0.65); vib(); tick(); renderDrawer(); return;
    }
    const sw3 = ev.target.closest('[data-sw3]');
    if (sw3 && state.sim && state.genSel != null) {
      state.multiPos = state.multiPos || {}; state.multiPos[state.genSel] = Number(sw3.dataset.sw3);
      playSfx('toggle', 0.65); vib(); tick(); renderDrawer(); return;
    }
    const t = ev.target.closest('[data-a],[data-add],[data-o],[data-x],[data-ex]');
    if (!t) return;
    const d = t.dataset;
    if (state.sim && (!d.a || !SIM_ALLOWED_ACTIONS.has(d.a))) {
      notify(UI_TXT('⚠ កំពុងដំណើរការ Simulation — សូមបញ្ឈប់ជាមុនសិន', '⚠ Stop simulation first'), 'warn'); return;
    }
    if (d.add) place(d.add);
    else if (d.ex) { A.mclose(); loadExample(d.ex); }
    else if (d.o) { const s = LS.get('rly:' + d.o); if (s) { try { load(JSON.parse(s)); state.proj = d.o; A.mclose(); } catch (_) {} } }
    else if (d.x) { LS.del('rly:' + d.x); A.ws(); }
    else if (A[d.a]) A[d.a]();
  };

  state.els = []; state.wires = []; state.nid = 1; state.proj = UI_TXT('គម្រោងថ្មី', 'New Project'); state.fileHandle = null;
  state.sel = null; state.selW = -1; state.tapWireStart = null; state.hist = []; state.fut = [];
  requestAnimationFrame(() => { fitScreen(); tbar(); stat(); });
});