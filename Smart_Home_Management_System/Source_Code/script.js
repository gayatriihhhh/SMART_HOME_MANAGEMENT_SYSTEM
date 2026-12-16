'use strict';
/* Smart Home Management System
   All sensor values are SIMULATED. State is saved in LocalStorage. */

const KEY = 'shms_v1';
const LIGHT_W = 12, AC_W = 1400, BASE_W = 60;
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEK_KWH = [11.2, 9.8, 12.4, 10.1, 13.0, 15.2, 14.1];
const HOUR_KWH = [.2,.2,.2,.2,.2,.3,.5,.8,.5,.4,.4,.4,.5,.5,.4,.4,.5,.8,1.1,1.2,1,.7,.4,.3];
const SAVINGS = [['Lighting', 30], ['Heating / cooling', 20], ['Standby loads', 25], ['Appliances', 15]];
const SCENES = {
  Relax:  { l1: [1, 35], l2: [0, 0],  l3: [1, 30],  l4: [1, 50] },
  Movie:  { l1: [1, 15], l2: [0, 0],  l3: [0, 0],   l4: [0, 0] },
  Bright: { l1: [1, 100], l2: [1, 100], l3: [1, 100], l4: [1, 100] },
  Night:  { l1: [0, 0],  l2: [0, 0],  l3: [0, 0],   l4: [1, 30] }
};
const ICON = { motion: '🚶', smoke: '🔥', gas: '💨', leak: '💧', device: '🔌' };
const ACT = { lightsOff: 'turn off all lights', lightsOn: 'turn on all lights', acOn: 'turn the AC on',
  acOff: 'turn the AC off', lockAll: 'lock all doors', appsOff: 'switch off all appliances' };

