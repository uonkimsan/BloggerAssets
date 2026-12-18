/* ==========================================================================
   ឯកសារ៖ js/symbols.js
   តួនាទី៖ ជំនួសនិមិត្តសញ្ញាចាស់ និងផ្គុំរូបភាព SVG ពី js/icons.js ចូលក្នុង D
          (ឈ្មោះ និងក្រុមបណ្ណាល័យត្រូវបានគ្រប់គ្រងដោយ js/library.js)
   ខ្នាត៖ G = 30px (១ កូនក្រឡាតូច), ១ ក្រឡាធំ = ៤ កូនក្រឡា = 120px, S = 1:1
   ========================================================================== */
import { state } from './state.js';
import { ICONS } from './icons.js';

export const ICON_OF = {
  srcL1: 'sourceL1', srcL2: 'sourceL2', srcL3: 'sourceL3',
  srcN: 'sourceN', srcPE: 'sourcePE', srcP: 'sourcePlus', srcM: 'sourceNegative',
  src3ph: 'sourceL1L2L3', srcNL1L2L3: 'sourceL1L2L3N',
  fuse: 'fuse1p',
  brk1: 'breaker1p', brk2: 'breaker2p', brk3: 'breaker3p',
  mbrk3: 'motorBreaker3p',
  ol3: 'overload3p', olNC: 'contactNC', olNO: 'contactNO',
  btnNO: 'buttonNO', btnNC: 'buttonNC', estop: 'emergencyNC', swNO: 'switchNO',
  coil: 'coil', timerOn: 'coilDelayOn', timerOff: 'coilDelayOff',
  conNO: 'contactNO', conNC: 'contactNC',
  tmNO: 'contactNODelayOn', tmNC: 'contactNCDelayOn',
  ct3: 'contactor3p',
  lamp: 'lamp', lampRun: 'lamp', lampStop: 'lamp', lampTrip: 'lamp', lampBlue: 'lamp', lampWhite: 'lamp',
  buzz: 'buzzer',
  mot1: 'motor1ph', mot3: 'motor3ph'
};

const ADOPT = new Set(['mbrk3', 'ol3', 'mot1', 'mot3']);
const SKIP_ICONS = new Set([
  'breaker', 'motor',
  'sourceL1', 'sourceL2', 'sourceL3', 'sourceN', 'sourcePE',
  'sourcePlus', 'sourceNegative', 'sourceL1L2L3',
  'fuse1p', 'breaker1p', 'breaker2p', 'breaker3p', 'motorBreaker3p',
  'overload3p', 'buttonNO', 'buttonNC', 'emergencyNC', 'switchNO',
  'coil', 'coilDelayOn', 'coilDelayOff', 'contactNO', 'contactNC',
  'contactNODelayOn', 'contactNCDelayOn', 'contactor3p',
  'lamp', 'buzzer', 'motor1ph', 'motor3ph'
]);

const SIM = {
  lamp: 'var(--lamp)', lampRun: '#10b981', lampStop: '#ef4444',
  lampTrip: '#f59e0b', lampBlue: '#3b82f6', lampWhite: '#f8fafc',
  buzz: 'var(--lamp)'
};

const ROT = {
  0:   (x, y) => [x, y],
  90:  (x, y) => [-y, x],
  180: (x, y) => [-x, -y],
  270: (x, y) => [y, -x]
};

function fallbackCategory(name, ic) {
  const n = name.toLowerCase();
  if (n.startsWith('source') || n === 'battery' || n.startsWith('generator') || n.startsWith('powersupply') || ic.cat === 'sources') return 'S';
  if (n.startsWith('motor') && !n.startsWith('motorbreaker')) return 'M';
  if (n.startsWith('breaker') || n.startsWith('tmbreaker') || n.startsWith('rcbo') || n.startsWith('rccb') || n.startsWith('motorbreaker') || n.startsWith('fuse') || n.startsWith('isolator') || n.startsWith('overload') || n.startsWith('phasefailure') || ic.cat === 'protections') return 'P';
  if (n.startsWith('button') || n.startsWith('switch') || n.startsWith('emergency') || n.startsWith('roller') || ic.cat === 'switches') return 'W';
  if (n.startsWith('coil') || ic.cat === 'coils') return 'C';
  if (n.startsWith('contact') || ic.cat === 'auxiliaries') return 'A';
  if (n.startsWith('contactor') || ic.cat === 'contactors') return 'T';
  if (n.startsWith('lamp') || n.startsWith('buzzer') || n.startsWith('siren') || n.startsWith('ring') || ic.cat === 'loads') return 'L';
  return 'X';
}

