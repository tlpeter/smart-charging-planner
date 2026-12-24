'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ha = require('./ha');
const { options } = require('./options');
const settings = require('./settings');
const { detectVehicles, placeEntities, percentSensors, findChargeLimit, isChargeLimit, findStartButton } = require('./vehicles');
const activecar = require('./activecar');
const MAX_VEHICLES = 6;
const MAX_CHARGERS = 4;
const { detectChargers, manualChargerOptions } = require('./chargers');
const { detectGridMeters, detectLoadBalancers, manualGridOptions } = require('./grid');
const { detectPriceSources, fetchPrices, fetchForecast, fixedTariff, summarise, totalPrice, priceBreakdown, isoLocal, parseLocal, localDate, localDateTime, tzParts, ACTION_SOURCES } = require('./prices');
const { DAYS, normalise, collect, winnersPerDay, nextDeparture, calendarTrips, ignoredEvents, droppedEarlier, setPlaceCheck } = require('./departures');
const { chargePowerKw, energyNeededKwh, planCharging, planStaged, planCare, markCare, periods } = require('./planner');
const { evaluateReadyGuard } = require('./reliability');
const tripcost = require('./tripcost');
const weather = require('./weather');
const chargestops = require('./chargestops');
const carplace = require('./carplace');
const precondition = require('./precondition');
const routenotify = require('./routenotify');
const sharing = require('./sharing');
const { houseLoadProfile, availableForBlock } = require('./houseload');
const { computeSavings } = require('./savings');
const { buildTripEvents, markDuplicates, toHaData, tripLanguage } = require('./trips');
const { checkControl } = require('./control');
const controller = require('./controller');
const session = require('./session');
const { learnedPower } = require('./chargepower');
const { chargedBlocks } = require('./charged');
const pricehistory = require('./pricehistory');
const boost = require('./boost');
const pause = require('./pause');
const chargefor = require('./chargefor');
const topup = require('./topup');
const equalizer = require('./equalizer');
const diagnostics = require('./diagnostics');
const cardata = require('./cardata');
const calendarcache = require('./calendarcache');
const controlmemory = require('./controlmemory');
const batteryguard = require('./batteryguard');
const solar = require('./solar');
const solarctl = require('./solarctl');
const chargeMode = require('./mode');
const battery = require('./battery');
const { planBattery } = require('./batteryplan');
const { chargeState } = require('./chargestate');
const notifier = require('./notify');
const { validateImportSettings } = require('./importschema');
const triplog = require('./triplog');

const PORT = Number(process.env.SCP_PORT) || 8099; // SCP_PORT: tests only
const PUBLIC_DIR = path.join(__dirname, 'public');
const STATIC_FILES = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'application/javascript; charset=utf-8']],
  ['/unsaved.js', ['unsaved.js', 'application/javascript; charset=utf-8']],
  // Copies the active Home Assistant theme onto the page (#63).
  ['/theme.js', ['theme.js', 'application/javascript; charset=utf-8']],
  // Leaflet for the route map (#54): shipped with the app, loaded only when a map opens.
  ['/vendor/leaflet/leaflet.js', ['vendor/leaflet/leaflet.js', 'application/javascript; charset=utf-8']],
  ['/vendor/leaflet/leaflet.css', ['vendor/leaflet/leaflet.css', 'text/css; charset=utf-8']],
]);
const APP_VERSION = require('./package.json').version;
require('./tripcost').setUserAgent(APP_VERSION);
require('./chargestops').setUserAgent(APP_VERSION);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

// Read a JSON object body: at most 100 kB, and it must be a plain object.
const MAX_BODY = 100000;
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    const fail = (status, message) => {
      if (done) return;
      done = true;
      const err = new Error(message);
      err.status = status;
      reject(err);
    };
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        fail(413, 'Request too large');
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', () => fail(400, 'Request failed'));
    req.on('end', () => {
      if (done) return;
      let body = {};
      const text = Buffer.concat(chunks).toString('utf8');
      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          fail(400, 'Invalid JSON');
          return;
        }
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        fail(400, 'Expected a JSON object');
        return;
      }
      done = true;
      resolve(body);
    });
  });
}

// The car's own charge limit (e.g. Renault "Target charge level"). For a
// vehicle saved before the app knew about it, it is looked up on the car's
// device once.
const foundLimit = new Map(); // device_id -> entity_id | null
async function carChargeLimit(vehicle, states) {
  if (!vehicle) return null;
  let id = vehicle.charge_limit_entity;
  if (id === undefined && vehicle.device_id) {
    if (!foundLimit.has(vehicle.device_id)) {
      try {
        const { entities } = await loadRegistries();
        foundLimit.set(vehicle.device_id, findChargeLimit(entities, states, vehicle.device_id));
      } catch {
        foundLimit.set(vehicle.device_id, null);
      }
    }
    id = foundLimit.get(vehicle.device_id);
  }
  if (!id) return null;
  const st = states.find((x) => x.entity_id === id);
  const value = st ? Number(st.state) : NaN;
  if (!Number.isFinite(value) || value <= 0 || value > 100) return { entity_id: id, value: null, name: (st && st.attributes && st.attributes.friendly_name) || id };
  return {
    entity_id: id,
    value,
    name: (st.attributes && st.attributes.friendly_name) || id,
    writable: /^number\./.test(id) && st.attributes && st.attributes.unit_of_measurement === '%',
    min: st.attributes && st.attributes.min,
    max: st.attributes && st.attributes.max,
    step: st.attributes && st.attributes.step,
  };
}

// The car's "Start charge" button (#70), looked up on the car's device once.
const foundStart = new Map(); // device_id -> { entity_id, platform } | null
async function carStartButton(vehicle) {
  if (!vehicle || !vehicle.device_id) return null;
  if (!foundStart.has(vehicle.device_id)) {
    try {
      const { entities } = await loadRegistries();
      foundStart.set(vehicle.device_id, findStartButton(entities, vehicle.device_id));
    } catch {
      return null; // try again next time
    }
  }
  return foundStart.get(vehicle.device_id);
}
// "Wake the car" is on when chosen, or by default for a Renault (#70): a
// Renault that sleeps does not take a new charge limit until it wakes up.
function wakeOn(rules, button) {
  if (!button) return false;
  if (rules && (rules.car_wake === true || rules.car_wake === false)) return rules.car_wake;
  return button.platform === 'renault';
}

async function loadRegistries() {
  const [entities, devices, states] = await Promise.all([
    ha.call({ type: 'config/entity_registry/list' }),
    ha.call({ type: 'config/device_registry/list' }),
    ha.call({ type: 'get_states' }),
  ]);
  return { entities, devices, states };
}

// Current value of an entity, with its unit, for showing in the UI.
function valueOf(states, entityId) {
  if (!entityId) return null;
  const s = states.find((x) => x.entity_id === entityId);
  if (!s) return { entity_id: entityId, state: 'not found', unit: null };
  return {
    entity_id: entityId,
    name: (s.attributes && s.attributes.friendly_name) || entityId,
    state: s.state,
    unit: (s.attributes && s.attributes.unit_of_measurement) || null,
  };
}

// ---------------------------------------------------------------------------
// Per charger (scope.js): the plan, the control state and what was sent last.
//   planCache { at, result } · planRunning / rerunAfter (a refresh in progress)
//   controlMethods { at, key, result } · lastDryRun (the last decision)
//   lastLiveSend { key, at } · lastManual { on, at } · pendingCheck { on, at, service }
//   lastCurrent { amps, at } · lastPhases { phases, at } · lastLimitSend { value, at, tries, vehicle_id }
//   solarState (solarctl) · lastCommandInfo (status sensor) · savingsCache · conflictsCache
const scope = require('./scope');
const ST = scope.store(() => ({
  savingsCache: null,
  lastLimitSend: null,
  planCache: null,
  planRunning: null,
  rerunAfter: null,
  controlMethods: null,
  lastDryRun: null,
  solarState: solarctl.initialState(),
  lastCurrent: null,
  lastPhases: null,
  pendingCheck: null,
  lastCommandInfo: null,
  lastLiveSend: null,
  lastManual: null,
  conflictsCache: null,
  wantNoPowerSince: null, // the app wants to charge, but no power flows (restartCar)
  lastRestart: null, // { at, from, to }: the car was restarted via its charge limit
}));

// ---------------------------------------------------------------------------
// More than one car (activecar.js decides which one is connected).

// "I have more than one car" (Settings › Vehicle) is off by default: then
// only the first car counts and the app works as with one car.
function cars(s) {
  return s.multi_car === true ? s.vehicles : s.vehicles.slice(0, 1);
}

// "I have more than one charger" (Settings › Charger), off by default: then
// only the first charger counts.
function chargersList(s) {
  return s.multi_charger === true ? s.chargers : s.chargers.slice(0, 1);
}

// The charger of the current scope (scope.js): the charger a request or a
// control step is for. Without more chargers: the first one.
function currentCharger(s) {
  const list = chargersList(s);
  scope.setPrimary(list.length ? list[0].id : null);
  return list.find((c) => c.id === scope.id()) || list[0] || null;
}

// More chargers: the start/stop and current methods belong to a charger; the
// first charger keeps them in the rules (as before), another on itself.
function rulesFor(s, charger = currentCharger(s)) {
  const rules = { ...controller.DEFAULT_RULES, ...(s.control || {}) };
  const first = chargersList(s)[0];
  if (charger && first && charger.id !== first.id) {
    const m = charger.methods || {};
    rules.start_stop_id = m.start_stop_id || null;
    rules.current_id = m.current_id || null;
  }
  return rules;
}

// Notifications and sensors say which charger (more chargers only).
notifier.setChargerContext(() => {
  const s = settings.load();
  const list = chargersList(s);
  if (list.length <= 1) return null;
  const c = currentCharger(s);
  if (!c) return null;
  const slug = String(c.name || c.id).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || c.id;
  return { name: c.name || c.id, slug, primary: c.id === list[0].id };
});

// The connected car (or the car the app plans for), as the last plan saw it.
function currentVehicle(s) {
  return activecar.vehicleFrom({ vehicles: cars(s) });
}
// Notifications: the car a message is about (more cars), for the recipients' car choice.
notifier.setVehicleContext(() => {
  try {
    const s = settings.load();
    if (cars(s).length <= 1) return null;
    const v = currentVehicle(s);
    return v ? v.id : null;
  } catch { return null; }
});

// The car as the control sees it. With more than one car, "plugged in" comes
// from the charger status: a car's own plug sensor also says "plugged in" at
// a public charger.
function plugView(s, vehicle, charger) {
  if (!vehicle) return null;
  // Guest charging: your own car may be plugged in somewhere else.
  const b = boost.current();
  if (b && b.mode === 'guest' && charger && charger.status_entity) return { ...vehicle, plugged_entity: null };
  if (cars(s).length > 1 && charger && charger.status_entity) return { ...vehicle, plugged_entity: null };
  return vehicle;
}

// Pick the connected car from the states (and remember it for the rest).
// More chargers: a car another charger has (its usual car, plugged in there,
// or the car you chose there) is not a candidate here.
function pickVehicle(s, states, now = Date.now()) {
  const charger = currentCharger(s);
  const bare = controller.readActual({ vehicle: null, charger, states, now });
  let chargerPlugged = bare.plugged;
  let list = cars(s);
  if (chargerPlugged == null && list.length === 1) chargerPlugged = controller.readActual({ vehicle: list[0], charger, states, now }).plugged;
  let preferred = null;
  const chargers = chargersList(s);
  if (chargers.length > 1 && charger) {
    preferred = list.some((v) => v.id === charger.vehicle_id) ? charger.vehicle_id : null;
    const taken = new Set();
    for (const other of chargers) {
      if (other.id === charger.id) continue;
      const plugged = controller.readActual({ vehicle: null, charger: other, states, now }).plugged;
      const u = list.find((v) => v.id === other.vehicle_id);
      if (plugged === true && u && activecar.readBool(states, u.plugged_entity) === true && u.id !== preferred) taken.add(u.id);
      const chosen = scope.run(other.id, () => activecar.choice());
      if (chosen && plugged !== false) taken.add(chosen.id);
      // The car that charger found by its plug sensor.
      const seen = scope.run(other.id, () => activecar.lastPick());
      if (plugged === true && seen && seen.vehicle_id && ['sensor', 'charging_sensor', 'no_other', 'chosen'].includes(seen.how)) taken.add(seen.vehicle_id);
    }
    const rest = list.filter((v) => !taken.has(v.id));
    if (rest.length) list = rest;
  }
  return activecar.pick(list, states, { chargerPlugged, chargerCharging: bare.charging, now, preferred });
}

// ---------------------------------------------------------------------------
// Looking ahead: after the current departure, what is the next goal, and what
// will the car need for it? The trip's cost comes from the destination in the
// calendar (tripcost.js); the expected charging is a plan from the moment the
// car is back. Shown on Home in orange; it never steers anything.

const RETURN_TITLE = /^\s*(naar\s+(huis|thuis|home)|terug|home|back home|to home|going home|go home)\b/i;
function isReturnTrip(t) {
  if (!t) return false;
  if (tripcost.isHome(t.location) || RETURN_TITLE.test(t.title || '')) return true;
  // Your own home address as location (within 1 km of the home in Home Assistant).
  return !!t.location && tripcost.distance(t.location).status === 'home';
}

// "Only events with a place" (#67): a location, a place in the title that
// the app knows (My places, a zone, "To Work") or a trip home.
setPlaceCheck((t) => !!(t.location && String(t.location).trim()) || isReturnTrip(t) || !!tripcost.placeFor(null, t.title).place);

// When the car is home after a trip home in the calendar (#62): the start of
// "Naar huis" plus the drive from where the car is (the route's time, else
// 70 km/h). The end of the appointment only when the drive is not known.
// from: the trip before it (where the car is), or null.
function homeArrival(home, from) {
  const start = home.event_start || home.time;
  const end = home.event_end || start + 3600000;
  if (!from) return { at: end, drive_min: null, how: 'event_end' };
  const p = tripcost.placeFor(from.location, from.title);
  const d = p.manual_km ? { status: 'ok', km: p.manual_km } : p.point ? tripcost.pointDistance(p.point) : tripcost.distance(p.location);
  const drive = d && d.status === 'ok' ? tripcost.driveMinutes(d.km, d.min) : null;
  if (!drive) return { at: end, drive_min: null, how: 'event_end' };
  return { at: start + drive.min * 60000, drive_min: drive.min, how: drive.how };
}


function arrivalContext(dep, events, tz, vehicle, home, carsNow) {
  const start = home.event_start || home.time;
  const trips = calendarTrips({ ...dep, calendar: { ...dep.calendar, match: 'any' } }, events, tz, start - 36 * 3600000, carsNow)
    .filter((t) => t.time <= home.time && t.time >= start - 36 * 3600000)
    .map((t) => [t.time, t.event_start, t.event_end, t.title, t.location, t.soc]);
  const s = settings.load();
  return tripcost.arrivalKey({ charger: scope.id(), calendar: dep.calendar.entity, tz, vehicle, trips,
    home: ha.state.home, places: s.places || [], routing: s.routing || {} });
}

// The coming days (up to 30 days) as one timeline: charging, leaving, back
// home, charging again, … Each later departure gets an expected charging plan
// from the moment the car is back (orange, never steered). Home shows 7, 14 or
// 30 days of it, as chosen in the browser (#4).
const AHEAD_MAX_DAYS = 30;
const AHEAD_DAYS = 7;
// The chart reaches the last expected charging within seven days.
function chartEnd(next) {
  const b = next && next.expected_blocks && next.expected_blocks.length ? next.expected_blocks[next.expected_blocks.length - 1].end : 0;
  return b ? Math.min(b, Date.now() + AHEAD_DAYS * 86400000) : 0;
}
// Departures in the timeline: enough for 30 days with more trips a day.
const AHEAD_STEPS = 60;

// The chart looks back at least this far, to show what was charged.
const LOOK_BACK_MS = 12 * 3600000;

// How far back the chart can look, in hours (chosen on Home; 12 is the default
// and comes with the plan itself).
const PAST_HOURS = [12, 24, 72, 168];

// Prices from before today's list, so the chart reaches back 12 hours (or
// lookBackMs). Taken from the price history (or the fixed tariff); empty when
// unknown.
function earlierPrices(cfg, firstStart, now, tz, lookBackMs = LOOK_BACK_MS) {
  const from = Math.floor((now - lookBackMs) / 3600000) * 3600000;
  if (!cfg || !cfg.source || !firstStart || from >= firstStart) return [];
  const list = cfg.source.type === 'fixed'
    ? fixedTariff(cfg.source, { start: from, end: firstStart }, tz)
    : pricehistory.range(cfg.source.id, from, firstStart);
  return list
    .filter((p) => p.end <= firstStart && Number.isFinite(p.price))
    .map((p) => ({ start: p.start, end: p.end, total: totalPrice(p.price, cfg) }));
}

// The maximum price of "Always charge below a minimum", or null (any price).
function minMaxPrice(rules) {
  const v = rules ? rules.min_soc_max_price : null;
  return v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
}

// "Ask to charge more for a long trip" (Settings › Rules): when the next trip
// (with all its places in a row) costs more than the target leaves room for,
// plus the reserve to be back home with, ask once on the phone (Yes/No
// buttons) and on Home. Only "Yes" raises the target, for that trip only.
// Returns what Home shows: the question or the answer, or null.
function tripTopupFor({ s, vehicle, departure, next, now, tz }) {
  const rules = rulesFor(s);
  if (!rules.trip_topup_enabled || !vehicle) return null;
  const view = (r) => (r ? { state: r.state, time: r.time, soc: r.soc, from: r.from, pct: r.pct, title: r.title, token: r.state === 'asked' ? r.token : null } : null);
  const shown = () => {
    const r = topup.current(vehicle.id, now);
    // Keep the answer, but use the same current estimate as the timeline (#43).
    // No reliable current estimate means no stale cost banner.
    const trip = next && next.trip;
    if (!r || !departure || Math.abs(r.time - departure.time) > 60000 || !trip || trip.status !== 'ok' || !Number.isFinite(trip.pct)) return null;
    return { ...view(r), pct: trip.pct, from: departure.topup ? departure.topup.from : departure.soc,
      title: departure.title || (next.current && next.current.title) || null };
  };
  if (!departure || departure.source === 'choice' || !next || !next.trip || next.trip.status !== 'ok' || next.trip.pct == null) return shown();
  const reserve = Number.isFinite(Number(rules.trip_topup_reserve)) ? Number(rules.trip_topup_reserve) : 10;
  const needed = next.trip.pct + reserve;
  const soc = Math.min(100, Math.ceil(needed));
  // The target from the calendar or schedule (before a Yes raised it).
  const base = departure.topup ? departure.topup.from : departure.soc;
  // The trip got shorter (a place removed from the calendar): after a Yes the
  // raised target goes down with it, never below the target itself. Not
  // needed any more: the Yes, or an open question, ends (#2). The new target
  // counts from the next check, a minute later.
  const r = topup.current(vehicle.id, now);
  if (r && Math.abs(r.time - departure.time) <= 60000 && r.state !== 'no') {
    if (needed <= base + 0.5) {
      topup.drop(vehicle.id, now);
      return null;
    }
    if (r.state === 'yes' && soc < r.soc - 2) topup.lower(vehicle.id, Math.max(soc, base), now);
  }
  if (needed <= departure.soc + 0.5 || soc <= departure.soc) return shown();
  const title = departure.title || next.current.title || null;
  const rec = topup.ask(vehicle.id, { time: departure.time, soc, from: base, pct: next.trip.pct, title }, now);
  if (rec) {
    const when = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(departure.time);
    const back = Math.round(departure.soc - next.trip.pct);
    const msg = `${title || 'Your trip'} (${when}) costs about ${Math.round(next.trip.pct)}%. With ${departure.soc}% you are back home with about ${back}%. Charge to ${soc}% for this trip?`
      + (next.trip.pct > 100 ? ' Even at 100% it is not enough: charge on the way.' : '')
      + ' You can also answer on Home in the app.';
    notifier.notify('trip_topup', 'This trip needs more charge', msg, { vehicleId: vehicle.id, extra: { actions: topup.actions(rec), tag: `scp_topup_${vehicle.id}` } }).catch(() => {});
  }
  return shown();
}

function lookAhead({ dep, events, tz, now, states, vehicle, mode, soc, targetSoc, neededKwh, plan, powerKw, prices, planning, departure, carCtxNow, rules = null }) {
  if (!departure || !vehicle) return null;
  tripcost.setZones(states);
  const horizon = now + AHEAD_MAX_DAYS * 86400000;
  const all = collect(dep, { states, events, tz, now, days: AHEAD_MAX_DAYS + 1, cars: carCtxNow, skip: isReturnTrip }).sort((a, b) => a.time - b.time);
  const trips = calendarTrips(dep, events, tz, now, carCtxNow);
  const tripAt = (x) => (x.source === 'calendar' ? trips.find((t) => t.time === x.time) : null);
  const startOf = (t) => t.event_start || t.time;
  const lastKnown = prices.length ? prices[prices.length - 1].end : now;
  const fixed = mode === 'fixed_kwh';

  // One trip: what it costs, when the car is back, the level after it.
  // The way back: the very next calendar trip, when that is a trip home (within
  // 36 hours). Another trip first (for example to work the next morning)
  // means this trip has no trip home in the calendar: there and back.
  // The car's range sensor gives the range at the level NOW, so the use per
  // km always comes from the level now, not from the level when leaving.
  const rangeSoc = () => (Number.isFinite(soc) ? soc : socAtDep);
  // More places in a row: when the next calendar trip starts before (or when)
  // this one ends and it is not a trip home, the car does not come home in
  // between. It drives on from here: work, then sport, then home. A gap
  // between the two means the car is home first (there and back).
  const endOf = (t) => t.event_end || startOf(t) + 3600000;
  const placeOf = (t) => t.location || tripcost.placeFor(null, t.title).place;
  const nextCal = (t) => trips.find((x) => x.time > t.time && x.time < t.time + 36 * 3600000);
  function tripOf(cur, socLeave) {
    const where = placeOf(cur); // the location, or a saved place by the title
    const stops = [];
    let last = cur;
    if (where && !tripcost.isHome(cur.location)) {
      for (let k = 0; k < 5; k++) {
        const nx = nextCal(last);
        if (!nx || isReturnTrip(nx) || !placeOf(nx) || startOf(nx) > endOf(last)) break;
        stops.push(nx);
        last = nx;
      }
    }
    const following = where && !tripcost.isHome(cur.location) ? nextCal(last) : null;
    const back = following && isReturnTrip(following) ? following : null;
    const trip = where && !fixed
      ? tripcost.tripCost({ location: cur.location, title: cur.title, returnLocation: back ? back.location || 'thuis' : undefined, stops: stops.map((x) => ({ location: x.location, title: x.title })), vehicle, states, soc: rangeSoc(), temp: tripTemp(vehicle, cur.time, states, tz, now) })
      : { status: 'unknown', reason: 'no_location', pct: null, ...(cur.title && !fixed && tripcost.askName(null, cur.title) ? { ask: tripcost.askName(null, cur.title) } : {}) };
    // A trip home in the calendar (#62): home at its start plus the drive, not
    // at the end of the appointment (that is often just its default length).
    const drive = back && trip.back_min ? { min: trip.back_min, how: trip.back_min_how } : null;
    const returnAt = back ? (drive ? startOf(back) + drive.min * 60000 : endOf(back)) : endOf(last);
    // soc_after (0 or more) is used to plan what comes next; soc_end can be
    // below 0: how much the battery falls short, shown in the timeline.
    const socEnd = socLeave != null && trip.pct != null ? Math.round((socLeave - trip.pct) * 10) / 10 : null;
    const socAfter = socEnd == null ? null : Math.max(0, socEnd);
    const via = stops.map((x, k) => ({ title: x.title || null, location: x.location || null, time: x.time, km: trip.legs && trip.legs[k] ? trip.legs[k].km : null }));
    return { ...trip, via, return_trip: back ? { title: back.title, time: back.time, arrival_key: arrivalContext(dep, events, tz, vehicle, back, carCtxNow), start: startOf(back), drive_min: drive ? drive.min : null, drive_how: drive ? drive.how : 'event_end', precondition: back.precondition === true } : null, return_at: returnAt, soc_after: socAfter, soc_end: socEnd };
  }
  // The first departure after the car is back that is not the way home.
  const nextAfter = (t) => all.find((x) => x.time > t && !(x.source === 'calendar' && isReturnTrip(tripAt(x))));

  // The level when the car leaves now: the target when the plan gets there.
  let socAtDep = Number.isFinite(soc) ? soc : null;
  if (socAtDep != null && Number.isFinite(targetSoc) && targetSoc > socAtDep) {
    const share = neededKwh > 0 ? Math.min(1, (plan.planned_kwh || 0) / neededKwh) : 1;
    socAtDep = Math.round((socAtDep + (targetSoc - socAtDep) * share) * 10) / 10;
  }
  // Not plugged in, and away without a time back or not known where (#46):
  // the planned charging may not happen. The levels start from the level
  // now; the level with that charging is shown next to it.
  const ifPlugged = !!(plan.place && plan.place.conditional) && Number.isFinite(soc);
  const socIfCharged = ifPlugged && socAtDep != null && socAtDep > soc + 0.05 ? socAtDep : null;
  if (ifPlugged) socAtDep = Math.round(soc * 10) / 10;
  const curTrip = departure.source === 'calendar' ? trips.find((t) => t.time === departure.time) || departure : departure;
  const trip0 = tripOf(curTrip, Number.isFinite(soc) ? soc : socAtDep);
  // (The first trip's level after it follows the level when leaving.)
  trip0.soc_end = socAtDep != null && trip0.pct != null ? Math.round((socAtDep - trip0.pct) * 10) / 10 : null;
  trip0.soc_after = trip0.soc_end != null ? Math.max(0, trip0.soc_end) : (trip0.pct == null ? socAtDep : null);

  const timeline = [];
  // Charging in the timeline: the part for a minimum (purple) and the rest.
  // A block can be partly for the minimum: each part counts its own kWh.
  const chargeItems = (blocks, base, minimum, splitSessions = false) => {
    const out = [];
    const minPart = (b) => Math.min(b.kwh, b.min_kwh || 0);
    const parts = minimum
      ? [[blocks.filter((b) => minPart(b) > 0.01), true, minPart], [blocks.filter((b) => b.kwh - minPart(b) > 0.01), false, (b) => b.kwh - minPart(b)]]
      : [[blocks, false, (b) => b.kwh]];
    for (const [list, forMin, part] of parts) {
      if (!list.length) continue;
      const groups = splitSessions ? periods(list).map((p) => list.filter((b) => b.start < p.end && b.end > p.start)) : [list];
      for (const group of groups) {
        const ps = periods(group);
        const kwh = group.reduce((a, b) => a + part(b), 0);
        const cost = group.reduce((a, b) => a + (Number.isFinite(b.price) ? b.price * part(b) : 0), 0);
        out.push({ ...base, start: ps[0].start, end: ps[ps.length - 1].end, periods: ps, kwh: Math.round(kwh * 10) / 10, cost: Math.round(cost * 100) / 100,
          ...(splitSessions ? { session_kwh: kwh } : {}),
          ...(forMin ? { minimum: true, soc_to: minimum.soc } : {}) });
      }
    }
    if (splitSessions && Number.isFinite(soc) && vehicle.capacity_kwh > 0) {
      let added = 0;
      const fullKwh = energyNeededKwh(0, 100, vehicle.capacity_kwh, planning.loss_percent);
      out.sort((a, b) => a.start - b.start);
      for (const item of out) {
        added += item.session_kwh;
        item.soc_to = Math.round(Math.min(base.soc_to, soc + added / fullKwh * 100) * 10) / 10;
        delete item.session_kwh;
      }
    }
    return out;
  };
  // "Always charge when the battery is below a minimum": the minimum (%) from
  // the rule (or its entity), and whether the price allows it at a moment.
  const minRule = (() => {
    if (!rules || !rules.min_soc_enabled) return null;
    let m = Number(rules.min_soc);
    const ent = rules.min_soc_entity ? (states || []).find((x) => x.entity_id === rules.min_soc_entity) : null;
    if (ent && Number.isFinite(Number(ent.state))) m = Number(ent.state);
    return Number.isFinite(m) ? m : null;
  })();
  const minPriceOk = (t) => {
    if (!rules || rules.min_soc_max_price == null || rules.min_soc_max_price === '') return true;
    const p = prices.find((x) => x.start <= t && t < x.end);
    return !!p && p.total <= Number(rules.min_soc_max_price);
  };
  // The car is away now and comes back with a trip home (plan.away): first in
  // the timeline, so it is clear why charging starts only then.
  if (plan.away) timeline.push({ type: 'back', away_now: true, time: plan.away.until, soc: plan.away.soc ?? null, title: plan.away.title });
  const planBlocks = plan.blocks || [];
  if (planBlocks.length) {
    timeline.push(...chargeItems(planBlocks, { type: 'charge', expected: false, soc_to: socIfCharged ?? socAtDep, ...(ifPlugged ? { if_plugged: true } : {}) }, plan.minimum || null, !!plan.care));
  }
  const leave = (x, t, tr, socLeave, target) => {
    timeline.push({ type: 'leave', time: x.time, title: x.title || (t && t.title) || null, location: t ? t.location || null : x.location || null, source: x.source, target_soc: target, soc: socAtLeave(socLeave), trip: tr ? { status: tr.status, reason: tr.reason || null, km: tr.km ?? null, back_km: tr.back_km ?? null, total_km: tr.total_km ?? null, stops: tr.via ? tr.via.length : 0, how: tr.how || null, use: tr.use || null, pct: tr.pct ?? null, place: tr.place || null, place_kind: tr.place_kind || null, ask: tr.ask || null, cold: tr.cold || null } : null });
    // On to the next place, without going home in between. Each row: the
    // drive from the place before (km), the level when the car leaves there
    // (soc_from) and the level when it arrives here (soc, can be below 0).
    const round = (v) => (v == null ? null : Math.round(v * 10) / 10);
    const use = (km) => km * tr.pct_per_km * tripcost.MARGIN;
    let lv = socLeave != null && tr && tr.pct != null ? socLeave - use(tr.km || 0) : null;
    let from = x.title || (t && t.title) || null;
    for (const v of (tr && tr.via) || []) {
      const leaveLv = lv;
      if (lv != null) lv = v.km == null ? null : lv - use(v.km);
      timeline.push({ type: 'stop', time: v.time, title: v.title, location: v.location, km: v.km, from_title: from, soc_from: round(leaveLv), soc: round(lv) });
      from = v.title;
    }
    const chain = tr && tr.via && tr.via.length ? { from_title: from, km: tr.back_km ?? null, soc_from: round(lv) } : {};
    if (tr && tr.status !== 'home' && !(t && isReturnTrip(t))) {
      const socBack = tr.pct == null ? null : tr.soc_end ?? tr.soc_after;
      // Not enough for the whole trip: charging stops on the way (#37).
      const stops = tr.pct != null && socLeave != null && socBack != null && chargestops.enabled()
        ? chargestops.suggest({ home: ha.state.home, dest: tr.lat != null ? { lat: tr.lat, lon: tr.lon } : null, socLeave, socEnd: socBack, pctPerKm: tr.pct_per_km, capacityKwh: vehicle.capacity_kwh, now })
        : null;
      // The drive home of a trip home in the calendar (#62): its own row, with
      // the level when the car leaves there.
      const rt = tr.return_trip;
      if (rt && x.time > now) tripcost.rememberArrival(rt.arrival_key, socBack, tr.return_at, now);
      if (rt && rt.drive_min) timeline.push({ type: 'drive_home', time: rt.start, title: rt.title, drive_min: rt.drive_min, how: rt.drive_how, soc: round(lv), from_title: from });
      timeline.push({ type: 'back', time: tr.return_at, soc: socBack, title: rt ? rt.title : null, ...(rt && rt.drive_min ? { estimated: true, drive_min: rt.drive_min } : {}), ...chain, ...(stops ? { charge_stops: stops } : {}) });
    }
  };
  const socAtLeave = (v) => (v == null ? null : Math.round(v * 10) / 10);
  leave(departure, curTrip, trip0, socAtDep, departure.soc);
  if (socIfCharged != null) {
    const first = timeline.find((x) => x.type === 'leave');
    if (first) first.soc_if_charged = socIfCharged;
  }

  const out = {
    current: {
      time: departure.time,
      title: departure.title || curTrip.title || null,
      location: curTrip.location || null,
      target_soc: departure.soc,
      soc_at_departure: socAtDep,
    },
    trip: trip0,
    goal: null,
    expected: null,
    timeline,
    expected_blocks: [],
    // Until when prices are known (real, and with the price forecast): later
    // charging and levels are an estimate (#4).
    real_prices_until: prices.filter((p) => !p.forecast).reduce((m, p) => Math.max(m, p.end), 0) || null,
    prices_until: prices.length ? lastKnown : null,
    // Preconditioning the app will ask for (#44).
    preconditioning: precondition.upcoming(vehicle.id, now),
  };

  // The departures after this one, one after the other.
  let back = trip0.return_at;
  let level = trip0.pct == null ? null : trip0.soc_after;
  for (let i = 0; i < AHEAD_STEPS - 1; i++) {
    const x = nextAfter(back);
    if (!x || x.time > horizon) break;
    const t = tripAt(x);
    let expected = null;
    if (level != null && vehicle.capacity_kwh > 0) {
      // Back below the minimum: that part right away when the car is back (purple).
      const minSoc = minRule != null && level < minRule - 0.5 && minPriceOk(Math.max(now, back)) ? minRule : null;
      const goalSoc = Math.max(x.soc, minSoc || 0);
      const need = energyNeededKwh(level, goalSoc, vehicle.capacity_kwh, planning.loss_percent);
      const minKwh = minSoc != null ? energyNeededKwh(level, minSoc, vehicle.capacity_kwh, planning.loss_percent) : 0;
      const window = prices.filter((p) => p.end > back && p.start < x.time);
      const popts = { powerKw, continuous: planning.continuous !== false, minSplitSaving: Number(planning.min_split_saving) || 0 };
      const exp = !(need > 0.01 && window.length) ? null
        : minKwh > 0.01
          ? planStaged({ prices: window, now: Math.max(now, back), firstDeadline: Math.max(now, back), minKwh, deadline: x.time, neededKwh: need, immediateFirst: true, immediateUntil: x.time, firstMaxPrice: minMaxPrice(rules), ...popts })
          : planCharging({ prices: window, now: Math.max(now, back), deadline: x.time, neededKwh: need, ...popts });
      expected = {
        soc_from: level,
        soc_to: goalSoc,
        needed_kwh: Math.round(need * 10) / 10,
        below_goal: level < goalSoc - 0.5,
        minimum: minKwh > 0.01 ? { soc: minSoc, kwh: Math.round(minKwh * 10) / 10 } : null,
        prices_known: lastKnown >= x.time, // with the price forecast when there is one
        uses_forecast: !!(exp && exp.blocks.some((b) => b.forecast)),
        blocks: exp ? exp.blocks.map((b) => ({ ...b, expected: true })) : [],
        periods: exp ? periods(exp.blocks) : [],
        planned_kwh: exp ? exp.planned_kwh : 0,
        cost: exp && exp.blocks.length ? exp.cost : null,
      };
      out.expected_blocks.push(...expected.blocks);
      if (expected.periods.length) {
        const items = chargeItems(expected.blocks, { type: 'charge', expected: true, needed_kwh: expected.needed_kwh, uses_forecast: expected.uses_forecast, soc_to: goalSoc }, expected.minimum);
        // The last part shows what is still needed in total.
        items.forEach((it) => {
          it.needed_kwh = it.minimum ? expected.minimum.kwh : Math.round((expected.needed_kwh - (expected.minimum ? expected.minimum.kwh : 0)) * 10) / 10;
        });
        timeline.push(...items);
      } else if (expected.below_goal) {
        timeline.push({ type: 'charge', expected: true, unknown_prices: true, start: back, end: back, periods: [], kwh: 0, needed_kwh: expected.needed_kwh, cost: null, soc_to: expected.soc_to });
      }
    }
    if (i === 0) {
      out.goal = { time: x.time, soc: x.soc, source: x.source, title: x.title || (t && t.title) || null, location: t ? t.location : null };
      out.expected = expected;
    }
    // The level when leaving: the target when the expected charging gets there.
    // Prices not known (yet) up to this departure: an estimate that the car
    // charges to the target as usual, like the "to 80%" line shows (#72).
    // Before, only the part in known prices counted, so a later day started
    // at the level the car came back with (0%, or even below).
    let socLeave = null;
    if (level != null) {
      if (!expected || !expected.below_goal) socLeave = level;
      else if (!expected.prices_known) {
        // Not more than fits between coming home and leaving again.
        const fits = Math.max(0, x.time - Math.max(now, back)) / 3600000 * powerKw;
        const share = expected.needed_kwh > 0 && Number.isFinite(fits) ? Math.min(1, fits / expected.needed_kwh) : 1;
        socLeave = Math.round((level + (expected.soc_to - level) * share) * 10) / 10;
      }
      else {
        const share = expected.needed_kwh > 0 ? Math.min(1, expected.planned_kwh / expected.needed_kwh) : 1;
        socLeave = Math.round((level + (expected.soc_to - level) * share) * 10) / 10;
      }
    }
    const tr = t ? tripOf(t, socLeave) : { status: 'unknown', reason: 'no_location', pct: null, return_at: x.time + 3600000, soc_after: null };
    if (tr.pct == null) { tr.soc_after = null; tr.soc_end = null; } else if (socLeave != null) {
      tr.soc_end = Math.round((socLeave - tr.pct) * 10) / 10;
      tr.soc_after = Math.max(0, tr.soc_end);
    }
    leave(x, t, tr, socLeave, x.soc);
    back = tr.return_at;
    level = tr.soc_after;
  }
  return out;
}

