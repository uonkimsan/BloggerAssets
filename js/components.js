/* ==========================================================================
   ឯកសារ៖ js/components.js
   តួនាទី៖ កំណត់ខ្នាត ពណ៌ប្រភព រចនាសម្ព័ន្ធជើង/មុខងារឧបករណ៍មូលដ្ឋាន
          និងអនុគមន៍ធរណីមាត្រ (ក្រុម និងឈ្មោះបណ្ណាល័យស្ថិតនៅ js/library.js)
   ========================================================================== */
import { state, esc } from './state.js';
import { applyIcons } from './symbols.js';

export const G = 30; // 1 កូនក្រឡាតូច = 30px (1 ក្រឡាធំ = 4×30 = 120px)

// ពណ៌ស្តង់ដារសម្រាប់ហ្វាស/ប្រភពនីមួយៗ
export const COL = {
  L1: '#dc2626', L2: '#eab308', L3: '#2563eb',
  N:  '#1e293b', PE: '#16a34a', P:  '#e11d48', M:  '#2563eb'
};

// អនុគមន៍ជំនួយសម្រាប់គូររូបភាព SVG
const drawPath = d => `<path d="${d}"/>`;
const drawTx = (el, s, x, y, z = 10, cls = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" class="${cls}" style="font-size:${z}px" transform="rotate(${-el.r * 90} ${x} ${y - 3})">${s}</text>`;
const leadH = 'M0 0H10M30 0H40';
const swH = (s, extra = '') => drawPath(leadH) + drawPath(s.cl ? 'M10 0H30' : 'M10 0L28 -11') + extra;
const ncBar = drawPath('M30 -7V7M26 0H30');
const btnAct = s => {
  const shift = s.pr ? 6 : 0;
  return drawPath(`M13 ${-24 + shift}H27M20 ${-24 + shift}V${-12 + shift}`) + `<path stroke-dasharray="2 2" d="M20 ${-12 + shift}V-5"/>`;
};
const pole3 = (s, extra = '') =>
  [0, 20, 40].map(a => drawPath(`M${a} 0V10M${a} 30V40`) + drawPath(s.cl ? `M${a} 10V30` : `M${a} 10L${a - 8} 28`)).join('') + extra;
const spin = (x, y, a, dir = 1) =>
  `<g transform="rotate(${a * dir} ${x} ${y})"><path d="M${x} ${y - 9}A9 9 0 0 1 ${x + 9} ${y}" style="stroke:var(--on);stroke-width:2.2"/><path d="M${x + 6} ${y - 3}L${x + 9} ${y}L${x + 12} ${y - 3}" style="stroke:var(--on);stroke-width:1.8"/></g>`;
const coilBox = (x, w, l) => (el, s) =>
  drawPath(leadH) + `<rect x="${x}" y="-10" width="${w}" height="20" rx="2" class="body ${s.on ? 'on' : ''}"/>` + drawTx(el, l, 20, 4, l.length > 2 ? 8 : 11);

// និយមន័យឧបករណ៍មូលដ្ឋានទាំងអស់ (D)
export const D = {};

// ១. ប្រភពភ្លើង (Sources)
[['L1', 'L1'], ['L2', 'L2'], ['L3', 'L3'], ['N', 'N'], ['PE', 'PE'], ['P', '+'], ['M', '−']].forEach(([n, lb]) => {
  D['src' + n] = {
    k: 'S', nm: lb, t: [[0, 0]], n, bb: [-12, -4, 12, 32],
    d: (el) => drawPath('M0 0V10') + `<circle cy="20" r="10" style="stroke:${COL[n]};fill:${COL[n]}22"/>` + drawTx(el, lb, 0, 24, 11)
  };
});
D.src3ph = {
  k: 'S', nm: '3-Phase', t: [[0, 0], [1, 0], [2, 0]], multiSrc: ['L1', 'L2', 'L3'], bb: [-6, -24, 46, 4],
  d: (el) => [0, 20, 40].map((x, i) => {
    const n = ['L1', 'L2', 'L3'][i];
    return drawPath(`M${x} 0V-8`) + `<circle cx="${x}" cy="-15" r="7" style="stroke:${COL[n]};fill:${COL[n]}22"/>` + drawTx(el, n, x, -12, 8);
  }).join('')
};
D.srcNL1L2L3 = {
  k: 'S', nm: 'N+3-Phase', t: [[0, 0], [1, 0], [2, 0], [3, 0]], multiSrc: ['N', 'L1', 'L2', 'L3'], bb: [-16, -42, 67, 4],
  d: () => ''
};

// ២. ឧបករណ៍ការពារ (Protection & Breakers)
D.fuse = { k: 'P', nm: 'Fuse 1P', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'F', pins: ['1', '2'], bb: [-24, 0, 24, 120], c: el => !state.tog.has(el.id), d: () => drawPath(leadH) + '<rect x="10" y="-6" width="20" height="12" rx="1"/>' + drawPath('M10 0H30') };
D.brk1 = { k: 'P', nm: 'Breaker 1P', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'QF', pins: ['1', '2'], bb: [-28, 0, 28, 120], c: el => state.tog.has(el.id), d: (el, s) => swH(s, drawPath('M17 -4L23 4M23 -4L17 4')) };
D.brk2 = { k: 'P', nm: 'Breaker 2P', t: [[0, 0], [0, 2], [1, 0], [1, 2]], p: [[0, 1], [2, 3]], pre: 'QF', pins: ['1', '2', '3', '4'], bb: [-10, -4, 26, 44], c: el => state.tog.has(el.id), d: (el, s) => [0, 20].map(a => drawPath(`M${a} 0V10M${a} 30V40`) + drawPath(s.cl ? `M${a} 10V30` : `M${a} 10L${a - 8} 28`) + drawPath(`M${a - 3} 7L${a + 3} 13M${a + 3} 7L${a - 3} 13`)).join('') + '<path stroke-dasharray="3 2" d="M-4 20H20"/>' };
D.brk3 = { k: 'P', nm: 'Breaker 3P', t: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]], p: [[0, 1], [2, 3], [4, 5]], pre: 'QF', pins: ['1', '2', '3', '4', '5', '6'], bb: [-10, -4, 46, 44], c: el => state.tog.has(el.id), d: (el, s) => pole3(s, '<path stroke-dasharray="3 2" d="M-4 20H40"/>' + [0, 20, 40].map(a => drawPath(`M${a - 3} 7L${a + 3} 13M${a + 3} 7L${a - 3} 13`)).join('')) };
D.mbrk3 = { k: 'P', nm: 'Motor Breaker 3P', t: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]], p: [[0, 1], [2, 3], [4, 5]], pre: 'QM', pins: ['1', '2', '3', '4', '5', '6'], bb: [-12, -4, 46, 44], c: el => state.tog.has(el.id) && !state.tripped.has(el.tag), d: (el, s) => pole3(s, '<path stroke-dasharray="3 2" d="M-8 20H40"/><rect x="-11" y="15" width="6" height="10"/>' + [0, 20, 40].map(a => drawPath(`M${a - 3} 7L${a + 3} 13M${a + 3} 7L${a - 3} 13`)).join('')) };
D.ol3 = { k: 'P', nm: 'Overload 3P', t: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]], p: [[0, 1], [2, 3], [4, 5]], pre: 'F', pins: ['1', '2', '3', '4', '5', '6'], bb: [-10, -4, 46, 44], c: el => !state.tripped.has(el.tag), d: (el, s) => [0, 20, 40].map(a => drawPath(`M${a} 0V12H${a + 5}V20H${a - 5}V28H${a}V40`)).join('') + `<rect x="-6" y="10" width="52" height="20" rx="2" class="body ${s.tr ? 'trip' : ''}"/>` };
D.olNC = { k: 'P', nm: 'OL NC', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'F', pins: ['95', '96'], bb: [-28, 0, 28, 120], c: el => !state.tripped.has(el.tag), d: (el, s) => swH(s, ncBar) };
D.olNO = { k: 'P', nm: 'OL NO', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'F', pins: ['97', '98'], bb: [-28, 0, 28, 120], c: el => state.tripped.has(el.tag), d: (el, s) => swH(s) };