function fallbackPrefix(name, k) {
  const n = name.toLowerCase();
  if (n === 'phasefailure') return 'U';
  if (n.startsWith('arrow')) return 'X';
  if (n === 'diode') return 'V';
  if (n.startsWith('generator')) return 'G';
  if (n === 'battery') return 'GB';
  if (n.startsWith('powersupply')) return 'UG';
  if (k === 'S' || k === 'X') return undefined;
  if (k === 'M') return 'M';
  if (k === 'L') return (n.includes('buzzer') || n.includes('siren') || n.includes('ring')) ? 'HA' : 'H';
  if (k === 'C') {
    if (n.includes('delay') || n.includes('flasher')) return 'KT';
    if (n.includes('solenoid')) return 'YV';
    return 'KM';
  }
  if (k === 'T') return 'KM';
  if (k === 'A') return n.includes('delay') ? 'KT' : 'KM';
  if (k === 'W') {
    if (n.startsWith('button') || n.startsWith('emergency')) return 'SB';
    if (n.startsWith('roller')) return 'SQ';
    return 'SA';
  }
  if (k === 'P') {
    if (n.startsWith('fuse') || n.startsWith('overload')) return 'F';
    if (n.startsWith('motorbreaker')) return 'QM';
    if (n.startsWith('isolator')) return 'QS';
    return 'QF';
  }
  return 'KM';
}