// Learning the car's use from trips (tripcost.js): when the car is unplugged
// around a departure with a known distance, and when it is plugged in again.
const tripWatch = new Map(); // vehicle id -> { plugged }
// An address or route was found: plans are recalculated on the next request,
// so Plan and Home show what the trip costs without waiting for the refresh.
// (The plan is kept until then: it is only marked as outdated.)
tripcost.setSavedPlaces(() => settings.load().places || []);
tripcost.setRouting(() => settings.load().routing || {});
function tripLookupDone() {
  // Also count it, so a plan that was being calculated right now is not kept as fresh.
  for (const x of ST.all.values()) {
    if (x.planCache) x.planCache.at = 0;
    x.tripUpdates = (x.tripUpdates || 0) + 1;
  }
}
tripcost.onUpdate(tripLookupDone);
// Charging stops on the way (#37): a route or the stations along it were found.
chargestops.setConfig(() => settings.load().charge_stops || {});
chargestops.onUpdate(tripLookupDone);

// The forecast temperature for a trip (#56), when the car uses the cold
// correction. null when off or not known.
function tripTemp(vehicle, at, states, tz, now = Date.now()) {
  const w = weatherOf(vehicle, states);
  if (!vehicle || vehicle.cold_correction !== true || !w) return null;
  return weather.tempAt(w, at, { states, tz, now });
}

// The weather forecast of a car: the one chosen in Settings › Vehicle, else
// (#61) the first weather entity in Home Assistant, "weather.forecast_home"
// first. null when there is none: then the cold correction does nothing.
function weatherOf(vehicle, states) {
  if (!vehicle) return null;
  if (vehicle.weather_entity) return vehicle.weather_entity;
  const list = (states || []).filter((s) => /^weather\./.test(s.entity_id) && s.state !== 'unavailable').map((s) => s.entity_id).sort();
  return list.includes('weather.forecast_home') ? 'weather.forecast_home' : list[0] || null;
}

function tripLearning(vehicle, plugged, soc, carData, next, now, states = []) {
  const wx = weatherOf(vehicle, states);
  const tempNow = wx ? weather.currentTemp(wx, states) : null;
  if (!vehicle || !vehicle.id || plugged == null) return;
  const w = tripWatch.get(vehicle.id) || { plugged: null };
  const live = !(carData && carData.ok === false) && Number.isFinite(soc);
  if (w.plugged === true && plugged === false && live && next && next.trip && next.trip.status === 'ok'
    && Math.abs(next.current.time - now) < 3 * 3600000) {
    tripcost.tripStarted(vehicle.id, soc, next.trip.total_km || (next.trip.km || 0) + (next.trip.back_km || 0), now, tempNow);
  }
  if (w.plugged === false && plugged === true && live) tripcost.tripEnded(vehicle.id, soc, now, tempNow);
  tripWatch.set(vehicle.id, { plugged });
}

// Departures: shared by all cars, unless a car has its own (more cars only).
function ownDepartures(vehicle, s) {
  return !!(s && s.multi_car === true && vehicle && vehicle.own_departures === true);
}
function departuresFor(s, vehicle) {
  return ownDepartures(vehicle, s) ? normalise(vehicle.departures, s.planning) : normalise(s.departures, s.planning);
}
function setDeparturesFor(s, vehicle, dep) {
  const v = vehicle && s.vehicles.find((x) => x.id === vehicle.id);
  if (ownDepartures(v, s)) v.departures = dep;
  else s.departures = dep;
}
// Calendar trips with "auto:"/"car:" are only for that car (more cars).
function carCtx(s, vehicle) {
  const list = cars(s);
  return list.length > 1 && vehicle ? { vehicle, list } : null;
}

// ?vehicle=… (or body.vehicle_id): that car; else the connected car.
function vehicleParam(s, id) {
  if (id) {
    const v = cars(s).find((x) => x.id === String(id));
    if (!v) throw badRequest('That car is not in the app (any more)');
    return v;
  }
  return currentVehicle(s);
}

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------


