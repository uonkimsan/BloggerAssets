/* ==========================================================================
   ឯកសារ៖ js/sheet.js
   តួនាទី៖ គ្រប់គ្រងស៊ុមក្រដាសប្លង់អគ្គិសនីតាមស្តង់ដារ ISO 5457 (A4, A3, A2, A1, A0, Custom)
          ទិសក្រដាស (Portrait / Landscape) និងតារាងព័ត៌មាន Title Block
   ========================================================================== */
import { state, Q, esc } from './state.js';

// ខ្នាតក្រដាសស្តង់ដារ ISO 5457 (គិតជា mm និងចំនួនក្រឡា ISO Grid ជុំវិញគែម)
export const SHEET_SIZES = {
  A4: { w: 297, h: 210, cols: 6, rows: 4 },
  A3: { w: 420, h: 297, cols: 8, rows: 6 },
  A2: { w: 594, h: 420, cols: 12, rows: 8 },
  A1: { w: 841, h: 594, cols: 16, rows: 12 },
  A0: { w: 1189, h: 841, cols: 24, rows: 16 }
};

// ធានាថា state.sheet មានទិន្នន័យគ្រប់គ្រាន់ជានិច្ច
export function ensureSheet() {
  if (!state.sheet || typeof state.sheet !== 'object') {
    state.sheet = {};
  }
  const today = new Date().toISOString().slice(0, 10);
  const def = {
    enabled: false,
    size: 'A4',
    orient: 'landscape',
    customW: 350,
    customH: 250,
    titleBlock: true,
    title: state.proj || 'សៀគ្វីបញ្ជាម៉ូទ័រ 3 ហ្វាស',
    docNo: '1',
    date: today,
    author: 'SimuMCC',
    rev: '1',
    sheetNo: '1/1'
  };
  Object.keys(def).forEach(k => {
    if (state.sheet[k] === undefined) state.sheet[k] = def[k];
  });
  return state.sheet;
}

// គណនាវិមាត្រក្រដាសលើផ្ទាំង Canvas (px) និងចំនួនក្រឡា ISO 5457
export function getSheetMetrics(G = 30) {
  const s = ensureSheet();
  const base = SHEET_SIZES[s.size] || { w: Number(s.customW) || 350, h: Number(s.customH) || 250, cols: 6, rows: 4 };
  const isPort = s.orient === 'portrait';
  const mmW = isPort ? Math.min(base.w, base.h) : Math.max(base.w, base.h);
  const mmH = isPort ? Math.max(base.w, base.h) : Math.min(base.w, base.h);
  const cols = isPort ? base.rows : base.cols;
  const rows = isPort ? base.cols : base.rows;

  // មាត្រដ្ឋាន 1mm ≈ 6px (ធ្វើឱ្យ A4 Landscape មានទំហំ ~ 1782 × 1260 px = 59 × 42 ក្រឡាតូច)
  const scale = 6;
  const W = Math.round((mmW * scale) / G) * G;
  const H = Math.round((mmH * scale) / G) * G;
  const x0 = -2 * G;
  const y0 = -2 * G;
  return { s, mmW, mmH, cols, rows, W, H, x0, y0 };
}