/* ---------- State ---------- */
function defaults() {
  return {
    theme: 'light', rate: 8, scene: 'Custom',
    lights: [
      { id: 'l1', name: 'Living Room', on: true, bri: 80 }, { id: 'l2', name: 'Kitchen', on: false, bri: 60 },
      { id: 'l3', name: 'Bedroom', on: false, bri: 40 }, { id: 'l4', name: 'Porch', on: true, bri: 100 }],
    lightSched: { enabled: true, on: '18:30', off: '23:00' },
    climate: { temp: 27, target: 24, ac: false, humidity: 58 },
    locks: [{ id: 'd1', name: 'Front Door', locked: true }, { id: 'd2', name: 'Back Door', locked: true },
      { id: 'd3', name: 'Garage Door', locked: false }],
    motion: { last: Date.now() },
    alarms: { smoke: false, gas: false, leak: false },
    apps: [
      { id: 'a1', name: 'Washing Machine', w: 500, on: false, timerEnd: null },
      { id: 'a2', name: 'Water Heater', w: 2000, on: false, timerEnd: null },
      { id: 'a3', name: 'Television', w: 120, on: true, timerEnd: null },
      { id: 'a4', name: 'Refrigerator', w: 150, on: true, timerEnd: null, essential: true },
      { id: 'a5', name: 'Coffee Maker', w: 800, on: false, timerEnd: null }],
    schedules: [{ id: 's1', app: 'a5', time: '07:00', action: 'on' }],
    rules: [
      { id: 'r1', cond: 'nomotion', val: 30, act: 'lightsOff', enabled: true },
      { id: 'r2', cond: 'temp', val: 29, act: 'acOn', enabled: true },
      { id: 'r3', cond: 'alarm', val: 0, act: 'lightsOn', enabled: true },
      { id: 'r4', cond: 'nomotion', val: 60, act: 'lockAll', enabled: false }],
    notes: [
      { id: 1, type: 'device', msg: 'System started. All readings are simulated.', time: '08:00', read: true },
      { id: 2, type: 'device', msg: 'Garage Door is unlocked.', time: '08:05', read: true }]
  };
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = Object.assign(defaults(), JSON.parse(raw)); s.motion.last = Date.now(); return s; }
  } catch (e) { /* ignore and use defaults */ }
  return defaults();
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const sum = a => a.reduce((x, y) => x + y, 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const motionNow = () => Date.now() - S.motion.last < 8000;
const anyAlarm = () => Object.values(S.alarms).some(Boolean);
const dev = m => notify('device', m);

function power() {
  return {
    Lighting: Math.round(sum(S.lights.map(l => l.on ? LIGHT_W * l.bri / 100 : 0))),
    Climate: S.climate.ac ? AC_W : 0,
    Appliances: sum(S.apps.map(a => a.on ? a.w : 0)),
    Standby: BASE_W
  };
}
const totalW = () => sum(Object.values(power()));
function counts() {
  const total = S.lights.length + S.apps.length + 1;
  const active = S.lights.filter(l => l.on).length + S.apps.filter(a => a.on).length + (S.climate.ac ? 1 : 0);
  return { total, active };
}
function secStatus() {
  if (anyAlarm()) return ['Alert', 'bad'];
  if (S.locks.some(l => !l.locked)) return ['Attention', 'warn'];
  return ['Secure', 'ok'];
}

function notify(type, msg) {
  S.notes.unshift({ id: Date.now() + Math.random(), type, msg, time: nowHM(), read: false });
  S.notes = S.notes.slice(0, 40);
  toast(type, msg);
}
function toast(type, msg) {
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = (ICON[type] || '') + ' ' + msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

/* ---------- Markup helpers ---------- */
const sw = (a, id, on, x = '') => `<label class="sw"><input type="checkbox" data-act="${a}" data-id="${id}" ${x} ${on ? 'checked' : ''} aria-label="${a} switch"><i></i></label>`;
const stat = (label, val, ic, k = '') => `<div class="card stat ${k}"><span class="ic">${ic}</span><div><span class="muted">${label}</span><b>${val}</b></div></div>`;
const noteList = arr => arr.length ? `<ul class="notes">${arr.map(n => `<li class="${n.type} ${n.read ? '' : 'unread'}"><span class="ni">${ICON[n.type]}</span><div><b>${n.msg}</b><small>${n.time}</small></div></li>`).join('')}</ul>`
  : '<p class="empty">No notifications yet. Use the simulate buttons to trigger an event.</p>';
const simButtons = () => `<div class="row wrap">
  <button class="btn" data-act="sim" data-v="motion">🚶 Simulate motion</button>
  <button class="btn" data-act="sim" data-v="smoke">🔥 Simulate smoke</button>
  <button class="btn" data-act="sim" data-v="gas">💨 Simulate gas leak</button>
  <button class="btn" data-act="sim" data-v="leak">💧 Simulate water leak</button>
  <button class="btn" data-act="clearAlarms">Clear alarms</button></div>`;
const ruleText = r => ({ nomotion: `If nobody is detected for ${r.val} s`, temp: `If temperature is above ${r.val}°C`,
  motion: 'If motion is detected', alarm: 'If a smoke, gas or water-leak alarm is active' }[r.cond]) + ', ' + ACT[r.act];

/* ---------- Views ---------- */
const V = {};
V.dashboard = () => {
  const d = counts(), [ss, sk] = secStatus(), on = S.lights.filter(l => l.on).length, lk = S.locks.filter(l => l.locked).length;
  return `<div class="grid stats">
    ${stat('Total devices', d.total, '🏠')}${stat('Active', d.active, '🟢', 'ok')}${stat('Inactive', d.total - d.active, '⚪')}
    ${stat('Current load', (totalW() / 1000).toFixed(2) + ' kW', '⚡')}${stat('Home security', ss, '🔒', sk)}</div>
  <div class="grid two">
    <section class="card"><h2>Home summary</h2><ul class="sum">
      <li><span>💡 Lights on</span><b>${on} of ${S.lights.length}</b></li>
      <li><span>🌡️ Temperature / humidity</span><b>${S.climate.temp.toFixed(1)}°C / ${S.climate.humidity}%</b></li>
      <li><span>❄️ Air conditioner</span><b>${S.climate.ac ? 'ON' : 'OFF'}</b></li>
      <li><span>🔒 Doors locked</span><b>${lk} of ${S.locks.length}</b></li>
      <li><span>🚶 Motion</span><b>${motionNow() ? 'Detected' : 'None'}</b></li>
      <li><span>🔌 Appliances on</span><b>${S.apps.filter(a => a.on).length} of ${S.apps.length}</b></li></ul>
      <div class="row wrap"><button class="btn" data-act="allLights" data-v="0">Turn all lights off</button>
      <button class="btn" data-act="lockAll">Lock all doors</button></div></section>
    <section class="card"><h2>Load by category (W)</h2><div class="chart"><canvas data-chart="load"></canvas></div></section></div>
  <section class="card"><h2>Recent notifications</h2>${noteList(S.notes.slice(0, 4))}</section>`;
};
V.lighting = () => `<section class="card"><h2>Scenes</h2><div class="row wrap">
  ${Object.keys(SCENES).map(s => `<button class="btn ${S.scene === s ? 'on' : ''}" data-act="scene" data-v="${s}">${s}</button>`).join('')}
  <button class="btn" data-act="allLights" data-v="1">All on</button><button class="btn" data-act="allLights" data-v="0">All off</button></div></section>
  <div class="grid cards">${S.lights.map(l => `<section class="card ${l.on ? 'lit' : ''}">
    <div class="row between"><h3>💡 ${l.name}</h3>${sw('light', l.id, l.on)}</div>
    <label class="muted">Brightness <b id="o-${l.id}">${l.bri}%</b></label>
    <input type="range" min="0" max="100" value="${l.bri}" data-act="bri" data-id="${l.id}" aria-label="${l.name} brightness">
    <p class="muted">${l.on ? (LIGHT_W * l.bri / 100).toFixed(1) + ' W' : 'Off'}</p></section>`).join('')}</div>
  <section class="card"><h2>Automatic schedule</h2>
    <div class="row between"><span>Enable schedule</span>${sw('lsched', '', S.lightSched.enabled, 'data-k="enabled"')}</div>
    <div class="row wrap"><label>Turn all on at <input type="time" value="${S.lightSched.on}" data-act="lsched" data-k="on"></label>
    <label>Turn all off at <input type="time" value="${S.lightSched.off}" data-act="lsched" data-k="off"></label></div>
    <p class="muted">Uses your computer clock (now ${nowHM()}).</p></section>`;
V.climate = () => {
  const c = S.climate, st = !c.ac ? 'AC is off' : c.temp > c.target ? 'Cooling to target' : 'Target reached';
  return `<div class="grid two">
    <section class="card center"><h2>Room temperature</h2><div class="big">${c.temp.toFixed(1)}°C</div>
      <p class="muted">Simulated sensor · ${st}</p><div class="gauge"><div style="width:${clamp((c.temp - 10) / 25 * 100, 0, 100)}%"></div></div></section>
    <section class="card center"><h2>Humidity</h2><div class="big">${c.humidity}%</div>
      <p class="muted">${c.humidity < 45 ? 'Dry' : c.humidity > 65 ? 'Humid' : 'Comfortable'}</p><div class="gauge"><div style="width:${c.humidity}%"></div></div></section></div>
  <section class="card"><h2>Air conditioner</h2>
    <div class="row between"><span>Power</span>${sw('ac', '', c.ac)}</div>
    <div class="row between"><span>Target temperature</span><div class="stepper">
      <button class="btn sm" data-act="tgt" data-d="-1" aria-label="Decrease target">−</button><b id="o-tgt">${c.target}°C</b>
      <button class="btn sm" data-act="tgt" data-d="1" aria-label="Increase target">+</button></div></div>
    <input type="range" min="16" max="30" value="${c.target}" data-act="tgt" aria-label="Target temperature">
    <p class="muted">While the AC is on, the simulated room temperature moves toward the target.</p></section>`;
};
V.security = () => {
  const [ss, sk] = secStatus(), al = S.alarms;
  const s = (n, a) => `<div class="row between"><span>${n}</span><span class="pill ${a ? 'bad' : 'ok'}">${a ? 'ALARM' : 'Normal'}</span></div>`;
  return `<div class="grid stats">${stat('Security status', ss, '🛡️', sk)}${stat('Motion sensor', motionNow() ? 'Detected' : 'Clear', '🚶', motionNow() ? 'warn' : 'ok')}</div>
  <div class="grid cards">${S.locks.map(l => `<section class="card"><div class="row between"><h3>🚪 ${l.name}</h3>
    <span class="pill ${l.locked ? 'ok' : 'warn'}">${l.locked ? 'Locked' : 'Unlocked'}</span></div>
    <button class="btn ${l.locked ? '' : 'primary'}" data-act="lock" data-id="${l.id}">${l.locked ? 'Unlock' : 'Lock'}</button></section>`).join('')}</div>
  <div class="grid two"><section class="card"><h2>Safety sensors (simulated)</h2>${s('Smoke detector', al.smoke)}${s('Gas sensor', al.gas)}${s('Water-leak sensor', al.leak)}
    <h3>Simulate an event</h3>${simButtons()}</section>
    <section class="card"><h2>Security alerts</h2>${noteList(S.notes.filter(n => n.type !== 'device').slice(0, 5))}</section></div>`;
};
V.energy = () => {
  const today = sum(HOUR_KWH), wk = sum(WEEK_KWH), r = S.rate, p = totalW();
  const row = (a, b) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`;
  return `<div class="grid stats">${stat('Right now', p + ' W', '⚡')}${stat('Today', today.toFixed(1) + ' kWh', '📅')}
    ${stat('Cost today', '₹' + (today * r).toFixed(0), '💰')}${stat('This week', wk.toFixed(1) + ' kWh', '📈')}${stat('Cost this week', '₹' + (wk * r).toFixed(0), '🧾')}</div>
  <div class="grid two"><section class="card"><h2>Weekly usage (kWh)</h2><div class="chart"><canvas data-chart="weekly"></canvas></div></section>
    <section class="card"><h2>Today by hour (kWh)</h2><div class="chart"><canvas data-chart="hourly"></canvas></div></section></div>
  <div class="grid two"><section class="card"><h2>Statistics</h2><table>
    ${row('Average per day', (wk / 7).toFixed(1) + ' kWh')}${row('Highest day', WEEK[WEEK_KWH.indexOf(Math.max(...WEEK_KWH))] + ' (' + Math.max(...WEEK_KWH) + ' kWh)')}
    ${row('Lowest day', WEEK[WEEK_KWH.indexOf(Math.min(...WEEK_KWH))] + ' (' + Math.min(...WEEK_KWH) + ' kWh)')}
    ${row('Projected monthly cost', '₹' + (wk / 7 * 30 * r).toFixed(0))}</table>
    <div class="row"><label>Tariff (₹ per kWh) <input type="number" min="1" step="0.5" value="${r}" data-act="rate"></label></div></section>
    <section class="card"><h2>Expected savings from automation</h2>
    ${SAVINGS.map(([n, v]) => `<div class="row between"><span>${n}</span><b>${v}%</b></div><div class="bar"><div style="width:${v * 3}%"></div></div>`).join('')}
    <p class="muted">Illustrative estimates from the project report, not measured results.</p></section></div>`;
};
V.appliances = () => `<div class="grid cards">${S.apps.map(a => `<section class="card"><div class="row between"><h3>🔌 ${a.name}</h3>${sw('app', a.id, a.on)}</div>
  <p class="muted">${a.w} W · ${a.on ? 'Running' : 'Off'}</p>
  ${a.timerEnd ? `<div class="row between"><span>Turns off in <b data-timer="${a.id}">${remain(a)}</b></span><button class="btn sm danger" data-act="timerCancel" data-id="${a.id}">Cancel</button></div>`
  : `<div class="row"><label>Run for <input type="number" id="t-${a.id}" min="1" max="600" value="30"> min</label><button class="btn sm" data-act="timer" data-id="${a.id}">Start timer</button></div>`}</section>`).join('')}</div>
  <section class="card"><h2>Schedules</h2><div class="row wrap">
    <select id="s-app" aria-label="Appliance">${S.apps.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select>
    <select id="s-act" aria-label="Action"><option value="on">Turn ON</option><option value="off">Turn OFF</option></select>
    <input type="time" id="s-time" value="07:00" aria-label="Time"><button class="btn primary" data-act="schedAdd">Add schedule</button></div>
    ${S.schedules.length ? `<table>${S.schedules.map(s => `<tr><td>${S.apps.find(a => a.id === s.app).name}</td><td>Turn ${s.action.toUpperCase()} at ${s.time}</td>
    <td><button class="btn sm danger" data-act="schedDel" data-id="${s.id}">Remove</button></td></tr>`).join('')}</table>` : '<p class="empty">No schedules yet.</p>'}</section>`;
V.notifications = () => `<section class="card"><h2>Simulate an event</h2>${simButtons()}</section>
  <section class="card"><div class="row between"><h2>All notifications</h2><div class="row">
    <button class="btn sm" data-act="readAll">Mark all read</button><button class="btn sm danger" data-act="clearNotes">Clear all</button></div></div>${noteList(S.notes)}</section>`;
V.automation = () => `<section class="card"><h2>Automation rules</h2>
  ${S.rules.length ? `<table>${S.rules.map(r => `<tr><td>${ruleText(r)}</td><td>${sw('rule', r.id, r.enabled)}</td>
  <td><button class="btn sm danger" data-act="ruleDel" data-id="${r.id}">Delete</button></td></tr>`).join('')}</table>` : '<p class="empty">No rules yet.</p>'}</section>
  <section class="card"><h2>Create a rule</h2><div class="row wrap">
    <select id="r-cond" aria-label="Condition"><option value="nomotion">No motion for (seconds)</option><option value="temp">Temperature above (°C)</option>
      <option value="motion">Motion is detected</option><option value="alarm">Smoke / gas / leak alarm</option></select>
    <input type="number" id="r-val" value="30" min="1" aria-label="Value">
    <select id="r-act" aria-label="Action">${Object.keys(ACT).map(k => `<option value="${k}">${ACT[k]}</option>`).join('')}</select>
    <button class="btn primary" data-act="ruleAdd">Add rule</button></div>
    <p class="muted">A rule runs once when its condition becomes true, then waits until the condition clears. For demo purposes, "no motion" is measured in seconds.</p></section>`;

const TITLES = { dashboard: 'Dashboard', lighting: 'Lighting Control', climate: 'Climate Control', security: 'Security Management',
  energy: 'Energy Monitoring', appliances: 'Appliance Management', notifications: 'Notifications', automation: 'Automation' };
const route = () => { const r = location.hash.slice(1); return V[r] ? r : 'dashboard'; };
function remain(a) { const s = Math.max(0, Math.round((a.timerEnd - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

/* ---------- Rendering ---------- */
function render() {
  const r = route();
  $('#view').innerHTML = V[r]();
  $('#title').textContent = TITLES[r];
  document.title = TITLES[r] + ' | Smart Home Management System';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.view === r));
  const u = S.notes.filter(n => !n.read).length;
  $('#badge').hidden = !u; $('#badge').textContent = u;
  document.body.classList.remove('nav-open');
  drawCharts();
}
let charts = [];
const css = v => getComputedStyle(document.body).getPropertyValue(v).trim();
function chartCfg(k) {
  const acc = css('--accent'), warm = css('--warm');
  if (k === 'weekly') return { type: 'bar', data: { labels: WEEK, datasets: [{ label: 'kWh', data: WEEK_KWH, backgroundColor: acc }] } };
  if (k === 'hourly') return { type: 'line', data: { labels: HOUR_KWH.map((_, i) => i + ':00'), datasets: [{ label: 'kWh', data: HOUR_KWH, borderColor: acc, backgroundColor: acc + '33', fill: true, tension: .3 }] } };
  const p = power();
  return { type: 'doughnut', data: { labels: Object.keys(p), datasets: [{ data: Object.values(p), backgroundColor: [warm, acc, '#3b82f6', '#94a3b8'] }] } };
}
function drawCharts() {
  charts.forEach(c => c.destroy()); charts = [];
  document.querySelectorAll('canvas[data-chart]').forEach(cv => {
    const cfg = chartCfg(cv.dataset.chart);
    if (window.Chart) {
      Chart.defaults.color = css('--muted');
      cfg.options = { responsive: true, maintainAspectRatio: false, animation: false,
        plugins: { legend: { display: cfg.type === 'doughnut', position: 'bottom' } } };
      charts.push(new Chart(cv, cfg));
    } else fallbackChart(cv, cfg);
  });
}
/* Basic bar chart used only when Chart.js could not be loaded (offline). */
function fallbackChart(cv, cfg) {
  const w = cv.parentElement.clientWidth || 300, h = cv.parentElement.clientHeight || 220;
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), d = cfg.data.datasets[0].data, L = cfg.data.labels, m = Math.max(...d, 1), bw = w / d.length;
  d.forEach((v, i) => {
    const bh = (h - 36) * v / m;
    x.fillStyle = css('--accent'); x.fillRect(i * bw + 3, h - 20 - bh, bw - 6, bh);
    if (d.length < 12 || i % 3 === 0) { x.fillStyle = css('--muted'); x.font = '10px sans-serif'; x.fillText(L[i], i * bw + 3, h - 6); }
  });
}

/* ---------- Automation, schedules and simulation ---------- */
function doAct(a) {
  switch (a) {
    case 'lightsOff': { const c = S.lights.some(l => l.on); S.lights.forEach(l => l.on = false); return c; }
    case 'lightsOn': { const c = S.lights.some(l => !l.on); S.lights.forEach(l => { l.on = true; if (!l.bri) l.bri = 60; }); return c; }
    case 'acOn': { const c = !S.climate.ac; S.climate.ac = true; return c; }
    case 'acOff': { const c = S.climate.ac; S.climate.ac = false; return c; }
    case 'lockAll': { const c = S.locks.some(l => !l.locked); S.locks.forEach(l => l.locked = true); return c; }
    case 'appsOff': { const t = S.apps.filter(x => x.on && !x.essential); t.forEach(x => { x.on = false; x.timerEnd = null; }); return t.length > 0; }
  }
  return false;
}
function condTrue(r) {
  if (r.cond === 'nomotion') return Date.now() - S.motion.last > r.val * 1000;
  if (r.cond === 'temp') return S.climate.temp > r.val;
  if (r.cond === 'motion') return motionNow();
  return anyAlarm();
}
function runRules() {
  let ch = false;
  S.rules.forEach(r => {
    if (!r.enabled) { r.fired = false; return; }
    const t = condTrue(r);
    if (t && !r.fired) { r.fired = true; if (doAct(r.act)) { notify('device', 'Automation: ' + ruleText(r)); ch = true; } }
    else if (!t) r.fired = false;
  });
  return ch;
}
function checkTimers() {
  let ch = false;
  S.apps.forEach(a => { if (a.timerEnd && Date.now() >= a.timerEnd) { a.timerEnd = null; a.on = false; dev(a.name + ' timer finished: turned OFF'); ch = true; } });
  return ch;
}
function runSchedules() {
  const t = nowHM(); let ch = false;
  if (S.lightSched.enabled) {
    if (S.lightSched.on === t) { doAct('lightsOn'); dev('Lighting schedule: lights turned ON'); ch = true; }
    if (S.lightSched.off === t) { doAct('lightsOff'); dev('Lighting schedule: lights turned OFF'); ch = true; }
  }
  S.schedules.forEach(s => {
    const a = S.apps.find(x => x.id === s.app);
    if (a && s.time === t) { a.on = s.action === 'on'; if (!a.on) a.timerEnd = null; dev(`${a.name} scheduled: turned ${s.action.toUpperCase()}`); ch = true; }
  });
  return ch;
}
function triggerMotion() { S.motion.last = Date.now(); notify('motion', 'Motion detected in the living room.'); }
function sensors() {
  const c = S.climate;
  if (c.ac) c.temp = +(c.temp + clamp(c.target - c.temp, -.3, .3)).toFixed(1);
  else c.temp = Math.min(32, +(c.temp + .1).toFixed(1));
  c.humidity = clamp(c.humidity + Math.round(Math.random() * 2 - 1), 40, 75);
  if (Math.random() < .06) triggerMotion();
}
const busy = () => /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
let tickN = 0, lastMin = nowHM();
function tick() {
  tickN++;
  $('#clock').textContent = new Date().toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  let ch = checkTimers();
  if (nowHM() !== lastMin) { lastMin = nowHM(); ch = runSchedules() || ch; }
  if (tickN % 5 === 0) { sensors(); ch = true; }
  ch = runRules() || ch;
  if (ch) { save(); if (!busy()) render(); }
  else document.querySelectorAll('[data-timer]').forEach(e => { const a = S.apps.find(x => x.id === e.dataset.timer); if (a && a.timerEnd) e.textContent = remain(a); });
}

/* ---------- User actions (every button and control) ---------- */
function act(el, ev) {
  const a = el.dataset.act, id = el.dataset.id, v = el.dataset.v;
  const light = () => S.lights.find(l => l.id === id), app = () => S.apps.find(x => x.id === id);
  switch (a) {
    case 'light': { const l = light(); l.on = el.checked; if (l.on && !l.bri) l.bri = 50; S.scene = 'Custom'; dev(`${l.name} light turned ${l.on ? 'ON' : 'OFF'}`); break; }
    case 'bri': { const l = light(); l.bri = +el.value; l.on = l.bri > 0; S.scene = 'Custom';
      if (ev === 'input') { $('#o-' + id).textContent = l.bri + '%'; save(); return; } break; }
    case 'scene': Object.entries(SCENES[v]).forEach(([k, [o, b]]) => { const l = S.lights.find(x => x.id === k); l.on = !!o; l.bri = b; });
      S.scene = v; dev(`Scene "${v}" applied`); break;
    case 'allLights': doAct(v === '1' ? 'lightsOn' : 'lightsOff'); S.scene = 'Custom'; dev('All lights turned ' + (v === '1' ? 'ON' : 'OFF')); break;
    case 'lsched': if (el.dataset.k === 'enabled') S.lightSched.enabled = el.checked; else S.lightSched[el.dataset.k] = el.value; dev('Lighting schedule updated'); break;
    case 'ac': S.climate.ac = el.checked; dev('Air conditioner turned ' + (el.checked ? 'ON' : 'OFF')); break;
    case 'tgt': S.climate.target = clamp(el.dataset.d ? S.climate.target + +el.dataset.d : +el.value, 16, 30);
      if (ev === 'input') { $('#o-tgt').textContent = S.climate.target + '°C'; save(); return; } break;
    case 'lock': { const l = S.locks.find(x => x.id === id); l.locked = !l.locked; dev(`${l.name} ${l.locked ? 'locked' : 'unlocked'}`); break; }
    case 'lockAll': doAct('lockAll'); dev('All doors locked'); break;
    case 'sim':
      if (v === 'motion') triggerMotion();
      else { S.alarms[v] = true; notify(v, { smoke: 'SMOKE detected in the kitchen!', gas: 'GAS leak detected near the stove!', leak: 'WATER leak detected in the bathroom!' }[v]); }
      break;
    case 'clearAlarms': S.alarms = { smoke: false, gas: false, leak: false }; dev('All alarms cleared'); break;
    case 'readAll': S.notes.forEach(n => n.read = true); break;
    case 'clearNotes': S.notes = []; break;
    case 'app': { const x = app(); x.on = el.checked; if (!x.on) x.timerEnd = null; dev(`${x.name} turned ${x.on ? 'ON' : 'OFF'}`); break; }
    case 'timer': { const m = +$('#t-' + id).value, x = app();
      if (!(m > 0)) { toast('device', 'Enter a number of minutes greater than 0.'); return; }
      x.on = true; x.timerEnd = Date.now() + m * 60000; dev(`${x.name} will run for ${m} min`); break; }
    case 'timerCancel': { const x = app(); x.timerEnd = null; dev(x.name + ' timer cancelled'); break; }
    case 'schedAdd': { const t = $('#s-time').value;
      if (!t) { toast('device', 'Choose a time for the schedule.'); return; }
      S.schedules.push({ id: 's' + Date.now(), app: $('#s-app').value, time: t, action: $('#s-act').value }); dev('Schedule added'); break; }
    case 'schedDel': S.schedules = S.schedules.filter(s => s.id !== id); break;
    case 'rule': { const r = S.rules.find(x => x.id === id); r.enabled = el.checked; r.fired = false; dev(`Automation ${r.enabled ? 'enabled' : 'disabled'}`); break; }
    case 'ruleDel': S.rules = S.rules.filter(r => r.id !== id); break;
    case 'ruleAdd': { const val = +$('#r-val').value || 0;
      S.rules.push({ id: 'r' + Date.now(), cond: $('#r-cond').value, val, act: $('#r-act').value, enabled: true }); dev('Automation rule added'); break; }
    case 'rate': S.rate = Math.max(1, +el.value || 8); break;
    case 'theme': S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); break;
    case 'reset': if (!confirm('Reset all devices and settings to the demo defaults?')) return;
      S = defaults(); location.hash = '#dashboard'; break;
  }
  runRules(); save(); render();
}
function applyTheme() { document.body.dataset.theme = S.theme; }

document.addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b) act(b, 'click'); });
document.addEventListener('change', e => { if (e.target.dataset.act) act(e.target, 'change'); });
document.addEventListener('input', e => { if (e.target.type === 'range') act(e.target, 'input'); });
window.addEventListener('hashchange', render);
$('#menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));

applyTheme(); render(); tick(); setInterval(tick, 1000);
