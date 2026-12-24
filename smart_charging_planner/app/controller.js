'use strict';

// Control: at every refresh, decide what the app wants the charger to do and
// log it. Nothing is sent from here: when "Allow control" is on, the server
// sends the start/stop command through ha.sendControl().
//
// Decision order (first match wins):
//   1. car not plugged in                         -> nothing to do
//      ... right after preconditioning kept the charger on -> pause (#55)
//   2. charger status invalid for a short while   -> leave as it is
//      ... and for longer than the grace period   -> pause
//   3. battery below the minimum (and price ok)   -> charge
//   4. preconditioning active (or asked by the app) -> charge
//   5. Charge now / quickly to a minimum (Home)   -> charge
//   6. Ready Guard at/after the latest safe start -> charge continuously
//   7. solar surplus (Plan + solar, Solar only)   -> charge on solar
//      (a planned grid block goes first in Plan + solar; Solar only: else pause)
//   8. battery at the target                      -> pause
//   9. within the force window before departure   -> charge
//  10. inside a locked (already started) block    -> keep charging
//  11. inside a planned block                     -> charge (and lock it)
//  12. already charging and price close enough    -> keep charging (hysteresis)
//  13. otherwise                                  -> pause

const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || '/data';
const LOG_FILE = path.join(DATA_DIR, 'control_log.json');
const STATE_FILE = path.join(DATA_DIR, 'control_state.json');
const KEEP = 500;
const VOLTAGE = 230;
const MIN_CURRENT = 6;
const GRACE_MS = 120000;

// Charger status texts of the common integrations (lower case):
//   Easee: disconnected, awaiting_start, charging, completed, ready_to_charge
//   Zaptec: disconnected, connected_requesting, connected_charging, connected_finished
//   Alfen: Available, Cable connected, Charging Normal, Suspended…, Finish Wait…
//   Wallbox: Charging, Paused, Ready, Disconnected, Waiting for car demand
//   go-e: Idle, Charging, Wait for car, Complete / "Charger ready, no vehicle"
//   Peblar: charging, suspended, no_ev_connected
//   OCPP: Available, Preparing, Charging, SuspendedEV, SuspendedEVSE, Finishing
//   Ohme: unplugged, plugged_in, charging, paused, finished
// (the full lists are in tests/fixtures.js, taken from the integrations.)
// Wallbox "Locked" and OCPP / Alfen "Reserved": no car connected.
const UNPLUGGED = /disconnected|not_connected|no_ev_connected|no vehicle|unplugged|^available$|^ready$|^idle$|standby|^locked$|^reserved$/;
const CHARGING = /^charging|connected_charging|^charge$|in_progress|^on$|solar charging$/;
const NOT_CHARGING = /finish|complete|wait|pause|suspend|requesting|non charging|^not charging$/;
const INVALID = new Set(['unknown', 'unavailable', '', 'none', 'error', 'offline']);
// The charger reports a problem (an error, a fault, starting up, an update):
// treated like an invalid status, not as "a car is connected".
const PROBLEM = /error|fault|invalid|illegal|^updating$|^booting$|reboot|^off$|check mains|in operative/;

const DEFAULT_RULES = {
  start_stop_id: null, // null = recommended by the control check
  current_id: null,
  min_soc_enabled: false,
  min_soc: 20,
  min_soc_entity: null, // e.g. the car's own minimum charge level
  min_soc_max_price: null, // null = any price
  preheat_entity: null,
  force_minutes: 0,
  hysteresis: 0.03,
  ready_guard_enabled: true,
  ready_guard_margin_minutes: 30,
  battery_care_enabled: true, // above battery_care_soc only in the last battery_care_hours before departure
  battery_care_soc: 80,
  battery_care_hours: 4,
  battery_care_early_saving: null, // #39: charge above the level earlier when that saves at least this much (null = never)
  car_limit_off: false, // true: never change the car's own charge limit
  car_limit_restart: false, // true: the car takes no power while it should: set its limit one step lower and back
  car_wake: null, // #70: the car takes no power while it should: press its Start charge button (null = on for Renault, off for other cars)
  min_choice: 30, // default minimum (%) for the quick choices on Home
  trip_topup_enabled: false, // ask on the phone to charge more when the next trip needs it
  trip_topup_reserve: 10, // % to be back home with, for that question
  route_notify_enabled: false, // send the route of a calendar trip to the phone (#66)
  route_notify_minutes: 30, // that many minutes before the trip leaves
};

