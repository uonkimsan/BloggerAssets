/* ==========================================================================
   ឯកសារ៖ js/renderer.js
   តួនាទី៖ គូរក្រឡាចត្រង្គ ខ្សែភ្លើង គ្រាប់ស្វ៊ែអេឡិចត្រុងរត់តាមខ្សែ ឧបករណ៍ SVG និងលេខជើង
   ========================================================================== */
import { state, Q, esc } from './state.js';
import { G, COL, D, rot, tp, cond, pinOf } from './components.js';
import { buildPolylines, makeHops, polyPath } from './wiring.js';
import { computeFlow, polyDir } from './flow.js';
import { playSfx } from './sound.js';

// គូរសៀគ្វីទាំងមូលឡើងវិញលើផ្ទាំង SVG
export function draw() {
  const svg = Q('#cv');
  if (!svg) return;
  const r = svg.getBoundingClientRect();
  const W = (r.width || 800) / state.v.k;
  const H = (r.height || 600) / state.v.k;
  svg.setAttribute('viewBox', `${state.v.x} ${state.v.y} ${W} ${H}`);

  // ក្រឡាចត្រង្គ 4×4 ដូច Simurelay៖ ក្រឡាធំមួយ = 4×4 ក្រឡាតូច (G = 30px, ក្រឡាធំ = 120px, 2 ក្រឡាធំ = 8 កូនក្រឡាតូច)
  const M = 4 * G, showMinor = state.v.k >= 0.4;
  let gridPattern;
  if (state.opt.grid == 'dots') {
    let dots = '';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if (!showMinor && (i || j)) continue;
      dots += `<circle cx="${i * G}" cy="${j * G}" r="${i || j ? 1.2 : 2.2}"/>`;
    }
    gridPattern = `<g style="fill:var(--grid);stroke:none">${dots}</g>`;
  } else {
    const minorD = [1, 2, 3].map(i => `M${i * G} 0V${M}M0 ${i * G}H${M}`).join('');
    gridPattern = (showMinor ? `<path d="${minorD}" style="fill:none;stroke:var(--grid);stroke-width:0.9;opacity:.55"/>` : '') +
                  `<path d="M0 0H${M}M0 ${M}H${M}M0 0V${M}M${M} 0V${M}" style="fill:none;stroke:var(--grid);stroke-width:1.4"/>`;
  }

  // គូរចំណុចក្រឡាចត្រង្គ (Grid) និង Filter ពន្លឺសម្រាប់គ្រាប់ស្វ៊ែអេឡិចត្រុង
  let h = `<defs>` +
          `<pattern id="g" width="${M}" height="${M}" patternUnits="userSpaceOnUse">${gridPattern}</pattern>` +
          `<filter id="eglow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
          `</defs>` +
          (state.opt.grid && state.opt.grid != 'none' ? `<rect x="${state.v.x}" y="${state.v.y}" width="${W}" height="${H}" style="fill:url(#g);stroke:none"/>` : '');

  // បន្ទាត់ណែនាំតម្រឹមពេលអូសឧបករណ៍
  (state.guides || []).forEach(g => {
    const st = g.hit ? 'stroke:#0ea5e9;stroke-width:2;opacity:.9' : 'stroke:#7dd3fc;stroke-width:1.5;stroke-dasharray:8 6;opacity:.65';
    h += g.k == 'v' ? `<line x1="${g.v * G}" y1="${state.v.y}" x2="${g.v * G}" y2="${state.v.y + H}" style="${st}"/>`
                    : `<line x1="${state.v.x}" y1="${g.v * G}" x2="${state.v.x + W}" y2="${g.v * G}" style="${st}"/>`;
  });

  // រាប់ចំនួនខ្សែដែលប្រសព្វគ្នាដើម្បីគូរគ្រាប់ចំណុចតភ្ជាប់ (T-Junction Dot)
  const deg = {};
  state.wires.forEach(([x1, y1, x2, y2]) => {
    deg[x1 + ',' + y1] = (deg[x1 + ',' + y1] || 0) + 1;
    deg[x2 + ',' + y2] = (deg[x2 + ',' + y2] || 0) + 1;
  });

  // កំណត់ពណ៌ខ្សែភ្លើងតាមហ្វាស
  const col = k => {
    if (!state.live) return 'var(--off)';
    const n = [...state.live.nm(k)];
    if (!n.length) return 'var(--off)';
    if (n.length === 1) return COL[n[0]];
    if (n.length === 2 && n.includes('N') && n.includes('PE')) {
      return (flow && flow.peBranch && flow.peBranch.has(k)) ? COL.PE : COL.N;
    }
    return '#ef4444';
  };

  // គូរខ្សែភ្លើងជា polyline ជាប់គ្នា ជាមួយគ្រាប់ស្វ៊ែអេឡិចត្រុងសេរីមូលរត់លើខ្សែ
  const termKeys = new Set(state.els.flatMap(tp).map(p => p[0] + ',' + p[1]));
  const flow = (state.sim && state.live && state.opt.flow !== false) ? computeFlow(state, D, tp) : null;
  const electronPhase = ((state.flowT || 0) * 64) % 36;
  const hops = makeHops(state.wires, termKeys);
  buildPolylines(state.wires, termKeys).forEach(pl => {
    const d = polyPath(pl.pts, hops), sel = state.selW >= 0 && pl.idx.includes(state.selW);
    const fd = sel ? 0 : polyDir(flow, pl);
    const k0 = pl.pts[0][0] + ',' + pl.pts[0][1];
    const k1 = pl.pts[pl.pts.length - 1][0] + ',' + pl.pts[pl.pts.length - 1][1];
    const isPeSeg = flow && flow.peBranch && (flow.peBranch.has(k0) || flow.peBranch.has(k1));
    const wCol = sel ? '#f59e0b' : (isPeSeg ? COL.PE : col(k0));
    if (sel) h += `<path d="${d}" style="fill:none;stroke:#f59e0b;stroke-width:12;opacity:.3;stroke-linecap:round;stroke-linejoin:round"/>`;
    h += `<path class="w" d="${d}" style="fill:none;stroke:${wCol};stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round"/>`;
    // គ្រាប់ស្វ៊ែអេឡិចត្រុងសេរីមូលរត់តាមខ្សែភ្លើង (Free Electron Spheres)
    if (fd) {
      const off = (fd > 0 ? -electronPhase : electronPhase).toFixed(2);
      h += `<path d="${d}" style="fill:none;stroke:#fef08a;stroke-width:10;opacity:0.42;stroke-linecap:round;stroke-dasharray:0.1 35.9;stroke-dashoffset:${off};pointer-events:none"/>`;
      h += `<path d="${d}" style="fill:none;stroke:#ffffff;stroke-width:5;stroke-linecap:round;stroke-dasharray:0.1 35.9;stroke-dashoffset:${off};pointer-events:none"/>`;
    }
  });
  Object.keys(deg).forEach(k => { if (deg[k] > 2) { const [x, y] = k.split(','); h += `<circle class="dot" cx="${x * G}" cy="${y * G}" r="4.8" style="fill:${col(k)}"/>`; } });

  // រចនាបថអក្សរពីការកំណត់ទូទៅ (Settings: Font Family, Size, Bold, Italic, Underline)
  const tagFontSize = Math.min(36, Math.max(10, Number(state.opt.tagSize) || 18));
  const tagFontFamily = state.opt.fontFamily || "'Noto Sans Khmer', system-ui, sans-serif";
  const tagFontWeight = state.opt.fontBold === false ? '400' : '700';
  const tagFontStyle = state.opt.fontItalic ? 'italic' : 'normal';
  const tagTextDec = state.opt.fontUnderline ? 'underline' : 'none';
  const tagCss = `font-size:${tagFontSize}px;font-family:${tagFontFamily};font-weight:${tagFontWeight};font-style:${tagFontStyle};text-decoration:${tagTextDec}`;
  const pinCss = `font-size:${Math.max(11, Math.round(tagFontSize * 0.82))}px;font-family:${tagFontFamily};font-weight:${tagFontWeight};font-style:${tagFontStyle}`;

  // គូរឧបករណ៍នីមួយៗ ឈ្មោះសម្គាល់ (Tag) និងលេខជើង (Pins)
  state.els.forEach(e => {
    const d = D[e.type];
    if (!d) return;
    const res = (state.sim && state.live && d.ld) ? state.live.en(e) : false;
    const st = {
      on: !!(res && res.on && !state.live.short),
      dir: res ? res.dir : 1,
      spd: res ? (res.spd || 1) : 1,
      cl: cond(e),
      pr: state.sim && state.pressed.has(e.id),
      tr: state.tripped.has(e.tag),
      a: state.ang
    };

    // គូរនិមិត្តសញ្ញាឧបករណ៍ (ពេលជ្រើសរើសនឹងប្តូរពណ៌តាម class="sel" ដោយមិនគូរប្រអប់ចុចៗ sel-box ឡើយ)
    h += `<g transform="translate(${e.x * G} ${e.y * G}) rotate(${e.r * 90})" class="${state.sel == e.id ? 'sel' : ''}">${d.d(e, st)}</g>`;

    if (d.pre !== undefined && e.tag) {
      const [b0, b1, b2, b3] = d.bb;
      const corners = [[b0, b1], [b2, b1], [b0, b3], [b2, b3]].map(([cx, cy]) => rot(cx, cy, e.r));
      const minX = Math.min(...corners.map(c => c[0]));
      const maxX = Math.max(...corners.map(c => c[0]));
      const minY = Math.min(...corners.map(c => c[1]));
      const maxY = Math.max(...corners.map(c => c[1]));
      const midY = (minY + maxY) / 2;

      const rawTag = e.tag.trim();
      const dispTag = rawTag.startsWith('-') ? rawTag : '-' + rawTag;
      const label = esc(dispTag);
      let timeStr = '';
      if (d.tm && state.sim && state.live && state.live.en(e)) {
        timeStr = `${Math.max(0, e.sec - (state.acc[e.id] || 0)).toFixed(1)}s`;
      }

      const rotPts = d.t.map(([px, py]) => rot(px, py, e.r));
      const isVerticalPins = d.t.length >= 2 &&
        Math.abs(d.t[0][0] - d.t[d.t.length - 1][0]) < 0.01 &&
        Math.abs(d.t[0][1] - d.t[d.t.length - 1][1]) > 0.5;
      const isMultiPole = !isVerticalPins && d.t.length >= 3;
      const isVertAligned = isVerticalPins ? (e.r % 2 === 0) : (e.r % 2 === 1 || d.k === 'M');

      const lockBadge = e.locked ? ' 🔒' : '';

      if (isMultiPole) {
        // ឧបករណ៍សៀគ្វីអានុភាពជើងច្រើន (Breaker, Contactor, Overload, Motor): ដាក់ Tag នៅខាងក្រៅជួរជើងជានិច្ច មិនចូលចន្លោះខ្សែ
        const pinLeftX = (rotPts.length ? Math.min(...rotPts.map(p => p[0])) * G : minX);
        const pinRightX = (rotPts.length ? Math.max(...rotPts.map(p => p[0])) * G : maxX);
        const pinTopY = (rotPts.length ? Math.min(...rotPts.map(p => p[1])) * G : minY);
        const pinBotY = (rotPts.length ? Math.max(...rotPts.map(p => p[1])) * G : maxY);
        const pinMidX = (pinLeftX + pinRightX) / 2;
        const pinMidY = (pinTopY + pinBotY) / 2;

        if (e.r === 0 || e.r === 2) {
          // ជើងនៅលើ-ក្រោម៖ ដាក់ Tag បញ្ឈរនៅខាងឆ្វេងក្រៅជើងបំផុត
          const txX = e.x * G + pinLeftX - 72;
          const txY = e.y * G + pinMidY;
          h += `<text x="${txX}" y="${txY}" text-anchor="middle" dominant-baseline="central" class="tag-txt" style="${tagCss}" transform="rotate(-90 ${txX} ${txY})">${label}${lockBadge}</text>`;
          if (timeStr) {
            const tmX = txX - 20;
            h += `<text x="${tmX}" y="${txY}" text-anchor="middle" dominant-baseline="central" class="tag-tm" style="font-size:16px" transform="rotate(-90 ${tmX} ${txY})">${timeStr}</text>`;
          }
        } else {
          // ពេលបង្វិល e.r === 1 ឬ 3 (ជើងនៅឆ្វេង-ស្តាំ)៖ ដាក់ Tag ផ្ដេកនៅខាងលើផុតនៃជួរជើង (ឆ្ងាយពីខ្សែជើង)
          const txX = e.x * G + pinMidX;
          const txY = e.y * G + pinTopY - 34;
          h += `<text x="${txX}" y="${txY}" text-anchor="middle" dominant-baseline="central" class="tag-txt" style="${tagCss}">${label}${lockBadge}</text>`;
          if (timeStr) {
            h += `<text x="${txX}" y="${txY - 20}" text-anchor="middle" dominant-baseline="central" class="tag-tm" style="font-size:16px">${timeStr}</text>`;
          }
        }
      } else if (isVertAligned) {
        const hasActuatorLeft = /btn|button|estop|emergency|roller|sw/i.test(e.type);
        let anchorX = e.x * G + minX;
        let centerY = midY;
        if (rotPts.length >= 1) {
          const pMinY = Math.min(...rotPts.map(p => p[1])) * G;
          const pMaxY = Math.max(...rotPts.map(p => p[1])) * G;
          anchorX = e.x * G + Math.min(...rotPts.map(p => p[0])) * G;
          if (Math.abs(pMaxY - pMinY) > 1) {
            centerY = (pMinY + pMaxY) / 2;
          }
        }
        const tagGap = hasActuatorLeft ? 85 : 65;
        const txX = anchorX - tagGap;
        const txY = e.y * G + centerY;
        h += `<text x="${txX}" y="${txY}" text-anchor="middle" dominant-baseline="central" class="tag-txt" style="${tagCss}" transform="rotate(-90 ${txX} ${txY})">${label}${lockBadge}</text>`;
        if (timeStr) {
          const tmX = txX - 20;
          h += `<text x="${tmX}" y="${txY}" text-anchor="middle" dominant-baseline="central" class="tag-tm" style="font-size:16px" transform="rotate(-90 ${tmX} ${txY})">${timeStr}</text>`;
        }
      } else {
        // ឧបករណ៍ផ្តេក / ជើងនៅលើ-ក្រោម៖ ដាក់ Tag នៅខាងលើឧបករណ៍
        let centerX = (minX + maxX) / 2;
        let anchorY = minY;
        if (rotPts.length >= 1) {
          centerX = ((Math.min(...rotPts.map(p => p[0])) + Math.max(...rotPts.map(p => p[0]))) / 2) * G;
          anchorY = Math.min(...rotPts.map(p => p[1])) * G;
        }
        const txX = e.x * G + centerX;
        const txY = e.y * G + anchorY - 24;
        h += `<text x="${txX}" y="${txY}" text-anchor="middle" class="tag-txt" style="${tagCss}">${label}${lockBadge}</text>`;
        if (timeStr) {
          h += `<text x="${txX}" y="${txY - 20}" text-anchor="middle" class="tag-tm" style="font-size:16px">${timeStr}</text>`;
        }
      }
    } else if (e.locked && !D[e.type]?.isText) {
      h += `<text x="${e.x * G + 24}" y="${e.y * G + 20}" style="font-size:16px">🔒</text>`;
    }

    tp(e).forEach(([a, b], idx) => {
      const isTapSel = !state.sim && state.tapWireStart && state.tapWireStart[0] === a && state.tapWireStart[1] === b;
      const isWireSel = !state.sim && state.mode && state.mode.k === 'wire' && ((state.mode.a[0] === a && state.mode.a[1] === b) || (state.mode.c[0] === a && state.mode.c[1] === b));
      const isTmActive = isTapSel || isWireSel;

      if (!state.sim) {
        if (isTmActive) {
          h += `<circle cx="${a * G}" cy="${b * G}" r="12" style="fill:#10b98133;stroke:#10b981;stroke-width:2.5;pointer-events:none"/>`;
          h += `<rect class="tm" x="${a * G - 5}" y="${b * G - 5}" width="10" height="10" rx="2" style="fill:#10b981;stroke:#ffffff;stroke-width:1.5"/>`;
        } else {
          h += `<rect class="tm" x="${a * G - 4}" y="${b * G - 4}" width="8" height="8" rx="1"/>`;
        }
      }
      const pn = pinOf(e, idx);
      if (state.opt.pins && pn) {
        const pinColStyle = isTmActive ? ';fill:#10b981;font-weight:800' : '';
        const isHorizPin = (e.r % 2 === 1);
        if (isHorizPin) {
          h += `<text x="${a * G}" y="${b * G - 14}" text-anchor="middle" dominant-baseline="central" class="tm-pin" style="${pinCss}${pinColStyle}">${esc(pn)}</text>`;
        } else if (d.k === 'P' || d.k === 'T' || d.k === 'M') {
          h += `<text x="${a * G - 10}" y="${b * G}" text-anchor="end" dominant-baseline="central" class="tm-pin" style="${pinCss}${pinColStyle}">${esc(pn)}</text>`;
        } else {
          h += `<text x="${a * G + 10}" y="${b * G}" text-anchor="start" dominant-baseline="central" class="tm-pin" style="${pinCss}${pinColStyle}">${esc(pn)}</text>`;
        }
      }
    });
  });

  // គូរខ្សែដាច់ៗពេលកំពុងអូសតភ្ជាប់ខ្សែថ្មី ជាមួយសញ្ញា Snap ពណ៌បៃតងពេលចំជើងឧបករណ៍
  if (state.mode && state.mode.k == 'wire') {
    const [x1, y1] = state.mode.a, [x2, y2] = state.mode.c;
    const isSnapped = termKeys.has(x2 + ',' + y2) || deg[x2 + ',' + y2] > 0;
    const snapCol = isSnapped ? '#10b981' : 'var(--accent)';
    h += `<path d="M${x1 * G} ${y1 * G}L${x2 * G} ${y2 * G}" style="stroke:${snapCol};stroke-width:4;stroke-dasharray:10 6"/>` +
         `<circle cx="${x2 * G}" cy="${y2 * G}" r="${isSnapped ? 11 : 13}" style="fill:${isSnapped ? '#10b98133' : 'none'};stroke:${snapCol};stroke-width:3.5"/>`;
  }

  // បង្ហាញសញ្ញាជើងចាប់ផ្តើម (Tap-to-Connect) ពេលប្រើលើទូរស័ព្ទដៃ
  if (state.tapWireStart && !state.sim) {
    const [tx, ty] = state.tapWireStart;
    h += `<circle cx="${tx * G}" cy="${ty * G}" r="13" style="fill:#10b98133;stroke:#10b981;stroke-width:3.5"/>`;
  }

  // របៀបគូរខ្សែ
  if (state.wireMode && !state.sim) {
    const c = state.wp ? '#22c55e' : '#f59e0b';
    state.els.forEach(e => tp(e).forEach(([a, b]) => { h += `<circle cx="${a * G}" cy="${b * G}" r="12" style="fill:none;stroke:${c};stroke-width:3"/>`; }));
    const base = state.wp || (state.mode && state.mode.k == 'wm' && state.mode.down ? [state.mode.down] : null);
    if (base) {
      const path = state.wcur ? [...base, state.wcur] : base;
      let d = `M${path[0][0] * G} ${path[0][1] * G}`;
      for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if (a[0] != b[0] && a[1] != b[1]) d += `L${b[0] * G} ${a[1] * G}`; d += `L${b[0] * G} ${b[1] * G}`; }
      h += `<path d="${d}" style="fill:none;stroke:var(--accent);stroke-width:4;stroke-dasharray:10 6"/>`;
      path.forEach(p => { h += `<circle cx="${p[0] * G}" cy="${p[1] * G}" r="7" style="fill:var(--accent);stroke:none"/>`; });
    }
  }

  svg.innerHTML = h;
}

// បំបែកខ្សែដែលមានចំណុច (x,y) នៅកណ្ដាល ដើម្បីឱ្យតភ្ជាប់បែប T-junction
function splitAt(x, y) {
  const out = [];
  state.wires.forEach(w => {
    const [a, b, c, d] = w;
    const inside = (a == c && x == a && y > Math.min(b, d) && y < Math.max(b, d)) ||
                   (b == d && y == b && x > Math.min(a, c) && x < Math.max(a, c));
    if (inside) out.push([a, b, x, y], [x, y, c, d]); else out.push(w);
  });
  state.wires = out;
}
export function splitAll() {
  state.wires.flatMap(w => [[w[0], w[1]], [w[2], w[3]]]).forEach(([x, y]) => splitAt(x, y));
}

// បន្ថែមខ្សែ polyline ថ្មីតាមចំណុច P
export function addPolyline(P) {
  const pts = P
    .map(([x, y]) => [Math.round(x * 2) / 2, Math.round(y * 2) / 2])
    .filter((p, i, arr) => i === 0 || p[0] !== arr[i - 1][0] || p[1] !== arr[i - 1][1]);
  if (pts.length < 2) return;
  const occ = new Set(state.els.flatMap(tp).map(p => p[0] + ',' + p[1]));
  state.wires.forEach(w => { occ.add(w[0] + ',' + w[1]); occ.add(w[2] + ',' + w[3]); });
  const seg = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (a[0] === b[0] || a[1] === b[1]) { seg.push([a[0], a[1], b[0], b[1]]); continue; }
    const c1 = [b[0], a[1]], c2 = [a[0], b[1]];
    const c = occ.has(c1 + '') && !occ.has(c2 + '') ? c2 : c1;
    occ.add(c + '');
    seg.push([a[0], a[1], c[0], c[1]], [c[0], c[1], b[0], b[1]]);
  }
  seg.forEach(w => state.wires.push(w));
  const f = pts[0], l = pts[pts.length - 1];
  splitAt(f[0], f[1]); splitAt(l[0], l[1]);
  state.selW = -1;
  playSfx('wire', 0.45);
}
export function addWire(a, b) { addPolyline([a, b]); }

// ជើងឧបករណ៍មានខ្សែភ្ជាប់ជានិច្ច
export function follow(e, fn) {
  const old = tp(e), refs = [];
  state.wires.forEach((w, i) => old.forEach((q, k) => {
    if (w[0] == q[0] && w[1] == q[1]) refs.push([i, 0, k]);
    if (w[2] == q[0] && w[3] == q[1]) refs.push([i, 2, k]);
  }));
  fn();
  const nw = tp(e);
  refs.forEach(([i, o, k]) => { state.wires[i][o] = nw[k][0]; state.wires[i][o + 1] = nw[k][1]; });
}

// ប្តូរខ្សែទ្រេតជាកែង 90° (L-shape)
export function fixWires() {
  const o = [];
  state.wires.forEach(w => {
    if (w[0] == w[2] && w[1] == w[3]) return;
    if (w[0] != w[2] && w[1] != w[3]) o.push([w[0], w[1], w[2], w[1]], [w[2], w[1], w[2], w[3]]);
    else o.push(w);
  });
  state.wires = o; state.selW = -1;
}

// តម្រឹមសៀគ្វីទាំងមូលឱ្យចំកណ្ដាលអេក្រង់
export function fitScreen() {
  const svg = Q('#cv');
  if (!state.els.length) {
    state.v = { x: -40, y: -40, k: 0.7 };
    draw();
    return;
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  state.els.forEach(e => {
    minX = Math.min(minX, (e.x - 1) * G);
    minY = Math.min(minY, (e.y - 2) * G);
    maxX = Math.max(maxX, (e.x + 4) * G);
    maxY = Math.max(maxY, (e.y + 4) * G);
  });
  const r = svg.getBoundingClientRect();
  const k = Math.min(1.0, Math.max(0.1, Math.min((r.width || 800) / (maxX - minX + 120), (r.height || 600) / (maxY - minY + 140))));
  state.v.k = k;
  state.v.x = (minX + maxX) / 2 - ((r.width || 800) / k) / 2;
  state.v.y = (minY + maxY) / 2 - ((r.height || 600) / k) / 2;
  draw();
}