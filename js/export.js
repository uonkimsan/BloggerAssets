/* ==========================================================================
   ឯកសារ៖ js/export.js
   តួនាទី៖ នាំចេញប្លង់សៀគ្វីជា PDF កម្រិត HD, រូបភាព PNG (ផ្ទៃថ្លា Transparent)
          និង JPG (ផ្ទៃសស្អាត) ដោយដកផ្ទៃ Background និងក្រឡាចត្រង្គ Canvas ចេញទាំងស្រុង
   ========================================================================== */
import { state, Q, esc } from './state.js';
import { G } from './components.js';
import { getSheetMetrics, ensureSheet } from './sheet.js';
import { draw } from './renderer.js';
import { refresh as refreshShell } from './shell.js';

// គណនាព្រំដែន (Bounding Box) នៃសៀគ្វី ឬស៊ុមក្រដាស ISO 5457
function getExportBounds(scope = 'auto') {
  const useSheet = scope === 'sheet' || (scope === 'auto' && state.sheet?.enabled);
  if (useSheet) {
    const m = getSheetMetrics(G);
    return { x: m.x0 - 10, y: m.y0 - 10, w: m.W + 20, h: m.H + 20, isSheet: true, metrics: m };
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  state.els.forEach(e => {
    minX = Math.min(minX, (e.x - 3) * G);
    minY = Math.min(minY, (e.y - 4) * G);
    maxX = Math.max(maxX, (e.x + 6) * G);
    maxY = Math.max(maxY, (e.y + 6) * G);
  });
  state.wires.forEach(([x1, y1, x2, y2]) => {
    minX = Math.min(minX, Math.min(x1, x2) * G - 30);
    minY = Math.min(minY, Math.min(y1, y2) * G - 30);
    maxX = Math.max(maxX, Math.max(x1, x2) * G + 30);
    maxY = Math.max(maxY, Math.max(y1, y2) * G + 30);
  });

  if (!isFinite(minX)) {
    return { x: -60, y: -60, w: 900, h: 650, isSheet: false, metrics: getSheetMetrics(G) };
  }
  const pad = 45;
  return {
    x: minX - pad,
    y: minY - pad,
    w: (maxX - minX) + pad * 2,
    h: (maxY - minY) + pad * 2,
    isSheet: false,
    metrics: getSheetMetrics(G)
  };
}

// បង្កើត SVG ស្អាតសម្រាប់នាំចេញ (ដកផ្ទៃ Background Canvas, ក្រឡា Grid និងប្រអប់ Select ចេញ 100%)
function buildCleanExportSvg({ scope = 'auto', scale = 3, lightInk = true } = {}) {
  const svg = Q('#cv');
  const bounds = getExportBounds(scope);
  const cs = getComputedStyle(document.documentElement);

  // កំណត់ពណ៌សម្រាប់បោះពុម្ព/នាំចេញ៖ បើ lightInk=true ប្តូរខ្សែនិមិត្តសញ្ញាទៅជាពណ៌ខ្មៅ/ដិតច្បាស់លើផ្ទៃស ឬផ្ទៃថ្លា
  const varNames = ['--ink', '--muted', '--off', '--on', '--lamp', '--danger', '--accent', '--tag', '--pin', '--tmdot'];
  const varMap = {};
  varNames.forEach(v => {
    const val = cs.getPropertyValue(v).trim();
    if (val) varMap[v] = val;
  });

  if (lightInk) {
    varMap['--ink'] = '#0f172a';
    varMap['--muted'] = '#475569';
    varMap['--off'] = '#1e293b';
    varMap['--tmdot'] = '#ffffff';
  }
  const varsCss = Object.entries(varMap).map(([k, v]) => `${k}:${v}`).join(';');

  let svgRules = '';
  for (const sh of document.styleSheets) {
    try {
      for (const rule of sh.cssRules) {
        if (rule.cssText && rule.cssText.startsWith('svg')) svgRules += rule.cssText + '\n';
      }
    } catch (_) {}
  }
  if (document.body.classList.contains('hide-tags')) {
    svgRules += 'svg text.tag-txt, svg text.tm-pin { display: none !important; }\n';
  }

  const clone = svg.cloneNode(true);
  // លុបផ្ទៃក្រឡាចត្រង្គ Canvas (rect ដែលប្រើ fill:url(#g)) និង pattern #g ចេញទាំងស្រុង
  clone.querySelectorAll('rect').forEach(r => {
    const st = r.getAttribute('style') || '';
    if (st.includes('url(#g)')) r.remove();
  });
  const gridPat = clone.querySelector('#g');
  if (gridPat) gridPat.remove();

  // លុបពន្លឺ Select ពណ៌ទឹកក្រូចចេញដើម្បីឱ្យប្លង់ស្អាតឥតខ្ចោះ
  clone.querySelectorAll('.sel').forEach(g => g.classList.remove('sel'));

  // ប្រសិនបើមាន Title Block ឱ្យប្រើផ្ទៃសសុទ្ធសម្រាប់ប្រអប់ Title Block
  clone.querySelectorAll('.iso-titleblock rect').forEach(r => {
    const st = r.getAttribute('style') || '';
    if (st.includes('var(--panel)')) {
      r.setAttribute('style', st.replace(/fill:var\(--panel\);fill-opacity:[^;]+;/g, lightInk ? 'fill:#ffffff;fill-opacity:1;' : 'fill:none;'));
    }
  });

  const outW = Math.round(bounds.w * scale);
  const outH = Math.round(bounds.h * scale);

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`);
  clone.setAttribute('width', String(outW));
  clone.setAttribute('height', String(outH));
  clone.setAttribute('style', varsCss);
  clone.insertAdjacentHTML('afterbegin', `<style>${svgRules}</style>`);

  const svgStr = new XMLSerializer().serializeToString(clone);
  return { svgStr, outW, outH, bounds };
}

// បំប្លែង SVG ទៅជា Canvas HD (គ្មានផ្ទៃ Background សម្រាប់ PNG ឬផ្ទៃសសុទ្ធសម្រាប់ JPG/PDF)
function renderSvgToHdCanvas(opts) {
  return new Promise((resolve, reject) => {
    const { svgStr, outW, outH, bounds } = buildCleanExportSvg(opts);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = outW;
        cv.height = outH;
        const ctx = cv.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // សម្រាប់ JPG និង PDF ត្រូវដាក់ផ្ទៃសសុទ្ធ (#ffffff) ជំនួសផ្ទៃខ្មៅរបស់ Canvas; ឯ PNG រក្សាផ្ទៃថ្លា (Transparent) 100%
        if (opts.bgColor) {
          ctx.fillStyle = opts.bgColor;
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        URL.revokeObjectURL(url);
        resolve({ canvas: cv, outW, outH, bounds });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = err => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ១. នាំចេញជារូបភាព PNG (ផ្ទៃថ្លា Transparent 100% - ឥតជាប់ផ្ទៃ Background Canvas)
export async function exportPNG(opts = {}) {
  const { canvas } = await renderSvgToHdCanvas({
    scope: opts.scope || 'auto',
    scale: opts.scale || 3,
    lightInk: opts.lightInk !== false,
    bgColor: null // ផ្ទៃថ្លា Transparent
  });
  const name = (state.proj || 'SimuMCC_Circuit').replace(/[\\/:*?"<>|]/g, '_') + '.png';
  await new Promise(res => canvas.toBlob(b => { if (b) triggerDownload(b, name); res(); }, 'image/png'));
}

// ២. នាំចេញជារូបភាព JPG កម្រិត HD (ផ្ទៃសសុទ្ធ ឥតជាប់ផ្ទៃ Background Canvas)
export async function exportJPG(opts = {}) {
  const { canvas } = await renderSvgToHdCanvas({
    scope: opts.scope || 'auto',
    scale: opts.scale || 3,
    lightInk: opts.lightInk !== false,
    bgColor: '#ffffff' // ផ្ទៃសស្អាតសម្រាប់ JPG
  });
  const name = (state.proj || 'SimuMCC_Circuit').replace(/[\\/:*?"<>|]/g, '_') + '.jpg';
  await new Promise(res => canvas.toBlob(b => { if (b) triggerDownload(b, name); res(); }, 'image/jpeg', 0.96));
}

// ៣. បង្កើតឯកសារ PDF ផ្ទាល់ (Native Binary PDF 1.4 ដោយមិនពឹងផ្អែក Library ខាងក្រៅ - កម្រិត HD 300 DPI)
export async function exportPDF(opts = {}) {
  const { canvas, outW, outH, bounds } = await renderSvgToHdCanvas({
    scope: opts.scope || 'auto',
    scale: opts.scale || 3.5,
    lightInk: true,
    bgColor: '#ffffff'
  });

  // ទាញយកទិន្នន័យរូបភាព JPEG គុណភាពខ្ពស់ (0.96) ដើម្បីបង្កប់ចូលក្នុង PDF Stream
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const b64 = jpegDataUrl.split(',')[1];
  const binStr = atob(b64);
  const imgBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) imgBytes[i] = binStr.charCodeAt(i);

  // គណនាទំហំទំព័រ PDF គិតជា Points (1 mm = 2.83465 pt)
  const mmW = bounds.metrics.mmW || 297;
  const mmH = bounds.metrics.mmH || 210;
  let pageW = +(mmW * 2.83465).toFixed(2);
  let pageH = +(mmH * 2.83465).toFixed(2);

  // បើមិនប្រើស៊ុមក្រដាស Sheet ទេ ឱ្យទិសទំព័រ PDF បត់បែនតាមរាងសៀគ្វី (Portrait ឬ Landscape)
  if (!bounds.isSheet) {
    const isCircuitPortrait = outH > outW;
    const longSide = Math.max(pageW, pageH);
    const shortSide = Math.min(pageW, pageH);
    pageW = isCircuitPortrait ? shortSide : longSide;
    pageH = isCircuitPortrait ? longSide : shortSide;
  }

  // តម្រឹមរូបភាពឱ្យពេញទំព័រ PDF ដោយរក្សាសមាមាត្រ (Aspect Ratio) ឥតខូចទ្រង់ទ្រាយ
  const margin = bounds.isSheet ? 8 : 24;
  const availW = pageW - margin * 2;
  const availH = pageH - margin * 2;
  const ratio = Math.min(availW / outW, availH / outH);
  const drawW = +(outW * ratio).toFixed(2);
  const drawH = +(outH * ratio).toFixed(2);
  const drawX = +((pageW - drawW) / 2).toFixed(2);
  const drawY = +((pageH - drawH) / 2).toFixed(2);

  const enc = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const xref = [0];

  const pushStr = s => {
    const b = enc.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = b => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n');

  // Object 1: Catalog
  xref.push(offset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  xref.push(offset);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Object 3: Page
  xref.push(offset);
  pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

  // Object 4: Image XObject (DCTDecode JPEG HD)
  xref.push(offset);
  pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${outW} /Height ${outH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  pushBytes(imgBytes);
  pushStr('\nendstream\nendobj\n');

  // Object 5: Content Stream
  const contentStream = `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/Im0 Do\nQ\n`;
  xref.push(offset);
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // Cross-reference Table
  const xrefStart = offset;
  pushStr(`xref\n0 ${xref.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < xref.length; i++) {
    pushStr(String(xref[i]).padStart(10, '0') + ' 00000 n \n');
  }
  pushStr(`trailer\n<< /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  const pdfBlob = new Blob(chunks, { type: 'application/pdf' });
  const name = (state.proj || 'SimuMCC_Circuit').replace(/[\\/:*?"<>|]/g, '_') + '.pdf';
  triggerDownload(pdfBlob, name);
}

// ផ្ទាំង UI ជម្រើសនាំចេញ (Export Dialog: PDF HD, PNG Transparent, JPG)
export function exportUI() {
  const isEn = state.opt?.lang === 'en';
  const s = ensureSheet();
  const hasSheet = !!s.enabled;
  return `<style id="exp-ui-css">
    #mb .exp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
    #mb .exp-card{display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 6px;border-radius:11px;border:1px solid var(--grid);background:var(--bg);color:var(--ink);cursor:pointer;font-weight:700;transition:all .15s}
    #mb .exp-card:hover{border-color:var(--accent);transform:translateY(-1px)}
    #mb .exp-card b{font-size:14px}
    #mb .exp-card small{font-size:10.5px;color:var(--muted);font-weight:500;text-align:center}
    #mb .exp-opt{background:var(--bg);border:1px solid var(--grid);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:9px;margin-bottom:10px}
    #mb .exp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px}
    #mb .exp-row select{padding:5px 8px;border-radius:7px;border:1px solid var(--grid);background:var(--panel);color:var(--ink);font-size:12.5px;font-weight:600}
  </style>
  <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
    ${isEn
      ? 'Export clean circuit diagrams without dark canvas background or grid lines:'
      : 'នាំចេញប្លង់សៀគ្វីស្អាត ១០០% ដោយដកផ្ទៃ Background និងក្រឡាចត្រង្គ Canvas ចេញ៖'}
  </div>

  <div class="exp-opt">
    <label class="exp-row" for="exp-en-sheet" style="cursor:pointer">
      <span><b>📄 ${isEn ? 'Enable Sheet Frame (ISO 5457)' : 'បើកស៊ុមក្រដាសប្លង់ (Enable Sheet)'}</b></span>
      <input type="checkbox" id="exp-en-sheet" ${hasSheet ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)">
    </label>
    <div class="exp-row">
      <span><b>📐 ${isEn ? 'Paper Size' : 'ទំហំក្រដាស (Size)'}</b></span>
      <select id="exp-sheet-sz">
        ${['A4', 'A3', 'A2', 'A1', 'A0'].map(sz => `<option value="${sz}" ${s.size === sz ? 'selected' : ''}>${sz} (${s.orient === 'portrait' ? 'Portrait' : 'Landscape'})</option>`).join('')}
      </select>
    </div>
    <div class="exp-row">
      <span><b>✨ ${isEn ? 'HD Resolution' : 'កម្រិតភាពច្បាស់ (HD)'}</b></span>
      <select id="exp-scale">
        <option value="2">HD (2x)</option>
        <option value="3" selected>Full HD (3x - ណែនាំ)</option>
        <option value="4">Ultra HD (4x - ច្បាស់បំផុត)</option>
      </select>
    </div>
    <div class="exp-row">
      <span><b>🖨 ${isEn ? 'Line Color Style' : 'ពណ៌ខ្សែ & និមិត្តសញ្ញា'}</b></span>
      <select id="exp-ink">
        <option value="light" selected>${isEn ? 'Print Ink (Dark lines)' : 'ពណ៌ដិតច្បាស់សម្រាប់បោះពុម្ព'}</option>
        <option value="theme">${isEn ? 'Current Theme Colors' : 'តាមពណ៌ Theme បច្ចុប្បន្ន'}</option>
      </select>
    </div>
  </div>

  <div class="exp-grid">
    <button type="button" class="exp-card" id="do-exp-pdf" style="border-color:var(--accent)">
      <span style="font-size:24px">📕</span>
      <b>PDF (HD)</b>
      <small>${isEn ? 'Print Ready A4/A3' : 'ច្បាស់កម្រិតបោះពុម្ព'}</small>
    </button>
    <button type="button" class="exp-card" id="do-exp-png">
      <span style="font-size:24px">🖼️</span>
      <b>PNG</b>
      <small>${isEn ? 'Transparent BG' : 'ផ្ទៃថ្លាឥត Background'}</small>
    </button>
    <button type="button" class="exp-card" id="do-exp-jpg">
      <span style="font-size:24px">📷</span>
      <b>JPG (HD)</b>
      <small>${isEn ? 'Clean White BG' : 'ផ្ទៃសស្អាត ឥតក្រឡា'}</small>
    </button>
  </div>`;
}

export function bindExportUI(onDone) {
  const s = ensureSheet();
  const chkSheet = Q('#exp-en-sheet');
  const selSz = Q('#exp-sheet-sz');

  if (chkSheet) {
    chkSheet.onchange = () => {
      s.enabled = chkSheet.checked;
      window.__simuSheet = s;
      draw();
      refreshShell();
    };
  }
  if (selSz) {
    selSz.onchange = () => {
      s.size = selSz.value;
      if (chkSheet && !chkSheet.checked) {
        chkSheet.checked = true;
        s.enabled = true;
      }
      window.__simuSheet = s;
      draw();
      refreshShell();
    };
  }

  const getOpts = () => ({
    scope: (Q('#exp-en-sheet')?.checked) ? 'sheet' : 'circuit',
    scale: Number(Q('#exp-scale')?.value) || 3,
    lightInk: (Q('#exp-ink')?.value || 'light') === 'light'
  });

  const btnPdf = Q('#do-exp-pdf');
  if (btnPdf) btnPdf.onclick = async () => {
    const o = getOpts();
    if (onDone) onDone('PDF');
    await exportPDF(o);
  };

  const btnPng = Q('#do-exp-png');
  if (btnPng) btnPng.onclick = async () => {
    const o = getOpts();
    if (onDone) onDone('PNG');
    await exportPNG(o);
  };

  const btnJpg = Q('#do-exp-jpg');
  if (btnJpg) btnJpg.onclick = async () => {
    const o = getOpts();
    if (onDone) onDone('JPG');
    await exportJPG(o);
  };
}