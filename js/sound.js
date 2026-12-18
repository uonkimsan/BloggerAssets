/* ==========================================================================
   ឯកសារ៖ js/sound.js
   តួនាទី៖ គ្រប់គ្រងសំឡេងឧស្សាហកម្មពិតៗ (Button, Switch, MCB, Contactor, Relay, Motor, Buzzer, Fault, Wire)
   ========================================================================== */
import { state } from './state.js';
import { D } from './components.js';

const BASE = 'assets/audio/';

// បញ្ជីឯកសារសំឡេងតាមប្រភេទនីមួយៗ (ចៃដន្យបន្តិចបន្តួចដើម្បីឱ្យដូចសំឡេងពិតៗ)
const BANKS = {
  btnOn:       ['button_on_01.wav', 'button_on_02.wav', 'button_on_03.wav'],
  btnOff:      ['button_off_01.wav', 'button_off_02.wav', 'button_off_03.wav'],
  toggle:      ['toggle_01.wav', 'toggle_02.wav', 'toggle_03.wav'],
  limit:       ['automation/limit_click.wav'],
  mcbOn:       ['mcb_on_01.wav', 'mcb_on_02.wav', 'mcb_on_03.wav'],
  mcbOff:      ['mcb_off_01.wav', 'mcb_off_02.wav', 'mcb_off_03.wav'],
  mcbTrip:     ['mcb_trip_01.wav', 'mcb_trip_02.wav', 'mcb_trip_03.wav'],
  contactorOn: ['contactor_on_01.wav', 'contactor_on_02.wav', 'contactor_on_03.wav', 'contactor_on_04.wav'],
  contactorOff:['contactor_off_01.wav', 'contactor_off_02.wav', 'contactor_off_03.wav', 'contactor_off_04.wav'],
  relayOn:     ['relay_on_01.wav', 'relay_on_02.wav', 'relay_on_03.wav'],
  relayOff:    ['relay_off_01.wav', 'relay_off_02.wav', 'relay_off_03.wav'],
  motorStart:  ['motor_start.wav'],
  motorStop:   ['motor_stop.wav'],
  fault:       ['fault.wav'],
  wire:        ['wire_connect.wav']
};

// រក្សាទុក Audio Cache ដើម្បីកុំឱ្យទាញឯកសារដដែលៗច្រើនដង
const cache = new Map();
function getAudio(relPath) {
  if (!cache.has(relPath)) {
    const a = new Audio(BASE + relPath);
    a.preload = 'auto';
    cache.set(relPath, a);
  }
  return cache.get(relPath);
}

// ពិនិត្យថាតើអ្នកប្រើប្រាស់បើកសំឡេងឬអត់ (លំនាំដើម ON)
const isSoundEnabled = () => state.opt?.sound !== false;

// ចាក់សំឡេងខ្លីៗ (One-shot SFX)
export function playSfx(bankKey, vol = 0.65) {
  if (!isSoundEnabled()) return;
  const list = BANKS[bankKey];
  if (!list || !list.length) return;
  const pick = list[Math.floor(Math.random() * list.length)];
  try {
    const base = getAudio(pick);
    const inst = base.cloneNode();
    inst.volume = Math.min(1, Math.max(0, vol));
    inst.play().catch(() => {});
  } catch (_) {}
}

// Web Audio API សម្រាប់សំឡេងរត់ជាប់ឥតដាច់ (Seamless Gapless Loop គ្មានចន្លោះឈប់)
let audioCtx = null;
const bufferCache = new Map();
function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

async function loadAudioBuffer(relPath) {
  if (bufferCache.has(relPath)) return bufferCache.get(relPath);
  const ctx = getAudioCtx();
  if (!ctx) return null;
  const p = fetch(BASE + relPath)
    .then(r => r.arrayBuffer())
    .then(ab => ctx.decodeAudioData(ab))
    .catch(() => null);
  bufferCache.set(relPath, p);
  return p;
}

const loops = {
  motor: null,
  motorType: '',
  motorToken: 0,
  alarm: null,
  alarmType: '',
  alarmToken: 0
};