// ៣. ប៊ូតុង និងកុងតាក់ (Buttons & Switches)
D.btnNO = { k: 'W', nm: 'Button NO', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'SB', pins: ['13', '14'], bb: [-44, 0, 28, 120], c: el => state.pressed.has(el.id), d: (el, s) => swH(s, btnAct(s)) };
D.btnNC = { k: 'W', nm: 'Button NC', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'SB', pins: ['21', '22'], bb: [-44, 0, 28, 120], c: el => !state.pressed.has(el.id), d: (el, s) => swH(s, btnAct(s) + ncBar) };
D.estop = { k: 'W', nm: 'E-Stop NC', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'SB', pins: ['21', '22'], bb: [-54, 0, 28, 120], c: el => !state.tog.has(el.id), d: (el, s) => { const shift = s.cl ? 0 : 5; return swH(s, ncBar + `<path d="M12 ${-18 + shift}A8 8 0 0 1 28 ${-18 + shift}Z" style="fill:var(--danger);stroke:var(--danger)"/><path d="M20 ${-18 + shift}V${-6 + shift}"/>`); } };
D.swNO = { k: 'W', nm: 'Switch NO', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'SA', pins: ['13', '14'], bb: [-54, 0, 28, 120], c: el => state.tog.has(el.id), d: (el, s) => swH(s, drawPath('M20 -6V-18M15 -18L25 -14')) };