// បង្កើតកូដ SVG សម្រាប់ស៊ុមក្រដាស ISO 5457 និងតារាង Title Block
export function renderSheetSvg(G = 30) {
  const { s, cols, rows, W, H, x0, y0 } = getSheetMetrics(G);
  if (!s.enabled) return '';

  const m = 28; // គែមស៊ុមក្រៅ (Border margin)
  const ix = x0 + m;
  const iy = y0 + m;
  const iw = W - m * 2;
  const ih = H - m * 2;

  let out = `<g class="iso-sheet" style="pointer-events:none">`;

  // ១. ស៊ុមក្រៅបង្អស់ (Outer Sheet Trim Edge) និងស៊ុមខាងក្នុង (Inner Drawing Frame)
  out += `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" style="fill:none;stroke:var(--muted);stroke-width:1.4;opacity:0.65"/>`;
  out += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" style="fill:none;stroke:var(--ink);stroke-width:2.6;opacity:0.88"/>`;

  // ២. បន្ទាត់ចែកក្រឡា ISO 5457 (1, 2, 3... ផ្ដេក និង A, B, C... បញ្ឈរ)
  const colW = iw / cols;
  for (let c = 0; c < cols; c++) {
    const cx = ix + c * colW;
    const midX = cx + colW / 2;
    if (c > 0) {
      out += `<line x1="${cx}" y1="${y0}" x2="${cx}" y2="${iy}" style="stroke:var(--ink);stroke-width:1.4;opacity:0.75"/>`;
      out += `<line x1="${cx}" y1="${iy + ih}" x2="${cx}" y2="${y0 + H}" style="stroke:var(--ink);stroke-width:1.4;opacity:0.75"/>`;
    }
    out += `<text x="${midX}" y="${y0 + m * 0.56}" text-anchor="middle" dominant-baseline="central" style="font-size:13px;font-weight:700;fill:var(--ink);opacity:0.85">${c + 1}</text>`;
    out += `<text x="${midX}" y="${iy + ih + m * 0.52}" text-anchor="middle" dominant-baseline="central" style="font-size:13px;font-weight:700;fill:var(--ink);opacity:0.85">${c + 1}</text>`;
  }

  const rowH = ih / rows;
  for (let r = 0; r < rows; r++) {
    const ry = iy + r * rowH;
    const midY = ry + rowH / 2;
    const letter = String.fromCharCode(65 + r);
    if (r > 0) {
      out += `<line x1="${x0}" y1="${ry}" x2="${ix}" y2="${ry}" style="stroke:var(--ink);stroke-width:1.4;opacity:0.75"/>`;
      out += `<line x1="${ix + iw}" y1="${ry}" x2="${x0 + W}" y2="${ry}" style="stroke:var(--ink);stroke-width:1.4;opacity:0.75"/>`;
    }
    out += `<text x="${x0 + m * 0.5}" y="${midY}" text-anchor="middle" dominant-baseline="central" style="font-size:13px;font-weight:700;fill:var(--ink);opacity:0.85">${letter}</text>`;
    out += `<text x="${ix + iw + m * 0.5}" y="${midY}" text-anchor="middle" dominant-baseline="central" style="font-size:13px;font-weight:700;fill:var(--ink);opacity:0.85">${letter}</text>`;
  }

  // ៣. តារាងព័ត៌មាន Title Block នៅជ្រុងខាងក្រោមស្តាំ (តាមរូបគំរូ ISO 5457)
  if (s.titleBlock) {
    const tbW = Math.min(iw, 680);
    const tbH = 156;
    const tx = ix + iw - tbW;
    const ty = iy + ih - tbH;
    const logoW = Math.round(tbW * 0.31);
    const rightX = tx + logoW;
    const rightW = tbW - logoW;
    const r1H = 62;
    const r2H = 47;
    const r3H = tbH - r1H - r2H;

    const cDocW = Math.round(rightW * 0.44);
    const cDateW = Math.round(rightW * 0.28);
    const cRevW = rightW - cDocW - cDateW;
    const cAuthW = Math.round(rightW * 0.62);

    out += `<g class="iso-titleblock">`;
    // ផ្ទៃខាងក្រោយស្រអាប់បន្តិចដើម្បីឱ្យអានអក្សរច្បាស់
    out += `<rect x="${tx}" y="${ty}" width="${tbW}" height="${tbH}" style="fill:var(--panel);fill-opacity:0.92;stroke:var(--ink);stroke-width:2.4"/>`;
    // បន្ទាត់បញ្ឈរបំបែកប្រអប់ Logo ខាងឆ្វេង
    out += `<line x1="${rightX}" y1="${ty}" x2="${rightX}" y2="${ty + tbH}" style="stroke:var(--ink);stroke-width:2"/>`;
    // បន្ទាត់ផ្ដេកបំបែក 3 ជួរខាងស្តាំ
    out += `<line x1="${rightX}" y1="${ty + r1H}" x2="${tx + tbW}" y2="${ty + r1H}" style="stroke:var(--ink);stroke-width:1.6"/>`;
    out += `<line x1="${rightX}" y1="${ty + r1H + r2H}" x2="${tx + tbW}" y2="${ty + r1H + r2H}" style="stroke:var(--ink);stroke-width:1.6"/>`;
    // បន្ទាត់បញ្ឈរជួរទី ២ (DOC No. | DATE | REV)
    out += `<line x1="${rightX + cDocW}" y1="${ty + r1H}" x2="${rightX + cDocW}" y2="${ty + r1H + r2H}" style="stroke:var(--ink);stroke-width:1.6"/>`;
    out += `<line x1="${rightX + cDocW + cDateW}" y1="${ty + r1H}" x2="${rightX + cDocW + cDateW}" y2="${ty + r1H + r2H}" style="stroke:var(--ink);stroke-width:1.6"/>`;
    // បន្ទាត់បញ្ឈរជួរទី ៣ (DRAWN BY | SHEET)
    out += `<line x1="${rightX + cAuthW}" y1="${ty + r1H + r2H}" x2="${rightX + cAuthW}" y2="${ty + tbH}" style="stroke:var(--ink);stroke-width:1.6"/>`;

    // Logo កម្មវិធីនៅប្រអប់ខាងឆ្វេង
    const lx = tx + logoW / 2;
    const ly = ty + tbH / 2;
    out += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" style="font-size:24px;font-weight:800;fill:var(--ink)">Simu<tspan style="fill:var(--accent)">MCC</tspan></text>`;

    // ជួរទី ១៖ TITLE
    out += `<text x="${rightX + 10}" y="${ty + 15}" style="font-size:10px;font-weight:700;fill:var(--muted)">TITLE</text>`;
    out += `<text x="${rightX + 10}" y="${ty + 40}" style="font-size:16px;font-weight:700;fill:var(--ink)">${esc(s.title || state.proj || '')}</text>`;

    // ជួរទី ២៖ DOC No. | DATE | REV
    const y2 = ty + r1H;
    out += `<text x="${rightX + 10}" y="${y2 + 14}" style="font-size:9.5px;font-weight:700;fill:var(--muted)">DOC No.</text>`;
    out += `<text x="${rightX + 10}" y="${y2 + 34}" style="font-size:13.5px;font-weight:700;fill:var(--ink)">${esc(s.docNo || '')}</text>`;

    out += `<text x="${rightX + cDocW + 10}" y="${y2 + 14}" style="font-size:9.5px;font-weight:700;fill:var(--muted)">DATE</text>`;
    out += `<text x="${rightX + cDocW + 10}" y="${y2 + 34}" style="font-size:13.5px;font-weight:700;fill:var(--ink)">${esc(s.date || '')}</text>`;

    out += `<text x="${rightX + cDocW + cDateW + 10}" y="${y2 + 14}" style="font-size:9.5px;font-weight:700;fill:var(--muted)">REV</text>`;
    out += `<text x="${rightX + cDocW + cDateW + 10}" y="${y2 + 34}" style="font-size:13.5px;font-weight:700;fill:var(--ink)">${esc(s.rev || '')}</text>`;

    // ជួរទី ៣៖ DRAWN BY | SHEET
    const y3 = ty + r1H + r2H;
    out += `<text x="${rightX + 10}" y="${y3 + 14}" style="font-size:9.5px;font-weight:700;fill:var(--muted)">DRAWN BY</text>`;
    out += `<text x="${rightX + 10}" y="${y3 + 34}" style="font-size:13.5px;font-weight:700;fill:var(--ink)">${esc(s.author || '')}</text>`;

    out += `<text x="${rightX + cAuthW + 10}" y="${y3 + 14}" style="font-size:9.5px;font-weight:700;fill:var(--muted)">SHEET</text>`;
    out += `<text x="${rightX + cAuthW + 10}" y="${y3 + 34}" style="font-size:13.5px;font-weight:700;fill:var(--ink)">${esc(s.sheetNo || '')}</text>`;

    out += `</g>`;
  }

  out += `</g>`;
  return out;
}