const routes = {
  'GET /api/status': async () => {
    let entityCount = null;
    if (ha.state.connected) {
      try {
        entityCount = (await ha.call({ type: 'get_states' })).length;
      } catch (err) {
        ha.state.lastError = err.message;
      }
    }
    return {
      app_version: APP_VERSION,
      connected: ha.state.connected,
      ha_version: ha.state.version,
      time_zone: ha.state.timeZone,
      entity_count: entityCount,
      log_level: options.log_level,
      refresh_minutes: options.refresh_minutes,
      last_refresh: ST().planCache ? ST().planCache.at : null,
      allow_control: options.allow_control,
      allow_battery_control: options.allow_battery_control === true,
      allow_calendar_write: options.allow_calendar_write === true,
      error: ha.state.lastError,
    };
  },

  // Look for vehicles in Home Assistant.
  'GET /api/vehicles/detect': async () => {
    const { entities, devices, states } = await loadRegistries();
    // A person (the driver's phone) for every car: the fallback when the car has no location (#46).
    const persons = placeEntities(entities, states, 'person');
    return {
      candidates: detectVehicles(entities, devices, states).map((c) => ({ ...c, options: { ...c.options, person: persons }, suggested: { ...c.suggested, person: null } })),
      percent_sensors: percentSensors(entities, states),
      trackers: placeEntities(entities, states, 'device_tracker'),
      persons,
      // Weather forecasts, for "Use more in the cold" (#56).
      weathers: states.filter((x) => /^weather\./.test(x.entity_id)).map((x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id })),
      // Trip log (#61): sensors that can be the odometer or the outside temperature.
      odometers: states.filter((x) => x.entity_id.startsWith('sensor.') && x.attributes && x.attributes.state_class && (x.attributes.device_class === 'distance' || /^(km|mi)$/.test(String(x.attributes.unit_of_measurement || '')))).map((x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id })),
      temperatures: states.filter((x) => x.entity_id.startsWith('sensor.') && x.attributes && x.attributes.device_class === 'temperature' && x.attributes.state_class === 'measurement').map((x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id })),
    };
  },

  // The saved vehicle(s) with their live values.
  'GET /api/vehicles': async () => {
    const all = settings.load();
    const saved = all.vehicles;
    const states = ha.state.connected ? await ha.call({ type: 'get_states' }) : [];
    return {
      multi_car: all.multi_car === true,
      max_vehicles: MAX_VEHICLES,
      vehicles: saved.map((v, i) => ({
        used: all.multi_car === true || i === 0,
        ...v,
        live: {
          soc: valueOf(states, v.soc_entity),
          range: valueOf(states, v.range_entity),
          charging: valueOf(states, v.charging_entity),
          plugged: valueOf(states, v.plugged_entity),
          charge_limit: valueOf(states, v.charge_limit_entity),
          location: valueOf(states, v.location_entity),
          person: valueOf(states, v.person_entity),
        },
      })),
    };
  },

  // Save a vehicle. With id: change that car. With add: a new car next to
  // the others. Neither (older pages, the setup wizard): the first car.
  'POST /api/vehicles': async (req) => {
    const body = await readBody(req);
    // Modes: "sensor" (battery level from the car), "manual_soc" (the user
    // enters it at plug-in), "fixed_kwh" (a fixed amount per session).
    const mode = ['manual_soc', 'fixed_kwh'].includes(body.mode) ? body.mode : 'sensor';
    if (mode === 'sensor' && (!body.soc_entity || !String(body.soc_entity).startsWith('sensor.'))) {
      throw badRequest('A battery (SoC) sensor is required');
    }
    if (mode === 'manual_soc' && !(Number(body.capacity_kwh) > 0)) throw badRequest('Battery capacity is required to estimate the battery level');
    const fixedKwh = mode === 'fixed_kwh' ? Number(body.fixed_kwh) : null;
    if (mode === 'fixed_kwh' && !(fixedKwh >= 1 && fixedKwh <= 150)) throw badRequest('The amount per session must be between 1 and 150 kWh');
    const capacity = body.capacity_kwh === '' || body.capacity_kwh == null
      ? null : Number(body.capacity_kwh);
    if (capacity !== null && !(capacity > 0 && capacity < 300)) {
      const err = new Error('Battery capacity must be between 0 and 300 kWh');
      err.status = 400;
      throw err;
    }
    const vehicle = {
      name: String(body.name || 'My vehicle').slice(0, 60),
      mode,
      fixed_kwh: fixedKwh,
      device_id: body.device_id ? String(body.device_id).slice(0, 64) : null,
      integration: body.integration ? String(body.integration).slice(0, 40) : null, // shown only; control uses the registry
      soc_entity: mode === 'sensor' ? body.soc_entity : null,
      range_entity: body.range_entity || null,
      charging_entity: body.charging_entity || null,
      plugged_entity: String(body.plugged_entity || '').startsWith('binary_sensor.') || String(body.plugged_entity || '').startsWith('sensor.') ? body.plugged_entity : null,
      capacity_kwh: capacity,
      // More cars: the name used in calendar events ("auto: renault" / "car: kia").
      calendar_name: String(body.calendar_name || '').trim().slice(0, 30) || null,
      // Use per 100 km, for trip estimates when there is no range sensor (and before trips are learned).
      // Use more in the cold (#56): off by default; extra % per degree below 15 °C, the forecast from a weather entity.
      // On by default (#61): a form or setup without the choice turns it on.
      cold_correction: body.cold_correction === undefined ? true : body.cold_correction === true,
      cold_extra_pct: body.cold_extra_pct === undefined || body.cold_extra_pct === '' || body.cold_extra_pct == null ? tripcost.COLD_DEFAULT_PCT : Number(body.cold_extra_pct),
      weather_entity: /^weather\.[a-z0-9_]+$/.test(String(body.weather_entity || '')) ? String(body.weather_entity) : null,
      // Trip log (#61): on by default; the odometer and the outside
      // temperature are found on the car when not chosen.
      trip_log: body.trip_log !== false,
      odometer_entity: /^sensor\.[a-z0-9_]+$/.test(String(body.odometer_entity || '')) ? String(body.odometer_entity) : null,
      temperature_entity: /^sensor\.[a-z0-9_]+$/.test(String(body.temperature_entity || '')) ? String(body.temperature_entity) : null,
      consumption_kwh_100km: body.consumption_kwh_100km === undefined || body.consumption_kwh_100km === '' || body.consumption_kwh_100km == null ? null : Number(body.consumption_kwh_100km),
      charge_limit_entity: null, // checked below
      // Where the car is when not plugged in (#46): the car's tracker, then a person.
      location_entity: String(body.location_entity || '').startsWith('device_tracker.') ? String(body.location_entity).slice(0, 255) : null,
      person_entity: /^(person|device_tracker)\./.test(String(body.person_entity || '')) ? String(body.person_entity).slice(0, 255) : null,
      stale_hours: body.stale_hours === undefined || body.stale_hours === '' ? cardata.DEFAULT_STALE_HOURS : Number(body.stale_hours),
    };
    if (!(vehicle.stale_hours >= 0.5 && vehicle.stale_hours <= 48)) throw badRequest('Car data is old after must be between 0.5 and 48 hours');
    if (vehicle.consumption_kwh_100km != null && !(vehicle.consumption_kwh_100km >= 8 && vehicle.consumption_kwh_100km <= 40)) throw badRequest('Use per 100 km must be between 8 and 40 kWh');
    if (!(vehicle.cold_extra_pct >= 0 && vehicle.cold_extra_pct <= 5)) throw badRequest('Extra use per degree must be between 0 and 5 %');
    if (body.charge_limit_entity) {
      // SAFETY: only a % entity that looks like a charge limit, on the car's own device.
      const { entities, states } = await loadRegistries();
      const id = String(body.charge_limit_entity);
      const reg = entities.find((e) => e.entity_id === id);
      const st = states.find((x) => x.entity_id === id);
      const sameDevice = !vehicle.device_id || (reg && reg.device_id === vehicle.device_id);
      if (!reg || !st || !sameDevice || !isChargeLimit(reg, st)) throw badRequest("That entity is not the car's charge limit");
      vehicle.charge_limit_entity = id;
    }
    const s = settings.load();
    const idx = body.id ? s.vehicles.findIndex((v) => v.id === String(body.id)) : -1;
    if (body.id && idx < 0 && !body.add) throw badRequest('That car is not in the app (any more)');
    if (body.add && s.multi_car !== true && s.vehicles.length) throw badRequest('Turn on "I have more than one car" first');
    if (body.add && s.vehicles.length >= MAX_VEHICLES) throw badRequest(`At most ${MAX_VEHICLES} cars`);
    if (idx >= 0) {
      // Keep what is not on this form: the car's own departures.
      const old = s.vehicles[idx];
      s.vehicles[idx] = { ...vehicle, id: old.id, own_departures: old.own_departures === true, departures: old.departures, ...(old.precondition ? { precondition: old.precondition } : {}) };
    } else if (body.add || !s.vehicles.length) {
      s.vehicles.push(vehicle);
    } else {
      const old = s.vehicles[0];
      s.vehicles[0] = { ...vehicle, id: old.id, own_departures: old.own_departures === true, departures: old.departures, ...(old.precondition ? { precondition: old.precondition } : {}) };
    }
    settings.vehicleIds(s.vehicles);
    settings.save(s);
    const saved = s.vehicles[idx >= 0 ? idx : body.add ? s.vehicles.length - 1 : 0];
    ST().planCache = null;
    ha.log('Saved vehicle', saved.name, saved.soc_entity);
    return { ok: true, vehicle: saved };
  },

  // Battery level entered by the user (cars without integration).
  'POST /api/vehicle/soc': async (req) => {
    const body = await readBody(req);
    const v = Number(body.soc);
    if (!(v >= 0 && v <= 100)) throw badRequest('Battery level must be between 0 and 100 %');
    session.setManualSoc(v);
    return { ok: true };
  },

  // ?id=…: remove that car. Without id: all cars.
  'DELETE /api/vehicles': async (req) => {
    const id = new URL(req.url, 'http://localhost').searchParams.get('id');
    const s = settings.load();
    if (id) {
      if (!s.vehicles.some((v) => v.id === id)) throw badRequest('That car is not in the app (any more)');
      s.vehicles = s.vehicles.filter((v) => v.id !== id);
      if (activecar.choice() && activecar.choice().id === id) activecar.choose(null);
    } else {
      s.vehicles = [];
      activecar.choose(null);
    }
    settings.save(s);
    ST().planCache = null;
    return { ok: true };
  },

  // "I have more than one car": on or off. Off: only the first car is used;
  // the other cars stay saved, so turning it on again brings them back.
  'POST /api/vehicles/multi': async (req) => {
    const body = await readBody(req);
    const s = settings.load();
    s.multi_car = body.enabled === true;
    if (!s.multi_car) activecar.choose(null);
    settings.save(s);
    ST().planCache = null;
    ha.log(s.multi_car ? 'More than one car: on' : 'More than one car: off');
    return { ok: true, multi_car: s.multi_car };
  },

  // Which car is connected (more than one car): your choice, or automatic.
  'POST /api/vehicles/connected': async (req) => {
    const body = await readBody(req);
    const s = settings.load();
    const id = body.vehicle_id ? String(body.vehicle_id) : null;
    if (s.multi_car !== true) throw badRequest('Turn on "I have more than one car" first (Settings › Vehicle)');
    if (id && !cars(s).some((v) => v.id === id)) throw badRequest('That car is not in the app (any more)');
    activecar.choose(id);
    ST().planCache = null;
    ha.log(id ? `Connected car chosen: ${s.vehicles.find((v) => v.id === id).name}` : 'Connected car: automatic again');
    refreshPlan('connected car chosen', { fresh: true }).catch(() => {});
    return { ok: true };
  },

  // Look for chargers in Home Assistant. Vehicles are excluded.
  'GET /api/chargers/detect': async () => {
    const { entities, devices, states } = await loadRegistries();
    const vehicleIds = new Set(detectVehicles(entities, devices, states).map((v) => v.device_id));
    return {
      candidates: detectChargers(entities, devices, states, vehicleIds),
      manual: manualChargerOptions(entities, states),
    };
  },

  'GET /api/chargers': async () => {
    const all = settings.load();
    const saved = all.chargers;
    const states = ha.state.connected ? await ha.call({ type: 'get_states' }) : [];
    return {
      multi_charger: all.multi_charger === true,
      max_chargers: MAX_CHARGERS,
      cars: cars(all).map((v) => ({ id: v.id, name: v.name })),
      chargers: saved.map((c, i) => ({
        ...c,
        used: all.multi_charger === true || i === 0,
        live: {
          status: valueOf(states, c.status_entity),
          power: valueOf(states, c.power_entity),
          current: valueOf(states, c.current_entity),
          switch: valueOf(states, c.switch_entity),
          max: effectiveMaxCurrent(c, states),
        },
      })),
    };
  },

  'POST /api/chargers': async (req) => {
    const body = await readBody(req);
    const pick = (key, domains) => {
      const v = body[key];
      if (!v) return null;
      if (!domains.includes(String(v).split('.')[0])) throw badRequest(`Invalid entity for ${key}`);
      return v;
    };
    const charger = {
      name: String(body.name || 'My charger').slice(0, 60),
      device_id: body.device_id || null,
      integration: body.integration || null,
      status_entity: pick('status_entity', ['sensor', 'binary_sensor']),
      power_entity: pick('power_entity', ['sensor']),
      current_entity: pick('current_entity', ['number']),
      switch_entity: pick('switch_entity', ['switch']),
      phases: Number(body.phases) === 1 ? 1 : 3,
      // The phase it uses when it charges on one phase; null: not known (#29).
      phase: PHASE_NAMES.includes(body.phase) ? body.phase : null,
      max_current: body.max_current === '' || body.max_current == null ? null : Number(body.max_current),
      // Limit sensors to follow live; the lowest value counts.
      max_current_entities: (Array.isArray(body.max_current_entities) ? body.max_current_entities : String(body.max_current_entities || '').split(','))
        .map((x) => String(x).trim())
        .filter((x) => /^(sensor|number)\./.test(x))
        .slice(0, 4),
    };
    if (!charger.status_entity && !charger.power_entity && !charger.current_entity && !charger.switch_entity) {
      throw badRequest('Choose at least one entity');
    }
    if (charger.max_current !== null && !(charger.max_current >= 6 && charger.max_current <= 80)) {
      throw badRequest('Maximum current must be between 6 and 80 A');
    }
    const s = settings.load();
    // More chargers: the car that is usually on this charger.
    charger.vehicle_id = body.vehicle_id && s.vehicles.some((v) => v.id === String(body.vehicle_id)) ? String(body.vehicle_id) : null;
    // With id: change that charger. With add: a new charger. Neither: the first.
    const idx = body.id ? s.chargers.findIndex((c) => c.id === String(body.id)) : -1;
    if (body.id && idx < 0 && !body.add) throw badRequest('That charger is not in the app (any more)');
    if (body.add && s.multi_charger !== true && s.chargers.length) throw badRequest('Turn on "I have more than one charger" first');
    if (body.add && s.chargers.length >= MAX_CHARGERS) throw badRequest(`At most ${MAX_CHARGERS} chargers`);
    const keep = (old) => ({ ...charger, id: old.id, methods: old.methods, vehicle_id: body.vehicle_id === undefined ? old.vehicle_id || null : charger.vehicle_id });
    if (idx >= 0) s.chargers[idx] = keep(s.chargers[idx]);
    else if (body.add || !s.chargers.length) s.chargers.push(charger);
    else s.chargers[0] = keep(s.chargers[0]);
    settings.chargerIds(s.chargers);
    settings.save(s);
    const saved = s.chargers[idx >= 0 ? idx : body.add ? s.chargers.length - 1 : 0];
    ST().planCache = null;
    ha.log('Saved charger', saved.name);
    return { ok: true, charger: saved };
  },

  // ?id=…: remove that charger. Without id: all chargers.
  'DELETE /api/chargers': async (req) => {
    const id = new URL(req.url, 'http://localhost').searchParams.get('id');
    const s = settings.load();
    if (id) {
      if (!s.chargers.some((c) => c.id === id)) throw badRequest('That charger is not in the app (any more)');
      s.chargers = s.chargers.filter((c) => c.id !== id);
    } else {
      s.chargers = [];
    }
    settings.save(s);
    return { ok: true };
  },

  // "I have more than one charger": on or off. Off: only the first charger is
  // used; the others stay saved.
  'POST /api/chargers/multi': async (req) => {
    const body = await readBody(req);
    const s = settings.load();
    s.multi_charger = body.enabled === true;
    settings.save(s);
    ha.log(s.multi_charger ? 'More than one charger: on' : 'More than one charger: off');
    refreshAll(s.multi_charger ? 'more chargers on' : 'more chargers off').catch(() => {});
    return { ok: true, multi_charger: s.multi_charger };
  },

  // Grid meter and load balancer. Vehicles and chargers are skipped.
  'GET /api/grid/detect': async () => {
    const { entities, devices, states } = await loadRegistries();
    const vehicleIds = detectVehicles(entities, devices, states).map((v) => v.device_id);
    const chargerIds = detectChargers(entities, devices, states, new Set(vehicleIds)).map((c) => c.device_id);
    const skip = new Set([...vehicleIds, ...chargerIds]);
    return {
      candidates: detectGridMeters(entities, devices, states, skip),
      load_balancers: detectLoadBalancers(entities, devices, states, skip),
      manual: manualGridOptions(entities, states),
    };
  },

  'GET /api/grid': async () => {
    const saved = settings.load().grid;
    const states = ha.state.connected ? await ha.call({ type: 'get_states' }) : [];
    return {
      grid: saved.map((g) => ({
        ...g,
        live: {
          net: valueOf(states, g.net_entity),
          import: valueOf(states, g.import_entity),
          export: valueOf(states, g.export_entity),
          current_l1: valueOf(states, g.current_l1_entity),
          current_l2: valueOf(states, g.current_l2_entity),
          current_l3: valueOf(states, g.current_l3_entity),
        },
      })),
    };
  },

  'POST /api/grid': async (req) => {
    const body = await readBody(req);
    const sensor = (key) => {
      const v = body[key];
      if (!v) return null;
      if (!String(v).startsWith('sensor.')) throw badRequest(`Invalid entity for ${key}`);
      return v;
    };
    const grid = {
      name: String(body.name || 'Grid meter').slice(0, 60),
      device_id: body.device_id || null,
      integration: body.integration || null,
      net_entity: sensor('net_entity'),
      import_entity: sensor('import_entity'),
      export_entity: sensor('export_entity'),
      current_l1_entity: sensor('current_l1_entity'),
      current_l2_entity: sensor('current_l2_entity'),
      current_l3_entity: sensor('current_l3_entity'),
      phases: Number(body.phases) === 1 ? 1 : 3,
      main_fuse: Number(body.main_fuse),
      load_balancer: null,
    };
    if (!grid.net_entity && !grid.import_entity) {
      throw badRequest('Choose a net power sensor, or an import power sensor');
    }
    if (!(grid.main_fuse >= 6 && grid.main_fuse <= 200)) {
      throw badRequest('Main fuse must be between 6 and 200 A');
    }
    // Load balancer: "" = none, "other" = built into the charger or not in HA,
    // otherwise the device id of a detected load balancer.
    const lb = String(body.load_balancer || '');
    if (lb === 'other') {
      grid.load_balancer = { type: 'other', device_id: null, name: 'Built into charger or not in Home Assistant' };
    } else if (lb) {
      grid.load_balancer = { type: 'device', device_id: lb, name: String(body.load_balancer_name || 'Load balancer').slice(0, 60) };
    }
    const s = settings.load();
    // Which chargers the load balancer protects (#29). Not given or "all": all
    // of them, and the app does not share. A list: the app shares for the others.
    if (grid.load_balancer) {
      const raw = body.load_balancer_chargers;
      const list = raw == null || raw === 'all' ? null : (Array.isArray(raw) ? raw : String(raw).split(',')).map((x) => String(x).trim()).filter(Boolean);
      grid.load_balancer.chargers = list === null ? null : s.chargers.filter((c) => list.includes(c.id)).map((c) => c.id);
    }
    s.grid = [grid];
    settings.save(s);
    ha.log('Saved grid meter', grid.name);
    return { ok: true, grid };
  },

  'DELETE /api/grid': async () => {
    const s = settings.load();
    s.grid = [];
    settings.save(s);
    return { ok: true };
  },

  // Price sources.
  'GET /api/prices/detect': async () => {
    const [{ entities, devices, states }, services] = await Promise.all([loadRegistries(), ha.call({ type: 'get_services' }).catch(() => null)]);
    // Always offered: a fixed or day/night tariff, for contracts without dynamic prices.
    const fixed = { id: 'fixed', type: 'fixed', name: 'Fixed or day/night tariff (no dynamic contract)', price_type: 'all_in' };
    return { candidates: [...detectPriceSources(entities, devices, states, ha.state.timeZone, services), fixed] };
  },

  // Fetch prices with the given (unsaved) settings and summarise them.
  'POST /api/prices/test': async (req) => {
    // A test may run before the forecast basis is chosen; saving needs it (#26).
    const cfg = priceConfigFrom(await readBody(req), { test: true });
    let result;
    try {
      result = await fetchPrices(cfg.source, ha.state.timeZone);
    } catch (err) {
      // More homes or areas: the page shows them to choose from (#16).
      if (err.choice) return { error: err.message, choice: err.choice, currency: ha.state.currency, time_zone: ha.state.timeZone };
      throw err;
    }
    return { summary: summarise(result, cfg), forecast: await forecastSummary(cfg, result), choice: result.choice, currency: ha.state.currency, time_zone: ha.state.timeZone };
  },

  'GET /api/prices': async () => {
    const cfg = settings.load().prices;
    if (!cfg) return { prices: null };
    try {
      const result = await fetchPrices(cfg.source, ha.state.timeZone);
      return { prices: cfg, summary: summarise(result, cfg), forecast: await forecastSummary(cfg, result), choice: result.choice, currency: ha.state.currency, time_zone: ha.state.timeZone };
    } catch (err) {
      return { prices: cfg, error: err.message, time_zone: ha.state.timeZone };
    }
  },

  'POST /api/prices': async (req) => {
    const cfg = priceConfigFrom(await readBody(req));
    const s = settings.load();
    s.prices = cfg;
    settings.save(s);
    ha.log('Saved price source', cfg.source.id);
    return { ok: true, prices: cfg };
  },

  'DELETE /api/prices': async () => {
    const s = settings.load();
    s.prices = null;
    settings.save(s);
    return { ok: true };
  },

  // The charging plan (advice only) with everything the Overview shows.
  'GET /api/plan': async () => {
    const s = settings.load();
    const tz = ha.state.timeZone;
    const now = Date.now();
    const missing = [];
    const charger = currentCharger(s);
    if (!s.prices) missing.push('prices');

    let prices = [];
    let priceError = null;
    const priceWarnings = new Set();
    const warnPrices = (warnings, source) => {
      const name = source.entity_id || source.name || source.domain || 'Price source';
      for (const warning of warnings || []) priceWarnings.add(`${name}: ${warning}`);
    };
    if (s.prices) {
      try {
        const result = await fetchPrices(s.prices.source, tz);
        prices = result.prices.map((p) => ({ ...p, total: totalPrice(p.price, s.prices) }));
        warnPrices(result.warnings, s.prices.source);
      } catch (err) {
        priceError = err.message;
      }
    }
    // The end of the real prices; a forecast only fills the time after it.
    const realEnd = prices.length ? prices[prices.length - 1].end : null;
    let forecastInfo = null;
    if (s.prices && s.prices.forecast && realEnd) {
      try {
        const fc = await forecastPrices(s.prices, tz, realEnd);
        prices = prices.concat(fc.prices);
        forecastInfo = { entity_id: s.prices.forecast.entity_id, margin: fc.margin, count: fc.prices.length, until: fc.prices.length ? fc.prices[fc.prices.length - 1].end : null, stale: !!(fc.check && fc.check.stale), warnings: fc.warnings };
        warnPrices(fc.warnings, s.prices.forecast);
      } catch (err) {
        forecastInfo = { entity_id: s.prices.forecast.entity_id, error: err.message };
        warnPrices([`Forecast could not be loaded: ${err.message}`], s.prices.forecast);
      }
    }

    const states = await ha.call({ type: 'get_states' });
    // More than one car: plan for the connected one.
    const carPick = pickVehicle(s, states, now);
    const vehicle = carPick.vehicle;
    if (!vehicle) missing.push('vehicle');
    const mode = vehicle ? vehicle.mode || 'sensor' : null;
    const socValue = vehicle && mode === 'sensor' ? valueOf(states, vehicle.soc_entity) : null;
    let soc = socValue ? Number(socValue.state) : NaN;
    const plugged = vehicle && vehicle.plugged_entity ? valueOf(states, vehicle.plugged_entity) : null;

    // Cars without integration: follow the session and the energy charged.
    const actualNow = controller.readActual({ vehicle: plugView(s, vehicle, charger), charger, states, now });
    const sess = session.update(actualNow.plugged, now, vehicle && vehicle.id);

    // The car's cloud down (battery level unavailable or not read for a long
    // time): go on from the last good level plus what the charger delivered.
    let carData = null;
    if (vehicle && mode === 'sensor') {
      const st = states.find((x) => x.entity_id === vehicle.soc_entity);
      const h = cardata.check(st, now, vehicle.stale_hours);
      if (h.ok) {
        cardata.remember(vehicle.soc_entity, h.soc, h.at, { vehicle_id: vehicle.id, charger_id: scope.id(), session_id: actualNow.plugged === true ? sess.id : null });
        carData = { ok: true };
      } else {
        const lastGood = cardata.lastGood(vehicle.soc_entity);
        const usable = cardata.usable(lastGood, sess, { vehicleId: vehicle.id, chargerId: scope.id(), plugged: actualNow.plugged });
        let kwh = 0;
        let estimate;
        if (usable) {
          if (charger && charger.power_entity && vehicle.capacity_kwh > 0) {
            kwh = await session.energySince(charger.power_entity, Math.max(lastGood.at, sess.since), now).catch(() => 0);
          }
          const loss = 1 + (Number(s.planning.loss_percent) || 0) / 100;
          estimate = vehicle.capacity_kwh > 0 ? Math.min(100, lastGood.soc + (kwh / loss / vehicle.capacity_kwh) * 100) : lastGood.soc;
        } else {
          // The car may have driven or another car may have used the charger.
          // Plan conservatively, and do not present this as a confirmed level.
          const rules = rulesFor(s);
          estimate = rules.min_soc_enabled && Number.isFinite(Number(rules.min_soc)) ? Number(rules.min_soc) : 20;
        }
        soc = Math.round(estimate * 10) / 10;
        carData = {
          ok: false,
          reason: h.reason,
          since: lastGood ? lastGood.at : h.at,
          last_soc: lastGood ? lastGood.soc : null,
          kwh_since: Math.round(kwh * 100) / 100,
          estimate: soc,
          assumed: !usable,
          session_uncertain: !usable,
        };
      }
      carDataChanged(vehicle, carData);
    }
    let sessionInfo = null;
    if (vehicle && mode !== 'sensor') {
      const from = mode === 'manual_soc'
        ? (sess.manual_soc ? Math.max(sess.manual_soc.at, sess.since || 0) : null)
        : sess.since;
      let kwhSince = 0;
      let energyError = null;
      if (from && charger && charger.power_entity) {
        try {
          kwhSince = await session.energySince(charger.power_entity, from, now);
        } catch (err) {
          energyError = err.message;
        }
      }
      sessionInfo = {
        plugged: sess.plugged,
        since: sess.since,
        since_known: sess.since_known,
        manual_soc: sess.manual_soc,
        kwh_since: kwhSince,
        counting: !!(charger && charger.power_entity),
        energy_error: energyError,
      };
      if (mode === 'manual_soc' && sess.manual_soc && vehicle.capacity_kwh > 0) {
        const loss = 1 + (Number(s.planning.loss_percent) || 0) / 100;
        soc = Math.min(100, sess.manual_soc.value + (kwhSince / loss / vehicle.capacity_kwh) * 100);
        soc = Math.round(soc * 10) / 10;
      }
    }

    const planning = s.planning;
    const dep = departuresFor(s, vehicle);
    const { events, error: calendarError, health: calendarHealth } = await calendarEvents(dep, tz, now);
    let departure = nextDeparture(dep, { states, events, tz, now, cars: carCtx(s, vehicle), skip: isReturnTrip });
    // A departure today or tomorrow that a later one of a higher source drops (#25).
    const departureDropped = droppedView(droppedEarlier(winnersPerDay(collect(dep, { states, events, tz, now, days: 2, cars: carCtx(s, vehicle), skip: isReturnTrip }), tz)).filter((x) => x.time < now + 48 * 3600000));
    // You said yes to charging more for this trip: the higher target.
    if (vehicle && rulesFor(s).trip_topup_enabled) departure = topup.apply(vehicle.id, departure, now);
    // "Ready for" a later day: that becomes the departure; a departure before
    // it only gets the minimum battery level.
    let cf = chargefor.current(now);
    // A choice made for a departure that is gone (removed from the calendar or
    // the schedule) ends by itself. Not when the calendar could not be read.
    if (cf && cf.based_on && !calendarError) {
      const days = winnersPerDay(collect(dep, { states, events, tz, now, days: 3, cars: carCtx(s, vehicle), skip: isReturnTrip }), tz);
      if (!days.some((d) => d.day === cf.based_on.date)) {
        const what = `${cf.based_on.title || SOURCE_LABEL[cf.based_on.source] || 'departure'} on ${cf.based_on.date}`;
        chargefor.clear(`the departure it was chosen for is gone: ${what}`);
        controller.clearLock();
        notifier.notify('chargefor_gone', 'Ready-for choice ended', `The departure it was chosen for (${what}) is no longer planned. The car is planned for the next departure again.`, { key: 'chargefor_gone', minGapMs: 60000 }).catch(() => {});
        cf = null;
      }
    }
    let interim = null;
    if (cf) {
      interim = departure && departure.time < cf.until - 60000 ? departure : null;
      departure = { time: cf.until, soc: cf.soc, source: 'choice', title: cf.day === 'tomorrow' ? 'Ready tomorrow' : 'Ready the day after tomorrow' };
    }

    const maxInfo = charger ? effectiveMaxCurrent(charger, states) : null;
    const maxCurrent = maxInfo ? maxInfo.amps : null;
    const phases = charger ? charger.phases : 3;
    const theoreticalKw = chargePowerKw(phases, maxCurrent);
    // What the car really charges at, learned from the charger power sensor.
    const learned = charger && charger.power_entity ? await learnedPower(charger.power_entity, now) : { available: false, reason: 'no_power_sensor' };
    const learnedKw = learned.available ? learned.kw : null;
    const powerKw = learnedKw ? Math.min(theoreticalKw, learnedKw) : theoreticalKw;

    // House load: less room for the charger when the house uses more.
    const grid = s.grid[0] || null;
    let houseLoad = { available: false, reason: planning.use_house_load === false ? 'off' : 'no_grid' };
    if (grid && planning.use_house_load !== false) {
      houseLoad = await houseLoadProfile(grid, charger, tz, now);
      if (houseLoad.available) {
        const opts = { profile: houseLoad.profile, mainFuse: grid.main_fuse, phases, chargerMax: maxCurrent ?? 16 };
        prices = prices.map((p) => {
          const a = availableForBlock(p.start, tz, opts);
          return { ...p, power_kw: learnedKw ? Math.min(a.power_kw, learnedKw) : a.power_kw, amps: a.amps };
        });
      }
    }
    // Solar: the expected surplus per block, at the value of your own solar
    // power (what exporting would earn).
    const sol = s.solar && s.solar.enabled ? s.solar : null;
    const cm = chargeMode.current(!!sol);
    let solarInfo = sol ? { enabled: true, mode: cm, max_soc: sol.max_soc } : { enabled: false, mode: 'plan' };
    if (sol && cm !== 'plan' && prices.length) {
      try {
        const fc = await solarForecastCached(sol, states);
        const factor = Number(sol.forecast_factor) || 0.8;
        const baseW = Number(sol.house_base_w) || 0;
        const typeOf = (p) => (p.forecast && s.prices.forecast ? s.prices.forecast.price_type || s.prices.price_type : s.prices.price_type);
        let todayKwh = 0;
        const dayEnd = prices[0] ? prices[0].start + 24 * 3600000 : now;
        prices = prices.map((p) => {
          const wh = fc.hours.get(Math.floor(p.start / 3600000) * 3600000) || 0;
          const pvKw = (wh / 1000) * factor;
          if (p.start < dayEnd && p.end > now) todayKwh += pvKw * ((p.end - p.start) / 3600000);
          const houseW = houseLoad.available ? houseLoad.profile[tzParts(p.start, tz).h] || 0 : baseW;
          const surplus = Math.max(0, pvKw - houseW / 1000);
          return { ...p, solar_kw: surplus, solar_price: solar.feedInValue(p.price, typeOf(p), sol.feed_in), pv_kw: pvKw };
        });
        solarInfo = { ...solarInfo, forecast_source: fc.source, forecast_hours: fc.hours.size, expected_kwh_left_today: todayKwh };
      } catch (err) {
        solarInfo = { ...solarInfo, forecast_error: err.message };
      }
    }
    const wantedSoc = departure ? departure.soc : dep.default_soc;
    // The car stops at its own charge limit; planning above it is pointless.
    const carLimit = vehicle && mode !== 'fixed_kwh' ? await carChargeLimit(vehicle, states) : null;
    // The app sets the car's limit itself when the car supports it.
    const managesLimit = managingCarLimit(s) && !!(carLimit && carLimit.writable);
    const limited = !managesLimit && carLimit && carLimit.value != null && wantedSoc > carLimit.value;
    const targetSoc = limited ? carLimit.value : wantedSoc;
    let neededKwh = vehicle ? energyNeededKwh(soc, targetSoc, vehicle.capacity_kwh, planning.loss_percent) : null;
    if (vehicle && mode === 'fixed_kwh') {
      // Nothing to plan while unplugged; otherwise the rest of the fixed amount.
      neededKwh = sessionInfo && sessionInfo.plugged ? Math.max(0, vehicle.fixed_kwh - sessionInfo.kwh_since) : null;
    }
    // Without a departure: plan in the cheapest real prices, no deadline
    // (a forecast could otherwise make the app wait for days).
    const deadline = departure ? departure.time : (realEnd || now);
    const minKwh = interim && vehicle && mode !== 'fixed_kwh'
      ? energyNeededKwh(soc, Math.min(cf.min_soc, targetSoc), vehicle.capacity_kwh, planning.loss_percent) : 0;
    const solarOnly = cm === 'solar';
    // Battery care (Settings › Rules, on by default): a target above the care
    // level (e.g. 100 %) is charged up to that level whenever it is cheapest,
    // the rest only in the last hours before the departure.
    const careRules = rulesFor(s);
    // "Always charge when the battery is below a minimum" (Settings › Rules):
    // that part is charged right away, the rest as planned. Shown in purple.
    let minNow = null;
    if (vehicle && mode !== 'fixed_kwh' && vehicle.capacity_kwh > 0 && Number.isFinite(soc)) {
      const priceNow = (prices.find((p) => p.start <= now && now < p.end) || {}).total;
      const min = controller.minimumNow(careRules, states, soc, priceNow);
      if (min != null) {
        // A minimum above the target counts too (the charger charges up to the
        // minimum anyway), unless the car's own limit stops it earlier.
        const goal = limited ? Math.min(min, targetSoc) : min;
        const kwh = energyNeededKwh(soc, goal, vehicle.capacity_kwh, planning.loss_percent);
        if (kwh > 0.01) {
          minNow = { soc: goal, kwh };
          if (!(neededKwh >= kwh)) neededKwh = kwh;
        }
      }
    }
    let care = null;
    if (careRules.battery_care_enabled !== false && departure && !interim && vehicle && mode !== 'fixed_kwh'
      && vehicle.capacity_kwh > 0 && Number.isFinite(soc) && neededKwh > 0.01) {
      const careSoc = Number(careRules.battery_care_soc) || 80;
      if (targetSoc > careSoc) {
        const careKwh = soc < careSoc ? energyNeededKwh(soc, careSoc, vehicle.capacity_kwh, planning.loss_percent) : 0;
        const topKwh = Math.max(0, neededKwh - careKwh);
        const hours = Math.max(Number(careRules.battery_care_hours) || 4, powerKw > 0 ? topKwh / powerKw + 0.5 : 0);
        care = { soc: careSoc, target: targetSoc, care_kwh: careKwh, refill_kwh: actualNow.charging === true ? 0 : energyNeededKwh(0, 5, vehicle.capacity_kwh, planning.loss_percent), window_start: departure.time - hours * 3600000 };
      }
    }
    // Where is the car when it is not plugged in (#46)? The car's location,
    // then a person, then a trip home in the calendar (for example "Naar
    // huis" 16:30–17:30). Away with a time back: charging can only start
    // then. Away without one, or not known: the charging is shown as "if
    // plugged in in time", never as if it will happen (carplace.js).
    let away = null;
    let place = null;
    if (vehicle && actualNow.plugged === false) {
      let homeTrip = null;
      if (dep.calendar.enabled && Array.isArray(events)) {
        // Every event counts here (a trip home often has no target of its own).
        // Since two days back, so the trip the car is on now gives where it drives home from.
        const all = calendarTrips({ ...dep, calendar: { ...dep.calendar, match: 'any' } }, events, tz, now - 2 * 86400000, carCtx(s, vehicle));
        // Keep the same trip home while its drive is in progress too (#65).
        const returning = all.filter((t) => isReturnTrip(t) && (!departure || t.time < departure.time)).map((home) => {
          const from = [...all].reverse().find((t) => (t.event_start || t.time) < (home.event_start || home.time) && !isReturnTrip(t) && (t.location || tripcost.placeFor(null, t.title).place));
          return { home, from, arrival: homeArrival(home, from) };
        }).find((r) => r.arrival.at > now);
        if (returning) {
          const { home, from, arrival } = returning;
          const key = arrivalContext(dep, events, tz, vehicle, home, carCtx(s, vehicle));
          let expected = tripcost.arrivalLevel(key, now);
          // On first use while away, a fresh reading taken after reaching the
          // previous calendar place can seed the estimate for its drive home.
          // Once driving home, keep that estimate: do not subtract the full
          // return distance again from a battery level already part-way home.
          const reading = states.find((x) => x.entity_id === vehicle.soc_entity);
          const readAt = reading ? Date.parse(reading.last_updated || reading.last_changed) : NaN;
          const fromAt = from && (from.event_start || from.time);
          if (expected == null && from && arrival.drive_min && now < (home.event_start || home.time)
            && mode === 'sensor' && carData && carData.ok && Number.isFinite(soc)
            && Number.isFinite(readAt) && readAt >= fromAt + arrival.drive_min * 60000 && readAt <= now + 60000) {
            const tr = tripcost.tripCost({ location: from.location, title: from.title, vehicle, states, soc,
              temp: tripTemp(vehicle, home.time, states, tz, now) });
            if (tr.status === 'ok' && Number.isFinite(tr.back_km) && Number.isFinite(tr.pct_per_km)) {
              expected = Math.round((soc - tr.back_km * tr.pct_per_km * tripcost.MARGIN) * 10) / 10;
              tripcost.rememberArrival(key, expected, arrival.at, now);
            }
          }
          homeTrip = { until: arrival.at, title: home.title || null, soc: expected };
        }
      }
      place = carplace.where({ plugged: false, vehicle, states, homeTrip });
      if (place && place.at === 'away' && place.until) away = { until: place.until, title: place.title || null, soc: homeTrip ? homeTrip.soc ?? null : null };
    }
    // Paused until a time (#33): the plan starts after the pause.
    const pausedNow = pause.releasedNow() ? null : pause.current(now);
    const pauseEnd = pausedNow && pausedNow.mode === 'time' ? pausedNow.until : null;
    const planNow = Math.max(now, away ? away.until : now, pauseEnd || now);
    const plan = minNow && neededKwh > 0.01
      ? planStaged({
        prices, now: planNow, firstDeadline: planNow, minKwh: minNow.kwh, deadline, neededKwh, powerKw, immediateFirst: true, firstMaxPrice: minMaxPrice(careRules),
        care: care ? { windowStart: care.window_start, careKwh: care.care_kwh, refillKwh: care.refill_kwh, earlyMinSaving: careRules.battery_care_early_saving } : null,
        continuous: planning.continuous !== false,
        minSplitSaving: Number(planning.min_split_saving) || 0,
        solarOnly,
      })
      : care
      ? planCare({
        prices, now: planNow, deadline, windowStart: care.window_start, careKwh: care.care_kwh, refillKwh: care.refill_kwh, neededKwh, powerKw,
        earlyMinSaving: careRules.battery_care_early_saving,
        continuous: planning.continuous !== false,
        minSplitSaving: Number(planning.min_split_saving) || 0,
        solarOnly,
      })
      : interim && minKwh > 0.01
      ? planStaged({
        prices, now: planNow, firstDeadline: interim.time, minKwh, deadline, neededKwh, powerKw,
        continuous: planning.continuous !== false,
        minSplitSaving: Number(planning.min_split_saving) || 0,
        solarOnly,
      })
      : planCharging({
        prices, now: planNow, deadline, neededKwh, powerKw,
        continuous: planning.continuous !== false,
        minSplitSaving: Number(planning.min_split_saving) || 0,
        solarOnly,
      });
    if (away) plan.away = away;
    if (place) plan.place = { ...place, conditional: carplace.conditional(place) };
    if (minNow && neededKwh > 0.01) {
      plan.minimum = { soc: minNow.soc, kwh: Math.round(minNow.kwh * 10) / 10, kind: 'always' };
      plan.notes.push('below_minimum');
    } else if (interim && minKwh > 0.01) {
      plan.minimum = { soc: Math.min(cf.min_soc, targetSoc), kwh: Math.round(minKwh * 10) / 10, kind: 'ready_for', before: interim.time };
    }
    if (care) {
      if (plan.care) care.window_start = plan.care.window_start;
      plan.care = { ...care, ...(plan.care || {}), soc: care.soc, target: care.target };
      plan.notes.push('battery_care');
      // The part above the care level, for the chart (#39).
      markCare(plan.blocks, care.care_kwh);
    }
    if (solarInfo.forecast_error) plan.notes.push('solar_forecast_error');
    if (solarOnly) plan.notes.push('solar_only');
    if (!departure) plan.notes.unshift('no_departure');
    if (vehicle && mode === 'manual_soc' && !(sessionInfo && sessionInfo.manual_soc)) {
      plan.notes = ['enter_soc', ...plan.notes.filter((n) => n !== 'missing_data')];
    }
    if (vehicle && mode === 'fixed_kwh' && !(sessionInfo && sessionInfo.plugged)) {
      plan.notes = ['fixed_waiting', ...plan.notes.filter((n) => n !== 'missing_data')];
    }
    if (calendarError) plan.notes.push(calendarHealth.state === 'cached' ? 'calendar_cached' : 'calendar_error');
    if (plan.blocks.some((b) => b.forecast)) plan.notes.push('uses_forecast');
    if (forecastInfo && forecastInfo.error) plan.notes.push('forecast_error');
    if (limited) plan.notes.push('car_limit');

    // "Charge now": replaces the plan with charging right away.
    let activePlan = plan;
    let boostInfo = null;
    let b = boost.current();
    const guestEnd = boost.guestCheck(actualNow, now);
    if (guestEnd) { boost.stop(guestEnd); b = null; }
    if (b && b.mode !== 'guest' && actualNow.plugged === false) boost.stop('car unplugged'); // nothing to stop: the car is gone
    else if (b) {
      let kwh = null;
      let boostError = null;
      try {
        kwh = await boostNeededKwh(b, {
          soc, capacity: vehicle && vehicle.capacity_kwh, loss: planning.loss_percent, carLimit: managesLimit ? null : carLimit,
          normalNeeded: neededKwh, powerEntity: charger && charger.power_entity, now,
        });
      } catch (err) {
        boostError = err.message;
      }
      if (kwh != null && kwh <= 0.01) {
        const prev = boost.stop('goal reached');
        if (prev) ha.log('Charge now reached its goal; the plan takes over');
      }
      else {
        boostInfo = { active: true, mode: b.mode, value: b.value, minimum: !!b.minimum, started: b.started, remaining_kwh: kwh, error: boostError, send: b.send || null };
        if (kwh != null) {
          const lastEnd = Math.max(realEnd || now, prices.length ? prices[prices.length - 1].end : now);
          activePlan = planCharging({ prices, now, deadline: lastEnd, neededKwh: kwh, powerKw, immediate: true });
          // Quick minimum: all of it is for the minimum (purple in the chart).
          if (b.minimum) {
            activePlan = { ...activePlan, blocks: activePlan.blocks.map((x) => ({ ...x, min_kwh: x.kwh })), minimum: { soc: b.value, kwh: Math.round(kwh * 10) / 10, kind: 'quick' } };
          }
          boostInfo.end = activePlan.blocks.length ? activePlan.blocks[activePlan.blocks.length - 1].end : null;
        } else if (boost.visitor(b)) {
          // Just turned on: no goal, so no planned blocks to show (the plan of
          // your own car would be misleading while another car may charge).
          activePlan = { ...plan, blocks: [], planned_kwh: null, cost: null, savings: null, notes: [b.mode === 'guest' ? 'guest' : 'charge_on'], minimum: undefined, care: undefined };
        }
      }
    }

    // Ready Guard independently checks whether the cost plan still has enough
    // real-world margin. It may later overrule price/solar waiting, but never
    // claims that an impossible or unplugged target is guaranteed.
    const readyRules = rulesFor(s);
    const reliability = evaluateReadyGuard({
      now,
      enabled: readyRules.ready_guard_enabled,
      marginMinutes: readyRules.ready_guard_margin_minutes,
      deadline: departure ? departure.time : null,
      neededKwh,
      plannedKwh: plan.planned_kwh,
      blocks: plan.blocks,
      powerKw,
      plugged: actualNow.plugged,
      charging: actualNow.charging,
      controlAllowed: options.allow_control,
      carData,
      notes: plan.notes,
      carLimit: limited ? { value: carLimit.value, wanted: wantedSoc, writable: carLimit.writable, controlAllowed: options.allow_control } : null,
      // #70: the charger is on and the app wants to charge, but the car takes no power.
      // Not for a visitor's car: a full guest car says nothing about yours.
      noPowerSince: boost.visitor(boost.current()) ? null : ST().wantNoPowerSince || null,
      wakes: ST().wakes ? ST().wakes.count : 0,
    });

    // After this departure: the next goal, the expected battery level after the
    // trip, and the expected charging for it (shown in orange, never steered).
    let next = null;
    try {
      if (vehicle && vehicle.cold_correction && weatherOf(vehicle, states)) await weather.refresh(weatherOf(vehicle, states), states, now);
      next = lookAhead({ s, dep, events, tz, now, states, vehicle, mode, soc, targetSoc: minNow ? Math.max(targetSoc, minNow.soc) : targetSoc, neededKwh, plan, powerKw, prices, planning, departure, carCtxNow: carCtx(s, vehicle), rules: rulesFor(s) });
    } catch (err) {
      ha.warn('Looking ahead failed:', err.message);
    }
    // A trip that costs more than the target leaves room for: ask whether to charge more.
    let tripTopup = null;
    try {
      tripTopup = tripTopupFor({ s, vehicle, departure, next, now, tz });
    } catch (err) {
      ha.warn('Trip top-up check failed:', err.message);
    }
    // Not while just turned on (Charge now "on"): the car on the charger may be
    // a visitor's, so plugging it in or out says nothing about your car's trips.
    if (!boost.visitor(b)) tripLearning(vehicle, actualNow.plugged, soc, carData, next, now, states);

    // Home battery: its own plan next to the car's.
    let batteryInfo = null;
    const bcfg = batterySettings(s);
    if (bcfg.enabled && bcfg.soc_entity) {
      try {
        ST().batteryInputs = { prices, activePlan, houseLoad, tz, states, sol };
        batteryInfo = await batteryPlanFor(s, bcfg, ST().batteryInputs);
      } catch (err) {
        batteryInfo = { enabled: true, error: err.message };
      }
    }

    // The chart shows the prices up to the departure (forecast included),
    // and at least the last 12 hours with what was really charged.
    const chartPrices = (prices.length ? earlierPrices(s.prices, prices[0].start, now, tz) : [])
      .concat(prices.filter((p) => p.start < Math.max(realEnd || 0, deadline, chartEnd(next))));
    let charged = [];
    if (charger && charger.power_entity) {
      try {
        charged = await chargedBlocks(charger.power_entity, chartPrices.filter((p) => p.start < now), now);
      } catch (err) {
        ha.debug('Charged history not available:', err.message);
      }
    }

    return {
      time_zone: tz,
      currency: ha.state.currency,
      now,
      missing,
      battery: batteryInfo,
      price_error: priceError,
      price_warnings: [...priceWarnings],
      calendar_error: calendarError,
      calendar_health: calendarHealth,
      departure_dropped: departureDropped,
      planning: { ...planning, target_soc: targetSoc, wanted_soc: wantedSoc },
      car_limit: carLimit,
      manages_car_limit: managesLimit,
      charge_for: cf ? {
        day: cf.day, until: cf.until, soc: cf.soc, min_soc: cf.min_soc, created: cf.created || null, based_on: cf.based_on || null,
        interim: interim ? { time: interim.time, soc: interim.soc, source: interim.source, title: interim.title || null } : null,
        min_kwh: minKwh,
      } : null,
      departure,
      next,
      trip_topup: tripTopup,
      // More than one car: which one is connected, and how the app knows.
      cars: cars(s).length > 1 ? {
        list: cars(s).map((v) => ({ id: v.id, name: v.name, own_departures: ownDepartures(v, s), plug_sensor: !!v.plugged_entity })),
        connected_id: carPick.vehicle_id,
        how: carPick.how,
        ask: !!carPick.ask,
        candidates: carPick.candidates || [],
        conflict: carPick.conflict || null,
        charger_plugged: actualNow.plugged,
        chosen: !!activecar.choice(),
      } : null,
      vehicle: vehicle ? {
        id: vehicle.id,
        name: vehicle.name,
        mode,
        fixed_kwh: vehicle.fixed_kwh || null,
        session: sessionInfo,
        soc: Number.isFinite(soc) ? soc : null,
        soc_state: socValue ? socValue.state : null,
        car_data: carData,
        capacity_kwh: vehicle.capacity_kwh,
        plugged: plugged ? plugged.state : null,
      } : null,
      charger: charger ? { name: charger.name, phases: charger.phases, max_current: maxCurrent, max_source: maxInfo && maxInfo.source } : null,
      assumed_current: maxCurrent == null ? 16 : null,
      power: {
        planned_kw: powerKw,
        theoretical_kw: theoreticalKw,
        amps: maxCurrent ?? 16,
        phases,
        max_source: maxInfo ? maxInfo.source : null,
        max_name: maxInfo ? maxInfo.name || null : null,
        learned,
        now_w: actualNow.power_w,
        charging_now: actualNow.charging,
      },
      prices: chartPrices.map((p) => ({
        start: p.start, end: p.end, total: p.total, power_kw: p.power_kw, amps: p.amps,
        ...(p.forecast ? { forecast: true, expected: p.expected } : {}),
        ...(Number.isFinite(p.pv_kw) ? { pv_kw: p.pv_kw, solar_kw: p.solar_kw, solar_price: p.solar_price } : {}),
      })),
      charged,
      forecast: forecastInfo,
      solar: solarInfo,
      house_load: houseLoad.available ? {
        available: true,
        profile: houseLoad.profile.map((w) => Math.round(w)),
        days: houseLoad.days,
        charger_subtracted: houseLoad.charger_subtracted,
        main_fuse: grid.main_fuse,
      } : { available: false, reason: houseLoad.reason },
      plan: { ...activePlan, periods: periods(activePlan.blocks) },
      normal_plan: { ...plan, periods: periods(plan.blocks) },
      reliability,
      boost: boostInfo,
      pause: pausedNow ? { ...pausedNow, text: pauseText(pausedNow) } : null,
      released: pause.releasedNow() ? { since: pause.releasedNow().since } : null,
      plugged_now: actualNow.plugged,
      control_allowed: options.allow_control,
    };
  },

  // Savings per charging session over the last 30 days.
  // The chart further back than the plan's 12 hours: the prices and what was
  // charged from `hours` ago up to `before` (the first block of the plan's
  // chart). Only reading: the price history and the charger's statistics.
  'GET /api/past': async (req) => {
    const url = new URL(req.url, 'http://localhost');
    const hours = PAST_HOURS.includes(Number(url.searchParams.get('hours'))) ? Number(url.searchParams.get('hours')) : 12;
    const s = settings.load();
    const tz = ha.state.timeZone;
    const now = Date.now();
    const beforeRaw = Number(url.searchParams.get('before'));
    const before = Number.isFinite(beforeRaw) && beforeRaw > 0 ? Math.min(beforeRaw, now) : now;
    const prices = s.prices ? earlierPrices(s.prices, before, now, tz, hours * 3600000) : [];
    const charger = currentCharger(s);
    let charged = [];
    if (charger && charger.power_entity && prices.length) {
      try {
        charged = await chargedBlocks(charger.power_entity, prices, now);
      } catch (err) {
        ha.debug('Charged history not available:', err.message);
      }
    }
    return { hours, from: prices.length ? prices[0].start : before, before, prices, charged };
  },

  // Trip log (#61) of a car (or the car shown): the drives, the sensors and
  // what the app learned about the cold.
  'GET /api/triplog': async (req) => {
    const s = settings.load();
    const q = new URL(req.url, 'http://x').searchParams;
    const v = cars(s).find((x) => x.id === q.get('vehicle_id')) || currentVehicle(s) || cars(s)[0] || null;
    if (!v) return { available: false, reason: 'no_vehicle' };
    const { entities, states } = await loadRegistries();
    const found = triplog.sensorsFor(v, entities, states);
    const label = (id) => { const st = states.find((x) => x.entity_id === id); return { entity_id: id, name: (st && st.attributes && st.attributes.friendly_name) || id }; };
    const distance = states.filter((x) => x.entity_id.startsWith('sensor.') && x.attributes && (x.attributes.device_class === 'distance' || /km|mi/.test(String(x.attributes.unit_of_measurement || ''))) && x.attributes.state_class).map((x) => label(x.entity_id));
    const temps = states.filter((x) => x.entity_id.startsWith('sensor.') && x.attributes && x.attributes.device_class === 'temperature' && x.attributes.state_class === 'measurement').map((x) => label(x.entity_id));
    const model = triplog.model(v.id);
    const fit = model ? tripcost.fitCold(model) : null;
    return {
      available: true,
      vehicle: { id: v.id, name: v.name, capacity_kwh: v.capacity_kwh || null },
      enabled: triplog.enabled(v),
      cold_on: v.cold_correction === true,
      chosen: { odometer: v.odometer_entity || null, temperature: v.temperature_entity || null },
      sensors: found,
      options: { odometer: distance, temperature: temps },
      cars: cars(s).map((x) => ({ id: x.id, name: x.name })),
      cold: fit ? { extra_pct: fit.extra, base_pct_100km: Math.round(fit.base * 1000) / 10, drives: fit.trips } : null,
      cold_base_c: tripcost.COLD_BASE_C,
      time_zone: ha.state.timeZone,
      ...triplog.view(v.id),
    };
  },

  'GET /api/savings': async () => {
    const s = settings.load();
    const tz = ha.state.timeZone;
    const now = Date.now();
    if (ST().savingsCache && now - ST().savingsCache.at < 10 * 60000 && ST().savingsCache.key === JSON.stringify([currentCharger(s), s.vehicles, s.prices])) {
      return ST().savingsCache.result;
    }
    const result = {
      time_zone: tz,
      currency: ha.state.currency,
      ...(await computeSavings({ charger: currentCharger(s), vehicle: currentVehicle(s), priceCfg: s.prices, tz, now })),
    };
    ST().savingsCache = { at: now, key: JSON.stringify([currentCharger(s), s.vehicles, s.prices]), result };
    return result;
  },

  // My places: names you use in the calendar ("Werk") with their address.
  // Zones in Home Assistant are used too (automatically), shown as a list.
  'GET /api/places': async () => {
    try { tripcost.setZones(await ha.call({ type: 'get_states' })); } catch { /* the list shows the last known zones */ }
    const s = settings.load();
    return { places: s.places || [], zones: tripcost.zoneList().map((z) => ({ name: z.name, entity_id: z.entity_id })), routing: routingView(s.routing) };
  },

  // Trip distances (#31): which services may be asked to look up a trip.
  'GET /api/routing': async () => ({ routing: routingView(settings.load().routing) }),

  'POST /api/routing': async (req) => {
    const body = (await readBody(req)) || {};
    const mode = String(body.mode || '');
    if (!tripcost.ROUTING_MODES.includes(mode)) throw badRequest('Choose how trip distances are looked up');
    const url = (v, name) => {
      const t = String(v || '').trim();
      if (!t) throw badRequest(`${name}: enter the address of your server`);
      let u;
      try { u = new URL(t); } catch { throw badRequest(`${name}: not a valid web address`); }
      if (!['http:', 'https:'].includes(u.protocol) || t.length > 200) throw badRequest(`${name}: use an http:// or https:// address (at most 200 characters)`);
      if (u.username || u.password) throw badRequest(`${name}: no user name or password in the address`);
      return t.replace(/\/+$/, '');
    };
    const routing = mode === 'custom'
      ? { mode, geocode_url: url(body.geocode_url, 'Address search (Nominatim)'), route_url: url(body.route_url, 'Road distance (OSRM)'), confirmed: true }
      : { mode, geocode_url: null, route_url: null, confirmed: true };
    const s = settings.load();
    s.routing = routing;
    settings.save(s);
    for (const x of ST.all.values()) x.planCache = null;
    ST().planCache = null;
    ha.log(`Trip distances: ${routingView(routing).label}`);
    return { ok: true, routing: routingView(routing) };
  },

  // Charging stops on the way (#37): the settings, without the API key itself.
  'GET /api/charge-stops': async () => ({ charge_stops: chargestops.view() }),

  'POST /api/charge-stops': async (req) => {
    const body = (await readBody(req)) || {};
    const s = settings.load();
    s.charge_stops = chargestops.clean(body, s.charge_stops || {});
    settings.save(s);
    for (const x of ST.all.values()) x.planCache = null;
    ST().planCache = null;
    ha.log(`Charging stops on the way: ${s.charge_stops.enabled ? `on (${s.charge_stops.only_countries ? `only ${s.charge_stops.countries.join(', ')}` : 'every country on the route'}, charge to ${s.charge_stops.charge_to_pct}%)` : 'off'}`);
    return { ok: true, charge_stops: chargestops.view() };
  },

  // Preconditioning before a departure (#44), per car.
  'GET /api/precondition': async () => {
    const s = settings.load();
    let states = [];
    try { states = await ha.call({ type: 'get_states' }); } catch { /* list without states */ }
    let byDevice = new Map();
    try {
      const { entities } = await loadRegistries();
      byDevice = new Map(entities.map((e) => [e.entity_id, e.device_id]));
    } catch { /* names only */ }
    const words = /precondition|preheat|pre[ _-]?heat|hvac|climat|airco|air[ _-]?con|heat|cool|defrost|voorverwarm|voorkoel/;
    return {
      control_allowed: options.allow_control === true,
      cars: cars(s).map((v) => ({
        id: v.id,
        name: v.name,
        precondition: precondition.config(v),
        upcoming: precondition.upcoming(v.id),
        options: states.filter((x) => precondition.DOMAINS.test(x.entity_id)
          && ((v.device_id && byDevice.get(x.entity_id) === v.device_id) || words.test(`${x.entity_id} ${(x.attributes && x.attributes.friendly_name) || ''}`.toLowerCase())
            || x.entity_id === precondition.config(v).entity_id))
          .map((x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id, state: x.state, group: v.device_id && byDevice.get(x.entity_id) === v.device_id ? 'car' : 'other' })),
      })),
    };
  },

  'POST /api/precondition': async (req) => {
    const body = (await readBody(req)) || {};
    const s = settings.load();
    const v = cars(s).find((x) => x.id === String(body.vehicle_id || '')) || (cars(s).length === 1 ? cars(s)[0] : null);
    if (!v) throw badRequest('Choose the car');
    const cfg = precondition.clean(body);
    const saved = s.vehicles.find((x) => x.id === v.id);
    saved.precondition = cfg;
    settings.save(s);
    ha.log(`Preconditioning (${v.name || v.id}): ${cfg.enabled ? `on, ${cfg.minutes} min before, ${cfg.entity_id}, way back ${cfg.way_back ? 'on' : 'off'}` : 'off'}`);
    await preconditionRefresh().catch(() => {});
    for (const x of ST.all.values()) x.planCache = null;
    ST().planCache = null;
    return { ok: true, precondition: cfg, upcoming: precondition.upcoming(v.id) };
  },

  'POST /api/places': async (req) => {
    const body = await readBody(req);
    const list = Array.isArray(body && body.places) ? body.places : null;
    if (!list) throw badRequest('Send a list of places');
    if (list.length > 20) throw badRequest('At most 20 places');
    const seen = new Set();
    const places = list.map((p) => {
      const name = String((p && p.name) || '').trim().replace(/\s+/g, ' ');
      const address = String((p && p.address) || '').trim().replace(/\s+/g, ' ');
      const kmRaw = p && p.km !== undefined && p.km !== null && String(p.km).trim() !== '' ? Number(String(p.km).replace(',', '.')) : null;
      if (!name || name.length > 40) throw badRequest('Name: 1 to 40 characters');
      if (kmRaw !== null && !(kmRaw > 0 && kmRaw <= 2000)) throw badRequest(`Distance of ${name}: between 0 and 2000 km`);
      if (!address && kmRaw === null) throw badRequest(`${name}: enter an address or a distance`);
      if (address && (address.length < 3 || address.length > 120)) throw badRequest(`Address of ${name}: 3 to 120 characters`);
      if (tripcost.isHome(name)) throw badRequest(`"${name}" is your home: the app uses the home location of Home Assistant`);
      const key = name.toLowerCase();
      if (seen.has(key)) throw badRequest(`"${name}" is in the list twice`);
      seen.add(key);
      return { name, address, ...(kmRaw !== null ? { km: Math.round(kmRaw * 10) / 10 } : {}) };
    });
    const s = settings.load();
    s.places = places;
    settings.save(s);
    for (const x of ST.all.values()) x.planCache = null;
    ST().planCache = null;
    return { ok: true, places };
  },

  // Add trips to the calendar. Without "Allow adding trips to calendar" this
  // only shows what would be added (test mode).
  'POST /api/trips/preview': async (req) => tripsPlan(await readBody(req)),

  'POST /api/trips': async (req) => {
    const plan = await tripsPlan(await readBody(req));
    if (!plan.calendar_writable) {
      throw badRequest(`${plan.calendar} is read only (for example an Apple iCloud calendar): Home Assistant cannot add events to it. Add the trip in the calendar app itself, or choose a calendar that can (Google, Local calendar, CalDAV).`);
    }
    if (!plan.write_allowed) {
      throw badRequest('Test mode: nothing was added. Turn on "Allow adding trips to calendar" in the app\'s Configuration tab to add trips.');
    }
    let created = 0;
    for (const e of plan.events) {
      if (e.duplicate) continue;
      await ha.createCalendarEvent(plan.calendar, toHaData(e, ha.state.timeZone));
      created++;
    }
    // The new trip counts right away (Plan and Looking ahead), for every charger.
    for (const x of ST.all.values()) x.planCache = null;
    ST().planCache = null;
    return { ok: true, created, skipped: plan.events.length - created };
  },

  // Control check: how could the app control the charger? Nothing is sent.
  'GET /api/control/check': async () => {
    const s = settings.load();
    const charger = currentCharger(s);
    ST().controlMethods = null; // always a fresh check
    const r = await currentControlMethods(charger);
    return { control_allowed: options.allow_control, ...r };
  },

  // Departure times.
  // ?vehicle=…: the departures of that car (more cars); else the connected car.
  'GET /api/departures': async (req) => {
    const s = settings.load();
    const tz = ha.state.timeZone;
    const now = Date.now();
    const params = new URL(req.url, 'http://localhost').searchParams;
    const vehicle = vehicleParam(s, params.get('vehicle'));
    // How far ahead Plan looks: 7, 14 or 30 days, as chosen in the browser (#4).
    const ahead = [7, 14, 30].includes(Number(params.get('ahead'))) ? Number(params.get('ahead')) : 7;
    const dep = departuresFor(s, vehicle);
    const states = await ha.call({ type: 'get_states' });
    const { events, error, health } = await calendarEvents(dep, tz, now);
    // You said yes to charging more for a trip: show the higher target here
    // too, the same as Home and the plan (#3).
    const raised = vehicle && rulesFor(s).trip_topup_enabled ? (x) => topup.apply(vehicle.id, x, now) : (x) => x;
    const days = winnersPerDay(collect(dep, { states, events, tz, now, days: ahead, cars: carCtx(s, vehicle), skip: isReturnTrip }), tz)
      .map((d) => ({ ...d, winner: raised(d.winner) }));
    const list = (domain) => states
      .filter((x) => x.entity_id.startsWith(domain + '.'))
      .map((x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id, state: x.state }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      time_zone: tz,
      now,
      ahead_days: ahead,
      vehicle_id: vehicle ? vehicle.id : null,
      own_departures: ownDepartures(vehicle, s),
      cars: cars(s).length > 1 ? cars(s).map((v) => ({ id: v.id, name: v.name, own_departures: ownDepartures(v, s) })) : null,
      departures: dep,
      next: days.length ? days[0].winner : null,
      charge_for: chargefor.current(),
      upcoming: days,
      calendar_error: error,
      calendar_health: health,
      // #25: departures dropped by a later one of a higher source, and
      // all-day events that look like a trip but are not used.
      departure_dropped: droppedView(droppedEarlier(days)),
      calendar_ignored: ignoredEvents(dep, events, tz, now),
      calendar_trips: await (async () => {
        if (vehicle && vehicle.cold_correction && weatherOf(vehicle, states)) await weather.refresh(weatherOf(vehicle, states), states, now);
        // What each trip costs (there and back), from its destination (tripcost.js).
        tripcost.setZones(states);
        const socSt = vehicle && vehicle.soc_entity ? states.find((x) => x.entity_id === vehicle.soc_entity) : null;
        const socNow = socSt ? Number(socSt.state) : NaN;
        // A trip home (#62): marked, with when the car is home (from the trip
        // before it); and when preconditioning starts for a trip with it.
        const pre = vehicle ? precondition.config(vehicle) : null;
        const listed = calendarTrips(dep, events, tz, now, carCtx(s, vehicle));
        const anyTrips = calendarTrips({ ...dep, calendar: { ...dep.calendar, match: 'any' } }, events, tz, now - 2 * 86400000, carCtx(s, vehicle));
        const homeOf = (t) => {
          const from = [...anyTrips].reverse().find((x) => (x.event_start || x.time) < (t.event_start || t.time) && !isReturnTrip(x) && (x.location || tripcost.placeFor(null, x.title).place));
          return homeArrival(t, from);
        };
        return listed.filter((t) => t.time < now + Math.max(14, ahead) * 86400000).map((t) => ({
          ...raised(t),
          cost: !isReturnTrip(t) && (t.location || tripcost.placeFor(null, t.title).place) ? tripcost.tripCost({ location: t.location, title: t.title, vehicle, states, soc: socNow, temp: tripTemp(vehicle, t.time, states, tz, now) }) : null,
          ...(isReturnTrip(t) ? { trip_home: true, home: homeOf(t) } : {}),
          ...(pre && pre.enabled && t.precondition === true ? { precondition_at: t.time - pre.minutes * 60000 } : {}),
        }));
      })(),
      calendar_write_allowed: options.allow_calendar_write === true,
      calendar_writable: calendarWritable(states, dep.calendar.entity),
      ha_language: ha.state.language || 'en',
      trip_language: tripLanguage(dep.calendar.language, ha.state.language),
      options: {
        input_datetime: list('input_datetime'),
        input_number: list('input_number'),
        on_off: [...list('input_boolean'), ...list('binary_sensor')],
        calendar: list('calendar').map((c) => ({ ...c, writable: calendarWritable(states, c.entity_id) })),
      },
    };
  },

  'POST /api/departures': async (req) => {
    const body = await readBody(req);
    const s = settings.load();
    const vehicle = vehicleParam(s, body.vehicle_id);
    const cur = departuresFor(s, vehicle);
    const soc = (v, name) => {
      const n = Number(v);
      if (!(n >= 10 && n <= 100)) throw badRequest(`${name}: battery level must be between 10 and 100 %`);
      return n;
    };
    const time = (v, name) => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || ''))) throw badRequest(`${name}: use a time like 07:00`);
      return v;
    };
    const schedule = {};
    for (const day of DAYS) {
      const d = (body.schedule || {})[day] || {};
      schedule[day] = { enabled: !!d.enabled, time: time(d.time, day), soc: soc(d.soc, day), precondition: d.precondition === true };
    }
    const helper = body.helper || {};
    const cal = body.calendar || {};
    const buffer = Number(cal.buffer_minutes);
    if (!(buffer >= 0 && buffer <= 240)) throw badRequest('Calendar buffer must be between 0 and 240 minutes');
    if (helper.enabled && !String(helper.datetime_entity || '').startsWith('input_datetime.')) throw badRequest('Choose a date/time helper');
    if (cal.enabled && !String(cal.entity || '').startsWith('calendar.')) throw badRequest('Choose a calendar');
    const match = ['target', 'keyword', 'all'].includes(cal.match) ? cal.match : 'target';
    // Words separated by commas (#67): "EV, rit" -> "EV, rit"; at most 10 words.
    const words = (x) => String(x || '').split(',').map((w) => w.trim().slice(0, 40)).filter(Boolean).slice(0, 10).join(', ');
    setDeparturesFor(s, vehicle, {
      ...cur,
      default_soc: soc(body.default_soc, 'Default'),
      schedule_enabled: !!body.schedule_enabled,
      schedule,
      helper: {
        enabled: !!helper.enabled,
        datetime_entity: helper.datetime_entity || null,
        soc_entity: String(helper.soc_entity || '').startsWith('input_number.') ? helper.soc_entity : null,
        precondition: helper.precondition === true,
        precondition_entity: /^(input_boolean|binary_sensor)\.[a-z0-9_]+$/.test(String(helper.precondition_entity || '')) ? helper.precondition_entity : null,
      },
      calendar: {
        enabled: !!cal.enabled,
        entity: cal.entity || null,
        match,
        keyword: words(cal.keyword),
        buffer_minutes: buffer,
        soc: soc(cal.soc, 'Calendar'),
        language: ['auto', 'en', 'nl'].includes(cal.language) ? cal.language : 'auto',
        require_place: cal.require_place === true,
        skip_keyword: words(cal.skip_keyword),
      },
    });
    settings.save(s);
    ST().planCache = null;
    return { ok: true };
  },

  // More cars: a car gets its own departures (starting as a copy of the
  // shared ones), or uses the shared departures again.
  'POST /api/departures/own': async (req) => {
    const body = await readBody(req);
    const s = settings.load();
    const v = cars(s).find((x) => x.id === String(body.vehicle_id || ''));
    if (!v) throw badRequest('That car is not in the app (any more)');
    if (s.multi_car !== true) throw badRequest('Turn on "I have more than one car" first (Settings › Vehicle)');
    if (body.own === true) {
      if (!v.own_departures) v.departures = { ...normalise(s.departures, s.planning), override: null };
      v.own_departures = true;
    } else {
      v.own_departures = false;
    }
    settings.save(s);
    ST().planCache = null;
    return { ok: true, own_departures: v.own_departures };
  },

  // One-off departure. Expires by itself after the departure time.
  'POST /api/departures/override': async (req) => {
    const body = await readBody(req);
    const tz = ha.state.timeZone;
    const time = parseLocal(body.datetime, tz);
    const now = Date.now();
    if (!Number.isFinite(time) || time <= now) throw badRequest('Choose a date and time in the future');
    if (time > now + 7 * 86400000) throw badRequest('Choose a moment within the next 7 days');
    const s = settings.load();
    const vehicle = vehicleParam(s, body.vehicle_id);
    const dep = departuresFor(s, vehicle);
    const n = Number(body.soc);
    if (!(n >= 10 && n <= 100)) throw badRequest('Battery level must be between 10 and 100 %');
    setDeparturesFor(s, vehicle, { ...dep, override: { time, soc: n, precondition: body.precondition === true } });
    settings.save(s);
    ST().planCache = null;
    return { ok: true };
  },

  'DELETE /api/departures/override': async (req) => {
    const s = settings.load();
    const vehicle = vehicleParam(s, new URL(req.url, 'http://localhost').searchParams.get('vehicle'));
    setDeparturesFor(s, vehicle, { ...departuresFor(s, vehicle), override: null });
    settings.save(s);
    ST().planCache = null;
    return { ok: true };
  },
};