function setLoop(slot, relPath, active, vol = 0.45) {
  const tokenKey = slot + 'Token';
  if (!isSoundEnabled() || !active) {
    loops[tokenKey]++;
    if (loops[slot]) {
      try { loops[slot].stop(); loops[slot].disconnect(); } catch (_) {}
      loops[slot] = null;
      loops[slot + 'Type'] = '';
    }
    return;
  }
  if (loops[slot] && loops[slot + 'Type'] === relPath) {
    const ctx = getAudioCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  if (loops[slot]) {
    try { loops[slot].stop(); loops[slot].disconnect(); } catch (_) {}
    loops[slot] = null;
  }
  loops[slot + 'Type'] = relPath;
  const myToken = ++loops[tokenKey];

  loadAudioBuffer(relPath).then(buf => {
    if (!buf || loops[tokenKey] !== myToken || !isSoundEnabled()) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    // កាត់គែមដើម និងចុងបន្តិច (0.04s) ដើម្បីកុំឱ្យឮសំឡេង "តឹក" ត្រង់ចំណុចតភ្ជាប់រង្វិលជុំ
    if (buf.duration > 0.2) {
      src.loopStart = 0.04;
      src.loopEnd = buf.duration - 0.04;
    }
    gain.gain.value = Math.min(1, Math.max(0, vol));
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
    loops[slot] = src;
  });
}

// តាមដានស្ថានភាពមុន (Previous State) ដើម្បីចាប់ចំណុចប្រែប្រួល ON <-> OFF ក្នុង Simulation
let prevOut = {};
let prevMotors = new Set();
let prevShort = false;

export function resetSoundState() {
  prevOut = {};
  prevMotors = new Set();
  prevShort = false;
  setLoop('motor', '', false);
  setLoop('alarm', '', false);
}

// ហៅរៀងរាល់ជំហាន Simulation (ក្នុង solver.js) ដើម្បីបន្លឺសំឡេងតាមស្ថានភាពជាក់ស្តែង
export function syncSimulationSounds(live) {
  if (!state.sim || !live || !isSoundEnabled()) {
    resetSoundState();
    return;
  }

  // ១. សំឡេងពេលមានសៀគ្វីខ្លី (Short Circuit Fault)
  if (live.short && !prevShort) {
    playSfx('fault', 0.85);
  }
  prevShort = !!live.short;

  // ២. សំឡេងកុងតាក់ទ័រ (KM) និងរ៉េឡេ (KA / KT) ពេលស្រូបចូល ឬលែងវិញ
  const curOut = state.out || {};
  const allTags = new Set([...Object.keys(prevOut), ...Object.keys(curOut)]);
  allTags.forEach(tag => {
    const wasOn = !!prevOut[tag];
    const isOn = !!curOut[tag];
    if (wasOn === isOn) return;

    // ពិនិត្យថាតើ Tag នេះជាកុងតាក់ទ័រកម្លាំង ឬរ៉េឡេបញ្ជា
    const hasPowerContactor = state.els.some(e =>
      e.tag === tag && (D[e.type]?.k === 'T' || e.type === 'ct3' || e.type.startsWith('ic_contactor'))
    );
    const hasCoil = state.els.some(e => e.tag === tag && D[e.type]?.k === 'C');
    if (!hasPowerContactor && !hasCoil) return;

    if (hasPowerContactor) {
      playSfx(isOn ? 'contactorOn' : 'contactorOff', 0.65);
    } else {
      playSfx(isOn ? 'relayOn' : 'relayOff', 0.55);
    }
  });
  prevOut = { ...curOut };

  // ៣. សំឡេងម៉ូទ័រ (Start -> Run Loop -> Stop) និងម៉ាស៊ីនភ្លើង
  const curMotors = new Set();
  let runTrack = 'motor_run.wav';
  state.els.forEach(e => {
    const d = D[e.type];
    if (!d) return;
    if (d.k === 'M' || e.type === 'ic_generator3ph') {
      const res = live.en(e);
      if (res && res.on && !live.short) {
        curMotors.add(e.id);
        if (e.type === 'ic_motorDC') runTrack = 'bldc_run.wav';
      }
    }
  });

  // ពិនិត្យម៉ូទ័រដែលទើបចាប់ផ្តើមវិល ឬទើបឈប់
  curMotors.forEach(id => {
    if (!prevMotors.has(id)) playSfx('motorStart', 0.6);
  });
  prevMotors.forEach(id => {
    if (!curMotors.has(id)) playSfx('motorStop', 0.6);
  });
  prevMotors = curMotors;

  // បើកសំឡេងម៉ូទ័រវិលជាប់ (Loop) ដរាបណាមានម៉ូទ័រយ៉ាងតិច ១ កំពុងដំណើរការ
  setLoop('motor', runTrack, curMotors.size > 0, 0.35);

  // ៤. សំឡេងរោទិ៍ (Buzzer / Siren / Ring)
  let activeAlarmTrack = '';
  state.els.forEach(e => {
    const d = D[e.type];
    if (!d || d.k !== 'L') return;
    const tpName = e.type.toLowerCase();
    if (tpName === 'buzz' || tpName.includes('buzzer') || tpName.includes('siren') || tpName.includes('ring')) {
      const res = live.en(e);
      if (res && res.on && !live.short) {
        activeAlarmTrack = tpName.includes('siren') ? 'fire/roshni_t01.wav' : 'buzzer.wav';
      }
    }
  });
  setLoop('alarm', activeAlarmTrack, !!activeAlarmTrack, 0.5);
}