// បង្កើតផ្ទាំង UI សម្រាប់កំណត់ទំហំក្រដាស (Sheet Settings Dialog)
export function sheetSettingsUI() {
  const s = ensureSheet();
  const m = getSheetMetrics();
  const isEn = state.opt?.lang === 'en';
  const sizes = ['A4', 'A3', 'A2', 'A1', 'A0', 'Custom'];

  const sizeBtns = sizes.map(sz =>
    `<button type="button" class="sh-sz-btn ${s.size === sz ? 'act' : ''}" data-sh-size="${sz}">${sz}</button>`
  ).join('');

  return `<style id="sh-dlg-css">
    #mb .sh-hdr-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
    #mb .sh-hdr-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:var(--ink)}
    #mb .sh-sub{font-size:12px;color:var(--muted);margin-bottom:12px}
    #mb .sh-lbl{font-size:12px;font-weight:700;color:var(--muted);margin:10px 0 6px}
    #mb .sh-sz-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    #mb .sh-sz-btn{border:1px solid var(--grid);background:var(--bg);color:var(--ink);padding:9px 6px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;transition:all .15s}
    #mb .sh-sz-btn.act{background:var(--accent);color:#fff!important;border-color:var(--accent);box-shadow:0 3px 10px color-mix(in srgb,var(--accent) 35%,transparent)}
    #mb .sh-orient-col{display:flex;flex-direction:column;gap:7px}
    #mb .sh-or-btn{width:100%;border:1px solid var(--grid);background:var(--bg);color:var(--ink);padding:10px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;transition:all .15s}
    #mb .sh-or-btn.act{background:var(--accent);color:#fff!important;border-color:var(--accent)}
    #mb .sh-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px}
    #mb .sh-fld{display:flex;flex-direction:column;gap:3px}
    #mb .sh-fld span{font-size:11px;font-weight:600;color:var(--muted)}
    #mb .sh-fld input{width:100%;padding:7px 9px;border-radius:8px;border:1px solid var(--grid);background:var(--bg);color:var(--ink);font-size:13px}
    #mb .sh-sw{position:relative;display:inline-block;width:46px;height:26px;flex:none;cursor:pointer}
    #mb .sh-sw input{opacity:0;width:0;height:0;position:absolute}
    #mb .sh-sw i{position:absolute;inset:0;background:color-mix(in srgb,var(--muted) 35%,var(--bg));border-radius:99px;transition:background .2s}
    #mb .sh-sw i::before{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .2s}
    #mb .sh-sw input:checked+i{background:var(--accent)}
    #mb .sh-sw input:checked+i::before{transform:translateX(20px)}
  </style>
  <div class="sh-hdr-row">
    <div class="sh-hdr-title">📄 <span>${isEn ? 'Sheet' : 'ស៊ុមក្រដាសប្លង់ (Sheet)'}</span></div>
    <label class="sh-sw"><input type="checkbox" id="sh-en" ${s.enabled ? 'checked' : ''}><i></i></label>
  </div>
  <div class="sh-sub">${isEn ? 'Visual framing guide (does not crop the canvas).' : 'ស៊ុមណែនាំទំហំក្រដាសប្លង់តាមស្តង់ដារ ISO 5457 (មិនកាត់ផ្តាច់ផ្ទាំងគូរឡើយ)។'}</div>

  <div class="sh-lbl">${isEn ? 'Size' : 'ទំហំក្រដាស (Size)'}</div>
  <div class="sh-sz-grid">${sizeBtns}</div>

  ${s.size === 'Custom' ? `
    <div class="sh-grid2">
      <div class="sh-fld"><span>${isEn ? 'Width (mm)' : 'ទទឹង (mm)'}</span><input type="number" id="sh-cw" min="100" max="2000" value="${s.customW}"></div>
      <div class="sh-fld"><span>${isEn ? 'Height (mm)' : 'កម្ពស់ (mm)'}</span><input type="number" id="sh-ch" min="100" max="2000" value="${s.customH}"></div>
    </div>
  ` : ''}

  <div class="sh-lbl">${isEn ? 'Orientation' : 'ទិសក្រដាស (Orientation)'}</div>
  <div class="sh-orient-col">
    <button type="button" class="sh-or-btn ${s.orient === 'portrait' ? 'act' : ''}" data-sh-or="portrait">${isEn ? 'Portrait' : 'បញ្ឈរ (Portrait)'}</button>
    <button type="button" class="sh-or-btn ${s.orient === 'landscape' ? 'act' : ''}" data-sh-or="landscape">${isEn ? 'Landscape' : 'ផ្ដេក (Landscape)'}</button>
  </div>

  <div style="font-size:12px;color:var(--muted);margin-top:10px;padding-bottom:10px;border-bottom:1px solid var(--grid)">
    Reference grid (ISO 5457): <b>${m.cols} × ${m.rows}</b> (${m.mmW} × ${m.mmH} mm)
  </div>

  <div class="sh-hdr-row" style="margin-top:12px">
    <div class="sh-hdr-title" style="font-size:15px">🗂 <span>${isEn ? 'Title block' : 'តារាងព័ត៌មានប្លង់ (Title Block)'}</span></div>
    <label class="sh-sw"><input type="checkbox" id="sh-tb" ${s.titleBlock ? 'checked' : ''}><i></i></label>
  </div>

  <div id="sh-tb-fields" style="display:${s.titleBlock ? 'block' : 'none'}">
    <div class="sh-fld" style="margin-top:6px"><span>${isEn ? 'Title' : 'ចំណងជើងប្លង់ (Title)'}</span><input id="sh-title" value="${esc(s.title)}"></div>
    <div class="sh-grid2">
      <div class="sh-fld"><span>Doc No.</span><input id="sh-doc" value="${esc(s.docNo)}"></div>
      <div class="sh-fld"><span>${isEn ? 'Date' : 'កាលបរិច្ឆេទ (Date)'}</span><input type="date" id="sh-date" value="${esc(s.date)}"></div>
    </div>
    <div class="sh-grid2">
      <div class="sh-fld"><span>${isEn ? 'Author' : 'អ្នកគូរប្លង់ (Author)'}</span><input id="sh-auth" value="${esc(s.author)}"></div>
      <div class="sh-fld"><span>Rev</span><input id="sh-rev" value="${esc(s.rev)}"></div>
    </div>
    <div class="sh-grid2">
      <div class="sh-fld"><span>Sheet No.</span><input id="sh-no" value="${esc(s.sheetNo)}"></div>
    </div>
  </div>`;
}