// Per charger (scope.js).
const scope = require('./scope');
const S = scope.store(() => ({ log: null, state: null }));

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file);
}

function loadLog() {
  if (!S().log) S().log = readJson(scope.file(LOG_FILE), []);
  return S().log;
}

function loadState() {
  if (!S().state) S().state = readJson(scope.file(STATE_FILE), { lock: null });
  return S().state;
}

function findState(states, id) {
  return id ? states.find((x) => x.entity_id === id) || null : null;
}

// An on/off sensor as charger status (Settings › Charger allows a binary
// sensor): 'plug' (a car is connected) or 'charging' (it charges); null for
// a text status. Without a device class the name decides.
function statusOnOff(entityId, obj) {
  if (!entityId || !/^binary_sensor\./.test(entityId)) return null;
  const dc = obj && obj.attributes ? obj.attributes.device_class : null;
  if (dc === 'battery_charging') return 'charging';
  if (dc === 'plug') return 'plug';
  const words = `${entityId} ${(obj && obj.attributes && obj.attributes.friendly_name) || ''}`.toLowerCase();
  return /charging|laden/.test(words) && !/plug|cable|connect|stekker|kabel/.test(words) ? 'charging' : 'plug';
}

const PLUG_ON = /^(on|true|plugged|plugged_in|connected)$/;
const PLUG_OFF = /^(off|false|unplugged|not_plugged|disconnected|not_connected)$/;

// Plugged in? Charging? Is the charger status valid?
function readActual({ vehicle, charger, states, now = Date.now() }) {
  const plug = vehicle && vehicle.plugged_entity ? findState(states, vehicle.plugged_entity) : null;
  const statusObj = charger && charger.status_entity ? findState(states, charger.status_entity) : null;
  const status = statusObj ? String(statusObj.state) : null;
  const powerObj = charger && charger.power_entity ? findState(states, charger.power_entity) : null;
  let powerW = null;
  if (powerObj && Number.isFinite(Number(powerObj.state))) {
    const unit = (powerObj.attributes && powerObj.attributes.unit_of_measurement) || 'W';
    powerW = Number(powerObj.state) * (unit === 'kW' ? 1000 : 1);
  }

  const statusInvalid = !!charger && !!charger.status_entity && (status == null || INVALID.has(status.toLowerCase())
    || (!/^binary_sensor\./.test(charger.status_entity) && PROBLEM.test(status.toLowerCase())));
  const invalidFor = statusInvalid && statusObj && statusObj.last_changed ? now - Date.parse(statusObj.last_changed) : statusInvalid ? Infinity : 0;

  // The car's own plug sensor: on/off, or a text such as "connected" /
  // "disconnected" (Volkswagen, Volvo, Polestar) or "plugged" (Renault).
  const plugText = plug ? String(plug.state).toLowerCase().replace(/\s+/g, '_') : '';
  const carSays = PLUG_ON.test(plugText) ? true : PLUG_OFF.test(plugText) ? false : null;
  let plugged = null;
  let charging = null;
  const onOff = statusOnOff(charger && charger.status_entity, statusObj);
  if (onOff && !statusInvalid) {
    // An on/off sensor as charger status. A "plug" sensor tells whether a car
    // is connected (not whether it charges); a "charging" sensor tells whether
    // it charges (and "off" does not mean that no car is connected).
    const on = status.toLowerCase() === 'on';
    if (onOff === 'plug') {
      plugged = on;
      charging = !on ? false : powerW != null ? powerW > 500 : null;
    } else {
      charging = on;
      plugged = on ? true : carSays != null ? carSays : true;
    }
    return { plugged, charging, status, power_w: powerW, status_invalid: statusInvalid, invalid_for: invalidFor };
  }

  // The charger knows first: it sees the cable right away, the car's own
  // "plugged in" sensor often comes through the car's cloud minutes later.
  // So a charger that says a car is connected wins. Otherwise the car's sensor
  // (a car plugged in elsewhere, or a charger status that cannot tell).
  const chargerSaysPlugged = !!status && !statusInvalid && !UNPLUGGED.test(status.toLowerCase());
  if (chargerSaysPlugged) plugged = true;
  else if (carSays != null) plugged = carSays;
  else if (status && !statusInvalid) plugged = false;

  if (status && CHARGING.test(status.toLowerCase()) && !NOT_CHARGING.test(status.toLowerCase())) charging = true;
  else if (powerW != null) charging = powerW > 500;
  else if (status && !statusInvalid) charging = false;

  return { plugged, charging, status, power_w: powerW, status_invalid: statusInvalid, invalid_for: invalidFor };
}

