'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scp-persistence-'));
process.env.DATA_DIR = dir;

const boost = require('../smart_charging_planner/app/boost');
const cardata = require('../smart_charging_planner/app/cardata');
const chargefor = require('../smart_charging_planner/app/chargefor');
const mode = require('../smart_charging_planner/app/mode');
const pause = require('../smart_charging_planner/app/pause');
const topup = require('../smart_charging_planner/app/topup');

// Guest charging: waits for the car, survives an unclear status, ends on unplug or after 4 hours.
boost.start({ mode: 'guest' }, 1000);
if (boost.guestCheck({ plugged: false }, 2000) !== null) throw new Error('guest: ended while waiting for the car');
if (!boost.guestCheck({ plugged: false }, 1000 + boost.GUEST_WAIT_MS)) throw new Error('guest: does not end without a car');
if (boost.guestCheck({ plugged: true }, 3000) !== null) throw new Error('guest: ended while plugged in');
if (boost.guestCheck({ plugged: false, status_invalid: true }, 4000) !== null) throw new Error('guest: ended on an unclear status');
if (!boost.guestCheck({ plugged: false }, 5000)) throw new Error('guest: does not end on unplug');
boost.start({ mode: 'soc', value: 70 }, 1000);
cardata.remember('sensor.car_soc', 42, 1000);
chargefor.set({ day: 'tomorrow', until: Date.now() + 3600000, soc: 80, min_soc: 30 }, 1000);
mode.set('solar');
pause.start({ mode: 'resume', until: null }, 1000);
pause.setReleased({ since: 2000, done: true, items: [] });
const asked = topup.ask('car1', { time: Date.now() + 3600000, soc: 95, from: 80, pct: 80, title: 'Naar Werk' });
topup.answer(asked.token, true);

const expected = {
  'boost.json': (v) => v.mode === 'soc' && v.value === 70,
  'cardata.json': (v) => v.entities['sensor.car_soc'].soc === 42,
  'chargefor.json': (v) => v.day === 'tomorrow' && v.soc === 80,
  'mode.json': (v) => v.mode === 'solar',
  'pause.json': (v) => v.mode === 'resume' && v.started === 1000,
  'hands_off.json': (v) => v.since === 2000 && v.done === true,
  'topup.json': (v) => v.car1.state === 'yes' && v.car1.soc === 95,
};
for (const [file, check] of Object.entries(expected)) {
  const value = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  assert.ok(check(value), `unexpected ${file}: ${JSON.stringify(value)}`);
}
assert.deepStrictEqual(fs.readdirSync(dir).filter((name) => name.endsWith('.tmp')), [], 'temporary files left behind');
fs.rmSync(dir, { recursive: true, force: true });
console.log('Atomic persistence checks passed');