// ៤. បូប៊ីន និងកំណត់ពេល (Coils & Timers)
D.coil = { k: 'C', nm: 'Coil', t: [[0, 0], [0, 2]], pre: 'K', pins: ['A1', 'A2'], ld: 1, bb: [-28, 0, 28, 120], d: coilBox(9, 22, 'K') };
D.timerOn = { k: 'C', nm: 'TON', t: [[0, 0], [0, 2]], pre: 'KT', pins: ['A1', 'A2'], ld: 1, tm: 1, bb: [-28, 0, 28, 120], d: (el, s) => drawPath(leadH) + `<rect x="6" y="-10" width="28" height="20" rx="2" class="body ${s.on ? 'on' : ''}"/>` + drawPath('M6 -10L13 0L6 10') + drawTx(el, 'TON', 23, 4, 8) };
D.timerOff = { k: 'C', nm: 'TOF', t: [[0, 0], [0, 2]], pre: 'KT', pins: ['A1', 'A2'], ld: 1, tm: 2, bb: [-28, 0, 28, 120], d: (el, s) => drawPath(leadH) + `<rect x="6" y="-10" width="28" height="20" rx="2" class="body ${s.on ? 'on' : ''}"/>` + `<rect x="6" y="-10" width="6" height="20" style="fill:var(--ink)"/>` + drawTx(el, 'TOF', 23, 4, 8) };

// ៥. កុងតាក់ជំនួយ និងកុងតាក់ទ័រ (Aux Contacts & Power Contactors)
D.conNO = { k: 'A', nm: 'Aux NO', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'K', pins: ['13', '14'], bb: [-28, 0, 28, 120], c: el => !!state.out[el.tag], d: (el, s) => swH(s) };
D.conNC = { k: 'A', nm: 'Aux NC', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'K', pins: ['21', '22'], bb: [-28, 0, 28, 120], c: el => !state.out[el.tag], d: (el, s) => swH(s, ncBar) };
D.tmNO = { k: 'A', nm: 'Timer NO', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'KT', pins: ['17', '18'], bb: [-44, 0, 28, 120], c: el => !!state.out[el.tag], d: (el, s) => swH(s, '<path d="M16 -6C16 -12 24 -12 24 -6"/>') };
D.tmNC = { k: 'A', nm: 'Timer NC', t: [[0, 0], [0, 2]], p: [[0, 1]], pre: 'KT', pins: ['15', '16'], bb: [-44, 0, 28, 120], c: el => !state.out[el.tag], d: (el, s) => swH(s, ncBar + '<path d="M16 -6C16 -12 24 -12 24 -6"/>') };
D.ct3 = { k: 'T', nm: 'Contactor 3P', t: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]], p: [[0, 1], [2, 3], [4, 5]], pre: 'KM', pins: ['1', '2', '3', '4', '5', '6'], bb: [-10, -4, 46, 44], c: el => !!state.out[el.tag], d: (el, s) => pole3(s, '<path stroke-dasharray="3 2" d="M-4 20H40"/>') };