// A planned block whose energy is all for "Always charge below a minimum".
function minimumOnly(b) {
  return Number(b.min_kwh) > 0.01 && Number(b.min_kwh) >= Number(b.kwh) - 0.01;
}

function ampsFor(powerKw, phases, maxAmps) {
  const cap = maxAmps == null ? 16 : Number(maxAmps);
  if (!Number.isFinite(cap) || cap < MIN_CURRENT) return 0;
  const a = powerKw == null ? cap : Math.floor((powerKw * 1000) / (VOLTAGE * (phases || 3)));
  return Math.min(cap, Math.max(MIN_CURRENT, a));
}

// What the app would want right now.
// The charger waits for a charge card or an approval: Easee
// awaiting_authorization / de_authorizing, Alfen Authorizing, Ohme pending_approval.
const WAITS_FOR_CARD = /awaiting_authori[sz]ation|^(de_)?authori[sz]ing$|^pending_approval$/;
function waitsForCard(status) {
  return !!status && WAITS_FOR_CARD.test(String(status).toLowerCase().replace(/\s+/g, '_'));
}

function decide(ctx) {
  const { plan, actual, rules, now, phases, states } = ctx;
  const p = plan && plan.plan;
  const maxAmps = (plan && plan.charger && plan.charger.max_current) ?? 16;
  const lock = ctx.lock && ctx.lock.end > now ? ctx.lock : null;
  const priceNow = plan && plan.prices ? (plan.prices.find((x) => x.start <= now && now < x.end) || {}).total : undefined;
  const soc = plan && plan.vehicle ? plan.vehicle.soc : null;
  const target = plan && plan.planning ? plan.planning.target_soc : null;
  const departure = plan && plan.departure ? plan.departure.time : null;
  const charge = (reason, code, extra = {}) => {
    const amps = Math.min(maxAmps, extra.amps ?? maxAmps);
    if (amps < MIN_CURRENT) return { want: 'pause', code: 'current_limit', reason: 'The available current is below 6 A', clear_lock: true };
    return { want: 'charge', reason, code, ...extra, amps };
  };
  const pause = (reason, code, extra = {}) => ({ want: 'pause', reason, code, ...extra });

  // Control handed back to you (#33): nothing is sent to the charger.
  if (ctx.handsOff) return { want: 'leave', reason: 'Control is handed back to you: the app sends nothing to the charger', code: 'released', clear_lock: true };

  // 1. Not plugged in (a plugged-in sensor that says "off" is trusted first).
  if (actual.plugged === false) {
    // The app kept the charger on for preconditioning and the cable was
    // unplugged (#55): turn the charger off again, once (one retry).
    if (ctx.releasePreheat === true) return { want: 'pause', reason: 'Car unplugged during preconditioning: charger turned off again', code: 'preheat_unplugged', clear_lock: true };
    return { want: 'none', reason: 'Car is not plugged in', code: 'unplugged', clear_lock: true };
  }
  if (actual.status_invalid) {
    // 2. Status briefly invalid (restart, hiccup): keep things as they are.
    if (actual.invalid_for <= GRACE_MS) return { want: 'leave', reason: 'Charger status briefly invalid, waiting', code: 'status_grace', keep_lock: true };
    return pause('Charger status invalid for more than 2 minutes', 'status_invalid');
  }
  if (actual.plugged == null) return { want: 'none', reason: 'Cannot tell whether the car is plugged in', code: 'unknown_plug' };
  // Paused by you (#33): wins over the plan, the minimum, Ready Guard and
  // preconditioning. Charge now ends a pause.
  if (ctx.paused) return pause(ctx.paused.reason || 'Paused by you', 'paused_by_you', { clear_lock: true });
  if (maxAmps < MIN_CURRENT) return pause('The available current is below 6 A', 'current_limit', { clear_lock: true });
  if (!p) return { want: 'leave', reason: 'No plan yet', code: 'no_plan' };

  // Guest charging: someone else's car on their own card. Before every rule
  // that is about your own car. No start before the card is accepted.
  if (ctx.guest === true) {
    if (waitsForCard(actual.status)) return { want: 'leave', reason: 'Guest charging: waiting until the charger accepts the charge card', code: 'guest_wait', clear_lock: true };
    return charge('Guest charging, started by you', 'boost', { clear_lock: true });
  }

  // 3. Below the minimum battery level.
  const min = minimumNow(rules, states, soc, priceNow);
  if (min != null) return charge(`Battery ${soc}% is below the minimum ${min}%`, 'below_minimum');

  // 4. Preconditioning: keep the charger on so the car uses grid power.
  const pre = findState(states, rules.preheat_entity);
  if (pre && pre.state === 'on') return charge('Preconditioning is active', 'preheat');
  // Preconditioning the app asked for before this departure (#44).
  if (ctx.preconditioning === true) return charge('Preconditioning was asked by the app', 'preheat');

  // Charge now, started by the user: charge until its goal is reached.
  // The live state counts, not the (possibly older) plan: Charge now
  // overrules the plan, the target and the departure.
  if (ctx.boostActive === true || (ctx.boostActive === undefined && plan.boost && plan.boost.active)) {
    const blk = p.blocks.find((x) => x.start <= now && now < x.end);
    return charge('Charge now, started by you', 'boost', { amps: blk ? ampsFor(blk.power_kw, phases, maxAmps) : maxAmps, clear_lock: true });
  }

  // Ready Guard: once the separate safety margin is gone, continuous
  // full-power charging wins over price optimisation and solar-only mode.
  const guard = plan && plan.reliability;
  if (guard && guard.protect) {
    const end = guard.guard_until || departure || (now + 3600000);
    return charge(guard.reason || 'Ready Guard is protecting the departure target', 'ready_guard', {
      block_end: end,
      clear_lock: true,
    });
  }

  // Solar: charge on surplus (live, ctx.solar from solarctl). In "plan and
  // solar" a planned block with grid power goes first (full power); in
  // "solar only" nothing is charged from the grid by the plan.
  const sol = ctx.solar;
  const solarOnlyBlock = (b) => b.solar_kwh > 0.001 && !(b.grid_kwh > 0.01);
  const gridBlockNow = p.blocks.find((b) => b.start <= now && now < b.end && !b.forecast && !solarOnlyBlock(b));
  if (sol && (sol.mode === 'plan_solar' || sol.mode === 'solar')) {
    if (sol.charge && !(sol.mode === 'plan_solar' && gridBlockNow)) {
      return charge(sol.reason, 'solar', { amps: sol.amps, phases: sol.phases, solar: true });
    }
    if (sol.mode === 'solar') return pause(sol.reason || 'Waiting for solar surplus', 'solar_wait', { clear_lock: true });
  }

  // 5. At the target.
  if (p.notes.includes('already_at_target') || (Number.isFinite(soc) && Number.isFinite(target) && soc >= target)) {
    return pause('Battery is at the target', 'at_target', { clear_lock: true });
  }
  if (p.notes.includes('missing_data')) return { want: 'leave', reason: 'Plan is missing data (battery level or capacity)', code: 'missing_data' };

  // 6. Force window just before the departure.
  const force = Number(rules.force_minutes) || 0;
  if (force > 0 && departure && departure > now && departure - now <= force * 60000) {
    return charge(`Less than ${force} minutes to departure`, 'force_window');
  }

  // A previous small top-up must not keep a price lock or hysteresis alive
  // before Battery Care's final session. Explicit minimums and overrides above win.
  const care = p.care;
  if (rules.battery_care_enabled !== false && care && care.early !== true && Number.isFinite(care.window_start) && now < care.window_start
    && (care.refill_deferred === true || (Number.isFinite(soc) && Number.isFinite(care.soc) && soc >= care.soc))) {
    const next = p.blocks.find((b) => b.start > now && !b.forecast);
    return pause(care.refill_deferred ? 'Small Battery Care top-up joins the planned session' : 'Battery Care holding level reached; waiting for the planned session',
      'battery_care_wait', { clear_lock: true, next_start: next ? next.start : care.window_start });
  }

  // 7. Locked block: once a planned period has started, finish it even if a
  // new calculation would move it.
  if (lock) return charge('Finishing the planned period that already started', 'locked_block', { amps: lock.amps || maxAmps, block_end: lock.end });

  // 8. Inside a planned block: charge, and lock the whole period. Never on a
  // forecast price: by then the real price should be known. A block that is
  // only for the minimum follows the minimum rule (3) alone: once the battery
  // is above the minimum, or the price is above its maximum, it does not count.
  const block = p.blocks.find((b) => b.start <= now && now < b.end && !b.forecast && !solarOnlyBlock(b) && !minimumOnly(b));
  if (block) {
    const period = (p.periods || []).find((x) => x.start <= now && now < x.end) || { start: block.start, end: block.end };
    const amps = ampsFor(block.power_kw, phases, maxAmps);
    return charge('Planned charging block', 'planned', { amps, block_end: period.end, new_lock: { start: period.start, end: period.end, amps } });
  }

  // 9. Hysteresis: already charging and the price is close to the planned ones.
  const hyst = Number(rules.hysteresis) || 0;
  // Only to keep a planned session going, not after charging on solar.
  const keepGoing = !ctx.prevCode || ['planned', 'locked_block', 'hysteresis', 'force_window', 'ready_guard'].includes(ctx.prevCode);
  const normal = p.blocks.filter((b) => !minimumOnly(b));
  if (actual.charging === true && hyst > 0 && keepGoing && Number.isFinite(priceNow) && normal.length) {
    const maxPlanned = Math.max(...normal.map((b) => b.price));
    if (priceNow <= maxPlanned + hyst) return charge(`Already charging and the price is within ${hyst.toFixed(2)} of the planned price`, 'hysteresis');
  }

  const next = p.blocks.find((b) => b.start > now);
  return pause(next ? 'Not a planned block' : 'No more charging planned before the departure', 'not_planned', { next_start: next ? next.start : null });
}

