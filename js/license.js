/* ==========================================================================
   ឯកសារ៖ js/license.js (Version 2.0)
   តួនាទី៖ ប្រព័ន្ធគ្រប់គ្រងអាជ្ញាប័ណ្ណ Version 2 (Free vs PRO + Admin Auto-Unlock)
          - Admin Auto-Unlock: ស្គាល់ម៉ាស៊ីន Admin ដោយស្វ័យប្រវត្តិ (localhost, ?admin=..., ឬ ADMIN_DEVICES)
          - បង្កើត Device ID ប្រចាំឧបករណ៍នីមួយៗ (MCC2-XXXX-XXXX)
          - ផ្ទៀងផ្ទាត់ License Key ជំនាន់ទី 2 (V2-LIFE-XXXX-XXXX)
   ========================================================================== */
import { state, Q, esc } from './state.js';

const DEV_KEY = 'simumcc:v2:device_id';
const LIC_KEY = 'simumcc:v2:license_key';
const ADM_FLAG = 'simumcc:v2:is_admin';
const MASTER_SECRET = 'SimuMCC@V2#Kimsan$2026';
const ADMIN_PASS = 'kimsan710';
export const FREE_MAX_ELS = 12;

// បញ្ជី Device ID របស់ Admin (បងអាចបន្ថែម Device ID ទូរស័ព្ទ/កុំព្យូទ័ររបស់បងនៅទីនេះដើម្បីឱ្យ Auto-PRO រហូត)
const ADMIN_DEVICES = new Set([
  // ឧទាហរណ៍៖ 'MCC2-4A9F-82B1'
]);

// ពិនិត្យថាតើឧបករណ៍នេះជា Admin ឬអត់ (localhost, ធ្លាប់ចូល Admin ឬមានក្នុង ADMIN_DEVICES)
export function isAdminDevice(devId = getDeviceId()) {
  try {
    if (ADMIN_DEVICES.has(String(devId).toUpperCase())) return true;
    if (localStorage.getItem(ADM_FLAG) === '1') return true;
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === ADMIN_PASS) {
      localStorage.setItem(ADM_FLAG, '1');
      return true;
    }
  } catch (_) {}
  return false;
}

// បង្កើត Device ID ប្រចាំម៉ាស៊ីន/ទូរស័ព្ទនីមួយៗ (Version 2)
export function getDeviceId() {
  try {
    let id = localStorage.getItem(DEV_KEY);
    if (id && /^MCC2-[0-9A-F]{4}-[0-9A-F]{4}$/.test(id)) return id;
    const raw = [
      navigator.userAgent || '',
      navigator.language || '',
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      Math.random().toString(16).slice(2, 10)
    ].join('|');
    let h1 = 0x811c9dc5, h2 = 0x1b873593;
    for (let i = 0; i < raw.length; i++) {
      const c = raw.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c + i); h2 = Math.imul(h2, 0x85ebca6b);
    }
    const p1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
    const p2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
    id = `MCC2-${p1}-${p2}`;
    localStorage.setItem(DEV_KEY, id);
    return id;
  } catch (_) {
    return 'MCC2-0000-0000';
  }
}