// What adding trips would create, with duplicates marked.
async function tripsPlan(body) {
  const s = settings.load();
  const tz = ha.state.timeZone;
  const vehicle = vehicleParam(s, body && body.vehicle_id);
  const dep = departuresFor(s, vehicle);
  const calendar = dep.calendar.entity;
  // Only a calendar the app reads: a trip in another calendar would never count.
  if (!calendar || !dep.calendar.enabled) throw badRequest('Turn on the calendar under Plan › Departures and choose a calendar first: the app only reads trips from that calendar');
  // More cars: the trip says which car ("auto: renault"); "all" = every car.
  const forAll = !body || body.for_all_cars === true;
  const car = cars(s).length > 1 && vehicle && !forAll ? (vehicle.calendar_name || vehicle.name) : null;
  const language = tripLanguage(dep.calendar.language, ha.state.language);
  const events = buildTripEvents({ ...body, car }, tz, Date.now(), language);
  let existing = [];
  try {
    const r = await ha.callAction('calendar', 'get_events', {
      start_date_time: isoLocal(events[0].start - 60000, tz),
      end_date_time: isoLocal(events[events.length - 1].end + 60000, tz),
    }, { entity_id: calendar });
    existing = (r && r[calendar] && r[calendar].events) || [];
  } catch (err) {
    ha.warn('Could not check for duplicate trips:', err.message);
  }
  const writable = calendarWritable(await ha.call({ type: 'get_states' }), calendar);
  return {
    calendar,
    write_allowed: options.allow_calendar_write === true,
    calendar_writable: writable,
    language,
    events: markDuplicates(events, existing, tz),
    time_zone: tz,
  };
}

// Can the app add events to this calendar? Home Assistant's calendar feature
// "create event" (bit 1 of supported_features). Apple iCloud calendars
// (Home Assistant 2026.10+) are read only. Unknown (no attribute): assume yes.
function calendarWritable(states, entityId) {
  const st = entityId ? states.find((x) => x.entity_id === entityId) : null;
  if (!st || !st.attributes || st.attributes.supported_features == null) return true;
  return (Number(st.attributes.supported_features) & 1) === 1;
}

// Calendar events for the next 15 days, when the calendar source is on.
async function calendarEvents(dep, tz, now) {
  if (!dep.calendar.enabled || !dep.calendar.entity) return { events: [], error: null, health: { state: 'off' } };
  const entity = dep.calendar.entity;
  // 30 days ahead for Looking ahead (#4), plus a day.
  const until = now + (AHEAD_MAX_DAYS + 1) * 86400000;
  try {
    const r = await ha.callAction('calendar', 'get_events', {
      start_date_time: isoLocal(now, tz),
      end_date_time: isoLocal(until, tz),
    }, { entity_id: entity });
    const entry = r && r[entity];
    if (!entry || !Array.isArray(entry.events)) throw new Error('Calendar returned no valid event list');
    try { calendarcache.remember(entity, tz, entry.events, now, until); }
    catch (err) { ha.warn('Could not save confirmed calendar events:', err.message); }
    return { events: entry.events, error: null, health: { state: 'fresh', source: entity,
      confirmed_at: now, expires_at: Math.min(now + calendarcache.MAX_AGE_MS, until) } };
  } catch (err) {
    ha.warn('Could not read calendar', entity, '-', err.message);
    return { ...calendarcache.fallback(entity, tz, now), error: err.message };
  }
}

// ---------------------------------------------------------------------------
// Background refresh: recalculate the plan every "refresh_minutes" (set in the
// app's Configuration tab), also when nobody has the page open.
// ---------------------------------------------------------------------------

const computePlan = routes['GET /api/plan'];

// kWh still needed for a "Charge now" goal.
async function boostNeededKwh(b, { soc, capacity, loss, normalNeeded, powerEntity, now, carLimit }) {
  if (b.mode === 'target') return normalNeeded;
  // "On": no goal of its own and no car data (it may be a visitor's car).
  // It ends when the car is unplugged or you stop it.
  if (boost.visitor(b)) return null;
  if (b.mode === 'soc') {
    const goal = carLimit && carLimit.value != null ? Math.min(b.value, carLimit.value) : b.value;
    return energyNeededKwh(soc, goal, capacity, loss);
  }
  if (b.mode === 'kwh') {
    const done = powerEntity && b.started ? await session.energySince(powerEntity, b.started, now) : 0;
    return Math.max(0, b.value - done);
  }
  return null;
}

function boostFromBody(body, cached, starting = false) {
  const mode = String(body.mode || '');
  if (!boost.MODES.includes(mode)) throw badRequest('Choose how long to charge');
  const value = Number(body.value);
  if (mode === 'soc') {
    if (!(value >= 1 && value <= 100)) throw badRequest('Battery level must be between 1 and 100 %');
    if (!Number.isFinite(cached.vehicle && cached.vehicle.soc)) throw badRequest('The battery level is not known; choose an amount in kWh instead');
  }
  if (mode === 'kwh' && !(value >= 0.5 && value <= 200)) throw badRequest('Amount must be between 0.5 and 200 kWh');
  const lim = cached.car_limit;
  if (starting && mode === 'soc' && lim && lim.value != null && value > lim.value && !cached.manages_car_limit) {
    throw badRequest(`Your car stops at ${lim.value}% (${lim.name}). Raise that limit first, or choose ${lim.value}% or less.`);
  }
  if (mode === 'target' && cached.normal_plan.needed_kwh == null) throw badRequest('The plan does not know how much to charge; choose an amount in kWh instead');
  // Quick minimum on Home: Charge now to a level, shown as minimum charging.
  return { mode, value: mode === 'target' || boost.visitor({ mode }) ? null : value, ...(body.minimum === true && mode === 'soc' ? { minimum: true } : {}) };
}

async function freshPlan() {
  if (!ST().planCache || Date.now() - ST().planCache.at > 60000) {
    await refreshAll('on request', { fresh: !ST().planCache });
    if (ST().planCache) return ST().planCache.result;
  }
  if (!ST().planCache) throw new Error('The plan could not be calculated yet; try again in a moment');
  return ST().planCache.result;
}

// What "Charge now" would do, compared with the plan. Nothing is started.
routes['POST /api/boost/preview'] = async (req) => {
  const body = await readBody(req);
  const cached = await freshPlan();
  const b = boostFromBody(body, cached);
  const now = Date.now();
  const v = cached.vehicle || {};
  const lim = cached.car_limit;
  const aboveLimit = b.mode === 'soc' && lim && lim.value != null && b.value > lim.value && !cached.manages_car_limit;
  const kwh = b.mode === 'target' ? cached.normal_plan.needed_kwh
    : b.mode === 'soc' ? energyNeededKwh(v.soc, aboveLimit ? lim.value : b.value, v.capacity_kwh, cached.planning.loss_percent)
      : b.value;
  const powerKw = cached.power ? cached.power.planned_kw : 11;
  const prices = cached.prices;
  const lastEnd = prices.length ? prices[prices.length - 1].end : now;
  const nowPlan = planCharging({ prices, now, deadline: lastEnd, neededKwh: kwh, powerKw, immediate: true });
  const deadline = cached.departure ? cached.departure.time : lastEnd;
  const laterPlan = planCharging({
    prices, now, deadline, neededKwh: kwh, powerKw,
    continuous: cached.planning.continuous !== false,
    minSplitSaving: Number(cached.planning.min_split_saving) || 0,
  });
  const normal = cached.normal_plan;
  const periodsNormal = normal.periods || [];
  const running = periodsNormal.find((x) => x.start <= now && now < x.end) || null;
  const next = periodsNormal.find((x) => x.start > now) || null;
  const soonMinutes = 60;
  const span = (pl) => (pl.blocks.length ? { start: pl.blocks[0].start, end: pl.blocks[pl.blocks.length - 1].end, cost: pl.cost, kwh: pl.planned_kwh, notes: pl.notes } : { notes: pl.notes });
  return {
    goal: b,
    kwh,
    plugged: cached.plugged_now,
    now: span(nowPlan),
    plan: span(laterPlan),
    extra_cost: nowPlan.cost != null && laterPlan.cost != null ? nowPlan.cost - laterPlan.cost : null,
    running: running ? { start: running.start, end: running.end } : null,
    soon: next && next.start - now <= soonMinutes * 60000 ? { start: next.start, end: next.end, avg_price: next.avg_price } : null,
    soon_minutes: soonMinutes,
    car_limit: lim || null,
    above_limit: aboveLimit,
    limit: limitPreview(cached, b.mode === 'soc' ? b.value
      : b.mode === 'kwh' && Number.isFinite(v.soc) && v.capacity_kwh > 0
        ? Math.min(100, Math.ceil(v.soc + (b.value / (1 + (Number(cached.planning.loss_percent) || 0) / 100) / v.capacity_kwh) * 100))
        : null),
    wanted_soc: b.mode === 'soc' ? b.value : null,
    control_allowed: options.allow_control,
    manages_car_limit: !!cached.manages_car_limit,
    departure: cached.departure ? cached.departure.time : null,
  };
};

// Really start or stop the charger with the chosen start/stop method.
// Only when "Allow control" is on; otherwise it is logged as not sent.
async function manualControl(on, reason) {
  const s = settings.load();
  const charger = currentCharger(s);
  if (!charger) throw badRequest('Set up a charger first');
  const rules = rulesFor(s);
  const [methods, states] = await Promise.all([currentControlMethods(charger), ha.call({ type: 'get_states' })]);
  const chosen = chosenMethods(methods, rules);
  const m = chosen && chosen.start_stop;
  const command = controller.startStopCommand(m, on, methods && methods.device_id);
  const actual = controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states });
  const entry = {
    time: Date.now(),
    manual: true,
    plugged: actual.plugged,
    charging: actual.charging,
    status: actual.status,
    power_w: actual.power_w,
    want: on ? 'charge' : 'pause',
    code: on ? 'manual_start' : 'manual_stop',
    reason,
    commands: command ? [{ what: on ? 'start charging' : 'pause charging', service: command.service, data: command.data, target: command.target }] : [],
    agrees: true,
    sent: false,
    control_allowed: options.allow_control,
  };
  if (!command) {
    entry.error = 'No start/stop method chosen in Settings › Charger';
  } else if (!options.allow_control) {
    entry.error = 'Allow control is off, so nothing was sent';
  } else {
    try {
      if (on) {
        const maxInfo = effectiveMaxCurrent(charger, states);
        const livePlan = { ...(ST().planCache ? ST().planCache.result : {}), charger: { max_current: maxInfo.amps } };
        const prepared = await sendCurrentAndPhases(entry, s, methods, rules, livePlan);
        if (!prepared) throw new Error(entry.control_wait || 'Waiting for charger limits');
      }
      await ha.sendControl(command, controller.allowedFor(m));
      entry.sent = true;
      ST().lastManual = { on, at: entry.time };
      await afterSent(on, command, reason);
      // Remember it, so the live control knows the last command sent.
      ST().lastLiveSend = { key: JSON.stringify([command.service, command.data, command.target]), at: entry.time };
    } catch (err) {
      entry.error = err.message;
      await commandFailed(on, err.message);
    }
  }
  controller.logSent(entry);
  if (entry.error) ha.log(`${reason}: not sent (${entry.error})`);
  return { sent: entry.sent, error: entry.error || null, command: entry.commands[0] || null, at: entry.time };
}

routes['POST /api/boost'] = async (req) => {
  const body = await readBody(req);
  const cached = await freshPlan();
  const b = boostFromBody(body, cached, true);
  if (pause.releasedNow()) throw badRequest('Control is handed back to you. Resume control first (Activity › Log › Who controls the devices)');
  const guest = b.mode === 'guest'; // may be chosen before the guest plugs in
  if (!guest && cached.plugged_now === false) throw badRequest('The car is not plugged in');
  const s = settings.load();
  const states = await ha.call({ type: 'get_states' });
  const charger = currentCharger(s);
  if (guest && !charger) throw badRequest('Set up a charger first');
  const view = guest && charger.status_entity ? null : plugView(s, currentVehicle(s), charger);
  const actual = controller.readActual({ vehicle: view, charger, states });
  if (!guest && actual.plugged === false) throw badRequest('The car is not plugged in');
  const wasCharging = actual.charging === true;
  pause.stop('Charge now started');
  boost.start(b);
  // Raise the car's limit first, so the car accepts the charge. Not for "on":
  // the car on the charger may be a visitor's, not your own car.
  if (!boost.visitor(b)) await manageCarLimit(cached, actual, states).catch((err) => ha.warn('Managing the car limit failed:', err.message));
  let send = null;
  if (guest && !wasCharging && (actual.plugged !== true || controller.waitsForCard(actual.status))) {
    // Nothing to send yet: the control step starts the charger when the card is accepted.
    // A command sent or a stop by hand shortly before must not hold that start back.
    ST().lastLiveSend = null;
    ST().lastManual = null;
    ha.log(`Guest charging: waiting for the ${actual.plugged === true ? 'charge card' : 'car'}`);
  } else if (!wasCharging) {
    send = await manualControl(true, guest ? 'Guest charging started by you' : 'Charge now started by you');
  } else {
    send = { sent: false, error: null, note: 'The charger was already charging, so nothing had to be sent', at: Date.now() };
  }
  boost.update({ was_charging: wasCharging, send });
  ST().planCache = null;
  await refreshPlan('charge now started', { fresh: true });
  return { ok: true, send };
};

routes['DELETE /api/boost'] = async () => {
  boost.stop('stopped by you');
  ST().lastManual = null;
  ST().planCache = null;
  await refreshPlan('charge now stopped', { fresh: true });
  const n = ST().lastDryRun;
  const c = n && n.commands[0];
  const send = n && (n.sent || n.error) && c ? { sent: !!n.sent, error: n.error || null, command: c, at: n.sent_at || Date.now() } : null;
  return { ok: true, send, next: n ? { want: n.want, reason: n.reason } : null };
};

// ---------------------------------------------------------------------------
// Pause until (#33): this charger does not charge until a time, until the car
// is unplugged, or until you resume. The pause is sent right away.
// ---------------------------------------------------------------------------

// What the control step decided, for the page after a change.
function lastStepSend() {
  const n = ST().lastDryRun;
  const c = n && n.commands[0];
  const send = n && (n.sent || n.error) && c ? { sent: !!n.sent, error: n.error || null, command: c, at: n.sent_at || Date.now() } : null;
  return { send, next: n ? { want: n.want, reason: n.reason } : null };
}

routes['GET /api/pause'] = async () => {
  const p = pause.releasedNow() ? null : pause.current();
  return { pause: p ? { ...p, text: pauseText(p) } : null, released: !!pause.releasedNow(), control_allowed: options.allow_control, modes: pause.MODES };
};

routes['POST /api/pause'] = async (req) => {
  const body = await readBody(req);
  if (pause.releasedNow()) throw badRequest('Control is handed back to you: the app already sends nothing. Resume control first');
  // The page sends a local time ("2026-11-02T07:00") in Home Assistant's time zone.
  if (body.until === 'time' && body.datetime != null && body.at == null) body.at = parseLocal(body.datetime, ha.state.timeZone);
  const v = pause.validate(body);
  if (v.error) throw badRequest(v.error);
  const s = settings.load();
  const charger = currentCharger(s);
  if (!charger) throw badRequest('Set up a charger first');
  if (v.mode === 'unplug') {
    const states = await ha.call({ type: 'get_states' });
    const actual = controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states });
    if (actual.plugged !== true) throw badRequest('The car is not plugged in, so a pause until it is unplugged would end right away');
  }
  if (boost.current()) boost.stop('paused by you');
  const p = pause.start(v);
  // The pause is sent now, also when you started or stopped by hand a minute ago.
  ST().lastManual = null;
  ST().lastLiveSend = null;
  ST().planCache = null;
  await refreshPlan('paused by you', { fresh: true });
  return { ok: true, pause: { ...p, text: pauseText(p) }, ...lastStepSend() };
};

routes['DELETE /api/pause'] = async () => {
  const prev = pause.stop('resumed by you');
  ST().lastLiveSend = null;
  ST().planCache = null;
  await refreshPlan('pause ended', { fresh: true });
  return { ok: true, was_paused: !!prev, ...lastStepSend() };
};

// ---------------------------------------------------------------------------
// Hand back control (#33): put back what the app changed on the chargers and
// the home battery, then send nothing to them until you resume control.
// Helpers, scripts and automations are never touched; the car's charge limit
// is left as it is.
// ---------------------------------------------------------------------------

// The current the app puts back: the maximum set in Settings › Charger, else
// the lowest maximum read from an entity that is not the one the app set,
// else 16 A.
function restoreAmps(charger, states, ownedEntity) {
  if (charger.max_current > 0) return { amps: charger.max_current, from: 'the maximum in Settings › Charger' };
  const info = effectiveMaxCurrent({ ...charger, max_current: null, max_current_entities: (charger.max_current_entities || []).filter((id) => id !== ownedEntity) }, states);
  if (info.amps != null && info.amps >= 6) return { amps: info.amps, from: info.name || info.source };
  return { amps: 16, from: 'the usual maximum (no maximum is set in Settings › Charger)' };
}

function stateOf(states, id) {
  const st = id && states.find((x) => x.entity_id === id);
  if (!st) return null;
  const unit = st.attributes && st.attributes.unit_of_measurement;
  return `${st.state}${unit ? ` ${unit}` : ''}`;
}

// The list of what a release would do (also used to carry it out).
async function releasePlan() {
  const s = settings.load();
  const states = await ha.call({ type: 'get_states' });
  const items = [];
  const warnings = [];
  const list = chargersList(s);
  for (const charger of list) {
    await scope.run(charger.id, async () => {
      const methods = await currentControlMethods(charger).catch(() => null);
      const chosen = chosenMethods(methods, rulesFor(s, charger));
      const identity = methods && methods.device_id;
      const owned = identity ? controlmemory.charger(identity) : { current: null, phases: null };
      const device = list.length > 1 ? charger.name || charger.id : 'Charger';
      const ss = chosen && chosen.start_stop;
      const actual = controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states });
      items.push({ charger_id: charger.id, device, what: 'Start and stop', entity_id: ss && ss.entity_id || null, now: actual.charging === true ? 'charging' : actual.charging === false ? 'not charging' : 'not known', action: 'leave', text: 'Left as it is now. The app no longer starts or pauses it.' });
      if (boost.current()) items.push({ charger_id: charger.id, device, what: 'Charge now', action: 'end', text: 'Charge now ends.' });
      const p = pause.current();
      if (p) items.push({ charger_id: charger.id, device, what: 'Pause', action: 'end', text: `${pauseText(p)}: this ends. The charger is left as it is now.` });
      if (owned.current) {
        const m = owned.current.method || {};
        const to = restoreAmps(charger, states, m.entity_id);
        items.push({ charger_id: charger.id, device, what: 'Charging current', entity_id: m.entity_id || null, now: stateOf(states, m.entity_id) || `${owned.current.amps} A (set by the app)`, to: `${to.amps} A`, from: to.from, action: 'restore', kind: 'current', amps: to.amps, identity, text: `Set back to ${to.amps} A (${to.from}).` });
      }
      if (owned.phases && (owned.phases.pending || owned.phases.phases !== (charger.phases === 1 ? 1 : 3))) {
        const m = owned.phases.method || {};
        const want = charger.phases === 1 ? 1 : 3;
        const live = actual.charging === true || (Number.isFinite(actual.power_w) && actual.power_w > 100);
        items.push({ charger_id: charger.id, device, what: 'Phases', entity_id: m.entity_id || null, now: stateOf(states, m.entity_id) || `${owned.phases.phases === 1 ? 'one phase' : 'three phases'} (set by the app)`, to: want === 1 ? 'one phase' : 'three phases', action: live ? 'blocked' : 'restore', kind: 'phases', phases: want, identity,
          text: live ? 'Not now: phases are never switched while the car charges. Stop charging first, then hand back control again.' : `Switched back to ${want === 1 ? 'one phase' : 'three phases'}.` });
      } else if (owned.phases) {
        items.push({ charger_id: charger.id, device, what: 'Phases', entity_id: (owned.phases.method || {}).entity_id || null, action: 'forget', kind: 'phases_forget', identity, text: 'Already back at the normal phases; the app forgets its record.' });
      }
    });
  }
  const bcfg = batterySettings(s);
  if (lastBattery) {
    if (!lastBattery.original) {
      items.push({ device: 'Home battery', what: 'Battery settings', action: 'blocked', text: 'This older record has no original settings. Restore the battery in Home Assistant yourself, then confirm under Settings › Battery.' });
    } else {
      let commands = [];
      try { commands = batteryguard.restore((await batteryControl(bcfg)).control, lastBattery.original); } catch (err) { commands = null; items.push({ device: 'Home battery', what: 'Battery settings', action: 'blocked', text: err.message }); }
      if (commands) {
        for (const c of commands) {
          const id = c.target && c.target.entity_id;
          const to = c.data && (c.data.value ?? c.data.option);
          items.push({ device: 'Home battery', what: 'Battery setting', entity_id: id || null, now: stateOf(states, id), to: to != null ? String(to) : c.service, action: options.allow_battery_control === true ? 'restore' : 'blocked', kind: 'battery',
            text: options.allow_battery_control === true ? 'Put back to the value from before the app changed it.' : 'Allow home battery control is off in the Configuration tab, so the app cannot put it back. Turn it on, or restore it in Home Assistant yourself.' });
        }
        if (!commands.length) items.push({ device: 'Home battery', what: 'Battery settings', action: 'forget', kind: 'battery', text: 'Nothing to put back; the app forgets its record.' });
      }
    }
  } else if (bcfg.enabled && bcfg.soc_entity) {
    items.push({ device: 'Home battery', what: 'Battery settings', action: 'leave', text: 'The app has nothing changed right now. It no longer steers the battery.' });
  }
  if (managingCarLimit(s)) items.push({ device: 'Car', what: 'Charge limit', action: 'leave', text: 'Left as it is now. The app no longer changes it.' });
  if (list.length > 1 && !(s.grid && s.grid[0] && s.grid[0].load_balancer)) {
    warnings.push('With more than one charger, the app no longer shares the connection while control is handed back. Make sure the chargers together cannot overload it (a load balancer, or lower limits on the chargers).');
  }
  if (!options.allow_control) warnings.push('Allow control is off: the app sends nothing, so it cannot put anything back. Turn Allow control on in the Configuration tab first.');
  return { items, warnings };
}

routes['GET /api/release'] = async () => {
  const r = pause.releasedNow();
  if (r) return { released: r, items: r.items || [], warnings: [], control_allowed: options.allow_control };
  const plan = await releasePlan();
  return { released: null, ...plan, control_allowed: options.allow_control };
};

// Does the entity now report the value that was sent?
function reported(states, command) {
  const id = command.target && command.target.entity_id;
  if (!id) return null; // an action without an entity: accepted is all we know
  const st = states.find((x) => x.entity_id === id);
  if (!st) return false;
  if (command.service === 'number.set_value') return Math.abs(Number(st.state) - command.data.value) < 1e-6;
  if (command.service === 'select.select_option') return st.state === command.data.option;
  if (command.service === 'switch.turn_on') return st.state === 'on';
  if (command.service === 'switch.turn_off') return st.state === 'off';
  return null;
}

const RELEASE_CONFIRM_MS = Number(process.env.SCP_RELEASE_CONFIRM_MS) || 3000;
let releaseRunning = null;
async function releaseUnlocked() {
  if (!options.allow_control) throw badRequest('Allow control is off: the app sends nothing, so it cannot put anything back. Turn Allow control on in the Configuration tab first');
  const s = settings.load();
  const plan = await releasePlan();
  // First stop the control steps (write-ahead), then wait for one that runs.
  pause.setReleased({ since: Date.now(), done: false, items: plan.items });
  await (siteRunning || Promise.resolve()).catch(() => {});
  for (const c of chargersList(s)) await scope.run(c.id, async () => { await (ST().planRunning || Promise.resolve()).catch(() => {}); });
  const results = [];
  const sent = [];
  for (const item of plan.items) {
    const out = { ...item };
    if (item.action === 'end' && item.what === 'Charge now') scope.run(item.charger_id, () => boost.stop('control handed back'));
    if (item.action === 'end' && item.what === 'Pause') scope.run(item.charger_id, () => pause.stop('control handed back'));
    if (item.action === 'end') out.result = 'done';
    if ((item.kind === 'current' || item.kind === 'phases' || item.kind === 'phases_forget') && item.action !== 'blocked') {
      await scope.run(item.charger_id, async () => {
        const owned = controlmemory.charger(item.identity);
        try {
          if (item.kind === 'phases_forget') {
            controlmemory.setCharger(item.identity, { phases: null });
            out.result = 'done';
            return;
          }
          const field = item.kind === 'current' ? 'current' : 'phases';
          const m = owned[field] && owned[field].method;
          const command = item.kind === 'current' ? controller.currentCommand(m, item.amps, item.identity) : controller.phaseCommand(m, item.phases, item.identity);
          if (!command) throw new Error('The control the app used is no longer available');
          // Keep the record until Home Assistant has accepted the command.
          controlmemory.setCharger(item.identity, { [field]: { ...owned[field], releasing: true } });
          await ha.sendControl(command, controller.allowedFor(m));
          controlmemory.setCharger(item.identity, { [field]: null });
          if (field === 'current') ST().lastCurrent = null; else ST().lastPhases = null;
          sent.push({ item: out, command });
          controller.logSent({ time: Date.now(), live: true, want: 'release', code: 'released', reason: `Control handed back: ${item.what.toLowerCase()} ${item.text.replace(/\.$/, '').toLowerCase()}`, commands: [{ what: command.what, service: command.service, data: command.data, target: command.target }], sent: true, agrees: true });
          out.result = 'sent';
        } catch (err) {
          controlmemory.setCharger(item.identity, { [item.kind === 'current' ? 'current' : 'phases']: owned[item.kind === 'current' ? 'current' : 'phases'] });
          out.result = 'failed';
          out.error = err.message;
          controller.logSent({ time: Date.now(), live: true, want: 'release', code: 'release_failed', reason: `Control handed back: ${item.what.toLowerCase()} not put back`, commands: [], sent: false, error: err.message });
        }
      });
    }
    if (item.kind === 'battery' && item.action === 'blocked') out.result = 'not_done';
    if (item.action === 'blocked' && !out.result) out.result = 'not_done';
    if (item.action === 'leave') out.result = 'left';
    results.push(out);
  }
  // The home battery: its own restore checks that the old values are reported.
  const batteryItems = results.filter((x) => x.kind === 'battery' && x.action !== 'blocked');
  if (batteryItems.length) {
    const ok = await releaseBattery(batterySettings(s));
    for (const x of batteryItems) {
      x.result = ok ? 'confirmed' : 'failed';
      if (!ok) x.error = (lastBattery && lastBattery.error) || 'The battery settings could not be put back; the record is kept';
    }
  }
  // Check that the chargers report what was sent.
  if (sent.length) {
    await new Promise((r) => setTimeout(r, RELEASE_CONFIRM_MS));
    const fresh = await ha.call({ type: 'get_states' });
    for (const { item, command } of sent) {
      const r = reported(fresh, command);
      item.result = r === true ? 'confirmed' : 'sent';
      if (r === false) item.note = 'Home Assistant accepted the command, but the charger does not report the new value yet. Check it in a few minutes.';
      if (r === null) item.note = 'Home Assistant accepted the command; this charger does not report the value back.';
    }
  }
  const failed = results.filter((x) => x.result === 'failed' || x.result === 'not_done').length;
  const rec = pause.setReleased({ since: pause.releasedNow().since, done: true, at: Date.now(), items: results, failed });
  ha.log(`Control handed back to you${failed ? ` (${failed} not put back)` : ''}`);
  for (const c of chargersList(s)) await scope.run(c.id, async () => { ST().planCache = null; ST().lastLiveSend = null; });
  return rec;
}

routes['POST /api/release'] = async (req) => {
  const body = await readBody(req);
  if (body.confirm !== true) throw badRequest('Check the list first, then confirm');
  if (releaseRunning) throw badRequest('Control is already being handed back');
  releaseRunning = releaseUnlocked();
  try { return { ok: true, released: await releaseRunning }; } finally { releaseRunning = null; }
};

// Resume control: the app follows the plan again from the next step.
routes['DELETE /api/release'] = async () => {
  if (releaseRunning) throw badRequest('Wait until handing back control has finished');
  const was = pause.releasedNow();
  pause.setReleased(null);
  if (was) ha.log('Control resumed by you');
  const s = settings.load();
  for (const c of chargersList(s)) await scope.run(c.id, async () => { ST().planCache = null; ST().lastLiveSend = null; });
  await refreshPlan('control resumed', { fresh: true });
  return { ok: true, was_released: !!was, ...lastStepSend() };
};

// For the page: a dropped departure and the departure that won its day (#25).
function droppedView(list) {
  return (list || []).map((x) => ({
    time: x.time, soc: x.soc, source: x.source, title: x.title || null,
    by: { time: x.by.time, soc: x.by.soc, source: x.by.source, title: x.by.title || null },
  }));
}

// ---------------------------------------------------------------------------
// "Ready for": tomorrow or the day after tomorrow
// ---------------------------------------------------------------------------

// Departures per day for the coming days (the winner of each day).
async function departureDays(s, tz, now) {
  const vehicle = currentVehicle(s);
  const dep = departuresFor(s, vehicle);
  const states = await ha.call({ type: 'get_states' });
  const { events } = await calendarEvents(dep, tz, now);
  return { dep, days: winnersPerDay(collect(dep, { states, events, tz, now, days: 3, cars: carCtx(s, vehicle), skip: isReturnTrip }), tz) };
}

function dayStart(tz, offset, now) {
  const p = tzParts(now, tz);
  return localDateTime(tz, p.y, p.m, p.d + offset, 0, 0);
}

routes['GET /api/chargefor'] = async () => {
  const s = settings.load();
  const tz = ha.state.timeZone;
  const now = Date.now();
  const { dep, days } = await departureDays(s, tz, now);
  const rules = rulesFor(s);
  const cached = await freshPlan();
  const hm = (ms) => isoLocal(ms, tz).slice(11, 16);
  const choices = {};
  for (const [key, offset] of [['tomorrow', 1], ['day_after', 2]]) {
    const date = localDate(dayStart(tz, offset, now) + 12 * 3600000, tz);
    const day = days.find((d) => d.day === date);
    const w = day && day.winner;
    // Departures before that day: they only get the minimum.
    const before = days.filter((d) => d.day < date).map((d) => ({ time: d.winner.time, soc: d.winner.soc, source: d.winner.source, title: d.winner.title || null }));
    choices[key] = {
      date,
      time: w ? hm(w.time) : '07:00',
      soc: w ? w.soc : dep.default_soc,
      from: w ? { source: w.source, title: w.title || null } : null,
      before,
    };
  }
  const forecast = !!(s.prices && s.prices.forecast);
  const lastPrice = cached.prices && cached.prices.length ? cached.prices[cached.prices.length - 1].end : null;
  return {
    time_zone: tz,
    active: cached.charge_for || null,
    options: choices,
    min_range: chargefor.MIN_RANGE,
    min_default: Math.min(45, Math.max(20, Number(rules.min_choice) || 30)),
    forecast,
    prices_until: lastPrice,
    soc: cached.vehicle ? cached.vehicle.soc : null,
    limit: limitPreview(cached, null),
    car_limit: cached.car_limit || null,
    manages_car_limit: !!cached.manages_car_limit,
    control_allowed: options.allow_control,
  };
};

routes['POST /api/chargefor/preview'] = async (req) => {
  const c = chargeForFromBody(await readBody(req));
  const cached = await freshPlan();
  return { choice: c, limit: limitPreview(cached, c.soc) };
};

const SOURCE_LABEL = { schedule: 'weekly schedule', helper: 'helper', calendar: 'calendar', override: 'one-off departure' };