// The start or stop command for a start/stop method.
// An integration action for the charger's device: the device as a text field
// in the data when the action has a device_id field (Easee), otherwise as target.
function forDevice(m, data, deviceId) {
  if (m.device_field) return { data: deviceId ? { [m.device_field]: String(deviceId), ...data } : data, target: null };
  return { data, target: deviceId ? { device_id: deviceId } : null };
}

function startStopCommand(m, on, deviceId) {
  if (!m) return null;
  switch (m.type) {
    case 'action_choice': return { service: `${m.domain}.${m.service}`, ...forDevice(m, { [m.field]: on ? m.start_value : m.stop_value }, deviceId) };
    case 'action_pair': return { service: `${m.domain}.${on ? m.start_service : m.stop_service}`, ...forDevice(m, {}, deviceId) };
    case 'buttons': return { service: 'button.press', data: {}, target: { entity_id: on ? m.start_entity : m.stop_entity } };
    case 'switch': return { service: `switch.turn_${on ? 'on' : 'off'}`, data: {}, target: { entity_id: m.entity_id } };
    case 'select': return { service: 'select.select_option', data: { option: on ? m.start_option : m.stop_option }, target: { entity_id: m.entity_id } };
    default: return null;
  }
}

// What sendControl() may send for a start/stop method: exactly its own
// action(s) or entities, nothing else.
function allowedFor(m) {
  if (!m) return [];
  switch (m.type) {
    case 'action_choice': return [{ service: `${m.domain}.${m.service}` }];
    case 'action_pair': return [{ service: `${m.domain}.${m.start_service}` }, { service: `${m.domain}.${m.stop_service}` }];
    case 'buttons': return [{ service: 'button.press', entity_id: m.start_entity }, { service: 'button.press', entity_id: m.stop_entity }];
    case 'switch': return [{ service: 'switch.turn_on', entity_id: m.entity_id }, { service: 'switch.turn_off', entity_id: m.entity_id }];
    case 'select': return [{ service: 'select.select_option', entity_id: m.entity_id }];
    // Charging current (solar) and phase switching.
    case 'number': return [{ service: 'number.set_value', entity_id: m.entity_id }];
    case 'action_current': return [{ service: `${m.domain}.${m.service}` }];
    case 'action_phase': return [{ service: `${m.domain}.${m.service}` }];
    case 'select_phase': return [{ service: 'select.select_option', entity_id: m.entity_id }];
    case 'switch_phase': return [{ service: 'switch.turn_on', entity_id: m.entity_id }, { service: 'switch.turn_off', entity_id: m.entity_id }];
    default: return [];
  }
}