// បង្កើត License Key ជំនាន់ទី 2 សម្រាប់ Device ID ជាក់លាក់
export function generateKeyForDevice(deviceId, expDays = 0) {
  const cleanDev = String(deviceId || '').trim().toUpperCase();
  const expCode = expDays > 0
    ? Math.floor(Date.now() / 86400000 + Number(expDays)).toString(36).toUpperCase().padStart(4, '0')
    : 'LIFE';

  const payload = `V2|${cleanDev}|${expCode}|${MASTER_SECRET}`;
  let a = 0x6a09e667, b = 0xbb67ae85;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    a = Math.imul(a ^ ch, 0x27d4eb2d);
    b = Math.imul(b ^ (ch * 31 + i), 0x165667b1);
  }
  const s1 = (a >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const s2 = (b >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  return `V2-${expCode}-${s1}-${s2}`;
}

// ផ្ទៀងផ្ទាត់ License Key Version 2
export function verifyLicenseKey(keyStr, deviceId = getDeviceId()) {
  const clean = String(keyStr || '').trim().toUpperCase();
  const m = clean.match(/^V2-([0-9A-Z]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/);
  if (!m) return { valid: false, reason: 'ទម្រង់កូដអាជ្ញាប័ណ្ណ Version 2 មិនត្រឹមត្រូវ' };

  const expCode = m[1];
  if (expCode !== 'LIFE') {
    const expDay = parseInt(expCode, 36);
    const todayDay = Math.floor(Date.now() / 86400000);
    if (!Number.isFinite(expDay) || todayDay > expDay) {
      return { valid: false, reason: 'អាជ្ញាប័ណ្ណនេះបានផុតកំណត់ហើយ' };
    }
  }

  const realKey = generateKeyForDevice(deviceId, 0).replace(/^V2-LIFE-/, `V2-${expCode}-`);
  const payload = `V2|${String(deviceId).trim().toUpperCase()}|${expCode}|${MASTER_SECRET}`;
  let a = 0x6a09e667, b = 0xbb67ae85;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    a = Math.imul(a ^ ch, 0x27d4eb2d);
    b = Math.imul(b ^ (ch * 31 + i), 0x165667b1);
  }
  const s1 = (a >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const s2 = (b >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const expected = `V2-${expCode}-${s1}-${s2}`;

  if (clean !== expected) {
    return { valid: false, reason: 'លេខកូដអាជ្ញាប័ណ្ណមិនត្រូវជាមួយឧបករណ៍នេះទេ' };
  }

  const expDateStr = expCode === 'LIFE'
    ? 'ប្រើបានរហូត (Lifetime)'
    : new Date(parseInt(expCode, 36) * 86400000).toISOString().slice(0, 10);

  return { valid: true, plan: expCode === 'LIFE' ? 'PRO V2 Lifetime' : 'PRO V2 Subscription', expires: expDateStr };
}

// ទាញយកស្ថានភាពអាជ្ញាប័ណ្ណបច្ចុប្បន្ន (បើជា Admin នឹងទាញ PRO ដោយស្វ័យប្រវត្តិ)
export function getLicenseStatus() {
  const devId = getDeviceId();

  // ប្រសិនបើជាម៉ាស៊ីន Admin -> ទាញ License PRO Lifetime ដោយស្វ័យប្រវត្តិភ្លាមៗ
  if (isAdminDevice(devId)) {
    const autoAdminKey = generateKeyForDevice(devId, 0);
    try { localStorage.setItem(LIC_KEY, autoAdminKey); } catch (_) {}
    window.__simuPro = true;
    return {
      isPro: true,
      isAdmin: true,
      deviceId: devId,
      key: autoAdminKey,
      plan: 'Admin Master PRO (V2)',
      expires: 'គ្មានដែនកំណត់ (Admin)',
      reason: ''
    };
  }

  let savedKey = '';
  try { savedKey = localStorage.getItem(LIC_KEY) || ''; } catch (_) {}
  if (!savedKey) return { isPro: false, isAdmin: false, deviceId: devId, key: '' };
  const res = verifyLicenseKey(savedKey, devId);
  return {
    isPro: res.valid,
    isAdmin: false,
    deviceId: devId,
    key: savedKey,
    plan: res.plan || '',
    expires: res.expires || '',
    reason: res.reason || ''
  };
}

// បញ្ចូល License Key ដើម្បីដោះសោរ PRO
export function activateLicense(keyStr) {
  const devId = getDeviceId();
  const res = verifyLicenseKey(keyStr, devId);
  if (!res.valid) return res;
  try { localStorage.setItem(LIC_KEY, String(keyStr).trim().toUpperCase()); } catch (_) {}
  window.__simuPro = true;
  return res;
}

// ពិនិត្យសិទ្ធិ PRO មុនប្រើមុខងារពិសេស
export function requirePro(featureLabel, openModalFn) {
  const st = getLicenseStatus();
  if (st.isPro) return true;
  if (openModalFn) openModalFn(featureLabel);
  return false;
}

// ផ្ទាំង UI អាជ្ញាប័ណ្ណ Version 2
export function licenseUI(blockedFeature = '') {
  const st = getLicenseStatus();

  const banner = blockedFeature
    ? `<div style="background:rgba(245,158,11,.15);border:1px solid #f59e0b;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px;color:var(--ink)">
        🔒 មុខងារ <b>${esc(blockedFeature)}</b> តម្រូវឱ្យប្រើកំណែ <b>SimuMCC V2 PRO</b>។
       </div>`
    : '';

  if (st.isPro) {
    return `${banner}
      <div style="text-align:center;padding:14px 10px;background:rgba(16,185,129,.12);border:1px solid #10b981;border-radius:12px;margin-bottom:12px">
        <div style="font-size:30px;margin-bottom:4px">${st.isAdmin ? '🛡️' : '👑'}</div>
        <div style="font-size:16px;font-weight:800;color:#10b981">${st.isAdmin ? 'Admin Master PRO បានដំណើរការ!' : 'SimuMCC V2 PRO បានដំណើរការ!'}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:4px">គម្រោង៖ <b>${esc(st.plan)}</b> • សុពលភាព៖ <b>${esc(st.expires)}</b></div>
      </div>
      <div style="background:var(--bg);border:1px solid var(--grid);border-radius:10px;padding:10px;font-size:12px;display:flex;flex-direction:column;gap:6px">
        <div>Device ID: <code style="color:var(--accent);font-weight:700">${esc(st.deviceId)}</code></div>
        <div>License Key: <code style="color:#10b981;font-weight:700">${esc(st.key)}</code></div>
      </div>
      ${st.isAdmin ? `<div style="margin-top:10px;text-align:right"><button type="button" class="b pri" id="open-adm-panel">⚡ បើកផ្ទាំងបង្កើត Key លក់ឱ្យភ្ញៀវ</button></div>` : ''}`;
  }

  return `${banner}
    <div style="background:linear-gradient(135deg,rgba(2,132,199,.18),rgba(16,185,129,.15));border:1px solid var(--accent);border-radius:12px;padding:12px;margin-bottom:10px">
      <div style="font-size:15px;font-weight:800;color:var(--accent);margin-bottom:6px">👑 ដំឡើងទៅជា SimuMCC V2 PRO</div>
      <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.65;color:var(--ink)">
        <li>គូរសៀគ្វីដាក់ឧបករណ៍បាន <b>គ្មានដែនកំណត់</b> (Free កំណត់ត្រឹម ${FREE_MAX_ELS} គ្រឿង)</li>
        <li>នាំចេញប្លង់ជា <b>PDF កម្រិត HD, PNG (ផ្ទៃថ្លា) និង JPG</b></li>
        <li>ប្រើស៊ុមក្រដាសប្លង់ <b>ISO 5457 (A4 – A0) & Title Block</b></li>
        <li>រក្សាទុកគម្រោងក្នុង <b>Workspace</b> បានគ្មានដែនកំណត់</li>
      </ul>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
        <div style="background:var(--panel);border:1px solid var(--grid);border-radius:9px;padding:8px;text-align:center">
          <div style="font-size:11px;color:var(--muted)">កញ្ចប់ ១ ឆ្នាំ (1 Year)</div>
          <div style="font-size:16px;font-weight:800;color:var(--ink)">$5 <small style="font-size:11px;font-weight:600">(20,000៛)</small></div>
        </div>
        <div style="background:var(--panel);border:1.5px solid #f59e0b;border-radius:9px;padding:8px;text-align:center">
          <div style="font-size:11px;color:#f59e0b;font-weight:700">★ ប្រើមួយជីវិត (Lifetime)</div>
          <div style="font-size:16px;font-weight:800;color:#10b981">$10 <small style="font-size:11px;font-weight:600">(40,000៛)</small></div>
        </div>
      </div>
    </div>

    <div style="background:var(--bg);border:1px solid var(--grid);border-radius:10px;padding:10px 12px;margin-bottom:10px">
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:4px">១. ចម្លងលេខកូដម៉ាស៊ីនរបស់អ្នក (Device ID) ផ្ញើមកកាន់យើង៖</div>
      <div style="display:flex;align-items:center;gap:8px">
        <input id="lic-dev-id" readonly value="${esc(st.deviceId)}" style="flex:1;font-family:monospace;font-weight:800;font-size:14px;color:var(--accent);background:var(--panel);border:1px solid var(--grid);border-radius:8px;padding:7px 10px">
        <button type="button" class="b pri" id="lic-copy-dev">📋 ចម្លង</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
        <a href="https://t.me/+85593737710" target="_blank" class="b" style="text-decoration:none;font-size:12px">✈️ Telegram (+855 93 737 710)</a>
        <a href="mailto:kimsan710.c506x@hotmail.com?subject=Buy%20SimuMCC%20V2%20PRO&body=Device%20ID:%20${encodeURIComponent(st.deviceId)}" class="b" style="text-decoration:none;font-size:12px">✉ Email</a>
      </div>
    </div>

    <div style="background:var(--bg);border:1px solid var(--grid);border-radius:10px;padding:10px 12px">
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:4px">២. បញ្ចូលលេខកូដអាជ្ញាប័ណ្ណ (License Key) ដែលទទួលបាន៖</div>
      <div style="display:flex;gap:8px">
        <input id="lic-key-inp" placeholder="V2-LIFE-XXXX-XXXX" style="flex:1;font-family:monospace;font-weight:700;text-transform:uppercase">
        <button type="button" class="b pri" id="lic-act-btn">✓ ដំណើរការ</button>
      </div>
      <div id="lic-msg" style="font-size:12px;margin-top:6px;color:var(--danger)"></div>
    </div>`;
}

export function bindLicenseUI(onActivated, modalFn) {
  const copyBtn = Q('#lic-copy-dev');
  if (copyBtn) {
    copyBtn.onclick = () => {
      const inp = Q('#lic-dev-id');
      if (inp) {
        inp.select();
        navigator.clipboard?.writeText(inp.value).catch(() => {});
        copyBtn.textContent = '✓ បានចម្លង';
        setTimeout(() => { copyBtn.textContent = '📋 ចម្លង'; }, 1600);
      }
    };
  }

  const openAdm = Q('#open-adm-panel');
  if (openAdm && modalFn) {
    openAdm.onclick = () => showAdminGeneratorModal(modalFn);
  }

  const actBtn = Q('#lic-act-btn');
  if (actBtn) {
    actBtn.onclick = () => {
      const val = Q('#lic-key-inp')?.value || '';
      const res = activateLicense(val);
      const msg = Q('#lic-msg');
      if (!res.valid) {
        if (msg) { msg.style.color = 'var(--danger)'; msg.textContent = '⚠ ' + res.reason; }
        return;
      }
      if (onActivated) onActivated(res);
    };
  }
}

function showAdminGeneratorModal(modalFn) {
  modalFn(
    '🔐 Admin Key Generator (SimuMCC V2)',
    `<div style="display:flex;flex-direction:column;gap:10px;font-size:13px">
      <div style="background:rgba(16,185,129,.12);border:1px solid #10b981;border-radius:8px;padding:8px 10px;font-size:12px;color:#10b981">
        ✓ ម៉ាស៊ីនរបស់អ្នកត្រូវបានកំណត់ជា <b>Admin Master PRO</b> ដោយស្វ័យប្រវត្តិ!
      </div>
      <div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:4px">លេខកូដម៉ាស៊ីនរបស់ភ្ញៀវ (Customer Device ID):</div>
        <input id="adm-dev" placeholder="MCC2-XXXX-XXXX" value="${esc(getDeviceId())}" style="width:100%;font-family:monospace;font-weight:700;text-transform:uppercase">
      </div>
      <div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:4px">រយៈពេលសុពលភាព (Duration):</div>
        <select id="adm-dur" style="width:100%">
          <option value="0" selected>ប្រើបានរហូត (Lifetime - V2-LIFE)</option>
          <option value="30">១ ខែ (30 ថ្ងៃ)</option>
          <option value="90">៣ ខែ (90 ថ្ងៃ)</option>
          <option value="365">១ ឆ្នាំ (365 ថ្ងៃ)</option>
        </select>
      </div>
      <button type="button" class="b pri" id="adm-gen-btn">⚡ បង្កើត License Key V2</button>
      <div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:4px">លទ្ធផល License Key (ផ្ញើជូនភ្ញៀវ):</div>
        <div style="display:flex;gap:8px">
          <input id="adm-out" readonly style="flex:1;font-family:monospace;font-weight:800;color:#10b981">
          <button type="button" class="b" id="adm-copy">📋 Copy</button>
        </div>
      </div>
    </div>`,
    () => {
      const gen = () => {
        const dev = Q('#adm-dev').value.trim().toUpperCase();
        const days = Number(Q('#adm-dur').value) || 0;
        Q('#adm-out').value = generateKeyForDevice(dev, days);
      };
      gen();
      Q('#adm-gen-btn').onclick = gen;
      Q('#adm-copy').onclick = () => {
        const o = Q('#adm-out');
        o.select();
        navigator.clipboard?.writeText(o.value).catch(() => {});
        Q('#adm-copy').textContent = '✓ Copied';
      };
    }
  );
}

// ពិនិត្យ URL ?admin=kimsan710 ដើម្បីបើកផ្ទាំង Admin Key Generator ដោយស្វ័យប្រវត្តិ
export function checkAdminKeyGen(modalFn) {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') !== ADMIN_PASS) return;
    localStorage.setItem(ADM_FLAG, '1');
    getLicenseStatus();
    setTimeout(() => showAdminGeneratorModal(modalFn), 350);
  } catch (_) {}
}