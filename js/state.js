/* ==========================================================================
   ឯកសារ៖ js/state.js
   តួនាទី៖ រក្សាទុកអថេរទិន្នន័យរួម (Shared State) និងមុខងារអ៊ិនគ្រីប/ដោះកូដឯកសារ .mcc
   ========================================================================== */

export const Q = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

export const state = {
  els: [],                // បញ្ជីឧបករណ៍ទាំងអស់នៅលើប្លង់
  wires: [],              // បញ្ជីខ្សែភ្លើង [x1, y1, x2, y2]
  nid: 1,                 // លេខសម្គាល់ ID បន្ទាប់សម្រាប់ឧបករណ៍ថ្មី
  sel: null,              // ID ឧបករណ៍ដែលកំពុងជ្រើសរើស
  selW: -1,               // លេខរៀងខ្សែភ្លើងដែលកំពុងជ្រើសរើស
  clip: null,             // ទិន្នន័យឧបករណ៍ដែលបាន Copy ទុកក្នុង Clipboard
  sim: false,             // ស្ថានភាពកំពុងដំណើរការ Simulation (true/false)
  out: {},                // ស្ថានភាពបូប៊ីន/Timer ដែលមានភ្លើង (ឧ. { K1: true })
  acc: {},                // រយៈពេលរាប់វិនាទីរបស់ Timer នីមួយៗ
  pressed: new Set(),     // ប៊ូតុងចុចមួយភ្លែត (Push Button) ដែលកំពុងសង្កត់
  tog: new Set(),         // កុងតាក់/ប្រេកគ័រ (Toggle) ដែលកំពុងបើក/បិទ
  tripped: new Set(),     // រ៉េឡេកម្ដៅ (Overload) ដែលកំពុងលោត (Trip)
  live: null,             // លទ្ធផលគណនាចរន្តអគ្គិសនីបច្ចុប្បន្ន
  tm: null,               // Timer Interval សម្រាប់ Simulation
  wireMode: false,        // wire tool on/off
  wp: null,               // wire in progress: [[x,y],...]
  wcur: null,             // cursor point while drawing a wire
  guides: null,           // alignment guide lines while dragging a part
  tagCol: '',             // custom tag colour ('' = default)
  pinCol: '',             // custom pin-label colour
  flowT: 0,               // ពេលវេលាសម្រាប់ចលនាចរន្តរត់តាមខ្សែ
  last: 0,                // timestamp (ms) of last tick
  ang: 0,                 // មុំវិលរបស់ម៉ូទ័រ (0 - 360 ដឺក្រេ)
  hist: [],               // ប្រវត្តិសម្រាប់ Undo
  fut: [],                // ប្រវត្តិសម្រាប់ Redo
  v: { x: -20, y: -20, k: 0.35 }, // ទីតាំងផ្ទៃមើល (Pan X, Y) និងកម្រិតពង្រីក (Zoom k) k:0.35=35%
  opt: { grid: 'lines', pins: true, vibrate: true, zoom: true, listLib: false, dark: null, lang: 'km' }, // ការកំណត់
  sheet: { enabled: false, size: 'A4', orient: 'landscape', customW: 350, customH: 250, titleBlock: true, title: 'សៀគ្វីបញ្ជាម៉ូទ័រ 3 ហ្វាស', docNo: '1', date: new Date().toISOString().slice(0, 10), author: 'SimuMCC', rev: '1', sheetNo: '1/1' },
  proj: '១. សៀគ្វីបញ្ជាម៉ូទ័រ DOL', // ឈ្មោះគម្រោងបច្ចុប្បន្ន
  fileHandle: null,       // FileSystemFileHandle សម្រាប់រក្សាទុកឯកសារ .mcc លើកុំព្យូទ័រ
  mode: null,             // របៀបអូសបច្ចុប្បន្ន ('pan', 'drag', 'wire')
  pinch: null,            // ចម្ងាយម្រាមដៃពីរសម្រាប់ពង្រីក/ពង្រួមលើទូរស័ព្ទ
  ptr: new Map()          // រក្សាទុកទីតាំង Pointer/Touch
};

// ==========================================================================
// មុខងារអ៊ិនគ្រីប និងដោះកូដឯកសារ .mcc (ការពារកុំឱ្យអ្នកដទៃបើកមើល ឬកែប្រែកូដ JSON)
// ==========================================================================
const MCC_PREFIX = 'SIMUMCC1:';
const MCC_KEY = 'SimuMCC@Kimsan#2026';

export function encodeMcc(jsonStr) {
  const bytes = new TextEncoder().encode(jsonStr);
  const keyBytes = new TextEncoder().encode(MCC_KEY);
  const xored = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    xored[i] = bytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 17 + 31) & 0xff);
  }
  let bin = '';
  for (let i = 0; i < xored.length; i++) bin += String.fromCharCode(xored[i]);
  return MCC_PREFIX + btoa(bin);
}

export function decodeMcc(rawText) {
  const txt = String(rawText || '').trim();
  // គាំទ្រឯកសារ .mcc ចាស់ៗដែលជា JSON ធម្មតាផងដែរ
  if (txt.startsWith('{')) return JSON.parse(txt);
  if (!txt.startsWith(MCC_PREFIX)) throw new Error('Invalid .mcc file');
  const bin = atob(txt.slice(MCC_PREFIX.length));
  const xored = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) xored[i] = bin.charCodeAt(i);
  const keyBytes = new TextEncoder().encode(MCC_KEY);
  const bytes = new Uint8Array(xored.length);
  for (let i = 0; i < xored.length; i++) {
    bytes[i] = xored[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 17 + 31) & 0xff);
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}