function chargeForFromBody(b) {
  const tz = ha.state.timeZone;
  const now = Date.now();
  const offset = b.day === 'tomorrow' ? 1 : b.day === 'day_after' ? 2 : null;
  if (!offset) throw badRequest('Choose tomorrow or the day after tomorrow');
  const m = String(b.time || '').match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!m) throw badRequest('Choose a time like 07:00');
  const p = tzParts(now, tz);
  const until = localDateTime(tz, p.y, p.m, p.d + offset, Number(m[1]), Number(m[2]));
  const soc = Number(b.soc);
  if (!(soc >= 10 && soc <= 100)) throw badRequest('Battery level must be between 10 and 100 %');
  const min = Number(b.min_soc);
  const [lo, hi] = chargefor.MIN_RANGE;
  if (!(min >= lo && min <= hi)) throw badRequest(`Minimum must be between ${lo} and ${hi} %`);
  return { day: b.day, until, soc, min_soc: min };
}

// The answer to "charge more for this trip?" on Home: { token, answer: 'yes' | 'no' }.
routes['POST /api/topup'] = async (req) => {
  const b = await readBody(req);
  if (!['yes', 'no'].includes(b.answer)) throw badRequest('Answer yes or no');
  const r = topup.answer(String(b.token || ''), b.answer === 'yes');
  if (!r) throw badRequest('This question is no longer open');
  for (const x of ST.all.values()) x.planCache = null;
  return { ok: true, state: r.state, soc: r.soc };
};

routes['POST /api/chargefor'] = async (req) => {
  const c = chargeForFromBody(await readBody(req));
  // Remember the departure of that day, if any: when it disappears, the
  // choice ends by itself.
  try {
    const tz = ha.state.timeZone;
    const { days } = await departureDays(settings.load(), tz, Date.now());
    const date = localDate(c.until, tz);
    const day = days.find((d) => d.day === date);
    if (day && day.winner) c.based_on = { date, time: day.winner.time, source: day.winner.source, title: day.winner.title || null };
  } catch (err) {
    ha.warn('Could not read the departures for the ready-for choice:', err.message);
  }
  chargefor.set(c);
  controller.clearLock(); // a new choice: do not finish a period of the old plan
  ST().planCache = null;
  await refreshPlan('ready-for choice set', { fresh: true });
  return { ok: true, active: ST().planCache && ST().planCache.result.charge_for };
};

routes['DELETE /api/chargefor'] = async () => {
  chargefor.clear('back to normal, by you');
  controller.clearLock(); // a new choice: do not finish a period of the old plan
  ST().planCache = null;
  await refreshPlan('ready-for choice ended', { fresh: true });
  return { ok: true };
};

// ---------------------------------------------------------------------------
// Home battery (Settings › Battery)
// ---------------------------------------------------------------------------

const PHASE_NAMES = ['L1', 'L2', 'L3'];
const BATTERY_DEFAULTS = {
  enabled: false,
  platform: null,
  device_id: null,
  name: null,
  soc_entity: null,
  power_entity: null,
  power_sign: 'charge_positive',
  capacity_kwh: 10,
  charge_kw: 3,
  discharge_kw: 3,
  min_pct: 10,
  max_pct: 100,
  efficiency: 0.9,
  wear: 0.03,
  arbitrage: true,
  ev_discharge: 'never', // 'never' | 'solar_only' | 'always' | 'range'
  ev_from_pct: 80, // range: the battery starts charging the car from this level
  ev_to_pct: 40, // range: and stops at this level (kept for the house)
  solar_priority: 'smart',
  phases: 3, // 1 or 3: how the battery is connected (#29)
  phase: null, // one phase: 'L1' | 'L2' | 'L3', or null when not known
  saved: null, // values to put back (Tesla backup reserve, Sessy strategy)
};

function batterySettings(s) {
  return { ...BATTERY_DEFAULTS, ...(s.battery || {}) };
}

async function batteryControl(bcfg) {
  const { entities, states } = await loadRegistries();
  const values = lastBattery && lastBattery.identity === bcfg.soc_entity && lastBattery.original
    ? Object.fromEntries(Object.entries(lastBattery.original).map(([id, item]) => [id, item.value])) : {};
  return { control: battery.controlFor(bcfg, entities, states, { values }), states };
}

function socNow(bcfg, states) {
  return batteryguard.reading(bcfg, states).soc;
}

// The battery plan from the price blocks, the expected sun, the house and the car.
async function batteryPlanFor(s, bcfg, { prices, activePlan, houseLoad, tz, states, sol, evBlocks: siteBlocks }) {
  const soc = socNow(bcfg, states);
  if (soc == null) return { enabled: true, error: `Battery level ${bcfg.soc_entity} not readable` };
  const { control } = await batteryControl(bcfg);
  const baseW = sol ? Number(sol.house_base_w) || 400 : 400;
  const typeOf = (p) => (p.forecast && s.prices && s.prices.forecast ? s.prices.forecast.price_type || s.prices.price_type : s.prices && s.prices.price_type);
  const now = Date.now();
  const evBlocks = siteBlocks || chargersList(s).flatMap((c) => c.id === scope.id()
    ? (activePlan && activePlan.blocks || [])
    : scope.run(c.id, () => ST().planCache && ST().planCache.result.plan.blocks || []));
  const blocks = prices.filter((p) => p.end > now).map((p) => {
    const h = (p.end - Math.max(p.start, now)) / 3600000;
    const evKwh = evBlocks.filter((b) => b.start < p.end && b.end > p.start).reduce((a, b) => {
        const overlap = Math.max(0, Math.min(b.end, p.end) - Math.max(b.start, p.start, now));
        return a + Math.max(0, b.kwh - (b.solar_kwh || 0)) * overlap / Math.max(1, b.end - b.start);
      }, 0);
    return {
      start: Math.max(p.start, now),
      end: p.end,
      buy: Number.isFinite(p.expected) ? p.expected : p.total,
      sell: sol ? solar.feedInValue(p.price, typeOf(p), sol.feed_in) : 0,
      house_kw: (houseLoad && houseLoad.available ? houseLoad.profile[tzParts(p.start, tz).h] || 0 : baseW) / 1000,
      pv_kw: Number.isFinite(p.pv_kw) ? p.pv_kw : 0,
      ev_kw: h > 0 ? evKwh / h : 0,
    };
  });
  const actions = control.available ? control.supported.filter((a) => a !== 'discharge') : ['auto'];
  const plan = planBattery(blocks, {
    ...bcfg,
    soc_pct: soc,
    ev_range_active: evRange.active || (Number.isFinite(soc) && soc >= bcfg.ev_from_pct),
    actions: bcfg.arbitrage ? actions : actions.filter((a) => a !== 'charge'),
  });
  return {
    enabled: true,
    ev_plan_count: chargersList(s).length,
    ev_planned_kwh: evBlocks.reduce((sum, b) => sum + Math.max(0, b.kwh - (b.solar_kwh || 0)), 0),
    name: bcfg.name,
    soc,
    power_kw: bcfg.power_entity ? battery.powerKw(bcfg, states) : null,
    control: control.available ? { supported: control.supported, note: control.note || null } : { supported: [], note: control.note || null, reason: control.reason },
    control_allowed: options.allow_control === true && options.allow_battery_control === true,
    actions: plan.actions,
    saving: plan.saving,
    notes: plan.notes,
    ev_discharge: bcfg.ev_discharge,
    ev_from_pct: bcfg.ev_from_pct,
    ev_to_pct: bcfg.ev_to_pct,
    ev_range_active: evRange.active,
    solar_kwh: batteryLedger.solar_kwh,
  };
}

// Where the energy in the battery came from (for "only stored solar into the car").
const batteryLedger = { solar_kwh: 0, grid_kwh: 0, at: null };
function updateLedger(bcfg, states, gridW) {
  const now = Date.now();
  const kw = battery.powerKw(bcfg, states);
  const dt = batteryLedger.at ? Math.min(10 * 60000, now - batteryLedger.at) / 3600000 : 0;
  batteryLedger.at = now;
  if (kw == null || !(dt > 0)) return;
  if (kw > 0.05) {
    const fromGrid = Number.isFinite(gridW) ? Math.min(kw, Math.max(0, gridW / 1000)) : kw; // Unknown origin is not confirmed solar.
    batteryLedger.grid_kwh += fromGrid * dt;
    batteryLedger.solar_kwh += (kw - fromGrid) * dt;
  } else if (kw < -0.05) {
    const total = batteryLedger.solar_kwh + batteryLedger.grid_kwh;
    const out = -kw * dt;
    if (total > 0) {
      batteryLedger.solar_kwh = Math.max(0, batteryLedger.solar_kwh - out * (batteryLedger.solar_kwh / total));
      batteryLedger.grid_kwh = Math.max(0, batteryLedger.grid_kwh - out * (batteryLedger.grid_kwh / total));
    }
  }
  const cap = Number(bcfg.capacity_kwh) || 0;
  const soc = socNow(bcfg, states);
  // Never more than what is in the battery.
  if (cap > 0 && soc != null) {
    const inside = Math.max(0, (soc / 100) * cap);
    const sum = batteryLedger.solar_kwh + batteryLedger.grid_kwh;
    if (sum > inside && sum > 0) {
      batteryLedger.solar_kwh *= inside / sum;
      batteryLedger.grid_kwh *= inside / sum;
    }
  }
}

// What the battery should do now: the plan, then the car.
// "Between two levels": on from the start level, off at the stop level, and
// only on again at the start level (no switching back and forth in between).
const evRange = { active: false };
function updateEvRange(bcfg, soc) {
  if (bcfg.ev_discharge !== 'range' || !Number.isFinite(soc)) { evRange.active = false; return; }
  if (soc >= bcfg.ev_from_pct) evRange.active = true;
  if (soc <= bcfg.ev_to_pct) evRange.active = false;
}

function batteryWanted(bcfg, planResult, entry, soc = null, forcedAction = null) {
  const b = planResult && planResult.battery;
  const now = Date.now();
  const blk = b && b.actions ? b.actions.find((a) => a.start <= now && now < a.end) : null;
  let action = forcedAction || (blk ? blk.action : 'auto');
  let reason = blk ? `Battery plan: ${action.replace('_', ' ')}` : 'No battery plan: normal mode';
  const entries = (Array.isArray(entry) ? entry : entry ? [entry] : []);
  const charging = entries.filter((e) => e.plugged !== false && (
    e.charging === true || e.power_w > 100 || (!(e.solar_equalizer && e.code === 'solar') && e.want === 'charge')));
  const evCharging = charging.length > 0;
  if (evCharging && charging.some((e) => e.code === 'solar') && bcfg.solar_priority === 'smart' && ['auto', 'no_discharge'].includes(action)) {
    action = 'hold';
    reason = 'The car is charging on solar: the battery waits, so the sun goes to the car';
  } else if (evCharging && ['auto', 'discharge'].includes(action)) {
    if (bcfg.ev_discharge === 'never') { action = 'no_discharge'; reason = 'The car is charging: the battery does not discharge into it'; }
    if (bcfg.ev_discharge === 'solar_only' && batteryLedger.solar_kwh < 0.3) { action = 'no_discharge'; reason = 'The car is charging and the battery holds no stored solar power: no discharging into the car'; }
    if (bcfg.ev_discharge === 'range' && !evRange.active) {
      action = 'no_discharge';
      reason = Number.isFinite(soc) && soc <= bcfg.ev_to_pct
        ? `The car is charging; the battery is at ${Math.round(soc)} %, the stop level for the car is ${bcfg.ev_to_pct} %: no discharging into the car`
        : `The car is charging; the battery charges the car only from ${bcfg.ev_from_pct} %: no discharging into it`;
    } else if (bcfg.ev_discharge === 'range') {
      reason = `The car is charging; the battery may charge it until it is at ${bcfg.ev_to_pct} %`;
    }
  }
  return { action, reason };
}

let lastBattery = controlmemory.battery();
let batteryRunning = Promise.resolve();
let lastBatteryInfo = null;
function batteryLock(fn) {
  const run = batteryRunning.catch(() => {}).then(fn);
  batteryRunning = run.catch(() => {});
  return run;
}
function setLastBattery(value, bcfg) {
  lastBattery = value ? { ...value, identity: bcfg.soc_entity } : null;
  controlmemory.setBattery(lastBattery);
}
function batteryEntries(s, supplied, states) {
  const list = Array.isArray(supplied) ? supplied : supplied ? [{ ...supplied, charger_id: scope.id() }] : [];
  return chargersList(s).map((charger) => scope.run(charger.id, () => {
    const previous = list.find((e) => e.charger_id === charger.id) || ST().lastDryRun || {};
    const actual = controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states });
    return { ...previous, ...actual, charger_id: charger.id };
  }));
}
function matchesBatteryWrites(commands, states) {
  return commands.every((c) => {
    const id = c.target && c.target.entity_id;
    if (!id || c.service === 'button.press') return true;
    const st = states.find((s) => s.entity_id === id);
    if (!st) return false;
    if (c.service === 'number.set_value') return String(st.state).trim() !== '' && Math.abs(Number(st.state) - c.data.value) < 1e-6;
    if (c.service === 'select.select_option') return st.state === c.data.option;
    if (c.service === 'switch.turn_on') return st.state === 'on';
    if (c.service === 'switch.turn_off') return st.state === 'off';
    return true;
  });
}
async function releaseBatteryUnlocked(bcfg) {
  if (!lastBattery) return true;
  if (lastBattery.identity !== bcfg.soc_entity) throw new Error('Recovery belongs to another battery; its settings must be released first');
  try {
    const { control, states } = await batteryControl(bcfg);
    if (!control.available) throw new Error('The previous battery controls are unavailable; recovery was kept');
    const commands = batteryguard.restore(control, lastBattery.original);
    setLastBattery({ ...lastBattery, restoring: true, failed: true, at: Date.now() }, bcfg);
    for (const command of commands) await ha.sendBattery(command, battery.allowedFor(control));
    const fresh = await ha.call({ type: 'get_states' });
    if (!matchesBatteryWrites(commands, fresh)) throw new Error('Waiting for the original battery settings to be reported; recovery was kept');
    controller.logSent({ time: Date.now(), live: true, want: 'battery', code: 'battery_restored',
      reason: 'Original battery settings restored', commands, sent: true, agrees: true });
    setLastBattery(null, bcfg);
    return true;
  } catch (err) {
    setLastBattery({ ...lastBattery, restoring: true, failed: true, error: err.message, at: Date.now() }, bcfg);
    ha.warn('Restoring the battery failed:', err.message);
    return false;
  }
}
function releaseBattery(bcfg) { return batteryLock(() => releaseBatteryUnlocked(bcfg)); }
async function executeBattery(bcfg, control, states, commands, action, reason, keepAuto, manual) {
  const original = batteryguard.capture(commands, states, lastBattery && lastBattery.original || {});
  const signature = JSON.stringify(commands);
  const refresh = (control.refresh_minutes || 15) * 60000;
  if (lastBattery && !lastBattery.failed && lastBattery.signature === signature
    && Date.now() - lastBattery.at < refresh && matchesBatteryWrites(commands, states)) return { sent: false, action };
  // Write-ahead journal includes the complete snapshot before any command.
  setLastBattery({ original, action, signature, at: Date.now(), failed: true, manual }, bcfg);
  const line = { time: Date.now(), live: true, manual, want: 'battery', code: `battery_${action}`, reason, commands: [], sent: false };
  try {
    for (const command of commands) {
      await ha.sendBattery(command, battery.allowedFor(control));
      line.commands.push({ what: `battery: ${action}`, ...command });
    }
    const fresh = await ha.call({ type: 'get_states' });
    if (action === 'auto' && !keepAuto && !matchesBatteryWrites(commands, fresh)) throw new Error('Waiting for original battery settings to be reported');
    line.sent = true;
    setLastBattery(action === 'auto' && !keepAuto ? null : { original, action, signature, at: Date.now(), manual }, bcfg);
  } catch (err) {
    line.error = err.message;
    setLastBattery({ original, action, signature, failed: true, at: Date.now(), manual,
      ...(action === 'auto' && !keepAuto ? { restoring: true } : {}), error: err.message }, bcfg);
    await notifier.notify('battery_failed', 'Home battery command failed', err.message, { key: 'battery', minGapMs: 60 * 60000 });
  }
  controller.logSent(line);
  return { sent: line.sent, action, error: line.error || null, commands: line.commands };
}
async function batteryStepUnlocked(s, planResult, entry, states, forcedAction = null, site = null) {
  const cfg = batterySettings(s);
  if (!cfg.soc_entity) return null;
  const live = options.allow_control === true && options.allow_battery_control === true;
  if (lastBattery && lastBattery.identity !== cfg.soc_entity) return { live, action: 'none', error: 'Unreleased settings belong to another battery' };
  const { control, states: fresh } = await batteryControl(cfg);
  const soc = socNow(cfg, fresh);
  const entries = batteryEntries(s, entry, fresh);
  updateLedger(cfg, fresh, solar.gridNetW(s.grid[0] || null, fresh, s.solar && s.solar.grid_sign));
  updateEvRange(cfg, soc);
  let want = cfg.enabled || forcedAction ? batteryWanted(cfg, planResult, entries, soc, forcedAction) : { action: 'auto', reason: 'Battery planning is off' };
  const info = { ...want, live, sent: false, ev_chargers: entries.filter((e) => e.charging === true || e.power_w > 100 || e.want === 'charge').length };
  if (!live) return info;
  // Control handed back (#33): the battery is left as it is.
  if (pause.releasedNow()) return { ...info, action: 'none', released: true, reason: 'Control is handed back to you: the app sends nothing to the battery' };
  if (!control.available) return { ...info, error: control.note || 'Battery control is unavailable' };
  if ((!cfg.enabled && !forcedAction) || forcedAction === 'auto' || (lastBattery && lastBattery.restoring)) {
    const owned = !!lastBattery;
    const ok = await releaseBatteryUnlocked(cfg);
    return { ...info, action: 'auto', sent: owned && ok, ...(ok ? {} : { error: lastBattery && lastBattery.error || 'Battery recovery failed' }) };
  }
  let guarded = batteryguard.constrain(want, cfg, control, fresh);
  // More chargers: grid charging only with what the chargers leave (#29).
  if (guarded.action === 'charge' && !forcedAction && site && site.fits === false) {
    guarded = { ...guarded, action: 'hold', code: 'battery_capacity', blocked: true, reason: site.reason || 'Not enough connection capacity for grid charging' };
  }
  if (guarded.action === 'release') {
    const restored = await releaseBatteryUnlocked(cfg);
    return { ...info, code: guarded.code, blocked: true, error: guarded.reason + (restored ? '' : '; recovery is pending'), reason: guarded.reason };
  }
  if (lastBattery && !lastBattery.original) return { ...info, blocked: true, error: 'This older control record has no original settings. Turn battery planning off, restore the battery in Home Assistant, then confirm manual recovery.' };
  const c = battery.commandsFor(control, guarded.action, guarded.action === 'discharge' ? cfg.discharge_kw : cfg.charge_kw, soc);
  if (!c) return { ...info, blocked: true, error: `${guarded.action} is not possible with this battery` };
  const bounds = batteryguard.nativeLimits(control, cfg, fresh, lastBattery && lastBattery.original || {});
  let commands = c.action === 'auto' ? lastBattery ? batteryguard.restore(control, lastBattery.original) : [] : c.commands;
  commands = batteryguard.merge(commands, bounds, control);
  const blocked = !!guarded.blocked || !!forcedAction && want.action !== forcedAction;
  if (!commands.length && !lastBattery) return { ...info, ...guarded, blocked, sent: false };
  const result = await executeBattery(cfg, control, fresh, commands, c.action, guarded.reason, bounds.length > 0, !!forcedAction);
  return { ...info, ...guarded, ...result, blocked };
}
function batteryStep(s, planResult, entry, states, site = null) {
  return batteryLock(async () => {
    try { lastBatteryInfo = await batteryStepUnlocked(s, planResult, entry, states, null, site); }
    catch (err) { lastBatteryInfo = { action: 'none', blocked: true, sent: false, error: err.message, live: options.allow_control === true && options.allow_battery_control === true }; }
    return lastBatteryInfo;
  });
}

routes['GET /api/battery'] = async () => {
  const s = settings.load();
  const cfg = batterySettings(s);
  const { entities, devices, states } = await loadRegistries();
  const candidates = battery.detectBatteries(entities, devices, states).map((c) => {
    const ctl = battery.controlFor(c, entities, states, null);
    const cap = c.capacity_entity ? states.find((x) => x.entity_id === c.capacity_entity) : null;
    let capKwh = cap ? Number(cap.state) : null;
    if (cap && cap.attributes && cap.attributes.unit_of_measurement === 'Wh' && Number.isFinite(capKwh)) capKwh /= 1000;
    return {
      ...c,
      soc: socNow(c, states),
      power_kw: c.power_entity ? battery.powerKw(c, states) : null,
      capacity_kwh: Number.isFinite(capKwh) && capKwh > 0 ? capKwh : null,
      control: ctl.available ? { supported: ctl.supported, note: ctl.note || null, protects_car: ctl.supported.includes('no_discharge') || ctl.supported.includes('hold') } : { supported: [], note: ctl.note || null, reason: ctl.reason, protects_car: false },
    };
  });
  const cur = cfg.soc_entity ? { soc: socNow(cfg, states), power_kw: cfg.power_entity ? battery.powerKw(cfg, states) : null } : null;
  return {
    settings: cfg,
    candidates,
    now: cur,
    brands: Object.entries(battery.BRANDS).map(([k, v]) => ({ platform: k, name: v.name, integration: v.integration, read_only: !!battery.READ_ONLY_REASON[k] || !battery.ADAPTERS[k] })),
    control_allowed: options.allow_control === true,
    battery_control_allowed: options.allow_battery_control === true,
    ledger: { ...batteryLedger },
    last: lastBattery,
    recovery: { pending: !!lastBattery, legacy: !!lastBattery && !lastBattery.original },
    status: lastBatteryInfo,
  };
};

routes['POST /api/battery'] = async (req) => {
  const b = await readBody(req);
  const num = (v, name, min, max) => {
    const n = Number(v);
    if (!(n >= min && n <= max)) throw badRequest(`${name} must be between ${min} and ${max}`);
    return n;
  };
  return batteryLock(async () => {
  const s = settings.load();
  const prev = batterySettings(s);
  const cfg = {
    ...prev,
    enabled: b.enabled === true,
    capacity_kwh: num(b.capacity_kwh, 'Capacity', 0.5, 200),
    charge_kw: num(b.charge_kw, 'Charging power', 0.1, 50),
    discharge_kw: num(b.discharge_kw, 'Discharging power', 0.1, 50),
    min_pct: num(b.min_pct, 'Minimum level', 0, 90),
    max_pct: num(b.max_pct, 'Maximum level', 50, 100),
    efficiency: num(b.efficiency, 'Round-trip efficiency', 0.5, 1),
    wear: num(b.wear, 'Wear', 0, 0.5),
    arbitrage: b.arbitrage !== false,
    ev_discharge: ['never', 'solar_only', 'always', 'range'].includes(b.ev_discharge) ? b.ev_discharge : 'never',
    ev_from_pct: b.ev_from_pct === undefined ? prev.ev_from_pct : num(b.ev_from_pct, 'Start level for the car', 1, 100),
    ev_to_pct: b.ev_to_pct === undefined ? prev.ev_to_pct : num(b.ev_to_pct, 'Stop level for the car', 0, 99),
    solar_priority: b.solar_priority === 'battery' ? 'battery' : b.solar_priority === 'car' ? 'car' : 'smart',
    power_sign: b.power_sign === 'discharge_positive' ? 'discharge_positive' : 'charge_positive',
    // How the battery is connected, for sharing the connection with more chargers (#29).
    phases: b.phases === undefined ? prev.phases : Number(b.phases) === 1 ? 1 : 3,
    phase: b.phase === undefined ? prev.phase : PHASE_NAMES.includes(b.phase) ? b.phase : null,
  };
  if (cfg.min_pct >= cfg.max_pct) throw badRequest('The minimum level must be below the maximum level');
  if (cfg.ev_discharge === 'range') {
    if (cfg.ev_to_pct >= cfg.ev_from_pct) throw badRequest('The stop level for the car must be below the start level');
    if (cfg.ev_to_pct < cfg.min_pct) throw badRequest(`The stop level for the car cannot be below the battery's minimum (${cfg.min_pct} %)`);
    if (cfg.ev_from_pct > cfg.max_pct) throw badRequest(`The start level for the car cannot be above the battery's maximum (${cfg.max_pct} %)`);
  }
  if (b.platform !== undefined || b.soc_entity !== undefined) {
    // SAFETY: the battery must be one that the app detected itself.
    const { entities, devices, states } = await loadRegistries();
    const found = battery.detectBatteries(entities, devices, states).find((c) => c.soc_entity === b.soc_entity && c.platform === b.platform);
    if (b.soc_entity && !found) throw badRequest('That battery was not found in Home Assistant');
    if (found) Object.assign(cfg, { platform: found.platform, device_id: found.device_id, name: found.name, soc_entity: found.soc_entity, power_entity: found.power_entity });
    if (!b.soc_entity) Object.assign(cfg, { platform: null, device_id: null, name: null, soc_entity: null, power_entity: null, enabled: false });
    if (cfg.soc_entity !== prev.soc_entity) {
      // Another battery: the old one back to its own mode, start afresh.
      if (await releaseBatteryUnlocked(prev) === false) throw badRequest('The previous battery could not be released. Check it before choosing another battery.');
      cfg.saved = null;
      batteryLedger.solar_kwh = 0;
      batteryLedger.grid_kwh = 0;
      batteryLedger.at = null;
    }
  }
  if (cfg.enabled && !cfg.soc_entity) throw badRequest('Choose a battery first');
  s.battery = cfg;
  settings.save(s);
  ST().planCache = null;
  ha.log(`Battery settings saved (${cfg.enabled ? 'on' : 'off'})`);
  return { ok: true, settings: cfg };
  });
};

// Clear only a legacy record after an explicit acknowledgement of manual recovery.
// This endpoint never sends a device command.
routes['POST /api/battery/recovery'] = async (req) => {
  const b = await readBody(req);
  return batteryLock(async () => {
    const cfg = batterySettings(settings.load());
    if (b.action !== 'confirm_manual_restore' || !lastBattery || lastBattery.original || lastBattery.identity !== cfg.soc_entity) throw badRequest('No matching legacy recovery record');
    if (cfg.enabled && options.allow_control && options.allow_battery_control) throw badRequest('Turn battery planning off before confirming manual recovery');
    setLastBattery(null, cfg);
    return { ok: true };
  });
};

// Diagnostics: one battery action by hand, to check that the commands work.
routes['POST /api/battery/test'] = async (req) => {
  const b = await readBody(req);
  if (!['auto', 'hold', 'no_discharge', 'charge', 'discharge'].includes(b.action)) throw badRequest('Choose a supported battery action');
  return batteryLock(async () => {
    if (!options.allow_control || !options.allow_battery_control) throw badRequest('Allow control and Allow home battery control must both be on');
    const s = settings.load(), cfg = batterySettings(s);
    if (!cfg.soc_entity) throw badRequest('Choose a battery first');
    const r = await batteryStepUnlocked(s, ST().planCache && ST().planCache.result, null, [], b.action);
    lastBatteryInfo = r;
    if (r.error || r.blocked) throw badRequest(r.error || r.reason);
    return { ok: true, action: r.action, sent: (r.commands || []).map((c) => `${c.service} ${JSON.stringify(c.data || {})}`) };
  });
};

// ---------------------------------------------------------------------------
// Solar (Settings › Solar) and the charging mode (Home)
// ---------------------------------------------------------------------------

const SOLAR_DEFAULTS = {
  enabled: false,
  forecast: 'energy', // 'energy' | 'sensor' | 'none'
  forecast_entity: null,
  forecast_factor: 0.8,
  house_base_w: 400,
  pv_entity: null,
  grid_sign: 'import_positive',
  start_delay_min: 5,
  stop_delay_min: 5,
  grid_allow_w: 0,
  max_soc: 90,
  current_control: true,
  phase_switching: false,
  phase_method_id: null,
  feed_in: { mode: 'market', fee: 0.02, fixed: 0.05, vat_percent: 0 },
  solar_control: 'app', // 'app' | 'equalizer' (Easee Equalizer surplus charging)
  equalizer: null, // { device_id, switch_entity, name } when solar_control is 'equalizer'
};

function solarSettings(s) {
  const x = s.solar || {};
  return { ...SOLAR_DEFAULTS, ...x, feed_in: { ...SOLAR_DEFAULTS.feed_in, ...(x.feed_in || {}) } };
}

routes['GET /api/solar'] = async () => {
  const s = settings.load();
  const cfg = solarSettings(s);
  const { entities, devices: devicesList, states } = await loadRegistries();
  const charger = currentCharger(s);
  const methods = charger ? await currentControlMethods(charger).catch(() => null) : null;
  const rules = rulesFor(s);
  const chosen = chosenMethods(methods, rules);
  const prefs = await solar.energyPrefs();
  let fc = null;
  try {
    const f = await solar.forecast({ ...cfg, forecast: cfg.forecast === 'none' ? 'energy' : cfg.forecast }, states);
    const tz = ha.state.timeZone;
    const day = (offset) => {
      const a = dayStart(tz, offset, Date.now());
      const b = dayStart(tz, offset + 1, Date.now());
      let wh = 0;
      for (const [t, v] of f.hours) if (t >= a && t < b) wh += v;
      return wh / 1000;
    };
    fc = { source: f.source, entries: f.entries, hours: f.hours.size, today_kwh: day(0), tomorrow_kwh: day(1) };
  } catch (err) {
    fc = { error: err.message };
  }
  const grid = s.grid[0] || null;
  const pv = solar.detectPvSensors(entities, states);
  const pvNow = cfg.pv_entity ? solar.powerW(states.find((x) => x.entity_id === cfg.pv_entity)) : null;
  const sensorCandidates = states
    .filter((x) => x.entity_id.startsWith('sensor.') && solar.sensorForecast(x).hours.size > 0)
    .map((x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id }));
  return {
    settings: cfg,
    mode: chargeMode.current(cfg.enabled),
    energy: prefs,
    forecast: fc,
    forecast_sensors: sensorCandidates,
    pv_sensors: pv.slice(0, 8),
    pv_now_w: pvNow,
    grid: grid ? { name: grid.name, net_w: solar.gridNetW(grid, states, cfg.grid_sign) } : null,
    price_type: s.prices ? s.prices.price_type : null,
    current_method: chosen && chosen.current ? { id: chosen.current.id, label: chosen.current.label } : null,
    phase_methods: methods && methods.available ? (methods.phase || []).map((m) => ({ id: m.id, label: m.label, type: m.type })) : [],
    equalizer: charger && methods && methods.available && (methods.domains || []).includes('easee') ? equalizer.detectEqualizer(entities, states, devicesList) : null,
    control_allowed: options.allow_control,
    now: ST().lastDryRun && ST().lastDryRun.solar_now ? ST().lastDryRun.solar_now : null,
  };
};

routes['POST /api/solar'] = async (req) => {
  const b = await readBody(req);
  const num = (v, name, min, max) => {
    const n = Number(v);
    if (!(n >= min && n <= max)) throw badRequest(`${name} must be between ${min} and ${max}`);
    return n;
  };
  const f = b.feed_in || {};
  const cfg = {
    enabled: b.enabled === true,
    forecast: ['energy', 'sensor', 'none'].includes(b.forecast) ? b.forecast : 'energy',
    forecast_entity: null,
    forecast_factor: num(b.forecast_factor ?? 0.8, 'Forecast factor', 0.3, 1.2),
    house_base_w: num(b.house_base_w ?? 400, 'House use', 0, 10000),
    pv_entity: null,
    grid_sign: b.grid_sign === 'export_positive' ? 'export_positive' : 'import_positive',
    start_delay_min: num(b.start_delay_min ?? 5, 'Start delay', 0, 30),
    stop_delay_min: num(b.stop_delay_min ?? 5, 'Stop delay', 0, 30),
    grid_allow_w: num(b.grid_allow_w ?? 0, 'Allowed grid power', 0, 5000),
    max_soc: num(b.max_soc ?? 90, 'Solar charging up to', 50, 100),
    current_control: b.current_control !== false,
    phase_switching: b.phase_switching === true,
    phase_method_id: b.phase_method_id ? String(b.phase_method_id).slice(0, 200) : null,
    feed_in: {
      mode: f.mode === 'fixed' ? 'fixed' : 'market',
      fee: num(f.fee ?? 0.02, 'Feed-in costs', -1, 1),
      fixed: num(f.fixed ?? 0.05, 'Fixed feed-in compensation', -1, 1),
      vat_percent: num(f.vat_percent ?? 0, 'VAT on feed-in', 0, 50),
    },
  };
  if (cfg.forecast === 'sensor') {
    if (!/^sensor\.[a-z0-9_]+$/.test(String(b.forecast_entity || ''))) throw badRequest('Choose a forecast sensor');
    cfg.forecast_entity = b.forecast_entity;
  }
  if (b.pv_entity) {
    if (!/^sensor\.[a-z0-9_]+$/.test(String(b.pv_entity))) throw badRequest('Invalid solar power sensor');
    cfg.pv_entity = b.pv_entity;
  }
  const s = settings.load();
  if (cfg.enabled && !(s.grid && s.grid[0])) throw badRequest('Set up the grid meter first (Settings › Grid): the app sees the solar surplus there');
  cfg.solar_control = 'app';
  cfg.equalizer = null;
  if (b.solar_control === 'equalizer') {
    // SAFETY: only an Equalizer that Home Assistant's registry shows, next to an Easee charger.
    const charger = currentCharger(s);
    const methods = charger ? await currentControlMethods(charger).catch(() => null) : null;
    if (!(methods && methods.available && (methods.domains || []).includes('easee'))) throw badRequest('Solar charging by the Equalizer needs an Easee charger (Settings › Charger)');
    const { entities, devices, states } = await loadRegistries();
    const eq = equalizer.detectEqualizer(entities, states, devices);
    if (!eq) throw badRequest('No Easee Equalizer with surplus charging found in Home Assistant');
    cfg.solar_control = 'equalizer';
    cfg.equalizer = { device_id: eq.device_id, switch_entity: eq.switch_entity, name: eq.name };
  }
  s.solar = cfg;
  settings.save(s);
  solarFcCache = null;
  ST().planCache = null;
  ha.log(`Solar settings saved (${cfg.enabled ? 'on' : 'off'})`);
  return { ok: true, settings: cfg };
};

routes['GET /api/chargemode'] = async () => {
  const s = settings.load();
  const cfg = solarSettings(s);
  return { mode: chargeMode.current(cfg.enabled), solar_enabled: cfg.enabled, modes: chargeMode.MODES };
};

routes['POST /api/chargemode'] = async (req) => {
  const b = await readBody(req);
  const s = settings.load();
  if (!solarSettings(s).enabled && b.mode !== 'plan') throw badRequest('Set up solar first (Settings › Solar)');
  if (!chargeMode.MODES.includes(b.mode)) throw badRequest('Choose a charging mode');
  chargeMode.set(b.mode);
  controller.clearLock();
  ST().planCache = null;
  await refreshPlan('charging mode changed', { fresh: true });
  return { ok: true, mode: b.mode };
};

// ---------------------------------------------------------------------------
// Settings check: is everything set up well?
// ---------------------------------------------------------------------------