export function applyIcons(D, G, COL) {
  const report = [];

  const SRC_LABELS = { srcL1: 'L1', srcL2: 'L2', srcL3: 'L3', srcN: 'N', srcPE: 'PE', srcP: '+', srcM: '−' };
  Object.entries(SRC_LABELS).forEach(([type, lb]) => {
    const srcDef = D[type];
    if (!srcDef) return;
    srcDef.pins = [lb];
    srcDef.bb = [-26, -6, 26, 122];
    srcDef.d = (e) => {
      const c = brightSrcCol(srcDef.n, COL[srcDef.n]);
      return `<path d="M0 0V80" style="stroke:${c};stroke-width:4.5"/>` +
             `<circle cx="0" cy="100" r="19" style="stroke:${c};stroke-width:4.5;fill:${c}24"/>` +
             uprightText(e, lb, 0, 100, lb.length > 1 ? 18 : 22, c);
    };
  });

  if (D.src3ph) {
    D.src3ph.t = [[0, 0], [2, 0], [4, 0]];
    D.src3ph.pins = ['L1', 'L2', 'L3'];
    D.src3ph.bb = [-26, -122, 146, 6];
    D.src3ph.d = (e) => ['L1', 'L2', 'L3'].map((ph, i) => {
      const x = i * 60, c = brightSrcCol(ph, COL[ph]);
      return `<path d="M${x} 0V-80" style="stroke:${c};stroke-width:4.5"/>` +
             `<circle cx="${x}" cy="-100" r="19" style="stroke:${c};stroke-width:4.5;fill:${c}24"/>` +
             uprightText(e, ph, x, -100, 17, c);
    }).join('');
  }

  if (D.srcNL1L2L3) {
    D.srcNL1L2L3.t = [[0, 0], [2, 0], [4, 0], [6, 0]];
    D.srcNL1L2L3.pins = ['N', 'L1', 'L2', 'L3'];
    D.srcNL1L2L3.bb = [-26, -122, 206, 6];
    D.srcNL1L2L3.d = (e) => ['N', 'L1', 'L2', 'L3'].map((ph, i) => {
      const x = i * 60, c = brightSrcCol(ph, COL[ph]);
      return `<path d="M${x} 0V-80" style="stroke:${c};stroke-width:4.5"/>` +
             `<circle cx="${x}" cy="-100" r="19" style="stroke:${c};stroke-width:4.5;fill:${c}24"/>` +
             uprightText(e, ph, x, -100, 17, c);
    }).join('');
  }

  const usedIcons = new Set(Object.values(ICON_OF));
  Object.entries(ICON_OF).forEach(([type, name]) => {
    if (type.startsWith('src')) return;
    const compDef = D[type], ic = ICONS[name];
    if (!compDef || !ic) { report.push(type + ': ណាមួយបាត់'); return; }
    compDef.t = compDef.t.map(([tx, ty]) => [tx * 2, ty * 2]);
    let fit = fitIcon(ic, compDef.t, G);
    if (!fit && ADOPT.has(type)) {
      const n = uniq(ic.t), cx = ic.w / 2, cy = ic.h / 2;
      compDef.t = n.map(p => [Math.round((p[0] - n[0][0]) / G), Math.round((p[1] - n[0][1]) / G)]);
      fit = { rot: 0, ox: -(n[0][0] - cx), oy: -(n[0][1] - cy), S: 1 };
    }
    if (!fit) { report.push(type + ': ជើងមិនត្រូវ → ប្រើរូបចាស់'); return; }
    if (type.startsWith('lamp')) fit = { rot: 0, ox: 0, oy: 60, S: 1 };
    const tf = `translate(${+fit.ox.toFixed(2)} ${+fit.oy.toFixed(2)}) scale(1) rotate(${fit.rot}) translate(${-ic.w / 2} ${-ic.h / 2})`;
    const sim = SIM[type] || 'color-mix(in srgb, var(--on) 30%, transparent)';
    compDef.icon = name;
    compDef.bb = bbFor(type, compDef.t, G, ic);
    compDef.d = (e, s) => {
      const isMot = type === 'mot3' || type === 'mot1';
      let f = 0;
      if (ic.ef && compDef.c) f = ic.ef[s.cl ? 1 : 0];
      else if (compDef.ld && !isMot) f = s.on ? 1 : 0;
      let body = cleanTextPaths(ic.fr[f] || ic.fr[0], isMot);
      if (isMot && s.on) {
        body = body.replace(/fill\s*:\s*none/gi, 'fill:var(--simfill)');
      }
      const activeSim = (compDef.k === 'L' && e.lampColor) ? e.lampColor : sim;
      if (compDef.k === 'L' && s.on && activeSim !== 'var(--lamp)') {
        body = body.replace(/fill\s*:\s*var\(--lamp\)/gi, `fill:${activeSim} !important`);
      }
      let spinOverlay = '';
      if (s.on && isMot) {
        const xs = compDef.t.map(p => p[0] * G);
        const mcX = (Math.min(...xs) + Math.max(...xs)) / 2;
        const mcY = 90;
        const spinR = type === 'mot3' ? 74 : 66;
        spinOverlay = motorSpin360(mcX, mcY, spinR, s.a || 0, s.dir || 1);
      }
      const motLabel = isMot
        ? uprightText(e, type === 'mot3' ? 'M 3~' : 'M 1~', type === 'mot3' ? 60 : 30, 90, 22, 'var(--ink)')
        : '';
      return `<g transform="${tf}" style="--simfill:${activeSim};--lamp:${activeSim}">${body}</g>${motLabel}${spinOverlay}`;
    };
  });

  Object.entries(ICONS).forEach(([name, ic]) => {
    if (usedIcons.has(name) || SKIP_ICONS.has(name)) return;
    const key = 'ic_' + name;
    if (D[key]) return;

    const cx = ic.w / 2;
    const cy = ic.h / 2;
    const rawPts = Array.isArray(ic.t) ? ic.t : [];
    const isPhaseFail = name === 'phaseFailure';
    const basePt = rawPts[0] || [cx, cy];
    const t = name === 'generator3ph'
      ? [[0, 0], [2, 0], [4, 0], [6, 0], [1, 6], [3, 6]]
      : isPhaseFail
        ? [[0, 0], [2, 0], [4, 0]]
        : rawPts.map(p => [
            Math.round((p[0] - basePt[0]) / G),
            Math.round((p[1] - basePt[1]) / G)
          ]);

    const ox = -(basePt[0] - cx);
    const oy = -(basePt[1] - cy);
    const tf = `translate(${+ox.toFixed(2)} ${+oy.toFixed(2)}) scale(1) translate(${-cx} ${-cy})`;

    const k = fallbackCategory(name, ic);
    const pre = fallbackPrefix(name, k);
    const isMotor = k === 'M';
    const isCoilOrLoad = k === 'C' || k === 'L' || isMotor;
    const isAuxOrContactor = k === 'A' || k === 'T';
    const isMomentaryBtn = name.startsWith('button');
    const isArrow = name === 'arrowSource' || name === 'arrowDestination';
    const isToggleSw = (k === 'W' && !isMomentaryBtn) || (k === 'P' && !name.startsWith('overload') && !isPhaseFail);
    const isSource = k === 'S';
    const is3Pos = name === 'switch3p' || name === 'switch3p0';
    const isContactorNC = k === 'T' && (name.startsWith('contactorNC') || name.endsWith('NC'));
    const isSwitchNC = (k === 'W' || k === 'A') && name.endsWith('NC');
    const isFuseSwitch = name.startsWith('fuseSwitch');
    const isPlainFuse = !isFuseSwitch && (name.startsWith('fuse') || ic.type === 'fuse');

    const rawContacts = Array.isArray(ic.cp) ? ic.cp : [];
    const pPairs = isPhaseFail
      ? []
      : rawContacts.length
        ? rawContacts.map(c => [c[0], c[1]])
        : (t.length === 2 && !isCoilOrLoad && !isSource && !isArrow ? [[0, 1]] : []);

    const isActuated = e => {
      if (isPhaseFail) return !!state.out[e.tag];
      if (name.startsWith('overload')) return state.tripped.has(e.tag);
      if (isAuxOrContactor) return !!state.out[e.tag];
      if (isMomentaryBtn) return state.pressed.has(e.id);
      if (isToggleSw) return state.tog.has(e.id);
      return false;
    };

    let condFn = null;
    if (name === 'diode') {
      condFn = () => true;
    } else if (name === 'switch3p0') {
      condFn = (e, pairIdx = 0) => {
        const pos = (state.multiPos?.[e.id]) ?? 0;
        if (pos === 0) return pairIdx === 0;
        if (pos === 2) return pairIdx === 1;
        return false;
      };
    } else if (name === 'switch3p') {
      condFn = (e, pairIdx = 0) => {
        const pos = (state.multiPos?.[e.id]) ?? 0;
        return pairIdx === pos;
      };
    } else if (rawContacts.length > 0) {
      condFn = (e, pairIdx = 0) => {
        const active = isActuated(e);
        const cType = (rawContacts[pairIdx]?.[2] || '').toLowerCase();
        if (name.startsWith('overload') || isPlainFuse || isContactorNC || isSwitchNC || cType === 'nc') return !active;
        return active;
      };
    } else if (pPairs.length > 0) {
      const defaultClosed = name.startsWith('overload') || isPlainFuse || isContactorNC || isSwitchNC;
      condFn = e => defaultClosed ? !isActuated(e) : isActuated(e);
    }

    const x0 = ox - cx, y0 = oy - cy;
    const x1 = x0 + ic.w, y1 = y0 + ic.h;
    const bb = name === 'sourceL1L2L3N'
      ? [-206, -122, 26, 6]
      : isPhaseFail
        ? [-30, -10, 150, 95]
        : [Math.min(x0, -24), Math.min(y0, -24), Math.max(x1, 24), Math.max(y1, 24)];

    let srcN = undefined;
    let multiSrc = undefined;
    let isEarthSink = false;
    if (isSource) {
      if (name === 'sourceL1') srcN = 'L1';
      else if (name === 'sourceL2') srcN = 'L2';
      else if (name === 'sourceL3') srcN = 'L3';
      else if (name === 'sourceN') srcN = 'N';
      else if (name === 'sourcePE') srcN = 'PE';
      else if (name === 'sourceGnd' || name === 'junctionPE') isEarthSink = true;
      else if (name === 'sourcePlus') srcN = 'P';
      else if (name === 'sourceNegative') srcN = 'M';
      else if (name === 'battery') multiSrc = ['P', 'M'];
      else if (name === 'sourceL1L2L3') multiSrc = ['L3', 'L2', 'L1'];
      else if (name === 'sourceL1L2L3N') multiSrc = ['L3', 'L2', 'L1', 'N'];
      else if (name === 'generator3ph') multiSrc = ['L1', 'L2', 'L3', 'N', null, null];
      else if (name === 'powerSupply2') multiSrc = [null, 'P', null, 'M'];
      else if (name === 'powerSupply') multiSrc = [null, 'P', null, 'P', null, 'M', 'PE', 'M'];
    }

    let tmMode = 0;
    if (name === 'coilDelayOn') tmMode = 1;
    else if (name === 'coilDelayOff') tmMode = 2;
    else if (name === 'coilDelayOnOff') tmMode = 3;
    else if (name === 'coilFlasher') tmMode = 4;

    const simFill = (k === 'L') ? 'var(--lamp)' : 'color-mix(in srgb, var(--on) 28%, transparent)';

    D[key] = {
      k,
      nm: ic.nm || name,
      t,
      p: pPairs,
      pre,
      pins: name === 'generator3ph'
        ? ['L1', 'L2', 'L3', 'N', 'C1', 'C2']
        : isPhaseFail
          ? ['L1', 'L2', 'L3']
          : (ic.tags || []),
      bb,
      icon: name,
      ...(isEarthSink ? { earth: true, n: 'PE' } : {}),
      ...(isArrow ? { link: true } : {}),
      ...(srcN ? { n: srcN } : {}),
      ...(multiSrc ? { multiSrc } : {}),
      ...(isCoilOrLoad ? { ld: isMotor && t.length >= 3 ? 3 : 1 } : {}),
      ...(tmMode ? { tm: tmMode } : {}),
      ...(condFn ? { c: condFn } : {}),
      d: (e, s) => {
        if (name === 'sourceL1L2L3N') {
          return ['L3', 'L2', 'L1', 'N'].map((ph, i) => {
            const x = (i - 3) * 60, c = brightSrcCol(ph, COL[ph]);
            return `<path d="M${x} 0V-80" style="stroke:${c};stroke-width:4.5"/>` +
                   `<circle cx="${x}" cy="-100" r="19" style="stroke:${c};stroke-width:4.5;fill:${c}24"/>` +
                   uprightText(e, ph, x, -100, 17, c);
          }).join('');
        }
        let f = 0;
        if (is3Pos) {
          f = ((state.multiPos?.[e.id]) ?? 0) % (ic.fr.length || 1);
        } else if (name === 'generator3ph') {
          f = s.on ? 1 : 0;
        } else if (name.startsWith('overload')) {
          f = (state.sim && state.tripped?.has(e.tag)) ? 1 : 0;
        } else if (isContactorNC && condFn) {
          const isClosed = condFn(e, 0);
          f = isClosed ? 0 : 1;
        } else if (ic.ef && condFn) {
          const isClosed = condFn(e, 0);
          f = ic.ef[isClosed ? 1 : 0] || 0;
        } else if (isCoilOrLoad && !isMotor) {
          if (name === 'coilLatch' || name === 'coilFlasher') {
            f = (state.sim && state.out[e.tag]) ? 1 : 0;
          } else {
            f = s.on ? 1 : 0;
          }
        }
        let body = cleanTextPaths(ic.fr[f] || ic.fr[0] || '', isMotor);

        if (isPhaseFail) {
          body =
            `<path d="M 30,30 V 0 M 90,30 V 0 M 150,30 V 0" style="fill:none;stroke-width:4.5"/>` +
            `<rect x="0" y="30" width="180" height="60" rx="2" style="fill:var(--simfill);stroke-width:4.5"/>` +
            `<path d="M 114,82 H 66 L 90,38 Z" style="fill:none;stroke-width:4.5;stroke-linejoin:miter"/>`;
        }

        if (isMotor && s.on) {
          body = body.replace(/fill\s*:\s*none/gi, 'fill:var(--simfill)');
        }
        const isActiveSim = state.sim && (
          isPhaseFail ? !!(e.tag && state.out?.[e.tag]) :
          name.startsWith('overload') ? !!(e.tag && state.tripped?.has(e.tag)) :
          !!s.on
        );
        const activeSim = !isActiveSim
          ? 'none'
          : (k === 'L' && e.lampColor)
            ? e.lampColor
            : simFill;
        if (k === 'L' && s.on && activeSim !== 'var(--lamp)' && activeSim !== 'none') {
          body = body.replace(/fill\s*:\s*var\(--lamp\)/gi, `fill:${activeSim} !important`);
        }
        let genFill = '';
        if (name === 'generator3ph' && s.on) {
          genFill = `<circle cx="90" cy="89.82" r="68" style="fill:rgba(16,185,129,0.28);stroke:none"/>`;
        }
        let spinOverlay = '';
        if (s.on && isMotor) {
          const mcX = ox;
          const mcY = oy;
          const spinR = Math.min(ic.w, ic.h) * 0.42;
          const speedMult = (s.spd || 1) > 1 ? 2.2 : 1;
          spinOverlay = motorSpin360(mcX, mcY, spinR, (s.a || 0) * speedMult, s.dir || 1);
        }
        let motLabel = '';
        if (isMotor && name !== 'motorDC') {
          const subMap = {
            motorStarDelta: 'Star/Delta',
            motorTwoSpeeds: 'Two Speeds',
            motorDhalander: 'Dahlander'
          };
          const sub = subMap[name];
          if (sub) {
            const rotDeg = -(e?.r || 0) * 90;
            motLabel = `<g transform="rotate(${rotDeg} ${ox} ${oy})">` +
              `<text x="${ox}" y="${oy - 10}" text-anchor="middle" dominant-baseline="central" style="font-size:21px;font-weight:700;fill:var(--ink);stroke:none;font-family:'Inter',Arial,sans-serif">M 3~</text>` +
              `<text x="${ox}" y="${oy + 13}" text-anchor="middle" dominant-baseline="central" style="font-size:13px;font-weight:700;fill:var(--ink);stroke:none;font-family:'Inter',Arial,sans-serif">${sub}</text>` +
              `</g>`;
          } else {
            motLabel = uprightText(e, 'M 3~', ox, oy, 22, 'var(--ink)');
          }
        }
        return `<g transform="${tf}" style="--simfill:${activeSim};--lamp:${activeSim}">${genFill}${body}</g>${motLabel}${spinOverlay}`;
      }
    };
  });

  return report;
}