// ភ្ជាប់ Event ក្នុងផ្ទាំងកំណត់ទំហំក្រដាស
export function bindSheetSettings(onUpdate) {
  const s = ensureSheet();
  const rerender = () => {
    Q('#mb').innerHTML = sheetSettingsUI();
    bindSheetSettings(onUpdate);
    if (onUpdate) onUpdate();
  };

  const en = Q('#sh-en');
  if (en) en.onchange = () => { s.enabled = en.checked; if (onUpdate) onUpdate(true); };

  const tb = Q('#sh-tb');
  if (tb) tb.onchange = () => { s.titleBlock = tb.checked; rerender(); };

  document.querySelectorAll('[data-sh-size]').forEach(btn => {
    btn.onclick = () => {
      s.size = btn.dataset.shSize;
      s.enabled = true;
      rerender();
      if (onUpdate) onUpdate(true);
    };
  });

  document.querySelectorAll('[data-sh-or]').forEach(btn => {
    btn.onclick = () => {
      s.orient = btn.dataset.shOr;
      s.enabled = true;
      rerender();
      if (onUpdate) onUpdate(true);
    };
  });

  const bindInp = (id, key, isNum = false) => {
    const el = Q('#' + id);
    if (el) el.oninput = () => {
      s[key] = isNum ? Math.max(100, Number(el.value) || 200) : el.value;
      if (onUpdate) onUpdate();
    };
  };
  bindInp('sh-cw', 'customW', true);
  bindInp('sh-ch', 'customH', true);
  bindInp('sh-title', 'title');
  bindInp('sh-doc', 'docNo');
  bindInp('sh-date', 'date');
  bindInp('sh-auth', 'author');
  bindInp('sh-rev', 'rev');
  bindInp('sh-no', 'sheetNo');
}