routes['GET /api/checklist'] = async () => {
  const s = settings.load();
  const items = [];
  const add = (key, state, title, detail, page) => items.push({ key, state, title, detail, page });
  const v = currentVehicle(s);
  const c = currentCharger(s);
  const carText = (x) => `${x.name}${x.capacity_kwh ? `, ${x.capacity_kwh} kWh` : ''}`;
  const list = cars(s);
  add('vehicle', v ? 'ok' : 'missing', list.length > 1 ? `Vehicles (${list.length})` : 'Vehicle', v ? list.map(carText).join(' · ') : 'Not set up', 'vehicle');
  for (const x of list) {
    if ((x.mode || 'sensor') !== 'fixed_kwh' && !(x.capacity_kwh > 0)) add(list.length > 1 ? `capacity:${x.id}` : 'capacity', 'missing', list.length > 1 ? `Battery capacity of ${x.name}` : 'Battery capacity', 'Needed to calculate how much to charge', 'vehicle');
  }
  if (chargersList(s).length > 1) {
    const g = s.grid[0];
    add('sharing', g && (g.main_fuse > 0 || g.load_balancer) ? 'ok' : 'warn', 'Sharing the connection',
      g && g.load_balancer ? (Array.isArray(g.load_balancer.chargers) ? `${g.load_balancer.name} protects ${g.load_balancer.chargers.length} charger(s); the app shares the connection for the others, per phase` : `${g.load_balancer.name} shares the connection`)
        : g && g.main_fuse > 0 ? `Main fuse ${g.main_fuse} A: the car with the least room to spare goes first, the rest is shared`
          : 'Set up the grid meter and main fuse (Settings › Grid), so the chargers share the connection', 'grid');
  }
  if (list.length > 1) {
    const noPlug = list.filter((x) => !x.plugged_entity);
    add('car_recognition', noPlug.length <= 1 ? 'ok' : 'optional', 'Recognising the connected car',
      noPlug.length <= 1
        ? (noPlug.length ? `By the cars' plug sensors (${noPlug[0].name} has none: it is the one when no other car is plugged in)` : "By the cars' plug sensors")
        : `${noPlug.map((x) => x.name).join(' and ')} have no "Plugged in" sensor: choose the connected car on Home`, 'vehicle');
  }
  add('charger', c ? 'ok' : 'missing', 'Charger', c ? c.name : 'Not set up', 'charger');
  if (c) {
    const rules = rulesFor(s);
    const methods = await currentControlMethods(c).catch(() => null);
    const chosen = chosenMethods(methods, rules);
    add('method', chosen && chosen.start_stop ? 'ok' : 'missing', 'Start and stop', chosen && chosen.start_stop ? chosen.start_stop.label || 'Chosen' : 'No way to start and stop the charger found', 'charger');
  }
  add('prices', s.prices ? 'ok' : 'missing', 'Prices', s.prices ? s.prices.source.name : 'Not set up', 'prices');
  if (s.prices && s.prices.source.type !== 'fixed') {
    add('forecast', s.prices.forecast ? 'ok' : 'optional', 'Price forecast', s.prices.forecast ? s.prices.forecast.entity_id : 'Optional: lets the app wait for a cheaper day', 'prices');
  }
  const dep = departuresFor(s, v);
  const sources = [dep.schedule_enabled && 'weekly schedule', dep.calendar.enabled && 'calendar', dep.helper.enabled && 'helper'].filter(Boolean);
  add('departures', sources.length ? 'ok' : 'warn', 'Departures', sources.length ? sources.join(', ') : 'No departure source: the app charges in the cheapest known hours', 'departures');
  add('control', options.allow_control ? 'ok' : 'warn', 'Allow control', options.allow_control ? 'On: the app starts and pauses the charger' : 'Off: advice only. Turn on in Home Assistant › Apps › Smart Charging Planner › Configuration', null);
  if (v) {
    const states = await ha.call({ type: 'get_states' });
    const lim = await carChargeLimit(v, states).catch(() => null);
    if (!lim) add('car_limit', 'optional', "Car's charge limit", 'Not found; the app cannot see or set it', 'vehicle');
    else if (!lim.writable) add('car_limit', 'warn', "Car's charge limit", `${lim.name} can only be read; set it in the car yourself`, 'vehicle');
    else if (s.control && s.control.car_limit_off) add('car_limit', 'warn', "Car's charge limit", 'Off in Settings › Rules: the app does not change it', 'ctlset');
    else if (!options.allow_control) add('car_limit', 'warn', "Car's charge limit", 'Follows your choices once Allow control is on', null);
    else add('car_limit', 'ok', "Car's charge limit", `Follows every choice automatically (${lim.name}, now ${lim.value}%)`, 'ctlset');
  }
  const conflicts = await findConflicts().catch(() => null);
  const n = conflicts ? conflicts.items.filter((x) => !x.dismissed).length : 0;
  add('conflicts', n ? 'warn' : 'ok', 'Your own automations', n ? `${n} automation(s) use the same charger or car limit` : 'No conflicts found', 'ctlset');
  const rec = notifier.recipients();
  add('notify', rec.length ? 'ok' : 'optional', 'Notifications', rec.length ? rec.map((r) => r.name).join(', ') : 'Optional: choose where to send them', 'status');
  add('grid', s.grid && s.grid[0] ? 'ok' : 'optional', 'Grid meter', s.grid && s.grid[0] ? s.grid[0].name : 'Optional: for the house load and solar', 'grid');
  const bc = batterySettings(s);
  if (!bc.enabled) add('battery', 'optional', 'Home battery', 'Optional: plan the home battery next to the car', 'battery');
  else {
    const { control } = await batteryControl(bc).catch(() => ({ control: { available: false, note: 'Could not be checked' } }));
    if (!control.available) add('battery', 'warn', 'Home battery', `${bc.name}: the plan is advice only. ${control.note || ''}`.trim(), 'battery');
    else if (!(options.allow_control && options.allow_battery_control)) add('battery', 'warn', 'Home battery', `${bc.name}: advice only. Turn on Allow control and Allow home battery control in Home Assistant › Apps › Smart Charging Planner › Configuration`, 'battery');
    else add('battery', 'ok', 'Home battery', `${bc.name}: steered by the app (${control.supported.join(', ')})`, 'battery');
  }
  const sc = solarSettings(s);
  if (!sc.enabled) add('solar', 'optional', 'Solar', 'Optional: charge with your own solar power', 'solar');
  else {
    let detail = `On · forecast ${sc.forecast === 'none' ? 'off' : sc.forecast === 'energy' ? 'from the Energy dashboard' : sc.forecast_entity}`;
    let state = 'ok';
    if (sc.forecast === 'energy') {
      const p = await solar.energyPrefs();
      if (!p.forecast_entries.length) { state = 'warn'; detail = 'On, but the Energy dashboard has no solar forecast; add Forecast.Solar, Solcast or Open-Meteo there'; }
    }
    if (state === 'ok' && sc.current_control) {
      const m = c ? await currentControlMethods(c).catch(() => null) : null;
      const ch = chosenMethods(m, rulesFor(s));
      if (!(ch && ch.current)) { state = 'warn'; detail = 'On, but the charger has no way to set the current: solar charging only starts with enough surplus for full power'; }
    }
    add('solar', state, 'Solar', detail, 'solar');
  }
  return { items, ready: !items.some((i) => i.state === 'missing') };
};

// "Let the app manage the car's charge limit": only with Allow control on.
// On by default: the car's limit follows every choice. Off only when chosen
// in Settings › Rules (for example when an own automation does it).
function managingCarLimit(s) {
  return options.allow_control === true && !(s.control && s.control.car_limit_off === true);
}

// The limit the car needs: the highest goal that is still active. A goal
// below the plan (Charge now to the minimum) never lowers it.
function limitGoal(planResult, b) {
  let wanted = Number(planResult && planResult.planning && planResult.planning.wanted_soc);
  let reason = planResult && planResult.charge_for ? 'Ready-for choice' : 'Planned target';
  if (!Number.isFinite(wanted)) wanted = NaN;
  // Battery care: up to the care level until the last hours before departure.
  const care = planResult && planResult.plan && planResult.plan.care;
  if (!b && care && care.early !== true && Date.now() < care.window_start && Number.isFinite(wanted) && wanted > care.soc) {
    wanted = care.soc;
    reason = 'Battery care';
  }
  if (b && b.mode === 'soc' && !(b.value <= wanted)) { wanted = b.value; reason = 'Charge now'; }
  // Charging on solar surplus goes up to its own maximum.
  const sol = planResult && planResult.solar;
  if (sol && sol.enabled && sol.mode !== 'plan' && Number.isFinite(Number(sol.max_soc)) && !(Number(sol.max_soc) <= wanted)) {
    wanted = Number(sol.max_soc);
    reason = 'Solar charging';
  }
  if (b && b.mode === 'kwh') {
    const v = planResult && planResult.vehicle;
    const left = planResult && planResult.boost ? planResult.boost.remaining_kwh : b.value;
    const loss = 1 + (Number(planResult && planResult.planning && planResult.planning.loss_percent) || 0) / 100;
    if (v && Number.isFinite(v.soc) && v.capacity_kwh > 0 && Number.isFinite(left)) {
      const end = Math.min(100, Math.ceil(v.soc + (left / loss / v.capacity_kwh) * 100));
      if (!(end <= wanted)) { wanted = end; reason = 'Charge now'; }
    }
  }
  return { wanted, reason };
}

// What the car's limit will be for a goal, for the previews.
function limitPreview(planResult, goalSoc) {
  const lim = planResult && planResult.car_limit;
  if (!lim || lim.value == null) return { supported: false, reason: 'none' };
  const managed = !!planResult.manages_car_limit;
  let wantedPlan = Number(planResult.planning && planResult.planning.wanted_soc);
  const care = planResult.plan && planResult.plan.care;
  if (care && care.early !== true && Date.now() < care.window_start && wantedPlan > care.soc && !(goalSoc > care.soc && planResult.boost)) wantedPlan = care.soc;
  const goal = Math.max(Number.isFinite(goalSoc) ? goalSoc : 0, Number.isFinite(wantedPlan) ? wantedPlan : 0);
  if (!lim.writable) return { supported: false, reason: 'read_only', now: lim.value, name: lim.name, goal };
  if (!managed) return { supported: true, managed: false, reason: options.allow_control ? 'off' : 'control_off', now: lim.value, name: lim.name, goal };
  return { supported: true, managed: true, now: lim.value, to: limitValue(lim, goal), name: lim.name, goal };
}

// Round up to a value the car accepts (Renault: steps of 5).
function limitValue(lim, wanted) {
  // SAFETY: a charge limit is a battery percentage; never below 50 or above 100.
  const min = Math.max(50, Number.isFinite(lim.min) ? lim.min : 50);
  const max = Math.min(100, Number.isFinite(lim.max) ? lim.max : 100);
  const step = Number(lim.step) > 0 ? Number(lim.step) : 1;
  const v = Math.ceil((Number(wanted) - min) / step - 1e-9) * step + min;
  return Math.max(min, Math.min(max, v));
}

// Send the car's charge limit. Used by the button and by managing.
async function sendCarLimit(lim, value, reason, live) {
  const domain = lim.entity_id.split('.')[0];
  const command = { service: `${domain}.set_value`, data: { value }, target: { entity_id: lim.entity_id } };
  const entry = {
    time: Date.now(), manual: !live, live: !!live, want: 'none', code: 'car_limit',
    reason: `${reason}: car charge limit ${lim.value}% → ${value}%`,
    commands: [{ what: `set car charge limit to ${value}%`, service: command.service, data: command.data, target: command.target }],
    agrees: true, sent: false, control_allowed: options.allow_control,
  };
  try {
    await ha.sendControl(command, [{ service: command.service, entity_id: lim.entity_id }]);
    entry.sent = true;
    ha.log(`Car charge limit set to ${value}% (${lim.entity_id}) - ${reason}`);
  } catch (err) {
    entry.error = err.message;
  }
  controller.logSent(entry);
  return entry;
}

// Keep the car's limit at the goal: the Charge now level while it runs,
// otherwise the departure target (e.g. "doel: 80" from the calendar).
// Only while the car is plugged in. A new value is sent right away, once.
// The car's cloud is slow and limits the number of calls, so the same value
// is only sent again when the car still shows the old one after 15 minutes,
// at most twice.
const LIMIT_RETRY_MS = Number(process.env.SCP_LIMIT_GAP_MS) || 15 * 60000;
const LIMIT_MAX_TRIES = 3;

// "Restart the car" (Settings › Rules, off by default). Some cars (Renault)
// end their charging session at their own limit and do not start again when
// the limit is raised later: the charger is on and ready, but the car asks
// for no power. Changing the limit once more wakes it. So: when the app wants
// to charge, the charger allows it, and no power flows for 2 minutes, the app
// sets the car's limit one step lower; at the next check (a minute later) it
// sets it back to the goal as usual. At most once every 30 minutes.
const RESTART_AFTER_MS = Number(process.env.SCP_RESTART_AFTER_MS) || 2 * 60000;
const RESTART_GAP_MS = 30 * 60000;
async function restartCar(planResult, entry, states, rules) {
  const now = Date.now();
  const stuck = entry.want === 'charge' && entry.plugged === true && entry.charging !== true && !((Number(entry.power_w) || 0) > 500)
    && (!entry.switch_state || entry.switch_state.on === true);
  if (!stuck) { ST().wantNoPowerSince = null; ST().wakes = null; return; }
  if (!ST().wantNoPowerSince) ST().wantNoPowerSince = now;
  await wakeCar(planResult, entry, rules).catch((err) => ha.warn('Waking the car failed:', err.message));
  if (!rules || rules.car_limit_restart !== true) return;
  const s = settings.load();
  if (!managingCarLimit(s) || !planResult) return;
  const bc = boost.current();
  if (boost.visitor(bc)) return; // possibly a visitor's car
  const since = Math.max(ST().wantNoPowerSince, entry.switch_state && entry.switch_state.since ? entry.switch_state.since : 0);
  if (now - since < RESTART_AFTER_MS) return;
  if (ST().lastRestart && now - ST().lastRestart.at < RESTART_GAP_MS) return;
  const vehicle = planResult.vehicle ? s.vehicles.find((x) => x.id === planResult.vehicle.id) || null : null;
  if (!vehicle) return;
  const cd = planResult.vehicle.car_data;
  if (cd && cd.ok === false) return;
  const lim = await carChargeLimit(vehicle, states);
  if (!lim || !lim.writable || lim.value == null) return;
  const { wanted } = limitGoal(planResult, bc);
  if (!Number.isFinite(Number(wanted)) || limitValue(lim, wanted) !== lim.value) return; // a change is still on its way
  const soc = Number(planResult.vehicle.soc);
  if (Number.isFinite(soc) && soc >= lim.value - 1) return; // at its limit: nothing to wake
  const step = Number(lim.step) > 0 ? Number(lim.step) : 5;
  const lower = limitValue(lim, lim.value - step);
  if (lower >= lim.value) return;
  ST().lastRestart = { at: now, from: lim.value, to: lower };
  ST().lastLimitSend = null; // so the goal is sent again at the next check
  ha.log(`The car takes no power while it should: car charge limit ${lim.value}% → ${lower}% and back, to restart it`);
  await sendCarLimit(lim, lower, 'Restart the car: it takes no power', true);
}
// "Wake the car" (#70). A car that sleeps (Renault) does not see a new
// charge limit and asks for no power, even with the charger on. When the app
// wants to charge and no power flows for 2 minutes, it presses the car's
// "Start charge" button, which wakes the car. One retry after 15 minutes, no
// more; after that Ready Guard tells you (see evaluateReadyGuard).
const WAKE_AFTER_MS = Number(process.env.SCP_WAKE_AFTER_MS) || 2 * 60000;
const WAKE_RETRY_MS = Number(process.env.SCP_WAKE_RETRY_MS) || 15 * 60000;
const WAKE_MAX = 2;
async function wakeCar(planResult, entry, rules) {
  const now = Date.now();
  if (!planResult || !planResult.vehicle) return;
  const bc = boost.current();
  if (boost.visitor(bc)) return; // possibly a visitor's car
  const s = settings.load();
  const vehicle = s.vehicles.find((x) => x.id === planResult.vehicle.id) || null;
  const button = await carStartButton(vehicle);
  if (!wakeOn(rules, button)) return;
  const since = Math.max(ST().wantNoPowerSince, entry.switch_state && entry.switch_state.since ? entry.switch_state.since : 0);
  if (now - since < WAKE_AFTER_MS) return;
  const w = ST().wakes || (ST().wakes = { count: 0, at: 0 });
  if (w.count >= WAKE_MAX || (w.count && now - w.at < WAKE_RETRY_MS)) return;
  w.count += 1;
  w.at = now;
  const command = { service: 'button.press', data: {}, target: { entity_id: button.entity_id } };
  const line = {
    time: now, live: true, want: 'charge', code: 'car_wake',
    reason: `The car takes no power while it should: press ${button.entity_id} to wake it${w.count > 1 ? ' (second try)' : ''}`,
    commands: [{ what: 'wake the car', service: command.service, data: command.data, target: command.target }],
    agrees: true, sent: false, control_allowed: options.allow_control,
  };
  try {
    await ha.sendControl(command, [{ service: command.service, entity_id: button.entity_id }]);
    line.sent = true;
    ha.log(`The car takes no power while it should: pressed ${button.entity_id} to wake it (try ${w.count} of ${WAKE_MAX})`);
  } catch (err) {
    line.error = err.message;
    ha.warn(`Could not wake the car with ${button.entity_id}: ${err.message}`);
  }
  controller.logSent(line);
}

async function manageCarLimit(planResult, actual, states) {
  const s = settings.load();
  if (!managingCarLimit(s) || !planResult || actual.plugged !== true) return;
  // Charge now "on" (just turned on): the car on the charger may be a
  // visitor's, so your own car's limit is left alone.
  const bc = boost.current();
  if (boost.visitor(bc)) return;
  // Only the car this plan is for (more cars: the connected one), and not
  // while Home asks which car is connected.
  const vehicle = planResult.vehicle ? s.vehicles.find((x) => x.id === planResult.vehicle.id) || null : null;
  if (planResult.cars && planResult.cars.ask) return;
  if (ST().lastLimitSend && ST().lastLimitSend.vehicle_id !== (vehicle && vehicle.id)) ST().lastLimitSend = null;
  if (!vehicle || (vehicle.mode || 'sensor') === 'fixed_kwh') return;
  // The car's cloud is down: do not send the limit (it would fail, and the
  // car's API has a limit on the number of calls).
  const cd = planResult.vehicle && planResult.vehicle.car_data;
  if (cd && cd.ok === false) return;
  const lim = await carChargeLimit(vehicle, states);
  if (!lim || !lim.writable || lim.value == null) return;
  const { wanted, reason } = limitGoal(planResult, boost.current());
  if (!Number.isFinite(Number(wanted))) return;
  const value = limitValue(lim, wanted);
  if (value === lim.value) return;
  let tries = 1;
  if (ST().lastLimitSend && ST().lastLimitSend.value === value) {
    // Already sent: wait for the car to report it.
    if (Date.now() - ST().lastLimitSend.at < LIMIT_RETRY_MS) return;
    if (ST().lastLimitSend.tries >= LIMIT_MAX_TRIES) {
      if (!ST().lastLimitSend.gaveUp) {
        ST().lastLimitSend.gaveUp = true;
        await notifier.notify('carlimit_failed', 'Car charge limit not changed',
          `The car still reports ${lim.value}% after ${LIMIT_MAX_TRIES} attempts to set ${value}% (${lim.name}).`);
      }
      return;
    }
    tries = ST().lastLimitSend.tries + 1;
  }
  ST().lastLimitSend = { value, at: Date.now(), tries, vehicle_id: vehicle.id };
  const e = await sendCarLimit(lim, value, tries > 1 ? `${reason} (attempt ${tries})` : reason, true);
  if (e.sent) await notifier.notify('carlimit_changed', 'Car charge limit changed', `${e.reason}.`);
  else await notifier.notify('carlimit_failed', 'Car charge limit not changed', `${e.reason} failed: ${e.error}`, { key: 'carlimit', minGapMs: 60 * 60000 });
}

// Raise (or set) the car's own charge limit. Only with "Allow control" on,
// and only the limit entity of the chosen vehicle.
routes['POST /api/vehicle/charge_limit'] = async (req) => {
  const body = await readBody(req);
  const s = settings.load();
  const vehicle = vehicleParam(s, body.vehicle_id);
  const states = await ha.call({ type: 'get_states' });
  const lim = await carChargeLimit(vehicle, states);
  if (!lim) throw badRequest('No charge limit of the car found');
  if (!lim.writable) throw badRequest(`${lim.name} cannot be changed from Home Assistant`);
  if (!(Number(body.value) > 0)) throw badRequest('Choose a battery level');
  const value = limitValue(lim, body.value);
  const entry = await sendCarLimit(lim, value, 'Set by you', false);
  if (!entry.sent) throw badRequest(entry.error);
  ST().lastLimitSend = { value, at: Date.now(), tries: 1, vehicle_id: vehicle && vehicle.id };
  ST().planCache = null;
  return { ok: true, value, entity_id: lim.entity_id };
};

// Manual test on the Control tab: start or stop once.
routes['POST /api/control/manual'] = async (req) => {
  const body = await readBody(req);
  if (body.action !== 'start' && body.action !== 'stop') throw badRequest('Choose start or stop');
  // A manual start ends a pause: you want it to charge (#33).
  if (body.action === 'start') pause.stop('started by you');
  const r = await manualControl(body.action === 'start', body.action === 'start' ? 'Manual test: start' : 'Manual test: stop');
  return r;
};
let refreshTimer = null;

// A refresh that is already running may have started before a change (for
// example Charge now). With fresh = true the plan is calculated again after
// it, so the result always includes the change.
function refreshPlan(reason, { fresh = false, noControl = false } = {}) {
  if (ST().planRunning) {
    if (!fresh) return ST().planRunning;
    if (!ST().rerunAfter) {
      ST().rerunAfter = ST().planRunning.catch(() => {}).then(() => {
        ST().rerunAfter = null;
        return refreshPlan(`${reason} (again)`);
      });
    }
    return ST().rerunAfter;
  }
  ST().planRunning = (async () => {
    try {
      const updatesBefore = ST().tripUpdates || 0;
      const result = await computePlan();
      // What the car's own limit will be, for Home.
      try {
        result.limit = limitPreview(result, limitGoal(result, boost.current()).wanted);
      } catch {
        result.limit = null;
      }
      // A trip distance came in during the calculation: show this result,
      // but calculate again on the next request.
      ST().planCache = { at: (ST().tripUpdates || 0) === updatesBefore ? Date.now() : 0, result };
      if (!noControl) {
        try {
          await runDryRun(result);
        } catch (err) {
          ha.warn('Control dry run failed:', err.message);
        }
      }
      if (result.calendar_error) {
        const h = result.calendar_health || {};
        const detail = h.state === 'cached'
          ? `Using events last confirmed ${hmLocal(h.confirmed_at)}, until ${hmLocal(h.expires_at)} at the latest. Check changes or cancellations in your calendar.`
          : 'No recent confirmed calendar events are available; the plan uses other enabled departure sources. Check your next departure.';
        await notifier.notify('calendar_offline', 'Calendar temporarily unavailable', detail,
          { key: `calendar:${h.source || 'unknown'}`, minGapMs: 6 * 3600000 });
      }
      const p = result.plan;
      const rg = result.reliability;
      if (rg && rg.base_status === 'not_achievable' && !result.boost) {
        await notifier.notify('rg_risk', 'Ready Guard: target at risk',
          `${rg.message} Departure is ${hmLocal(result.departure.time)}.`,
          { key: `ready:not-achievable:${result.departure.time}`, minGapMs: 6 * 3600000 });
      } else if (rg && rg.not_charging && result.departure) {
        // #70: its own message, so an earlier "plug in" does not hide it. Before
        // "Ready Guard active": that would say it charges, and it does not.
        await notifier.notify('car_not_charging', 'The car is not charging', `${rg.message} Departure is ${hmLocal(result.departure.time)}.`,
          { key: `ready:nopower:${result.departure.time}`, minGapMs: 2 * 3600000 });
      } else if (rg && rg.protect && !result.boost) {
        await notifier.notify('rg_active', 'Ready Guard active', rg.message,
          { key: `ready:active:${result.departure.time}`, minGapMs: 6 * 3600000 });
      } else if (rg && rg.base_status === 'action_needed' && result.departure && !result.boost) {
        await notifier.notify('rg_needs_you', 'Ready Guard needs you', rg.message,
          { key: `ready:action:${result.departure.time}`, minGapMs: 6 * 3600000 });
      }
      // More cars, and the app cannot tell which one is connected.
      const cars = result.cars;
      if (cars && cars.ask && cars.charger_plugged === true) {
        const guess = (cars.list.find((c) => c.id === cars.connected_id) || {}).name || 'the first car';
        await notifier.notify('which_car', 'Which car is connected?',
          `A car is plugged in, but the app cannot tell which one. It plans for ${guess} for now. Choose the connected car on Home.`,
          { key: 'which_car', minGapMs: 6 * 3600000 });
      }
      ha.debug(`Plan refreshed (${reason}):`, p.blocks.length ? `${p.planned_kwh.toFixed(1)} kWh in ${p.periods.length} period(s)` : 'nothing to charge', p.notes.join(',') || '');
      return result;
    } catch (err) {
      ha.warn('Plan refresh failed:', err.message);
      throw err;
    } finally {
      ST().planRunning = null;
    }
  })();
  return ST().planRunning;
}

function chargingNow(n) {
  if (!n || !n.time) return null;
  return {
    at: n.time, plugged: n.plugged ?? null, charging: n.charging ?? null, power_w: n.power_w ?? null, status: n.status ?? null,
    switch_state: n.switch_state || null,
    restart: ST().lastRestart || null,
    want: n.want || null, code: n.code || null, reason: n.reason || null,
    next_start: n.next_start || null, block_end: n.block_end || null, agrees: n.agrees ?? null, error: n.error || null,
  };
}

routes['GET /api/plan'] = async (req) => {
  const url = new URL(req.url, 'http://localhost');
  const force = url.searchParams.get('refresh') === '1';
  // Refresh on Home: first let Home Assistant fetch the departures calendar again
  // (a trip just added in Google Calendar), then calculate the plan.
  if (force && url.searchParams.get('calendar') === '1') {
    const s = settings.load();
    const dep = departuresFor(s, currentVehicle(s));
    if (dep.calendar.enabled && dep.calendar.entity) {
      try {
        await ha.refreshCalendar(dep.calendar.entity);
        await new Promise((r) => setTimeout(r, Number(process.env.SCP_CALENDAR_WAIT_MS) || 2000));
      } catch (err) {
        ha.warn('Could not refresh the calendar:', err.message);
      }
    }
  }
  const maxAge = options.refresh_minutes * 60000;
  // A request for one charger must also rebuild the other EV plans before
  // the site battery decision. Settings changes invalidate every scope.
  if (force || !ST().planCache || Date.now() - ST().planCache.at > maxAge) await refreshAll(force ? 'manual' : 'on request', { fresh: force });
  if (!ST().planCache) await refreshAll('on request', { fresh: true });
  if (!ST().planCache) throw new Error('The plan could not be calculated yet; see the app log');
  return {
    ...ST().planCache.result,
    solar_now: ST().lastDryRun && ST().lastDryRun.solar_now ? { ...ST().lastDryRun.solar_now, code: ST().lastDryRun.code, amps: ST().lastDryRun.amps, phases: ST().lastDryRun.phases } : null,
    battery_now: ST().lastDryRun && ST().lastDryRun.battery_now ? ST().lastDryRun.battery_now : null,
    // What the charger does right now (checked every minute), for the status on Home.
    charging_now: chargingNow(ST().lastDryRun),
    charge_state: (() => {
      try {
        return chargeState(ST().planCache.result, chargingNow(ST().lastDryRun), {
          hm: (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: ha.state.timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(ms)),
          dayHm: hmLocal,
        });
      } catch (err) {
        ha.warn('Charging status failed:', err.message);
        return null;
      }
    })(),
    computed_at: ST().planCache.at,
    next_refresh: ST().planCache.at + maxAge,
    refresh_minutes: options.refresh_minutes,
  };
};

// Control dry run (phase A): decide what the app would do, log it, send nothing.

async function currentControlMethods(charger) {
  if (ST().controlMethods && Date.now() - ST().controlMethods.at < 60 * 60000 && ST().controlMethods.key === JSON.stringify(charger)) return ST().controlMethods.result;
  const [{ entities, devices, states }, services] = await Promise.all([loadRegistries(), ha.call({ type: 'get_services' })]);
  // SAFETY: the device and its integration come from Home Assistant's own
  // registry, and the device must be recognised as a charger. Settings sent
  // to the app cannot turn another device (a garage door, a pump) into "the
  // charger".
  let deviceId = charger && charger.device_id;
  if (charger && !deviceId) {
    const ids = [charger.status_entity, charger.current_entity, charger.switch_entity, charger.power_entity].filter(Boolean);
    const reg = entities.find((e) => ids.includes(e.entity_id) && e.device_id);
    deviceId = reg ? reg.device_id : null;
  }
  const s = settings.load();
  const vehicleDevices = new Set(s.vehicles.map((v) => v.device_id).filter(Boolean));
  const asCharger = deviceId ? detectChargers(entities, devices, states, vehicleDevices).find((x) => x.device_id === deviceId) : null;
  let result;
  if (!charger) result = { available: false, reason: 'no_charger' };
  else if (!asCharger) result = { available: false, reason: 'not_a_charger' };
  else result = checkControl({ charger: { ...charger, device_id: deviceId, integration: asCharger.integration }, entities, states, services });
  ST().controlMethods = { at: Date.now(), key: JSON.stringify(charger), result };
  return result;
}

// ---------------------------------------------------------------------------
// Solar: forecast cache, the live surplus step, current and phases
// ---------------------------------------------------------------------------

let solarFcCache = null; // { key, at, result }
async function solarForecastCached(sol, states) {
  const key = JSON.stringify([sol.forecast, sol.forecast_entity]);
  if (solarFcCache && solarFcCache.key === key && Date.now() - solarFcCache.at < 15 * 60000) return solarFcCache.result;
  const result = await solar.forecast(sol, states);
  solarFcCache = { key, at: Date.now(), result };
  return result;
}

function phaseMethodFor(methods, sol) {
  if (!methods || !methods.available || !sol || !sol.phase_switching) return null;
  const list = methods.phase || [];
  return (sol.phase_method_id && list.find((m) => m.id === sol.phase_method_id)) || list[0] || null;
}

function solarStep(s, planResult, states, methods, rules, charger) {
  const sol = s.solar && s.solar.enabled ? s.solar : null;
  const cm = chargeMode.current(!!sol);
  if (!sol || cm === 'plan' || !planResult) { ST().solarState = solarctl.initialState(); return null; }
  const grid = s.grid[0] || null;
  const net = solar.gridNetW(grid, states, sol.grid_sign);
  if (sol.solar_control === 'equalizer' && sol.equalizer) {
    // The Equalizer follows the surplus itself (current, phases, start and
    // stop): the charger stays on and the Equalizer's surplus charging is on.
    ST().solarState = solarctl.initialState();
    const soc = planResult.vehicle ? planResult.vehicle.soc : null;
    const full = Number.isFinite(soc) && soc >= (Number(sol.max_soc) || 100);
    return {
      charge: !full,
      amps: null,
      phases: null,
      equalizer: true,
      reason: full ? `Battery at ${sol.max_soc}%, the most to charge with solar` : 'Charging on solar surplus through the Easee Equalizer (it starts, stops and sets the current itself)',
      mode: cm,
      available_w: null,
      grid_w: net,
    };
  }
  const actual = controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states });
  const carW = Number.isFinite(actual.power_w) ? actual.power_w : 0;
  let available = net == null ? null : carW - net + (Number(sol.grid_allow_w) || 0);
  // Smart solar priority: while the car still needs energy, what the home
  // battery takes from the sun counts as available for the car.
  const bcfg = batterySettings(s);
  if (available != null && bcfg.enabled && bcfg.power_entity && bcfg.solar_priority !== 'battery') {
    const v = planResult.vehicle;
    const needs = v && Number.isFinite(v.soc) && planResult.planning && v.soc < planResult.planning.target_soc;
    const bkw = battery.powerKw(bcfg, states);
    if ((needs || bcfg.solar_priority === 'car') && bkw > 0) available += bkw * 1000;
  }
  const chosen = chosenMethods(methods, rules);
  const currentControl = sol.current_control !== false && !!(chosen && chosen.current);
  const maxAmps = (planResult.charger && planResult.charger.max_current) ?? 16;
  const r = solarctl.step(ST().solarState, {
    now: Date.now(),
    available_w: available,
    soc: planResult.vehicle ? planResult.vehicle.soc : null,
    max_soc: Number(sol.max_soc) || 100,
    phases_now: charger ? charger.phases : 3,
    max_amps: maxAmps,
    // Without control over the current the charger takes its maximum, so
    // only start when the surplus covers that.
    min_amps: currentControl ? solarctl.MIN_AMPS : maxAmps,
    can_switch_phases: !!phaseMethodFor(methods, sol) && currentControl,
    start_delay_ms: (Number(sol.start_delay_min) || 0) * 60000,
    stop_delay_ms: (Number(sol.stop_delay_min) || 0) * 60000,
  });
  ST().solarState = r.state;
  return { ...r, mode: cm, available_w: available, grid_w: net };
}

// Easee Equalizer surplus charging: on while charging on solar, off while
// charging at full power (a planned block, Charge now, the minimum level).
// Only sent when the switch is not already as wanted, at most every few
// minutes (the Easee cloud). When the Equalizer no longer does solar, the
// surplus charging the app switched on is switched off once.
let lastEqualizer = null; // { enable, at, device_id }
const EQ_GAP_MS = Number(process.env.SCP_EQ_GAP_MS) || 5 * 60000; // SCP_EQ_GAP_MS: tests only
async function equalizerStep(s, entry, states, charger) {
  const sol = s.solar && s.solar.enabled ? s.solar : null;
  const eqMode = !!(sol && sol.solar_control === 'equalizer' && sol.equalizer);
  const eq = eqMode ? sol.equalizer : lastEqualizer && lastEqualizer.eq;
  if (!eq) return;
  let want = null;
  if (eqMode && chargeMode.current(true) !== 'plan') {
    if (entry.want === 'charge' && entry.code === 'solar') want = true;
    else if (entry.want === 'charge') want = false;
  } else if (lastEqualizer && lastEqualizer.enable) {
    want = false; // the app switched it on: switch it off again
  }
  if (want == null) return;
  const st = (states || []).find((x) => x.entity_id === eq.switch_entity);
  const isOn = st ? st.state === 'on' : null;
  if (isOn === want) {
    if (!want && !eqMode) lastEqualizer = null;
    return;
  }
  if (lastEqualizer && lastEqualizer.enable === want && Date.now() - lastEqualizer.at < EQ_GAP_MS) return;
  const cmd = equalizer.surplusCommand(eq, want, equalizer.importAmps(sol ? sol.grid_allow_w : 0, charger ? charger.phases : 3));
  const line = { ...entry, time: Date.now(), live: true, commands: [cmd], sent: false, reason: want ? 'Charging on solar: the Equalizer follows the surplus' : 'Charging at full power: Equalizer surplus charging off' };
  try {
    await ha.sendControl(cmd, [{ service: 'easee.set_surplus_charging' }]);
    line.sent = true;
  } catch (err) {
    line.error = err.message;
    await notifier.notify('equalizer_failed', 'Equalizer command failed', `${cmd.what}: ${err.message}`, { key: 'equalizer', minGapMs: 60 * 60000 });
  }
  lastEqualizer = { enable: want, at: Date.now(), eq };
  controller.logSent(line);
}