// The command for a charging current (A).
function currentCommand(m, amps, deviceId) {
  if (!m || !Number.isFinite(amps)) return null;
  if (m.type === 'number') return { what: `set current to ${amps} A`, service: 'number.set_value', data: { value: amps }, target: { entity_id: m.entity_id } };
  if (m.type === 'action_current') {
    return { what: `set current to ${amps} A`, service: `${m.domain}.${m.service}`, ...forDevice(m, { [m.field]: amps, ...(m.ttl_field ? { [m.ttl_field]: 30 } : {}) }, deviceId) };
  }
  return null;
}

// The command to switch to one or three phases.
function phaseCommand(m, phases, deviceId) {
  if (!m) return null;
  const one = phases === 1;
  const what = `switch to ${one ? 'one phase' : 'three phases'}`;
  if (m.type === 'action_phase') return { what, service: `${m.domain}.${m.service}`, ...forDevice(m, { [m.field]: one ? m.one_value : m.three_value }, deviceId) };
  if (m.type === 'select_phase') return { what, service: 'select.select_option', data: { option: one ? m.one_value : m.three_value }, target: { entity_id: m.entity_id } };
  if (m.type === 'switch_phase') return { what, service: `switch.turn_${one ? 'on' : 'off'}`, data: {}, target: { entity_id: m.entity_id } };
  return null;
}

