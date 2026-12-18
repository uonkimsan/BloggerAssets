/* ==========================================================================
   ឯកសារ៖ js/library.js
   តួនាទី៖ កន្លែងគ្រប់គ្រងបណ្ណាល័យឧបករណ៍តែមួយគត់ (Single Source of Truth)
          រក្សាក្រុម ពណ៌សម្គាល់ លំដាប់ឧបករណ៍ និងឈ្មោះ ២ ភាសា (ខ្មែរ / អង់គ្លេស)
   ========================================================================== */

// ១. ក្រុមឧបករណ៍សម្រាប់បង្ហាញជា Accordion (មានពណ៌ Dot + ឈ្មោះ ២ ភាសា)
export const LIBRARY_CATEGORIES = [
  { id: 'S', km: 'ប្រភពភ្លើង', en: 'Sources', color: '#10b981' },
  { id: 'P', km: 'ឧបករណ៍ការពារ', en: 'Protection', color: '#ef4444' },
  { id: 'W', km: 'ប៊ូតុង & កុងតាក់', en: 'Switches', color: '#a855f7' },
  { id: 'C', km: 'បូប៊ីន & កំណត់ពេល', en: 'Coils', color: '#facc15' },
  { id: 'A', km: 'កុងតាក់ជំនួយ', en: 'Auxiliaries', color: '#3b82f6' },
  { id: 'T', km: 'កុងតាក់ទ័រកម្លាំង', en: 'Contactors', color: '#22d3ee' },
  { id: 'L', km: 'ចង្កៀង & សំឡេង', en: 'Signalling', color: '#f59e0b' },
  { id: 'M', km: 'ម៉ូទ័រ', en: 'Motors', color: '#14b8a6' },
  { id: 'X', km: 'អក្សរ & តំណខ្សែ', en: 'Other', color: '#fb923c' }
];