// ៦. ចង្កៀងសញ្ញា និងសំឡេងរោទិ៍ (Indicators)
D.lamp = { k: 'L', nm: 'Lamp', t: [[0, 0], [0, 2]], pre: 'H', pins: ['X1', 'X2'], ld: 1, bb: [-26, 0, 26, 120], d: (el, s) => drawPath(leadH) + `<circle cx="20" r="10" class="body ${s.on ? 'lamp' : ''}"/>` + drawPath('M13 -7L27 7M27 -7L13 7') };
D.lampRun = { k: 'L', nm: 'Lamp Run', t: [[0, 0], [0, 2]], pre: 'H', pins: ['X1', 'X2'], ld: 1, bb: [-26, 0, 26, 120], d: (el, s) => drawPath(leadH) + `<circle cx="20" r="10" class="body ${s.on ? 'lamp-run' : ''}"/>` + drawPath('M13 -7L27 7M27 -7L13 7') };
D.lampStop = { k: 'L', nm: 'Lamp Stop', t: [[0, 0], [0, 2]], pre: 'H', pins: ['X1', 'X2'], ld: 1, bb: [-26, 0, 26, 120], d: (el, s) => drawPath(leadH) + `<circle cx="20" r="10" class="body ${s.on ? 'lamp-stop' : ''}"/>` + drawPath('M13 -7L27 7M27 -7L13 7') };
D.lampTrip = { k: 'L', nm: 'Lamp Trip', t: [[0, 0], [0, 2]], pre: 'H', pins: ['X1', 'X2'], ld: 1, bb: [-26, 0, 26, 120], d: (el, s) => drawPath(leadH) + `<circle cx="20" r="10" class="body ${s.on ? 'lamp-trip' : ''}"/>` + drawPath('M13 -7L27 7M27 -7L13 7') };
D.lampBlue = { k: 'L', nm: 'Lamp Blue', t: [[0, 0], [0, 2]], pre: 'H', pins: ['X1', 'X2'], ld: 1, bb: [-26, 0, 26, 120], d: (el, s) => drawPath(leadH) + `<circle cx="20" r="10" class="body" ${s.on ? 'style="fill:#3b82f6;stroke:#3b82f6"' : ''}/>` + drawPath('M13 -7L27 7M27 -7L13 7') };
D.lampWhite = { k: 'L', nm: 'Lamp White', t: [[0, 0], [0, 2]], pre: 'H', pins: ['X1', 'X2'], ld: 1, bb: [-26, 0, 26, 120], d: (el, s) => drawPath(leadH) + `<circle cx="20" r="10" class="body" ${s.on ? 'style="fill:#f8fafc;stroke:#cbd5e1"' : ''}/>` + drawPath('M13 -7L27 7M27 -7L13 7') };
D.buzz = { k: 'L', nm: 'Buzzer', t: [[0, 0], [0, 2]], pre: 'HA', pins: ['X1', 'X2'], ld: 1, bb: [-24, 0, 38, 120], d: (el, s) => drawPath('M0 0H12M28 0H40') + `<path d="M12 -10H22L28 -15V15L22 10H12Z" class="body ${s.on ? 'lamp' : ''}"/>` };