// Log a command that was really sent (or refused / failed).
function logSent(entry) {
  const entries = loadLog();
  entries.push({ commands: [], ...entry });
  S().log = entries.slice(-KEEP);
  writeJson(scope.file(LOG_FILE), S().log);
}

// The commands the app would send for a decision, with the chosen methods.
function commandsFor(decision, actual, methods, deviceId) {
  if (!methods) return [];
  const out = [];
  const ss = methods.start_stop;
  const cur = methods.current;
  const describe = (m, on) => startStopCommand(m, on, deviceId);
  if (decision.want === 'charge') {
    if (cur && decision.amps) {
      if (cur.type === 'number') out.push({ what: `set current to ${decision.amps} A`, service: 'number.set_value', data: { value: decision.amps }, target: { entity_id: cur.entity_id } });
      else if (cur.type === 'action_current') out.push(currentCommand(cur, decision.amps, deviceId));
    }
    if (actual.charging !== true) {
      const c = describe(ss, true);
      if (c) out.push({ what: 'start charging', ...c });
    }
  } else if (decision.want === 'pause' && actual.charging !== false) {
    const c = describe(ss, false);
    if (c) out.push({ what: 'pause charging', ...c });
  }
  return out;
}

// Turn the charger off after preconditioning (#55)? Yes when the last
// decision kept it on for preconditioning, or when the stop after unplugging
// failed once (one retry). The log is saved before a command is sent, so this
// also holds after a restart.
function releasePreheat(entries) {
  const last = entries[entries.length - 1];
  if (!last) return false;
  if (last.code === 'preheat') return true;
  if (last.code !== 'preheat_unplugged') return false;
  let failed = 0;
  for (let i = entries.length - 1; i >= 0 && entries[i].code === 'preheat_unplugged'; i--) {
    if (entries[i].live && entries[i].error) failed++;
  }
  return last.live === true && !!last.error && failed < 2;
}