// Set the charging current (and phases) for solar charging, and back to the
// maximum (and three phases) when charging at full power again. Only what the
// app changed itself is changed back; a current the app never touched is
// left alone. At most once a minute, phases at most every 10 minutes.
const CURRENT_GAP_MS = Number(process.env.SCP_CURRENT_GAP_MS) || 60000;
const PHASE_RESTORE_MS = Number(process.env.SCP_PHASE_GAP_MS) || 2 * 60000;
async function sendCurrentAndPhases(entry, s, methods, rules, planResult) {
  if (entry.want !== 'charge' || entry.plugged === false) return true;
  const chosen = chosenMethods(methods, rules);
  const charger = currentCharger(s) || {};
  const identity = methods && methods.device_id;
  if (!identity) return true;
  const owned = controlmemory.charger(identity);
  ST().lastCurrent = owned.current;
  ST().lastPhases = owned.phases;
  const sol = s.solar && s.solar.enabled ? s.solar : null;
  const shared = !!entry.shared;
  const maxAmps = (planResult && planResult.charger && planResult.charger.max_current) ?? 16;
  const limited = maxAmps < (charger.max_current ?? 16);
  const curM = chosen && (owned.current || shared || limited || !sol || sol.current_control !== false) ? chosen.current : null;
  // A stored phase method may restore a phase change after solar was disabled.
  const savedPhase = owned.phases && (methods.phase || []).find((m) => JSON.stringify(m) === JSON.stringify(owned.phases.method));
  const phaseM = (sol ? phaseMethodFor(methods, sol) : null) || savedPhase;
  const managedSolar = entry.solar && !entry.solar_equalizer;
  if (entry.solar_equalizer && !owned.current && (!owned.phases || (!owned.phases.pending && owned.phases.phases === (charger.phases === 1 ? 1 : 3)))) return true;
  const wantAmps = Math.min(maxAmps, managedSolar || shared ? entry.amps : maxAmps);
  const wantPhases = managedSolar ? entry.phases : (charger.phases === 1 ? 1 : 3);
  const now = Date.now();
  const remember = (patch) => controlmemory.setCharger(identity, patch);
  const send = async (command, method) => {
    if (!command) throw new Error('The required charger control is unavailable');
    await ha.sendControl(command, controller.allowedFor(method));
    controller.logSent({ ...entry, time: now, live: true, commands: [command], sent: true });
  };
  const hold = async (reason) => {
    const command = controller.startStopCommand(chosen && chosen.start_stop, false, identity);
    // A safety pause is not delayed by the normal retry or manual-start grace.
    if (command) {
      await send({ what: 'pause charging for charger limits', ...command }, chosen.start_stop);
      ST().lastLiveSend = null;
    }
    entry.control_wait = reason;
    return false;
  };
  try {
    if (!(wantAmps >= 6)) return await hold('The available current is below 6 A');
    const phaseNeeded = phaseM && wantPhases && (!owned.phases
      ? wantPhases === 1
      : owned.phases.pending || owned.phases.phases !== wantPhases);
    if (phaseNeeded) {
      // Never switch a live load. Re-read on the next step after pausing.
      if (entry.charging === true || (Number.isFinite(entry.power_w) && entry.power_w > 100)) {
        return await hold('Waiting for charging power to fall before switching phases');
      }
      if (entry.charging !== false && !(Number.isFinite(entry.power_w) && entry.power_w <= 100)) {
        return await hold('Waiting for confirmation that charging has stopped');
      }
      if (owned.phases && !owned.phases.pending && now - owned.phases.at < PHASE_RESTORE_MS) {
        return await hold('Waiting before the next phase change');
      }
      if (entry.switch_state && entry.switch_state.on) await hold('Preparing a phase change');
      const pending = { phases: wantPhases, at: now, method: phaseM, pending: true };
      remember({ phases: pending }); // before the command: also survives a crash
      await send(controller.phaseCommand(phaseM, wantPhases, identity), phaseM);
      remember({ phases: { ...pending, pending: false } });
      return await hold('Phase change accepted; waiting for the charger to settle');
    }
    const settleMs = Number(process.env.SCP_PHASE_GAP_MS) || 5000;
    if (owned.phases && now - owned.phases.at < settleMs) return await hold('Waiting for the charger phases to settle');
    if (phaseM && owned.phases && !owned.phases.pending && phaseM.entity_id) {
      const states = await ha.call({ type: 'get_states' });
      const reported = states.find((x) => x.entity_id === phaseM.entity_id);
      const expected = phaseM.type === 'switch_phase' ? (wantPhases === 1 ? 'on' : 'off')
        : wantPhases === 1 ? phaseM.one_value : phaseM.three_value;
      if (!reported || reported.state !== expected) return await hold('The charger has not confirmed the selected phase mode');
    }
    const needCurrent = curM && (managedSolar || shared || limited || owned.current);
    if (needCurrent) {
      const old = owned.current;
      const changed = !old || old.pending || old.amps !== wantAmps;
      // TTL-based commands must be refreshed even when the desired value is unchanged.
      const renew = old && curM.ttl_field && now - old.at >= 10 * 60000;
      if (changed || renew) {
        if (old && !old.pending && now - old.at < CURRENT_GAP_MS && wantAmps < old.amps) {
          return await hold('Waiting to apply a lower current limit');
        }
        const pending = { amps: wantAmps, at: now, method: curM, pending: true };
        remember({ current: pending });
        await send(controller.currentCommand(curM, wantAmps, identity), curM);
        remember({ current: !managedSolar && !shared && !limited ? null : { ...pending, pending: false } });
      }
    } else if ((shared || (managedSolar && sol && sol.current_control !== false)) && wantAmps < maxAmps) {
      return await hold('The required current limit cannot be set');
    }
    const fresh = controlmemory.charger(identity);
    ST().lastCurrent = fresh.current;
    ST().lastPhases = fresh.phases;
    return true;
  } catch (err) {
    entry.error = err.message;
    ha.warn('Charger limits could not be applied:', err.message);
    await notifier.notify('charger_failed', 'Charger limits not applied', err.message, { key: 'limits', minGapMs: 30 * 60000 });
    try { await hold('Charging paused because a required limit failed'); } catch (pauseError) {
      entry.error += '; pause failed: ' + pauseError.message;
    }
    entry.control_wait = 'A required charger limit failed; charging was not enabled';
    return false;
  }
}

async function runDryRun(planResult) {
  const s = settings.load();
  const charger = currentCharger(s);
  if (!charger) {
    // No charger: the home battery can still follow its plan.
    try {
      const states = await ha.call({ type: 'get_states' });
      const bn = await batteryStep(s, planResult, null, states);
      if (bn) ST().lastDryRun = { time: Date.now(), want: 'none', code: 'no_charger', reason: 'No charger set up', commands: [], battery_now: bn };
    } catch (err) {
      ha.warn('Home battery step failed:', err.message);
    }
    return null;
  }
  // More chargers: decide for every charger, share the connection, then act.
  if (chargersList(s).length > 1) {
    await controlSite();
    return ST().lastDryRun;
  }
  const step = await decideStep(planResult);
  await actStep(step);
  return ST().lastDryRun;
}

// What this charger wants now (nothing is sent yet).
async function decideStep(planResult, { share = null, record = true } = {}) {
  const s = settings.load();
  const charger = currentCharger(s);
  const [states, methods] = await Promise.all([ha.call({ type: 'get_states' }), currentControlMethods(charger)]);
  const rules = rulesFor(s);
  // Live current limits win over a plan cached up to an hour ago.
  const liveMax = charger ? effectiveMaxCurrent(charger, states) : null;
  if (liveMax && liveMax.amps != null) planResult = { ...planResult, charger: { ...planResult.charger, max_current: liveMax.amps } };
  const solarCtx = solarStep(s, planResult, states, methods, rules, charger);
  const { paused, handsOff } = pauseNow(s, charger, states);
  // Charge now on this charger: its priority when sharing the connection,
  // also when another rule (below the minimum) gives the charging reason (#35).
  // Guest charging ends when the guest unplugs: your own plan comes back.
  if (charger) {
    const end = boost.guestCheck(controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states }));
    if (end) {
      boost.stop(end);
      setImmediate(() => refreshPlan('guest charging ended', { fresh: true }).catch((err) => ha.warn('Refresh failed:', err.message)));
    }
  }
  const boostNow = boost.current();
  const boostActive = !!boostNow;
  ST().lastDryRun = controller.dryRun({
    plan: planResult,
    vehicle: plugView(s, currentVehicle(s), charger),
    charger,
    states,
    methods: chosenMethods(methods, rules),
    deviceId: methods && methods.device_id,
    rules,
    controlAllowed: options.allow_control,
    live: options.allow_control === true,
    boostActive,
    guest: !!boostNow && boostNow.mode === 'guest',
    solar: solarCtx,
    share,
    record,
    preconditioning: (() => { const v = currentVehicle(s); return !!v && precondition.active(v.id); })(),
    paused,
    handsOff,
  });
  const entry = ST().lastDryRun;
  if (solarCtx) entry.solar_now = { available_w: solarCtx.available_w, grid_w: solarCtx.grid_w, mode: solarCtx.mode, reason: solarCtx.reason, equalizer: !!solarCtx.equalizer };
  entry.solar_equalizer = !!(solarCtx && solarCtx.equalizer);
  return { s, charger, states, methods, rules, planResult, entry, boostActive, handsOff };
}

// Pause until and Hand back control (#33) for this charger now. A pause
// until unplugged ends when the car is unplugged.
function pauseText(p) {
  if (p.mode === 'time') return `Paused by you until ${hmLocal(p.until)}`;
  if (p.mode === 'unplug') return 'Paused by you until the car is unplugged';
  return 'Paused by you until you resume';
}
function pauseNow(s, charger, states) {
  if (pause.releasedNow()) return { paused: null, handsOff: true };
  let p = pause.current();
  if (p && p.mode === 'unplug' && charger) {
    const actual = controller.readActual({ vehicle: plugView(s, currentVehicle(s), charger), charger, states });
    if (actual.plugged === false) {
      pause.stop('the car was unplugged');
      p = null;
    }
  }
  return { paused: p ? { ...p, reason: pauseText(p) } : null, handsOff: false };
}

// Send what was decided (after sharing the connection, with more chargers).
async function actStep({ s, charger, states, methods, rules, planResult, entry, handsOff }, { siteBattery = false } = {}) {
  ha.debug('Control:', entry.want, entry.reason, entry.commands.map((c) => c.what).join(', ') || 'no commands');
  // Control handed back (#33): no charger, car, Equalizer or battery command.
  if (options.allow_control === true && !handsOff) {
    await checkReaction(entry);
    const prepared = await sendCurrentAndPhases(entry, s, methods, rules, planResult);
    if (prepared) await sendLive(entry, chosenMethods(methods, rules));
    else {
      entry.want = 'pause';
      entry.code = 'control_wait';
      entry.reason = entry.control_wait || 'Waiting for charger limits';
      entry.commands = [];
      controller.logSent({ ...entry, time: Date.now(), live: true, sent: false });
    }
    await manageCarLimit(planResult, entry, states).catch((err) => ha.warn('Managing the car limit failed:', err.message));
    await restartCar(planResult, entry, states, rules).catch((err) => ha.warn('Restarting the car failed:', err.message));
    // The Equalizer and the home battery belong to the house: the first charger steers them.
    if (scope.isPrimary()) await equalizerStep(s, entry, states, charger).catch((err) => ha.warn('Equalizer surplus charging failed:', err.message));
  }
  if (scope.isPrimary() && !siteBattery) {
    try {
      entry.battery_now = await batteryStep(s, planResult, entry, states);
    } catch (err) {
      ha.warn('Home battery step failed:', err.message);
    }
  }
  await notifier.publishSensors(planResult, entry, { lastCommand: ST().lastCommandInfo });
  return entry;
}

// More chargers: one control step for the whole house. Every charger decides
// with its own plan (first round: nothing recorded); the connection is shared
// (sharing.js); then each charger decides again with its share and sends.
// One step at a time.
let siteRunning = null;
let lastShare = null; // for Home and diagnostics
function controlSite() {
  const run = (siteRunning || Promise.resolve()).catch(() => {}).then(async () => {
    const s = settings.load();
    const first = [];
    for (const c of chargersList(s)) {
      await scope.run(c.id, async () => {
        const cached = ST().planCache;
        if (!cached) return;
        try {
          first.push({ id: c.id, step: await decideStep(cached.result, { record: false }) });
        } catch (err) {
          ha.warn(`Control step (${c.name}) failed:`, err.message);
        }
      });
    }
    let shares = {};
    try {
      shares = shareConnection(s, first);
    } catch (err) {
      ha.warn('Sharing the connection failed:', err.message);
    }
    const steps = [];
    for (const { id } of first) {
      await scope.run(id, async () => {
        try { steps.push({ id, step: await decideStep(ST().planCache.result, { share: shares[id] || null }) }); }
        catch (err) { ha.warn('Control decision failed:', err.message); }
      });
    }
    // One battery decision for the site, before any new charger is enabled.
    const primary = chargersList(s)[0];
    const batteryDecision = async () => { if (primary) await scope.run(primary.id, async () => {
      try {
        const cached = ST().planCache && ST().planCache.result;
        const cfg = batterySettings(s);
        if (cached && cfg.enabled && cfg.soc_entity && ST().batteryInputs) {
          const states = await ha.call({ type: 'get_states' });
          const evBlocks = steps.flatMap(({ step }) => step.planResult && step.planResult.plan.blocks || []);
          cached.battery = await batteryPlanFor(s, cfg, { ...ST().batteryInputs, states, evBlocks });
          for (const { step } of steps) if (step.planResult) step.planResult.battery = cached.battery;
        }
        const info = await batteryStep(s, cached, steps.map(({ id, step }) => ({ ...step.entry, charger_id: id })), [], lastShare && lastShare.battery);
        for (const { step } of steps) step.entry.battery_now = info;
      } catch (err) { ha.warn('Site battery step failed:', err.message); }
    }); };
    // Chargers that go down or pause first, then the battery, then the ones that go up (#29).
    const act = ({ id, step }) => scope.run(id, () => actStep(step, { siteBattery: true }).catch((err) => ha.warn('Control step failed:', err.message)));
    const down = steps.filter(({ step }) => goesDown(step));
    for (const x of down) await act(x);
    await batteryDecision();
    for (const x of steps) if (!down.includes(x)) await act(x);
  });
  siteRunning = run.finally(() => { if (siteRunning === run) siteRunning = null; });
  return run;
}

// A charger step that lowers what the charger draws: pause, stop, or a lower current.
function goesDown(step) {
  const e = step.entry || {};
  if (e.want !== 'charge') return true;
  const phases = (step.charger && step.charger.phases === 1) || e.phases === 1 ? 1 : 3;
  const now = sharing.ampsOf(e.power_w, phases);
  return Number.isFinite(e.amps) && now > e.amps + 0.5;
}

// More chargers: every charger at a glance (Home), with how the connection is shared.
routes['GET /api/chargers/overview'] = async () => {
  const s = settings.load();
  const list = chargersList(s);
  const out = [];
  for (const c of list) {
    out.push(scope.run(c.id, () => {
      const p = ST().planCache && ST().planCache.result;
      const n = ST().lastDryRun;
      return {
        id: c.id,
        name: c.name,
        vehicle: p && p.vehicle ? { id: p.vehicle.id, name: p.vehicle.name, soc: p.vehicle.soc } : null,
        how: p && p.cars ? p.cars.how : null,
        ask: !!(p && p.cars && p.cars.ask),
        departure: p && p.departure ? { time: p.departure.time, soc: p.departure.soc } : null,
        planned_kwh: p && p.plan ? p.plan.planned_kwh : null,
        ready_guard: p && p.reliability ? { status: p.reliability.status, label: p.reliability.label, latest_safe_start: p.reliability.latest_safe_start } : null,
        plugged: n ? n.plugged : null,
        charging: n ? n.charging : null,
        power_w: n ? n.power_w : null,
        want: n ? n.want : null,
        code: n ? n.code : null,
        reason: n ? n.reason : null,
        amps: n ? n.amps : null,
        shared: !!(n && n.shared),
      };
    }));
  }
  return { multi_charger: list.length > 1, chargers: out, share: lastShare };
};

// What every charger may use of the connection (sharing.js), per phase (#29).
// A grid reading older than this is not used: the safe side instead.
const GRID_STALE_MS = 5 * 60000;
function shareConnection(s, steps) {
  const grid = s.grid[0] || null;
  const states = steps.length ? steps[0].step.states : [];
  const now = Date.now();
  const fresh = (st) => {
    const at = Date.parse(st.last_reported || st.last_updated || st.last_changed || '');
    return !Number.isFinite(at) || now - at <= GRID_STALE_MS;
  };
  const num = (id) => {
    const st = id ? states.find((x) => x.entity_id === id) : null;
    const n = st ? Number(st.state) : NaN;
    if (!Number.isFinite(n) || String(st.state).trim() === '' || !fresh(st)) return null;
    const unit = (st.attributes && st.attributes.unit_of_measurement) || '';
    return /^kW$/i.test(unit) ? n * 1000 : n;
  };
  const gridPhases = grid && grid.phases === 1 ? 1 : 3;
  const lb = grid && grid.load_balancer;
  // A load balancer protects all chargers (no list), or only the listed ones.
  const lbScope = lb ? (Array.isArray(lb.chargers) ? lb.chargers : null) : [];
  const byLb = (id) => lbScope === null || lbScope.includes(id);
  const all = steps.map(({ id, step }, i) => {
    const e = step.entry;
    const r = step.planResult && step.planResult.reliability;
    const chosen = chosenMethods(step.methods, step.rules);
    const maxA = (step.planResult && step.planResult.charger && step.planResult.charger.max_current) ?? 16;
    const ownPhases = step.charger.phases === 1 ? 1 : 3;
    const phasesNow = ownPhases === 1 || e.phases === 1 ? 1 : 3; // solar may switch to one phase
    const powerW = Number.isFinite(e.power_w) ? e.power_w : 0;
    return {
      id,
      name: (step.planResult && step.planResult.vehicle && step.planResult.vehicle.name) || step.charger.name,
      want: e.want,
      amps: e.amps ?? maxA,
      can_set_current: !!(chosen && chosen.current),
      solar: !!e.solar,
      power_w: powerW,
      phases: phasesNow,
      lines: sharing.linesOf({ phases: phasesNow, phase: step.charger.phase || null, gridPhases }),
      measured_a: sharing.ampsOf(powerW, phasesNow),
      priority: {
        // Charge now is the user's own choice and goes first, whichever rule
        // gives the charging reason (for example below the minimum) (#35).
        code: step.boostActive && e.want === 'charge' ? 'boost' : e.code,
        protect: !!(r && r.protect),
        latest_safe_start: r ? r.latest_safe_start : null,
        departure: step.planResult && step.planResult.departure ? step.planResult.departure.time : null,
      },
      order: i,
    };
  });
  // Chargers behind the load balancer are left to it; what they draw counts as house load.
  const list = all.filter((c) => !byLb(c.id));
  // The home battery, when its planning is on: grid charging only with what is left.
  const bcfg = batterySettings(s);
  let bat = null;
  if (bcfg.enabled && bcfg.soc_entity) {
    const bPhases = Number(bcfg.phases) === 1 ? 1 : 3;
    const kw = bcfg.power_entity ? battery.powerKw(bcfg, states) : null;
    const needA = sharing.ampsOf((Number(bcfg.charge_kw) || 0) * 1000, bPhases);
    const chargingW = Number.isFinite(kw) ? Math.max(0, kw * 1000)
      : lastBattery && lastBattery.action === 'charge' ? (Number(bcfg.charge_kw) || 0) * 1000 : 0;
    bat = { lines: sharing.linesOf({ phases: bPhases, phase: bcfg.phase || null, gridPhases }), need_a: needA, measured_a: sharing.ampsOf(chargingW, bPhases), power_w: chargingW };
  }
  let cap = null;
  let how = 'no_grid';
  if (lb && lbScope === null) how = 'load_balancer';
  else if (grid && grid.main_fuse > 0) {
    const lines = gridPhases === 1 ? ['L1'] : sharing.LINES;
    const ids = { L1: grid.current_l1_entity, L2: grid.current_l2_entity, L3: grid.current_l3_entity };
    const phaseA = Object.fromEntries(lines.map((l) => [l, num(ids[l])]));
    const hasPhases = lines.every((l) => phaseA[l] != null);
    const configured = lines.some((l) => ids[l]);
    // Use the same import-positive net power as solar, even when solar control is off.
    const netId = grid.net_entity || grid.import_entity;
    const netSt = netId ? states.find((x) => x.entity_id === netId) : null;
    const net = netSt && !fresh(netSt) ? null : solar.gridNetW(grid, states, s.solar && s.solar.grid_sign);
    cap = sharing.capacity({ mainFuse: grid.main_fuse, phases: gridPhases, phaseA: hasPhases ? phaseA : null,
      gridW: Number.isFinite(net) ? net : null, consumers: [...list, ...(bat ? [bat] : [])] });
    how = hasPhases ? 'phase_currents' : Number.isFinite(net) ? 'net_power' : 'no_reading';
    if (configured && !hasPhases && how === 'net_power') how = 'net_power_fallback';
  }
  const { order, result, battery: batteryFit, left } = sharing.share(list, cap, { battery: bat });
  if (how === 'no_reading') {
    for (const r of Object.values(result)) if (r.pause) r.reason = 'Waiting: no fresh grid meter reading; one charger at 6 A until it is back';
    if (batteryFit && !batteryFit.fits) batteryFit.reason = 'Waiting: no fresh grid meter reading; the battery does not charge from the grid';
  }
  const round = (x) => (x == null ? null : Math.round(x * 10) / 10);
  const capacityA = cap ? Object.fromEntries(Object.entries(cap).map(([l, v]) => [l, round(v)])) : null;
  lastShare = {
    at: now, how, order, result, main_fuse: grid ? grid.main_fuse : null,
    available_a: cap ? round(Math.min(...Object.values(cap))) : null,
    phases_a: capacityA, left_a: left,
    load_balancer: lb && lbScope !== null ? { name: lb.name, chargers: all.filter((c) => byLb(c.id)).map((c) => c.id) } : null,
    battery: bat ? { fits: batteryFit ? batteryFit.fits : true, reason: batteryFit ? batteryFit.reason : null } : null,
  };
  return result;
}

// Plans of every charger (more chargers), or the one charger.
async function refreshAll(reason, opts = {}) {
  preconditionRefresh().catch((err) => ha.warn('Preconditioning schedule failed:', err.message));
  routeRefresh().catch((err) => ha.warn('Route schedule failed:', err.message));
  const s = settings.load();
  const list = chargersList(s);
  if (list.length <= 1) return refreshPlan(reason, opts);
  const out = [];
  for (const c of list) {
    out.push(await scope.run(c.id, () => refreshPlan(reason, { ...opts, noControl: true }).catch((err) => { ha.warn(`Plan (${c.name}) failed:`, err.message); return null; })));
  }
  await controlSite().catch((err) => ha.warn('Control step failed:', err.message));
  return out[0];
}

// Preconditioning before a departure (#44): the moments, from the calendar,
// per car. Recalculated with every refresh; acted on every minute.
async function preconditionRefresh(now = Date.now()) {
  const s = settings.load();
  const tz = ha.state.timeZone;
  for (const v of cars(s)) {
    const cfg = precondition.config(v);
    if (!cfg.enabled || !cfg.entity_id) { precondition.setSchedule(v.id, []); continue; }
    const dep = departuresFor(s, v);
    const { events, error } = await calendarEvents(dep, tz, now);
    if (error && !events.length) continue; // keep the last known moments
    // From two days back, so the event going on now counts (its end: the way back).
    // Also counted for preconditioning (#58), whatever "Which events are
    // trips" says: an event with a "precondition:" tag and a trip home ("Naar
    // huis"), also without a target or the keyword. Before, "Naar huis" with
    // only "precondition: ja" was left out, so nothing started before it.
    const since = now - 2 * 86400000;
    const keyOf = (t) => `${t.event_start}|${t.title}|${t.location || ''}`;
    const counted = new Set(calendarTrips(dep, events, tz, since, carCtx(s, v)).map(keyOf));
    const trips = calendarTrips({ ...dep, calendar: { ...dep.calendar, match: 'any' } }, events, tz, since, carCtx(s, v))
      .filter((t) => counted.has(keyOf(t)) || t.precondition !== null || isReturnTrip(t));
    // The other sources (#45): the departure that counts on each day (a day
    // where a calendar trip wins is left to the calendar rules above).
    let states = [];
    try { states = await ha.call({ type: 'get_states' }); } catch { /* the helper is skipped */ }
    // The whole Looking ahead range (30 days), not only a week (#64).
    const others = winnersPerDay(collect(dep, { states, events, tz, now, days: AHEAD_MAX_DAYS + 1, cars: carCtx(s, v), skip: isReturnTrip }), tz).map((d) => d.winner).filter((x) => x.source !== 'calendar');
    precondition.setSchedule(v.id, [...precondition.schedule({ trips, cfg, isReturn: isReturnTrip }), ...precondition.fromDepartures({ departures: others, cfg })].sort((a, b) => a.at - b.at));
  }
}

// "Send the route to my phone before a trip" (#66): the calendar trips with
// a location, of every car (a trip for every car gives one message).
// Recalculated with every refresh; sent from the minute step.
async function routeRefresh(now = Date.now()) {
  const s = settings.load();
  const rules = rulesFor(s);
  if (!rules.route_notify_enabled) { routenotify.setSchedule([]); return; }
  const tz = ha.state.timeZone;
  const all = [];
  for (const v of cars(s)) {
    const dep = departuresFor(s, v);
    const { events, error } = await calendarEvents(dep, tz, now);
    if (error && !events.length) continue;
    all.push(...calendarTrips(dep, events, tz, now, carCtx(s, v)));
  }
  routenotify.setSchedule(routenotify.schedule({ trips: all, minutes: rules.route_notify_minutes, isReturn: isReturnTrip }));
}

let routeBusy = false;
async function routeStep() {
  if (routeBusy || !ha.state.connected) return;
  if (!rulesFor(settings.load()).route_notify_enabled) return;
  routeBusy = true;
  try {
    const done = await routenotify.step({
      now: Date.now(),
      send: (m) => {
        const what = m.title || m.location;
        const msg = `${what}: leave at ${hmLocal(m.until)} for ${m.location}. Tap to open the route in Google Maps; there you can send it to your car.`;
        return notifier.notify('trip_route', `Route: ${what}`, msg, { vehicleId: m.car_id, extra: { url: m.url, tag: `scp_route_${m.until}` } });
      },
    });
    for (const m of done) ha.log(`Route to ${m.title || 'the next trip'} (${hmLocal(m.until)}): ${m.result}`);
  } catch (err) {
    ha.warn('Sending the route failed:', err.message);
  } finally {
    routeBusy = false;
  }
}

let preconditionBusy = false;
async function preconditionStep() {
  if (preconditionBusy || !ha.state.connected) return;
  preconditionBusy = true;
  try {
    const s = settings.load();
    const list = cars(s).filter((v) => precondition.config(v).enabled);
    if (!list.length) return;
    const states = await ha.call({ type: 'get_states' });
    const plugged = (v) => {
      const st = v.plugged_entity ? states.find((x) => x.entity_id === v.plugged_entity) : null;
      return st ? (st.state === 'on' ? true : st.state === 'off' ? false : null) : null;
    };
    const done = await precondition.step({
      vehicles: list,
      now: Date.now(),
      live: options.allow_control === true,
      send: (cmd) => ha.sendControl(cmd, [{ service: cmd.service, entity_id: cmd.target.entity_id }]),
      plugged,
      log: (m) => ha.log(m),
    });
    if (done.length) for (const x of ST.all.values()) if (x.planCache) x.planCache.at = 0;
  } catch (err) {
    ha.warn('Preconditioning step failed:', err.message);
  } finally {
    preconditionBusy = false;
  }
}

// Time as the user reads it, e.g. "Thu 03:10".
function hmLocal(ms) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: ha.state.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
}

// After a start or pause, check a few minutes later that the charger really
// followed. If not, log it and send a notification.
const CHECK_AFTER_MS = Number(process.env.SCP_CHECK_AFTER_MS) || 5 * 60000;

async function afterSent(on, command, reason, extraText = '') {
  ST().pendingCheck = { on, at: Date.now(), service: command.service };
  ST().lastCommandInfo = `${on ? 'start' : 'pause'} at ${hmLocal(Date.now())}`;
  await notifier.notify(on ? 'charging_started' : 'charging_paused', on ? 'Charging started' : 'Charging paused', `${reason}${extraText}.`);
}

async function commandFailed(on, err) {
  await notifier.notify('charger_failed', 'Charger command failed', `Could not ${on ? 'start' : 'pause'} the charger: ${err}`, { key: `fail:${on}`, minGapMs: 30 * 60000 });
}

async function checkReaction(entry) {
  if (!ST().pendingCheck || Date.now() - ST().pendingCheck.at < CHECK_AFTER_MS) return;
  const { on, service } = ST().pendingCheck;
  ST().pendingCheck = null;
  if (entry.plugged === false) return; // unplugged meanwhile: nothing to check
  // The Equalizer starts charging only when there is surplus.
  if (on && entry.solar_equalizer && entry.code === 'solar') return;
  const followed = on ? entry.charging === true : entry.charging !== true;
  if (followed) return;
  const text = on
    ? `The charger did not start charging within 5 minutes after ${service} (status: ${entry.status || 'unknown'}). The car may be full, or not ready to charge.`
    : `The charger is still charging 5 minutes after ${service}.`;
  controller.logSent({
    time: Date.now(), live: true, want: on ? 'charge' : 'pause', code: 'no_reaction',
    reason: 'Charger did not react', error: text, sent: false,
    plugged: entry.plugged, charging: entry.charging, status: entry.status, power_w: entry.power_w, agrees: false,
  });
  ha.warn(text);
  await notifier.notify('charger_no_react', on ? 'Charger did not start' : 'Charger did not pause', text, { key: `noreact:${on}`, minGapMs: 60 * 60000 });
}

// Live control: send the start/stop command the decision needs. The same
// command is not repeated within 15 minutes, so a charger that does not
// react is not flooded.
const LIVE_RETRY_MS = 15 * 60000;

// After a start you asked for (Charge now, manual test), the app does not
// pause the charger for a few minutes, whatever a calculation says. Only
// unplugging ends it earlier.
const MANUAL_GRACE_MS = 3 * 60000;

async function sendLive(entry, chosen) {
  const c = entry.commands.find((x) => x.what === 'start charging' || x.what === 'pause charging');
  if (!c) return;
  if (entry.code !== 'shared_wait' && entry.code !== 'paused_by_you' && ST().lastManual && Date.now() - ST().lastManual.at < MANUAL_GRACE_MS && (c.what === 'start charging') !== ST().lastManual.on) {
    entry.held = true;
    ha.debug('Not sending', c.what, '- you', ST().lastManual.on ? 'started' : 'stopped', 'charging less than 3 minutes ago');
    return;
  }
  const key = JSON.stringify([c.service, c.data, c.target]);
  if (ST().lastLiveSend && ST().lastLiveSend.key === key && Date.now() - ST().lastLiveSend.at < LIVE_RETRY_MS) {
    entry.waiting = true;
    return;
  }
  const line = { ...entry, time: Date.now(), live: true, commands: [c], sent: false };
  try {
    await ha.sendControl(c, controller.allowedFor(chosen && chosen.start_stop));
    line.sent = true;
    entry.sent = true;
    // Only throttle a command that Home Assistant accepted. A transient
    // failure must be retried at the next control step, not hidden for 15 min.
    ST().lastLiveSend = { key, at: line.time };
  } catch (err) {
    line.error = err.message;
    entry.error = err.message;
    ha.warn('Could not', c.what, '-', err.message);
  }
  entry.sent_at = line.time;
  controller.logSent(line);
  const on = c.what === 'start charging';
  if (line.sent) await afterSent(on, c, entry.reason, entry.block_end ? ` until ${hmLocal(entry.block_end)}` : '');
  else await commandFailed(on, line.error);
}

// The methods the user chose, or the recommended ones.
function chosenMethods(methods, rules) {
  if (!methods || !methods.available) return null;
  const pick = (list, id, fallback) => {
    if (id === 'none') return null;
    return (id && list.find((m) => m.id === id)) || fallback;
  };
  return {
    start_stop: pick(methods.start_stop, rules.start_stop_id, methods.recommended.start_stop),
    current: pick(methods.current, rules.current_id, methods.recommended.current),
  };
}

// Short lists for the rules: entities of the car first, then entities whose
// name fits (and whatever is chosen now), instead of every helper in Home
// Assistant.
async function ruleEntityOptions(s, states, rules) {
  let carIds = new Set();
  const carDevices = new Set(s.vehicles.map((x) => x.device_id).filter(Boolean));
  if (carDevices.size) {
    try {
      const { entities } = await loadRegistries();
      carIds = new Set(entities.filter((e) => carDevices.has(e.device_id)).map((e) => e.entity_id));
    } catch {
      // no car group
    }
  }
  const text = (x) => `${x.entity_id} ${(x.attributes && x.attributes.friendly_name) || ''}`.toLowerCase();
  const opt = (x) => ({
    entity_id: x.entity_id,
    name: (x.attributes && x.attributes.friendly_name) || x.entity_id,
    state: x.state,
    group: carIds.has(x.entity_id) ? 'car' : 'other',
  });
  const order = (a, b) => (a.group === b.group ? a.name.localeCompare(b.name) : a.group === 'car' ? -1 : 1);
  const pick = (filter, chosen) => states.filter((x) => filter(x) || x.entity_id === chosen).map(opt).sort(order);
  const onOff = /^(input_boolean|switch|binary_sensor)\./;
  const preheatWords = /precondition|pre[ _-]?condition|preheat|pre[ _-]?heat|hvac|airco|air[ _-]?con|voorverwarm|voorkoel/;
  const percent = (x) => /^(number|sensor|input_number)\./.test(x.entity_id) && x.attributes && x.attributes.unit_of_measurement === '%';
  return {
    preheat: pick((x) => onOff.test(x.entity_id) && (preheatWords.test(text(x)) || (carIds.has(x.entity_id) && /climate|heat|cool/.test(text(x)))), rules.preheat_entity),
    min_soc: pick((x) => percent(x) && /min(imum)?/.test(text(x)) && (carIds.has(x.entity_id) || /charg|soc|battery|accu|laad|ev\b/.test(text(x))), rules.min_soc_entity),
  };
}

routes['GET /api/control'] = async () => {
  const s = settings.load();
  if (!ST().planCache) await refreshPlan('on request').catch(() => {});
  else if (!ST().lastDryRun) await runDryRun(ST().planCache.result).catch(() => {});
  const charger = currentCharger(s);
  const methods = charger ? await currentControlMethods(charger).catch(() => null) : null;
  const rules = rulesFor(s);
  const states = await ha.call({ type: 'get_states' });
  const opt = (x) => ({ entity_id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id, state: x.state });
  const byName = (a, b) => a.name.localeCompare(b.name);
  return {
    time_zone: ha.state.timeZone,
    currency: ha.state.currency,
    control_allowed: options.allow_control,
    rules,
    methods: methods && methods.available ? {
      start_stop: methods.start_stop,
      current: methods.current,
      recommended: { start_stop: methods.recommended.start_stop && methods.recommended.start_stop.id, current: methods.recommended.current && methods.recommended.current.id },
      warnings: methods.warnings,
    } : null,
    options: await ruleEntityOptions(s, states, rules),
    now: ST().lastDryRun,
    car_limit: await carChargeLimit(currentVehicle(s), states).catch(() => null),
    car_wake: await (async () => {
      const button = await carStartButton(currentVehicle(s)).catch(() => null);
      return { button: button ? button.entity_id : null, platform: button ? button.platform : null, on: wakeOn(rules, button) };
    })(),
    route_upcoming: rules.route_notify_enabled ? routenotify.upcoming().slice(0, 3).map((m) => ({ title: m.title, at: m.at, until: m.until, sent: m.sent })) : [],
    chosen_start_stop: (() => {
      const c = chosenMethods(methods, rules);
      const cmd = c && controller.startStopCommand(c.start_stop, true, methods && methods.device_id);
      return cmd ? cmd.service + (cmd.target && cmd.target.entity_id ? ` → ${cmd.target.entity_id}` : '') : null;
    })(),
    log: controller.recentLog(150),
  };
};

// Settings export / import (Settings › Diagnostics): a backup, and to move
// the settings to another install (for example the dev version). Only the
// app's own settings; "Allow control" and the other options stay in Home
// Assistant's Configuration tab and are never part of it.
const SETTINGS_KEYS = ['vehicles', 'multi_car', 'chargers', 'multi_charger', 'grid', 'prices', 'planning', 'departures', 'control', 'notify', 'solar', 'battery', 'places', 'routing', 'charge_stops', 'setup_done'];
const EXPORT_FORMAT = 'smart-charging-planner-settings';

routes['GET /api/settings/export'] = async () => {
  const s = settings.load();
  const out = {};
  for (const k of SETTINGS_KEYS) if (s[k] !== undefined) out[k] = s[k];
  // The battery's remembered values (Tesla reserve, Sessy strategy) belong to this install only.
  if (out.battery) out.battery = { ...out.battery, saved: null };
  return {
    format: EXPORT_FORMAT,
    format_version: 1,
    app_version: APP_VERSION,
    exported_at: new Date().toISOString(),
    charge_mode: chargeMode.current(true),
    settings: out,
  };
};

