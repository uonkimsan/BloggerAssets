/* ==========================================================================
   ឯកសារ៖ js/flow.js
   តួនាទី៖ ចរន្តរត់តាមខ្សែ (Current flow) ពេល Simulation
   - ហ្វាស L/+ រត់ពីប្រភព → បន្ទុក
   - ខ្សែ N រត់ពីបន្ទុក → ប្រភព N (និងបើភ្ជាប់ PE វានឹងហូរបន្តពី N → PE → ជើងដី ⏚)
   ========================================================================== */
const key = p => p[0] + ',' + p[1];

export function computeFlow(state, D, tp) {
  const live = state.live;
  if (!live || live.short) return null;
  const E = [], adj = new Map(), req = new Set(), srcs = [], nSrcs = [], earthSinks = [];
  const add = (a, b, w) => {
    if (!a || !b || a === b) return;
    const id = E.length; E.push({ a, b, w });
    [a, b].forEach(k => { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(id); });
  };
  state.wires.forEach((w, i) => add(key([w[0], w[1]]), key([w[2], w[3]]), i));
  state.els.forEach(e => {
    const d = D[e.type];
    if (!d) return;
    const t = tp(e).map(key);
    if (d.n && t[0]) {
      req.add(t[0]);
      if (d.n === 'N' || d.n === 'M') nSrcs.push(t[0]);
      else srcs.push(t[0]);
    }
    if (d.multiSrc) {
      const isPs = e.type && e.type.toLowerCase().includes('powersupply');
      d.multiSrc.forEach((ph, i) => {
        if (!ph || !t[i]) return;
        // ប្រសិនបើជា Power Supply (4P/8P) ហើយជើង + ឬ - មិនមានភ្លើងចេញទេ (គ្មាន AC ចូល) កុំបញ្ចូលជាប្រភពចរន្ត
        if (isPs && (ph === 'P' || ph === 'M') && !live.nm(t[i]).has(ph)) return;
        req.add(t[i]);
        if (ph === 'N' || ph === 'M') nSrcs.push(t[i]);
        else srcs.push(t[i]);
      });
    }
    // ជើងដី (Earth Sink: ic_sourceGnd / ic_junctionPE)
    if (d.earth && t[0] && (live.nm(t[0]).has('PE') || live.nm(t[0]).has('N'))) {
      req.add(t[0]);
      earthSinks.push(t[0]);
    }
    const pairs = d.pairs ? d.pairs(e) : (d.p && d.c ? d.p.filter((_, idx) => d.c(e, idx)) : []);
    pairs.forEach(([a, b]) => { if (t[a] && t[b]) add(t[a], t[b], -1); });
    if (d.link && e.tag && t[0]) add(t[0], 'link:' + e.tag.trim(), -1);
    if (d.ld && live.en(e)) t.forEach(k => { if (k && live.nm(k).size > 0) req.add(k); });
  });

  // កាត់មែកទាល់ចោល
  const alive = E.map(() => true), deg = new Map();
  adj.forEach((ids, k) => deg.set(k, ids.length));
  const q = [...deg.keys()].filter(k => deg.get(k) === 1 && !req.has(k));
  while (q.length) {
    const k = q.pop();
    if (deg.get(k) !== 1 || req.has(k)) continue;
    const id = adj.get(k).find(i => alive[i]); if (id === undefined) continue;
    alive[id] = false; deg.set(k, 0);
    const o = E[id].a === k ? E[id].b : E[id].a; deg.set(o, deg.get(o) - 1);
    if (deg.get(o) === 1 && !req.has(o)) q.push(o);
  }

  // BFS ចម្ងាយពីប្រភពហ្វាស (L1, L2, L3, P, PE)
  const bfsDist = starts => {
    const dist = new Map(), bq = [];
    starts.forEach(k => { if (!dist.has(k)) { dist.set(k, 0); bq.push(k); } });
    for (let h = 0; h < bq.length; h++) {
      const k = bq[h];
      (adj.get(k) || []).forEach(id => {
        if (!alive[id]) return;
        const o = E[id].a === k ? E[id].b : E[id].a;
        if (!dist.has(o)) { dist.set(o, dist.get(k) + 1); bq.push(o); }
      });
    }
    return dist;
  };

  const dist = bfsDist(srcs);
  const nDist = bfsDist(nSrcs);
  const earthDist = bfsDist(earthSinks);

  // សម្គាល់ចំណុចដែលស្ថិតនៅលើខ្សែផ្នែក PE (ជិតប្រភព PE ឬជើងដី ⏚ ជាងខ្សែមេ N)
  const peSrcs = [];
  state.els.forEach(e => {
    const d = D[e.type];
    if (!d) return;
    const t = tp(e).map(key);
    if (d.n === 'PE' && t[0]) peSrcs.push(t[0]);
    if (d.earth && t[0]) peSrcs.push(t[0]);
  });
  const peDist = bfsDist(peSrcs);
  const peBranch = new Set();
  if (peSrcs.length) {
    adj.forEach((_, k) => {
      if (!live.nm(k).has('PE')) return;
      const dP = peDist.get(k);
      const dN = nDist.get(k);
      if (dP !== undefined && (dN === undefined || dP <= dN)) {
        peBranch.add(k);
      }
    });
  }

  const carry = new Set();
  E.forEach((x, id) => { if (alive[id] && x.w >= 0 && live.nm(x.a).size > 0) carry.add(x.w); });

  return { carry, dist, nDist, earthDist, peDist, peBranch, live };
}

