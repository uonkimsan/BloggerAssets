/* ==========================================================================
   ឯកសារ៖ js/workspace.js
   តួនាទី៖ គ្រប់គ្រងគម្រោងក្នុងកម្មវិធីផ្ទាល់ (LocalStorage Workspace & Examples)
          មាន Rename, Delete, Export (.mcc), Import (.mcc), New Project & Auto-Save
   ========================================================================== */
import { state, Q, esc, encodeMcc, decodeMcc } from './state.js';
import { EXAMPLES } from './examples.js';

const WS_PREFIX = 'simumcc:ws:';

// ទាញយកបញ្ជីគម្រោងទាំងអស់ពី LocalStorage
export function listWorkspaceProjects() {
  const list = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || (!k.startsWith(WS_PREFIX) && !k.startsWith('rly:'))) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      let parsed = null;
      try { parsed = decodeMcc(raw); } catch (_) { continue; }
      const name = k.startsWith(WS_PREFIX) ? k.slice(WS_PREFIX.length) : k.slice(4);
      list.push({
        key: k,
        name: parsed.name || name,
        updatedAt: parsed.updatedAt || 0,
        elsCount: Array.isArray(parsed.els) ? parsed.els.length : 0,
        data: parsed
      });
    }
  } catch (_) {}
  return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) || a.name.localeCompare(b.name));
}

// រក្សាទុកគម្រោងបច្ចុប្បន្នចូលទៅក្នុង LocalStorage របស់កម្មវិធីផ្ទាល់
export function saveToWorkspace(name, jsonStr) {
  const cleanName = String(name || state.proj || 'គម្រោងថ្មី').trim() || 'គម្រោងថ្មី';
  try {
    const obj = JSON.parse(jsonStr);
    obj.name = cleanName;
    obj.updatedAt = Date.now();
    localStorage.removeItem('rly:' + cleanName);
    localStorage.setItem(WS_PREFIX + cleanName, JSON.stringify(obj));
    state.proj = cleanName;
    state.savedAt = new Date();
    return true;
  } catch (_) {
    return false;
  }
}

// ប្តូរឈ្មោះគម្រោងក្នុង Workspace
export function renameWorkspaceProject(oldKey, oldName, newName) {
  const clean = String(newName || '').trim();
  if (!clean || clean === oldName) return false;
  try {
    const raw = localStorage.getItem(oldKey);
    if (!raw) return false;
    const obj = decodeMcc(raw);
    obj.name = clean;
    obj.updatedAt = Date.now();
    localStorage.removeItem(oldKey);
    localStorage.removeItem('rly:' + oldName);
    localStorage.setItem(WS_PREFIX + clean, JSON.stringify(obj));
    if (state.proj === oldName) state.proj = clean;
    return true;
  } catch (_) {
    return false;
  }
}

// លុបគម្រោងចេញពី Workspace
export function deleteWorkspaceProject(key, name) {
  try {
    localStorage.removeItem(key);
    if (name) localStorage.removeItem('rly:' + name);
  } catch (_) {}
}