// Check an export against this Home Assistant. dryRun: only report.
async function importSettings(body, dryRun) {
  if (!body || body.format !== EXPORT_FORMAT || !body.settings || typeof body.settings !== 'object' || Array.isArray(body.settings)) {
    throw badRequest('This is not a Smart Charging Planner settings file');
  }
  if (Number(body.format_version) > 1) throw badRequest('This file comes from a newer version of the app; update the app first');
  const unknown = Object.keys(body.settings).filter((k) => !SETTINGS_KEYS.includes(k));
  if (unknown.length) throw badRequest(`Unknown parts in the file: ${unknown.join(', ')}`);
  validateImportSettings(body.settings);
  const next = { ...settings.load() };
  for (const k of SETTINGS_KEYS) if (body.settings[k] !== undefined) next[k] = body.settings[k];

  const { entities, devices, states } = await loadRegistries();
  const notes = [];
  // Entities the settings use that this Home Assistant does not have.
  const ids = new Set();
  JSON.stringify(next, (k, v) => { if (typeof v === 'string' && /^(sensor|binary_sensor|switch|number|select|button|input_number|input_datetime|input_boolean|calendar)\.[a-z0-9_]+$/.test(v)) ids.add(v); return v; });
  const missing = [...ids].filter((id) => !states.some((x) => x.entity_id === id)).sort();
  if (missing.length) notes.push(`Not found in this Home Assistant: ${missing.join(', ')}`);
  // SAFETY: the same checks as when you save these parts by hand.
  next.vehicles = (next.vehicles || []).map((v) => {
    if (!v || !v.charge_limit_entity) return v;
    const reg = entities.find((e) => e.entity_id === v.charge_limit_entity);
    const st = states.find((x) => x.entity_id === v.charge_limit_entity);
    if (!reg || !st || (v.device_id && reg.device_id !== v.device_id) || !isChargeLimit(reg, st)) {
      notes.push(`The charge limit of ${v.name || 'the car'} was left out: it is not on the car's device here`);
      return { ...v, charge_limit_entity: null };
    }
    return v;
  });
  if (next.vehicles.length > MAX_VEHICLES) {
    notes.push(`Only the first ${MAX_VEHICLES} cars were taken`);
    next.vehicles = next.vehicles.slice(0, MAX_VEHICLES);
  }
  settings.vehicleIds(next.vehicles);
  if (Array.isArray(next.chargers)) {
    if (next.chargers.length > MAX_CHARGERS) {
      notes.push(`Only the first ${MAX_CHARGERS} chargers were taken`);
      next.chargers = next.chargers.slice(0, MAX_CHARGERS);
    }
    settings.chargerIds(next.chargers);
    const carIds = new Set(next.vehicles.map((v) => v.id));
    next.chargers = next.chargers.map((c) => (c.vehicle_id && !carIds.has(c.vehicle_id) ? { ...c, vehicle_id: null } : c));
  }
  const b = next.battery;
  if (b && b.soc_entity) {
    const found = battery.detectBatteries(entities, devices, states).find((c) => c.soc_entity === b.soc_entity && c.platform === b.platform);
    if (!found) {
      next.battery = { ...b, enabled: false, platform: null, device_id: null, soc_entity: null, power_entity: null, saved: null };
      notes.push('The home battery was left out: it was not found here');
    } else {
      next.battery = { ...b, device_id: found.device_id, power_entity: found.power_entity, saved: null };
    }
  }
  const sol = next.solar;
  if (sol && sol.solar_control === 'equalizer') {
    const eq = equalizer.detectEqualizer(entities, states, devices);
    if (!eq) {
      next.solar = { ...sol, solar_control: 'app', equalizer: null };
      notes.push('Solar by the Easee Equalizer was switched to the app: no Equalizer found here');
    } else next.solar = { ...sol, equalizer: { device_id: eq.device_id, switch_entity: eq.switch_entity, name: eq.name } };
  }
  if (next.notify && (next.notify.service || Array.isArray(next.notify.recipients))) {
    const choices = (await notifyOptions().catch(() => [])).map((c) => c.id);
    const old = Array.isArray(next.notify.recipients) ? next.notify.recipients : [{ id: 'r1', name: 'My phone', service: next.notify.service }];
    const kept = old.filter((r) => r && choices.includes(ha.normaliseNotify(r.service)));
    if (kept.length < old.length) notes.push(`Left out ${old.length - kept.length} notification recipient(s): that notify action does not exist here`);
    try {
      next.notify = { recipients: notifier.cleanRecipients(kept, choices, (next.vehicles || []).map((v) => v && v.id).filter(Boolean)) };
    } catch (err) {
      next.notify = { recipients: [] };
      notes.push(`Notifications were switched off: ${err.message}`);
    }
  }
  const summary = {
    from_version: body.app_version || null,
    exported_at: body.exported_at || null,
    vehicle: next.vehicles.length ? next.vehicles.map((v) => v.name || v.soc_entity).join(', ') : null,
    charger: next.chargers && next.chargers[0] ? next.chargers[0].name || next.chargers[0].status_entity : null,
    prices: next.prices && next.prices.source ? next.prices.source.name || next.prices.source.type : null,
    solar: !!(next.solar && next.solar.enabled),
    battery: !!(next.battery && next.battery.enabled),
    notes,
  };
  if (dryRun) return { ok: true, preview: true, summary };
  settings.save(next);
  if (['plan', 'plan_solar', 'solar'].includes(body.charge_mode)) {
    try { chargeMode.set(body.charge_mode); } catch { /* keep the current mode */ }
  }
  ST().controlMethods = null;
  solarFcCache = null;
  controller.clearLock();
  ST().planCache = null;
  ha.log(`Settings imported (from version ${body.app_version || 'unknown'})${notes.length ? `: ${notes.join('; ')}` : ''}`);
  await refreshPlan('settings imported', { fresh: true }).catch(() => {});
  return { ok: true, summary };
}

routes['POST /api/settings/import/preview'] = async (req) => importSettings(await readBody(req), true);
routes['POST /api/settings/import'] = async (req) => importSettings(await readBody(req), false);

// One notification when the car's data drops out, one when it is back (per car).
const carOffline = new Map(); // vehicle id -> { since }
function carDataChanged(vehicle, cd) {
  const name = vehicle.name || 'The car';
  const id = vehicle.id || 'car';
  const multi = cars(settings.load()).length > 1;
  const key = (k) => (multi ? `${k}:${id}` : k);
  if (cd && !cd.ok && !carOffline.has(id)) {
    carOffline.set(id, { since: Date.now() });
    const why = cd.reason === 'stale' ? 'has not been updated for a long time' : 'is not available';
    const what = cd.assumed ? `No earlier level is known, so the app plans as if it is at ${cd.estimate}%.` : `The app plans with an estimate (${cd.estimate}%: the last level ${cd.last_soc}% plus what the charger delivered since).`;
    ha.warn(`Car data: battery level of ${name} ${why}; estimate ${cd.estimate}%`);
    notifier.notify('car_offline', 'Car not reachable', `The battery level of ${name} ${why} (the car's cloud may be down). ${what} The car's charge limit is not changed until it is back.`, { key: key('car_offline'), minGapMs: 60 * 60000, vehicleId: id }).catch(() => {});
  } else if (cd && cd.ok && carOffline.has(id)) {
    carOffline.delete(id);
    ha.log(`Car data: battery level of ${name} is back`);
    notifier.notify('car_online', 'Car reachable again', `The battery level of ${name} is updated again. The plan uses the real level.`, { key: key('car_online'), minGapMs: 60 * 60000, vehicleId: id }).catch(() => {});
  }
}

// "Download diagnostics" (Settings › Diagnostics): one file to attach to a bug
// report. Personal details are removed (see diagnostics.js).
routes['GET /api/diagnostics'] = async () => {
  const s = settings.load();
  const safe = async (fn) => { try { return await fn(); } catch (err) { return { error: err.message }; } };
  const { entities, devices, states } = await loadRegistries();
  const charger = currentCharger(s);
  const methods = charger ? await safe(() => currentControlMethods(charger)) : null;
  // The entities the settings use, with their state and the attributes that matter.
  const ids = new Set();
  JSON.stringify(s, (k, v) => { if (typeof v === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(v) && !/^notify\./.test(v)) ids.add(v); return v; });
  const KEEP_ATTR = ['unit_of_measurement', 'device_class', 'state_class', 'options', 'min', 'max', 'step', 'surplusChargingCurrent'];
  const used = [...ids].sort().map((id) => {
    const st = states.find((x) => x.entity_id === id);
    const reg = entities.find((e) => e.entity_id === id);
    if (!st) return { entity_id: id, state: 'not found' };
    const attrs = Object.fromEntries(Object.entries(st.attributes || {}).filter(([k]) => KEEP_ATTR.includes(k)));
    return { entity_id: id, platform: reg ? reg.platform : null, state: st.state, last_changed: st.last_changed, attributes: attrs };
  });
  const p = ST().planCache ? ST().planCache.result : null;
  const detect = {
    chargers: await safe(async () => (await routes['GET /api/chargers/detect']()).candidates.map((c) => ({ integration: c.integration, suggested: c.suggested }))),
    vehicles: await safe(async () => (await routes['GET /api/vehicles/detect']()).candidates.map((c) => ({ platform: c.platform, soc_entity: c.soc_entity, plugged_entity: c.plugged_entity, charge_limit_entity: c.charge_limit_entity }))),
    batteries: await safe(() => battery.detectBatteries(entities, devices, states).map((c) => ({ platform: c.platform, soc_entity: c.soc_entity, power_entity: c.power_entity, control: battery.controlFor(c, entities, states, null).supported || [] }))),
    equalizer: await safe(() => equalizer.detectEqualizer(entities, states, devices)),
    pv_sensors: await safe(() => solar.detectPvSensors(entities, states).slice(0, 5).map((x) => ({ entity_id: x.entity_id, brand: x.brand }))),
  };
  return diagnostics.redact({
    generated_at: new Date().toISOString(),
    app_version: APP_VERSION,
    ha_version: ha.state.version,
    time_zone: ha.state.timeZone,
    connected: ha.state.connected,
    options,
    settings: s,
    control_check: methods,
    detected: detect,
    entities: used,
    plan: p ? {
      computed_at: p.computed_at,
      notes: p.plan && p.plan.notes,
      planning: p.planning,
      departure: p.departure ? { time: p.departure.time, soc: p.departure.soc, source: p.departure.source } : null,
      blocks: p.plan && p.plan.blocks ? p.plan.blocks.map((b) => ({ start: b.start, end: b.end, kwh: b.kwh, price: b.price, solar_kwh: b.solar_kwh || 0 })) : [],
      prices: p.prices ? { count: p.prices.length, first: p.prices[0] && p.prices[0].start, last: p.prices.length ? p.prices[p.prices.length - 1].end : null, forecast: p.prices.filter((x) => x.forecast).length } : null,
      vehicle: p.vehicle ? { mode: p.vehicle.mode, soc: p.vehicle.soc, soc_state: p.vehicle.soc_state, car_data: p.vehicle.car_data, plugged: p.vehicle.plugged } : null,
      share: lastShare,
      cars: p.cars ? { count: p.cars.list.length, connected_id: p.cars.connected_id, how: p.cars.how, ask: p.cars.ask, candidates: p.cars.candidates, conflict: p.cars.conflict, chosen: p.cars.chosen, charger_plugged: p.cars.charger_plugged } : null,
      charge_for: p.charge_for, boost: p.boost, solar: p.solar, battery: p.battery ? { enabled: p.battery.enabled, soc: p.battery.soc, control: p.battery.control, error: p.battery.error || null } : null,
    } : null,
    now: ST().lastDryRun,
    control_log: controller.recentLog(100),
    app_log: ha.recentLog().slice(-200),
  });
};

// Setup wizard: what is set up, and whether the user finished the wizard.
routes['GET /api/setup'] = async () => {
  const s = settings.load();
  const has = { vehicle: s.vehicles.length > 0, charger: s.chargers.length > 0, grid: s.grid.length > 0, prices: !!s.prices };
  // Set up before the wizard existed: counts as done.
  const done = s.setup_done === true || (s.setup_done == null && has.vehicle && has.charger && has.prices);
  return { ...has, done };
};

routes['POST /api/setup'] = async (req) => {
  const body = await readBody(req);
  const s = settings.load();
  s.setup_done = body.done === true;
  settings.save(s);
  return { ok: true, done: s.setup_done };
};

// Notify actions that exist in Home Assistant, for the choice list.
async function notifyOptions() {
  const services = await ha.call({ type: 'get_services' });
  const n = (services && services.notify) || {};
  return Object.keys(n)
    .filter((k) => k !== 'send_message') // needs a notify entity, not usable like this
    .map((k) => ({ id: `notify.${k}`, name: (n[k] && n[k].name) || k }))
    .sort((a, b) => (a.id.startsWith('notify.mobile_app_') ? 0 : 1) - (b.id.startsWith('notify.mobile_app_') ? 0 : 1) || a.id.localeCompare(b.id));
}

routes['GET /api/notify'] = async () => {
  let choices = [];
  try {
    choices = await notifyOptions();
  } catch (err) {
    ha.warn('Could not list notify actions:', err.message);
  }
  return { ...notifier.status(), choices };
};

// Recipients: { recipients: [...] }. The old form { service } (one notify
// action for everything) still works: it becomes one recipient.
routes['POST /api/notify'] = async (req) => {
  const body = await readBody(req);
  const s = settings.load();
  const choices = (await notifyOptions()).map((c) => c.id);
  let list;
  if (Array.isArray(body.recipients)) {
    list = notifier.cleanRecipients(body.recipients, choices, cars(s).map((v) => v.id));
  } else {
    const id = String(body.service || '').trim();
    if (id && !choices.includes(id)) throw badRequest('Choose a notify action from the list');
    list = id ? notifier.cleanRecipients([{ id: 'r1', name: 'My phone', service: id }], choices, []) : [];
  }
  s.notify = { recipients: list };
  settings.save(s);
  notifier.recipients();
  ha.log(list.length ? `Notifications go to ${list.map((r) => `${r.name} (${r.service})`).join(', ')}` : 'Notifications switched off');
  return notifier.status();
};

// A test to one recipient ({ recipient_id }), or to every recipient.
routes['POST /api/notify/test'] = async (req) => {
  const body = await readBody(req).catch(() => ({}));
  const list = notifier.recipients();
  if (!list.length) throw badRequest('Add a recipient (notify action) first');
  const only = body && body.recipient_id ? String(body.recipient_id) : null;
  if (only && !list.some((r) => r.id === only)) throw badRequest('Save this recipient first');
  const r = await notifier.notify('test', 'Smart Charging test', 'This is a test notification from Smart Charging Planner.', { only });
  if (!r.sent) throw badRequest(`Not sent: ${r.error || r.reason}`);
  return { ok: true, results: r.results };
};

// Automations (and scripts they call) that also use the charger's start/stop
// entity, the charger device or the car's charge limit. They may fight with
// the app. Only a warning: the app never turns automations off.
async function findConflicts() {
  if (ST().conflictsCache && Date.now() - ST().conflictsCache.at < 5 * 60000) return ST().conflictsCache.result;
  const s = settings.load();
  const charger = currentCharger(s);
  const result = { items: [], dismissed: (s.conflicts_dismissed || []).slice(), checked: [] };
  if (!charger) return result;
  const rules = rulesFor(s);
  const [methods, states] = await Promise.all([currentControlMethods(charger).catch(() => null), ha.call({ type: 'get_states' })]);
  const chosen = chosenMethods(methods, rules);
  const m = chosen && chosen.start_stop;
  const watched = [];
  if (m && m.entity_id) watched.push({ item_type: 'entity', item_id: m.entity_id, what: 'the charger start/stop' });
  if (m && m.start_entity) watched.push({ item_type: 'entity', item_id: m.start_entity, what: 'the charger start/stop' });
  if (m && m.stop_entity) watched.push({ item_type: 'entity', item_id: m.stop_entity, what: 'the charger start/stop' });
  if (m && /^action_/.test(m.type) && methods && methods.device_id) watched.push({ item_type: 'device', item_id: methods.device_id, what: 'the charger' });
  for (const vehicle of cars(s)) {
    const lim = await carChargeLimit(vehicle, states).catch(() => null);
    if (lim && lim.entity_id) watched.push({ item_type: 'entity', item_id: lim.entity_id, what: cars(s).length > 1 ? `the charge limit of ${vehicle.name}` : "the car's charge limit" });
  }
  const stateOf = (id) => states.find((x) => x.entity_id === id);
  const found = new Map(); // automation entity_id -> { uses: Set, via: Set }
  const add = (id, what, via) => {
    if (!found.has(id)) found.set(id, { uses: new Set(), via: new Set() });
    found.get(id).uses.add(what);
    if (via) found.get(id).via.add(via);
  };
  for (const w of watched) {
    result.checked.push(w.item_id);
    let rel;
    try {
      rel = await ha.call({ type: 'search/related', item_type: w.item_type, item_id: w.item_id });
    } catch (err) {
      ha.debug('search/related failed for', w.item_id, err.message);
      continue;
    }
    for (const a of (rel && rel.automation) || []) add(a, w.what);
    // One step further: automations that call a script that uses it.
    for (const sc of (rel && rel.script) || []) {
      try {
        const rel2 = await ha.call({ type: 'search/related', item_type: 'entity', item_id: sc });
        for (const a of (rel2 && rel2.automation) || []) add(a, w.what, sc);
      } catch {
        // ignore
      }
    }
  }
  for (const [id, f] of found) {
    const st = stateOf(id);
    if (!st || st.state !== 'on') continue; // only enabled automations
    result.items.push({
      entity_id: id,
      name: (st.attributes && st.attributes.friendly_name) || id,
      uses: [...f.uses],
      via: [...f.via],
      dismissed: result.dismissed.includes(id),
    });
  }
  result.items.sort((a, b) => a.dismissed - b.dismissed || a.name.localeCompare(b.name));
  ST().conflictsCache = { at: Date.now(), result };
  return result;
}

routes['GET /api/conflicts'] = async (req) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.searchParams.get('refresh') === '1') ST().conflictsCache = null;
  return findConflicts();
};

routes['POST /api/conflicts/dismiss'] = async (req) => {
  const body = await readBody(req);
  const id = String(body.entity_id || '');
  if (!/^automation\./.test(id)) throw badRequest('Not an automation');
  const s = settings.load();
  const list = new Set(s.conflicts_dismissed || []);
  if (body.undo === true) list.delete(id); else list.add(id);
  s.conflicts_dismissed = [...list];
  settings.save(s);
  ST().conflictsCache = null;
  return findConflicts();
};

routes['DELETE /api/control/log'] = async () => {
  controller.clearLog();
  ha.log('Control log cleared');
  return { ok: true };
};

routes['POST /api/control/settings'] = async (req) => {
  const b = await readBody(req);
  const num = (v, name, min, max, allowEmpty = false) => {
    if (allowEmpty && (v === '' || v == null)) return null;
    const n = Number(v);
    if (!(n >= min && n <= max)) throw badRequest(`${name} must be between ${min} and ${max}`);
    return n;
  };
  const ent = (v, re) => (v && re.test(String(v)) ? String(v) : null);
  const s = settings.load();
  const methods = {
    start_stop_id: b.start_stop_id ? String(b.start_stop_id).slice(0, 200) : null,
    current_id: b.current_id ? String(b.current_id).slice(0, 200) : null,
  };
  // More chargers: another charger keeps its own start/stop and current method.
  const charger = currentCharger(s);
  const first = chargersList(s)[0];
  const own = charger && first && charger.id !== first.id;
  if (own) s.chargers.find((c) => c.id === charger.id).methods = methods;
  const prev = s.control || {};
  s.control = {
    start_stop_id: own ? prev.start_stop_id || null : methods.start_stop_id,
    current_id: own ? prev.current_id || null : methods.current_id,
    min_soc_enabled: b.min_soc_enabled === true,
    min_soc: num(b.min_soc, 'Minimum battery level', 0, 100),
    min_soc_entity: ent(b.min_soc_entity, /^(number|sensor|input_number)\./),
    min_soc_max_price: num(b.min_soc_max_price, 'Maximum price for the minimum', -1, 5, true),
    preheat_entity: ent(b.preheat_entity, /^(input_boolean|switch|binary_sensor)\./),
    force_minutes: num(b.force_minutes, 'Force window', 0, 600),
    hysteresis: num(b.hysteresis, 'Hysteresis', 0, 1),
    ready_guard_enabled: b.ready_guard_enabled !== false,
    ready_guard_margin_minutes: num(b.ready_guard_margin_minutes ?? 30, 'Ready Guard margin', 30, 120),
    battery_care_enabled: b.battery_care_enabled !== false,
    battery_care_soc: num(b.battery_care_soc ?? 80, 'Battery care level', 50, 95),
    battery_care_hours: num(b.battery_care_hours ?? 4, 'Battery care hours', 1, 24),
    battery_care_early_saving: num(b.battery_care_early_saving, 'Battery care: charge earlier when it saves at least', 0.01, 100, true),
    car_limit_off: b.car_limit_off === true,
    car_limit_restart: b.car_limit_restart === true,
    // true/false: your choice; 'auto': back to the default (on for a Renault); left out: unchanged.
    car_wake: b.car_wake === true ? true : b.car_wake === false ? false : b.car_wake === 'auto' ? null : (prev.car_wake ?? null),
    trip_topup_enabled: b.trip_topup_enabled === true,
    trip_topup_reserve: num(b.trip_topup_reserve ?? 10, 'Reserve when back home', 0, 50),
    route_notify_enabled: b.route_notify_enabled === true,
    route_notify_minutes: num(b.route_notify_minutes ?? 30, 'Send the route this many minutes before', 5, 120),
    min_choice: num(b.min_choice ?? 30, 'Default minimum for quick choices', 20, 45),
  };
  settings.save(s);
  ST().lastDryRun = null;
  ST().conflictsCache = null;
  routeRefresh().catch((err) => ha.warn('Route schedule failed:', err.message));
  return { ok: true, control: rulesFor(s) };
};

// Trip log (#61): the real use per drive from Home Assistant's statistics.
// With enough drives the trip estimate and the cold correction use it.
tripcost.setLogProvider((vehicleId) => {
  const v = cars(settings.load()).find((x) => x.id === vehicleId);
  return triplog.enabled(v) ? triplog.model(vehicleId) : null;
});
let triplogBusy = false;
async function triplogRefresh() {
  if (triplogBusy || !ha.state.connected) return;
  triplogBusy = true;
  try {
    const list = cars(settings.load()).filter((v) => triplog.enabled(v));
    if (!list.length) return;
    const { entities, states } = await loadRegistries();
    for (const v of list) {
      try {
        await triplog.refresh(v, { call: (m) => ha.call(m, 120000), entities, states, log: (m) => ha.log(m) });
      } catch (err) {
        ha.warn(`Trip log (${v.name || v.id}) failed:`, err.message);
      }
    }
  } finally {
    triplogBusy = false;
  }
}

function startBackgroundRefresh() {
  const reconnect = !!refreshTimer;
  // onConnect runs after every HA reconnect. Recalculate immediately before
  // the one-minute control loop may use a plan made with stale HA state.
  refreshAll(reconnect ? 'Home Assistant reconnected' : 'start', { fresh: reconnect }).catch(() => {});
  if (reconnect) return;
  const every = options.refresh_minutes * 60000;
  ha.log(`Background refresh every ${options.refresh_minutes} minute(s)`);
  refreshTimer = setInterval(() => {
    if (ha.state.connected) refreshAll('timer').catch(() => {});
  }, every);
  // Trip log (#61): from the history at the start, then every hour.
  setTimeout(() => { triplogRefresh().catch(() => {}); }, Number(process.env.SCP_TRIPLOG_DELAY_MS) || 30000);
  setInterval(() => { triplogRefresh().catch(() => {}); }, Number(process.env.SCP_TRIPLOG_MS) || 3600000);
  // Preconditioning (#44): checked every minute, also when the car is away.
  precondition.recover();
  setInterval(() => { preconditionStep().catch(() => {}); }, Number(process.env.SCP_PRECONDITION_MS) || 60000);
  // The route to the next trip (#66): checked every minute.
  setInterval(() => { routeStep().catch(() => {}); }, Number(process.env.SCP_ROUTE_MS) || 60000);
  // Guest charging: while it waits for the car or the card, look every few
  // seconds, so charging starts right after the card is accepted.
  let guestBusy = false;
  setInterval(async () => {
    if (guestBusy || !ha.state.connected || options.allow_control !== true) return;
    const waiting = chargersList(settings.load()).find((c) => scope.run(c.id, () => {
      const b = boost.current();
      const n = ST().lastDryRun;
      return !!b && b.mode === 'guest' && !!ST().planCache && !ST().planRunning && !!n && ['guest_wait', 'unplugged'].includes(n.code);
    }));
    if (!waiting) return;
    guestBusy = true;
    try { await scope.run(waiting.id, () => runDryRun(ST().planCache.result)); }
    catch (err) { ha.warn('Control step failed:', err.message); }
    finally { guestBusy = false; }
  }, Number(process.env.SCP_GUEST_MS) || 10000);
  // With control on, check the charger every minute between plan refreshes,
  // so plugging in or the start of a planned period is followed quickly.
  if (options.allow_control === true && every > 60000) {
    setInterval(() => {
      if (ha.state.connected && ST().planCache && !ST().planRunning) {
        runDryRun(ST().planCache.result).catch((err) => ha.warn('Control step failed:', err.message));
      }
    }, 60000);
  }
}

// Maximum charging current: the lowest of the followed limit sensors and the
// manually entered value. Falls back to the manual value when sensors are
// unavailable.
function effectiveMaxCurrent(charger, states) {
  const values = [];
  for (const id of charger.max_current_entities || []) {
    const s = states.find((x) => x.entity_id === id);
    const n = s ? Number(s.state) : NaN;
    if (s && String(s.state).trim() !== '' && Number.isFinite(n) && n >= 0) values.push({ amps: n, source: id, name: (s.attributes && s.attributes.friendly_name) || id });
  }
  if (charger.max_current > 0) values.push({ amps: charger.max_current, source: 'manual', name: 'set manually' });
  if (!values.length) return { amps: null, source: null };
  values.sort((a, b) => a.amps - b.amps);
  return values[0];
}

// Forecast prices after the real ones, as all-in prices plus the margin.
// The margin makes the app only wait for a forecast that is clearly cheaper.
async function forecastPrices(cfg, tz, fromMs) {
  const f = cfg.forecast;
  const fc = await fetchForecast(f, tz, fromMs);
  const margin = Number(f.margin) || 0;
  const costs = { ...cfg, price_type: f.price_type || cfg.price_type };
  return {
    margin,
    warnings: fc.warnings,
    check: fc.check || null,
    prices: fc.prices.map((p) => {
      const expected = totalPrice(p.price, costs);
      return { ...p, forecast: true, expected, total: expected + margin };
    }),
  };
}

// For the Prices page: what the forecast adds after the real prices.
async function forecastSummary(cfg, result) {
  if (!cfg.forecast) return null;
  const tz = ha.state.timeZone;
  const realEnd = result.prices.length ? result.prices[result.prices.length - 1].end : null;
  if (!realEnd) return { entity_id: cfg.forecast.entity_id, error: 'No real prices, so the forecast is not used' };
  try {
    const fc = await forecastPrices(cfg, tz, realEnd);
    const list = fc.prices;
    const avg = list.length ? list.reduce((a, p) => a + p.expected, 0) / list.length : null;
    const low = list.length ? list.reduce((a, p) => (p.expected < a.expected ? p : a)) : null;
    const fcCosts = { ...cfg, price_type: cfg.forecast.price_type || cfg.price_type };
    const warnings = [...fc.warnings];
    if (cfg.forecast.basis_explicit === false) warnings.push('Choose what the forecast price is (excl. VAT, incl. VAT or all-in) before saving. It is not taken over from the real prices.');
    else if (cfg.forecast.basis_explicit !== true) warnings.push('What the forecast price is was taken over from the real prices by an older version. Check "The forecast price is" against the sensor and save once.');
    // The same hour in both: when the forecast sensor also has the real hours,
    // compare them, so VAT applied twice (or not at all) shows (#26).
    let overlap = null;
    try {
      const all = await fetchForecast(cfg.forecast, tz, result.window.start);
      for (const f of all.prices) {
        const real = result.prices.find((p) => p.start === f.start);
        if (!real) continue;
        const realTotal = totalPrice(real.price, cfg);
        const fcTotal = totalPrice(f.price, fcCosts);
        overlap = { start: f.start, real: priceBreakdown(real.price, cfg), forecast: priceBreakdown(f.price, fcCosts, fc.margin), ratio: realTotal > 0 ? fcTotal / realTotal : null };
        break;
      }
    } catch { /* the comparison is extra: the summary stays */ }
    const vat = 1 + (Number(cfg.vat_percent ?? 21) || 0) / 100;
    if (overlap && overlap.ratio != null && vat > 1.05) {
      const near = (x, y) => Math.abs(x / y - 1) < 0.04;
      if (near(overlap.ratio, vat)) warnings.push(`At the same hour the forecast comes out ${Math.round((overlap.ratio - 1) * 100)}% above the real price: it probably already includes VAT. Check "The forecast price is".`);
      else if (near(overlap.ratio, 1 / vat)) warnings.push(`At the same hour the forecast comes out ${Math.round((1 - overlap.ratio) * 100)}% below the real price: it is probably without VAT. Check "The forecast price is".`);
    }
    return {
      basis: cfg.forecast.price_type || cfg.price_type,
      basis_explicit: cfg.forecast.basis_explicit === true,
      example: list.length ? priceBreakdown(list[0].price, fcCosts, fc.margin, list[0].start) : null,
      overlap,
      entity_id: cfg.forecast.entity_id,
      margin: fc.margin,
      check: fc.check,
      count: list.length,
      from: list.length ? list[0].start : null,
      until: list.length ? list[list.length - 1].end : null,
      average: avg,
      lowest: low ? { start: low.start, end: low.end, total: low.expected } : null,
      warnings,
    };
  } catch (err) {
    return { entity_id: cfg.forecast.entity_id, error: err.message };
  }
}

// The routing choice for the page: what is sent where, in plain words.
function routingView(r) {
  const rt = r || {};
  const mode = tripcost.ROUTING_MODES.includes(rt.mode) ? rt.mode : null;
  const host = (u) => { try { return new URL(u).host; } catch { return null; } };
  const label = {
    osm: 'OpenStreetMap public services (nominatim.openstreetmap.org, router.project-osrm.org)',
    custom: `Your own servers (${host(rt.geocode_url) || '?'}, ${host(rt.route_url) || '?'})`,
    offline: 'Offline: zones, distances you entered and places looked up before',
    off: 'Off: no trip distances',
  }[mode] || 'Not chosen yet: nothing is looked up';
  return { mode, geocode_url: mode === 'custom' ? rt.geocode_url || null : null, route_url: mode === 'custom' ? rt.route_url || null : null, confirmed: !!rt.confirmed && !!mode, online: mode === 'osm' || mode === 'custom', label };
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

// Validate price settings sent by the page.
function priceConfigFrom(body, opts = {}) {
  const src = body.source || {};
  let source;
  if (src.type === 'action') {
    if (!ACTION_SOURCES[src.domain] || !src.config_entry) throw badRequest('Invalid price source');
    // Which home (Tibber) or market area (Nord Pool), when the source has more than one (#16).
    const select = ['tibber', 'nordpool'].includes(src.domain) && String(src.select || '').trim() ? String(src.select).trim().slice(0, 80) : null;
    const base = `action:${src.domain}:${src.config_entry}`;
    source = { id: select ? `${base}:${select}` : base, type: 'action', domain: src.domain, config_entry: String(src.config_entry), name: String(src.name || src.domain).slice(0, 80), ...(select ? { select } : {}) };
  } else if (src.type === 'attribute') {
    if (!String(src.entity_id || '').startsWith('sensor.')) throw badRequest('Invalid price sensor');
    source = { id: `attr:${src.entity_id}`, type: 'attribute', domain: src.domain || null, entity_id: src.entity_id, name: String(src.name || src.entity_id).slice(0, 80) };
  } else if (src.type === 'fixed') {
    const f = body.fixed || {};
    const price = (v, name) => {
      const n = Number(v);
      if (!(n >= 0 && n <= 5)) throw badRequest(`${name} must be between 0 and 5 per kWh`);
      return n;
    };
    const time = (v, name) => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || ''))) throw badRequest(`${name} must be a time like 23:00`);
      return String(v);
    };
    const mode = f.mode === 'day_night' ? 'day_night' : 'single';
    source = { id: 'fixed', type: 'fixed', mode, normal: price(f.normal, 'Tariff') };
    if (mode === 'day_night') {
      source.low = price(f.low, 'Low (night) tariff');
      source.low_from = time(f.low_from, 'Low tariff from');
      source.low_to = time(f.low_to, 'Low tariff until');
      source.weekend_low = f.weekend_low === true;
      if (source.low_from === source.low_to) throw badRequest('Low tariff from and until must differ');
    }
    source.name = mode === 'day_night' ? 'Day/night tariff' : 'Fixed tariff';
    // The tariff is entered all-in, as on the energy bill.
    return { source, price_type: 'all_in', purchase_fee: 0, energy_tax: 0, vat_percent: 0 };
  } else {
    throw badRequest('Choose a price source');
  }
  const types = ['market_excl_vat', 'market_incl_vat', 'all_in'];
  const num = (v, name, min, max) => {
    const n = v === '' || v == null ? 0 : Number(v);
    if (!(n >= min && n <= max)) throw badRequest(`${name} must be between ${min} and ${max}`);
    return n;
  };
  const priceType = types.includes(body.price_type) ? body.price_type : 'market_excl_vat';
  // Optional forecast sensor for the days after tomorrow.
  let forecast = null;
  const fcEntity = String(body.forecast_entity || '');
  if (fcEntity) {
    if (!/^sensor\.[a-z0-9_]+$/.test(fcEntity)) throw badRequest('Invalid forecast sensor');
    const margin = num(body.forecast_margin ?? 0.02, 'Forecast margin', 0, 0.5);
    // The forecast's basis is never copied from the real prices (#26): a
    // forecast that is already all-in would otherwise get VAT a second time.
    const explicit = types.includes(body.forecast_price_type);
    if (!explicit && !(opts && opts.test)) throw badRequest('Forecast: choose what the forecast price is (market price excl. VAT, incl. VAT, or all-in)');
    // Older than this: not used (#27).
    const maxAge = body.forecast_max_age === undefined || body.forecast_max_age === '' ? 48 : num(body.forecast_max_age, 'Forecast maximum age', 6, 168);
    forecast = {
      entity_id: fcEntity,
      price_type: explicit ? body.forecast_price_type : priceType,
      margin,
      max_age_hours: maxAge,
      basis_explicit: explicit,
    };
  }
  return {
    source,
    price_type: priceType,
    purchase_fee: num(body.purchase_fee, 'Purchase fee', -1, 1),
    energy_tax: num(body.energy_tax, 'Energy tax', 0, 1),
    vat_percent: num(body.vat_percent ?? 21, 'VAT', 0, 50),
    forecast,
  };
}

// ---------------------------------------------------------------------------
// Web server (served through Home Assistant ingress)
// ---------------------------------------------------------------------------

// SAFETY: only the Home Assistant ingress proxy may talk to the app. Other
// apps (add-ons) on the internal network are refused. Loopback is allowed
// for processes inside this container only.
const INGRESS_PROXY = new Set(['172.30.32.2', '::ffff:172.30.32.2', '127.0.0.1', '::1', '::ffff:127.0.0.1']);
const ALLOW_ANY_CLIENT = process.env.SCP_ALLOW_ANY_CLIENT === '1'; // development only

const server = http.createServer(async (req, res) => {
  const remote = req.socket.remoteAddress;
  if (!ALLOW_ANY_CLIENT && !INGRESS_PROXY.has(remote)) {
    ha.warn('Refused request from', remote, '- only Home Assistant ingress is allowed');
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const url = new URL(req.url, 'http://localhost');
  const route = routes[`${req.method} ${url.pathname}`];

  // SAFETY against requests from other websites (CSRF): changes must be
  // JSON (which a plain web form cannot send without the browser asking
  // first) and must not come from another site.
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const fetchSite = String(req.headers['sec-fetch-site'] || '');
    if (fetchSite === 'cross-site' || (type !== 'application/json' && (req.headers['content-length'] || req.headers['transfer-encoding']))) {
      ha.warn('Refused', req.method, url.pathname, '- not a same-site JSON request');
      sendJson(res, 403, { error: 'Forbidden' });
      return;
    }
  }

  if (route) {
    if (url.pathname !== '/api/status' && !ha.state.connected) {
      sendJson(res, 503, { error: 'Not connected to Home Assistant' });
      return;
    }
    try {
      // More chargers: ?charger=… says which charger the request is for.
      const wanted = url.searchParams.get('charger');
      const all = settings.load();
      if (wanted && !chargersList(all).some((c) => c.id === wanted)) throw badRequest('That charger is not in the app (any more)');
      const body = await scope.run(wanted || (chargersList(all)[0] || {}).id, () => route(req));
      if (req.method !== 'GET' && url.pathname !== '/api/boost/preview') {
        for (const x of ST.all.values()) x.planCache = null; // settings changed: plans are outdated
      }
      sendJson(res, 200, body);
    } catch (err) {
      ha.log('Error on', req.method, url.pathname, '-', err.message);
      sendJson(res, err.status || 500, { error: err.message });
    }
    return;
  }

  if (req.method === 'GET' && STATIC_FILES.has(url.pathname)) {
    const [file, type] = STATIC_FILES.get(url.pathname);
    fs.readFile(path.join(PUBLIC_DIR, file), (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Could not load page');
        return;
      }
      res.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(data);
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

// Home Assistant (ingress) reuses a quiet connection for up to 15 seconds, but
// Node closes it after 5. A click in between could give "502 Bad Gateway".
server.keepAliveTimeout = 75000;
server.headersTimeout = 80000;
server.listen(PORT, () => {
  ha.log(`Smart Charging Planner ${APP_VERSION} listening on port ${PORT}`);
  ha.onConnect(startBackgroundRefresh);
  // The Yes/No buttons of "charge more for this trip?" on the phone.
  ha.onConnect(() => {
    ha.subscribeNotifyActions().catch((err) => ha.warn('Could not listen for notification buttons:', err.message));
  });
  ha.onEvent((ev) => {
    if (!ev || ev.event_type !== 'mobile_app_notification_action') return;
    const a = topup.fromAction(ev.data && ev.data.action);
    if (!a) return;
    if (topup.answer(a.token, a.yes)) {
      for (const x of ST.all.values()) x.planCache = null;
      refreshAll('answer on the phone').catch(() => {});
    }
  });
  ha.connect();
});