// ៧. ម៉ូទ័រ (Motors)
D.mot1 = { k: 'M', nm: 'Motor 1~', t: [[0, 0], [2, 0]], ld: 1, pre: 'M', pins: ['U1', 'U2'], bb: [-35, -8, 95, 165], d: (el, s) => drawPath('M0 0H6M34 0H40') + `<circle cx="20" r="14" class="body ${s.on ? 'on' : ''}"/>` + drawTx(el, 'M 1~', 20, 4, 9) + (s.on ? spin(20, 0, s.a, 1) : '') };
D.mot3 = { k: 'M', nm: 'Motor 3~', t: [[0, 0], [2, 0], [4, 0]], ld: 3, pre: 'M', pins: ['U', 'V', 'W'], bb: [-18, -8, 138, 168], d: (el, s) => drawPath('M0 0V24M20 0V18M40 0V24') + `<circle cx="20" cy="40" r="22" class="body ${s.on ? 'on' : ''}"/>` + drawTx(el, 'M 3~', 20, 44, 11) + (s.on ? spin(20, 40, s.a, s.dir || 1) : '') };

// ៨. អក្សរ & ចំណាំ (Text & Labels)
D.txt = {
  k: 'X', nm: 'Text', t: [], isText: true, bb: [-45, -18, 45, 14],
  d: (el) => {
    const label = esc(el.text || 'Text');
    const fs = Math.min(120, Math.max(0, Number(el.fontSize ?? 14)));
    const ff = esc(el.fontFamily || "'Noto Sans Khmer', sans-serif");
    const fc = esc(el.fontColor || 'var(--ink)');
    const estW = Math.max(40, label.length * (fs * 0.65) + 12);
    const estH = Math.max(16, fs + 8);
    D.txt.bb = [-estW / 2, -estH / 2, estW / 2, estH / 2];
    if (fs <= 0) return '';
    return `<text x="0" y="0" text-anchor="middle" dominant-baseline="central" ` +
           `style="font-size:${fs}px;font-family:${ff};font-weight:700;fill:${fc};stroke:none;background:transparent">${label}</text>`;
  }
};

// អនុគមន៍គណនាធរណីមាត្រ
export const rot = (a, b, r) => { for (let i = 0; i < r; i++) [a, b] = [-b, a]; return [a, b]; };
export const tp = el => D[el.type].t.map(([a, b]) => { const [rx, ry] = rot(a, b, el.r); return [el.x + rx, el.y + ry]; });
export const hitE = (el, px, py) => {
  if (D[el.type]?.isText) {
    const label = String(el.text || 'Text');
    const fs = Math.min(120, Math.max(8, Number(el.fontSize ?? 14)));
    const w = Math.max(40, label.length * (fs * 0.65) + 12);
    const h = Math.max(20, fs + 10);
    let a = px - el.x * G, b = py - el.y * G;
    for (let i = 0; i < el.r; i++) [a, b] = [b, -a];
    return Math.abs(a) <= w / 2 + 6 && Math.abs(b) <= h / 2 + 6;
  }
  const [b0, b1, b2, b3] = D[el.type].bb;
  let a = px - el.x * G, b = py - el.y * G;
  for (let i = 0; i < el.r; i++) [a, b] = [b, -a];
  return a > b0 - 5 && a < b2 + 5 && b > b1 - 5 && b < b3 + 5;
};
export const dseg = (px, py, w) => {
  const [x1, y1, x2, y2] = w.map(val => val * G);
  const l = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const t = l ? Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l)) : 0;
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
};
export const cond = el => { const def = D[el.type]; return def.c ? def.c(el) : 0; };
export const pinOf = (el, i) => (el.pins && el.pins[i] !== undefined) ? el.pins[i] : ((D[el.type].pins || [])[i] || '');
export const IEC_KIND = { conNO: 'NO', btnNO: 'NO', swNO: 'NO', tmNO: 'NO', conNC: 'NC', btnNC: 'NC', estop: 'NC', tmNC: 'NC' };
export const iecPins = (kind, n) => kind === 'NO' ? [n + '3', n + '4'] : [(n + 1) + '1', (n + 1) + '2'];

// ជំនួសនិមិត្តសញ្ញាចាស់ដោយរូប SVG តាមស្តង់ដារ IEC
export const ICON_REPORT = applyIcons(D, G, COL);