// នាំចេញគម្រោងពី Workspace ជាឯកសារ .mcc
export function exportWorkspaceProject(key, name) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const obj = decodeMcc(raw);
    const encoded = encodeMcc(JSON.stringify(obj, null, 2));
    const fileName = (name || 'project').replace(/[\\/:*?"<>|]/g, '_') + '.mcc';
    const blob = new Blob([encoded], { type: 'application/x-mcc;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (_) {}
}

// បង្ហាញ Custom Dialog ខាងក្នុង Workspace (ជំនួស prompt / confirm)
function showWsDialog(overlay, { title, message = '', defaultVal = '', isConfirm = false, okText = 'យល់ព្រម', cancelText = 'បោះបង់', onOk }) {
  let dlg = overlay.querySelector('#ws-subdlg');
  if (!dlg) {
    dlg = document.createElement('div');
    dlg.id = 'ws-subdlg';
    overlay.appendChild(dlg);
  }
  dlg.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(2,6,23,.68);display:flex;align-items:center;justify-content:center;padding:16px';
  dlg.innerHTML = `<div style="width:min(380px,100%);background:var(--panel);border:1px solid var(--grid);border-radius:14px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.5);display:flex;flex-direction:column;gap:12px">
    <div style="font-size:16px;font-weight:700;color:var(--ink)">${esc(title)}</div>
    ${message ? `<div style="font-size:13px;color:var(--muted);line-height:1.55">${esc(message)}</div>` : ''}
    ${!isConfirm ? `<input id="ws-subdlg-inp" value="${esc(defaultVal)}" style="width:100%;padding:9px 11px;border-radius:9px;border:1px solid var(--accent);background:var(--bg);color:var(--ink);font-size:14px">` : ''}
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
      <button type="button" class="b" id="ws-subdlg-cancel">${esc(cancelText)}</button>
      <button type="button" class="b ${isConfirm ? 'del' : 'pri'}" id="ws-subdlg-ok">${esc(okText)}</button>
    </div>
  </div>`;

  const close = () => dlg.remove();
  dlg.querySelector('#ws-subdlg-cancel').onclick = close;
  dlg.onclick = ev => { if (ev.target === dlg) close(); };

  const inp = dlg.querySelector('#ws-subdlg-inp');
  if (inp) {
    inp.focus();
    inp.select();
    inp.onkeydown = ev => { if (ev.key === 'Enter') dlg.querySelector('#ws-subdlg-ok').click(); };
  }
  dlg.querySelector('#ws-subdlg-ok').onclick = () => {
    const val = inp ? inp.value.trim() : true;
    close();
    if (onOk) onOk(val);
  };
}

// បើកផ្ទាំង Workspace & Examples ពេញអេក្រង់ដូច Simurelay / EduVolt
export function openWorkspaceUI(hooks) {
  let activeTab = 'ws';
  let openMenuKey = null;

  let overlay = Q('#ws-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'ws-overlay';
    document.body.appendChild(overlay);
  }

  const render = () => {
    const isEn = state.opt?.lang === 'en';
    const projects = listWorkspaceProjects();

    const wsRows = projects.length
      ? projects.map(p => {
          const isCur = p.name === state.proj;
          const menuOpen = openMenuKey === p.key;
          return `<div class="ws-item ${isCur ? 'cur' : ''}" data-ws-open="${esc(p.key)}">
            <div class="ws-item-left">
              <svg class="ws-doc-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <div class="ws-item-txt">
                <div class="ws-item-name">${esc(p.name)} ${isCur ? '<span class="ws-cur-dot">●</span>' : ''}</div>
                <div class="ws-item-sub">${p.elsCount} ${isEn ? 'components' : 'ឧបករណ៍'}</div>
              </div>
            </div>
            <button type="button" class="ws-more-btn" data-ws-dots="${esc(p.key)}" aria-label="Options">⋮</button>
            ${menuOpen ? `
              <div class="ws-pop" data-ws-pop="1">
                <button type="button" data-ws-act="rename" data-key="${esc(p.key)}" data-name="${esc(p.name)}">✏️ <span>${isEn ? 'Rename' : 'ប្តូរឈ្មោះ (Rename)'}</span></button>
                <button type="button" data-ws-act="delete" data-key="${esc(p.key)}" data-name="${esc(p.name)}" class="del">🗑️ <span>${isEn ? 'Delete' : 'លុប (Delete)'}</span></button>
                <button type="button" data-ws-act="export" data-key="${esc(p.key)}" data-name="${esc(p.name)}">📤 <span>${isEn ? 'Export (.mcc)' : 'នាំចេញ (Export)'}</span></button>
              </div>
            ` : ''}
          </div>`;
        }).join('')
      : `<div class="ws-empty">
          <div style="font-size:36px;margin-bottom:8px">📂</div>
          <div style="font-weight:700;font-size:15px;margin-bottom:4px">${isEn ? 'No saved projects yet' : 'មិនទាន់មានគម្រោងរក្សាទុកនៅឡើយទេ'}</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:14px">${isEn ? 'Tap Save or + to create a new circuit project.' : 'ចុចប៊ូតុង រក្សាទុក (Save) ឬ + ខាងលើដើម្បីបង្កើតគម្រោងថ្មី។'}</div>
          <button type="button" class="b pri" id="ws-empty-save">💾 ${isEn ? 'Save Current Circuit' : 'រក្សាទុកសៀគ្វីបច្ចុប្បន្ន'}</button>
        </div>`;

    const exmRows = Object.entries(EXAMPLES).map(([k, ex]) =>
      `<div class="ws-item" data-ws-exm="${esc(k)}">
        <div class="ws-item-left">
          <svg class="ws-doc-ic" style="color:var(--accent)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          <div class="ws-item-txt">
            <div class="ws-item-name">${esc(ex.name)}</div>
            <div class="ws-item-sub">${esc(ex.desc || '')}</div>
          </div>
        </div>
        <span style="color:var(--muted);font-size:16px">›</span>
      </div>`
    ).join('');

    overlay.innerHTML = `<style id="ws-ui-css">
      #ws-overlay{position:fixed;inset:0;z-index:50;background:var(--bg);color:var(--ink);display:flex;flex-direction:column}
      .ws-top{display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 12px;background:var(--panel);border-bottom:1px solid var(--grid);flex:none}
      .ws-top-l{display:flex;align-items:center;gap:12px}
      .ws-back{width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--ink);font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}
      .ws-back:hover{background:color-mix(in srgb,var(--ink) 10%,transparent)}
      .ws-title{font-size:18px;font-weight:700}
      .ws-top-r{display:flex;align-items:center;gap:6px}
      .ws-ic-btn{height:36px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:var(--ink);font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
      .ws-ic-btn:hover{background:color-mix(in srgb,var(--ink) 10%,transparent)}
      .ws-list{flex:1;overflow-y:auto;padding:4px 0 24px}
      .ws-item{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid color-mix(in srgb,var(--grid) 75%,transparent);cursor:pointer}
      .ws-item:hover{background:color-mix(in srgb,var(--ink) 5%,transparent)}
      .ws-item.cur{background:color-mix(in srgb,var(--accent) 10%,transparent)}
      .ws-item-left{display:flex;align-items:center;gap:14px;min-width:0;flex:1}
      .ws-doc-ic{width:22px;height:22px;color:var(--muted);flex:none}
      .ws-item-txt{min-width:0;flex:1}
      .ws-item-name{font-size:15.5px;font-weight:600;line-height:1.35;word-break:break-word}
      .ws-cur-dot{color:#10b981;font-size:11px;margin-left:4px}
      .ws-item-sub{font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ws-more-btn{width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--muted);font-size:20px;font-weight:700;cursor:pointer;flex:none}
      .ws-more-btn:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink)}
      .ws-pop{position:absolute;right:18px;top:44px;z-index:60;min-width:175px;background:var(--panel);border:1px solid var(--grid);border-radius:12px;padding:6px;box-shadow:0 10px 28px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:2px}
      .ws-pop button{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:0;border-radius:8px;background:transparent;color:var(--ink);font-size:14px;font-weight:600;text-align:left;cursor:pointer}
      .ws-pop button:hover{background:color-mix(in srgb,var(--ink) 10%,transparent)}
      .ws-pop button.del{color:var(--danger)}
      .ws-empty{text-align:center;padding:60px 20px}
      .ws-bot{display:grid;grid-template-columns:repeat(2,1fr);height:62px;background:var(--panel);border-top:1px solid var(--grid);flex:none}
      .ws-tab{border:0;background:transparent;color:var(--muted);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px;font-weight:700;cursor:pointer}
      .ws-tab-pill{padding:4px 20px;border-radius:99px;display:flex;align-items:center;justify-content:center}
      .ws-tab.act{color:var(--ink)}
      .ws-tab.act .ws-tab-pill{background:#059669;color:#ffffff}
    </style>

    <header class="ws-top">
      <div class="ws-top-l">
        <button type="button" class="ws-back" id="ws-close" title="ត្រឡប់ក្រោយ">←</button>
        <div class="ws-title">${activeTab === 'ws' ? 'Workspace' : (isEn ? 'Examples' : 'សៀគ្វីឧទាហរណ៍')}</div>
      </div>
      <div class="ws-top-r">
        <button type="button" class="ws-ic-btn" id="ws-save-cur" title="រក្សាទុកគម្រោងបច្ចុប្បន្ន">💾 <span>${isEn ? 'Save' : 'រក្សាទុក'}</span></button>
        <button type="button" class="ws-ic-btn" id="ws-new-btn" title="គម្រោងថ្មី">📁+</button>
        <button type="button" class="ws-ic-btn" id="ws-imp-btn" title="នាំចូល .mcc">📂</button>
      </div>
    </header>

    <main class="ws-list">${activeTab === 'ws' ? wsRows : exmRows}</main>

    <nav class="ws-bot">
      <button type="button" class="ws-tab ${activeTab === 'ws' ? 'act' : ''}" id="ws-tab-ws">
        <span class="ws-tab-pill">📁</span>
        <span>Workspace</span>
      </button>
      <button type="button" class="ws-tab ${activeTab === 'exm' ? 'act' : ''}" id="ws-tab-exm">
        <span class="ws-tab-pill">📖</span>
        <span>Examples</span>
      </button>
    </nav>`;

    Q('#ws-close').onclick = () => overlay.remove();
    Q('#ws-tab-ws').onclick = () => { activeTab = 'ws'; openMenuKey = null; render(); };
    Q('#ws-tab-exm').onclick = () => { activeTab = 'exm'; openMenuKey = null; render(); };

    const handleSavePrompt = () => {
      showWsDialog(overlay, {
        title: isEn ? 'Save Project' : 'រក្សាទុកគម្រោងក្នុង Workspace',
        message: isEn ? 'Enter project name:' : 'បញ្ចូលឈ្មោះគម្រោងដែលត្រូវរក្សាទុកក្នុងកម្មវិធី៖',
        defaultVal: state.proj || 'គម្រោងថ្មី',
        okText: isEn ? 'Save' : 'រក្សាទុក',
        onOk: name => {
          if (!name) return;
          if (hooks?.saveCurrent) hooks.saveCurrent(name);
          render();
        }
      });
    };

    Q('#ws-save-cur').onclick = handleSavePrompt;
    const emptySave = Q('#ws-empty-save');
    if (emptySave) emptySave.onclick = handleSavePrompt;

    Q('#ws-new-btn').onclick = () => {
      showWsDialog(overlay, {
        title: isEn ? 'New Project' : 'បង្កើតគម្រោងថ្មី',
        message: isEn ? 'Enter new project name:' : 'បញ្ចូលឈ្មោះគម្រោងថ្មី៖',
        defaultVal: 'គម្រោងថ្មី',
        okText: isEn ? 'Create' : 'បង្កើត',
        onOk: name => {
          if (!name) return;
          if (hooks?.createNew) hooks.createNew(name);
          overlay.remove();
        }
      });
    };

    Q('#ws-imp-btn').onclick = () => {
      overlay.remove();
      if (hooks?.importFile) hooks.importFile();
    };

    overlay.querySelectorAll('[data-ws-dots]').forEach(btn => {
      btn.onclick = ev => {
        ev.stopPropagation();
        const k = btn.dataset.wsDots;
        openMenuKey = (openMenuKey === k) ? null : k;
        render();
      };
    });

    overlay.querySelectorAll('[data-ws-act]').forEach(btn => {
      btn.onclick = ev => {
        ev.stopPropagation();
        const act = btn.dataset.wsAct;
        const k = btn.dataset.key;
        const oldNm = btn.dataset.name;
        openMenuKey = null;
        if (act === 'rename') {
          showWsDialog(overlay, {
            title: isEn ? 'Rename Project' : 'ប្តូរឈ្មោះគម្រោង',
            defaultVal: oldNm,
            okText: isEn ? 'Rename' : 'រក្សាទុក',
            onOk: newNm => {
              if (newNm && newNm !== oldNm) {
                renameWorkspaceProject(k, oldNm, newNm);
                if (hooks?.onChanged) hooks.onChanged();
              }
              render();
            }
          });
        } else if (act === 'delete') {
          showWsDialog(overlay, {
            title: isEn ? 'Delete Project' : 'លុបគម្រោង',
            message: isEn ? `Delete "${oldNm}" permanently?` : `តើអ្នកពិតជាចង់លុបគម្រោង "${oldNm}" មែនទេ?`,
            isConfirm: true,
            okText: isEn ? 'Delete' : 'លុបចោល',
            onOk: () => {
              deleteWorkspaceProject(k, oldNm);
              if (hooks?.onChanged) hooks.onChanged();
              render();
            }
          });
        } else if (act === 'export') {
          exportWorkspaceProject(k, oldNm);
          render();
        }
      };
    });

    overlay.querySelectorAll('[data-ws-open]').forEach(row => {
      row.onclick = ev => {
        if (ev.target.closest('[data-ws-dots]') || ev.target.closest('[data-ws-pop]')) return;
        const k = row.dataset.wsOpen;
        const proj = projects.find(x => x.key === k);
        if (proj && hooks?.openProject) {
          hooks.openProject(proj.data, proj.name);
          overlay.remove();
        }
      };
    });

    overlay.querySelectorAll('[data-ws-exm]').forEach(row => {
      row.onclick = () => {
        const exKey = row.dataset.wsExm;
        if (hooks?.openExample) {
          hooks.openExample(exKey);
          overlay.remove();
        }
      };
    });

    overlay.onclick = ev => {
      if (openMenuKey && !ev.target.closest('[data-ws-pop]') && !ev.target.closest('[data-ws-dots]')) {
        openMenuKey = null;
        render();
      }
    };
  };

  render();
}