// One dry-run step. Logs only when something changes.
// share (more chargers, sharing.js): { pause, amps, reason } – wait for
// another charger, or charge with less current. record = false: only decide
// (no lock change, no log line), for the first round of sharing.
function dryRun({ plan, vehicle, charger, states, methods, deviceId, rules, now = Date.now(), controlAllowed, live = false, boostActive, guest = false, solar, share = null, record = true, preconditioning = false, paused = null, handsOff = false }) {
  const r = { ...DEFAULT_RULES, ...(rules || {}) };
  const st = loadState();
  const actual = readActual({ vehicle, charger, states, now });
  const prev = loadLog().slice(-1)[0];
  let decision = decide({ plan, actual, rules: r, now, phases: charger ? charger.phases : 3, states, lock: st.lock, boostActive, guest, solar, prevCode: prev ? prev.code : null, preconditioning, paused, handsOff, releasePreheat: releasePreheat(loadLog()) });
  if (share && decision.want === 'charge') {
    if (share.pause) decision = { want: 'pause', code: 'shared_wait', reason: share.reason };
    else if (share.amps) decision = { ...decision, amps: share.amps, shared: true, reason: `${decision.reason} · ${share.reason}`, new_lock: null };
  }

  if (decision.want === 'charge' && decision.amps < MIN_CURRENT) decision = { want: 'pause', code: 'current_limit', reason: 'The available current is below 6 A', clear_lock: true };

  // Keep the lock up to date.
  let lock = st.lock && st.lock.end > now ? st.lock : null;
  if (decision.clear_lock) lock = null;
  if (decision.new_lock) lock = decision.new_lock;
  if (record && JSON.stringify(lock) !== JSON.stringify(st.lock)) {
    st.lock = lock;
    writeJson(scope.file(STATE_FILE), st);
  }

  // Live: only start/stop, never the current. With a switch as start/stop
  // method, its own on/off state tells whether a command is needed.
  let cmdActual = actual;
  const ss = methods && methods.start_stop;
  // The state of the start/stop switch or select itself (for "Why" on Home).
  let switchState = null;
  if (ss && (ss.type === 'switch' || ss.type === 'select')) {
    const o = findState(states, ss.entity_id);
    if (o) switchState = { entity_id: ss.entity_id, name: (o.attributes && o.attributes.friendly_name) || ss.entity_id, state: String(o.state), on: ss.type === 'switch' ? o.state === 'on' : o.state === ss.start_option, since: o.last_changed ? Date.parse(o.last_changed) : null };
  }
  if (ss && ss.type === 'switch') {
    const sw = findState(states, ss.entity_id);
    if (sw && (sw.state === 'on' || sw.state === 'off')) cmdActual = { ...actual, charging: sw.state === 'on' };
  }
  if (ss && ss.type === 'select') {
    const sel = findState(states, ss.entity_id);
    if (sel && sel.state === ss.start_option) cmdActual = { ...actual, charging: true };
    else if (sel && sel.state === ss.stop_option) cmdActual = { ...actual, charging: false };
  }
  const commands = live
    ? commandsFor(decision, cmdActual, methods ? { start_stop: ss, current: null } : null, deviceId)
    : commandsFor(decision, actual, methods, deviceId);
  const agrees = decision.want === 'charge' ? actual.charging === true
    : decision.want === 'pause' ? actual.charging !== true
      : true;
  const entry = {
    time: now,
    plugged: actual.plugged,
    charging: actual.charging,
    status: actual.status,
    power_w: actual.power_w,
    switch_state: switchState,
    want: decision.want,
    code: decision.code,
    amps: decision.amps || null,
    phases: decision.phases || null,
    solar: !!decision.solar,
    shared: !!decision.shared,
    reason: decision.reason,
    next_start: decision.next_start || null,
    block_end: decision.block_end || null,
    locked_until: lock ? lock.end : null,
    commands: commands.map((c) => ({ what: c.what, service: c.service, data: c.data, target: c.target })),
    agrees,
    sent: false, // this line is the decision; a sent command gets its own log line
    live: !!live,
    control_allowed: !!controlAllowed,
  };
  const entries = loadLog();
  const last = entries[entries.length - 1];
  const key = (e) => JSON.stringify([e.plugged, e.charging, e.want, e.code, e.amps, e.commands.map((c) => c.what)]);
  if (record && (!last || key(last) !== key(entry))) {
    // A copy: the server marks the live entry as sent afterwards, and that
    // gets its own log line.
    entries.push({ ...entry, commands: entry.commands.map((c) => ({ ...c })) });
    S().log = entries.slice(-KEEP);
    writeJson(scope.file(LOG_FILE), S().log);
  }
  return entry;
}

function recentLog(limit = 100) {
  return loadLog().slice(-limit).reverse();
}

function clearLog() {
  S().log = [];
  writeJson(scope.file(LOG_FILE), S().log);
}

function clearLock() {
  const st = loadState();
  st.lock = null;
  writeJson(scope.file(STATE_FILE), st);
}

// "Always charge when the battery is below a minimum": the minimum (%) when
// the car is below it now and the price allows it, else null.
function minimumNow(rules, states, soc, priceNow) {
  if (!rules || !rules.min_soc_enabled || !Number.isFinite(soc)) return null;
  let min = Number(rules.min_soc);
  const ent = findState(states, rules.min_soc_entity);
  if (ent && Number.isFinite(Number(ent.state))) min = Number(ent.state);
  const priceOk = rules.min_soc_max_price == null || rules.min_soc_max_price === '' ||
    (Number.isFinite(priceNow) && priceNow <= Number(rules.min_soc_max_price));
  return Number.isFinite(min) && soc < min && priceOk ? min : null;
}

module.exports = { waitsForCard, releasePreheat, minimumNow, dryRun, recentLog, readActual, decide, commandsFor, startStopCommand, allowedFor, currentCommand, phaseCommand, logSent, clearLog, clearLock, DEFAULT_RULES };