// ២. បញ្ជីឧបករណ៍ទាំងអស់ (km: ភាសាខ្មែរ, en: ភាសាអង់គ្លេស)
export const LIBRARY_ITEMS = {
  // --- ប្រភពភ្លើង (Sources - S) ---
  srcL1:               { k: 'S', km: 'ប្រភពហ្វាស L1', en: 'Phase L1' },
  srcL2:               { k: 'S', km: 'ប្រភពហ្វាស L2', en: 'Phase L2' },
  srcL3:               { k: 'S', km: 'ប្រភពហ្វាស L3', en: 'Phase L3' },
  srcN:                { k: 'S', km: 'ប្រភពណឺត N', en: 'Neutral N' },
  srcPE:               { k: 'S', km: 'ប្រភពដីការពារ PE', en: 'Source PE' },
  srcP:                { k: 'S', km: 'ប្រភពវិជ្ជមាន +DC', en: 'Source +DC' },
  srcM:                { k: 'S', km: 'ប្រភពអវិជ្ជមាន −DC', en: 'Source −DC' },
  src3ph:              { k: 'S', km: 'ប្រភព ៣ ហ្វាស (L1-L2-L3)', en: '3-Phase Source (L1-L2-L3)' },
  srcNL1L2L3:          { k: 'S', km: 'ប្រភព N + ៣ ហ្វាស (N-L1-L2-L3)', en: 'N + 3-Phase Source (N-L1-L2-L3)' },
  ic_sourceL1L2L3N:    { k: 'S', km: 'ប្រភព ៣ ហ្វាស + N (L3-L2-L1-N)', en: '3-Phase + N Source (L3-L2-L1-N)' },
  ic_battery:          { k: 'S', km: 'ប្រភពភ្លើងអាគុយ DC', en: 'DC Battery' },
  ic_generator3ph:     { k: 'S', km: 'ម៉ាស៊ីនភ្លើង ៣ ហ្វាស', en: '3-Phase Generator' },
  ic_junctionPE:       { k: 'S', km: 'តំណបំបែកខ្សែដី PE', en: 'Ground Terminal PE' },
  ic_sourceGnd:        { k: 'S', km: 'ប្រភពខ្សែដី PE', en: 'Grounding PE' },
  ic_powerSupply:      { k: 'S', km: 'ប្រភពបំប្លែងភ្លើង 8P', en: 'Power Supply 8P' },
  ic_powerSupply2:     { k: 'S', km: 'ប្រភពបំប្លែងភ្លើង 4P', en: 'Power Supply 4P' },

  // --- ឧបករណ៍ការពារ (Protection - P) ---
  fuse:                { k: 'P', km: 'ហ្វុយស៊ីប 1P', en: 'Fuse 1P' },
  ic_fuse2p:           { k: 'P', km: 'ហ្វុយស៊ីប 2P', en: 'Fuse 2P' },
  ic_fuse3p:           { k: 'P', km: 'ហ្វុយស៊ីប 3P', en: 'Fuse 3P' },
  ic_fuse4p:           { k: 'P', km: 'ហ្វុយស៊ីប 4P', en: 'Fuse 4P' },
  ic_fuseSwitch1p:     { k: 'P', km: 'កុងតាក់ហ្វុយស៊ីប 1P', en: 'Fuse Switch 1P' },
  ic_fuseSwitch1pn:    { k: 'P', km: 'កុងតាក់ហ្វុយស៊ីប 1P+N', en: 'Fuse Switch 1P+N' },
  ic_fuseSwitch2p:     { k: 'P', km: 'កុងតាក់ហ្វុយស៊ីប 2P', en: 'Fuse Switch 2P' },
  ic_fuseSwitch3p:     { k: 'P', km: 'កុងតាក់ហ្វុយស៊ីប 3P', en: 'Fuse Switch 3P' },
  ic_fuseSwitch3pn:    { k: 'P', km: 'កុងតាក់ហ្វុយស៊ីប 3P+N', en: 'Fuse Switch 3P+N' },
  ic_fuseSwitch4p:     { k: 'P', km: 'កុងតាក់ហ្វុយស៊ីប 4P', en: 'Fuse Switch 4P' },
  brk1:                { k: 'P', km: 'ឌីសង់ទ័រ 1P', en: 'Breaker 1P' },
  brk2:                { k: 'P', km: 'ឌីសង់ទ័រ 2P', en: 'Breaker 2P' },
  brk3:                { k: 'P', km: 'ឌីសង់ទ័រ 3P', en: 'Breaker 3P' },
  ic_breaker4p:        { k: 'P', km: 'ឌីសង់ទ័រ 4P', en: 'Breaker 4P' },
  ic_tmBreaker1p:      { k: 'P', km: 'ឌីសង់ទ័រ MCB 1P', en: 'Thermal-Mag Breaker 1P' },
  ic_tmBreaker2p:      { k: 'P', km: 'ឌីសង់ទ័រ MCB 2P', en: 'Thermal-Mag Breaker 2P' },
  ic_tmBreaker3p:      { k: 'P', km: 'ឌីសង់ទ័រ MCB 3P', en: 'Thermal-Mag Breaker 3P' },
  ic_tmBreaker4p:      { k: 'P', km: 'ឌីសង់ទ័រ MCB 4P', en: 'Thermal-Mag Breaker 4P' },
  mbrk3:               { k: 'P', km: 'ឌីសង់ទ័រម៉ូទ័រ 3P', en: 'Motor Breaker 3P' },
  ic_motorBreaker1p:   { k: 'P', km: 'ឌីសង់ទ័រម៉ូទ័រ 1P', en: 'Motor Breaker 1P' },
  ic_motorBreaker2p:   { k: 'P', km: 'ឌីសង់ទ័រម៉ូទ័រ 2P', en: 'Motor Breaker 2P' },
  ic_motorBreaker4p:   { k: 'P', km: 'ឌីសង់ទ័រម៉ូទ័រ 4P', en: 'Motor Breaker 4P' },
  ic_rcboBreaker2p:    { k: 'P', km: 'ឌីសង់ទ័រ RCBO 2P', en: 'RCBO Breaker 2P' },
  ic_rcboBreaker4p:    { k: 'P', km: 'ឌីសង់ទ័រ RCBO 4P', en: 'RCBO Breaker 4P' },
  ic_rccbBreaker2p:    { k: 'P', km: 'ឌីសង់ទ័រ RCCB 2P', en: 'RCCB Breaker 2P' },
  ic_rccbBreaker4p:    { k: 'P', km: 'ឌីសង់ទ័រ RCCB 4P', en: 'RCCB Breaker 4P' },
  ic_isolator1p:       { k: 'P', km: 'អាយសូឡេទ័រ 1P', en: 'Isolator 1P' },
  ic_isolator2p:       { k: 'P', km: 'អាយសូឡេទ័រ 2P', en: 'Isolator 2P' },
  ic_isolator3p:       { k: 'P', km: 'អាយសូឡេទ័រ 3P', en: 'Isolator 3P' },
  ic_isolator4p:       { k: 'P', km: 'អាយសូឡេទ័រ 4P', en: 'Isolator 4P' },
  ol3:                 { k: 'P', km: 'រ៉េឡេកម្ដៅ OL 3P', en: 'Thermal Overload 3P' },
  ic_overload1p:       { k: 'P', km: 'រ៉េឡេកម្ដៅ OL 1P', en: 'Thermal Overload 1P' },
  ic_overload2p:       { k: 'P', km: 'រ៉េឡេកម្ដៅ OL 2P', en: 'Thermal Overload 2P' },
  ic_phaseFailure:     { k: 'P', km: 'រ៉េឡេការពារបាត់ហ្វាស', en: 'Phase Failure Relay' },

  // --- ប៊ូតុង & កុងតាក់ (Switches - W) ---
  btnNO:               { k: 'W', km: 'ប៊ូតុងចុច NO', en: 'Push Button NO' },
  btnNC:               { k: 'W', km: 'ប៊ូតុងចុច NC', en: 'Push Button NC' },
  ic_buttonNONC:       { k: 'W', km: 'ប៊ូតុងចុច NC+NO', en: 'Push Button NC+NO' },
  ic_buttonCON:        { k: 'W', km: 'ប៊ូតុងចុចប្តូរទិស', en: 'Push Button Changeover' },
  ic_buttonCrossover:  { k: 'W', km: 'ប៊ូតុងខ្វែង', en: 'Push Button Crossover' },
  estop:               { k: 'W', km: 'ប៊ូតុងសង្គ្រោះបន្ទាន់ NC', en: 'Emergency Stop NC' },
  ic_emergencyNO:      { k: 'W', km: 'ប៊ូតុងសង្គ្រោះបន្ទាន់ NO', en: 'Emergency Stop NO' },
  ic_emergencyNONC:    { k: 'W', km: 'ប៊ូតុងសង្គ្រោះបន្ទាន់ NC+NO', en: 'Emergency Stop NC+NO' },
  ic_emergencyCON:     { k: 'W', km: 'ប៊ូតុងសង្គ្រោះបន្ទាន់ CON', en: 'Emergency Stop Changeover' },
  swNO:                { k: 'W', km: 'កុងតាក់បិទ/បើក NO', en: 'Switch NO' },
  ic_switchNC:         { k: 'W', km: 'កុងតាក់បិទ/បើក NC', en: 'Switch NC' },
  ic_switchNONC:       { k: 'W', km: 'កុងតាក់ NC+NO', en: 'Switch NC+NO' },
  ic_switchCON:        { k: 'W', km: 'កុងតាក់ប្តូរទិស', en: 'Switch Changeover' },
  ic_switchCrossover:  { k: 'W', km: 'កុងតាក់ខ្វែង', en: 'Switch Crossover' },
  ic_switch3p0:        { k: 'W', km: 'កុងតាក់ ៣ ទីតាំង I-0-II', en: '3-Pos Switch I-0-II' },
  ic_switch3p:         { k: 'W', km: 'កុងតាក់ ៣ ទីតាំង I-II-III', en: '3-Pos Switch I-II-III' },
  ic_rollerNO:         { k: 'W', km: 'កុងតាក់កង់រមៀល NO', en: 'Limit Switch NO' },
  ic_rollerNC:         { k: 'W', km: 'កុងតាក់កង់រមៀល NC', en: 'Limit Switch NC' },
  ic_rollerNONC:       { k: 'W', km: 'កុងតាក់កង់រមៀល NC+NO', en: 'Limit Switch NC+NO' },
  ic_rollerCON:        { k: 'W', km: 'កុងតាក់កង់រមៀល CON', en: 'Limit Switch Changeover' },

  // --- បូប៊ីន & កំណត់ពេល (Coils - C) ---
  coil:                { k: 'C', km: 'បូប៊ីនកុងតាក់ទ័រ / រ៉េឡេ', en: 'Contactor / Relay Coil' },
  timerOn:             { k: 'C', km: 'បូប៊ីនកំណត់ពេល TON', en: 'On-Delay Timer (TON)' },
  timerOff:            { k: 'C', km: 'បូប៊ីនកំណត់ពេល TOF', en: 'Off-Delay Timer (TOF)' },
  ic_coilDelayOnOff:   { k: 'C', km: 'បូប៊ីនកំណត់ពេល On-Off Delay', en: 'On-Off-Delay Timer Coil' },
  ic_coilFlasher:      { k: 'C', km: 'បូប៊ីនភ្លឹបភ្លែត', en: 'Flasher Relay' },
  ic_coilLatch:        { k: 'C', km: 'បូប៊ីនចាក់សោរ', en: 'Impulse Latch Relay' },
  ic_coilSolenoid:     { k: 'C', km: 'បូប៊ីនសូលេណូអ៊ីត', en: 'Solenoid Coil' },

  // --- កុងតាក់ជំនួយ (Auxiliaries - A) ---
  conNO:               { k: 'A', km: 'កុងតាក់ជំនួយ NO', en: 'Aux Contact NO' },
  conNC:               { k: 'A', km: 'កុងតាក់ជំនួយ NC', en: 'Aux Contact NC' },
  ic_contactNONC:      { k: 'A', km: 'កុងតាក់ជំនួយ NC+NO', en: 'Aux Contact NC+NO' },
  ic_contactCON:       { k: 'A', km: 'កុងតាក់ជំនួយប្តូរទិស', en: 'Aux Changeover' },
  tmNO:                { k: 'A', km: 'កុងតាក់ Timer TON NO', en: 'Timer TON Contact NO' },
  tmNC:                { k: 'A', km: 'កុងតាក់ Timer TON NC', en: 'Timer TON Contact NC' },
  ic_contactNONCDelayOn: { k: 'A', km: 'កុងតាក់ Timer TON NC+NO', en: 'Timer TON Contact NC+NO' },
  ic_contactCONDelayOn:  { k: 'A', km: 'កុងតាក់ Timer TON CON', en: 'Timer TON Changeover' },
  ic_contactNODelayOff: { k: 'A', km: 'កុងតាក់ Timer TOF NO', en: 'Timer TOF Contact NO' },
  ic_contactNCDelayOff: { k: 'A', km: 'កុងតាក់ Timer TOF NC', en: 'Timer TOF Contact NC' },
  ic_contactNONCDelayOff:{ k: 'A', km: 'កុងតាក់ Timer TOF NC+NO', en: 'Timer TOF Contact NC+NO' },
  ic_contactCONDelayOff: { k: 'A', km: 'កុងតាក់ Timer TOF CON', en: 'Timer TOF Changeover' },

  // --- កុងតាក់ទ័រកម្លាំង (Contactors - T) ---
  ic_contactor1p:      { k: 'T', km: 'កុងតាក់ទ័រ NO 1P', en: 'Contactor NO 1P' },
  ic_contactor2p:      { k: 'T', km: 'កុងតាក់ទ័រ NO 2P', en: 'Contactor NO 2P' },
  ct3:                 { k: 'T', km: 'កុងតាក់ទ័រ NO 3P', en: 'Contactor NO 3P' },
  ic_contactor4p:      { k: 'T', km: 'កុងតាក់ទ័រ NO 4P', en: 'Contactor NO 4P' },
  ic_contactorNC1p:    { k: 'T', km: 'កុងតាក់ទ័រ NC 1P', en: 'Contactor NC 1P' },
  ic_contactorNC2p:    { k: 'T', km: 'កុងតាក់ទ័រ NC 2P', en: 'Contactor NC 2P' },
  ic_contactorNC3p:    { k: 'T', km: 'កុងតាក់ទ័រ NC 3P', en: 'Contactor NC 3P' },
  ic_contactorNC4p:    { k: 'T', km: 'កុងតាក់ទ័រ NC 4P', en: 'Contactor NC 4P' },

  // --- ចង្កៀង & សំឡេង (Signalling - L) ---
  lamp:                { k: 'L', km: 'ចង្កៀងសញ្ញា (លឿង)', en: 'Pilot Light (Yellow)' },
  lampRun:             { k: 'L', km: 'ចង្កៀង Run (បៃតង)', en: 'Run Light (Green)' },
  lampStop:            { k: 'L', km: 'ចង្កៀង Stop (ក្រហម)', en: 'Stop Light (Red)' },
  lampTrip:            { k: 'L', km: 'ចង្កៀង Trip (ទឹកក្រូច)', en: 'Trip Light (Amber)' },
  lampBlue:            { k: 'L', km: 'ចង្កៀងសញ្ញា (ខៀវ)', en: 'Pilot Light (Blue)' },
  lampWhite:           { k: 'L', km: 'ចង្កៀងសញ្ញា (ស)', en: 'Pilot Light (White)' },
  ic_lampBlink:        { k: 'L', km: 'ចង្កៀងភ្លឹបភ្លែត', en: 'Blinking Light' },
  buzz:                { k: 'L', km: 'សំឡេងរោទិ៍ Buzzer', en: 'Buzzer' },
  ic_siren:            { k: 'L', km: 'ស៊ីរ៉ែនប្រកាសអាសន្ន', en: 'Siren' },
  ic_ring:             { k: 'L', km: 'កណ្តឹងរោទិ៍', en: 'Bell Ring' },

  // --- ម៉ូទ័រ (Motors - M) ---
  mot1:                { k: 'M', km: 'ម៉ូទ័រ ១ ហ្វាស', en: '1-Phase Motor' },
  mot3:                { k: 'M', km: 'ម៉ូទ័រ ៣ ហ្វាស', en: '3-Phase Motor' },
  ic_motorStarDelta:   { k: 'M', km: 'ម៉ូទ័រផ្កាយ-ត្រីកោណ', en: 'Star/Delta Motor' },
  ic_motorDhalander:   { k: 'M', km: 'ម៉ូទ័រ ២ ល្បឿន Dahlander', en: 'Dahlander 2-Speed Motor' },
  ic_motorTwoSpeeds:   { k: 'M', km: 'ម៉ូទ័រ ២ ល្បឿនរបុំពីរ', en: 'Two-Speed Separated Motor' },
  ic_motorDC:          { k: 'M', km: 'ម៉ូទ័រចរន្តជាប់ DC', en: 'DC Motor' },

  // --- អក្សរ & តំណខ្សែ (Other - X) ---
  txt:                 { k: 'X', km: 'អក្សរចំណាំ', en: 'Text Label' },
  ic_diode:            { k: 'X', km: 'ឌីយ៉ូត', en: 'Diode' },
  ic_junction2p:       { k: 'X', km: 'តំណខ្សែត្រង់', en: 'Straight Junction 2P' },
  ic_junction2p90:     { k: 'X', km: 'តំណខ្សែកែង 90°', en: 'Corner Junction 90°' },
  ic_junction3p:       { k: 'X', km: 'តំណខ្សែប្រសព្វ ៣ ផ្លូវ', en: 'T-Junction 3P' },
  ic_junction4p:       { k: 'X', km: 'តំណខ្សែប្រសព្វ ៤ ផ្លូវ', en: 'Cross Junction 4P' },
  ic_arrowSource:      { k: 'X', km: 'ព្រួញបញ្ជូនចរន្តចេញ', en: 'Source Arrow' },
  ic_arrowDestination: { k: 'X', km: 'ព្រួញទទួលចរន្តចូល', en: 'Destination Arrow' }
};