function brightSrcCol(ph, fallback) {
  if (fallback) return fallback;
  const map = {
    L1: '#dc2626',
    L2: '#eab308',
    L3: '#2563eb',
    N:  '#1e293b',
    PE: '#16a34a',
    P:  '#e11d48',
    M:  '#2563eb'
  };
  return map[ph] || '#38bdf8';
}

function uprightText(e, txt, x, y, size, col) {
  const rotDeg = -(e?.r || 0) * 90;
  return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" ` +
         `style="font-size:${size}px;font-weight:700;fill:${col};stroke:none;font-family:'Inter',Arial,sans-serif" ` +
         `transform="rotate(${rotDeg} ${x} ${y})">${txt}</text>`;
}

function motorSpin360(cx, cy, r, angleDeg, dir = 1) {
  const isCW = (dir || 1) >= 0;
  const rotDeg = ((isCW ? angleDeg : -angleDeg) * 1) % 360;
  const sweep = isCW ? 1 : 0;
  const endAng = isCW ? (310 * Math.PI / 180) : (-310 * Math.PI / 180);
  const x0 = +(cx + r).toFixed(2);
  const y0 = +cy.toFixed(2);
  const x1 = +(cx + r * Math.cos(endAng)).toFixed(2);
  const y1 = +(cy + r * Math.sin(endAng)).toFixed(2);
  const tx = isCW ? -Math.sin(endAng) : Math.sin(endAng);
  const ty = isCW ? Math.cos(endAng) : -Math.cos(endAng);
  const headAng = +(Math.atan2(ty, tx) * 180 / Math.PI).toFixed(1);
  return `<g transform="rotate(${rotDeg.toFixed(1)} ${cx} ${cy})" style="pointer-events:none">` +
         `<path d="M${x0} ${y0} A${r} ${r} 0 1 ${sweep} ${x1} ${y1}" style="fill:none;stroke:#ef4444;stroke-width:4.5;stroke-linecap:round;opacity:.88"/>` +
         `<polygon points="0,-7 14,0 0,7" transform="translate(${x1} ${y1}) rotate(${headAng})" style="fill:#ef4444;stroke:none"/>` +
         `</g>`;
}