// ទិសរត់នៃ polyline: +1 = ពីចំណុចដំបូងទៅចុង, -1 = ផ្ទុយ, 0 = គ្មានចរន្ត
export function polyDir(flow, pl) {
  if (!flow || !pl.idx.some(i => flow.carry.has(i))) return 0;
  const k0 = key(pl.pts[0]), k1 = key(pl.pts[pl.pts.length - 1]);
  const s0 = flow.live.nm(k0);

  // ១. បើជាខ្សែ N (ឬ N ភ្ជាប់ PE)៖
  if (s0.has('N')) {
    const dN0 = flow.nDist.get(k0), dN1 = flow.nDist.get(k1);
    const dE0 = flow.earthDist.get(k0), dE1 = flow.earthDist.get(k1);
    const p0 = flow.peBranch && flow.peBranch.has(k0);
    const p1 = flow.peBranch && flow.peBranch.has(k1);

    // ខ្សែតភ្ជាប់ពី N ទៅ PE (ម្ខាងនៅ N ម្ខាងនៅ PE) -> ចរន្តហូរពី N ទៅ PE ជានិច្ច!
    if (s0.has('PE') && p0 !== p1) {
      return p1 ? 1 : -1;
    }

    // ខ្សែបញ្ឈររបស់ PE ឆ្ពោះទៅជើងដី ⏚ -> ចរន្តហូរចុះទៅដី
    if (s0.has('PE') && p0 && p1 && dE0 !== undefined && dE1 !== undefined && dE0 !== dE1) {
      return dE0 > dE1 ? 1 : -1;
    }

    // ខ្សែ N ពីបន្ទុក -> ហូរទៅកាន់ប្រភព N
    if (dN0 !== undefined && dN1 !== undefined && dN0 !== dN1) {
      return dN0 > dN1 ? 1 : -1;
    }
    return -1;
  }

  // ២. បើជាខ្សែ PE សុទ្ធ -> ហូរពីប្រភព PE ចុះទៅកាន់ជើងដី ⏚
  if (s0.has('PE')) {
    const dE0 = flow.earthDist.get(k0), dE1 = flow.earthDist.get(k1);
    if (dE0 !== undefined && dE1 !== undefined && dE0 !== dE1) {
      return dE0 > dE1 ? 1 : -1;
    }
  }

  // ៣. បើជាខ្សែ DC អវិជ្ជមាន (−) -> ហូរពីបន្ទុកត្រឡប់ទៅប្រភព −
  if (s0.has('M')) {
    const dN0 = flow.nDist.get(k0), dN1 = flow.nDist.get(k1);
    if (dN0 !== undefined && dN1 !== undefined && dN0 !== dN1) {
      return dN0 > dN1 ? 1 : -1;
    }
    return -1;
  }

  // ៤. បើជាហ្វាសភ្លើង (L1, L2, L3, +) -> ហូរពីប្រភពទៅបន្ទុក
  const a = flow.dist.get(k0), b = flow.dist.get(k1);
  if (a === undefined || b === undefined || a === b) return 1;
  return a < b ? 1 : -1;
}