const EXCLUDED_LIBRARY_KEYS = new Set(['olNC', 'olNO']);

// ទាញលំដាប់ key របស់ឧបករណ៍សម្រាប់បង្ហាញក្នុងបណ្ណាល័យ ដោយផ្អែកលើ LIBRARY_ITEMS ជាគោល
export function getOrderedLibraryKeys(D) {
  const fromLib = Object.keys(LIBRARY_ITEMS).filter(k => k in D && !EXCLUDED_LIBRARY_KEYS.has(k));
  const extraFromD = Object.keys(D).filter(k => !(k in LIBRARY_ITEMS) && !EXCLUDED_LIBRARY_KEYS.has(k));
  return [...fromLib, ...extraFromD];
}

// អនុវត្តក្រុម (k) និងឈ្មោះ (nm) តាមភាសា ('km' ឬ 'en') ទៅលើ D
export function applyLibraryConfig(D, lang = 'km') {
  const isEn = lang === 'en';
  Object.entries(LIBRARY_ITEMS).forEach(([key, cfg]) => {
    if (!D[key]) return;
    if (cfg.k) D[key].k = cfg.k;
    D[key].nm = isEn ? (cfg.en || cfg.km || D[key].nm) : (cfg.km || cfg.en || D[key].nm);
  });
}