function cleanTextPaths(svgStr, isMotor = false) {
  let out = String(svgStr || '')
    .replace(/stroke\s*:\s*[^;"']+;?/gi, '')
    .replace(/stroke-width\s*:\s*[^;"']+;?/gi, 'stroke-width:2;');
  if (!isMotor) return out;
  out = out.replace(/<path[^>]*style="[^"]*fill:var\(--ink\);stroke:none[^"]*"[^>]*\/>/gi, '');
  out = out.replace(/<path[^>]*d="m 103\.32,80\.3[\s\S]*?\/>/gi, '');
  out = out.replace(/<path[^>]*d="m 103\.32,66\.65[\s\S]*?\/>/gi, '');
  out = out.replace(/<path[^>]*d="M 33\.83,111\.14[\s\S]*?\/>/gi, '');
  return out;
}

function uniq(pts) {
  const seen = new Set();
  return (pts || []).filter(p => {
    const k = p[0] + ',' + p[1];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function fitIcon(ic, targetT, G) {
  try {
    const srcPts = uniq(ic?.t);
    const dstPts = uniq(targetT);
    if (!srcPts.length || srcPts.length !== dstPts.length) return null;
    const cx = ic.w / 2;
    const cy = ic.h / 2;
    const dstSet = new Set(dstPts.map(p => `${Math.round(p[0] * G)},${Math.round(p[1] * G)}`));
    const [dx0, dy0] = dstPts[0];

    for (const r of [0, 90, 270, 180]) {
      const fn = ROT[r];
      const mapped = srcPts.map(([px, py]) => fn(px - cx, py - cy));
      const ox = dx0 * G - mapped[0][0];
      const oy = dy0 * G - mapped[0][1];
      const ok = mapped.every(([mx, my]) => dstSet.has(`${Math.round(mx + ox)},${Math.round(my + oy)}`));
      if (ok) return { rot: r, ox, oy, S: 1 };
    }
  } catch (_) {}
  return null;
}

function bbFor(type, t, G, ic) {
  const xs = t.map(p => p[0] * G);
  const ys = t.map(p => p[1] * G);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  if (type === 'mot3') return [-18, -8, 138, 168];
  if (type === 'mot1') return [-35, -8, 95, 165];
  if (type.startsWith('lamp')) return [-26, 0, 26, 120];
  if (type.startsWith('btn') || type === 'estop' || type === 'swNO') return [-38, 0, 28, 120];
  const pad = Math.max(24, Math.min(ic.w, ic.h) * 0.25);
  return [minX - pad, minY - pad, maxX + pad, maxY + pad];
}