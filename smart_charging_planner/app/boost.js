'use strict';

// "Charge now": a manual override that charges right away until a goal is
// reached, the car is unplugged, or the user stops it.
// Mode "on" (for example a visitor's car) has no goal and uses no car data:
// it charges until the car is unplugged or the user stops it. A full car
// stops by itself.
// Mode "guest" (someone else's car, on their own charge card): the same, but it
// can be chosen before the car is plugged in, and the app sends no start until
// the charger has accepted the card. It ends when the guest unplugs, or when no
// car is plugged in within GUEST_WAIT_MS.

const path = require('path');
const { readJson, writeJsonAtomic } = require('./jsonstore');
const ha = require('./ha');
const scope = require('./scope');

const DATA_DIR = process.env.DATA_DIR || '/data';
const FILE = path.join(DATA_DIR, 'boost.json');
const MODES = ['target', 'soc', 'kwh', 'on', 'guest'];
const GUEST_WAIT_MS = 4 * 3600000;

// The car on the charger may be someone else's: no goal, and nothing that is
// about your own car (its battery level, charge limit, trips).
function visitor(b) {
  return !!b && (b.mode === 'on' || b.mode === 'guest');
}

// Guest mode, checked at every step with what the charger says. Returns why it
// ends, or null. An unclear charger status never ends it.
function guestCheck(actual, now = Date.now()) {
  const b = load();
  if (!b || b.mode !== 'guest' || actual.status_invalid) return null;
  if (actual.plugged === true && !b.seen) update({ seen: true });
  if (actual.plugged !== false) return null;
  if (b.seen) return 'the guest unplugged';
  return now - b.started >= GUEST_WAIT_MS ? 'no car was plugged in within 4 hours' : null;
}

// Per charger (scope.js).
const S = scope.store(() => ({ state: undefined }));

function load() {
  if (S().state !== undefined) return S().state;
  S().state = readJson(scope.file(FILE), null);
  return S().state;
}

function save() {
  writeJsonAtomic(scope.file(FILE), S().state);
}

function current() {
  return load();
}

// minimum: started as "Quick minimum" on Home (shown in purple in the chart).
function start({ mode, value, minimum = false }, now = Date.now()) {
  S().state = { mode, value: ['target', 'on', 'guest'].includes(mode) ? null : value, started: now, ...(minimum ? { minimum: true } : {}) };
  save();
  ha.log(`Charge now started (${mode}${S().state.value != null ? ' ' + S().state.value : ''})`);
  return S().state;
}

function update(fields) {
  if (!load()) return null;
  Object.assign(S().state, fields);
  save();
  return S().state;
}

// Ends Charge now and returns how it was, so the caller can undo the start.
function stop(reason) {
  const prev = load();
  if (!prev) return null;
  ha.log(`Charge now ended (${reason})`);
  S().state = null;
  save();
  return prev;
}

module.exports = { MODES, GUEST_WAIT_MS, visitor, guestCheck, current, start, stop, update };
