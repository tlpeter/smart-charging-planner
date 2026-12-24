// Readable duration: "45 min", "3 h 20 min", "3 d 14 h".
function durationText(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 60) return `${m} min`;
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const rest = m % 60;
  if (d) return h ? `${d} d ${h} h` : `${d} d`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

// All URLs are relative, so requests go through the ingress path.

    // Material Design Icons (as used by Home Assistant and Mushroom), from @mdi/js 7.4.47 (Apache-2.0).
    const ICONS = {"overview": "M19,5V7H15V5H19M9,5V11H5V5H9M19,13V19H15V13H19M9,17V19H5V17H9M21,3H13V9H21V3M11,3H3V13H11V3M21,11H13V21H21V11M11,15H3V21H11V15Z", "departures": "M15,13H16.5V15.82L18.94,17.23L18.19,18.53L15,16.69V13M19,8H5V19H9.67C9.24,18.09 9,17.07 9,16A7,7 0 0,1 16,9C17.07,9 18.09,9.24 19,9.67V8M5,21C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V11.1C22.24,12.36 23,14.09 23,16A7,7 0 0,1 16,23C14.09,23 12.36,22.24 11.1,21H5M16,11.15A4.85,4.85 0 0,0 11.15,16C11.15,18.68 13.32,20.85 16,20.85A4.85,4.85 0 0,0 20.85,16C20.85,13.32 18.68,11.15 16,11.15Z", "savings": "M15 10C15 9.45 15.45 9 16 9C16.55 9 17 9.45 17 10S16.55 11 16 11 15 10.55 15 10M8 9H13V7H8V9M22 7.5V14.47L19.18 15.41L17.5 21H12V19H10V21H4.5C4.5 21 2 12.54 2 9.5S4.46 4 7.5 4H12.5C13.41 2.79 14.86 2 16.5 2C17.33 2 18 2.67 18 3.5C18 3.71 17.96 3.9 17.88 4.08C17.74 4.42 17.62 4.81 17.56 5.23L19.83 7.5H22M20 9.5H19L15.5 6C15.5 5.35 15.59 4.71 15.76 4.09C14.79 4.34 14 5.06 13.67 6H7.5C5.57 6 4 7.57 4 9.5C4 11.38 5.22 16.15 6 19H8V17H14V19H16L17.56 13.85L20 13.03V9.5Z", "log": "M7,5H21V7H7V5M7,13V11H21V13H7M4,4.5A1.5,1.5 0 0,1 5.5,6A1.5,1.5 0 0,1 4,7.5A1.5,1.5 0 0,1 2.5,6A1.5,1.5 0 0,1 4,4.5M4,10.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 4,13.5A1.5,1.5 0 0,1 2.5,12A1.5,1.5 0 0,1 4,10.5M7,19V17H21V19H7M4,16.5A1.5,1.5 0 0,1 5.5,18A1.5,1.5 0 0,1 4,19.5A1.5,1.5 0 0,1 2.5,18A1.5,1.5 0 0,1 4,16.5Z", "settings": "M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M10,22C9.75,22 9.54,21.82 9.5,21.58L9.13,18.93C8.5,18.68 7.96,18.34 7.44,17.94L4.95,18.95C4.73,19.03 4.46,18.95 4.34,18.73L2.34,15.27C2.21,15.05 2.27,14.78 2.46,14.63L4.57,12.97L4.5,12L4.57,11L2.46,9.37C2.27,9.22 2.21,8.95 2.34,8.73L4.34,5.27C4.46,5.05 4.73,4.96 4.95,5.05L7.44,6.05C7.96,5.66 8.5,5.32 9.13,5.07L9.5,2.42C9.54,2.18 9.75,2 10,2H14C14.25,2 14.46,2.18 14.5,2.42L14.87,5.07C15.5,5.32 16.04,5.66 16.56,6.05L19.05,5.05C19.27,4.96 19.54,5.05 19.66,5.27L21.66,8.73C21.79,8.95 21.73,9.22 21.54,9.37L19.43,11L19.5,12L19.43,13L21.54,14.63C21.73,14.78 21.79,15.05 21.66,15.27L19.66,18.73C19.54,18.95 19.27,19.04 19.05,18.95L16.56,17.95C16.04,18.34 15.5,18.68 14.87,18.93L14.5,21.58C14.46,21.82 14.25,22 14,22H10M11.25,4L10.88,6.61C9.68,6.86 8.62,7.5 7.85,8.39L5.44,7.35L4.69,8.65L6.8,10.2C6.4,11.37 6.4,12.64 6.8,13.8L4.68,15.36L5.43,16.66L7.86,15.62C8.63,16.5 9.68,17.14 10.87,17.38L11.24,20H12.76L13.13,17.39C14.32,17.14 15.37,16.5 16.14,15.62L18.57,16.66L19.32,15.36L17.2,13.81C17.6,12.64 17.6,11.37 17.2,10.2L19.31,8.65L18.56,7.35L16.15,8.39C15.38,7.5 14.32,6.86 13.12,6.62L12.75,4H11.25Z", "car": "M18.92 2C18.72 1.42 18.16 1 17.5 1H6.5C5.84 1 5.29 1.42 5.08 2L3 8V16C3 16.55 3.45 17 4 17H5C5.55 17 6 16.55 6 16V15H18V16C18 16.55 18.45 17 19 17H20C20.55 17 21 16.55 21 16V8L18.92 2M6.85 3H17.14L18.22 6.11H5.77L6.85 3M19 13H5V8H19V13M7.5 9C8.33 9 9 9.67 9 10.5S8.33 12 7.5 12 6 11.33 6 10.5 6.67 9 7.5 9M16.5 9C17.33 9 18 9.67 18 10.5S17.33 12 16.5 12C15.67 12 15 11.33 15 10.5S15.67 9 16.5 9M7 20H11V18L17 21H13V23L7 20Z", "charger": "M19.77,7.23L19.78,7.22L16.06,3.5L15,4.56L17.11,6.67C16.17,7.03 15.5,7.93 15.5,9A2.5,2.5 0 0,0 18,11.5C18.36,11.5 18.69,11.42 19,11.29V18.5A1,1 0 0,1 18,19.5A1,1 0 0,1 17,18.5V14A2,2 0 0,0 15,12H14V5A2,2 0 0,0 12,3H6A2,2 0 0,0 4,5V21H14V13.5H15.5V18.5A2.5,2.5 0 0,0 18,21A2.5,2.5 0 0,0 20.5,18.5V9C20.5,8.31 20.22,7.68 19.77,7.23M18,10A1,1 0 0,1 17,9A1,1 0 0,1 18,8A1,1 0 0,1 19,9A1,1 0 0,1 18,10M8,18V13.5H6L10,6V11H12L8,18Z", "grid": "M8.28,5.45L6.5,4.55L7.76,2H16.23L17.5,4.55L15.72,5.44L15,4H9L8.28,5.45M18.62,8H14.09L13.3,5H10.7L9.91,8H5.38L4.1,10.55L5.89,11.44L6.62,10H17.38L18.1,11.45L19.89,10.56L18.62,8M17.77,22H15.7L15.46,21.1L12,15.9L8.53,21.1L8.3,22H6.23L9.12,11H11.19L10.83,12.35L12,14.1L13.16,12.35L12.81,11H14.88L17.77,22M11.4,15L10.5,13.65L9.32,18.13L11.4,15M14.68,18.12L13.5,13.64L12.6,15L14.68,18.12Z", "prices": "M15 18.5C12.5 18.5 10.32 17.08 9.24 15H15L16 13H8.58C8.53 12.67 8.5 12.34 8.5 12S8.53 11.33 8.58 11H15L16 9H9.24C10.32 6.92 12.5 5.5 15 5.5C16.61 5.5 18.09 6.09 19.23 7.07L21 5.3C19.41 3.87 17.3 3 15 3C11.08 3 7.76 5.5 6.5 9H3L2 11H6.06C6 11.33 6 11.66 6 12S6 12.67 6.06 13H3L2 15H6.5C7.76 18.5 11.08 21 15 21C17.31 21 19.41 20.13 21 18.7L19.22 16.93C18.09 17.91 16.62 18.5 15 18.5Z", "control": "M8 13C6.14 13 4.59 14.28 4.14 16H2V18H4.14C4.59 19.72 6.14 21 8 21S11.41 19.72 11.86 18H22V16H11.86C11.41 14.28 9.86 13 8 13M8 19C6.9 19 6 18.1 6 17C6 15.9 6.9 15 8 15S10 15.9 10 17C10 18.1 9.1 19 8 19M19.86 6C19.41 4.28 17.86 3 16 3S12.59 4.28 12.14 6H2V8H12.14C12.59 9.72 14.14 11 16 11S19.41 9.72 19.86 8H22V6H19.86M16 9C14.9 9 14 8.1 14 7C14 5.9 14.9 5 16 5S18 5.9 18 7C18 8.1 17.1 9 16 9Z", "status": "M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z", "bolt": "M11 15H6L13 1V9H18L11 23V15Z", "pause": "M14,19H18V5H14M6,19H10V5H6V19Z", "plug": "M16 7V3H14V7H10V3H8V7C7 7 6 8 6 9V14.5L9.5 18V21H14.5V18L18 14.5V9C18 8 17 7 16 7M16 13.67L13.09 16.59L12.67 17H11.33L10.92 16.59L8 13.67V9.09C8 9.06 8.06 9 8.09 9H15.92C15.95 9 16 9.06 16 9.09V13.67Z", "plugOff": "M22.11 21.46L2.39 1.73L1.11 3L6.25 8.14C6.1 8.41 6 8.7 6 9V14.5L9.5 18V21H14.5V18L15.31 17.2L20.84 22.73L22.11 21.46M13.09 16.59L12.67 17H11.33L10.92 16.59L8 13.67V9.89L13.89 15.78L13.09 16.59M12.2 9L10.2 7H14V3H16V7C17 7 18 8 18 9V14.5L17.85 14.65L16 12.8V9.09C16 9.06 15.95 9 15.92 9H12.2M10 6.8L8 4.8V3H10V6.8Z", "clock": "M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z", "alert": "M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16", "check": "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z", "battery": "M12,11H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4M23,11H20V4L15,14H18V22L23,11Z", "cash": "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z", "chart": "M22,21H2V3H4V19H6V10H10V19H12V6H16V19H18V14H22V21Z", "bell": "M10 21H14C14 22.1 13.1 23 12 23S10 22.1 10 21M21 19V20H3V19L5 17V11C5 7.9 7 5.2 10 4.3V4C10 2.9 10.9 2 12 2S14 2.9 14 4V4.3C17 5.2 19 7.9 19 11V17L21 19M17 11C17 8.2 14.8 6 12 6S7 8.2 7 11V18H17V11Z", "flag": "M14.4,6H20V16H13L12.6,14H7V21H5V4H14L14.4,6M14,14H16V12H18V10H16V8H14V10L13,8V6H11V8H9V6H7V8H9V10H7V12H9V10H11V12H13V10L14,12V14M11,10V8H13V10H11M14,10H16V12H14V10Z", "sun": "M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,6.65C6.9,7.16 6.36,7.78 5.94,8.5C5.5,9.24 5.25,10 5.11,10.79L3.34,7M3.36,17L5.12,13.23C5.26,14 5.53,14.78 5.95,15.5C6.37,16.24 6.91,16.86 7.5,17.37L3.36,17M20.65,7L18.88,10.79C18.74,10 18.47,9.23 18.05,8.5C17.63,7.78 17.1,7.15 16.5,6.64L20.65,7M20.64,17L16.5,17.36C17.09,16.85 17.62,16.22 18.04,15.5C18.46,14.77 18.73,14 18.87,13.21L20.64,17M12,22L9.59,18.56C10.33,18.83 11.14,19 12,19C12.82,19 13.63,18.83 14.37,18.56L12,22Z", "home": "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z", "sleep": "M23,12H17V10L20.39,6H17V4H23V6L19.62,10H23V12M15,16H9V14L12.39,10H9V8H15V10L11.62,14H15V16M7,20H1V18L4.39,14H1V12H7V14L3.62,18H7V20Z"};
    const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;
    const shape = (name, color, small) => `<span class="shape c-${color}${small ? ' sm' : ''}">${icon(name)}</span>`;
    const $ = (id) => document.getElementById(id);
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Bounded, intuitive settings become Mushroom-style sliders. Precise
    // amounts and identifiers remain normal inputs.
    const RANGE_FIELDS = {
      soc: '%', default_soc: '%', min_choice: '%', min_soc: '%',
      force_minutes: ' min', ready_guard_margin_minutes: ' min', battery_care_soc: '%', battery_care_hours: ' h', forecast_factor: '×', max_soc: '%',
      grid_allow: ' W', delay_start_minutes: ' min', delay_stop_minutes: ' min',
      capacity_kwh: ' kWh', efficiency: '', charge_kw: ' kW', discharge_kw: ' kW',
      min_pct: '%', max_pct: '%', ev_from_pct: '%', ev_to_pct: '%',
      loss_percent: '%', stale_hours: ' h',
    };
    function rangeText(input) {
      const n = Number(input.value);
      if (input.name === 'efficiency' || input.name === 'forecast_factor') return `${Math.round(n * 100)}%`;
      return `${Number.isFinite(n) ? n : '–'}${input.dataset.unit || RANGE_FIELDS[input.name] || ''}`;
    }
    function refreshRangeValues(root = document) {
      root.querySelectorAll('input[data-mushroom-range]').forEach((input) => {
        const out = input.closest('.field') && input.closest('.field').querySelector('.range-value');
        if (out) out.textContent = rangeText(input);
        const min = Number(input.min);
        const max = Number(input.max);
        const value = Number(input.value);
        if (Number.isFinite(min) && Number.isFinite(max) && Number.isFinite(value)) {
          input.style.setProperty('--range-pos', `${Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))}%`);
        }
      });
    }
    function enhanceRangeControls(root = document) {
      root.querySelectorAll('input[type="number"]').forEach((input) => {
        if (!(input.name in RANGE_FIELDS) || !input.hasAttribute('min') || !input.hasAttribute('max')) return;
        input.type = 'range';
        input.dataset.mushroomRange = '1';
        const field = input.closest('.field');
        const label = field && field.querySelector('label');
        if (label && !label.querySelector('.range-value')) {
          const out = document.createElement('output');
          out.className = 'range-value';
          label.appendChild(out);
        }
      });
      refreshRangeValues(root);
    }
    document.addEventListener('input', (event) => {
      if (event.target.matches('input[data-mushroom-range]')) refreshRangeValues(event.target.closest('.field') || document);
    });
    document.addEventListener('change', (event) => {
      if (event.target.matches('input[data-mushroom-range]')) refreshRangeValues(event.target.closest('.field') || document);
    });

    // More chargers: every request is for the charger chosen in the bar.
    let multiCharger = false;
    let chargerSel = null;
    let chargerAdding = false;
    let chargerCars = [];
    let chargerOptionOn = false;

    async function api(method, url, body) {
      // Changes are always sent as JSON: the app refuses anything else.
      const write = method !== 'GET';
      if (multiCharger && chargerSel && !/[?&]charger=/.test(url)) url += `${url.includes('?') ? '&' : '?'}charger=${encodeURIComponent(chargerSel)}`;
      const res = await fetch(url, {
        method,
        headers: write ? { 'Content-Type': 'application/json' } : undefined,
        body: write ? JSON.stringify(body || {}) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      // Tell the unsaved-changes guard whether a save worked (unsaved.js).
      if (write && window.unsavedGuard) unsavedGuard.writeDone(res.ok, data.error || `Request failed (${res.status})`);
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      return data;
    }

    // ---------------------------------------------------------------------
    // Section definitions. Each section finds a kind of device, lets the
    // user confirm its entities, and shows the saved choice with live values.
    // ---------------------------------------------------------------------
    const SECTIONS = {
      vehicle: {
        api: 'api/vehicles',
        listKey: 'vehicles',
        noun: 'vehicle',
        intro: 'The app searches Home Assistant for electric and plug-in hybrid vehicles.',
        fields: [
          { key: 'soc_entity', opt: 'soc', label: 'Battery (SoC)', required: true },
          { key: 'range_entity', opt: 'range', label: 'Range' },
          { key: 'charging_entity', opt: 'charging', label: 'Charging' },
          { key: 'plugged_entity', opt: 'plugged', label: 'Plugged in' },
          { key: 'charge_limit_entity', opt: 'charge_limit', label: "Car's own charge limit (e.g. Target charge level)" },
          { key: 'location_entity', opt: 'location', label: 'Car location (device tracker)' },
          { key: 'person_entity', opt: 'person', label: 'Person who drives (when the car has no location)' },
        ],
        extraInputs: (c, data) => `
          ${multiCar ? `<div class="field"><label>Name in the calendar (optional)</label>
            <input name="calendar_name" maxlength="30" placeholder="e.g. renault">
            <div class="muted small">A calendar event with "car: renault" (or "auto: renault") is then only for this car. The car's name and its brand (when no other car has it) also work.</div></div>` : ''}
          <div class="two">
            <div class="field"><label>Battery capacity in kWh (needed to estimate the level when the car cannot be reached)</label>
              <input name="capacity_kwh" type="number" min="1" max="300" step="0.1" placeholder="e.g. 60"></div>
            <div class="field"><label>Car data counts as old after (hours)</label>
              <input name="stale_hours" type="number" min="0.5" max="48" step="0.5" value="3"></div>
          </div>
          <div class="field"><label>Use per 100 km in kWh (optional, for trip estimates)</label>
            <input name="consumption_kwh_100km" type="number" min="8" max="40" step="0.5" placeholder="18">
            <div class="muted small">For how much battery a trip in your calendar costs. The app learns this from your own trips (battery level when you leave and when you are back); until then it uses the car's range sensor, or this value.</div></div>
          <div class="field"><label class="check"><input type="checkbox" name="cold_correction"> Use more in the cold (trip estimates)</label>
            <div class="muted small">Below 15 °C a trip uses more battery: the app adds a percentage per degree colder, with the temperature from a weather forecast at the time of the trip. After trips at different temperatures it learns your car's own value. Not used with the car's range sensor (that already includes the weather of now).</div></div>
          <div class="two">
            <div class="field"><label>Weather forecast</label>
              <select name="weather_entity"><option value="">— automatic (the first forecast) —</option>${((data && data.weathers) || []).map((w) => `<option value="${esc(w.entity_id)}">${esc(w.name)}</option>`).join('')}</select></div>
            <div class="field"><label>Extra use per degree below 15 °C (%)</label>
              <input name="cold_extra_pct" type="number" min="0" max="5" step="0.1" placeholder="1.5"></div>
          </div>
          <div class="field"><label class="check"><input type="checkbox" name="trip_log"> Keep a trip log (real use per drive)</label>
            <div class="muted small">Every drive with its real km (from the car's odometer), the battery used and the outside temperature, also from the history Home Assistant already keeps. Shown under Activity › Trips. With enough drives the trip estimates and "Use more in the cold" use it. Only reads Home Assistant's statistics.</div></div>
          <div class="two">
            <div class="field"><label>Odometer</label>
              <select name="odometer_entity"><option value="">— automatic (found on the car) —</option>${((data && data.odometers) || []).map((w) => `<option value="${esc(w.entity_id)}">${esc(w.name)}</option>`).join('')}</select></div>
            <div class="field"><label>Outside temperature</label>
              <select name="temperature_entity"><option value="">— automatic (the car's, else an outdoor sensor) —</option>${((data && data.temperatures) || []).map((w) => `<option value="${esc(w.entity_id)}">${esc(w.name)}</option>`).join('')}</select></div>
          </div>
          <p class="muted small">Car location and person: when the car is not plugged in, the app uses them to know whether it is at home. First the car location, then the person, then a trip home in your calendar ("Naar huis"). When none of them knows, Home counts from the battery level now and shows planned charging as "if plugged in". A location that is unknown or unavailable is skipped.</p>
          <p class="muted small">When the car's cloud is down (battery level unavailable or not read for that long), the app goes on with the last level plus what the charger delivered since, and does not change the car's charge limit until the car is back.</p>`,
        extraRows: (v) => [
          ['Battery level from', { sensor: 'the car (sensor)', manual_soc: 'entered by you at plug-in', fixed_kwh: `fixed amount: ${esc(v.fixed_kwh)} kWh per session` }[v.mode || 'sensor']],
          ['Battery capacity', v.capacity_kwh ? `${esc(v.capacity_kwh)} kWh` : null],
          ['Car data old after', (v.mode || 'sensor') === 'sensor' ? `${esc(v.stale_hours ?? 3)} hours` : null],
        ],
        manual: (data) => ({
          intro: 'Pick any sensor that shows the battery level in %.',
          options: { soc: data.percent_sensors, location: data.trackers || [], person: data.persons || [] },
        }),
      },
      charger: {
        api: 'api/chargers',
        listKey: 'chargers',
        noun: 'charger',
        intro: 'The app searches Home Assistant for EV chargers. Nothing is controlled yet; this only checks what your charger offers.',
        fields: [
          { key: 'status_entity', opt: 'status', label: 'Status' },
          { key: 'power_entity', opt: 'power', label: 'Charging power', others: 'power' },
          { key: 'current_entity', opt: 'current', label: 'Charging current setting (A)' },
          { key: 'switch_entity', opt: 'switch', label: 'Start/stop switch' },
        ],
        candidateNote: (c) => c.needs_actions
          ? 'This charger has no current setting or switch in Home Assistant. Control will go through its actions (services); that is added in a later version.'
          : '',
        extraInputs: (c) => {
          const limits = (c && c.limits) || [];
          const follow = (c && c.suggested_max_entities) || [];
          const KIND = { max_charger: 'charger maximum', max_circuit: 'circuit maximum', dynamic_charger: 'live charger limit', dynamic_circuit: 'live circuit limit', output: 'output limit' };
          const enabled = limits.filter((l) => !l.disabled);
          const disabled = limits.filter((l) => l.disabled && ['max_charger', 'max_circuit'].includes(l.kind));
          const limitList = enabled.length ? `<div class="small muted">Limits found: ${enabled.map((l) => `${esc(l.name)} = ${esc(tidy(l.state))} A <span class="src">(${esc(KIND[l.kind])})</span>`).join(' · ')}</div>` : '';
          const disabledNote = disabled.length
            ? `<div class="note">This charger also has ${disabled.map((l) => `<strong>${esc(l.name)}</strong> (<code>${esc(l.entity_id)}</code>)`).join(' and ')}, but ${disabled.length > 1 ? 'they are' : 'it is'} disabled in Home Assistant. Enable ${disabled.length > 1 ? 'them' : 'it'} under Settings → Devices & services → Entities, then detect again, and the app will read the maximum current by itself.</div>`
            : '';
          return `
          <div class="two">
            <div class="field"><label>Phases</label>
              <select name="phases"><option value="3">3 phases</option><option value="1">1 phase</option></select></div>
            <div class="field"><label>Maximum current in A${follow.length ? '' : ' (optional)'}</label>
              <input name="max_current" type="number" min="6" max="80" step="1" value="${follow.length ? '' : ''}" placeholder="${c && c.suggested_max_current ? esc(c.suggested_max_current) : 'e.g. 16'}"></div>
          </div>
          <div class="field"><label>Phase used when it charges on one phase</label>
            <select name="phase"><option value="">Not known</option><option value="L1">L1</option><option value="L2">L2</option><option value="L3">L3</option></select>
            <div class="muted small">For sharing the connection with more chargers. Not known: the app keeps room on all three phases, to be safe.</div></div>
          ${follow.length ? `<label class="check"><input type="checkbox" name="follow_limits" checked> Follow the charger's own limit (now ${esc(c.suggested_max_current)} A) live</label>
            <input type="hidden" name="max_current_entities" value="${esc(follow.join(','))}">` : ''}
          ${limitList}${disabledNote}
          ${chargerOptionOn && chargerCars.length > 1 ? `<div class="field"><label>Usual car on this charger</label>
            <select name="vehicle_id"><option value="">— any —</option>${chargerCars.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('')}</select>
            <div class="muted small">When this car says it is plugged in, it is on this charger; the app still notices when the cars are the other way round.</div></div>` : ''}`;
        },
        extraRows: (c) => [
          ['Phases', `${esc(c.phases)}${c.phase ? ` (one phase: ${esc(c.phase)})` : ''}`],
          ['Maximum current', c.live && c.live.max && c.live.max.amps
            ? `${esc(tidy(c.live.max.amps))} A<div class="muted small">${c.live.max.source === 'manual' ? 'set manually' : `live from ${esc(c.live.max.source)}`}</div>`
            : null],
        ],
        afterSaved: () => `
          <div class="card" id="control-check">
            <h2>Control check</h2>
            <p class="muted small">Finds out how this charger could be controlled: which actions and entities the app would use for start/stop and for the charging current. Nothing is sent to the charger.</p>
            <div class="buttons"><button class="secondary" id="control-check-btn">Check control options</button></div>
            <div id="control-result"></div>
          </div>`,
        manual: (data) => ({
          intro: 'Pick the entities of your charger yourself. Choose at least one.',
          options: data.manual,
        }),
      },
      grid: {
        api: 'api/grid',
        listKey: 'grid',
        noun: 'grid meter',
        intro: 'The app looks for the meter that measures your home\'s connection to the grid (P1 meter, smart meter reader, load balancer), and for an existing load balancer.',
        fields: [
          { key: 'net_entity', opt: 'net', label: 'Net power (import minus export)' },
          { key: 'import_entity', opt: 'import', label: 'Import power (only if there is no net power)' },
          { key: 'export_entity', opt: 'export', label: 'Export power (only if there is no net power)' },
          { key: 'current_l1_entity', opt: 'current_l1', label: 'Current phase L1 (A)' },
          { key: 'current_l2_entity', opt: 'current_l2', label: 'Current phase L2 (A)' },
          { key: 'current_l3_entity', opt: 'current_l3', label: 'Current phase L3 (A)' },
        ],
        candidateNote: (c) => c.kind === 'load_balancer'
          ? 'This is a load balancer that also measures your grid connection. You can use it as grid meter, but a P1 meter is usually more accurate.'
          : '',
        extraInputs: (c, data) => {
          const lbs = (data && data.load_balancers) || [];
          const lbOpts = lbs.map((lb, i) =>
            `<option value="${esc(lb.device_id)}" data-name="${esc(lb.name)}" ${i === 0 && !lb.offline ? 'selected' : ''}>${esc(lb.name)}${lb.model ? ' (' + esc(lb.model) + ')' : ''}${lb.offline ? ' – offline' : ''}</option>`).join('');
          return `
          <div class="two">
            <div class="field"><label>Main fuse in A – required</label>
              <input name="main_fuse" type="number" min="6" max="200" step="1" value="25" required></div>
            <div class="field"><label>Phases</label>
              <select name="phases"><option value="3">3 phases</option><option value="1">1 phase</option></select></div>
          </div>
          <div class="field"><label>Load balancing</label>
            <select name="load_balancer">
              ${lbOpts}
              <option value="" data-name="">No load balancer</option>
              <option value="other" data-name="">Built into the charger, or not in Home Assistant</option>
            </select></div>
          ${lbScope(data)}
          <div class="note">With a load balancer, the main fuse is already protected and the app will work within its limits. Without one, the app will watch the main fuse itself using the grid meter.</div>`;
        },
        extraRows: (g) => [
          ['Main fuse', `${esc(g.main_fuse)} A`],
          ['Phases', String(g.phases)],
          ['Load balancing', g.load_balancer ? `${esc(g.load_balancer.name)}${Array.isArray(g.load_balancer.chargers) ? `<div class="muted small">protects ${g.load_balancer.chargers.length} charger${g.load_balancer.chargers.length === 1 ? '' : 's'}; the app shares the connection for the others</div>` : ''}` : 'None'],
        ],
        manual: (data) => ({
          intro: 'Pick your grid power sensor yourself: a net power sensor, or import and export sensors.',
          options: data.manual,
        }),
      },
    };

    const lastDetect = {};

    // Grid: which chargers the load balancer protects (more chargers, #29).
    function lbScope(data) {
      const list = (data && data.site_chargers) || [];
      if (list.length < 2) return '';
      return `<div class="field lb-scope"><label>Chargers the load balancer protects</label>
        ${list.map((c) => `<label class="check"><input type="checkbox" name="lb_charger" value="${esc(c.id)}" checked> ${esc(c.name)}</label>`).join('')}
        <div class="muted small">All ticked: the load balancer shares the connection and the app does not. Untick the chargers it does not protect: the app shares what is left for those.</div></div>`;
    }
    // The charger list only matters with a load balancer.
    function syncLbScope(form) {
      const sel = form.querySelector('select[name=load_balancer]');
      const box = form.querySelector('.lb-scope');
      if (sel && box) box.hidden = !sel.value;
    }
    document.addEventListener('change', (e) => {
      if (e.target && e.target.name === 'load_balancer' && e.target.form) syncLbScope(e.target.form);
    });

    // ---------- Rendering helpers ----------
    function optionLabel(o) {
      const val = o.unit ? `${tidy(o.state)} ${o.unit}` : tidy(o.state);
      return `${esc(o.name)} (${esc(val)})`;
    }

    function selectField(f, options, selected, others = []) {
      const own = new Set(options.map((o) => o.entity_id));
      const extra = others.filter((o) => !own.has(o.entity_id));
      let control;
      if (!options.length && !extra.length) {
        control = f.required
          ? '<div class="error small">None found.</div>'
          : '<div class="muted small">None found.</div>';
      } else {
        const toOpts = (list) => list.map((o) =>
          `<option value="${esc(o.entity_id)}" ${o.entity_id === selected ? 'selected' : ''}>${optionLabel(o)}</option>`).join('');
        const main = extra.length && options.length
          ? `<optgroup label="This device">${toOpts(options)}</optgroup>` : toOpts(options);
        const other = extra.length ? `<optgroup label="Other devices">${toOpts(extra)}</optgroup>` : '';
        control = `<select name="${f.key}">${f.required ? '' : '<option value="">— none —</option>'}${main}${other}</select>`;
      }
      return `<div class="field" data-key="${f.key}"><label>${esc(f.label)}${f.required ? ' – required' : ''}</label>${control}</div>`;
    }

    // Round long numbers from sensors: 9.15299987792969 -> 9.15
    function tidy(state) {
      const n = Number(state);
      if (state === '' || state == null || !Number.isFinite(n)) return String(state ?? '');
      const d = Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2;
      return String(Number(n.toFixed(d)));
    }

    function fmt(v) {
      if (!v) return '<span class="muted">not set</span>';
      const val = v.unit ? `${esc(tidy(v.state))} ${esc(v.unit)}` : esc(tidy(v.state));
      return `${val}<div class="muted small">${esc(v.entity_id)}</div>`;
    }

    function canSubmit(cfg, options) {
      const required = cfg.fields.filter((f) => f.required);
      if (required.length) return required.every((f) => (options[f.opt] || []).length);
      return cfg.fields.some((f) => (options[f.opt] || []).length);
    }

    function candidateCard(kind, c, i, data) {
      const cfg = SECTIONS[kind];
      const how = c.detected_by === 'known_integration' ? 'Known integration' : 'Recognised by its entities';
      const make = [c.manufacturer, c.model].filter(Boolean).join(' ');
      const notes = [];
      if (c.offline) notes.push(`This ${cfg.noun} is not reporting any data. It may be an old device that is still in Home Assistant.`);
      if (cfg.candidateNote && cfg.candidateNote(c)) notes.push(cfg.candidateNote(c));
      const others = (f) => (f.others && data.manual ? data.manual[f.others] || [] : []);
      return `
        <form class="card" data-kind="${kind}" data-index="${i}">
          <h2>${esc(c.name)}</h2>
          <p>${c.offline ? '<span class="chip offline">Offline</span>' : ''}<span class="chip">${esc(c.integration)}</span><span class="chip">${esc(how)}</span>
            ${make ? `<span class="muted small">${esc(make)}</span>` : ''}</p>
          ${cfg.fields.map((f) => selectField(f, c.options[f.opt] || [], c.suggested[f.opt], others(f))).join('')}
          ${notes.map((n) => `<div class="note">${esc(n)}</div>`).join('')}
          ${cfg.extraInputs(c, data)}
          <div class="buttons"><button class="primary" type="submit" ${canSubmit(cfg, c.options) ? '' : 'disabled'}>Use this ${cfg.noun}</button></div>
          <div class="error form-error" hidden></div>
        </form>`;
    }

    function manualCard(kind, data) {
      const cfg = SECTIONS[kind];
      const m = cfg.manual(data);
      return `
        <form class="card" data-kind="${kind}" data-index="manual">
          <p class="muted">${esc(m.intro)}</p>
          <div class="field"><label>Name</label><input name="name" placeholder="My ${cfg.noun}"></div>
          ${cfg.fields.map((f) => selectField(f, m.options[f.opt] || [], null)).join('')}
          ${cfg.extraInputs(null, data)}
          <div class="buttons"><button class="primary" type="submit" ${canSubmit(cfg, m.options) ? '' : 'disabled'}>Save</button></div>
          <div class="error form-error" hidden></div>
        </form>`;
    }

    // ---------- Car without integration ----------
    function noIntegrationCard() {
      return `
        <form class="card" id="noint-form">
          <h2>No car integration?</h2>
          <p class="muted small">The app can still plan. It follows plugging in and out through the charger, and counts the energy charged with the charger's power sensor (Charger tab).</p>
          <div class="field"><label>Name</label><input name="name" placeholder="My vehicle"></div>
          <label class="check"><input type="radio" name="mode" value="manual_soc" checked> I enter the battery level myself when I plug in</label>
          <label class="check"><input type="radio" name="mode" value="fixed_kwh"> Charge a fixed amount each time</label>
          <div class="two">
            <div class="field" id="noint-capacity"><label>Battery capacity in kWh</label><input name="capacity_kwh" type="number" min="1" max="300" step="0.1" placeholder="e.g. 60"></div>
            <div class="field" id="noint-fixed" hidden><label>Amount per session in kWh</label><input name="fixed_kwh" type="number" min="1" max="150" step="0.5" placeholder="e.g. 20"></div>
          </div>
          <div class="buttons"><button class="primary" type="submit">Use this</button></div>
          <div class="error form-error" hidden></div>
        </form>`;
    }

    function wireNoIntegration() {
      const f = $('noint-form');
      f.addEventListener('change', () => {
        const fixed = f.mode.value === 'fixed_kwh';
        $('noint-fixed').hidden = !fixed;
        $('noint-capacity').querySelector('label').textContent = fixed ? 'Battery capacity in kWh (optional)' : 'Battery capacity in kWh';
      });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = f.querySelector('.form-error');
        errBox.hidden = true;
        try {
          const r = await api('POST', 'api/vehicles', {
            mode: f.mode.value, name: f.name.value || 'My vehicle',
            capacity_kwh: f.capacity_kwh.value, fixed_kwh: f.fixed_kwh.value,
            ...vehicleTarget(),
          });
          if (r.vehicle) { vehicleAdding = false; vehicleSel = r.vehicle.id; }
          formFilled.vehicle = false;
          $('vehicle-results').innerHTML = '';
          loadSaved('vehicle');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    }

    // ---------- More than one car (an option, off by default) ----------
    let multiCar = false;
    let vehicleSel = null; // id of the car shown in Settings › Vehicle
    let vehicleAdding = false; // "Add a car" pressed: the forms are for a new car

    function vehicleTarget() {
      return vehicleAdding ? { add: true } : (vehicleSel ? { id: vehicleSel } : {});
    }

    function multiCarCard(data) {
      const box = $('vehicle-multi');
      if (!box) return;
      const list = data.vehicles || [];
      if (!list.length) { box.innerHTML = ''; return; }
      const unused = list.filter((v) => !v.used);
      const chips = multiCar ? `
        <div class="buttons car-picker">
          ${list.map((v) => `<button type="button" class="${!vehicleAdding && v.id === vehicleSel ? 'primary' : 'secondary'}" data-car="${esc(v.id)}">${icon('car')}<span>${esc(v.name)}</span></button>`).join('')}
          ${list.length < (data.max_vehicles || 6) ? `<button type="button" class="${vehicleAdding ? 'primary' : 'secondary'}" data-car-add>+ Add a car</button>` : ''}
        </div>
        ${list.length > 1 ? `<p class="muted small">The app recognises the connected car by each car's <strong>Plugged in</strong> sensor. A car without one is recognised when no other car says it is plugged in. When the app is not sure, Home asks you which car is connected.</p>` : '<p class="muted small">Add your other car with <strong>+ Add a car</strong>.</p>'}` : '';
      box.innerHTML = `
        <div class="card">
          <label class="check"><input type="checkbox" id="multi-car" ${multiCar ? 'checked' : ''}> I have more than one car</label>
          <p class="muted small">For more than one car on this charger: the app recognises which car is connected and plans for that car. Leave it off with one car.</p>
          ${!multiCar && unused.length ? `<p class="muted small">${unused.length} other car${unused.length > 1 ? 's are' : ' is'} saved but not used while this is off.</p>` : ''}
          ${chips}
        </div>`;
      $('multi-car').onchange = async (e) => {
        try {
          await api('POST', 'api/vehicles/multi', { enabled: e.target.checked });
        } catch (err) {
          e.target.checked = !e.target.checked;
          alert(err.message);
          return;
        }
        vehicleAdding = false;
        loadSaved('vehicle');
      };
      box.querySelectorAll('[data-car]').forEach((b) => {
        b.onclick = () => {
          vehicleAdding = false;
          vehicleSel = b.dataset.car;
          formFilled.vehicle = false;
          $('vehicle-results').innerHTML = '';
          loadSaved('vehicle');
        };
      });
      const add = box.querySelector('[data-car-add]');
      if (add) add.onclick = () => {
        vehicleAdding = true;
        formFilled.vehicle = false;
        $('vehicle-results').innerHTML = '';
        const f = $('noint-form');
        if (f) f.reset();
        loadSaved('vehicle');
      };
    }

    // ---------- More than one charger (an option, off by default) ----------
    function multiChargerCard(data, on) {
      const box = $('charger-multi');
      if (!box) return;
      const list = data.chargers || [];
      if (!list.length) { box.innerHTML = ''; return; }
      const unused = list.filter((c) => !c.used);
      box.innerHTML = `
        <div class="card">
          <label class="check"><input type="checkbox" id="multi-charger" ${on ? 'checked' : ''}> I have more than one charger</label>
          <p class="muted small">For more than one charger at home: every charger gets its own plan and control. When the connection is too small for all of them, the car with the least room to spare goes first (it leaves soonest for what it still needs) and the rest is shared. Leave it off with one charger.</p>
          ${!on && unused.length ? `<p class="muted small">${unused.length} other charger${unused.length > 1 ? 's are' : ' is'} saved but not used while this is off.</p>` : ''}
          ${on ? `<div class="buttons car-picker">
            ${list.map((c) => `<button type="button" class="${!chargerAdding && c.id === chargerSel ? 'primary' : 'secondary'}" data-charger="${esc(c.id)}">${icon('charger')}<span>${esc(c.name)}</span></button>`).join('')}
            ${list.length < (data.max_chargers || 4) ? `<button type="button" class="${chargerAdding ? 'primary' : 'secondary'}" data-charger-add>+ Add a charger</button>` : ''}
          </div>
          <p class="muted small">The charger you choose here (or in the bar at the top) is the one Home, Plan, Rules and Activity show.</p>` : ''}
        </div>`;
      $('multi-charger').onchange = async (e) => {
        try {
          await api('POST', 'api/chargers/multi', { enabled: e.target.checked });
        } catch (err) {
          e.target.checked = !e.target.checked;
          alert(err.message);
          return;
        }
        chargerAdding = false;
        await loadChargerBar();
        loadSaved('charger');
      };
      box.querySelectorAll('[data-charger]').forEach((b) => {
        b.onclick = () => selectCharger(b.dataset.charger);
      });
      const add = box.querySelector('[data-charger-add]');
      if (add) add.onclick = () => {
        chargerAdding = true;
        formFilled.charger = false;
        $('charger-results').innerHTML = '';
        loadSaved('charger');
      };
    }

    // The bar at the top: which charger the pages show.
    async function loadChargerBar() {
      const bar = $('charger-bar');
      try {
        const d = await api('GET', 'api/chargers?charger=');
        chargerCars = d.cars || [];
        const used = (d.chargers || []).filter((c) => c.used);
        multiCharger = !!d.multi_charger && used.length > 1;
        if (!used.some((c) => c.id === chargerSel)) chargerSel = used.length ? used[0].id : null;
        if (!multiCharger) { bar.hidden = true; bar.innerHTML = ''; return; }
        bar.hidden = false;
        bar.innerHTML = used.map((c) => `<button type="button" class="charger-chip${c.id === chargerSel ? ' active' : ''}" data-bar="${esc(c.id)}">${icon('charger')}<span>${esc(c.name)}</span></button>`).join('');
        bar.querySelectorAll('[data-bar]').forEach((b) => { b.onclick = () => selectCharger(b.dataset.bar); });
      } catch {
        bar.hidden = true;
      }
    }

    function selectCharger(id) {
      chargerAdding = false;
      chargerSel = id;
      formFilled.charger = false;
      if ($('charger-results')) $('charger-results').innerHTML = '';
      document.querySelectorAll('#charger-bar [data-bar]').forEach((b) => b.classList.toggle('active', b.dataset.bar === id));
      for (const k of Object.keys(SECTIONS)) formFilled[k] = false;
      loadSaved('charger');
      showTab(currentShow);
    }

    // ---------- Section flow ----------
    function sectionShell(kind) {
      const cfg = SECTIONS[kind];
      $('tab-' + kind).innerHTML = `
        ${kind === 'vehicle' ? '<div id="vehicle-multi"></div>' : ''}${kind === 'charger' ? '<div id="charger-multi"></div>' : ''}
        <div class="card" id="${kind}-intro">
          <h2>Find your ${cfg.noun}</h2>
          <p class="muted">${esc(cfg.intro)}</p>
          <div class="buttons"><button class="primary" id="${kind}-detect">Detect ${cfg.noun}s</button></div>
          <div id="${kind}-error" class="error" hidden></div>
        </div>
        ${kind === 'vehicle' ? noIntegrationCard() : ''}
        <div id="${kind}-results"></div>
        <div id="${kind}-saved"></div>
        <div id="${kind}-extra"></div>`;
      $(`${kind}-detect`).addEventListener('click', () => detect(kind));
      if (kind === 'vehicle') wireNoIntegration();
    }

    // Forms already filled with the saved settings, per section.
    const formFilled = {};
    const savedItems = {};

    async function loadSaved(kind) {
      const cfg = SECTIONS[kind];
      const box = $(`${kind}-saved`);
      try {
        const data = await api('GET', cfg.api);
        let list = data[cfg.listKey];
        if (kind === 'vehicle') {
          multiCar = !!data.multi_car;
          if (!multiCar) vehicleAdding = false;
          if (list.length && !list.some((v) => v.id === vehicleSel)) vehicleSel = list[0].id;
          if (!multiCar && list.length) vehicleSel = list[0].id;
          multiCarCard(data);
          if (vehicleAdding) {
            $(`${kind}-intro`).querySelector('h2').textContent = 'Add a car';
            list = [];
          } else {
            $(`${kind}-intro`).querySelector('h2').textContent = `Find your ${cfg.noun}`;
            list = list.filter((v) => v.id === vehicleSel);
          }
        }
        if (kind === 'charger') {
          if (data.cars) chargerCars = data.cars;
          const on = !!data.multi_charger;
          chargerOptionOn = on;
          if (!on) chargerAdding = false;
          multiCharger = on && list.filter((c) => c.used).length > 1;
          if (list.length && !list.some((c) => c.id === chargerSel && c.used)) chargerSel = (list.find((c) => c.used) || list[0]).id;
          multiChargerCard({ ...data, chargers: list }, on);
          if (chargerAdding) {
            $(`${kind}-intro`).querySelector('h2').textContent = 'Add a charger';
            list = [];
          } else {
            $(`${kind}-intro`).querySelector('h2').textContent = `Find your ${cfg.noun}`;
            list = list.filter((c) => c.id === chargerSel);
          }
        }
        if (!list.length) {
          box.innerHTML = '';
          formFilled[kind] = false;
          $(`${kind}-intro`).hidden = false;
          if ($('noint-form') && kind === 'vehicle') $('noint-form').hidden = false;
          return;
        }
        const item = list[0];
        $(`${kind}-intro`).hidden = true;
        if ($('noint-form') && kind === 'vehicle') $('noint-form').hidden = true;
        const liveRows = cfg.fields.map((f) =>
          `<div class="row"><span class="label">${esc(f.label)}</span><span class="value">${fmt(item.live[f.opt])}</span></div>`).join('');
        const extra = cfg.extraRows(item).map(([label, val]) =>
          `<div class="row"><span class="label">${esc(label)}</span><span class="value">${val ?? '<span class="muted">not set</span>'}</span></div>`).join('');
        box.innerHTML = `
          <div class="card">
            <h2>Now · ${esc(item.name)}</h2>
            <p class="muted small">${item.integration ? 'Integration: ' + esc(item.integration) : 'Chosen manually'}</p>
            ${liveRows}${extra}
            <div class="buttons">
              <button class="secondary" data-act="remove">Remove ${esc(cfg.noun)} settings</button>
            </div>
          </div>`;
        if (cfg.afterSaved) {
          box.insertAdjacentHTML('beforeend', cfg.afterSaved(item));
          const btn = box.querySelector('#control-check-btn');
          if (btn) btn.onclick = runControlCheck;
        }
        // The settings are shown as a form right away, filled with what is saved.
        savedItems[kind] = item;
        if (!formFilled[kind]) {
          formFilled[kind] = true;
          if ($('noint-form') && kind === 'vehicle') $('noint-form').hidden = !(item.mode && item.mode !== 'sensor');
          await detect(kind, item);
        }
        box.querySelector('[data-act=remove]').onclick = async () => {
          if (!confirm(`Remove this ${cfg.noun} from the app?`)) return;
          await api('DELETE', (kind === 'vehicle' || kind === 'charger') && item.id ? `${cfg.api}?id=${encodeURIComponent(item.id)}` : cfg.api);
          if (kind === 'vehicle') vehicleSel = null;
          if (kind === 'charger') { chargerSel = null; await loadChargerBar(); }
          $(`${kind}-results`).innerHTML = '';
          formFilled[kind] = false;
          savedItems[kind] = null;
          loadSaved(kind);
        };
      } catch (err) {
        box.innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      }
    }

    // "Change": fill the forms with what is saved now, so nothing has to be
    // entered again. Nothing is saved until you press the save button.
    function setValue(form, name, value) {
      const el = form.querySelector(`[name="${name}"]`);
      if (!el || value == null || value === '') return;
      if (el.tagName === 'SELECT' && ![...el.options].some((o) => o.value === String(value))) {
        el.insertAdjacentHTML('beforeend', `<option value="${esc(value)}">${esc(value)} (saved)</option>`);
      }
      el.value = String(value);
    }

    function prefill(kind, saved) {
      const cfg = SECTIONS[kind];
      const box = $(`${kind}-results`);
      if (kind === 'vehicle' && saved.mode && saved.mode !== 'sensor') {
        const f = $('noint-form');
        if (!f) return;
        f.querySelector(`input[name=mode][value="${saved.mode}"]`).checked = true;
        setValue(f, 'name', saved.name);
        setValue(f, 'capacity_kwh', saved.capacity_kwh);
        setValue(f, 'fixed_kwh', saved.fixed_kwh);
        f.dispatchEvent(new Event('change'));
        return;
      }
      const cands = (lastDetect[kind] && lastDetect[kind].candidates) || [];
      const idx = saved.device_id ? cands.findIndex((c) => c.device_id === saved.device_id) : -1;
      let form = idx >= 0 ? box.querySelector(`form[data-index="${idx}"]`) : null;
      if (!form) {
        form = box.querySelector('form[data-index="manual"]');
        if (!form) return;
        form.closest('details').open = true;
        setValue(form, 'name', saved.name);
      }
      for (const f of cfg.fields) {
        const el = form.querySelector(`[name="${f.key}"]`);
        if (el) el.value = '';
        else if (saved[f.key]) {
          // Not found now; keep the saved entity as a choice.
          const html = `<label>${esc(f.label)}</label><select name="${f.key}"><option value="">— none —</option></select>`;
          const div = form.querySelector(`.field[data-key="${f.key}"]`);
          if (div) div.innerHTML = html;
          else form.querySelector('.buttons').insertAdjacentHTML('beforebegin', `<div class="field">${html}</div>`);
        }
        setValue(form, f.key, saved[f.key]);
      }
      for (const name of ['capacity_kwh', 'phases', 'phase', 'max_current', 'main_fuse', 'stale_hours', 'calendar_name', 'vehicle_id', 'consumption_kwh_100km', 'weather_entity', 'cold_extra_pct', 'odometer_entity', 'temperature_entity']) setValue(form, name, saved[name]);
      const cold = form.querySelector('input[name=cold_correction]');
      if (cold) cold.checked = saved.cold_correction !== false; // on by default (#61)
      const tlog = form.querySelector('input[name=trip_log]');
      if (tlog) tlog.checked = saved.trip_log !== false;
      const follow = form.querySelector('input[name=follow_limits]');
      if (follow) follow.checked = (saved.max_current_entities || []).length > 0;
      if (kind === 'grid') {
        const lb = saved.load_balancer;
        setValue(form, 'load_balancer', lb ? (lb.type === 'other' ? 'other' : lb.device_id) : '');
        if (!lb) form.querySelector('select[name=load_balancer]').value = '';
        const scope = lb && Array.isArray(lb.chargers) ? lb.chargers : null;
        form.querySelectorAll('input[name=lb_charger]').forEach((el) => { el.checked = !scope || scope.includes(el.value); });
        syncLbScope(form);
      }
      form.dataset.mine = '1';
      const btn = form.querySelector('button[type=submit]');
      if (btn) btn.textContent = 'Save';
    }

    // With saved settings: show only the form with them; other devices and
    // choosing manually go under "Use a different …".
    function tidySavedForm(kind) {
      const cfg = SECTIONS[kind];
      const box = $(`${kind}-results`);
      const mine = box.querySelector('form[data-mine]') || (box.querySelector('details form[data-mine]'));
      const header = box.querySelector(':scope > p, :scope > .card:not(form):not(details)');
      if (header) header.remove();
      const others = [...box.children].filter((el) => el !== mine && !(mine && el.contains(mine)));
      const wrap = document.createElement('details');
      wrap.className = 'card';
      wrap.innerHTML = `<summary>Use a different ${esc(cfg.noun)} or choose the entities yourself</summary>`;
      others.forEach((el) => {
        if (el.tagName === 'DETAILS') { el.open = true; el.classList.remove('card'); el.querySelector('summary') && el.querySelector('summary').remove(); }
        wrap.appendChild(el);
      });
      if (mine && mine.closest('details')) {
        // The saved settings were chosen manually: keep that form visible.
        const d = mine.closest('details');
        box.insertBefore(mine, box.firstChild);
        if (!d.querySelector('form')) d.remove();
      }
      box.insertAdjacentHTML('afterbegin', `<h2 class="section-title">Settings</h2>`);
      if (wrap.children.length > 1) box.appendChild(wrap);
      box.insertAdjacentHTML('beforeend', `<div class="buttons"><button class="secondary" type="button" data-act="redetect">Search again</button></div>`);
      box.querySelector('[data-act=redetect]').onclick = () => detect(kind, savedItems[kind]);
    }

    async function detect(kind, saved) {
      const cfg = SECTIONS[kind];
      const btn = $(`${kind}-detect`);
      btn.disabled = true;
      btn.textContent = 'Searching…';
      $(`${kind}-error`).hidden = true;
      try {
        const data = await api('GET', `${cfg.api}/detect`);
        if (kind === 'grid') {
          const ch = await api('GET', 'api/chargers?charger=').catch(() => null);
          data.site_chargers = ch && ch.multi_charger ? (ch.chargers || []).filter((c) => c.used !== false) : [];
        }
        lastDetect[kind] = data;
        const n = data.candidates.length;
        const header = n
          ? `<p class="muted">${n} ${cfg.noun}${n > 1 ? 's' : ''} found. Check the suggested entities and choose one.</p>`
          : `<div class="card"><h2>No ${cfg.noun} found</h2><p class="muted">Nothing recognisable was found. You can choose the entities yourself below.</p></div>`;
        $(`${kind}-results`).innerHTML = header +
          data.candidates.map((c, i) => candidateCard(kind, c, i, data)).join('') +
          `<details class="card" ${n ? '' : 'open'}><summary>Not listed? Choose manually</summary>${manualCard(kind, data)}</details>`;
        $(`${kind}-results`).querySelectorAll('form').forEach((f) => { f.addEventListener('submit', save); if (kind === 'grid') syncLbScope(f); });
        if (saved) {
          $(`${kind}-intro`).hidden = true;
          prefill(kind, saved);
          tidySavedForm(kind);
        }
      } catch (err) {
        $(`${kind}-error`).textContent = err.message;
        $(`${kind}-error`).hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Detect again';
      }
    }

    async function save(e) {
      e.preventDefault();
      const form = e.target;
      const kind = form.dataset.kind;
      const cfg = SECTIONS[kind];
      const data = Object.fromEntries(new FormData(form));
      if ('follow_limits' in data || form.querySelector('input[name=follow_limits]')) {
        if (!form.querySelector('input[name=follow_limits]').checked) data.max_current_entities = '';
        delete data.follow_limits;
      }
      const lbSelect = form.querySelector('select[name=load_balancer]');
      if (lbSelect) data.load_balancer_name = lbSelect.selectedOptions[0].dataset.name || '';
      const lbBoxes = [...form.querySelectorAll('input[name=lb_charger]')];
      delete data.lb_charger;
      if (lbBoxes.length) data.load_balancer_chargers = lbBoxes.every((el) => el.checked) ? 'all' : lbBoxes.filter((el) => el.checked).map((el) => el.value);
      if (form.dataset.index !== 'manual') {
        const c = lastDetect[kind].candidates[Number(form.dataset.index)];
        data.name = c.name;
        data.device_id = c.device_id;
        data.integration = c.integration;
      }
      const errBox = form.querySelector('.form-error');
      if (kind === 'vehicle') Object.assign(data, vehicleTarget());
      if (form.querySelector('input[name=cold_correction]')) data.cold_correction = form.querySelector('input[name=cold_correction]').checked;
      if (form.querySelector('input[name=trip_log]')) data.trip_log = form.querySelector('input[name=trip_log]').checked;
      if (kind === 'charger') Object.assign(data, chargerAdding ? { add: true } : (chargerSel ? { id: chargerSel } : {}));
      try {
        const r = await api('POST', cfg.api, data);
        if (kind === 'vehicle' && r.vehicle) { vehicleAdding = false; vehicleSel = r.vehicle.id; }
        if (kind === 'charger' && r.charger) { chargerAdding = false; chargerSel = r.charger.id; await loadChargerBar(); }
        formFilled[kind] = false;
        await loadSaved(kind);
        const okBtn = $(`${kind}-results`).querySelector('form[data-mine] button[type=submit]');
        if (okBtn) { okBtn.insertAdjacentHTML('afterend', ' <span class="ok small">Saved.</span>'); }
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    }

    // ---------- Overview ----------
    let lastPlan = null;

    const NOTE_TEXT = {
      missing_data: 'The battery level or battery capacity is missing. Set the capacity in Settings › Vehicle.',
      already_at_target: 'The battery is already at or above the target. No charging needed.',
      prices_incomplete: 'Prices are not known all the way to the deadline yet. The plan uses the known prices and updates when new prices are published (usually around 13:00).',
      not_enough_known_time: 'Not enough known price blocks before the deadline to reach the target yet.',
      not_enough_time: 'Not enough time before the deadline to reach the target. The plan charges in every available block.',
      enter_soc: 'Enter the current battery level above to get a plan.',
      fixed_waiting: 'Waiting for the car to be plugged in. The plan starts when charging a new session.',
      no_departure: 'No departure planned. The plan uses the cheapest known blocks and the default battery level, without a deadline.',
      calendar_error: 'The calendar could not be read and no recent confirmed events are available; check your departure. Other departure sources are still used.',
      calendar_cached: 'The calendar is temporarily unavailable. The plan uses previously confirmed events for at most 24 hours; recent changes or cancellations may be missing.',
      uses_forecast: 'Part of the plan is in hours with only a forecast price (striped bars). The app never charges on a forecast: the plan is recalculated as soon as the real prices are published (usually around 13:00 for the next day). Forecast prices include the safety margin set in Settings › Prices.',
      forecast_error: 'The price forecast could not be read; the plan uses the real prices only.',
      solar_only: 'Solar only: the plan only uses the expected solar surplus, nothing from the grid. Charge now, the minimum battery level and preconditioning still work. Change this under Quick choices.',
      solar_forecast_error: 'The solar forecast could not be read; the plan counts on no sun. Charging on surplus still works.',
      guest: 'Guest charging is on: no plan is shown until the guest has unplugged.',
      charge_on: 'Charge now is on: the charger charges until you press Stop or the car is unplugged. No plan is shown meanwhile.',
      below_minimum: 'The battery is below your minimum (Settings › Rules): that part is charged right away (purple), the rest as planned.',
      minimum_not_reached: 'The minimum cannot be reached before the departure in between with the known prices and time. The plan charges as much as fits.',
    };

    function tzFmt(ms, opts) {
      // Before the first plan (setup wizard, Settings opened first) the browser's time zone is used.
      const tz = (lastPlan && lastPlan.time_zone) || undefined;
      return new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...opts }).format(new Date(ms));
    }
    const hm = (ms) => tzFmt(ms, { hour: '2-digit', minute: '2-digit' });
    const dayHm = (ms) => tzFmt(ms, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    const money = (v) => {
      if (v == null) return '–';
      try {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: lastPlan.currency || 'EUR' }).format(v);
      } catch {
        return Number(v).toFixed(2);
      }
    };

    function niceTicks(min, max, count = 4) {
      const span = max - min || 1;
      const raw = span / count;
      const mag = 10 ** Math.floor(Math.log10(raw));
      const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
      const ticks = [];
      const top = Math.ceil(max / step) * step;
      for (let v = Math.floor(min / step) * step; v <= top + step * 0.001; v += step) ticks.push(+v.toFixed(6));
      return ticks;
    }

    // Length of the current price block (older or forecast blocks can differ).
    function blockMinutes(prices) {
      const now = Date.now();
      const p = prices.find((x) => x.start <= now && now < x.end) || prices.find((x) => !x.forecast) || prices[0];
      return (p.end - p.start) / 60000;
    }

    // How far back the chart looks: 12 hours comes with the plan; longer is
    // fetched once (api/past) and put in front of it. Kept in this browser.
    const PAST_RANGES = [[12, '12 h'], [24, '24 h'], [72, '3 days'], [168, '7 days']];
    let pastHours = 12;
    try {
      const saved = Number(localStorage.getItem('scp-chart-past'));
      if (PAST_RANGES.some(([h]) => h === saved)) pastHours = saved;
    } catch { /* private window */ }
    let pastData = null; // { hours, before, at, prices, charged }

    // How far Looking ahead (Home) and the departures (Plan) look: 24 hours
    // (#52), 7, 14 or 30 days. Kept in this browser, like the chart range (#4).
    // The value is in days, so 24 hours is 1. Plan has no 24 hours: it then
    // shows 7 days (a departure list of one day says little).
    const AHEAD_RANGES = [[1, '24 hours'], [7, '7 days'], [14, '14 days'], [30, '30 days']];
    let aheadDays = 7;
    try {
      const saved = Number(localStorage.getItem('scp-ahead-days'));
      if (AHEAD_RANGES.some(([d]) => d === saved)) aheadDays = saved;
    } catch { /* private window */ }
    const planAheadDays = () => Math.max(7, aheadDays);
    function aheadButtonsHtml(plan = false) {
      const on = plan ? planAheadDays() : aheadDays;
      return `<div class="range ahead-range" role="group" aria-label="How far ahead">${AHEAD_RANGES.filter(([d]) => !plan || d >= 7).map(([d, label]) =>
        `<button type="button" data-ahead="${d}" aria-pressed="${d === on}">${label}</button>`).join('')}</div>`;
    }
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.ahead-range button[data-ahead]');
      if (!b || Number(b.dataset.ahead) === aheadDays) return;
      aheadDays = Number(b.dataset.ahead);
      try { localStorage.setItem('scp-ahead-days', String(aheadDays)); } catch { /* private window */ }
      document.querySelectorAll('.ahead-range button').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.ahead) === (x.closest('#tab-departures') ? planAheadDays() : aheadDays))));
      const card = document.getElementById('next-goal-card');
      if (card && lastPlan) card.outerHTML = nextGoalHtml(lastPlan);
      if (!$('tab-departures') || !$('tab-departures').hidden) loadDepartures();
    });

    function pastButtonsHtml() {
      return `<div class="range" id="chart-range" role="group" aria-label="How far back">${PAST_RANGES.map(([h, label]) =>
        `<button type="button" data-hours="${h}" aria-pressed="${h === pastHours}">${label}</button>`).join('')}</div>`;
    }

    document.addEventListener('click', (e) => {
      const b = e.target.closest('#chart-range button[data-hours]');
      if (!b || Number(b.dataset.hours) === pastHours) return;
      pastHours = Number(b.dataset.hours);
      try { localStorage.setItem('scp-chart-past', String(pastHours)); } catch { /* private window */ }
      document.querySelectorAll('#chart-range button').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.hours) === pastHours)));
      if (lastPlan) { drawChart(lastPlan); loadPast(lastPlan); }
    });

    // The plan with the older prices and charging in front of it.
    function withPast(d) {
      if (pastHours === 12 || !pastData || pastData.hours !== pastHours || !d.prices.length || pastData.before !== d.prices[0].start) return d;
      const first = d.prices[0].start;
      return {
        ...d,
        prices: pastData.prices.filter((p) => p.end <= first).concat(d.prices),
        charged: pastData.charged.filter((c) => c.start < first).concat(d.charged || []),
      };
    }

    async function loadPast(d) {
      if (pastHours === 12 || !d || !d.prices.length) return;
      const before = d.prices[0].start;
      if (pastData && pastData.hours === pastHours && pastData.before === before && Date.now() - pastData.at < 5 * 60000) return;
      const hours = pastHours;
      try {
        const r = await api('GET', `api/past?hours=${hours}&before=${before}`);
        if (hours !== pastHours) return;
        pastData = { ...r, hours, before, at: Date.now() };
        if (lastPlan === d) drawChart(d);
      } catch { /* the chart keeps its 12 hours */ }
    }

    function drawChart(plan) {
      const wrap = $('chart');
      if (!wrap || !plan.prices.length) return;
      const d = withPast(plan);
      const W = Math.max(320, wrap.clientWidth);
      const H = 272;
      // Three dedicated marker lanes prevent "now", "safe start" and
      // "ready by" from colliding when they are only minutes apart.
      const m = { l: 44, r: 8, t: 46, b: 28 };
      const iw = W - m.l - m.r;
      const ih = H - m.t - m.b;
      const t0 = d.prices[0].start;
      const t1 = d.prices[d.prices.length - 1].end;
      const X = (t) => m.l + ((t - t0) / (t1 - t0)) * iw;
      const vals = d.prices.map((p) => p.total);
      const ticks = niceTicks(Math.min(0, ...vals), Math.max(...vals));
      const y0v = ticks[0];
      const y1v = ticks[ticks.length - 1];
      const Y = (v) => m.t + ih - ((v - y0v) / (y1v - y0v)) * ih;
      const planned = new Set(d.plan.blocks.map((b) => (d.prices.find((p) => p.start <= b.start && b.start < p.end) || {}).start));
      // Expected charging after the next trip (orange; not steered).
      const expBlocks = d.next ? d.next.expected_blocks || (d.next.expected ? d.next.expected.blocks : []) : [];
      const expected = new Set(expBlocks.map((b) => (d.prices.find((p) => p.start <= b.start && b.start < p.end) || {}).start));
      // What was really charged in past blocks (yellow).
      const charged = new Map((d.charged || []).map((c) => [c.start, c.kwh]));

      // Bar width per block: real prices can be per 15 minutes, a forecast per hour.
      let bars = '';
      d.prices.forEach((p, i) => {
        const slot = X(p.end) - X(p.start);
        const gap = slot > 4 ? 2 : slot > 2 ? 1 : 0;
        const bw = Math.max(0.5, Math.min(24, slot - gap));
        const x = X(p.start) + (slot - bw) / 2;
        const top = Math.min(Y(p.total), Y(0));
        const h = Math.max(1, Math.abs(Y(p.total) - Y(0)));
        const isPlanned = planned.has(p.start);
        // Forecast prices are striped, so they differ from the (faded) past.
        const blk = isPlanned ? d.plan.blocks.find((b) => p.start <= b.start && b.start < p.end) : null;
        const onSolar = blk && blk.solar_kwh > blk.kwh / 2;
        // Charging for a minimum (always-minimum, Quick minimum, Ready-for minimum): purple.
        const forMin = blk && (blk.min_kwh || 0) >= blk.kwh / 2;
        // Charging above the Battery care level (#39): green.
        const forCare = blk && !forMin && !onSolar && (blk.care_kwh || 0) >= blk.kwh / 2;
        const planColor = forMin ? 'var(--minimum)' : onSolar ? 'var(--solar)' : forCare ? 'var(--care)' : 'var(--accent)';
        const isExp = !isPlanned && expected.has(p.start);
        const expMin = isExp && expBlocks.some((b) => p.start <= b.start && b.start < p.end && (b.min_kwh || 0) >= b.kwh / 2);
        const didCharge = charged.has(p.start);
        const fill = didCharge ? 'var(--charged)' : p.forecast
          ? (isPlanned ? (forMin ? 'url(#fc-min)' : onSolar ? 'url(#fc-sol)' : forCare ? 'url(#fc-care)' : 'url(#fc-plan)') : expMin ? 'url(#fc-min)' : isExp ? 'url(#fc-exp)' : 'url(#fc-bar)')
          : isPlanned ? planColor : expMin ? 'var(--minimum)' : isExp ? 'var(--expected)' : 'var(--bar)';
        const past = p.end <= Date.now() && !didCharge ? ' opacity="0.45"' : '';
        const r = Math.min(4, bw / 2);
        // Rounded at the data end, square at the baseline.
        const up = p.total >= 0;
        const path = up
          ? `M${x},${top + h} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${top + h} Z`
          : `M${x},${top} V${top + h - r} Q${x},${top + h} ${x + r},${top + h} H${x + bw - r} Q${x + bw},${top + h} ${x + bw},${top + h - r} V${top} Z`;
        const outline = p.forecast ? ` stroke="${isPlanned ? 'var(--accent)' : isExp ? 'var(--expected)' : 'var(--bar)'}" stroke-width="1"` : '';
        bars += `<path d="${path}" fill="${fill}"${past}${outline}/>`;
        bars += `<rect class="hit" data-i="${i}" x="${X(p.start)}" y="${m.t}" width="${slot}" height="${ih}" fill="transparent"/>`;
      });

      // Battery actions as a thin band under the bars.
      let batteryMarks = '';
      if (d.battery && d.battery.actions) {
        const col = { charge: 'var(--battery)', hold: 'var(--muted)', no_discharge: 'var(--muted)' };
        for (const a of d.battery.actions) {
          if (!col[a.action] || a.end <= t0 || a.start >= t1) continue;
          batteryMarks += `<rect x="${X(Math.max(a.start, t0)).toFixed(1)}" y="${(Y(0) - 5).toFixed(1)}" width="${Math.max(1, X(Math.min(a.end, t1)) - X(Math.max(a.start, t0))).toFixed(1)}" height="4" fill="${col[a.action]}" opacity="${a.action === 'charge' ? 1 : 0.5}"/>`;
        }
      }
      // Expected solar surplus as a line (own scale, top of the chart).
      let solarCurve = '';
      const solPts = d.prices.filter((p) => Number.isFinite(p.solar_kw));
      if (solPts.length && solPts.some((p) => p.solar_kw > 0.05)) {
        const maxKw = Math.max(...solPts.map((p) => p.solar_kw), 1);
        const SY = (kw) => m.t + ih - (kw / maxKw) * ih * 0.9;
        const pts = solPts.map((p) => `${X((p.start + p.end) / 2).toFixed(1)},${SY(p.solar_kw).toFixed(1)}`).join(' ');
        solarCurve = `<polyline points="${pts}" fill="none" stroke="var(--solar)" stroke-width="2" stroke-dasharray="5 3" stroke-linejoin="round" opacity="0.9"/>`;
      }
      const grid = ticks.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/>
        <text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v.toFixed(2)}</text>`).join('');

      // X labels every 3 hours (6 for two days, only days for longer), on local time.
      const spanH = (t1 - t0) / 3600000;
      const hours = spanH > 60 ? 24 : spanH > 30 ? 6 : 3;
      let xl = '';
      for (let t = t0; t <= t1; t += 3600000) {
        const h = Number(tzFmt(t, { hour: '2-digit', hourCycle: 'h23' }));
        // (A minute-only format gives "0", not "00"; check the full time.)
        if (h % hours !== 0 || !tzFmt(t, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).endsWith(':00')) continue;
        const label = h === 0 ? tzFmt(t, { weekday: 'short' }) : `${String(h).padStart(2, '0')}:00`;
        xl += `<text x="${X(t)}" y="${H - 8}" text-anchor="${X(t) > W - m.r - 18 ? 'end' : 'middle'}" font-size="11" fill="var(--muted)"${h === 0 ? ' font-weight="600"' : ''}>${label}</text>`;
        if (h === 0 && t > t0) xl += `<line x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--border)"/>`;
      }

      const nowMs = Date.now();
      const nowX = X(nowMs);
      const marks = [];
      if (nowMs > t0 && nowMs < t1) {
        const anchor = nowX > W - 70 ? 'end' : 'start';
        const tx = anchor === 'end' ? nowX - 4 : nowX + 4;
        marks.push(`<line x1="${nowX}" x2="${nowX}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--text)" stroke-width="1.5"/>
          <text x="${tx}" y="13" text-anchor="${anchor}" font-size="11" fill="var(--text)">now</text>`);
      }
      if (d.reliability && d.reliability.latest_safe_start > t0 && d.reliability.latest_safe_start < t1) {
        const sx = X(d.reliability.latest_safe_start);
        const anchor = sx > W - 90 ? 'end' : 'start';
        const tx = anchor === 'end' ? sx - 4 : sx + 4;
        marks.push(`<line x1="${sx}" x2="${sx}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--warning)" stroke-width="1.5" stroke-dasharray="2 3"/>
          <text x="${tx}" y="28" text-anchor="${anchor}" font-size="11" fill="var(--warning)">latest safe start</text>`);
      }
      if (d.departure && d.plan.deadline && d.plan.deadline > t0 && d.plan.deadline <= t1) {
        const dx = X(d.plan.deadline);
        const anchor = dx < 90 ? 'start' : 'end';
        const tx = anchor === 'start' ? dx + 4 : dx - 4;
        marks.push(`<line x1="${dx}" x2="${dx}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--text)" stroke-width="1.5" stroke-dasharray="4 3"/>
          <text x="${tx}" y="43" font-size="11" text-anchor="${anchor}" fill="var(--text)">ready by</text>`);
      }

      // Later departures (orange) and the time the car is away (shaded).
      let away = '';
      const tl = d.next && d.next.timeline ? d.next.timeline : [];
      let leftAt = null;
      for (const x of tl) {
        if (x.type === 'leave') {
          leftAt = x.time;
          const first = d.plan.deadline && Math.abs(x.time - d.plan.deadline) < 60000;
          if (!first && x.time > t0 && x.time <= t1) {
            const gx = X(x.time);
            const anchor = gx < 90 ? 'start' : 'end';
            const tx = anchor === 'start' ? gx + 4 : gx - 4;
            marks.push(`<line x1="${gx}" x2="${gx}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--expected)" stroke-width="1.5" stroke-dasharray="4 3"/>
              <text x="${tx}" y="43" font-size="11" text-anchor="${anchor}" fill="var(--expected)">${esc(tidy(x.target_soc))}%</text>`);
          }
        }
        if (x.type === 'back' && (leftAt != null || x.away_now)) {
          const a = Math.max(leftAt != null ? leftAt : Date.now(), t0);
          const b = Math.min(x.time, t1);
          if (b > a) {
            const w = X(b) - X(a);
            away += `<rect x="${X(a).toFixed(1)}" y="${m.t}" width="${w.toFixed(1)}" height="${ih}" fill="var(--muted)" opacity="0.10"/>`;
            if (w > 44) away += `<text x="${(X(a) + w / 2).toFixed(1)}" y="${m.t + 14}" text-anchor="middle" font-size="11" fill="var(--muted)">away</text>`;
          }
          leftAt = null;
        }
      }

      wrap.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Electricity price per interval with planned charging highlighted">
          <defs>
            <pattern id="fc-bar" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--bar)"/></pattern>
            <pattern id="fc-plan" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--accent)"/></pattern>
            <pattern id="fc-sol" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--solar)"/></pattern>
            <pattern id="fc-min" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--minimum)"/></pattern>
            <pattern id="fc-care" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--care)"/></pattern>
            <pattern id="fc-exp" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--expected)"/></pattern>
          </defs>
          ${grid}${away}${bars}${solarCurve}${batteryMarks}
          <line x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--muted)"/>
          ${xl}${marks.join('')}
        </svg>
        <div class="tip" hidden></div>`;

      const tip = wrap.querySelector('.tip');
      wrap.querySelectorAll('.hit').forEach((el) => {
        el.addEventListener('mouseenter', () => {
          const p = d.prices[Number(el.dataset.i)];
          const blk = d.plan.blocks.find((b) => p.start <= b.start && b.start < p.end);
          const room = p.amps != null ? `<br><span class="src">Room for charger: ${p.amps ? `${Math.floor(p.amps)} A (${p.power_kw.toFixed(1)} kW)` : 'too little'}</span>` : '';
          const solText = Number.isFinite(p.solar_kw) ? `<br><span class="src">Sun: ${p.pv_kw.toFixed(1)} kW expected, ${p.solar_kw.toFixed(1)} kW left for the car, worth ${p.solar_price.toFixed(4)} /kWh</span>` : '';
          const fcText = p.forecast ? `<br><span class="src">Forecast: ${p.expected.toFixed(4)} expected + ${(p.total - p.expected).toFixed(2)} margin</span>` : '';
          const done = (d.charged || []).find((c) => c.start === p.start);
          const doneText = done ? `<br><span style="color:var(--charged)">■</span> Charged ${done.kwh.toFixed(1)} kWh` : '';
          tip.innerHTML = `<strong>${dayHm(p.start)}–${hm(p.end)}</strong><br>${p.total.toFixed(4)} /kWh${fcText}${solText}${room}${doneText}${blk && !done ? `<br><span style="color:${(blk.min_kwh || 0) >= blk.kwh / 2 ? 'var(--minimum)' : blk.solar_kwh > blk.kwh / 2 ? 'var(--solar)' : (blk.care_kwh || 0) >= blk.kwh / 2 ? 'var(--care)' : 'var(--accent)'}">■</span> Charge ${blk.kwh.toFixed(1)} kWh${blk.min_kwh ? `, ${blk.min_kwh.toFixed(1)} kWh of it for the minimum` : ''}${blk.care_kwh ? `, ${blk.care_kwh.toFixed(1)} kWh of it above the battery care level` : ''}${blk.solar_kwh ? `, ${blk.solar_kwh.toFixed(1)} kWh from the sun` : ''}` : ''}`;
          const box = wrap.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          tip.style.left = `${Math.min(Math.max(r.left - box.left + r.width / 2, 70), box.width - 70)}px`;
          tip.style.top = `${(Y(p.total) / H) * box.height}px`;
          tip.hidden = false;
        });
        el.addEventListener('mouseleave', () => { tip.hidden = true; });
      });
    }

    // Icon and colour for the state on the Overview, as a Mushroom card would show it.
    function overviewShape(d, p, pw) {
      if (d.boost) return shape('bolt', 'amber');
      if (pw && pw.now_w > 500) return shape('battery', 'green');
      if (p.notes.includes('missing_data') || p.notes.includes('enter_soc')) return shape('alert', 'red');
      if (p.notes.includes('already_at_target')) return shape('check', 'green');
      if (p.blocks.length) return shape('clock', 'blue');
      return shape('sleep', 'grey');
    }

    // On top of Home: is the car charging right now, and if not, why and when.
    // The server works out the state (chargestate.js) from the check every minute.
    let whyOpen = false; // keep "Why?" open across the one-minute reload
    document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('why')) whyOpen = e.target.open; }, true);
    // Keep what you opened or closed (#51): a part that opens and closes gets
    // a name (data-keep); the reload every minute builds it again with the
    // same state, so a day in Looking ahead stays open.
    const keptOpen = new Map();
    document.addEventListener('toggle', (e) => { const k = e.target.dataset && e.target.dataset.keep; if (k) keptOpen.set(k, e.target.open); }, true);
    const keep = (key, dflt = false) => ` data-keep="${esc(key)}"${(keptOpen.has(key) ? keptOpen.get(key) : dflt) ? ' open' : ''}`;

    // ---------- The route on a map (#47) ----------
    // Drawn by the page itself: map images (tiles) from the chosen tile server
    // with the route and the charging stops on top. Nothing is loaded until
    // you open a map.
    // A route line as Open Charge Map and OSRM send it (Google polyline, 5 decimals).
    function decodeLine(str) {
      const out = [];
      let i = 0;
      let lat = 0;
      let lon = 0;
      const next = () => {
        let shift = 0;
        let result = 0;
        let b;
        do {
          b = str.charCodeAt(i++) - 63;
          result |= (b & 0x1f) << shift;
          shift += 5;
        } while (b >= 0x20 && i <= str.length);
        return result & 1 ? ~(result >> 1) : result >> 1;
      };
      while (i < str.length) {
        lat += next();
        lon += next();
        out.push({ lat: lat / 1e5, lon: lon / 1e5 });
      }
      return out;
    }
    // Where everything goes on a w × h map: the zoom level that fits all
    // points, the offset in pixels and the tiles to load. Tiles only come in
    // whole zoom levels (each twice the one before), so the map is enlarged
    // (scale, at most 2×) until the route fills it.
    function mapLayout(points, w, h, pad = 28) {
      const merc = (p, z) => {
        const size = 256 * 2 ** z;
        const sin = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180);
        return { x: ((p.lon + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
      };
      let z = 14;
      let box;
      for (; z >= 1; z--) {
        const xy = points.map((p) => merc(p, z));
        box = { x0: Math.min(...xy.map((q) => q.x)), x1: Math.max(...xy.map((q) => q.x)), y0: Math.min(...xy.map((q) => q.y)), y1: Math.max(...xy.map((q) => q.y)) };
        if (box.x1 - box.x0 <= w - 2 * pad && box.y1 - box.y0 <= h - 2 * pad) break;
      }
      z = Math.max(z, 1);
      const bw = Math.max(1, box.x1 - box.x0);
      const bh = Math.max(1, box.y1 - box.y0);
      const scale = Math.max(1, Math.min(2, (w - 2 * pad) / bw, (h - 2 * pad) / bh));
      // The tiles are laid out for the map before it is enlarged.
      const vw = w / scale;
      const vh = h / scale;
      const ox = (box.x0 + box.x1) / 2 - vw / 2;
      const oy = (box.y0 + box.y1) / 2 - vh / 2;
      const n = 2 ** z;
      const tiles = [];
      for (let ty = Math.floor(oy / 256); ty <= Math.floor((oy + vh) / 256); ty++) {
        if (ty < 0 || ty >= n) continue;
        for (let tx = Math.floor(ox / 256); tx <= Math.floor((ox + vw) / 256); tx++) {
          tiles.push({ z, x: ((tx % n) + n) % n, y: ty, left: Math.round(tx * 256 - ox), top: Math.round(ty * 256 - oy) });
        }
      }
      // at(): where a point is on the map as you see it (after enlarging).
      return { z, scale, tiles, at: (p) => { const q = merc(p, z); return { x: (q.x - ox) * scale, y: (q.y - oy) * scale }; } };
    }
    const tileSrc = (tpl, t) => tpl.replace('{z}', t.z).replace('{x}', t.x).replace('{y}', t.y).replace('{s}', 'a');
    function renderMap(el) {
      const box = el.querySelector('.map-box');
      const w = box ? box.clientWidth : 0;
      if (!w || !el.dataset.map) return; // not visible yet: drawn when it is opened
      let m;
      try { m = JSON.parse(el.dataset.map); } catch { return; }
      drawMap(box, m, w, Math.round(Math.min(440, Math.max(260, w * 0.7))), { inline: true });
    }
    // Leaflet (#54): a map you can zoom and drag. Shipped with the app and only
    // loaded when a map opens; when it cannot load, the fixed map is drawn.
    let leafletLoad = null;
    function loadLeaflet() {
      if (window.L && window.L.map) return Promise.resolve(window.L);
      if (!leafletLoad) {
        leafletLoad = new Promise((resolve, reject) => {
          const css = document.createElement('link');
          css.rel = 'stylesheet';
          css.href = 'vendor/leaflet/leaflet.css';
          document.head.appendChild(css);
          const js = document.createElement('script');
          js.src = 'vendor/leaflet/leaflet.js';
          js.onload = () => (window.L && window.L.map ? resolve(window.L) : reject(new Error('Leaflet did not load')));
          js.onerror = () => reject(new Error('Leaflet did not load'));
          document.head.appendChild(js);
        }).catch((err) => { leafletLoad = null; throw err; });
      }
      return leafletLoad;
    }
    function leafletMap(L, box, m, inline) {
      if (box._lmap) { box._lmap.remove(); box._lmap = null; }
      box.innerHTML = '';
      box.classList.add('map-live');
      // In the page: no zoom with the mouse wheel and no drag with one finger,
      // so the page itself still scrolls; in the big window: everything.
      const touch = !!(L.Browser && L.Browser.mobile);
      const map = L.map(box, { scrollWheelZoom: !inline, dragging: !inline || !touch, tap: false, zoomSnap: 0.25 });
      box._lmap = map;
      L.tileLayer(m.tiles, { maxZoom: 18, subdomains: 'abc', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' }).addTo(map);
      const line = decodeLine(m.line || '').map((p) => [p.lat, p.lon]);
      if (line.length > 1) L.polyline(line, { className: 'map-route', interactive: false }).addTo(map);
      const icon = (cls, label, size) => L.divIcon({ className: `map-pin ${cls}`, html: label ? `<span>${esc(label)}</span>` : '', iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
      const info = (s, x, first) => `<strong>${first ? `Stop ${esc(s.n)}` : `Stop ${esc(s.n)}, or`}</strong><br>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name || 'Charging station')}</a>` : esc(x.name || 'Charging station')}${x.kw != null ? `<br>${esc(x.kw)} kW${x.points != null ? ` · ${esc(x.points)} ${x.points === 1 ? 'point' : 'points'}` : ''}` : ''}${x.arrive != null ? `<br>arrive with ~${esc(x.arrive)}%` : ''}${first && s.charge_to != null ? `, charge to ${esc(s.charge_to)}%` : ''}`;
      for (const s of m.stops) {
        s.stations.slice(1).forEach((x) => L.marker([x.lat, x.lon], { icon: icon('map-pin-alt', '', 12) }).bindPopup(info(s, x, false)).addTo(map));
      }
      L.marker([m.dest.lat, m.dest.lon], { icon: icon('map-pin-end', 'D', 24), title: 'Destination' }).addTo(map);
      L.marker([m.home.lat, m.home.lon], { icon: icon('map-pin-end', 'H', 24), title: 'Home' }).addTo(map);
      for (const s of m.stops) L.marker([s.stations[0].lat, s.stations[0].lon], { icon: icon('map-pin-stop', String(s.n), 24), zIndexOffset: 1000 }).bindPopup(info(s, s.stations[0], true)).addTo(map);
      const all = [...line, [m.home.lat, m.home.lon], [m.dest.lat, m.dest.lon], ...m.stops.flatMap((s) => s.stations.map((x) => [x.lat, x.lon]))];
      map.fitBounds(L.latLngBounds(all), { padding: [24, 24] });
      return map;
    }
    // Draw a route map (tiles, the route, H, D and the stops) in a box of w × h:
    // with Leaflet when it loads (zoom and drag), else as a fixed picture.
    function drawMap(box, m, w, h, { inline = false } = {}) {
      box.style.height = `${h}px`;
      if (box._lmap) { box._lmap.invalidateSize(); return; }
      // The fixed map only when Leaflet does not load (so no map images twice).
      loadLeaflet().then((L) => { if (box.isConnected) leafletMap(L, box, m, inline); })
        .catch(() => { if (box.isConnected && !box._lmap) drawStaticMap(box, m, box.clientWidth || w, h); });
    }
    function drawStaticMap(box, m, w, h) {
      const line = decodeLine(m.line || '');
      const stations = m.stops.flatMap((s) => s.stations);
      const L = mapLayout([...line, m.home, m.dest, ...stations], w, h);
      const pt = (p) => L.at(p);
      const r1 = (v) => Math.round(v * 10) / 10;
      const route = line.map((p) => { const q = pt(p); return `${r1(q.x)},${r1(q.y)}`; }).join(' ');
      const dot = (p, label, cls, title) => { const q = pt(p); return `<g class="${cls}"><title>${esc(title)}</title><circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${cls === 'map-alt' ? 5 : 11}"></circle>${label ? `<text x="${r1(q.x)}" y="${r1(q.y) + 4}" text-anchor="middle">${esc(label)}</text>` : ''}</g>`; };
      const alts = m.stops.flatMap((s) => s.stations.slice(1).map((x) => dot(x, '', 'map-alt', `Stop ${s.n}, or: ${x.name || 'charging station'}`)));
      const firsts = m.stops.map((s) => dot(s.stations[0], String(s.n), 'map-stop', `Stop ${s.n}: ${s.stations[0].name || 'charging station'}`));
      box.style.height = `${h}px`;
      // A tile that does not load is left out (no broken-image icon).
      box.innerHTML = `<div class="map-tiles" style="transform:scale(${L.scale})">${L.tiles.map((t) => `<img class="map-tile" alt="" src="${esc(tileSrc(m.tiles, t))}" style="left:${t.left}px;top:${t.top}px" onerror="this.style.visibility='hidden'">`).join('')}</div>
        <svg class="map-layer" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
          <polyline class="map-route" points="${route}"></polyline>
          ${alts.join('')}${dot(m.dest, 'D', 'map-end', 'Destination')}${dot(m.home, 'H', 'map-end', 'Home')}${firsts.join('')}
        </svg>`;
    }
    // What a route map needs from a trip's charging stops, or null (no map chosen).
    function mapDataOf(c) {
      const mp = c && c.map;
      if (!mp || !Array.isArray(c.legs)) return null;
      const stops = c.legs.map((l) => ({ n: l.n, charge_to: l.charge_to_pct, stations: (l.stations || []).filter((x) => x.lat != null).map((x) => ({ lat: x.lat, lon: x.lon, name: x.name, kw: x.power_kw, points: x.points, arrive: x.arrive_pct, url: x.url })) })).filter((l) => l.stations.length);
      return stops.length ? { tiles: mp.tiles, line: mp.line, home: mp.home, dest: mp.dest, stops } : null;
    }
    // The map icon in Looking ahead (#47): the route map in a big window, in one
    // click, without opening the day. Map images load only when it opens.
    let mapDialogData = null;
    function mapDialog() {
      let d = document.getElementById('route-map-dialog');
      if (d) return d;
      d = document.createElement('dialog');
      d.id = 'route-map-dialog';
      d.className = 'map-dialog';
      d.innerHTML = `<div class="map-dialog-head"><strong class="map-dialog-title"></strong><button type="button" class="map-dialog-close" aria-label="Close">✕</button></div>
        <div class="map-box"></div>
        <div class="muted small map-dialog-foot"></div>`;
      document.body.appendChild(d);
      d.querySelector('.map-dialog-close').addEventListener('click', () => d.close());
      // A click next to the window (on the dark backdrop) closes it too.
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
      d.addEventListener('close', () => {
        mapDialogData = null;
        const box = d.querySelector('.map-box');
        if (box._lmap) { box._lmap.remove(); box._lmap = null; }
        box.innerHTML = '';
      });
      return d;
    }
    function drawMapDialog() {
      const d = document.getElementById('route-map-dialog');
      if (!d || !d.open || !mapDialogData) return;
      const box = d.querySelector('.map-box');
      const w = box.clientWidth;
      const h = Math.max(260, Math.min(Math.round(window.innerHeight * 0.72), Math.round(w * 0.75)));
      if (w) drawMap(box, mapDialogData.map, w, h);
    }
    function openMapDialog(data, title) {
      const d = mapDialog();
      mapDialogData = { map: data };
      const m = data;
      d.querySelector('.map-dialog-title').textContent = title || 'Route';
      d.querySelector('.map-dialog-foot').innerHTML = `Numbers: the stops; small dots: the other stations of a stop. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&amp;route=${esc(`${m.home.lat},${m.home.lon}`)}%3B${esc(`${m.dest.lat},${m.dest.lon}`)}" target="_blank" rel="noopener">Open on openstreetmap.org</a>`;
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
      drawMapDialog();
    }
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-route-map]');
      if (!b) return;
      // The icon sits in a day's line: do not open or close the day.
      e.preventDefault();
      e.stopPropagation();
      let data;
      try { data = JSON.parse(b.dataset.routeMap); } catch { return; }
      openMapDialog(data, b.dataset.title);
    });
    window.addEventListener('resize', drawMapDialog);

    // A map is drawn when you open it, and again when Home was built again.
    // Also when the day around it is opened later.
    const renderOpenMaps = (root) => root.querySelectorAll('details.cstops-map[open]').forEach(renderMap);
    document.addEventListener('toggle', (e) => {
      const el = e.target;
      if (!el.open || !el.classList) return;
      if (el.classList.contains('cstops-map')) renderMap(el);
      else if (el.querySelector) renderOpenMaps(el);
    }, true);
    window.addEventListener('resize', () => renderOpenMaps(document));
    function chargeStatusHtml(d) {
      const c = d.charge_state;
      if (!c || (d.missing && d.missing.length)) return '';
      const color = c.advice_only ? 'grey' : c.color;
      return `<div class="card charge-now charge-${esc(color)}" data-state="${esc(c.state)}">
        <div class="entity">${shape(c.icon, color)}<div class="txt">
          <div class="charge-now-title">${c.advice_only ? 'Advice only · ' : ''}${esc(c.title)}</div>
          <div class="secondary">${esc(c.detail)}${c.advice_only ? ' · Allow control is off, so the app does not start or stop the charger.' : ''}</div>
        </div></div>
        <span class="src">Checked ${esc(hm(c.at))}</span>
        ${c.facts && c.facts.length ? `<details class="why"${whyOpen ? ' open' : ''}><summary>Why?</summary>
          <dl>${c.facts.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join('')}</dl></details>` : ''}
      </div>`;
    }

    // Absolute battery level determines the color, independently of the target.
    function socBar(value) {
      if (value == null || typeof value === 'boolean' || String(value).trim() === '') return null;
      const n = Number(value);
      if (!Number.isFinite(n)) return null;
      const level = Math.max(0, Math.min(100, n));
      // Theme colours: empty = error, half = warning, full = success.
      const color = level <= 50
        ? `color-mix(in srgb, var(--soc-mid) ${level * 2}%, var(--soc-low))`
        : `color-mix(in srgb, var(--soc-high) ${(level - 50) * 2}%, var(--soc-mid))`;
      return { level, color };
    }

    function readyGuardHtml(d) {
      const r = d.reliability;
      if (!r) return '';
      const visual = {
        on_track: ['check', 'green'],
        at_risk: ['clock', 'amber'],
        action_needed: ['alert', 'orange'],
        not_achievable: ['alert', 'red'],
        advice_only: ['status', 'blue'],
        no_goal: ['clock', 'grey'],
        off: ['sleep', 'grey'],
      }[r.status] || ['status', 'grey'];
      const fact = (label, value) => `<div><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;
      const done = r.needed_kwh === 0;
      const facts = [
        d.departure ? fact('Ready by', dayHm(d.departure.time)) : fact('Ready by', 'Not set'),
        !done && r.latest_safe_start ? fact('Latest safe start', dayHm(r.latest_safe_start)) : '',
        !done && r.expected_ready ? fact('Expected ready', dayHm(r.expected_ready)) : '',
        !done && r.safety_margin_minutes != null ? fact('Safety margin', durationText(r.safety_margin_minutes)) : '',
      ].join('');
      const chips = (r.factors || []).map((f) =>
        `<span class="reliability-chip ${esc(f.state)}"><i></i>${esc(f.label)}</span>`).join('');
      const bar = socBar(d.vehicle && d.vehicle.soc);
      const current = bar ? bar.level : null;
      const target = d.planning && Number.isFinite(Number(d.planning.target_soc)) ? Number(d.planning.target_soc) : null;
      const progress = current != null ? Math.max(0, Math.min(100, current)) : 0;
      const targetPos = target != null ? Math.max(0, Math.min(100, target)) : null;
      return `<div class="card ready-card ready-${esc(r.status)}">
        <div class="ready-head">
          <div class="entity">${shape(visual[0], visual[1])}<div class="txt">
            <div class="ready-kicker">READY GUARD</div>
            <div class="ready-title">${esc(r.label)}</div>
            <div class="secondary">${esc(r.message)}</div>
          </div></div>
          <div class="ready-meta">
            <span class="advice${d.control_allowed ? ' live' : ''}">${d.control_allowed ? 'AUTOMATIC' : 'ADVICE ONLY'}</span>
            <span class="src">Updated ${esc(hm(d.computed_at))} · <a href="#" id="refresh-now">Refresh</a></span>
          </div>
        </div>
        ${current != null && target != null ? `<div class="ready-level">
          <div class="ready-level-label"><span>Battery <strong>${esc(current)}%</strong></span><span>Target <strong>${esc(target)}%</strong></span></div>
          <div class="ready-track" role="progressbar" aria-label="Battery state of charge" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%;background:${bar.color}"></span><i style="left:${targetPos}%"></i></div>
        </div>` : ''}
        <div class="ready-facts">${facts}</div>
        <div class="reliability-chips">${chips}</div>
      </div>`;
    }

    function calendarMessagesHtml(d) {
      if (!d.calendar_error) return '';
      const h = d.calendar_health || {};
      const detail = h.state === 'cached'
        ? `Using events last confirmed ${dayHm(h.confirmed_at)}, until ${dayHm(h.expires_at)} at the latest. Recent changes or cancellations may be missing.`
        : 'No recent confirmed calendar events are available. Check your next departure; other enabled sources are still used.';
      return `<div class="calendar-warning" role="status"><strong>Calendar temporarily unavailable</strong><p>${esc(detail)}</p></div>`;
    }

    // A departure that a later one of a higher source drops on the same day
    // (#25): the car is not planned for it, so say so.
    const DROP_SOURCE = { override: 'one-off departure', calendar: 'calendar', helper: 'helper', schedule: 'weekly schedule' };
    function droppedHtml(list) {
      if (!list || !list.length) return '';
      const line = (x) => `<li>${esc(dayHm(x.time))} (${esc(DROP_SOURCE[x.source] || x.source)}${x.title ? `: ${esc(x.title)}` : ''}, ${esc(x.soc)}%) is not used: ${x.by.source === 'calendar' ? `the calendar trip${x.by.title ? ` "${esc(x.by.title)}"` : ''}` : `the ${esc(DROP_SOURCE[x.by.source] || x.by.source)}`} at ${esc(dayHm(x.by.time).split(' ').pop())} wins that day.</li>`;
      return `<div class="calendar-warning" role="status"><strong>Departure not used</strong><p>On each day one source counts: one-off, then calendar, then helper, then weekly schedule. The car is planned for the later departure only. To keep the earlier one, add it as a trip in the calendar too.</p><ul>${list.map(line).join('')}</ul></div>`;
    }

    function priceMessagesHtml(d) {
      const error = d.price_error ? `<div class="error" role="alert">Prices could not be loaded: ${esc(d.price_error)}</div>` : '';
      const warnings = [...new Set(d.price_warnings || [])];
      if (!warnings.length) return error;
      const available = (d.prices || []).length > 0;
      return error + `<div class="price-warning" role="status"><strong>Price data warning</strong><p>${available ? 'Available prices are still used. Some price data is missing or was skipped.' : 'No usable price intervals are available. Check the price source.'}</p><ul>${warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    }

    function overviewHtml(d) {
      if (d.missing.length) {
        const tabs = { prices: 'Prices', vehicle: 'Vehicle' };
        return `<div class="card"><h2>Almost there</h2><p class="muted">To make a plan, first set up: ${d.missing.map((k) => `<a href="#" data-goto="${k}"><strong>Settings › ${tabs[k]}</strong></a>`).join(' and ')}.</p></div>`;
      }
      const v = d.vehicle;
      const p = d.plan;
      const periodsList = p.periods.map((x) => `${dayHm(x.start)}–${hm(x.end)}`).join(', ');
      let headline;
      if (p.notes.includes('guest')) headline = 'Guest charging is on, until the car is unplugged or you press Stop';
      else if (p.notes.includes('charge_on')) headline = 'Charge now is on, until you press Stop or unplug';
      else if (p.notes.includes('enter_soc')) headline = 'Enter the battery level to get a plan';
      else if (p.notes.includes('fixed_waiting')) headline = 'Waiting for the car to be plugged in';
      else if (p.notes.includes('already_at_target')) headline = 'No charging scheduled';
      else if (p.notes.includes('missing_data')) headline = 'Cannot plan yet';
      else if (!p.blocks.length) headline = 'No price blocks available before the deadline';
      else headline = `Charge ${p.planned_kwh.toFixed(1)} kWh · ${periodsList}${p.periods.some((x) => x.forecast) ? ' · partly forecast' : ''}`;
      if (d.boost && p.blocks.length) headline = `Charge now · ready around ${dayHm(p.blocks[p.blocks.length - 1].end)}`;

      const pw = d.power || null;
      const nowText = pw && pw.now_w != null ? (pw.now_w > 500 ? `charging at ${(pw.now_w / 1000).toFixed(1)} kW` : 'not charging') : '';
      let planText = '';
      if (pw) {
        const limit = `${pw.phases} × ${tidy(pw.amps)} A = ${pw.theoretical_kw.toFixed(1)} kW${d.assumed_current ? ', assumed' : pw.max_source === 'manual' ? ', set manually' : pw.max_name ? `, max from ${pw.max_name}` : ''}`;
        if (pw.learned && pw.learned.available) {
          planText = pw.learned.kw < pw.theoretical_kw - 0.05
            ? `Plan uses ${pw.planned_kw.toFixed(1)} kW from recent charging (charger allows ${limit})`
            : `Plan uses ${pw.planned_kw.toFixed(1)} kW · ${limit}`;
        } else {
          planText = `Plan uses ${pw.planned_kw.toFixed(1)} kW · ${limit}`;
        }
        if (d.house_load.available && p.blocks.some((b) => b.power_kw < pw.planned_kw - 0.05)) planText += ' · reduced in some blocks for house load';
      }
      const cd = v.car_data;
      const socText = v.soc != null ? `${cd && !cd.ok ? '~' : ''}${v.soc}%${v.mode === 'manual_soc' || (cd && !cd.ok) ? ' estimated' : ''}` : esc(v.soc_state || 'unknown');
      const vehicleLine = `${esc(v.name)} · ${v.mode === 'fixed_kwh' ? `${esc(v.fixed_kwh)} kWh per session` : `${socText} → ${d.planning.target_soc}%`}${d.departure ? ` · ${esc(dayHm(d.departure.time))}` : ' · no departure'}${nowText ? ` · ${esc(nowText)}` : ''}`;
      const notes = p.notes.map((n) => n === 'car_limit'
        ? carLimitNote(d.car_limit, d.planning.wanted_soc, d.control_allowed)
        : n === 'battery_care' && p.care
          ? `<div class="note">${shape('battery', 'green', true)} <strong>Battery care:</strong> ${p.care.refill_deferred ? `the small top-up (within 5 percentage points of ${esc(p.care.soc)}%) joins the planned session to ${esc(p.care.target)}% from ${esc(dayHm(p.care.window_start))}.` : p.care.early ? `charged above ${esc(p.care.soc)}% early, at the cheapest time: saves ${esc(money(p.care.early_saving))} (at least ${esc(money(p.care.early_min_saving))} is set). The battery stands above ${esc(p.care.soc)}% longer.` : `up to ${esc(p.care.soc)}% when it is cheapest; the last part to ${esc(p.care.target)}% from ${esc(dayHm(p.care.window_start))}, just before departure, so the battery does not stand full for long.${p.care.early_saving > 0.005 ? ` Charging early would save only ${esc(money(p.care.early_saving))}${p.care.early_min_saving ? ` (less than the ${esc(money(p.care.early_min_saving))} you set)` : ''}.` : ''}`} <a href="#" data-goto="ctlset">Settings › Rules</a></div>`
          : `<div class="note">${esc(NOTE_TEXT[n] || n)}</div>`).join('');

      return `
        ${connectedCarHtml(d)}
        ${pauseCardHtml(d)}
        ${chargeStatusHtml(d)}
        ${tripTopupHtml(d)}
        ${readyGuardHtml(d)}
        ${calendarMessagesHtml(d)}
        ${droppedHtml(d.departure_dropped)}
        ${nextGoalHtml(d)}
        <div class="card chart-card">
              <div class="card-title-row"><div><h2>Prices and plan</h2><p class="muted small">All-in price per kWh${d.prices.length > 1 ? ` · ${Math.round(blockMinutes(d.prices))} minute blocks` : ''}</p></div>
              <span class="chart-plan-chip">${p.planned_kwh != null ? `${tidy(p.planned_kwh)} kWh planned` : 'No plan'}</span></div>
              ${pastButtonsHtml()}
              <div class="chart-wrap" id="chart"></div>
              <div class="legend">${d.charged && d.charged.length ? '<span><i style="background:var(--charged)"></i>Charged</span>' : ''}<span><i style="background:var(--accent)"></i>Planned</span>${d.plan.blocks.some((b) => (b.min_kwh || 0) > 0.01) || (d.next && (d.next.expected_blocks || []).some((b) => (b.min_kwh || 0) > 0.01)) ? `<span><i style="background:var(--minimum)"></i>Minimum${d.plan.minimum ? ` (${esc(tidy(d.plan.minimum.soc))}%)` : ''}</span>` : ''}${d.plan.care && d.plan.blocks.some((b) => (b.care_kwh || 0) > 0.01) ? `<span><i style="background:var(--care)"></i>Battery care (above ${esc(tidy(d.plan.care.soc))}%)</span>` : ''}<span><i style="background:var(--bar)"></i>Other prices</span>${d.battery && d.battery.actions && d.battery.actions.some((x) => x.action !== 'auto') ? '<span><i style="background:var(--battery)"></i>Home battery</span>' : ''}${d.prices.some((x) => Number.isFinite(x.solar_kw) && x.solar_kw > 0.05) ? '<span><i style="background:var(--solar)"></i>Solar</span>' : ''}${d.prices.some((x) => x.forecast) ? '<span><i class="striped"></i>Forecast</span>' : ''}${d.next && d.next.expected_blocks && d.next.expected_blocks.length ? '<span><i style="background:var(--expected)"></i>Expected after a trip</span>' : ''}${d.next && d.next.timeline && d.next.timeline.some((x) => x.type === 'back') ? '<span><i class="away"></i>Car away</span>' : ''}</div>
              ${houseLoadHtml(d)}
              ${p.periods.length ? `<details class="table-details"${keep('plan-table')}><summary>Show plan table</summary>
                <table class="periods"><tr><th>Period</th><th class="n">Energy</th><th class="n">Avg price</th></tr>
                ${p.periods.map((x) => `<tr><td>${esc(dayHm(x.start))}–${esc(hm(x.end))}${x.forecast ? ' <span class="muted small">(forecast)</span>' : ''}</td><td class="n">${x.kwh.toFixed(1)} kWh</td><td class="n">${x.avg_price.toFixed(4)}</td></tr>`).join('')}
                </table>
                ${blockTableHtml(p.blocks)}</details>` : ''}
            </div>

        <div class="overview-grid">
          <div class="overview-main">
            <details class="card plan-details"${keep('plan-details')}>
              <summary><span><strong>Plan details</strong><small>${esc(headline)}</small></span><span class="details-chevron">⌄</span></summary>
              <div class="plan-detail-body">
                <p class="plan-vehicle">${vehicleLine}</p>
                ${planText ? `<p class="muted small">${esc(planText)}</p>` : ''}
                ${cd && !cd.ok ? `<div class="note"><strong>Car not reachable:</strong> battery data is ${cd.reason === 'stale' ? 'old' : 'unavailable'}; the plan uses ${esc(cd.estimate)}%.</div>` : ''}
                ${p.stage && d.charge_for ? `<p class="small">At least ${esc(d.charge_for.min_soc)}% before ${esc(dayHm(p.stage.first_deadline))}; the rest before ${esc(dayHm(d.departure.time))}.</p>` : ''}
                ${!d.boost ? limitLine(d.limit, true) : ''}
                ${p.cost != null ? `<div class="stats">
                  <div class="stat">${shape('cash', 'blue', true)}<div><div class="v">${money(p.cost)}</div><div class="l">${d.boost ? 'Cost now' : 'Planned cost'}</div></div></div>
                  ${!d.boost ? `<div class="stat">${shape('savings', 'green', true)}<div><div class="v">${money(p.savings)}</div><div class="l">Saving</div></div></div>` : ''}
                </div>` : ''}
                ${vehicleSessionHtml(d)}
                ${continuousNote(p)}
                ${notes}
                ${priceMessagesHtml(d)}
              </div>
            </details>
          </div>
          <aside class="overview-side">
            ${quickHtml(d)}
            ${batteryHtml(d)}
          </aside>
        </div>`;
    }

    // ---------- Looking ahead: after this trip, the next goal ----------
    // Every planned price block: its price, the energy, and whether the whole
    // block is used or only a part of it (then the time it really charges).
    function blockTableHtml(blocks) {
      if (!blocks || !blocks.length) return '';
      const mins = (ms) => Math.round(ms / 60000);
      let partly = false;
      const rows = blocks.map((b) => {
        const bs = b.block_start ?? b.start;
        const be = b.block_end ?? b.end;
        const part = b.end - b.start < be - bs - 60000;
        if (part) partly = true;
        const tags = [
          part ? `<span class="chip">partly: ${esc(hm(b.start))}–${esc(hm(b.end))}, ${mins(b.end - b.start)} of ${mins(be - bs)} min</span>` : '',
          (b.min_kwh || 0) > 0.01 ? '<span class="chip">minimum</span>' : '',
          (b.care_kwh || 0) > 0.01 ? '<span class="chip">above battery care level</span>' : '',
          b.solar_kwh > 0.01 ? '<span class="chip">solar</span>' : '',
          b.forecast ? '<span class="muted small">(forecast)</span>' : '',
        ].filter(Boolean).join(' ');
        return `<tr><td>${esc(dayHm(bs))}–${esc(hm(be))}${tags ? `<div>${tags}</div>` : ''}</td><td class="n">${esc(tidy(b.kwh))} kWh</td><td class="n">${Number(b.price).toFixed(4)}</td></tr>`;
      }).join('');
      return `<h3 class="small" style="margin-top:14px">Per block</h3>
        <table class="periods"><tr><th>Block</th><th class="n">Energy</th><th class="n">Price</th></tr>${rows}</table>
        ${partly ? '<p class="muted small">Partly: only a part of this block is needed, so the app uses the more expensive block for that part. That part sits right against the other planned blocks, so charging runs in one go without stopping.</p>' : ''}`;
    }

    function tripText(t) {
      if (!t) return '';
      const how = t.how === 'estimate' ? ' (straight line × 1.3, estimate)' : t.how === 'manual' ? ' (distance you entered)' : '';
      const cold = t.cold ? (t.cold.temp == null ? ', no temperature forecast' : t.cold.factor > 1.0005 ? `, ${tidy(t.cold.temp)} °C: +${Math.round((t.cold.factor - 1) * 100)}% for the cold` : t.cold.factor < 0.9995 ? `, ${tidy(t.cold.temp)} °C: -${Math.round((1 - t.cold.factor) * 100)}% (warmer than your recent drives)` : `, ${tidy(t.cold.temp)} °C: no extra for the cold`) : '';
      const use = (t.use === 'learned' ? 'learned from your trips' : t.use === 'range' ? "from the car's range" : t.use === 'consumption' ? 'from the use per 100 km' : '') + cold;
      const via = t.place ? ` <span class="muted">(${esc(t.place)}, ${t.place_kind === 'zone' ? 'zone in Home Assistant' : 'from My places'})</span>` : '';
      switch (t.status) {
        case 'ok': if (t.stops > 0 && t.total_km != null) return `~${esc(Math.round(t.km))} km to here${via}${how} · whole trip with ${esc(t.stops + 1)} places ~${esc(Math.round(t.total_km))} km ≈ <strong>${esc(Math.round(t.pct))}%</strong>${use ? ` <span class="muted">(${use}, +10%)</span>` : ''}`;
          return `~${esc(Math.round(t.km))} km one way${via}${how}${t.back_km != null && Math.abs(t.back_km - t.km) > 0.5 ? `, ~${esc(Math.round(t.back_km))} km back` : ''} · there and back ≈ <strong>${esc(Math.round(t.pct))}%</strong>${use ? ` <span class="muted">(${use}, +10%)</span>` : ''}`;
        case 'home': return 'At home: no trip';
        case 'pending': return 'Looking up the distance (OpenStreetMap)…';
        case 'no_consumption': return `~${esc(tidy(t.km))} km; set the battery capacity or the use per 100 km (Settings › Vehicle) to see what it costs`;
        case 'no_home': return 'Set your home location in Home Assistant (Settings › System › General) to see what trips cost';
        default: {
          const add = t.ask ? ` · <a href="#" data-addplace="${esc(t.ask)}">Add "${esc(t.ask)}" to My places</a>` : '';
          if (t.reason === 'not_an_address') return `Not an address, so the distance is not known${add}`;
          if (t.reason === 'not_found') return `${t.place ? `The address of ${esc(t.place)}` : 'The address'} was not found on OpenStreetMap${add}`;
          if (t.reason === 'no_location') return t.ask ? `No location in the event${add}` : '';
          if (t.reason === 'routing_not_chosen') return `Distance not looked up: choose how under Plan › Trip distances${add}`;
          if (t.reason === 'offline') return `Distance not known (offline): add a distance in My places${add}`;
          if (t.reason === 'routing_off') return 'Trip distances are off (Plan › Trip distances)';
          return '';
        }
      }
    }

    // Not plugged in (#46): where the car is, and what that means for the levels.
    function placeNote(d) {
      const pl = d.plan && d.plan.place;
      if (!pl || !pl.conditional) return '';
      const soc = d.vehicle && d.vehicle.soc != null ? `${esc(tidy(d.vehicle.soc))}%` : 'the level now';
      const by = { car: 'car location', person: 'person' }[pl.source];
      const where = pl.at === 'away' ? `The car is away (${esc(by || 'calendar')}) and it is not known when it is back.` : 'The car is not plugged in and the app does not know if it is at home.';
      return `<p class="note small">${where} The levels start from ${soc}; planned charging counts only when the car is plugged in in time.${pl.at === 'unknown' ? ' Tip: set the car location or a person under <a href="#" data-goto="vehicle">Settings › Vehicle</a>.' : ''}</p>`;
    }

    // Preconditioning per drive (#64): which row of the timeline each moment
    // belongs to. A moment ends when its drive starts: "out" → leaving home,
    // "next" → the next place of a trip, "back" → the trip home. The way back
    // without an event ("back_auto") has no drive row; it keeps its own row.
    // Only moments the app will really ask for are in the list.
    function preconditionDrives(items) {
      const map = new Map(); // index of the drive row → the moment
      items.forEach((p) => {
        if (p.type !== 'precondition') return;
        const want = { out: ['leave'], next: ['stop', 'leave'], back: ['drive_home', 'leave'] }[p.kind];
        if (!want) return;
        let best = -1;
        items.forEach((y, k) => {
          if (!want.includes(y.type) || map.has(k)) return;
          const gap = Math.abs(y.time - p.until);
          if (gap <= 2 * 3600000 && (best < 0 || gap < Math.abs(items[best].time - p.until))) best = k;
        });
        if (best >= 0) map.set(best, p);
      });
      return map;
    }

    // The coming days as one timeline: charging, leaving, back home, charging
    // again, … The plan in blue; what the app expects later in orange.
    function nextGoalHtml(d) {
      const n = d.next;
      const all = n && n.timeline ? n.timeline : [];
      if (!all.some((x) => x.type === 'leave') || (all.filter((x) => x.type === 'leave').length < 2 && n.trip.pct == null)) return '';
      // The chosen range (24 hours, 7, 14 or 30 days): up to the first departure after
      // it; a trip that starts inside keeps its way back home.
      const until = Date.now() + aheadDays * 86400000;
      const cut = all.findIndex((x) => x.type === 'leave' && x.time >= until);
      // Preconditioning the app will ask for (#44), in time order with the rest.
      const pre = (n.preconditioning || []).filter((m) => m.at < until).map((m) => ({ type: 'precondition', time: m.at, until: m.until, kind: m.kind, title: m.title, state: m.state || null }));
      const items = [...(cut < 0 ? all : all.slice(0, cut)).filter((x) => !(x.type === 'charge' && x.start >= until)), ...pre]
        .map((x, k) => ({ x, k })).sort((a, b) => ((a.x.type === 'charge' ? a.x.start : a.x.time) - (b.x.type === 'charge' ? b.x.start : b.x.time)) || (a.k - b.k)).map((o) => o.x);
      // After the last known price, charging and levels are an estimate.
      const known = n.prices_until || 0;
      const pct = (v) => (v == null ? '' : `${esc(tidy(v))}%`);
      const level = (v, cls = '') => (v == null ? '<span class="tl-level muted">?</span>' : `<span class="tl-level ${cls}">${pct(v)}</span>`);
      const span = (x) => (x.periods.length > 2
        ? `${x.periods.length} blocks between ${esc(dayHm(x.periods[0].start))} and ${esc(dayHm(x.periods[x.periods.length - 1].end))}`
        : x.periods.map((p) => `${esc(dayHm(p.start))}–${esc(hm(p.end))}`).join(', '));
      let lowSeen = false;
      const preOf = preconditionDrives(items);
      const preState = (p) => (p.state === 'asked' ? ' · asked' : p.state === 'would' ? ' · advice only ("Allow control" is off)' : p.state === 'failed' ? ' · <span class="warn-text">failed</span>' : '');
      // On the drive row: "❄ Preconditioning from 07:15" (#64).
      const preTag = (i) => { const p = preOf.get(i); return p ? `<div class="tl-sub">❄ Preconditioning from ${esc(hm(p.time))}${preState(p)}</div>` : ''; };
      const rowHtml = (x, i) => {
        if (x.type === 'charge') {
          if (x.unknown_prices) {
            return `<li class="tl-row tl-charge expected">${shape('bolt', 'orange', true)}<div class="tl-main"><div class="tl-title">Charge ~${esc(tidy(x.needed_kwh))} kWh to ${pct(x.soc_to)}</div><div class="tl-sub">Expected · prices for then are not known yet</div></div>${level(null)}</li>`;
          }
          // Not plugged in and not known to be at home (#46): only if plugged in in time.
          if (x.if_plugged) {
            return `<li class="tl-row tl-charge expected">${shape('bolt', 'orange', true)}<div class="tl-main">
            <div class="tl-title"><span class="tl-time">${esc(dayHm(x.start))}</span>If plugged in by then: charging to ${pct(x.soc_to)}</div>
            <div class="tl-sub">${span(x)} · ~${esc(tidy(x.kwh))} kWh${x.cost != null ? ` · ~${money(x.cost)}` : ''} · not counted in the levels below</div></div>${level(x.soc_to, 'exp')}</li>`;
          }
          const short = x.expected && x.kwh < x.needed_kwh - 0.1 ? ' · the rest when more prices are known' : '';
          const what = x.minimum
            ? `${x.expected ? 'Expected: right away' : 'Right away'} to ${pct(x.soc_to)} <span class="muted">(your minimum)</span>`
            : `${x.expected ? 'Expected charging' : 'Charging'} to ${pct(x.soc_to)}`;
          return `<li class="tl-row tl-charge${x.expected ? ' expected' : ''}${x.minimum ? ' minimum' : ''}">${shape('bolt', x.minimum ? 'purple' : x.expected ? 'orange' : 'blue', true)}<div class="tl-main">
            <div class="tl-title"><span class="tl-time">${esc(dayHm(x.start))}</span>${what}</div>
            <div class="tl-sub">${span(x)} · ~${esc(tidy(x.kwh))} kWh${x.cost != null ? ` · ~${money(x.cost)}` : ''}${x.uses_forecast ? ' · partly forecast prices' : ''}${short}</div></div>${level(x.soc_to, x.minimum ? 'min' : x.expected ? 'exp' : '')}</li>`;
        }
        if (x.type === 'leave') {
          const low = x.soc != null && x.target_soc != null && x.soc < x.target_soc - 0.5;
          if (low) lowSeen = true;
          const trip = x.trip ? tripText(x.trip) : '';
          return `<li class="tl-row tl-leave${i === 0 || !items.slice(0, i).some((y) => y.type === 'leave') ? ' first' : ''}">${shape('car', low ? 'orange' : 'blue', true)}<div class="tl-main">
            <div class="tl-title"><span class="tl-time">${esc(dayHm(x.time))}</span>${esc(x.title || 'Leave')} <span class="muted">· target ${pct(x.target_soc)}</span></div>
            ${preTag(i)}${trip ? `<div class="tl-sub">${trip}</div>` : ''}${x.soc_if_charged != null ? `<div class="tl-sub">${pct(x.soc_if_charged)} when the car is plugged in at home in time; ${pct(x.soc)} without charging</div>` : low ? `<div class="tl-sub warn-text">Below the target: not enough cheap hours known yet</div>` : ''}</div>${level(x.soc, low ? 'exp' : '')}</li>`;
        }
        if (x.type === 'precondition') {
          const what = x.kind === 'back_auto' ? 'for the way back' : x.kind === 'back' ? `for ${esc(x.title || 'the trip home')}` : `for ${esc(x.title || 'the departure')}`;
          return `<li class="tl-row tl-leave">${shape('clock', 'orange', true)}<div class="tl-main">
            <div class="tl-title"><span class="tl-time">${esc(dayHm(x.time))}</span>❄ Preconditioning ${what}</div>
            <div class="tl-sub">Until ${esc(hm(x.until))}${preState(x)}</div></div></li>`;
        }
        if (x.type === 'drive_home') {
          return `<li class="tl-row tl-leave">${shape('car', 'blue', true)}<div class="tl-main">
            <div class="tl-title"><span class="tl-time">${esc(dayHm(x.time))}</span>Drive home${x.title ? ` <span class="muted">(${esc(x.title)})</span>` : ''}</div>
            ${preTag(i)}<div class="tl-sub">About ${esc(x.drive_min)} min ${x.how === 'route' ? 'by road' : '(estimated)'}${x.from_title ? ` from ${esc(shortName(x.from_title))}` : ''}</div></div>${level(x.soc)}</li>`;
        }
        if (x.type === 'stop') {
          // The level on the right: when the car arrives here.
          const from = x.from_title ? shortName(x.from_title) : 'the place before';
          return `<li class="tl-row tl-leave">${shape('car', 'blue', true)}<div class="tl-main">
            <div class="tl-title"><span class="tl-time">${esc(dayHm(x.time))}</span>${esc(x.title || 'Next place')} <span class="muted">· from ${esc(from)}</span></div>
            ${preTag(i)}<div class="tl-sub">${x.km != null ? `~${esc(Math.round(x.km))} km from ${esc(from)}${x.soc_from != null && x.soc != null ? ` (leaves with ${pct(x.soc_from)}, arrives with ${pct(x.soc)})` : ''} · ` : ''}the car does not come home in between, so no charging</div>${x.soc != null && x.soc < 0 ? `<div class="tl-sub warn-text">The battery runs out before this place: about ${esc(Math.round(-x.soc))}% short</div>` : ''}</div>${level(x.soc, x.soc != null && x.soc < 0 ? 'exp' : '')}</li>`;
        }
        // back home
        const nextLeave = items.slice(i + 1).find((y) => y.type === 'leave');
        const short = x.soc != null && (x.soc < 0 || (nextLeave && nextLeave.target_soc != null && x.soc < nextLeave.target_soc - 0.5));
        return `<li class="tl-row tl-back">${shape('home', 'grey', true)}<div class="tl-main">
          <div class="tl-title"><span class="tl-time">${x.estimated ? '±' : ''}${esc(dayHm(x.time))}</span>Back home${x.title && !x.estimated ? ` <span class="muted">(${esc(x.title)})</span>` : ''}</div>
          ${x.away_now ? '<div class="tl-sub muted">The car is away now; charging is planned from when it is back. Arrival level is an estimate.</div>' : x.estimated ? '<div class="tl-sub muted">When you leave for home plus the drive</div>' : ''}
          ${x.from_title && x.km != null ? `<div class="tl-sub">~${esc(Math.round(x.km))} km from ${esc(shortName(x.from_title))}${x.soc_from != null ? ` (leaves with ${pct(x.soc_from)})` : ''}</div>` : ''}
          ${x.soc != null && x.soc < 0 ? `<div class="tl-sub warn-text">The battery runs out on this trip: about ${esc(Math.round(-x.soc))}% short. Charge on the way, or set a higher target</div>` : x.soc != null && x.soc <= 0 ? '<div class="tl-sub warn-text">The battery may not be enough for this trip there and back: charge on the way</div>' : ''}
          ${x.soc != null && x.soc > 0 && x.soc < 10 ? '<div class="tl-sub warn-text">Low when you are back: a higher target for this trip gives more room</div>' : ''}
          ${x.charge_stops ? chargeStopsHtml(x.charge_stops) : ''}
          ${x.soc == null ? '<div class="tl-sub muted">What the trip costs is not known, so the level after it is not known either</div>' : !short && nextLeave ? '<div class="tl-sub muted">Enough for the next trip: no charging needed</div>' : ''}</div>${x.away_now && x.soc != null ? `<span class="tl-level ${short ? 'exp' : ''}" title="Estimated battery on arrival">~${pct(x.soc)}</span>` : level(x.soc, short ? 'exp' : '')}</li>`;
      };

      // Charging stops on the way (#37): the suggestions, or why there are none.
      // A long trip can need more stops (#40): one block per stop.
      const cstopsDetour = () => (cstopsNow ? `${cstopsNow.max_detour_km} km` : 'see Plan');
      function chargeStopsHtml(c) {
        const where = 'Plan › Charging stops on the way';
        const why = {
          pending: 'Looking up charging stations along the route…',
          needs_routing: 'Charging stops need the route: choose how under Plan › Trip distances and privacy.',
          no_key: `Add your Open Charge Map API key under ${where}.`,
          no_position: 'The destination has no position (only a distance you entered), so there is no route to search along.',
          no_route: 'No route was found to the destination.',
          bad_key: `Open Charge Map did not accept the API key (${where}).`,
          failed: 'Charging stations could not be looked up. The app tries again later.',
          none: `No charging station on the way fits your settings (power, connector, detour, country, preferred operators)${c.reach_km != null ? `, within ~${esc(c.reach_km)} km` : ''}. Change them under ${where}.`,
        };
        const legs = c.legs && c.legs.length ? c.legs : c.stops && c.stops.length ? [{ n: 1, on_way_back: c.on_way_back, stations: c.stops, longer_only: c.longer_only, others_only: c.others_only }] : [];
        const count = legs.length > 1 ? ` · ${esc(legs.length)} stops` : '';
        const need = `Charge on the way${legs.length === 1 && legs[0].on_way_back ? ' back' : ''}: about ${esc(Math.ceil(c.need_pct))}%${c.need_kwh != null ? ` (~${esc(tidy(c.need_kwh))} kWh)` : ''} in total to stay above ${esc(c.reserve_pct)}%${count}`;
        if (c.status !== 'ok' && c.status !== 'partial') return `<div class="cstops"><div class="cstops-head">${need}</div><div class="muted small">${why[c.status] || why.failed}</div></div>`;
        // One station: the best first, the others as alternatives (#50), each
        // with its own level on arrival.
        const station = (st) => `<a href="${esc(st.url)}" target="_blank" rel="noopener">${esc(st.name || 'Charging station')}</a>${st.town ? ` <span class="muted">· ${esc(st.town)}${st.country ? ` (${esc(st.country)})` : ''}</span>` : ''}
          <div class="muted small">${st.operator ? `${esc(st.operator)}${st.preferred ? ' <span class="chip">preferred</span>' : ''} · ` : ''}${esc(st.power_kw)} kW ${esc(st.connectors.join(', '))} · ${esc(st.points)} ${st.points === 1 ? 'point' : 'points'}${st.arrive_pct != null ? ` · arrive with ~${esc(st.arrive_pct)}%` : ''} · ~${esc(st.km_from_home)} km from home${legs.length > 1 && st.on_way_back !== legs[0].on_way_back ? (st.on_way_back ? ' (way back)' : ' (way there)') : ''} · +${esc(tidy(st.detour_km))} km detour</div>`;
        const choice = (list) => `<div class="cstops-best">${station(list[0])}</div>${list.length > 1 ? `<div class="muted small cstops-or">Or:</div><ul>${list.slice(1).map((st) => `<li>${station(st)}</li>`).join('')}</ul>` : ''}`;
        const leg = (l) => {
          const head = legs.length > 1
            ? `<div class="cstops-leg">Stop ${esc(l.n)}${l.on_way_back ? ' (on the way back)' : ''}${l.km_on_trip != null ? ` · after ~${esc(l.km_on_trip)} km` : ''}${l.charge_to_pct != null ? ` · charge to ${esc(l.charge_to_pct)}%` : ''}</div>`
            : l.charge_to_pct != null ? `<div class="muted small">Charge to ${esc(l.charge_to_pct)}%.</div>` : '';
          return `${head}
          ${legs.length === 1 && l.on_way_back ? '<div class="muted small">You get there with enough left: charge on the way back, so these stations are on the side of the road going home.</div>' : ''}
          ${l.longer_only ? `<div class="muted small warn-text">No station within your maximum detour by road (${esc(cstopsDetour(c))}). These need a longer detour, for example on the other side of the motorway.</div>` : ''}
          ${l.others_only ? '<div class="muted small">None of your preferred operators is on the way: these are other operators.</div>' : ''}
          ${choice(l.stations)}`;
        };
        // The route on a map (#47), when a map is chosen under Plan.
        const mp = c.map;
        const mapData = mapDataOf(c);
        const mapHtml = mapData ? `<details class="cstops-map"${keep(`map:${mp.dest.lat.toFixed(3)},${mp.dest.lon.toFixed(3)}`)} data-map="${esc(JSON.stringify(mapData))}">
          <summary>Show the route on a map</summary>
          <div class="map-box"></div>
          <div class="muted small">Numbers: the stops; small dots: the other stations of a stop. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&amp;route=${esc(`${mp.home.lat},${mp.home.lon}`)}%3B${esc(`${mp.dest.lat},${mp.dest.lon}`)}" target="_blank" rel="noopener">Open on openstreetmap.org</a></div>
        </details>` : '';
        return `<div class="cstops"><div class="cstops-head">${need}</div>
          ${mapHtml}
          ${legs.map(leg).join('')}
          ${c.status === 'partial' ? `<div class="muted small warn-text">After ~${esc(c.gap_km)} km no charging station fits your settings (power, connector, detour, country, preferred operators). Change them under ${where}.</div>` : ''}
          <div class="muted small">Stations from Open Charge Map. Each stop is as late as the battery allows (fast charging when nearly empty); the best station first: your operators, the most power, the most points${legs.length > 1 ? '. The next stop is planned from the first station' : ''}. Not live: check availability in your charging app.</div></div>`;
      }

      // One line per day; tap a day for all its details (the rows above).
      const when = (x) => (x.type === 'charge' ? x.start : x.time);
      const dayKey = (ms) => tzFmt(ms, { year: 'numeric', month: '2-digit', day: '2-digit' });
      const dayName = (ms) => tzFmt(ms, { weekday: 'short', day: 'numeric' });
      // A short name for a trip: "To Main Street 12 1234 AB Springfield" → "Main Street".
      const shortName = (t) => {
        const n = String(t || 'Trip').replace(/^\s*(naar|to)\s+/i, '').trim();
        const cut = n.replace(/\s+\d.*$/, '').replace(/,.*$/, '').trim();
        return (cut || n).slice(0, 28);
      };
      const backAfter = (i) => {
        for (let k = i + 1; k < items.length; k++) {
          if (items[k].type === 'leave') return null;
          if (items[k].type === 'back') return { x: items[k], i: k };
        }
        return null;
      };
      const whole = (v) => (v == null ? '' : `${Math.round(v)}%`);
      const days = [];
      const used = new Set();
      items.forEach((x, i) => {
        const key = dayKey(when(x));
        let day = days[days.length - 1];
        if (!day || day.key !== key) { day = { key, at: when(x), parts: [], rows: [], warn: false, est: known > 0 && when(x) >= known }; days.push(day); }
        day.rows.push(rowHtml(x, i));
        if (x.type === 'charge') {
          const cls = x.minimum ? 'min' : x.expected ? 'exp' : 'plan';
          day.parts.push(`<span class="tl-p ${x.if_plugged ? 'exp' : cls}">⚡ ${x.if_plugged ? 'if plugged in: ' : ''}${x.unknown_prices ? '' : `${esc(hm(x.start))} `}to ${whole(x.soc_to)}${x.unknown_prices ? ' (prices not known yet)' : ''}</span>`);
          return;
        }
        if (x.type === 'leave') {
          const b = backAfter(i);
          const sameDay = b && dayKey(b.x.time) === key;
          if (sameDay) used.add(b.i);
          const low = x.soc != null && x.target_soc != null && x.soc < x.target_soc - 0.5;
          const empty = b && b.x.soc != null && b.x.soc <= 0;
          if (low || empty) day.warn = true;
          const lv = x.soc != null && sameDay && b.x.soc != null ? `${whole(x.soc)} → ${whole(b.x.soc)}` : x.soc != null ? whole(x.soc) : '';
          if (b && b.x.soc != null && b.x.soc < 10) day.warn = true;
          const cs = b && b.x.charge_stops;
          const stopOk = cs && (cs.status === 'ok' || cs.status === 'partial');
          const md = stopOk ? mapDataOf(cs) : null;
          const mapBtn = md ? ` <button type="button" class="tl-map" data-route-map="${esc(JSON.stringify(md))}" data-title="${esc(`Route to ${shortName(x.title)}${cs.legs.length > 1 ? ` · ${cs.legs.length} stops` : ' · 1 stop'}`)}" title="Show the route on a map" aria-label="Show the route on a map">🗺</button>` : '';
          const stopOnWay = stopOk ? ` <span class="tl-p exp">charge on the way${cs.legs && cs.legs.length > 1 ? ` (${esc(cs.legs.length)} stops)` : ''}</span>${mapBtn}` : '';
          // More places in a row: "Work → Gym".
          const via = items.slice(i + 1, b ? b.i : items.length).filter((y) => y.type === 'stop').map((y) => ` → <strong>${esc(shortName(y.title))}</strong>`).join('');
          // A trip home in the calendar (#62): there until it leaves for home, then home ±.
          const dh = items.slice(i + 1, b ? b.i : items.length).find((y) => y.type === 'drive_home');
          // Preconditioning during this trip (#64): for the next place, the trip
          // home or the way back, in the line of the trip: "Office 07:30–17:00 · ❄ 16:45".
          let tripEnd = items.findIndex((y, k) => k > i && (y.type === 'leave' || y.type === 'back'));
          if (tripEnd < 0) tripEnd = items.length;
          const preIn = [];
          for (let k = i + 1; k < tripEnd; k++) {
            if (items[k].type === 'precondition' && items[k].kind !== 'out' && dayKey(items[k].time) === key) { preIn.push(items[k]); used.add(k); }
          }
          const preTxt = preIn.map((y) => ` · ❄ ${esc(hm(y.time))}`).join('');
          const span = dh && dayKey(dh.time) === key ? `–${esc(hm(dh.time))}${preTxt}${sameDay ? ` · home ±${esc(hm(b.x.time))}` : ''}` : sameDay ? `–${esc(hm(b.x.time))}${preTxt}` : preTxt;
          day.parts.push(`<span class="tl-p"><strong>${esc(shortName(x.title))}</strong>${via} ${esc(hm(x.time))}${span}${lv ? ` · <span class="${low || empty ? 'warn-text' : ''}">${lv}</span>` : ''}${stopOnWay}</span>`);
          return;
        }
        if (x.type === 'precondition') {
          if (used.has(i)) return; // shown in the line of its trip
          day.parts.push(`<span class="tl-p">❄ ${esc(hm(x.time))}</span>`);
          return;
        }
        if (used.has(i)) return;
        if (x.type === 'stop' || x.type === 'drive_home') return; // shown with the trip it belongs to
        if (x.soc != null && x.soc < 10) day.warn = true;
        day.parts.push(`<span class="tl-p">${x.away_now ? 'Car away · back' : 'back'} ${esc(hm(x.time))}${x.soc != null ? ` · ${x.away_now ? '~' : ''}${whole(x.soc)}` : ' · arrival level unknown'}</span>`);
      });
      const rows = days.map((day) => `<details class="tl-day${day.warn ? ' warn' : ''}${day.est ? ' est' : ''}"${keep(`day:${day.key}`)}>
          <summary><span class="tl-dayname">${esc(dayName(day.at))}</span><span class="tl-daytext">${day.parts.join('<span class="tl-dot"> · </span>')}${day.est ? ' <span class="chip tl-est">estimate</span>' : ''}</span></summary>
          <ul class="timeline">${day.rows.join('')}</ul>
        </details>`).join('');
      const real = n.real_prices_until || 0;
      const priceNote = known
        ? `Prices are known until ${esc(dayHm(real || known))}${real && known > real + 3600000 ? `, with the price forecast until ${esc(dayHm(known))}` : ''}. Later days are marked <em>estimate</em>: the expected levels count on your trips and targets, but when and at what price the car charges is not known yet.`
        : '';
      return `<div class="card next-goal${lowSeen ? ' low' : ''}" id="next-goal-card">
        <div class="ready-kicker">LOOKING AHEAD · THE COMING DAYS</div>
        ${aheadButtonsHtml()}
        ${placeNote(d)}
        <div class="tl-days">${rows || `<p class="muted small">${aheadDays === 1 ? 'Nothing planned in the next 24 hours.' : 'No departures in this period.'}</p>`}</div>
        <p class="muted small"><span class="tl-key exp"></span>Orange is expected charging after a trip. Tap a day for the details.</p>
        ${priceNote && days.some((x) => x.est) ? `<p class="muted small">${priceNote}</p>` : ''}
      </div>`;
    }

    // ---------- More than one car: which one is connected ----------
    // "Charge more for this trip?" (Settings › Rules): the question, or your answer.
    function tripTopupHtml(d) {
      const t = d.trip_topup;
      if (!t) return '';
      const what = `${esc(t.title || 'The next trip')} (${esc(dayHm(t.time))})`;
      if (t.state === 'asked') {
        return `<div class="card attention">
          <div class="ready-kicker">THIS TRIP NEEDS MORE CHARGE</div>
          <h2>${shape('bolt', 'orange', true)}Charge to ${esc(t.soc)}% for this trip?</h2>
          <p class="muted small">${what} costs about ${esc(Math.round(t.pct))}%. With ${esc(t.from)}% you are back home with about ${esc(Math.round(t.from - t.pct))}%.${t.pct > 100 ? ' Even at 100% it is not enough: charge on the way.' : ''} Only for this trip; your target stays ${esc(t.from)}% for other trips.</p>
          <div class="buttons">
            <button type="button" class="primary" data-topup="yes" data-token="${esc(t.token)}">Yes, charge to ${esc(t.soc)}%</button>
            <button type="button" class="secondary" data-topup="no" data-token="${esc(t.token)}">No, keep ${esc(t.from)}%</button>
          </div>
        </div>`;
      }
      if (t.state === 'yes') return `<div class="note">${shape('bolt', 'blue', true)} <strong>Charging to ${esc(t.soc)}% for ${what}</strong>, because you said yes (instead of ${esc(t.from)}%).</div>`;
      return `<div class="note">${shape('bolt', 'grey', true)} You chose to keep ${esc(t.from)}% for ${what}. The trip costs about ${esc(Math.round(t.pct))}%.</div>`;
    }

    function connectedCarHtml(d) {
      const c = d.cars;
      if (!c) return '';
      const cur = c.list.find((x) => x.id === c.connected_id);
      const name = cur ? esc(cur.name) : 'a car';
      const conflictCar = c.conflict ? c.list.find((x) => x.id === c.conflict) : null;
      const HOW = {
        chosen: `Chosen by you. Back to automatic when the car is unplugged.${conflictCar ? ` <strong>Note:</strong> ${esc(conflictCar.name)} says it is plugged in.` : ''}`,
        sensor: `Recognised by its plug sensor.`,
        charging_sensor: `Recognised by its charging sensor.`,
        no_other: `No other car says it is plugged in.`,
        last: `No car connected. The plan is for ${name}, the last car that was connected.`,
        first: `No car connected. The plan is for ${name}.`,
        usual: `No car connected. The plan is for ${name}, the usual car on this charger.`,
        only: `The other car is on another charger, so this is ${name}.`,
        guess: `The app cannot tell which car is connected and plans for ${name} for now. <strong>Which car is it?</strong>`,
      };
      const connected = c.charger_plugged !== false && !['last', 'first', 'usual'].includes(c.how);
      return `
        <div class="card connected-car${c.ask ? ' attention' : ''}">
          <div class="card-title-row"><div>
            <div class="ready-kicker">${connected ? "CONNECTED CAR" : "NEXT CAR"}</div>
            <h2>${shape('car', c.ask ? 'orange' : 'blue', true)}${name}</h2>
          </div></div>
          <p class="muted small">${HOW[c.how] || ''}</p>
          <div class="buttons car-picker">
            ${c.list.map((x) => `<button type="button" class="${c.chosen && x.id === c.connected_id ? 'primary' : 'secondary'}" data-connect="${esc(x.id)}">${esc(x.name)}</button>`).join('')}
            <button type="button" class="${c.chosen ? 'secondary' : 'primary'}" data-connect="">Automatic</button>
          </div>
        </div>`;
    }

    function bindCars() {
      document.querySelectorAll('[data-connect]').forEach((b) => {
        b.onclick = async () => {
          b.disabled = true;
          try {
            await api('POST', 'api/vehicles/connected', { vehicle_id: b.dataset.connect || null });
          } catch (err) {
            alert(err.message);
          }
          loadOverview(true);
        };
      });
    }

    // ---------- Charge now ----------
    // The car stops at its own charge limit.
    function carLimitNote(lim, wanted, controlAllowed) {
      if (!lim || lim.value == null) return '';
      const why = !lim.writable
        ? 'Your car does not allow changing it from Home Assistant: raise it in the car or its app to charge further.'
        : !controlAllowed
          ? 'The app sets it automatically once Allow control is on.'
          : 'Changing it automatically is off in Settings › Rules.';
      return `<div class="note">Your car stops charging at <strong>${esc(lim.value)}%</strong> (${esc(lim.name)}), below the wanted ${esc(wanted)}%. The app plans up to ${esc(lim.value)}%. ${why}</div>`;
    }

    // What happens with the car's own charge limit for a choice.
    function limitLine(l, compact) {
      if (!l || l.reason === 'none' || l.now == null) return '';
      if (l.managed) {
        if (l.to !== l.now) return `<p class="small">${shape('car', 'green', true)} Car's charge limit: ${esc(l.now)}% → <strong>${esc(l.to)}%</strong>, set automatically${compact ? '' : ', and back when this ends'}.</p>`;
        return compact ? '' : `<p class="small muted">Car's charge limit stays at ${esc(l.now)}% (already right).</p>`;
      }
      if (!(l.goal > l.now)) return '';
      const why = l.reason === 'read_only' ? 'Your car does not allow changing it from Home Assistant; raise it in the car or its app.'
        : l.reason === 'control_off' ? 'The app changes it automatically once Allow control is on.'
          : 'Changing it automatically is off in Settings › Rules.';
      return `<div class="note">Car's charge limit is ${esc(l.now)}%, below ${esc(l.goal)}%. ${why}</div>`;
    }

    function bindRaiseLimit(after) {
      document.querySelectorAll('.raise-limit').forEach((btn) => {
        btn.onclick = async (e) => {
          e.preventDefault();
          const out = btn.parentElement.querySelector('.raise-result');
          btn.disabled = true;
          btn.textContent = 'Sending…';
          try {
            const r = await api('POST', 'api/vehicle/charge_limit', { value: btn.dataset.value });
            out.innerHTML = `<p class="small"><span class="ok">Sent: ${esc(r.value)}%.</span>${Number(r.value) !== Number(btn.dataset.value) ? ' (rounded up to a value the car accepts)' : ''} The car can take a few minutes to report the new limit.</p>`;
            setTimeout(after, 4000);
          } catch (err) {
            out.innerHTML = `<p class="small differ">${esc(err.message)}</p>`;
            btn.disabled = false;
            btn.textContent = `Raise the car's limit to ${btn.dataset.value}%`;
          }
        };
      });
    }

    function boostGoalText(b, d) {
      if (b.mode === 'soc') return `up to ${b.value}%`;
      if (b.mode === 'kwh') return `${b.value} kWh`;
      if (b.mode === 'on') return 'on until you press Stop or unplug (any car, also a visitor\'s)';
      return `up to the plan's target (${d.planning.target_soc}%)`;
    }

    let boostMessage = '';

    // Result of a real start/stop command.
    function sendHtml(send, verb) {
      if (!send) return '';
      if (send.sent) return `<div class="note">${verb} sent to the charger at ${esc(hm(send.at))}${send.command ? `: <span class="cmd">${esc(send.command.service)}</span>` : ''}.</div>`;
      if (send.note) return `<div class="note">${esc(send.note)}.</div>`;
      if (send.error) return `<div class="${/Allow control is off/.test(send.error) ? 'note' : 'error'}">${verb} not sent: ${esc(send.error)}.</div>`;
      return '';
    }

    // ---------- Quick choices on Home ----------
    let minDefault = 30;

    function quickHtml(d) {
      if (d.boost) return boostHtml(d);
      const v = d.vehicle || {};
      const opts = [];
      if (d.normal_plan && d.normal_plan.needed_kwh != null) opts.push(`<option value="target">Plan target (${d.planning.target_soc}%)</option>`);
      if (v.soc != null && v.mode !== 'fixed_kwh') opts.push('<option value="soc">Battery level</option>');
      opts.push('<option value="kwh">Fixed amount (kWh)</option>');
      const canMin = v.soc != null && v.mode !== 'fixed_kwh';
      return `
        <div class="card quick">
          <div class="card-title-row"><h2>${shape('bolt', 'amber', true)} Quick choices</h2><span class="src">Temporary</span></div>
          ${modeHtml(d)}
          <div class="qsec action-tile">
            <div class="qhead">${shape('bolt', 'blue', true)}<div><strong>Charge now</strong><div class="muted small">Start immediately, up to a goal you choose.</div></div></div>
            <form id="boost-form" class="choice-form">
              <select name="mode" aria-label="Charge now goal">${opts.join('')}</select>
              <div class="choice-value"><input name="value" type="number" step="any" min="0" hidden><span class="muted small" id="boost-unit"></span></div>
              <button class="primary" type="submit">Continue</button>
            </form>
            <div style="margin-top:8px"><button class="secondary" type="button" id="boost-on" style="width:100%">Just turn it on</button><p class="muted small" style="margin:6px 0 0">No goal, no cheap hours, no car data (also for a visitor's car): charges until you press Stop or the car is unplugged.</p></div>
            <div id="boost-check">${boostMessage}</div>
          </div>
          <div class="qsec action-tile">
            <div class="qhead">${shape('car', 'amber', true)}<div><strong>Guest charging</strong><div class="muted small">For someone else's car on their own charge card. No plan: charging starts as soon as the charger accepts the card.</div></div></div>
            <button class="secondary" type="button" id="boost-guest" style="width:100%">Let a guest charge</button>
            <div id="guest-check"></div>
          </div>
          ${canMin ? `
          <div class="qsec action-tile">
            <div class="qhead">${shape('battery', 'purple', true)}<div><strong>Quick minimum</strong><div class="muted small">Charge immediately to this level, then resume the plan.</div></div></div>
            <form id="min-form" class="choice-form slider-choice">
              <div class="field"><label>Minimum <output class="range-value">${minDefault}%</output></label>
                <input name="value" type="range" min="20" max="45" step="5" value="${minDefault}" data-mushroom-range="1" data-unit="%">
              </div>
              <button class="secondary" type="submit">Continue</button>
            </form>
            <div id="min-check"></div>
          </div>` : ''}
          ${!d.pause && !d.released ? pauseTileHtml(d) : ''}
          <div class="qsec action-tile">
            <div class="qhead">${shape('flag', d.charge_for ? 'blue' : 'grey', true)}<div><strong>Ready later</strong><div class="muted small">Move the goal to tomorrow or the day after when that is cheaper.</div></div></div>
            <div id="cf-box"><p class="muted small">Loading…</p></div>
          </div>
        </div>`;
    }

    // ---------- Pause until and Hand back control (#33) ----------
    let pauseMessage = '';
    let pauseDefaultAt = 0;

    // "YYYY-MM-DDTHH:MM" in the plan's time zone, for a datetime-local input.
    function inputInTz(ms, tz) {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
      }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
      return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
    }

    function pauseTileHtml(d) {
      // The default stays the same between reloads, so the page does not change by itself.
      if (!(pauseDefaultAt > Date.now() + 60000)) pauseDefaultAt = Math.ceil((Date.now() + 2 * 3600000) / 900000) * 900000;
      const later = pauseDefaultAt;
      return `
          <div class="qsec action-tile">
            <div class="qhead">${shape('pause', 'amber', true)}<div><strong>Pause</strong><div class="muted small">No charging until the moment you choose, whatever the plan says.</div></div></div>
            <form id="pause-form" class="choice-form">
              <select name="until" aria-label="Pause until">
                <option value="time">Until a time</option>
                <option value="unplug">Until the car is unplugged</option>
                <option value="resume">Until I resume</option>
              </select>
              <div class="choice-value"><input name="datetime" type="datetime-local" aria-label="Pause until this time" value="${esc(inputInTz(later, d.time_zone))}"></div>
              <button class="secondary" type="submit">Pause</button>
            </form>
            <div id="pause-check">${pauseMessage}</div>
          </div>`;
    }

    function pauseCardHtml(d) {
      if (d.released) {
        return `
        <div class="card pause-card">
          <h2>${shape('control', 'grey', true)} Control handed back to you</h2>
          <p>Since ${esc(dayHm(d.released.since))} the app sends nothing to the charger${d.battery ? ' and the home battery' : ''}. The plan below is only advice.</p>
          <p class="muted small">What was put back is listed under <a href="#" data-goto="log">Activity › Log</a>.</p>
          <div class="buttons"><button class="primary" type="button" id="release-resume">Resume control</button></div>
          <div id="pause-result">${pauseMessage}</div>
        </div>`;
      }
      const p = d.pause;
      if (!p) return '';
      const after = p.mode === 'time'
        ? 'The plan below starts after the pause.'
        : 'Charging in the plan below does not happen while the pause lasts.';
      return `
        <div class="card pause-card">
          <h2>${shape('pause', 'amber', true)} ${esc(p.text)}</h2>
          <p>The app does not start the charger, also not for the minimum, Ready Guard or preconditioning. ${after}</p>
          ${!d.control_allowed ? '<p class="muted small">Allow control is off: nothing is sent; the Log shows what the app would do.</p>' : ''}
          <div class="buttons"><button class="primary" type="button" id="pause-resume">Resume now</button></div>
          <p class="muted small">Charge now also ends the pause.</p>
          <div id="pause-result">${pauseMessage}</div>
        </div>`;
    }

    function bindPause() {
      const f = $('pause-form');
      if (f) {
        const sync = () => { f.datetime.parentElement.hidden = f.until.value !== 'time'; };
        f.until.onchange = sync;
        sync();
        f.onsubmit = async (e) => {
          e.preventDefault();
          const btn = f.querySelector('button[type=submit]');
          btn.disabled = true;
          btn.textContent = 'Pausing…';
          try {
            const r = await api('POST', 'api/pause', { until: f.until.value, ...(f.until.value === 'time' ? { datetime: f.datetime.value } : {}) });
            pauseMessage = sendHtml(r.send, 'Pause');
            await loadOverview();
            setTimeout(() => { pauseMessage = ''; }, 60000);
          } catch (err) {
            $('pause-check').innerHTML = `<div class="error">${esc(err.message)}</div>`;
            btn.disabled = false;
            btn.textContent = 'Pause';
          }
        };
      }
      for (const [id, path] of [['pause-resume', 'api/pause'], ['release-resume', 'api/release']]) {
        const btn = $(id);
        if (btn) btn.onclick = async () => {
          btn.disabled = true;
          btn.textContent = 'Resuming…';
          try {
            const r = await api('DELETE', path);
            pauseMessage = `<p class="muted small">Resumed.${r.next ? ` The plan takes over: ${esc(wantText(r.next).toLowerCase())} (${esc(r.next.reason)}).` : ''}</p>${sendHtml(r.send, r.send && r.send.command && r.send.command.what === 'start charging' ? 'Start' : 'Pause')}`;
            await loadOverview();
            setTimeout(() => { pauseMessage = ''; }, 60000);
          } catch (err) {
            $('pause-result').innerHTML = `<div class="error">${esc(err.message)}</div>`;
            btn.disabled = false;
            btn.textContent = id === 'pause-resume' ? 'Resume now' : 'Resume control';
          }
        };
      }
    }

    // How to charge: price plan, plan and solar, solar only.
    const MODE_TEXT = {
      plan: 'Only the price plan; the sun is not used for the car.',
      plan_solar: 'The price plan, counting on the expected sun, plus charging on surplus whenever there is some.',
      solar: 'Only on solar surplus, nothing from the grid by the plan. Charge now and the minimum still work.',
    };
    function modeHtml(d) {
      const sol = d.solar || {};
      // Without solar there is nothing to choose: setting it up is in Settings › Solar.
      if (!sol.enabled) return '';
      const n = d.solar_now;
      let now = '';
      if (n && sol.mode !== 'plan') {
        const kw = (w) => `${(Math.abs(w) / 1000).toFixed(1)} kW`;
        const gridTxt = Number.isFinite(n.grid_w) ? (n.grid_w < 0 ? `exporting ${kw(n.grid_w)}` : `importing ${kw(n.grid_w)}`) : 'grid meter not readable';
        now = `<p class="small">${shape('sun', n.code === 'solar' ? 'amber' : 'grey', true)} Now: ${esc(gridTxt)}${n.code === 'solar' ? (n.equalizer ? ' · charging on solar through the Easee Equalizer' : ` · charging on solar at ${esc(n.amps)} A${n.phases === 1 ? ', one phase' : ''}`) : ''}. <span class="muted">${n.equalizer && n.code === 'solar' ? '' : esc(n.reason || '')}</span></p>`;
      }
      return `
          <div class="qsec action-tile mode-tile">
            <div class="qhead">${shape('sun', sol.mode === 'plan' ? 'grey' : 'amber', true)}<div><strong>Charging mode</strong><div class="muted small">${esc(MODE_TEXT[sol.mode])}</div></div></div>
            <div class="mode-pills">
              ${[['plan', 'Price plan'], ['plan_solar', 'Plan + solar'], ['solar', 'Solar only']].map(([k, l]) => `<button class="${sol.mode === k ? 'primary' : 'secondary'} mode-btn" data-mode="${k}">${l}</button>`).join('')}
            </div>
            ${now}
            ${Number.isFinite(sol.expected_kwh_left_today) && sol.mode !== 'plan' ? `<p class="muted small">Expected sun left today for the house and the car: ${tidy(sol.expected_kwh_left_today)} kWh (${esc(sol.forecast_source === 'energy' ? 'Energy dashboard forecast' : 'forecast sensor')}).</p>` : ''}
          </div>`;
    }

    function bindModes() {
      document.querySelectorAll('.mode-btn').forEach((b) => {
        b.onclick = async () => {
          b.disabled = true;
          try {
            await api('POST', 'api/chargemode', { mode: b.dataset.mode });
          } catch (err) {
            alertBox(err.message);
          }
          loadOverview(true);
        };
      });
    }

    function alertBox(msg) {
      const box = document.querySelector('.quick');
      if (box) box.insertAdjacentHTML('afterbegin', `<div class="error">${esc(msg)}</div>`);
    }

    // When and for what a ready-for choice was made.
    function cfOrigin(a) {
      const when = a.created ? `Chosen ${esc(dayHm(a.created))}` : 'Chosen';
      const what = a.based_on
        ? `for ${a.based_on.title ? esc(a.based_on.title) : esc(SOURCE_NAMES[a.based_on.source] || a.based_on.source)} (${esc(dayHm(a.based_on.time))}); ends by itself when that departure is removed`
        : 'when no departure was planned that day';
      return `${when}, ${what}.`;
    }

    function cfInfoHtml(c, o, until, minSoc) {
      const parts = [];
      if (o.before.length) {
        parts.push(`<div class="note">Before then: ${o.before.map((b) => `<strong>${esc(dayHm(b.time))}</strong> (${esc(SOURCE_NAMES[b.source] || b.source)}${b.title ? ': ' + esc(b.title) : ''})`).join(', ')}. ${o.before.length > 1 ? 'These get' : 'It gets'} at least <strong>${esc(minSoc)}%</strong>; the app charges that first, in the cheapest hours before it.${c.soc == null ? ' <span class="differ">The battery level is unknown, so the minimum cannot be checked.</span>' : ''}</div>`);
      }
      if (c.prices_until && c.prices_until >= until) parts.push('<p class="small muted">Prices are known up to then.</p>');
      else if (c.forecast) parts.push(`<p class="small muted">Real prices are known until ${esc(dayHm(c.prices_until))}; after that the price forecast is used. The plan is updated when the real prices come out (around 13:00), and never charges on a forecast price.</p>`);
      else parts.push(`<div class="note">No price forecast: the app only knows prices until ${c.prices_until ? esc(dayHm(c.prices_until)) : 'now'}. It plans with those and updates when new prices come out (around 13:00). Add a forecast in <a href="#" data-goto="prices">Settings › Prices</a> to choose the cheapest day.</div>`);
      return parts.join('');
    }

    async function loadChargeFor() {
      const box = $('cf-box');
      if (!box) return;
      let c;
      try {
        c = await api('GET', 'api/chargefor');
      } catch (err) {
        box.innerHTML = `<div class="error">${esc(err.message)}</div>`;
        return;
      }
      minDefault = c.min_default;
      const mf = $('min-form');
      if (mf && !mf.contains(document.activeElement)) {
        mf.value.value = String(c.min_default);
        refreshRangeValues(mf);
      }
      const a = c.active;
      if (a) {
        box.innerHTML = `
          <p>Ready <strong>${esc(dayHm(a.until))}</strong> at <strong>${esc(a.soc)}%</strong>${a.interim ? `, and at least <strong>${esc(a.min_soc)}%</strong> before ${esc(dayHm(a.interim.time))} (${esc(SOURCE_NAMES[a.interim.source] || a.interim.source)}${a.interim.title ? ': ' + esc(a.interim.title) : ''})` : ''}.</p>
          ${limitLine(c.limit)}
          <p class="muted small">${cfOrigin(a)} Ends by itself after ${esc(dayHm(a.until))}.</p>
          <button class="secondary" id="cf-clear">Back to normal</button>`;
        $('cf-clear').onclick = async () => {
          $('cf-clear').disabled = true;
          await api('DELETE', 'api/chargefor');
          loadOverview(true);
        };
        return;
      }
      const label = { tomorrow: 'Tomorrow', day_after: 'Day after tomorrow' };
      const optText = (o) => `${esc(o.time)} · ${esc(o.soc)}%${o.from ? '' : ' (no departure that day)'}`;
      box.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${['tomorrow', 'day_after'].map((k) => `<button class="secondary cf-day" data-day="${k}">${label[k]} <span class="muted small">${optText(c.options[k])}</span></button>`).join('')}
        </div>
        <form id="cf-form" hidden style="margin-top:12px">
          <div class="two">
            <div class="field"><label>Ready at</label><input name="time" type="time" step="300" required></div>
            <div class="field"><label>Battery level (%)</label><input name="soc" type="number" min="10" max="100" step="1" required></div>
          </div>
          <div class="field cf-min"><label>Minimum for departures before then</label>
            <select name="min_soc">${[20, 25, 30, 35, 40, 45].map((m) => `<option value="${m}">${m}%</option>`).join('')}</select></div>
          <div id="cf-info"></div>
          <div id="cf-limit"></div>
          <div class="buttons"><button class="primary" type="submit">Use this</button><button class="secondary" type="button" id="cf-cancel">Cancel</button></div>
          <div class="error form-error" hidden></div>
        </form>`;
      const f = $('cf-form');
      let day = null;
      const untilOf = () => {
        const o = c.options[day];
        // The chosen time on that date (shown in the plan's time zone).
        return Date.parse(`${o.date}T${f.time.value || o.time}:00`) - tzOffsetGuess(o.date);
      };
      const refresh = async () => {
        const o = c.options[day];
        f.querySelector('.cf-min').hidden = !o.before.length;
        $('cf-info').innerHTML = cfInfoHtml(c, o, untilOf(), f.min_soc.value);
        bindGoto($('cf-info'));
        try {
          const r = await api('POST', 'api/chargefor/preview', { day, time: f.time.value, soc: f.soc.value, min_soc: f.min_soc.value });
          $('cf-limit').innerHTML = limitLine(r.limit);
        } catch (err) {
          $('cf-limit').innerHTML = `<p class="small differ">${esc(err.message)}</p>`;
        }
      };
      box.querySelectorAll('.cf-day').forEach((b) => {
        b.onclick = () => {
          day = b.dataset.day;
          box.querySelectorAll('.cf-day').forEach((x) => x.classList.toggle('primary', x === b));
          const o = c.options[day];
          f.time.value = o.time;
          f.soc.value = o.soc;
          f.min_soc.value = String(c.min_default);
          f.hidden = false;
          refresh();
        };
      });
      f.onchange = refresh;
      $('cf-cancel').onclick = () => {
        f.hidden = true;
        box.querySelectorAll('.cf-day').forEach((x) => x.classList.remove('primary'));
      };
      f.onsubmit = async (e) => {
        e.preventDefault();
        const err = f.querySelector('.form-error');
        err.hidden = true;
        try {
          await api('POST', 'api/chargefor', { day, time: f.time.value, soc: f.soc.value, min_soc: f.min_soc.value });
          loadOverview(true);
        } catch (x) {
          err.textContent = x.message;
          err.hidden = false;
        }
      };
    }

    // Offset of the plan's time zone on a date, to turn a local time into a moment.
    function tzOffsetGuess(date) {
      const t = Date.parse(`${date}T12:00:00Z`);
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: lastPlan.time_zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(t));
      const g = Object.fromEntries(p.map((x) => [x.type, x.value]));
      return Date.UTC(+g.year, +g.month - 1, +g.day, +g.hour, +g.minute) - t;
    }

    function bindGoto(root) {
      root.querySelectorAll('[data-goto]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); showTab(a.dataset.goto); }; });
    }

    function boostHtml(d) {
      const b = d.boost;
      if (b && b.mode === 'guest') {
        return `
        <div class="card">
          <h2>${shape('car', 'amber', true)} Guest charging is on</h2>
          <p>Started at ${esc(hm(b.started))}. Plug in the car and use the guest's own charge card. Charging starts as soon as the charger accepts the card.</p>
          ${sendHtml(b.send, 'Start')}
          <p class="muted small">Ends when the guest unplugs, when you press Stop, or when no car is plugged in within 4 hours. Then your own plan takes over again. Your own car's charge limit and trips are left alone.${d.control_allowed ? '' : ' Allow control is off: nothing is sent to the charger.'}</p>
          <button class="secondary" id="boost-stop">Stop guest charging</button>
        </div>`;
      }
      if (b) {
        return `
        <div class="card">
          <h2>${shape('bolt', 'amber', true)} Charge now is on</h2>
          <p>Charging ${esc(boostGoalText(b, d))}, started at ${esc(hm(b.started))}.
            ${b.remaining_kwh != null ? `Still ${tidy(b.remaining_kwh)} kWh to go${b.end ? `, ready around ${esc(dayHm(b.end))}` : ''}.` : ''}</p>
          ${b.error ? `<div class="error">${esc(b.error)}</div>` : ''}
          ${sendHtml(b.send, 'Start')}
          <p class="muted small">${b.mode === 'on' ? 'Stops when you press Stop or the car is unplugged; then the normal plan takes over again.' : 'Stops by itself when the goal is reached or the car is unplugged; then the normal plan takes over again.'}${d.control_allowed ? (b.mode === 'on' ? ' When you stop it, the plan takes over again and starts or pauses the charger.' : ' When the goal is reached or you stop it, the plan takes over again and starts or pauses the charger.') : ' Allow control is off: nothing is sent to the charger, the Log tab shows what would be sent.'}</p>
          <button class="secondary" id="boost-stop">Stop charge now</button>
        </div>`;
      }
      const v = d.vehicle || {};
      const opts = [];
      if (d.normal_plan && d.normal_plan.needed_kwh != null) opts.push(`<option value="target">Up to the plan's target (${d.planning.target_soc}%)</option>`);
      if (v.soc != null && v.mode !== 'fixed_kwh') opts.push('<option value="soc">Up to a battery level</option>');
      opts.push('<option value="kwh">A fixed amount (kWh)</option>');
      return `
        <div class="card">
          <h2>${shape('bolt', 'grey', true)} Charge now</h2>
          <p class="muted small">Charge right away instead of waiting for the cheapest hours. The app first checks whether charging is already planned soon.</p>
          <form id="boost-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <select name="mode">${opts.join('')}</select>
            <input name="value" type="number" step="any" min="0" style="width:100px" hidden>
            <span class="muted small" id="boost-unit"></span>
            <button class="secondary" type="submit">Check</button>
          </form>
          <div id="boost-check">${boostMessage}</div>
        </div>`;
    }

    function boostCheckHtml(r, prefix = 'boost') {
      const parts = [];
      if (r.plugged === false) parts.push('<div class="error">The car is not plugged in.</div>');
      if (r.running) parts.push(`<div class="note">The plan is already charging now, until ${esc(hm(r.running.end))}. Charge now only helps if you need more than the plan gives.</div>`);
      else if (r.soon) {
        const mins = Math.max(1, Math.round((r.soon.start - Date.now()) / 60000));
        parts.push(`<div class="note">Charging is already planned soon: from ${esc(hm(r.soon.start))} (in ${mins} min) until ${esc(hm(r.soon.end))}, at ${r.soon.avg_price.toFixed(4)} /kWh on average. Waiting may be enough.</div>`);
      }
      if (r.above_limit) parts.push(carLimitNote(r.car_limit, r.wanted_soc, r.control_allowed));
      else parts.push(limitLine(r.limit));
      if (!(r.kwh > 0.01)) {
        if (!r.above_limit) parts.push('<p>Nothing to charge: the battery is already at that level.</p>');
        return parts.join('');
      }
      const n = r.now;
      const pl = r.plan;
      const line = (label, x) => (x.start ? `<tr><td>${label}</td><td>${esc(dayHm(x.start))}–${esc(hm(x.end))}</td><td class="n">${tidy(x.kwh)} kWh</td><td class="n">${money(x.cost)}</td></tr>` : `<tr><td>${label}</td><td colspan="3" class="muted">not possible with the known prices</td></tr>`);
      parts.push(`
        <table class="periods" style="margin-top:10px"><tr><th></th><th>When</th><th class="n">Energy</th><th class="n">Cost</th></tr>
          ${line('Charge now', n)}
          ${line(r.departure ? 'Cheapest before departure' : 'Cheapest known hours', pl)}
        </table>
        ${n.start && pl.start && n.kwh + 0.05 < r.kwh ? '<div class="note">Not all of it fits in the hours with known prices.</div>' : ''}
        ${r.extra_cost != null ? `<p>${r.extra_cost > 0.005 ? `Charging now costs about <strong>${money(r.extra_cost)}</strong> more.` : 'Charging now costs about the same.'}</p>` : ''}`);
      if (r.plugged !== false && !r.above_limit) {
        parts.push(`<div style="display:flex;gap:8px"><button class="primary" id="${prefix}-start">Charge now</button><button class="secondary" id="${prefix}-cancel">Cancel</button></div>
          <p class="muted small">${lastPlan && lastPlan.control_allowed ? 'This really starts the charger now (Allow control is on).' : 'Allow control is off: this only changes what the app would do (see the Log tab); nothing is sent to the charger.'}</p>`);
      }
      return parts.join('');
    }

    function bindBoost() {
      const stop = $('boost-stop');
      if (stop) stop.onclick = async () => {
        stop.disabled = true;
        stop.textContent = 'Stopping…';
        const r = await api('DELETE', 'api/boost');
        boostMessage = `<p class="muted small">${lastPlan && lastPlan.boost && lastPlan.boost.mode === 'guest' ? 'Guest charging' : 'Charge now'} stopped.${r.next ? ` The plan takes over: ${esc(wantText(r.next).toLowerCase())} (${esc(r.next.reason)}).` : ''}</p>${sendHtml(r.send, r.send && r.send.command && r.send.command.what === 'start charging' ? 'Start' : 'Pause')}`;
        await loadOverview();
        setTimeout(() => { boostMessage = ''; }, 60000);
      };
      // "Just turn it on": Charge now without a goal, in one tap.
      const on = $('boost-on');
      if (on) on.onclick = async () => {
        on.disabled = true;
        on.textContent = 'Turning on…';
        try {
          const r = await api('POST', 'api/boost', { mode: 'on' });
          boostMessage = sendHtml(r.send, 'Start');
          await loadOverview();
          setTimeout(() => { boostMessage = ''; }, 60000);
        } catch (err) {
          $('boost-check').innerHTML = `<div class="error">${esc(err.message)}</div>`;
          on.disabled = false;
          on.textContent = 'Just turn it on';
        }
      };
      const guest = $('boost-guest');
      if (guest) guest.onclick = async () => {
        guest.disabled = true;
        try {
          await api('POST', 'api/boost', { mode: 'guest' });
          await loadOverview();
        } catch (err) {
          $('guest-check').innerHTML = `<div class="error">${esc(err.message)}</div>`;
          guest.disabled = false;
        }
      };
      const f = $('boost-form');
      if (!f) return;
      const syncMode = () => {
        const m = f.mode.value;
        f.value.hidden = m === 'target';
        f.value.required = m !== 'target';
        $('boost-unit').textContent = m === 'soc' ? '%' : m === 'kwh' ? 'kWh' : '';
        f.value.placeholder = m === 'soc' ? '90' : '10';
        $('boost-check').innerHTML = '';
      };
      f.mode.onchange = syncMode;
      syncMode();
      f.onsubmit = (e) => {
        e.preventDefault();
        runBoostCheck({ mode: f.mode.value, value: f.value.value }, $('boost-check'), 'boost');
      };
      const mf = $('min-form');
      if (mf) mf.onsubmit = (e) => {
        e.preventDefault();
        runBoostCheck({ mode: 'soc', value: mf.value.value, minimum: true }, $('min-check'), 'min');
      };
    }

    // Check a Charge now goal and offer to start it.
    async function runBoostCheck(goal, box, prefix) {
        boostMessage = '';
        box.innerHTML = '<p class="muted small">Checking…</p>';
        try {
          const r = await api('POST', 'api/boost/preview', goal);
          box.innerHTML = boostCheckHtml(r, prefix);
          const go = $(`${prefix}-start`);
          if (go) go.onclick = async () => {
            go.disabled = true;
            go.textContent = 'Starting…';
            try {
              await api('POST', 'api/boost', goal);
              loadOverview();
            } catch (err) {
              box.insertAdjacentHTML('beforeend', `<div class="error">${esc(err.message)}</div>`);
              go.disabled = false;
              go.textContent = 'Charge now';
            }
          };
          const cancel = $(`${prefix}-cancel`);
          if (cancel) cancel.onclick = () => { box.innerHTML = ''; };
        } catch (err) {
          box.innerHTML = `<div class="error">${esc(err.message)}</div>`;
        }
    }

    function vehicleSessionHtml(d) {
      const v = d.vehicle;
      if (!v || v.mode === 'sensor' || !v.mode) return '';
      const ss = v.session || {};
      const since = ss.since ? `since ${esc(dayHm(ss.since))}${ss.since_known ? '' : ' (plugged in before the app saw it)'}` : '';
      const counting = ss.counting ? '' : ' <span class="src">No charging power sensor in Settings › Charger, so charged energy is not counted.</span>';
      if (v.mode === 'fixed_kwh') {
        return `<p class="muted small">Fixed amount: ${esc(v.fixed_kwh)} kWh per session · ${ss.plugged ? `${tidy(ss.kwh_since)} kWh charged ${since}` : 'car not plugged in'}${counting}</p>`;
      }
      const entered = ss.manual_soc ? `You entered ${esc(ss.manual_soc.value)}% at ${esc(hm(ss.manual_soc.at))}; ${tidy(ss.kwh_since)} kWh charged since.` : 'No battery level entered for this session yet.';
      return `
        <form class="row" id="soc-form" style="align-items:center;border:none">
          <span class="label">Battery level now (estimate)</span>
          <span style="display:flex;gap:8px;align-items:center">
            <input name="soc" type="number" min="0" max="100" step="1" style="width:90px" placeholder="%" required>
            <button class="secondary" type="submit">Set</button>
          </span>
        </form>
        <p class="muted small">${entered}${counting} The entered level is forgotten when the car is unplugged.</p>`;
    }

    function continuousNote(p) {
      const c = p.continuous;
      if (!c || c.split_saving < 0.005) return '';
      return c.used
        ? `<p class="muted small">Charging in one go. Splitting it would save only ${money(c.split_saving)}, less than your ${money(c.threshold)}.</p>`
        : `<p class="muted small">Charging is split because that saves ${money(c.split_saving)} (more than your ${money(c.threshold)}).</p>`;
    }

    function houseLoadHtml(d) {
      const h = d.house_load;
      if (!h.available) {
        const why = {
          not_enough_history: 'Not enough history from your grid meter yet (it needs long-term statistics); the plan assumes full charging power.',
          statistics_error: 'The history of your grid meter could not be read; the plan assumes full charging power.',
        }[h.reason];
        return why ? `<div class="note">${esc(why)}</div>` : '';
      }
      const prof = h.profile;
      const peakHour = prof.indexOf(Math.max(...prof));
      const night = prof.slice(0, 6).reduce((a, b) => a + b, 0) / 6;
      const kw = (w) => (w >= 1000 ? `${(w / 1000).toFixed(1)} kW` : `${Math.round(w)} W`);
      return `<p class="muted small" style="margin-top:10px">Typical house load (last ${h.days} days${h.charger_subtracted ? ', without the charger' : ''}): about ${kw(night)} at night, up to ${kw(prof[peakHour])} around ${String(peakHour).padStart(2, '0')}:00. Main fuse ${esc(h.main_fuse)} A.</p>`;
    }

    // More chargers: every charger at a glance, on top of Home.
    function chargersOverviewHtml(o) {
      if (!o || !o.multi_charger) return '';
      const sh = o.share;
      const rank = sh && sh.order ? sh.order : [];
      const row = (c) => {
        const status = c.plugged === false ? 'No car connected'
          : c.charging ? `Charging${c.power_w ? ` · ${(c.power_w / 1000).toFixed(1)} kW` : ''}${c.shared && c.amps ? ` · ${c.amps} A (shared)` : ''}`
            : c.code === 'shared_wait' ? 'Waiting for the other charger'
              : c.want === 'charge' ? 'Starting' : 'Waiting for the plan';
        const first = rank.length > 1 && rank[0] === c.id ? '<span class="chip">goes first</span>' : '';
        return `<button type="button" class="charger-row${c.id === chargerSel ? ' active' : ''}" data-bar="${esc(c.id)}">
          ${shape('charger', c.charging ? 'green' : c.code === 'shared_wait' ? 'orange' : 'blue', true)}
          <span class="charger-row-main"><strong>${esc(c.name)}</strong> ${first}
            <span class="muted small">${c.vehicle ? `${esc(c.vehicle.name)}${c.vehicle.soc != null ? ` · ${esc(c.vehicle.soc)}%` : ''}` : 'No car'}${c.ask ? ' · which car?' : ''}${c.departure ? ` → ${esc(c.departure.soc)}% ${esc(dayHm(c.departure.time))}` : ''}</span></span>
          <span class="charger-row-state small">${esc(status)}${c.ready_guard ? `<br><span class="muted">${esc(c.ready_guard.label)}</span>` : ''}</span>
        </button>`;
      };
      const perPhase = sh && sh.phases_a && sh.how === 'phase_currents' && Object.keys(sh.phases_a).length > 1
        ? Object.entries(sh.phases_a).map(([l, a]) => `${esc(l)} ${esc(tidy(a))} A`).join(' · ') : null;
      const lbNote = sh && sh.load_balancer ? ` ${esc(sh.load_balancer.name)} looks after ${sh.load_balancer.chargers.length === 1 ? 'one charger' : `${sh.load_balancer.chargers.length} chargers`}; the app shares for the others.` : '';
      const batNote = sh && sh.battery && sh.battery.fits === false ? ' The home battery does not charge from the grid now: the chargers use the connection.' : '';
      const how = !sh ? '' : sh.how === 'load_balancer' ? 'Your load balancer shares the connection.'
        : sh.how === 'no_reading' ? `No fresh grid meter reading: to be safe, one charger at 6 A until it is back (main fuse ${esc(sh.main_fuse)} A).${lbNote}`
          : perPhase ? `Free for the chargers now, per phase: ${perPhase} (main fuse ${esc(sh.main_fuse)} A).${lbNote}${batNote}`
            : sh.available_a != null ? `${esc(tidy(sh.available_a))} A per phase is free for the chargers now (main fuse ${esc(sh.main_fuse)} A${sh.how === 'net_power_fallback' ? '; the phase currents are not fresh, estimated from net power' : ''}).${lbNote}${batNote}`
              : 'Set up the grid meter and main fuse (Settings › Grid) so the chargers share the connection.';
      return `<div class="card chargers-card">
        <div class="ready-kicker">CHARGERS</div>
        ${o.chargers.map(row).join('')}
        <p class="muted small">${how} When there is not enough for all, the car with the least room to spare goes first; the rest is shared.</p>
      </div>`;
    }

    // Only the newest request is shown: an answer for an earlier charger (or an
    // older refresh that is slower) arrives too late and is left out.
    // A manual refresh is not overtaken by the automatic one-minute reload.
    let overviewSeq = 0;
    let refreshing = false;
    let overviewHtmlNow = ''; // what Home shows now, to skip a reload that changes nothing (#51)
    async function loadOverview(force = false, auto = false) {
      if (auto && refreshing) return;
      const seq = ++overviewSeq;
      if (force) refreshing = true;
      try {
        const d = await api('GET', force ? 'api/plan?refresh=1&calendar=1' : 'api/plan');
        if (seq !== overviewSeq) return;
        lastPlan = d;
        const ov = multiCharger ? await api('GET', 'api/chargers/overview').catch(() => null) : null;
        if (seq !== overviewSeq) return;
        const html = chargersOverviewHtml(ov) + overviewHtml(d);
        // Nothing changed since the last reload: leave the page as it is (#51),
        // so nothing jumps or closes while you read it.
        if (auto && html === overviewHtmlNow && $('overview-body').innerHTML) return;
        overviewHtmlNow = html;
        $('overview-body').innerHTML = html;
        renderOpenMaps($('overview-body'));
        $('overview-body').querySelectorAll('.chargers-card [data-bar]').forEach((b) => { b.onclick = () => selectCharger(b.dataset.bar); });
        enhanceRangeControls($('overview-body'));
        refreshRangeValues($('overview-body'));
        drawChart(d);
        loadPast(d);
        const sf = $('soc-form');
        if (sf) sf.onsubmit = async (e) => {
          e.preventDefault();
          try {
            await api('POST', 'api/vehicle/soc', { soc: sf.soc.value });
          } catch (err) {
            let msg = $('soc-error');
            if (!msg) {
              msg = document.createElement('p');
              msg.id = 'soc-error';
              msg.className = 'small differ';
              sf.after(msg);
            }
            msg.textContent = err.message;
            return;
          }
          loadOverview(true);
        };
        bindBoost();
        bindPause();
        bindModes();
        bindCars();
        loadChargeFor();
        const rn = $('refresh-now');
        if (rn) rn.onclick = async (e) => { e.preventDefault(); rn.textContent = 'Refreshing…'; await loadOverview(true); };
      } catch (err) {
        if (seq !== overviewSeq) return;
        $('overview-body').innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      } finally {
        if (seq === overviewSeq) refreshing = false;
      }
    }

    window.addEventListener('resize', () => { if (lastPlan) drawChart(lastPlan); });

    // ---------- Departures ----------
    const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const DAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
    const SOURCE_NAMES = { override: 'One-off', calendar: 'Calendar', helper: 'Helper', schedule: 'Schedule', choice: 'Your choice' };
    let depTz = 'UTC';

    const depFmt = (ms, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: depTz, ...opts }).format(new Date(ms));
    const depWhen = (ms) => depFmt(ms, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const leaveOf = (x) => x.event_start || x.time;
    const readyBy = (x) => (x.event_start && x.event_start !== x.time ? ` <span class="src">ready by ${esc(depFmt(x.time, { hour: '2-digit', minute: '2-digit' }))}</span>` : '');
    // A target raised for one trip (you said yes to charging more, #3).
    const raisedNote = (x) => (x.topup ? `<div class="src">${esc(x.soc)}% for this trip: you said yes to charging more (was ${esc(x.topup.from)}%)</div>` : '');
    const depLabel = (x) => `${esc(depWhen(leaveOf(x)))} · ${esc(x.soc)}% <span class="chip">${esc(SOURCE_NAMES[x.source])}</span>${x.title ? ` <span class="src">${esc(x.title)}</span>` : ''}${readyBy(x)}${raisedNote(x)}`;

    function entityOptions(list, selected, noneLabel) {
      const item = (o) => `<option value="${esc(o.entity_id)}" ${o.entity_id === selected ? 'selected' : ''}>${esc(o.name)} (${esc(o.state)})</option>`;
      const car = list.filter((o) => o.group === 'car');
      const other = list.filter((o) => o.group !== 'car');
      if (!car.length) return `<option value="">${esc(noneLabel)}</option>` + list.map(item).join('');
      return `<option value="">${esc(noneLabel)}</option>` +
        `<optgroup label="From your car">${car.map(item).join('')}</optgroup>` +
        (other.length ? `<optgroup label="Other">${other.map(item).join('')}</optgroup>` : '');
    }

    // Local "YYYY-MM-DDTHH:MM" for a datetime-local input.
    function localInputValue(ms) {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: depTz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
      }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
      return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
    }

    let depCar = null; // more cars: the car whose departures are shown

    function depCarHtml(d) {
      if (!d.cars) return '';
      const car = d.cars.find((c) => c.id === d.vehicle_id) || d.cars[0];
      const others = d.cars.filter((c) => c.id !== car.id);
      return `
        <div class="buttons car-picker">${d.cars.map((c) => `<button type="button" class="${c.id === car.id ? 'primary' : 'secondary'}" data-depcar="${esc(c.id)}">${icon('car')}<span>${esc(c.name)}</span></button>`).join('')}</div>
        <label class="check"><input type="checkbox" id="dep-own" ${d.own_departures ? 'checked' : ''}> ${esc(car.name)} has its own departures</label>
        <p class="muted small">${d.own_departures
          ? `The schedule, calendar and one-off departure below are only for ${esc(car.name)}.`
          : `${esc(car.name)} uses the shared departures${others.some((o) => !o.own_departures) ? `, the same as ${others.filter((o) => !o.own_departures).map((o) => esc(o.name)).join(' and ')}` : ''}. Changes below apply to every car that uses them.`}</p>`;
    }

    async function loadDepartures() {
      try {
        const d = await api('GET', depCar ? `api/departures?vehicle=${encodeURIComponent(depCar)}&ahead=${planAheadDays()}` : `api/departures?ahead=${planAheadDays()}`);
        depTz = d.time_zone;
        const dep = d.departures;
        if (d.cars) depCar = d.vehicle_id;
        else depCar = null;

        $('dep-next').innerHTML = `
          ${depCarHtml(d)}
          <h2>Next departure${d.cars ? ` · ${esc((d.cars.find((c) => c.id === d.vehicle_id) || {}).name || '')}` : ''}</h2>
          ${d.next ? `<div class="headline">${depLabel(d.next)}</div>` : '<p class="muted">No departure planned. The plan then charges in the cheapest known blocks without a deadline.</p>'}
          ${d.charge_for ? `<div class="note">${shape('flag', 'blue', true)} <strong>The plan uses your choice on <a href="#" data-goto="overview">Home</a> instead:</strong> ready ${esc(depWhen(d.charge_for.until))} at ${esc(d.charge_for.soc)}%. Departures before then get at least ${esc(d.charge_for.min_soc)}%. ${cfOrigin(d.charge_for)} Ends by itself after that time.
            <div style="margin-top:8px"><button class="secondary" id="dep-cf-clear">Back to normal</button></div></div>` : ''}
          ${calendarMessagesHtml(d)}
          ${droppedHtml(d.departure_dropped)}
          ${d.upcoming.length > 1 ? `
          <details${keep('dep-next-days')}><summary class="small muted" style="margin-top:8px;cursor:pointer">Next ${esc(d.ahead_days || 7)} days</summary>
            ${aheadButtonsHtml(true)}
            <table class="periods">
              ${d.upcoming.map((u) => `<tr><td>${depLabel(u.winner)}${(u.later || []).map((o) => `<div class="small muted">later that day: ${esc(depFmt(leaveOf(o), { hour: '2-digit', minute: '2-digit' }))}${o.title ? ' · ' + esc(o.title) : ''}</div>`).join('')}${u.others.map((o) => o.dropped_earlier
                ? `<div class="small warn-text">${esc(depWhen(leaveOf(o)))} · ${esc(o.soc)}% · ${esc(SOURCE_NAMES[o.source])} · not used: a later ${esc((SOURCE_NAMES[u.winner.source] || '').toLowerCase())} departure wins this day</div>`
                : `<div class="small strike">${esc(depWhen(leaveOf(o)))} · ${esc(o.soc)}% · ${esc(SOURCE_NAMES[o.source])}</div>`).join('')}</td></tr>`).join('')}
            </table>
            <p class="muted small">The plan prepares the car for the first departure of each day. Crossed out: replaced by a source with higher priority on that day (one-off, then calendar, then helper, then schedule). In orange: an earlier departure that a later one of a higher source drops.</p>
          </details>` : ''}`;
        $('dep-next').querySelectorAll('[data-depcar]').forEach((b) => {
          b.onclick = () => { depCar = b.dataset.depcar; $('dep-form').reset(); loadDepartures(); };
        });
        if ($('dep-own')) {
          $('dep-own').onchange = async (e) => {
            try {
              await api('POST', 'api/departures/own', { vehicle_id: depCar, own: e.target.checked });
            } catch (err) {
              alert(err.message);
            }
            loadDepartures();
          };
        }
        if ($('dep-cf-clear')) {
          $('dep-cf-clear').onclick = async () => {
            $('dep-cf-clear').disabled = true;
            await api('DELETE', 'api/chargefor');
            loadDepartures();
          };
        }

        const trips = d.calendar_trips || [];
        $('dep-trips').hidden = !dep.calendar.enabled;
        const nextKey = d.next ? `${d.next.source}:${d.next.time}` : '';
        $('dep-trips').innerHTML = `
          <h2>Trips from your calendar</h2>
          <p class="muted small">Next ${esc(Math.max(14, d.ahead_days || 7))} days${dep.calendar.buffer_minutes ? ` · ready ${esc(dep.calendar.buffer_minutes)} minutes before each trip` : ''}</p>
          ${trips.length ? `<table class="periods">
            <tr><th>Leave</th><th>Trip</th><th class="n">Target</th></tr>
            ${trips.map((t) => `<tr>
              <td>${esc(depWhen(t.event_start))}${nextKey === `calendar:${t.time}` ? ' <span class="chip">next</span>' : ''}${readyBy(t)}</td>
              <td>${esc(t.title)}${t.trip_home ? ' <span class="chip">Trip home</span>' : ''}${t.location ? `<div class="src">${esc(t.location)}</div>` : ''}${t.precondition ? `<div class="src">Precondition: yes${t.precondition_at ? ` (${esc(hm(t.precondition_at))})` : ''}</div>` : ''}${t.trip_home && t.home ? `<div class="src">${t.home.drive_min ? `Home about ${esc(hm(t.home.at))} (${esc(t.home.drive_min)} min ${t.home.how === 'route' ? 'by road' : 'estimated'})` : `Home ${esc(hm(t.home.at))} (end of the appointment; the drive is not known)`}</div>` : ''}${t.cost && (t.cost.status !== 'unknown' || t.cost.reason === 'not_found') ? `<div class="src">${tripText(t.cost)}</div>` : ''}${d.cars ? (t.car_unknown ? `<div class="src warn-text">Car "${esc(t.car)}" not recognised: counts for every car</div>` : t.car ? `<div class="src">Car: ${esc(t.car)}</div>` : '<div class="src">Every car</div>') : ''}</td>
              <td class="n">${esc(t.soc)}%${t.topup ? `<div class="src">raised, was ${esc(t.topup.from)}%</div>` : t.soc_from_event ? '' : '<div class="src">default</div>'}</td>
            </tr>`).join('')}
          </table>` : `<p class="muted">No trips found in this calendar for the next ${esc(Math.max(14, d.ahead_days || 7))} days${dep.calendar.match === 'target' ? ' (looking for events with "doel: 80", "goal: 80" or "target: 80")' : ''}.</p>`}
          ${(d.calendar_ignored || []).length ? `<p class="small warn-text" style="margin-top:8px">Not used as a trip (an all-day event has no time to leave; give it a start time):</p><ul class="small">${d.calendar_ignored.map((x) => `<li>${esc(depFmt(Date.parse(x.date + 'T12:00:00Z'), { weekday: 'short', day: 'numeric', month: 'short' }))} · ${esc(x.title || 'untitled')}</li>`).join('')}</ul>` : ''}`;

        renderTripForm(d);

        const ov = dep.override && dep.override.time > d.now ? dep.override : null;
        $('dep-override').innerHTML = `
          <h2>One-off departure</h2>
          <p class="muted small">For a trip that differs from normal. It has the highest priority and is removed automatically after it has passed.</p>
          ${ov ? `<div class="row"><span>${esc(depWhen(ov.time))} · ${esc(ov.soc)}%${ov.precondition ? ' · precondition' : ''}</span><button class="secondary" id="ov-clear">Remove</button></div>` : ''}
          <div class="two">
            <div class="field"><label>Leave at</label><input type="datetime-local" id="ov-time" value="${ov ? localInputValue(ov.time) : ''}"></div>
            <div class="field"><label>Battery level (%)</label><input type="number" id="ov-soc" min="10" max="100" step="1" value="${ov ? ov.soc : 100}"></div>
          </div>
          <label class="check"><input type="checkbox" id="ov-pre" ${ov && ov.precondition ? 'checked' : ''}> Precondition before this departure</label>
          <div class="buttons"><button class="primary" id="ov-set">${ov ? 'Change' : 'Set one-off departure'}</button></div>
          <div class="error" id="ov-error" hidden></div>`;
        $('ov-set').onclick = async () => {
          try {
            await api('POST', 'api/departures/override', { datetime: $('ov-time').value, soc: $('ov-soc').value, precondition: $('ov-pre').checked, vehicle_id: depCar });
            loadDepartures();
          } catch (err) {
            $('ov-error').textContent = err.message;
            $('ov-error').hidden = false;
          }
        };
        if (ov) $('ov-clear').onclick = async () => { await api('DELETE', depCar ? `api/departures/override?vehicle=${encodeURIComponent(depCar)}` : 'api/departures/override'); loadDepartures(); };

        const f = $('dep-form');
        if (document.activeElement.form === f && f.dataset.car === String(depCar)) return; // don't overwrite while editing
        f.dataset.car = String(depCar);
        f.schedule_enabled.checked = dep.schedule_enabled;
        f.default_soc.value = dep.default_soc;
        $('dep-days').innerHTML = DAY_KEYS.map((k) => `
          <tr><td>${DAY_NAMES[k]}</td>
            <td><input type="checkbox" name="${k}_on" ${dep.schedule[k].enabled ? 'checked' : ''}></td>
            <td><input type="time" name="${k}_time" value="${esc(dep.schedule[k].time)}"></td>
            <td class="n"><input type="number" name="${k}_soc" min="10" max="100" step="1" value="${esc(dep.schedule[k].soc)}" style="width:80px"></td>
            <td><input type="checkbox" name="${k}_pre" ${dep.schedule[k].precondition ? 'checked' : ''} title="Precondition before this departure"></td></tr>`).join('');
        f.helper_enabled.checked = dep.helper.enabled;
        f.helper_datetime.innerHTML = entityOptions(d.options.input_datetime, dep.helper.datetime_entity, '— choose —');
        f.helper_soc.innerHTML = entityOptions(d.options.input_number, dep.helper.soc_entity, '— none: use the default level —');
        f.helper_precondition.checked = !!dep.helper.precondition;
        f.helper_precondition_entity.innerHTML = entityOptions(d.options.on_off || [], dep.helper.precondition_entity, '— none: use the tick above —');
        f.cal_enabled.checked = dep.calendar.enabled;
        f.cal_entity.innerHTML = entityOptions(d.options.calendar.map((c) => ({ ...c, name: c.writable ? c.name : `${c.name} – read only` })), dep.calendar.entity, '— choose —');
        f.cal_match.value = dep.calendar.match || 'target';
        f.cal_keyword.value = dep.calendar.keyword;
        f.cal_require_place.checked = dep.calendar.require_place === true;
        f.cal_skip_keyword.value = dep.calendar.skip_keyword || '';
        $('cal-place-field').hidden = f.cal_match.value === 'target';
        $('cal-keyword-field').hidden = f.cal_match.value !== 'keyword';
        f.cal_buffer.value = dep.calendar.buffer_minutes;
        f.cal_soc.value = dep.calendar.soc;
        f.cal_language.value = dep.calendar.language || 'auto';
        $('cal-language-note').innerHTML = `New trips are written as ${tripFormat(d.trip_language, !!d.cars)}${(dep.calendar.language || 'auto') === 'auto' ? ` (Home Assistant language: ${esc(d.ha_language)})` : ''}.`;
      } catch (err) {
        $('dep-next').innerHTML = `<div class="error">${esc(err.message)}</div>`;
      }
    }

    $('dep-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const errBox = f.querySelector('.form-error');
      const btn = f.querySelector('button[type=submit]');
      errBox.hidden = true;
      const schedule = {};
      for (const k of DAY_KEYS) {
        schedule[k] = { enabled: f[`${k}_on`].checked, time: f[`${k}_time`].value, soc: f[`${k}_soc`].value, precondition: f[`${k}_pre`].checked };
      }
      const body = {
        vehicle_id: depCar,
        schedule_enabled: f.schedule_enabled.checked,
        schedule,
        default_soc: f.default_soc.value,
        helper: { enabled: f.helper_enabled.checked, datetime_entity: f.helper_datetime.value, soc_entity: f.helper_soc.value, precondition: f.helper_precondition.checked, precondition_entity: f.helper_precondition_entity.value || null },
        calendar: {
          enabled: f.cal_enabled.checked, entity: f.cal_entity.value, match: f.cal_match.value, keyword: f.cal_keyword.value,
          require_place: f.cal_require_place.checked, skip_keyword: f.cal_skip_keyword.value,
          buffer_minutes: f.cal_buffer.value, soc: f.cal_soc.value, language: f.cal_language.value,
        },
      };
      btn.disabled = true;
      btn.textContent = 'Saving…';
      try {
        await api('POST', 'api/departures', body);
        document.activeElement.blur();
        await loadDepartures();
        btn.textContent = 'Saved ✓';
        $('dep-next').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
        btn.textContent = 'Save departures';
      } finally {
        setTimeout(() => { btn.textContent = 'Save departures'; btn.disabled = false; }, 2000);
      }
    });

    // ---------- Savings ----------
    // Trip log (#61): the real use per drive, and use against the outside temperature.
    let tripsCar = null;
    async function loadTrips() {
      const box = $('trips-body');
      try {
        const d = await api('GET', `api/triplog${tripsCar ? `?vehicle_id=${encodeURIComponent(tripsCar)}` : ''}`);
        if (!d.available) { box.innerHTML = '<div class="card muted">Set up a car first under <a href="#" data-goto="vehicle">Settings › Vehicle</a>.</div>'; return; }
        const carPick = d.cars.length > 1 ? `<div class="field"><label>Car</label><select id="trips-car">${d.cars.map((c) => `<option value="${esc(c.id)}"${c.id === d.vehicle.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>` : '';
        const fmt = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: d.time_zone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
        // In the table: no year for this year's drives, the time on its own line.
        const thisYear = new Date().getFullYear();
        const day = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: d.time_zone, weekday: 'short', day: 'numeric', month: 'short', ...(new Date(ms).getFullYear() !== thisYear ? { year: 'numeric' } : {}) }).format(new Date(ms));
        const hm = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: d.time_zone, hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
        const sensorLine = `Odometer: <strong>${esc((d.sensors && d.sensors.odometer) || 'not found')}</strong> · battery: <strong>${esc((d.sensors && d.sensors.soc) || 'not found')}</strong> · outside temperature: <strong>${esc((d.sensors && d.sensors.temp) || 'not found')}</strong>${d.chosen.odometer || d.chosen.temperature ? '' : ' (found automatically)'}. Change them under <a href="#" data-goto="vehicle">Settings › Vehicle</a>.`;
        if (!d.enabled) { box.innerHTML = `<div class="card">${carPick}<p class="muted">The trip log is off for this car. Turn on <strong>Keep a trip log</strong> under <a href="#" data-goto="vehicle">Settings › Vehicle</a>.</p></div>`; bindTrips(); return; }
        if (d.status === 'not_yet') { box.innerHTML = `<div class="card">${carPick}<p class="muted">Reading the history of the odometer and the battery… this takes a minute the first time. Open this page again in a moment.</p><p class="muted small">${sensorLine}</p></div>`; bindTrips(); return; }
        if (d.status === 'no_odometer' || d.status === 'no_soc') {
          box.innerHTML = `<div class="card">${carPick}<p>${d.status === 'no_odometer' ? 'No odometer found on the car. Choose the car\'s odometer (total km) under <a href="#" data-goto="vehicle">Settings › Vehicle</a>.' : 'The trip log needs the car\'s battery level sensor (Settings › Vehicle).'}</p><p class="muted small">${sensorLine}</p></div>`;
          bindTrips(); return;
        }
        const used = d.drives.filter((x) => x.used);
        const withT = used.filter((x) => Number.isFinite(x.temp));
        const cold = d.cold;
        box.innerHTML = `
          <div class="card">
            ${carPick}
            <span class="advice">${d.since ? `SINCE ${esc(fmt(d.since).toUpperCase())}` : 'NO DRIVES YET'}</span>
            <div class="stats">
              <div class="stat"><div class="v">${d.total}</div><div class="l">Drives</div></div>
              <div class="stat"><div class="v">${d.km.toLocaleString('en-GB')} km</div><div class="l">Driven</div></div>
              <div class="stat"><div class="v">${d.pct_100km != null ? `${d.pct_100km}%` : '–'}</div><div class="l">Battery per 100 km${d.vehicle.capacity_kwh && d.pct_100km != null ? ` (${(d.pct_100km * d.vehicle.capacity_kwh / 100).toFixed(1)} kWh)` : ''}</div></div>
              <div class="stat"><div class="v">${cold ? `+${cold.extra_pct}%` : '–'}</div><div class="l">Extra per degree below ${d.cold_base_c} °C</div></div>
            </div>
            <p class="muted small">${cold ? `Learned from ${cold.drives} drives: at ${d.cold_base_c} °C or warmer about ${cold.base_pct_100km}% per 100 km, and ${cold.extra_pct}% more for every degree colder.${d.cold_on ? ' Trip estimates use this.' : ' Turn on "Use more in the cold" under Settings › Vehicle to use it for trip estimates.'}` : 'The cold is learned after at least 4 usable drives with 5 degrees or more between the coldest and the warmest.'}
              ${d.used < d.total ? ` ${d.total - d.used} drive(s) are listed but not used: shorter than 15 km, charged on the way, or no battery level.` : ''}</p>
            <p class="muted small">${sensorLine}</p>
          </div>
          ${withT.length ? `<div class="card"><h2>Use against the outside temperature</h2>${tripsChart(withT, cold, d.cold_base_c)}
            <p class="muted small">Each dot is a drive of 15 km or more. Hover or tap a dot for the details.${cold ? ' The line is what the app learned.' : ''}</p></div>` : ''}
          <div class="card">
            <h2>Drives</h2>
            ${d.drives.length ? `<div class="table-wrap"><table class="periods">
              <tr><th>Drive</th><th class="n">km</th><th class="n">Battery</th><th class="n">/100 km</th><th class="n">Outside</th></tr>
              ${d.drives.map((x) => `<tr${x.used ? '' : ' class="muted"'}>
                <td>${esc(day(x.start))}<div class="src">${esc(hm(x.start))}–${esc(hm(x.end))}</div>${x.used ? '' : `<div class="src">${esc({ charged: 'charged on the way: not used', short: 'short drive: not used', no_soc: 'battery level not known', implausible: 'battery level not plausible: not used' }[x.why] || 'not used')}</div>`}</td>
                <td class="n">${x.km}</td>
                <td class="n">${x.pct != null ? `${x.soc_start}% → ${x.soc_end}%` : '–'}</td>
                <td class="n">${x.pct_100km != null ? `${x.pct_100km}%${x.kwh_100km != null ? `<div class="src">${x.kwh_100km} kWh</div>` : ''}` : '–'}</td>
                <td class="n">${Number.isFinite(x.temp) ? `${x.temp} °C` : '–'}</td></tr>`).join('')}
            </table></div>` : '<p class="muted">No drives found yet. Each drive appears an hour or two after it ends.</p>'}
            <p class="muted small">From Home Assistant's hourly statistics: the km from the odometer, the battery level from the highest value just before and the lowest just after the drive, so a short drive is rough.</p>
          </div>`;
        bindTrips();
      } catch (err) {
        box.innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      }
    }
    function bindTrips() {
      const sel = $('trips-car');
      if (sel) sel.addEventListener('change', () => { tripsCar = sel.value; loadTrips(); });
    }
    // Scatter: battery % per 100 km (y) against the outside temperature (x).
    function tripsChart(drives, cold, baseC) {
      // A narrower drawing on a phone, so the text stays readable.
      const narrow = window.innerWidth < 600;
      const W = narrow ? 360 : 640; const H = narrow ? 240 : 260; const L = 44; const R = 26; const T = 22; const B = 34;
      const xs = drives.map((x) => x.temp); const ys = drives.map((x) => x.pct_100km);
      const x0 = Math.floor(Math.min(...xs, baseC - 10) / 5) * 5; const x1 = Math.ceil(Math.max(...xs, baseC + 5) / 5) * 5;
      const y0 = 0; const y1 = Math.ceil(Math.max(...ys) * 1.15 / 5) * 5 || 5;
      const sx = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
      const sy = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
      const xt = []; for (let v = x0; v <= x1; v += 5) xt.push(v);
      const yt = []; const ys5 = Math.max(5, Math.ceil(y1 / 4 / 5) * 5); for (let v = 0; v <= y1; v += ys5) yt.push(v);
      const line = cold ? (() => {
        const f = (t) => cold.base_pct_100km * (1 + (cold.extra_pct / 100) * Math.max(0, baseC - t));
        const pts = []; for (let t = x0; t <= x1; t += 0.5) pts.push(`${sx(t).toFixed(1)},${sy(f(t)).toFixed(1)}`);
        return `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"/>`;
      })() : '';
      return `<svg class="trips-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Battery use per 100 km against the outside temperature" style="width:100%;height:auto;max-height:340px">
        ${yt.map((v) => `<line x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--border)" stroke-width="1"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}%</text>`).join('')}
        ${xt.map((v) => `<text x="${sx(v)}" y="${H - B + 16}" text-anchor="middle" font-size="11" fill="var(--muted)">${v} °C</text>`).join('')}
        <text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle" font-size="11" fill="var(--muted)">Outside temperature</text>
        <text x="${L}" y="12" font-size="11" fill="var(--muted)">Battery per 100 km</text>
        ${line}
        ${drives.map((x) => `<circle cx="${sx(x.temp).toFixed(1)}" cy="${sy(x.pct_100km).toFixed(1)}" r="5" fill="var(--accent)" stroke="var(--card)" stroke-width="2"><title>${esc(`${x.km} km · ${x.pct_100km}% per 100 km${x.kwh_100km != null ? ` (${x.kwh_100km} kWh)` : ''} · ${x.temp} °C`)}</title></circle>`).join('')}
      </svg>`;
    }

    async function loadSavings() {
      const box = $('savings-body');
      box.innerHTML = '<div class="card muted">Collecting charging sessions and prices… this can take a moment the first time.</div>';
      try {
        const d = await api('GET', 'api/savings');
        const cur = (v) => {
          if (v == null) return '–';
          try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: d.currency || 'EUR' }).format(v); } catch { return v.toFixed(2); }
        };
        const when = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: d.time_zone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
        if (!d.available) {
          const why = {
            no_charger_power: 'Choose a charging power sensor on the <a href="#" data-goto="charger">Charger</a> tab, for example a separate kWh meter. The app uses its history to find charging sessions.',
            no_prices: 'Set up a price source on the <a href="#" data-goto="prices">Prices</a> tab first.',
          }[d.reason] || esc(d.reason);
          box.innerHTML = `<div class="card"><h2>Savings</h2><p class="muted">${why}</p></div>`;
          return;
        }
        const t = d.totals;
        const saved = t.direct_cost - t.actual_cost;
        const extra = t.actual_cost - t.plan_cost;
        box.innerHTML = `
          <div class="card">
            <span class="advice">LAST ${d.days} DAYS · ESTIMATE PER HOUR</span>
            ${t.sessions ? `
            <div class="headline">${t.energy_kwh.toFixed(0)} kWh charged in ${t.sessions} session${t.sessions > 1 ? 's' : ''}</div>
            <div class="stats">
              <div class="stat"><div class="v">${cur(t.actual_cost)}</div><div class="l">Actually paid</div></div>
              <div class="stat"><div class="v">${cur(t.direct_cost)}</div><div class="l">Charging right away</div></div>
              <div class="stat"><div class="v">${cur(t.plan_cost)}</div><div class="l">With the plan</div></div>
            </div>
            <p class="muted small">Your current way of charging ${saved >= 0 ? `saved <strong>${cur(saved)}</strong> compared with` : `cost <strong>${cur(-saved)}</strong> more than`} charging right away.
              The plan would have saved another <strong>${cur(Math.max(0, extra))}</strong>.</p>` : '<p class="muted">No complete charging sessions found yet.</p>'}
            ${d.incomplete ? `<div class="note">${d.incomplete} session${d.incomplete > 1 ? 's' : ''} left out: prices for those hours are not known. The app stores prices from now on; integrations like EnergyZero and Nord Pool can also look back.</div>` : ''}
            ${d.plugged_source ? '' : '<div class="note">No plugged-in sensor in Settings › Vehicle, so each session is compared within the hours it was actually charging. With a plugged-in sensor the comparison uses the whole time the car was connected, which shows the real difference with charging right away.</div>'}
          </div>
          ${d.sessions.length ? `
          <div class="card">
            <h2>Charging sessions</h2>
            <table class="periods">
              <tr><th>Charging started</th><th class="n">Energy</th><th class="n">Paid</th><th class="n">Right away</th><th class="n">Plan</th></tr>
              ${d.sessions.map((x) => `<tr>
                <td>${esc(when(x.start))}${x.plugged_from ? `<div class="src">plugged in ${esc(when(x.plugged_from))}</div>` : ''}</td>
                <td class="n">${x.energy_kwh.toFixed(1)} kWh</td>
                ${x.complete ? `<td class="n">${cur(x.actual_cost)}</td><td class="n">${cur(x.direct_cost)}</td><td class="n">${cur(x.plan_cost)}</td>`
                  : '<td class="n muted" colspan="3">prices unknown</td>'}
              </tr>`).join('')}
            </table>
            <p class="muted small">"Right away": the same energy charged from the moment the car was plugged in. "Plan": the same energy in the cheapest hours while plugged in. Prices include your purchase fee, energy tax and VAT as set in Settings › Prices.</p>
          </div>` : ''}`;
      } catch (err) {
        box.innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      }
    }

    // ---------- Control check ----------
    const WARN_TEXT = {
      own_smart_charging_on: (w) => `"${esc(w.name)}" is on. The charger's own smart charging would fight with the app; turn it off before letting the app control charging.`,
      no_start_stop: () => 'No way found to start and stop charging.',
      no_current: () => 'No way found to set the charging current. The app can still start and stop.',
      blunt_switch: (w) => `The best start/stop option is the switch ${esc(w.entity_id)}, which may turn the whole charger off. Pausing through an action would be better.`,
      no_device: () => 'The charger was chosen manually and has no device, so the integration\'s actions cannot be matched.',
      own_mode_on: (w) => `"${esc(w.name)}" is set to "${esc(w.state)}". The charger's own smart or solar mode would fight with the app; set it to its normal or default mode before letting the app control charging.`,
      read_only_integration: (w) => `The ${esc(w.integration)} integration can only read data; it cannot start or stop charging. The app can plan and advise, but not control this charger.`,
      alfen_single_login: () => 'Alfen allows only one login at a time: the Alfen app (MyEve / Eve Connect) and Home Assistant push each other out. Use the integration\'s login/logout buttons when you need the Alfen app.',
      ocpp_backend: () => 'OCPP: the charger must be set to connect to Home Assistant (ws://&lt;HA&gt;:9000/&lt;id&gt;). Use the "Charge control" switch for start/stop, not the availability switches.',
    };

    function methodText(m) {
      if (!m) return '<span class="muted">none</span>';
      switch (m.type) {
        case 'action_choice': return `Action <code>${esc(m.domain)}.${esc(m.service)}</code> with ${esc(m.field)}: <strong>${esc(m.start_value)}</strong> / <strong>${esc(m.stop_value)}</strong>`;
        case 'action_pair': return `Actions <code>${esc(m.domain)}.${esc(m.start_service)}</code> / <code>${esc(m.stop_service)}</code>`;
        case 'buttons': return `Buttons <code>${esc(m.start_entity)}</code> / <code>${esc(m.stop_entity)}</code>`;
        case 'switch': return `Switch <code>${esc(m.entity_id)}</code>${m.blunt ? ' <span class="src">(turns the charger on/off)</span>' : ''}`;
        case 'action_current': return `Action <code>${esc(m.domain)}.${esc(m.service)}</code>, field ${esc(m.field)}${m.max != null ? ` (${esc(m.min ?? 0)}–${esc(m.max)} A)` : ''}${m.dynamic ? ' <span class="src">temporary limit</span>' : ''}${m.ttl_field ? ' <span class="src">expires by itself</span>' : ''}`;
        case 'number': return `Entity <code>${esc(m.entity_id)}</code>${m.max != null ? ` (${esc(m.min ?? 0)}–${esc(m.max)} A)` : ''}`;
        default: return esc(m.type);
      }
    }

    async function runControlCheck() {
      const box = $('control-result');
      box.innerHTML = '<p class="muted small">Checking…</p>';
      try {
        const r = await api('GET', 'api/control/check');
        if (!r.available) {
          box.innerHTML = r.reason === 'not_a_charger'
            ? '<div class="note">This device is not recognised as an EV charger, so the app will not control it. Choose your charger with "Detect chargers".</div>'
            : '<p class="muted">Set up a charger first.</p>';
          return;
        }
        const alt = (list, rec) => list.filter((m) => m !== list[0]).map((m) => `<div class="small muted">or: ${methodText(m)}</div>`).join('');
        box.innerHTML = `
          <table class="periods" style="margin-top:12px">
            <tr><th>What</th><th>The app would use</th></tr>
            <tr><td>Start / stop</td><td>${methodText(r.recommended.start_stop)}${alt(r.start_stop)}</td></tr>
            <tr><td>Charging current</td><td>${methodText(r.recommended.current)}${alt(r.current)}</td></tr>
          </table>
          <p class="muted small">Integration: ${esc(r.domains.join(', ') || 'unknown')} · Control is ${r.control_allowed ? '<strong>allowed</strong>' : 'off'} · nothing was sent.</p>
          ${r.warnings.map((w) => `<div class="note">${(WARN_TEXT[w.code] || (() => esc(w.code)))(w)}</div>`).join('')}`;
      } catch (err) {
        box.innerHTML = `<div class="error">${esc(err.message)}</div>`;
      }
    }

    // ---------- Control (dry run) ----------
    function wantText(e) {
      if (!e) return 'No decision yet';
      switch (e.want) {
        case 'charge': return e.manual || e.live ? 'Charge' : `Charge at ${e.amps} A`;
        case 'pause': return 'Pause charging';
        case 'leave': return 'Leave the charger alone';
        default: return 'Nothing to do';
      }
    }
    function actualText(e) {
      if (e.plugged === false) return 'not plugged in';
      if (e.charging === true) return `charging${e.power_w != null ? ` (${tidy(e.power_w / 1000)} kW)` : ''}`;
      if (e.charging === false) return `plugged in, not charging${e.status ? ` (${e.status})` : ''}`;
      return e.status || 'unknown';
    }
    function cmdText(c) {
      const target = c.target ? ` → ${Object.values(c.target)[0]}` : '';
      return `${esc(c.what)}: <span class="cmd">${esc(c.service)} ${esc(JSON.stringify(c.data))}${esc(target)}</span>`;
    }

    function methodLabel(m) {
      switch (m.type) {
        case 'action_choice': return `${m.domain}.${m.service}: ${m.start_value} / ${m.stop_value}`;
        case 'action_pair': return `${m.domain}.${m.start_service} / ${m.stop_service}`;
        case 'buttons': return `Buttons ${m.start_entity} / ${m.stop_entity}`;
        case 'switch': return `Switch ${m.entity_id}${m.blunt ? ' (turns the charger on/off)' : ''}`;
        case 'select': return `Choice ${m.entity_id}: ${m.start_option} / ${m.stop_option}${m.blunt ? ' (takes the socket out of service)' : ''}`;
        case 'action_current': return `${m.domain}.${m.service} (${m.field})${m.ttl_field ? ', expires by itself' : ''}`;
        case 'number': return `Entity ${m.entity_id}`;
        default: return m.id;
      }
    }

    function fillControlForm(d) {
      const f = $('control-form');
      if (document.activeElement.form === f) return;
      const r = d.rules;
      const m = d.methods;
      const opts = (list, chosen, rec, noneLabel) => (noneLabel ? `<option value="none" ${chosen === 'none' ? 'selected' : ''}>${esc(noneLabel)}</option>` : '') +
        list.map((x) => `<option value="${esc(x.id)}" ${(chosen || rec) === x.id ? 'selected' : ''}>${esc(methodLabel(x))}${x.id === rec ? ' (recommended)' : ''}</option>`).join('');
      f.start_stop_id.innerHTML = m && m.start_stop.length ? opts(m.start_stop, r.start_stop_id, m.recommended.start_stop) : '<option value="">None found (run the control check in Settings › Charger)</option>';
      f.current_id.innerHTML = m ? opts(m.current, r.current_id, m.recommended.current, "Don't set the current") : '<option value="">None found</option>';
      f.min_soc_enabled.checked = !!r.min_soc_enabled;
      f.min_soc.value = r.min_soc;
      f.min_soc_entity.innerHTML = entityOptions(d.options.min_soc, r.min_soc_entity, '— use the number above —');
      f.min_soc_max_price.value = r.min_soc_max_price ?? '';
      f.preheat_entity.innerHTML = entityOptions(d.options.preheat, r.preheat_entity, '— none —');
      f.force_minutes.value = r.force_minutes;
      f.hysteresis.value = r.hysteresis;
      f.ready_guard_enabled.checked = r.ready_guard_enabled !== false;
      f.ready_guard_margin_minutes.value = r.ready_guard_margin_minutes ?? 30;
      f.battery_care_enabled.checked = r.battery_care_enabled !== false;
      f.battery_care_soc.value = r.battery_care_soc ?? 80;
      f.battery_care_hours.value = r.battery_care_hours ?? 4;
      f.battery_care_early_saving.value = r.battery_care_early_saving ?? '';
      f.car_limit_off.checked = !!r.car_limit_off;
      f.car_limit_restart.checked = !!r.car_limit_restart;
      // #70: on by default for a Renault (the server says what is in effect).
      const wake = d.car_wake || {};
      f.car_wake.checked = !!wake.on;
      f.car_wake.disabled = !wake.button;
      $('car-wake-now').innerHTML = wake.button ? `Button: <code>${esc(wake.button)}</code>` : '<span class="differ">No "Start charge" button found on the car.</span>';
      f.trip_topup_enabled.checked = !!r.trip_topup_enabled;
      f.trip_topup_reserve.value = r.trip_topup_reserve ?? 10;
      f.route_notify_enabled.checked = !!r.route_notify_enabled;
      f.route_notify_minutes.value = r.route_notify_minutes ?? 30;
      const routes = d.route_upcoming || [];
      $('route-next').innerHTML = routes.length
        ? 'Next: ' + routes.map((x) => `${esc(x.title || 'trip')} at ${esc(new Date(x.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: d.time_zone || undefined }))}${x.sent ? ' (sent)' : ''}`).join(' · ')
        : 'No trip with a location in the coming days.';
      f.min_choice.value = r.min_choice ?? 30;
      const lim = d.car_limit;
      $('car-limit-now').innerHTML = lim && lim.entity_id
        ? `Car limit now: <strong>${lim.value != null ? esc(lim.value) + '%' : 'unknown'}</strong> (${esc(lim.name)})${lim.writable ? '' : ' · <span class="differ">your car does not allow changing it from Home Assistant; set it in the car</span>'}${d.control_allowed ? '' : ' · <span class="differ">follows your choices once "Allow control" is on</span>'}`
        : '<span class="differ">No charge limit of the car found. Choose it in Settings › Vehicle.</span>';
      syncSubs(f);
    }

    // Show the fields under a checkbox only when it is on.
    function syncSubs(f) {
      f.querySelectorAll('.sub[data-when]').forEach((el) => { el.hidden = !f[el.dataset.when].checked; });
    }

    $('control-form').addEventListener('change', (e) => { if (e.target.type === 'checkbox') syncSubs(e.currentTarget); });

    $('control-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const errBox = f.querySelector('.form-error');
      const btn = f.querySelector('button[type=submit]');
      errBox.hidden = true;
      btn.disabled = true;
      btn.textContent = 'Saving…';
      try {
        await api('POST', 'api/control/settings', {
          start_stop_id: f.start_stop_id.value, current_id: f.current_id.value,
          min_soc_enabled: f.min_soc_enabled.checked, min_soc: f.min_soc.value, min_soc_entity: f.min_soc_entity.value,
          min_soc_max_price: f.min_soc_max_price.value, preheat_entity: f.preheat_entity.value,
          force_minutes: f.force_minutes.value, hysteresis: f.hysteresis.value,
          ready_guard_enabled: f.ready_guard_enabled.checked,
          ready_guard_margin_minutes: f.ready_guard_margin_minutes.value,
          battery_care_enabled: f.battery_care_enabled.checked,
          battery_care_soc: f.battery_care_soc.value,
          battery_care_hours: f.battery_care_hours.value,
          battery_care_early_saving: f.battery_care_early_saving.value,
          car_limit_off: f.car_limit_off.checked, car_limit_restart: f.car_limit_restart.checked, car_wake: f.car_wake.disabled ? undefined : f.car_wake.checked, min_choice: f.min_choice.value,
          trip_topup_enabled: f.trip_topup_enabled.checked, trip_topup_reserve: f.trip_topup_reserve.value,
          route_notify_enabled: f.route_notify_enabled.checked, route_notify_minutes: f.route_notify_minutes.value,
        });
        document.activeElement.blur();
        await loadControl();
        btn.textContent = 'Saved ✓';
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
        btn.textContent = 'Save rules';
      } finally {
        setTimeout(() => { btn.textContent = 'Save rules'; btn.disabled = false; }, 2000);
      }
    });

    // Automations that may fight with the app.
    function conflictsHtml(r) {
      const active = (r.items || []).filter((x) => !x.dismissed);
      const ignored = (r.items || []).filter((x) => x.dismissed);
      if (!active.length && !ignored.length) return '';
      const row = (x) => `<div class="row" style="align-items:center">
          <span><strong>${esc(x.name)}</strong><div class="src">${esc(x.entity_id)} · uses ${esc(x.uses.join(' and '))}${x.via.length ? ` (through ${esc(x.via.join(', '))})` : ''}</div></span>
          <button class="secondary conflict-dismiss" data-id="${esc(x.entity_id)}" data-undo="${x.dismissed ? '1' : ''}">${x.dismissed ? 'Warn again' : 'Ignore'}</button>
        </div>`;
      return `<div class="card">
          ${active.length ? `<h2>${shape('alert', 'orange', true)} Possible conflicts</h2>
          <p class="muted small">These automations are on and use the same charger or car limit as the app. When "Allow control" is on, they may undo what the app does. Turn them off in Settings → Automations if the app takes over their job. The app never turns them off itself. Home Assistant only says that an automation <em>uses</em> the entity, not that it changes it; select Ignore if it is harmless (for example a notification).</p>
          ${active.map(row).join('')}` : ''}
          ${ignored.length ? `<details style="margin-top:8px"><summary class="small muted" style="cursor:pointer">Ignored (${ignored.length})</summary>${ignored.map(row).join('')}</details>` : ''}
        </div>`;
    }

    async function loadConflicts(refresh = false) {
      try {
        const r = await api('GET', refresh ? 'api/conflicts?refresh=1' : 'api/conflicts');
        const html = conflictsHtml(r);
        $('conflicts-log').innerHTML = html;
        $('conflicts-ctl').innerHTML = html;
        document.querySelectorAll('.conflict-dismiss').forEach((btn) => {
          btn.onclick = async () => {
            btn.disabled = true;
            await api('POST', 'api/conflicts/dismiss', { entity_id: btn.dataset.id, undo: btn.dataset.undo === '1' });
            loadConflicts();
          };
        });
      } catch {
        // no warning card when the check fails
      }
    }

    // ---------- Preconditioning before a departure (#44) ----------
    let precondNow = null;
    function showPrecond(carId) {
      const d = precondNow;
      if (!d || !d.cars.length) { $('precond-card').hidden = true; return; }
      $('precond-card').hidden = false;
      const c = d.cars.find((x) => x.id === carId) || d.cars[0];
      $('precond-car-field').hidden = d.cars.length < 2;
      $('precond-car').innerHTML = d.cars.map((x) => `<option value="${esc(x.id)}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name || x.id)}</option>`).join('');
      const p = c.precondition;
      $('precond-enabled').checked = !!p.enabled;
      $('precond-entity').innerHTML = entityOptions(c.options, p.entity_id, '— choose —');
      $('precond-minutes').value = p.minutes;
      $('precond-wayback').checked = !!p.way_back;
      const at = dayHm;
      const next = (c.upcoming || []).filter((m) => m.until > Date.now()).slice(0, 3);
      $('precond-next').innerHTML = !p.enabled ? '' : next.length
        ? `Next: ${next.map((m) => `<strong>${esc(at(m.at))}</strong> ${esc(m.kind === 'back_auto' ? 'way back' : m.title || 'departure')}`).join(' · ')}${d.control_allowed ? '' : ' <span class="differ">(advice only: "Allow control" is off)</span>'}`
        : 'No preconditioning planned in the calendar.';
    }
    async function loadPrecond() {
      try {
        precondNow = await api('GET', 'api/precondition');
        showPrecond($('precond-car').value);
      } catch (e) {
        $('precond-error').textContent = e.message;
        $('precond-error').hidden = false;
      }
    }
    $('precond-car').addEventListener('change', (e) => showPrecond(e.target.value));
    $('precond-save').addEventListener('click', async () => {
      const err = $('precond-error');
      err.hidden = true;
      try {
        const r = await api('POST', 'api/precondition', {
          vehicle_id: $('precond-car').value,
          enabled: $('precond-enabled').checked,
          entity_id: $('precond-entity').value || null,
          minutes: $('precond-minutes').value,
          way_back: $('precond-wayback').checked,
        });
        $('precond-result').innerHTML = `<p class="ok" style="margin-top:12px">Saved. Preconditioning is ${r.precondition.enabled ? 'on' : 'off'}.</p>`;
        await loadPrecond();
        loadDepartures();
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
      }
    });

    // ---------- Who controls the devices; Hand back control (#33) ----------
    const RELEASE_RESULT = {
      confirmed: ['agree', 'Done, the device reports it'],
      sent: ['agree', 'Sent'],
      done: ['agree', 'Done'],
      left: ['muted', 'Left as it is'],
      failed: ['differ', 'Failed'],
      not_done: ['differ', 'Not done'],
    };

    function releaseRowsHtml(items, done) {
      if (!items.length) return '<p class="muted small">The app has changed nothing on your devices.</p>';
      return `<table class="periods release-table">
        <tr><th>Device</th><th>Now</th><th>${done ? 'Result' : 'When you hand back control'}</th></tr>
        ${items.map((x) => {
          const r = done && RELEASE_RESULT[x.result];
          return `<tr>
            <td><strong>${esc(x.device)}</strong> · ${esc(x.what)}${x.entity_id ? `<div class="src cmd">${esc(x.entity_id)}</div>` : ''}</td>
            <td data-label="Now">${x.now != null ? esc(x.now) : '<span class="muted">–</span>'}${x.to ? `<div class="src">→ ${esc(x.to)}</div>` : ''}</td>
            <td data-label="${done ? 'Result' : 'Then'}">${r && x.result !== 'left' ? `<span class="${r[0]}">${esc(r[1])}</span><div class="src">` : `<span class="${x.action === 'blocked' ? 'differ' : ''}">`}${esc(x.text)}${x.error ? ` <span class="differ">${esc(x.error)}</span>` : ''}${x.note ? ` ${esc(x.note)}` : ''}${r && x.result !== 'left' ? '</div>' : '</span>'}</td>
          </tr>`;
        }).join('')}
      </table>`;
    }

    async function loadOwner() {
      const box = $('owner-body');
      if (!box) return;
      let d;
      try { d = await api('GET', 'api/release'); } catch (err) { box.innerHTML = `<div class="card error">${esc(err.message)}</div>`; return; }
      const r = d.released;
      if (r) {
        box.innerHTML = `
          <div class="card" id="owner-card">
            <h2>${shape('control', 'grey', true)} Who controls the devices: you</h2>
            <p>Control was handed back at ${esc(dayHm(r.since))}. The app sends nothing to the chargers and the home battery until you resume control. Helpers, scripts and automations were never changed.</p>
            ${r.done ? '' : '<div class="note">Handing back did not finish (the app was restarted?). The app still sends nothing; resume control and hand it back again to retry.</div>'}
            ${r.failed ? `<div class="error">${r.failed === 1 ? 'One setting was' : `${esc(r.failed)} settings were`} not put back. Put ${r.failed === 1 ? 'it' : 'them'} back in Home Assistant yourself, or resume control and try again.</div>` : ''}
            ${releaseRowsHtml(r.items || [], true)}
            <div class="buttons"><button class="primary" type="button" id="owner-resume">Resume control</button></div>
            <div id="owner-result"></div>
          </div>`;
      } else {
        const owned = d.items.filter((x) => x.action === 'restore' || x.action === 'blocked').length;
        box.innerHTML = `
          <div class="card" id="owner-card">
            <h2>${shape('control', d.control_allowed ? 'green' : 'grey', true)} Who controls the devices: ${d.control_allowed ? 'the app' : 'you (Allow control is off)'}</h2>
            <p class="muted small">${d.control_allowed ? 'The app starts and pauses the charger and, when set up, steers the current, the phases and the home battery.' : 'Allow control is off: the app only gives advice and sends nothing.'} ${owned ? `It changed ${owned === 1 ? 'one setting' : `${owned} settings`} that it would put back.` : ''} <strong>Hand back control</strong> puts back what the app changed and then sends nothing until you resume. To stop charging for a while instead, use Pause on Home.</p>
            ${d.warnings.map((w) => `<div class="note">${esc(w)}</div>`).join('')}
            <details class="table-details" id="owner-details"><summary>Show what the app controls</summary>${releaseRowsHtml(d.items, false)}</details>
            ${d.control_allowed ? `<div class="buttons"><button class="secondary" type="button" id="owner-release">Hand back control…</button></div>` : ''}
            <div id="owner-result"></div>
          </div>`;
      }
      const resume = $('owner-resume');
      if (resume) resume.onclick = async () => {
        resume.disabled = true;
        resume.textContent = 'Resuming…';
        try {
          const x = await api('DELETE', 'api/release');
          await loadOwner();
          $('owner-result').innerHTML = `<p class="muted small">Control resumed.${x.next ? ` The plan takes over: ${esc(wantText(x.next).toLowerCase())} (${esc(x.next.reason)}).` : ''}</p>`;
        } catch (err) {
          $('owner-result').innerHTML = `<div class="error">${esc(err.message)}</div>`;
          resume.disabled = false;
          resume.textContent = 'Resume control';
        }
      };
      const rel = $('owner-release');
      if (rel) rel.onclick = async () => {
        // First show the list, then confirm.
        if (rel.dataset.confirm !== '1') {
          $('owner-details').open = true;
          rel.dataset.confirm = '1';
          rel.className = 'primary';
          rel.textContent = 'Confirm: hand back control';
          $('owner-result').innerHTML = '<p class="muted small">Check the list above. Confirm to put these back; after that the app sends nothing until you resume.</p>';
          return;
        }
        rel.disabled = true;
        rel.textContent = 'Handing back…';
        try {
          await api('POST', 'api/release', { confirm: true });
          await loadOwner();
        } catch (err) {
          $('owner-result').innerHTML = `<div class="error">${esc(err.message)}</div>`;
          rel.disabled = false;
          rel.textContent = 'Confirm: hand back control';
        }
      };
    }

    async function loadControl() {
      loadConflicts();
      loadPrecond();
      if ($('tab-log') && !$('tab-log').hidden) loadOwner();
      const box = $('control-body');
      try {
        const d = await api('GET', 'api/control');
        fillControlForm(d);
        const t = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: d.time_zone, weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
        // The log goes back weeks: the date above the time, not only the weekday.
        const logTime = (ms) => {
          const f = (opts) => esc(new Intl.DateTimeFormat('en-GB', { timeZone: d.time_zone, ...opts }).format(new Date(ms)));
          return `<span style="white-space:nowrap;padding-right:10px">${f({ weekday: 'short', day: 'numeric', month: 'short' })}</span><br>${f({ hour: '2-digit', minute: '2-digit' })}`;
        };
        const n = d.now;
        if (!n) {
          box.innerHTML = '<div class="card"><h2>Control</h2><p class="muted">Set up a charger and a plan first. The dry run starts with the next refresh.</p></div>';
          return;
        }
        $('manual-test-body').innerHTML = `          <div class="card">
            <h2>${shape('control', 'grey', true)} Manual test</h2>
            <p class="muted small">Start or stop the charger once with the start/stop method chosen in Settings › Charger${d.chosen_start_stop ? ` (<span class="cmd">${esc(d.chosen_start_stop)}</span>)` : ''}. Use this to check that the app can really control your charger. With Allow control on, the plan takes over again at the next check (within a minute); to charge now, use Charge now on Home.</p>
            ${d.control_allowed
              ? '<div style="display:flex;gap:8px"><button class="primary" id="manual-start">Start charging</button><button class="secondary" id="manual-stop">Stop charging</button></div>'
              : '<div class="note">Allow control is off in the app\'s Configuration tab, so these buttons are hidden and nothing can be sent.</div>'}
            <div id="manual-result"></div>
          </div>`;
        box.innerHTML = `
          <div class="card">
            ${d.control_allowed ? '<span class="advice live">LIVE · THE APP CONTROLS THE CHARGER</span>' : '<span class="advice test">DRY RUN · NOTHING IS SENT</span>'}
            <div class="entity" style="margin:12px 0 4px">
              ${n.want === 'charge' ? shape('bolt', 'green') : n.want === 'pause' ? shape('pause', 'amber') : shape('sleep', 'grey')}
              <div class="txt"><div class="headline">Right now the app ${d.control_allowed ? 'wants to' : 'would'}: ${esc(wantText(n))}</div></div>
            </div>
            <p class="muted small">${esc(n.reason)}${n.block_end ? ` until ${esc(t(n.block_end))}` : ''}${n.next_start ? ` · next planned start ${esc(t(n.next_start))}` : ''}${n.locked_until ? ` · period locked until ${esc(t(n.locked_until))}` : ''}</p>
            <div class="row"><span class="label">Charger now</span><span class="value">${esc(actualText(n))}</span></div>
            <div class="row"><span class="label">Same as the plan?</span><span class="value">${n.agrees ? '<span class="agree">Yes</span>' : '<span class="differ">No — the app would change this</span>'}</span></div>
            <div class="row"><span class="label">${d.control_allowed ? 'Sends' : 'Would send'}</span><span class="value">${n.commands.length ? n.commands.map(cmdText).join('<br>') : '<span class="muted">nothing</span>'}${n.waiting ? '<div class="src">Already sent less than 15 minutes ago; waiting for the charger before sending again.</div>' : ''}${n.error ? `<div class="src differ">${esc(n.error)}</div>` : ''}</span></div>
            <p class="muted small">Checked every ${lastPlan ? esc(lastPlan.refresh_minutes) : '?'} minutes in the background. Only changes are logged below. ${d.control_allowed ? 'Allow control is on: the app starts and pauses the charger by itself, following the plan, Charge now and the rules in Settings › Rules. The charger is also checked every minute in between. Only start/stop is sent; the charging current (and phases) only when charging on solar (Settings › Solar). Turn off your own charging automation, or the two will fight.' : 'Allow control is off: nothing is sent. Turn it on in the app\'s Configuration tab to let the app control the charger.'}</p>
          </div>
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <h2 style="margin:0">Log</h2>
              ${d.log.length ? '<button class="secondary" id="log-clear">Clear log</button>' : ''}
            </div>
            <p class="muted small">What the app wanted, and every command that was really sent (SENT) or could not be sent (Not sent). Keeps the last 500 lines.</p>
            ${d.log.length ? `<table class="periods">
              <tr><th>Time</th><th>The app wanted</th><th>Charger was</th></tr>
              ${d.log.map((e) => `<tr>
                <td>${logTime(e.time)}</td>
                <td>${e.manual || (e.live && (e.sent || e.error)) ? `<strong>${e.sent ? 'SENT' : 'Not sent'}</strong> · ` : ''}${esc(wantText(e))}<div class="src">${esc(e.reason)}</div>${e.commands.map((c) => `<div class="src">${esc(c.what)}${e.manual || e.sent ? `: ${esc(c.service)}` : ''}</div>`).join('')}${e.error ? `<div class="src differ">${esc(e.error)}</div>` : ''}</td>
                <td>${esc(actualText(e))}<div class="small ${e.agrees ? 'agree' : 'differ'}">${e.agrees ? 'same' : 'different'}</div></td>
              </tr>`).join('')}
            </table>` : '<p class="muted">Nothing logged yet.</p>'}
          </div>`;
        const lc = $('log-clear');
        if (lc) lc.onclick = async () => {
          if (lc.dataset.confirm !== '1') {
            lc.dataset.confirm = '1';
            lc.textContent = 'Click again to clear';
            setTimeout(() => { if (lc.isConnected) { lc.dataset.confirm = ''; lc.textContent = 'Clear log'; } }, 4000);
            return;
          }
          lc.disabled = true;
          await api('DELETE', 'api/control/log');
          loadControl();
        };
        for (const [id, action] of [['manual-start', 'start'], ['manual-stop', 'stop']]) {
          const btn = $(id);
          if (btn) btn.onclick = async () => {
            btn.disabled = true;
            const out = $('manual-result');
            out.innerHTML = '<p class="muted small">Sending…</p>';
            try {
              const r = await api('POST', 'api/control/manual', { action });
              out.innerHTML = sendHtml(r, action === 'start' ? 'Start' : 'Stop') + '<p class="muted small">The charger status is read again at the next refresh; check the charger or its app to see the result.</p>';
            } catch (err) {
              out.innerHTML = `<div class="error">${esc(err.message)}</div>`;
            }
            btn.disabled = false;
          };
        }
      } catch (err) {
        box.innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      }
    }

    // ---------- Add trip ----------
    let tripWriteAllowed = false;

    // How the app writes a trip in the chosen language (Plan › Calendar).
    function tripFormat(lang, withCar) {
      return lang === 'nl'
        ? `"Naar &lt;destination&gt;" with "doel: … precondition: ja/nee"${withCar ? ' and "auto: …"' : ''}`
        : `"To &lt;destination&gt;" with "target: … precondition: yes/no"${withCar ? ' and "car: …"' : ''}`;
    }

    function renderTripForm(d) {
      const f = $('trip-form');
      f.hidden = !d.departures.calendar.enabled || !d.departures.calendar.entity;
      tripWriteAllowed = !!d.calendar_write_allowed;
      $('trip-mode').textContent = tripWriteAllowed ? 'WRITES TO CALENDAR' : 'TEST MODE';
      $('trip-mode').className = tripWriteAllowed ? 'advice' : 'advice test';
      $('trip-mode-text').innerHTML = tripWriteAllowed
        ? `Trips are added to <strong>${esc(d.departures.calendar.entity)}</strong> as ${tripFormat(d.trip_language, !!d.cars)}, the same format this app reads.`
        : `Nothing is written: you see which events would be added. To add them for real, turn on <strong>Allow adding trips to calendar</strong> in the app's Configuration tab.`;
      $('trip-add').hidden = !tripWriteAllowed || d.calendar_writable === false;
      if (d.calendar_writable === false) {
        $('trip-mode').textContent = 'READ ONLY CALENDAR';
        $('trip-mode').className = 'advice test';
        $('trip-mode-text').innerHTML = `<strong>${esc(d.departures.calendar.entity)}</strong> is read only (for example an Apple iCloud calendar): Home Assistant cannot add events to it. Add trips in the calendar app itself (for example on your iPhone) with "target: 80" (or "doel: 80") in the notes, or choose a calendar that can (Google, Local calendar, CalDAV). The app reads the trips from this calendar as usual.`;
      }
      // More cars: which car the trip is for ("auto: …" in the event), or every car.
      const carField = $('trip-car-field');
      carField.hidden = !d.cars;
      if (d.cars) {
        const cur = f.trip_car.value;
        f.trip_car.innerHTML = d.cars.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('') + '<option value="all">Every car</option>';
        f.trip_car.value = cur && [...f.trip_car.options].some((o) => o.value === cur) ? cur : d.vehicle_id;
      }
      $('trip-preview').textContent = tripWriteAllowed ? 'Preview' : 'Show what would be added';
      $('trip-preview').className = tripWriteAllowed ? 'secondary' : 'primary';
      const days = f.querySelector('.days');
      if (!days.children.length) {
        days.innerHTML = DAY_KEYS.map((k) => `<label><input type="checkbox" name="rep_${k}"> ${DAY_NAMES[k].slice(0, 2)}</label>`).join('');
        days.addEventListener('change', () => {
          $('trip-weeks-field').hidden = !DAY_KEYS.some((k) => f[`rep_${k}`].checked);
        });
      }
    }

    function tripBody() {
      const f = $('trip-form');
      const forCar = !$('trip-car-field').hidden ? f.trip_car.value : null;
      return {
        vehicle_id: forCar && forCar !== 'all' ? forCar : depCar,
        for_all_cars: forCar === 'all',
        datetime: f.datetime.value,
        destination: f.destination.value,
        back: f.back.value,
        soc: f.soc.value,
        precondition: f.precondition.checked,
        weekdays: DAY_KEYS.filter((k) => f[`rep_${k}`].checked),
        weeks: f.weeks.value,
      };
    }

    function tripTable(r) {
      const rows = r.events.map((e) => `<tr>
        <td>${esc(depWhen(e.start))}</td>
        <td>${esc(e.summary)}<div class="src">${esc(e.description)}</div>${e.end - e.start > 15 * 60000 ? `<div class="src">Back home ${esc(depWhen(e.end))}</div>` : ''}</td>
        <td class="n">${e.duplicate ? '<span class="muted small">already in calendar</span>' : 'new'}</td></tr>`).join('');
      return `<table class="periods"><tr><th>Leave</th><th>Event</th><th class="n"></th></tr>${rows}</table>`;
    }

    async function tripSend(add) {
      const f = $('trip-form');
      const errBox = f.querySelector('.form-error');
      errBox.hidden = true;
      if (!f.reportValidity()) return;
      try {
        if (!add) {
          const r = await api('POST', 'api/trips/preview', tripBody());
          const n = r.events.filter((e) => !e.duplicate).length;
          $('trip-result').innerHTML = `<p class="small" style="margin-top:12px"><strong>${n} event${n === 1 ? '' : 's'}</strong> ${r.write_allowed ? 'will be added' : 'would be added (test mode, nothing written)'}:</p>${tripTable(r)}`;
          return;
        }
        if (!confirm('Add these trips to your calendar?')) return;
        const r = await api('POST', 'api/trips', tripBody());
        $('trip-result').innerHTML = `<p class="ok" style="margin-top:12px">Added ${r.created} trip${r.created === 1 ? '' : 's'}${r.skipped ? `, skipped ${r.skipped} already in the calendar` : ''}.</p>`;
        loadDepartures();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    }

    // ---------- My places ----------
    function placeRow(p = {}) {
      const row = document.createElement('div');
      row.className = 'two place-row';
      row.innerHTML = `<div class="field"><label>Name</label><input name="place_name" maxlength="40" placeholder="e.g. Work" value="${esc(p.name || '')}"></div>
        <div class="field"><label>Address</label><input name="place_address" maxlength="120" placeholder="Street and number, town" value="${esc(p.address || '')}"></div>
        <div class="field"><label>Distance (km, one way, optional)</label><div class="place-addr"><input name="place_km" type="number" min="0.1" max="2000" step="0.1" placeholder="looked up" value="${esc(p.km ?? '')}"><button class="secondary small-btn" type="button" title="Remove">Remove</button></div></div>`;
      row.querySelector('button').onclick = () => row.remove();
      $('places-list').appendChild(row);
      return row;
    }
    // ---------- Trip distances (#31) ----------
    let routingNow = null;
    const ROUTING_HELP = {
      '': 'Until you choose, nothing is looked up and trips show no distance.',
      osm: 'Free public services run by volunteers, with fair-use limits. The app asks at most once per second and remembers every answer.',
      custom: 'For a Nominatim and an OSRM server you run yourself, for example on your own network.',
      offline: 'Nothing is sent. Zones in Home Assistant give the straight line × 1.3; places in My places need a distance; places looked up before keep their distance.',
      off: 'Trips show no distance and no cost. Charging plans for departures still work.',
    };
    function syncRouting() {
      const mode = $('routing-mode').value;
      document.querySelectorAll('.routing-custom').forEach((el) => { el.hidden = mode !== 'custom'; });
      $('routing-help').textContent = ROUTING_HELP[mode] || '';
    }
    function showRouting(r) {
      routingNow = r;
      $('routing-mode').value = r.mode || '';
      $('routing-geocode').value = r.geocode_url || '';
      $('routing-route').value = r.route_url || '';
      const n = $('routing-notice');
      n.hidden = !!r.confirmed;
      n.textContent = !r.mode
        ? 'Choose how trip distances are looked up. Until then nothing is sent and trips show no distance.'
        : 'This app uses the OpenStreetMap public services to look up trip distances. Check below what is sent, and confirm or change it.';
      syncRouting();
    }
    $('routing-mode').addEventListener('change', syncRouting);
    $('routing-save').addEventListener('click', async () => {
      const err = $('routing-error');
      err.hidden = true;
      try {
        const r = await api('POST', 'api/routing', { mode: $('routing-mode').value, geocode_url: $('routing-geocode').value.trim(), route_url: $('routing-route').value.trim() });
        showRouting(r.routing);
        if (cstopsNow) $('cstops-routing').hidden = !!r.routing.online;
        $('routing-result').innerHTML = `<p class="ok" style="margin-top:12px">Saved: ${esc(r.routing.label)}.</p>`;
        loadDepartures();
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
      }
    });

    async function loadPlaces() {
      try {
        const r = await api('GET', 'api/places');
        if (r.routing) showRouting(r.routing);
        $('places-list').innerHTML = '';
        r.places.forEach((p) => placeRow(p));
        if (!r.places.length) placeRow();
        $('places-zones').innerHTML = r.zones && r.zones.length
          ? `Zones in Home Assistant, used automatically: <strong>${r.zones.map((z) => esc(z.name)).join(', ')}</strong>. A name here goes before a zone with the same name.`
          : 'No zones in Home Assistant besides Home. Zones you add there (Settings › Areas, labels & zones › Zones) are used automatically.';
      } catch (err) {
        $('places-error').textContent = err.message;
        $('places-error').hidden = false;
      }
    }
    $('place-add').addEventListener('click', () => placeRow().querySelector('input').focus());
    $('places-save').addEventListener('click', async () => {
      const err = $('places-error');
      err.hidden = true;
      const places = [...document.querySelectorAll('#places-list .place-row')]
        .map((row) => ({ name: row.querySelector('[name=place_name]').value.trim(), address: row.querySelector('[name=place_address]').value.trim(), km: row.querySelector('[name=place_km]').value.trim() }))
        .filter((p) => p.name || p.address || p.km);
      try {
        const r = await api('POST', 'api/places', { places });
        $('places-result').innerHTML = `<p class="ok" style="margin-top:12px">Saved ${r.places.length} place${r.places.length === 1 ? '' : 's'}. Trips with these names now show what they cost${routingNow && routingNow.online ? ' (an address is looked up in the background)' : ''}.</p>`;
        loadDepartures();
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
      }
    });
    // ---------- Charging stops on the way (#37) ----------
    let cstopsNow = null;
    let cstopsClearKey = false;
    // The chosen operators (#48): ids from the app's list, and operators from
    // the station data by Open Charge Map number (with their name).
    let cstopsOps = new Set();
    let cstopsOcm = new Map();
    function showCstopsKey() {
      const pending = $('cstops-key').value.trim() !== '';
      const saved = !!(cstopsNow && cstopsNow.has_key);
      const state = $('cstops-key-state');
      state.textContent = cstopsClearKey ? 'Removal pending' : pending ? 'New key — not saved' : saved ? '✓ Key saved' : 'No key saved';
      state.className = 'cstops-key-state' + (saved && !pending && !cstopsClearKey ? ' saved' : '');
      $('cstops-key').placeholder = saved ? 'Key saved — enter a new key to replace it' : 'Paste your key';
      $('cstops-key-note').textContent = cstopsClearKey ? 'Save to remove the key and turn charging stops off. Discard keeps your saved key.' : pending ? 'Save to store this key. The saved key is never shown here.' : saved ? 'Leave this empty to keep your saved key, or enter a new one to replace it.' : 'Paste your Open Charge Map API key, then Save.';
      $('cstops-key-remove').hidden = !saved;
      $('cstops-key-remove').disabled = cstopsClearKey;
    }
    // Tick boxes: one per item, ticked when its id is in `on`.
    const ticks = (box, items, on, name) => {
      $(box).innerHTML = items.map((x) => `<label><input type="checkbox" name="${name}" value="${esc(x.id)}"${on.includes(x.id) ? ' checked' : ''}> ${esc(x.name)}</label>`).join('');
    };
    const ticked = (box) => [...new Set([...document.querySelectorAll(`#${box} input:checked`)].map((x) => x.value))];
    // One row per item in a list that opens and closes (#48).
    const pickRow = (value, name, checked, tag, extra = '') => `<label class="pick-row" data-name="${esc(String(name).toLowerCase())}"><input type="checkbox" value="${esc(value)}"${checked ? ' checked' : ''}${extra}> <span>${esc(name)}</span>${tag ? `<span class="pick-tag">${esc(tag)}</span>` : ''}</label>`;
    // Countries: the ticked ones first, then the rest by name.
    function cstopsCountries(on) {
      const list = cstopsNow.country_list;
      const first = list.filter((x) => on.includes(x.code));
      const rest = list.filter((x) => !on.includes(x.code));
      $('cstops-countries').innerHTML = [...first, ...rest].map((x) => pickRow(x.code, x.name, on.includes(x.code), x.code)).join('');
      cstopsCountrySum(on);
    }
    function cstopsCountrySum(on) {
      const names = cstopsNow.country_list.filter((x) => on.includes(x.code)).map((x) => x.name);
      $('cstops-countries-sum').textContent = !names.length ? 'None ticked' : names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} +${names.length - 3}`;
    }
    // The operators: across Europe, then per ticked country, then the ones
    // found in the station data on your routes. Chosen operators of countries
    // that are not ticked stay visible in their own group.
    function cstopsOperators() {
      const c = cstopsNow;
      if (!c) return;
      const countries = ticked('cstops-countries');
      const names = Object.fromEntries(c.country_list.map((x) => [x.code, x.name]));
      const byName = (a, b) => a.name.localeCompare(b.name);
      const everywhere = (o) => o.countries.length >= 40;
      const groups = [['Across Europe', c.operator_list.filter(everywhere)]];
      for (const code of countries) groups.push([names[code] || code, c.operator_list.filter((o) => !everywhere(o) && o.countries.includes(code))]);
      const shown = new Set(groups.flatMap((g) => g[1].map((o) => o.id)));
      groups.push(['Chosen in other countries', c.operator_list.filter((o) => cstopsOps.has(o.id) && !shown.has(o.id))]);
      const op = (o) => pickRow(o.id, o.name, cstopsOps.has(o.id), o.fast ? 'fast' : '');
      let html = groups.filter((g) => g[1].length).map(([label, ops], i) => `<details class="pick-group"${i === 0 ? ' open' : ''}><summary>${esc(label)} <span class="muted">(${esc(ops.length)})</span></summary>
        <div class="pick-list">${[...ops].sort(byName).map(op).join('')}</div></details>`).join('');
      const seen = c.seen_operators || [];
      html += `<details class="pick-group"><summary>Seen on your routes <span class="muted">(${esc(seen.length)})</span></summary>
        ${seen.length ? `<div class="pick-list">${seen.map((o) => pickRow(`ocm:${o.ocm_id}`, o.name, cstopsOcm.has(o.ocm_id), [o.fast ? 'fast' : '', o.countries.slice(0, 3).join(' ')].filter(Boolean).join(' · '), ` data-label="${esc(o.name)}"`)).join('')}</div>`
          : '<p class="muted small">Operators of the stations found along your trips appear here after the first lookup, also ones that are not in the lists above.</p>'}</details>`;
      $('cstops-operators').innerHTML = html;
      cstopsChips();
    }
    // The chosen operators as small labels with ✕, above the list.
    function cstopsChips() {
      const c = cstopsNow;
      const names = Object.fromEntries(c.operator_list.map((o) => [o.id, o.name]));
      const chosen = [...[...cstopsOps].map((id) => [id, names[id] || id]), ...[...cstopsOcm].map(([id, name]) => [`ocm:${id}`, name])];
      $('cstops-op-chips').innerHTML = chosen.length
        ? chosen.map(([v, name]) => `<span class="pick-chip">${esc(name)}<button type="button" data-cstops-remove="${esc(v)}" aria-label="Remove ${esc(name)}">✕</button></span>`).join('')
        : '<span class="muted small">None: every operator counts the same.</span>';
    }
    // Tick or untick an operator: the same operator can be in more groups.
    function cstopsSetOp(value, on, name) {
      if (value.startsWith('ocm:')) {
        const id = Number(value.slice(4));
        if (on) cstopsOcm.set(id, name || cstopsOcm.get(id) || `Operator ${id}`);
        else cstopsOcm.delete(id);
      } else if (on) cstopsOps.add(value);
      else cstopsOps.delete(value);
      for (const x of document.querySelectorAll('#cstops-operators input[type="checkbox"]')) if (x.value === value) x.checked = on;
      cstopsChips();
    }
    // Search: show the rows that match, and open the groups that have one.
    function cstopsFilter(box, query) {
      const q = String(query || '').trim().toLowerCase();
      for (const row of document.querySelectorAll(`#${box} .pick-row`)) row.hidden = !!q && !row.dataset.name.includes(q);
      for (const g of document.querySelectorAll(`#${box} .pick-group`)) {
        const any = [...g.querySelectorAll('.pick-row')].some((r) => !r.hidden);
        g.hidden = !!q && !any;
        if (q && any) g.open = true;
      }
    }
    function showCstops(c) {
      cstopsNow = c;
      cstopsClearKey = false;
      $('cstops-enabled').checked = !!c.enabled;
      $('cstops-key').value = '';
      showCstopsKey();
      $('cstops-routing').hidden = !!c.routing_online;
      cstopsOps = new Set(c.operators || []);
      cstopsOcm = new Map((c.ocm_operators || []).map((o) => [o.id, o.name]));
      $('cstops-countries-search').value = '';
      $('cstops-op-search').value = '';
      cstopsCountries(c.countries);
      $('cstops-only-countries').checked = !!c.only_countries;
      ticks('cstops-connectors', c.connector_list, c.connectors, 'cstops_connector');
      cstopsOperators();
      $('cstops-power').value = c.min_power_kw;
      $('cstops-detour').value = c.max_detour_km;
      $('cstops-reserve').value = c.reserve_pct;
      $('cstops-charge-to').value = c.charge_to_pct;
      $('cstops-arrive-min').value = c.arrive_min_pct;
      $('cstops-map-tiles').value = c.map_tiles || 'off';
      $('cstops-map-url').value = c.map_tile_url || '';
      $('cstops-map-url').hidden = c.map_tiles !== 'custom';
    }
    async function loadCstops() {
      try {
        showCstops((await api('GET', 'api/charge-stops')).charge_stops);
      } catch (e) {
        $('cstops-error').textContent = e.message;
        $('cstops-error').hidden = false;
      }
    }
    $('cstops-key').addEventListener('input', () => {
      if ($('cstops-key').value.trim()) cstopsClearKey = false;
      showCstopsKey();
    });
    $('cstops-key-remove').addEventListener('click', () => {
      cstopsClearKey = true;
      $('cstops-key').value = '';
      $('cstops-enabled').checked = false;
      $('cstops-result').textContent = '';
      showCstopsKey();
      unsavedGuard.markDirty($('cstops-card'));
    });
    $('cstops-countries').addEventListener('change', () => { cstopsCountrySum(ticked('cstops-countries')); cstopsOperators(); cstopsFilter('cstops-operators', $('cstops-op-search').value); });
    $('cstops-operators').addEventListener('change', (e) => {
      const x = e.target;
      if (x && x.type === 'checkbox') cstopsSetOp(x.value, x.checked, x.dataset && x.dataset.label);
    });
    $('cstops-op-chips').addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-cstops-remove]');
      if (!b) return;
      cstopsSetOp(b.dataset.cstopsRemove, false);
      unsavedGuard.markDirty($('cstops-card'));
    });
    $('cstops-map-tiles').addEventListener('change', () => { $('cstops-map-url').hidden = $('cstops-map-tiles').value !== 'custom'; });
    $('cstops-countries-search').addEventListener('input', () => cstopsFilter('cstops-countries', $('cstops-countries-search').value));
    $('cstops-op-search').addEventListener('input', () => cstopsFilter('cstops-operators', $('cstops-op-search').value));
    $('cstops-save').addEventListener('click', async () => {
      const err = $('cstops-error');
      err.hidden = true;
      try {
        const r = await api('POST', 'api/charge-stops', {
          enabled: $('cstops-enabled').checked,
          api_key: $('cstops-key').value.trim(),
          clear_key: cstopsClearKey,
          countries: ticked('cstops-countries'),
          only_countries: $('cstops-only-countries').checked,
          operators: [...cstopsOps],
          ocm_operators: [...cstopsOcm].map(([id, name]) => ({ id, name })),
          connectors: ticked('cstops-connectors'),
          min_power_kw: $('cstops-power').value,
          max_detour_km: $('cstops-detour').value,
          reserve_pct: $('cstops-reserve').value,
          charge_to_pct: $('cstops-charge-to').value,
          arrive_min_pct: $('cstops-arrive-min').value,
          map_tiles: $('cstops-map-tiles').value,
          map_tile_url: $('cstops-map-url').value.trim(),
        });
        showCstops(r.charge_stops);
        $('cstops-result').innerHTML = `<p class="ok" style="margin-top:12px">Saved. Charging stops are ${r.charge_stops.enabled ? 'on' : 'off'}.</p>`;
        loadDepartures();
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
      }
    });
    // "Charge more for this trip?" answered on Home.
    document.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-topup]');
      if (!b) return;
      b.disabled = true;
      try {
        await api('POST', 'api/topup', { token: b.dataset.token, answer: b.dataset.topup });
      } catch (err) {
        alert(err.message);
      }
      loadOverview(true);
    });
    // "Add to My places" from Home: the Plan tab with the name filled in.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-addplace]');
      if (!a) return;
      e.preventDefault();
      showTab('departures');
      const name = a.dataset.addplace;
      const rows = [...document.querySelectorAll('#places-list .place-row')];
      const empty = rows.find((r) => !r.querySelector('[name=place_name]').value && !r.querySelector('[name=place_address]').value);
      const row = empty || placeRow();
      row.querySelector('[name=place_name]').value = name;
      row.scrollIntoView({ block: 'center' });
      row.querySelector('[name=place_address]').focus();
    });

    $('trip-preview').addEventListener('click', () => tripSend(false));
    $('trip-form').addEventListener('submit', (e) => { e.preventDefault(); tripSend(true); });

    $('dep-form').cal_match.addEventListener('change', (e) => {
      $('cal-keyword-field').hidden = e.target.value !== 'keyword';
      $('cal-place-field').hidden = e.target.value === 'target';
    });

    // Links like <a data-goto="departures"> switch tabs.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-goto]');
      if (!a) return;
      e.preventDefault();
      showTab(a.dataset.goto);
    });

    // ---------- Prices ----------
    let priceSources = [];
    let priceTz = 'UTC';

    const fmtPrice = (v) => (v == null ? '–' : `${Number(v).toFixed(4)} /kWh`);
    const fmtTime = (ms) => new Intl.DateTimeFormat('en-GB', {
      timeZone: priceTz, weekday: 'short', hour: '2-digit', minute: '2-digit',
    }).format(new Date(ms));

    // How one price is built (#26): input → + fee and tax → × VAT → + margin.
    function breakdownText(b) {
      const n = (x) => Number(x).toFixed(4);
      const basis = { market_excl_vat: 'excl. VAT', market_incl_vat: 'incl. VAT', all_in: 'all-in' }[b.basis] || b.basis;
      let t = `${n(b.input)} <span class="muted small">(${esc(basis)})</span>`;
      if (b.basis === 'market_excl_vat') t += ` + ${n(b.fee + b.tax)} fee and tax, × ${esc(1 + b.vat_percent / 100)} VAT`;
      else if (b.basis === 'market_incl_vat') t += ` + ${n(b.fee + b.tax)} × ${esc(1 + b.vat_percent / 100)} (fee and tax with VAT)`;
      t += ` = <strong>${n(b.total)}</strong>`;
      if (b.margin) t += ` + margin ${n(b.margin)} = ${n(b.compared)}`;
      return t;
    }

    function forecastHtml(f) {
      if (!f) return '';
      const row = (label, value) => `<div class="row"><span class="label">${esc(label)}</span><span class="value">${value}</span></div>`;
      if (f.error) return row('Forecast', `<span class="fail">${esc(f.error)}</span>`);
      // Freshness and reach of the sensor (#27).
      const c = f.check;
      const age = (h) => (h < 1 ? 'less than an hour ago' : h < 72 ? `${Math.round(h)} hours ago` : `${Math.round(h / 24)} days ago`);
      const checks = c ? `
        ${row('Forecast updated', c.updated_at ? `<span class="${c.stale ? 'fail' : 'ok'}">${esc(fmtTime(c.updated_at))}</span> <span class="muted small">${esc(age(c.age_hours))}${c.stale ? ` · older than ${esc(c.max_age_hours)} hours: not used` : ''}${c.updated_from && c.updated_from !== 'sensor' ? ` · from "${esc(c.updated_from)}"` : ''}</span>` : '<span class="muted">Not known</span>')}
        ${row('Forecast reaches', c.until ? `${esc(fmtTime(c.until))} <span class="muted small">${esc(c.entries)} prices in "${esc((c.lists || []).join('", "'))}"${c.unit ? ` · ${esc(c.unit)}` : ''}${c.local_times ? ' · times without a time zone are read as local time' : ''}</span>` : '<span class="fail">No prices</span>')}` : '';
      if (!f.count) return `${checks}${row('Forecast', '<span class="muted">No forecast prices after the real prices</span>')}${(f.warnings || []).map((w) => `<div class="note">${esc(w)}</div>`).join('')}`;
      return `${checks}
        ${row('Forecast', `<span class="ok">${f.count}</span> prices, ${esc(fmtTime(f.from))} – ${esc(fmtTime(f.until))}`)}
        ${row('Forecast average (all-in)', `${fmtPrice(f.average)} <span class="muted small">+ margin ${Number(f.margin).toFixed(3)}</span>`)}
        ${row('Forecast lowest', f.lowest ? `${fmtPrice(f.lowest.total)} <span class="muted small">at ${esc(fmtTime(f.lowest.start))}</span>` : '–')}
        ${f.example ? row('One forecast price', breakdownText(f.example)) : ''}
        ${f.overlap ? row(`Same hour, ${esc(fmtTime(f.overlap.start))}`, `real ${breakdownText(f.overlap.real)}<br>forecast ${breakdownText(f.overlap.forecast)}`) : ''}
        ${(f.warnings || []).map((w) => `<div class="note">${esc(w)}</div>`).join('')}`;
    }

    function summaryHtml(s) {
      const row = (label, value) => `<div class="row"><span class="label">${esc(label)}</span><span class="value">${value}</span></div>`;
      const at = (p) => (p ? `${fmtPrice(p.total)} <span class="muted small">at ${esc(fmtTime(p.start))}</span>` : '–');
      return `
        ${row('Price now (all-in)', s.current ? `<strong>${fmtPrice(s.current.total)}</strong> <span class="muted small">source: ${Number(s.current.price).toFixed(4)}</span>` : '<span class="fail">No price for now</span>')}
        ${row('Interval', `${s.interval_minutes} minutes`)}
        ${row('Prices today', String(s.count_today))}
        ${row('Prices tomorrow', s.tomorrow_available ? `<span class="ok">${s.count_tomorrow}</span>` : '<span class="muted">Not yet published (usually around 13:00)</span>')}
        ${row('Lowest today', at(s.lowest_today))}
        ${row('Highest today', at(s.highest_today))}
        ${row('Average today', fmtPrice(s.average_today))}
        ${s.warnings.map((w) => `<div class="note">${esc(w)}</div>`).join('')}`;
    }

    function priceFormData() {
      const form = $('prices-form');
      const data = Object.fromEntries(new FormData(form));
      const src = priceSources.find((c) => c.id === data.source);
      delete data.source;
      if (src && src.type === 'fixed') {
        return {
          source: src,
          fixed: {
            mode: form.fx_mode.value, normal: form.fx_normal.value, low: form.fx_low.value,
            low_from: form.fx_low_from.value, low_to: form.fx_low_to.value, weekend_low: form.fx_weekend_low.checked,
          },
        };
      }
      delete data.select;
      // More homes (Tibber) or areas (Nord Pool): the chosen one (#16).
      const sel = !$('prices-select-field').hidden && $('prices-select').value;
      return { ...data, source: src && src.type === 'action' && sel ? { ...src, select: sel } : src };
    }

    // Show the homes or areas of the source to choose from (#16).
    function showChoice(choice, selected) {
      const field = $('prices-select-field');
      if (!choice || !choice.keys || (choice.keys.length < 2 && !selected)) { field.hidden = true; return; }
      $('prices-select-label').textContent = choice.label || 'Home';
      const keys = choice.keys.length ? choice.keys : [selected];
      const pick = selected || choice.key || '';
      $('prices-select').innerHTML = (pick ? '' : '<option value="">— choose —</option>')
        + keys.map((k) => `<option value="${esc(k)}" ${k === pick ? 'selected' : ''}>${esc(k)}</option>`).join('');
      field.hidden = false;
    }

    // Show the tariff form for a fixed tariff, the cost fields otherwise.
    function syncFixed() {
      const src = priceSources.find((c) => c.id === $('prices-source').value);
      const fixed = !!src && src.type === 'fixed';
      const f = $('prices-form');
      $('fixed-card').hidden = !fixed;
      $('price-costs').hidden = fixed;
      $('forecast-card').hidden = fixed;
      syncForecast();
      const dn = f.fx_mode.value === 'day_night';
      f.querySelectorAll('.fx-dn').forEach((el) => { el.hidden = !dn; });
      $('fx-normal-label').textContent = dn ? 'Normal (day) price per kWh' : 'Price per kWh';
      $('fx-note').textContent = dn
        ? 'The plan charges in the low tariff hours before your departure, as much as fits.'
        : 'With one price all day, the plan cannot save money: it charges right away, so the car is ready as soon as possible. Departures, the car\'s limit, Charge now and notifications all work as usual.';
    }

    // The forecast list: attribute sensors, the ones with more than two days first.
    function fillForecast(selected) {
      const list = priceSources.filter((c) => c.type === 'attribute')
        .sort((a, b) => (b.forecast_capable ? 1 : 0) - (a.forecast_capable ? 1 : 0));
      $('forecast-entity').innerHTML = '<option value="">No forecast</option>' + list.map((c) =>
        `<option value="${esc(c.entity_id)}">${esc(c.name)}${c.forecast_capable ? ' – more than 2 days' : ''}</option>`).join('');
      if (selected && list.some((c) => c.entity_id === selected)) $('forecast-entity').value = selected;
      syncForecast();
    }

    function syncForecast() {
      const f = $('prices-form');
      const id = f.forecast_entity.value;
      f.querySelectorAll('.fc-on').forEach((el) => { el.hidden = !id; });
      f.forecast_price_type.required = !!id;
      const c = priceSources.find((x) => x.entity_id === id);
      $('forecast-detail').textContent = c
        ? `${c.detail}${c.forecast_capable ? '' : ' · this sensor does not seem to have prices after tomorrow'}${c.forecast_marked ? ' · only the hours after the last real price are used' : ''}`
        : '';
    }

    function showSourceDetail() {
      const src = priceSources.find((c) => c.id === $('prices-source').value);
      if (!src) return;
      $('prices-source-detail').textContent = src.type === 'fixed'
        ? 'For contracts without dynamic prices.'
        : src.type === 'action'
          ? `Integration action · ${src.domain}${src.detail ? ' · ' + src.detail : ''}`
          : `Sensor attributes · ${src.detail}${src.note ? ` · ${src.note}` : ''}`;
      $('prices-form').price_type.value = src.price_type;
      // The forecast's basis is chosen on its own, never copied (#26).
      showChoice(null);
      syncFixed();
    }

    async function detectPrices(preselect) {
      const btn = $('prices-detect');
      btn.disabled = true;
      btn.textContent = 'Searching…';
      $('prices-error').hidden = true;
      try {
        const { candidates } = await api('GET', 'api/prices/detect');
        priceSources = candidates;
        if (!candidates.some((c) => c.type !== 'fixed')) {
          $('prices-error').textContent = 'No dynamic price integration found. With a dynamic contract, install one such as EnergyZero (no account needed) and detect again. Otherwise choose "Fixed or day/night tariff".';
          $('prices-error').hidden = false;
        }
        $('prices-source').innerHTML = candidates.map((c) =>
          `<option value="${esc(c.id)}">${esc(c.name)}${c.detail && c.type === 'action' && c.detail !== c.name ? ' – ' + esc(c.detail) : ''}${c.type === 'attribute' ? ' (sensor)' : ''}</option>`).join('');
        $('prices-form').hidden = false;
        fillForecast(preselect && preselect.forecast ? preselect.forecast.entity_id : '');
        if (preselect && preselect.forecast) {
          $('prices-form').forecast_price_type.value = preselect.forecast.price_type;
          $('prices-form').forecast_margin.value = preselect.forecast.margin;
          $('prices-form').forecast_max_age.value = preselect.forecast.max_age_hours || 48;
        }
        if (preselect) {
          // A saved home or area: the source itself is found without it (#16).
          const savedSelect = preselect.source.select || null;
          const baseId = savedSelect ? preselect.source.id.slice(0, -(savedSelect.length + 1)) : preselect.source.id;
          const base = savedSelect && candidates.find((c) => c.id === baseId);
          if (base) preselect = { ...preselect, source: { ...preselect.source, id: base.id } };
          showChoice(savedSelect ? { label: preselect.source.domain === 'nordpool' ? 'Area' : 'Home', keys: [savedSelect], key: savedSelect } : null, savedSelect);
          if (!candidates.some((c) => c.id === preselect.source.id)) {
            // Not found now (renamed, offline): keep it as an option, so it is not lost.
            priceSources.push(preselect.source);
            $('prices-source').insertAdjacentHTML('afterbegin', `<option value="${esc(preselect.source.id)}">${esc(preselect.source.name)} (saved)</option>`);
          }
          $('prices-source').value = preselect.source.id;
          const f = $('prices-form');
          f.price_type.value = preselect.price_type;
          // 0 is a real value; an empty field would show the grey example instead.
          f.purchase_fee.value = preselect.purchase_fee ?? '';
          f.energy_tax.value = preselect.energy_tax ?? '';
          f.vat_percent.value = preselect.vat_percent;
          if (preselect.source.type === 'fixed') {
            const x = preselect.source;
            f.fx_mode.value = x.mode;
            f.fx_normal.value = x.normal;
            if (x.mode === 'day_night') {
              f.fx_low.value = x.low;
              f.fx_low_from.value = x.low_from;
              f.fx_low_to.value = x.low_to;
              f.fx_weekend_low.checked = !!x.weekend_low;
            }
          }
          $('prices-source-detail').textContent = '';
          syncFixed();
        } else {
          showSourceDetail();
        }
        $('prices-test-result').innerHTML = '';
      } catch (err) {
        $('prices-error').textContent = err.message;
        $('prices-error').hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Detect again';
      }
    }

    async function testPrices() {
      const box = $('prices-test-result');
      const btn = $('prices-test');
      btn.disabled = true;
      btn.textContent = 'Fetching prices…';
      try {
        const r = await api('POST', 'api/prices/test', priceFormData());
        priceTz = r.time_zone;
        const current = !$('prices-select-field').hidden ? $('prices-select').value : '';
        showChoice(r.choice, current || (r.choice && r.choice.key));
        const which = r.choice && r.choice.key ? `<p class="muted small">${esc(r.choice.label)} ${esc(r.choice.key)} · ${esc(r.currency || '')} · ${esc(r.time_zone || '')}</p>` : '';
        box.innerHTML = r.error
          ? `<div class="card"><h2>Test result</h2><div class="error">${esc(r.error)}</div></div>`
          : `<div class="card"><h2>Test result</h2>${which}${summaryHtml(r.summary)}${forecastHtml(r.forecast)}</div>`;
      } catch (err) {
        box.innerHTML = `<div class="card"><h2>Test result</h2><div class="error">${esc(err.message)}</div></div>`;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Test';
      }
    }

    async function savePrices(e) {
      e.preventDefault();
      const errBox = $('fixed-card').hidden ? $('price-costs').querySelector('.form-error') : $('fixed-card').querySelector('.form-error');
      errBox.hidden = true;
      try {
        await api('POST', 'api/prices', priceFormData());
        await loadPrices();
        const btns = e.submitter && e.submitter.closest('.buttons');
        if (btns) {
          const ok = document.createElement('p');
          ok.className = 'ok small';
          ok.textContent = 'Saved.';
          btns.after(ok);
          setTimeout(() => ok.remove(), 3000);
        }
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    }

    let savedPrices = null;
    let pricesFormFilled = false;

    async function loadPrices() {
      const box = $('prices-saved');
      try {
        const r = await api('GET', 'api/prices');
        if (!r.prices) {
          box.innerHTML = '';
          $('prices-intro').hidden = false;
          return;
        }
        priceTz = r.time_zone;
        $('prices-intro').hidden = true;
        const typeLabel = { market_excl_vat: 'Market price, excl. VAT', market_incl_vat: 'Market price, incl. VAT', all_in: 'All-in' }[r.prices.price_type];
        const fx = r.prices.source.type === 'fixed' ? r.prices.source : null;
        const detailLine = fx
          ? (fx.mode === 'day_night'
            ? `Normal ${esc(fx.normal)} · low ${esc(fx.low)} from ${esc(fx.low_from)} until ${esc(fx.low_to)}${fx.weekend_low ? ', and all weekend' : ''} · all-in per kWh`
            : `${esc(fx.normal)} per kWh, all-in`)
          : `${esc(typeLabel)} · purchase fee ${esc(r.prices.purchase_fee)} · energy tax ${esc(r.prices.energy_tax)} · VAT ${esc(r.prices.vat_percent)}%${r.prices.forecast ? ` · forecast from ${esc(r.prices.forecast.entity_id)}` : ''}`;
        box.innerHTML = `
          <div class="card">
            <h2>Prices now · ${esc(r.prices.source.name)}${r.prices.source.select ? ` · ${esc(r.prices.source.select)}` : ''}</h2>
            <p class="muted small">${detailLine}</p>
            ${r.error ? `<div class="error">${esc(r.error)}</div>` : summaryHtml(r.summary) + forecastHtml(r.forecast)}
            <div class="buttons">
              <button class="secondary" data-act="remove">Remove price settings</button>
            </div>
          </div>`;
        // The settings are shown as a form right away, filled with what is saved.
        savedPrices = r.prices;
        if (!pricesFormFilled) {
          pricesFormFilled = true;
          await detectPrices(r.prices);
        }
        box.querySelector('[data-act=remove]').onclick = async () => {
          if (!confirm('Remove this price source from the app?')) return;
          await api('DELETE', 'api/prices');
          $('prices-form').hidden = true;
          pricesFormFilled = false;
          savedPrices = null;
          loadPrices();
        };
      } catch (err) {
        box.innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      }
    }

    $('prices-detect').addEventListener('click', () => detectPrices());
    // Search again, but keep what is filled in now.
    $('prices-redetect').addEventListener('click', async () => {
      const keep = priceFormData();
      const src = keep.source;
      await detectPrices(src ? {
        source: src.type === 'fixed' ? { ...src, ...keep.fixed } : src,
        price_type: keep.price_type, purchase_fee: keep.purchase_fee, energy_tax: keep.energy_tax, vat_percent: keep.vat_percent,
        forecast: keep.forecast_entity ? { entity_id: keep.forecast_entity, price_type: keep.forecast_price_type, margin: keep.forecast_margin, max_age_hours: keep.forecast_max_age } : null,
      } : savedPrices);
    });
    $('prices-source').addEventListener('change', showSourceDetail);
    $('prices-test').addEventListener('click', testPrices);
    $('prices-test-fixed').addEventListener('click', testPrices);
    $('prices-test-fc').addEventListener('click', testPrices);
    $('forecast-entity').addEventListener('change', syncForecast);
    $('prices-form').fx_mode.addEventListener('change', syncFixed);
    $('prices-form').addEventListener('submit', savePrices);

    // ---------- Status ----------
    async function loadStatus() {
      const conn = $('conn');
      try {
        const s = await api('GET', 'api/status');
        conn.textContent = s.connected ? 'Connected' : 'Not connected';
        conn.className = s.connected ? 'ok' : 'fail';
        $('haver').textContent = s.ha_version || '–';
        $('tz').textContent = s.time_zone || '–';
        $('count').textContent = s.entity_count ?? '–';
        $('appver').textContent = s.app_version || '–';
        $('control').innerHTML = s.allow_control
          ? '<span class="ok">On</span> <span class="muted small">(live: the app starts and pauses the charger)</span>'
          : 'Off <span class="muted small">(turn on in the app\'s Configuration tab)</span>';
        $('batctl').innerHTML = s.allow_battery_control && s.allow_control ? '<span class="ok">On</span>' : 'Off <span class="muted small">(advice only)</span>';
        $('loglevel').textContent = s.log_level || '–';
        $('calwrite').innerHTML = s.allow_calendar_write ? '<span class="ok">Allowed</span>' : 'Off <span class="muted small">(test mode)</span>';
        $('refresh').innerHTML = s.refresh_minutes
          ? `every ${esc(s.refresh_minutes)} min${s.last_refresh ? ` <span class="muted small">(last ${esc(new Date(s.last_refresh).toLocaleTimeString('en-GB', { timeZone: s.time_zone, hour: '2-digit', minute: '2-digit' }))})</span>` : ''}`
          : '–';
        $('status-error').hidden = !s.error;
        $('status-error').textContent = s.error || '';
      } catch {
        conn.textContent = 'App not reachable';
        conn.className = 'fail';
      }
    }

    // ---------- Setup wizard ----------
    let wizardActive = false;
    let wizStep = 0;
    const WIZ = [
      { key: 'vehicle', label: 'Vehicle', text: 'Which car do you charge? Select <strong>Detect vehicles</strong>, or use <strong>No car integration?</strong> when your car is not in Home Assistant.' },
      { key: 'charger', label: 'Charger', text: 'Which charger do you use? Select <strong>Detect chargers</strong> and check the suggested entities. A charging power sensor makes the plan and savings more accurate.' },
      { key: 'grid', label: 'Grid', optional: true, text: 'Optional: your grid meter (for example a P1 meter) and main fuse, so the plan knows how much room the house leaves for the charger. You can skip this step.' },
      { key: 'prices', label: 'Prices', text: 'Where do your dynamic electricity prices come from? Select <strong>Detect price sources</strong>, fill in the costs from your energy contract, then <strong>Test</strong> and <strong>Save</strong>.' },
    ];

    async function checkWizard() {
      try {
        const st = await api('GET', 'api/setup');
        if (st.done) return false;
        wizardActive = true;
        renderWizard(st);
        return true;
      } catch {
        return false;
      }
    }

    function renderWizard(st) {
      const w = WIZ[wizStep];
      const last = wizStep === WIZ.length - 1;
      $('main-nav').hidden = true;
      $('settings-nav').hidden = true;
      const box = $('wizard');
      box.hidden = false;
      box.innerHTML = `
        <h2>Set up Smart Charging</h2>
        <p class="muted small">A few steps to get your first charging plan. Everything can be changed later under ⚙ Settings.</p>
        <div class="steps">${WIZ.map((x, i) => `<span class="step${i === wizStep ? ' current' : ''}${st[x.key] ? ' done' : ''}">${i + 1}. ${x.label}${st[x.key] ? ' ✓' : x.optional ? ' (optional)' : ''}</span>`).join('')}</div>
        <p>${w.text}</p>
        <div class="buttons">
          ${wizStep > 0 ? '<button class="secondary" id="wiz-back">Back</button>' : ''}
          ${w.optional && !st[w.key] ? '<button class="secondary" id="wiz-skip">Skip</button>' : ''}
          <button class="primary" id="wiz-next">${last ? 'Finish' : 'Next'}</button>
        </div>
        <div class="error" id="wiz-error" hidden></div>
        <details class="wiz-import">
          <summary class="small">Have a settings file (Export settings from another install or a backup)? Import it instead</summary>
          <div class="buttons"><label class="secondary filebtn">Import settings…<input type="file" id="wiz-file" accept="application/json,.json" hidden></label></div>
          <div id="wiz-import"></div>
        </details>`;
      $('wiz-file').onchange = (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (file) importFlow(file, $('wiz-import'), async () => {
          const now = await api('GET', 'api/setup');
          if (now.vehicle && now.charger && now.prices) return finishWizard();
          renderWizard(now);
        });
      };
      document.querySelectorAll('main > section').forEach((sec) => { sec.hidden = sec.id !== 'tab-' + w.key; });
      const go = async (delta, check) => {
        const now = await api('GET', 'api/setup');
        if (check && !now[w.key] && !w.optional) {
          $('wiz-error').textContent = `Save a ${w.label.toLowerCase()} first, then select ${last ? 'Finish' : 'Next'}.`;
          $('wiz-error').hidden = false;
          return;
        }
        if (delta > 0 && last) return finishWizard();
        wizStep = Math.max(0, Math.min(WIZ.length - 1, wizStep + delta));
        renderWizard(now);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      $('wiz-next').onclick = () => go(1, true);
      if ($('wiz-back')) $('wiz-back').onclick = () => go(-1, false);
      if ($('wiz-skip')) $('wiz-skip').onclick = () => go(1, false);
    }

    async function finishWizard() {
      await api('POST', 'api/setup', { done: true });
      wizardActive = false;
      $('wizard').hidden = true;
      $('main-nav').hidden = false;
      showTab('overview');
    }

    // ---------- Settings › Solar ----------
    function syncSolar() {
      const f = $('solar-form');
      const on = f.enabled.checked;
      f.querySelectorAll('.sol-on').forEach((el) => { el.hidden = !on; });
      f.querySelectorAll('.sol-sensor').forEach((el) => { el.hidden = f.forecast.value !== 'sensor'; });
      f.querySelectorAll('.fi-market').forEach((el) => { el.hidden = f.fi_mode.value !== 'market'; });
      f.querySelectorAll('.fi-fixed').forEach((el) => { el.hidden = f.fi_mode.value !== 'fixed'; });
      f.querySelectorAll('.sol-phase').forEach((el) => { el.hidden = !f.phase_switching.checked; });
      const byEq = !$('sol-who').hidden && f.solar_control.value === 'equalizer';
      f.querySelectorAll('.sol-app').forEach((el) => { el.hidden = byEq; });
      const eq = solarEq;
      $('sol-eq-info').innerHTML = !eq ? '' : byEq
        ? `${shape('sun', 'amber', true)} ${esc(eq.name)}: surplus charging is <strong>${eq.surplus_on ? 'on' : 'off'}</strong> now. Grid power allowed is passed on as ${tidy(Math.round((Number(f.grid_allow_w.value) || 0) / 690))} A per phase on top of the surplus. The charger stays switched on while charging on solar; the Equalizer starts and stops.`
        : eq.surplus_on ? `<span class="differ">${esc(eq.name)}: surplus charging is on in the Easee app. With the app following the surplus, they would fight: turn it off in the Easee app, or choose the Equalizer here.</span>` : '';
    }
    let solarEq = null;

    async function loadSolar() {
      const f = $('solar-form');
      if (f.contains(document.activeElement)) return;
      let r;
      try {
        r = await api('GET', 'api/solar');
      } catch (err) {
        $('solar-status').innerHTML = `<div class="card error">${esc(err.message)}</div>`;
        return;
      }
      const c = r.settings;
      solarEq = r.equalizer || null;
      $('sol-who').hidden = !solarEq && c.solar_control !== 'equalizer';
      f.solar_control.value = c.solar_control === 'equalizer' ? 'equalizer' : 'app';
      f.enabled.checked = !!c.enabled;
      f.forecast.value = c.forecast;
      f.forecast_entity.innerHTML = '<option value="">— choose —</option>' + r.forecast_sensors.map((x) => `<option value="${esc(x.entity_id)}" ${x.entity_id === c.forecast_entity ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
      f.forecast_factor.value = c.forecast_factor;
      f.house_base_w.value = c.house_base_w;
      f.fi_mode.value = c.feed_in.mode;
      f.fi_fee.value = c.feed_in.fee;
      f.fi_vat.value = c.feed_in.vat_percent;
      f.fi_fixed.value = c.feed_in.fixed;
      f.max_soc.value = c.max_soc;
      f.grid_allow_w.value = c.grid_allow_w;
      f.start_delay_min.value = c.start_delay_min;
      f.stop_delay_min.value = c.stop_delay_min;
      f.grid_sign.value = c.grid_sign;
      f.current_control.checked = c.current_control !== false;
      f.phase_switching.checked = !!c.phase_switching;
      f.phase_method_id.innerHTML = r.phase_methods.length
        ? r.phase_methods.map((m) => `<option value="${esc(m.id)}" ${m.id === c.phase_method_id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')
        : '<option value="">Your charger cannot switch phases from Home Assistant</option>';
      f.pv_entity.innerHTML = '<option value="">— none —</option>' + r.pv_sensors.map((x) => `<option value="${esc(x.entity_id)}" ${x.entity_id === c.pv_entity ? 'selected' : ''}>${esc(x.name)}${x.brand ? ` (${esc(x.brand)})` : ''}${x.power_w != null ? ` – ${tidy(x.power_w)} W` : ''}</option>`).join('');
      const fc = r.forecast || {};
      $('solar-fc-info').innerHTML = fc.error
        ? `<span class="differ">${esc(fc.error)}</span>`
        : fc.hours
          ? `Forecast: <strong>${tidy(fc.today_kwh)} kWh</strong> today, <strong>${tidy(fc.tomorrow_kwh)} kWh</strong> tomorrow (${fc.source === 'energy' ? `${fc.entries} forecast${fc.entries === 1 ? '' : 's'} in the Energy dashboard` : 'sensor'}). "Count on" 0.8 means the plan counts on 80 % of it.`
          : (r.energy.forecast_entries.length ? 'The Energy dashboard has a forecast, but it gives no hours yet.' : '<span class="differ">No solar forecast in the Energy dashboard.</span> Add Forecast.Solar (free, no account), Solcast or Open-Meteo Solar Forecast, and choose it under Settings → Dashboards → Energy → Solar panels → Solar production forecast.');
      $('solar-fi-note').innerHTML = r.price_type === 'all_in' && c.feed_in.mode === 'market'
        ? '<span class="differ">Your price source gives all-in prices, so the market price is not known: the fixed amount is used.</span>'
        : 'Example: market price 0.08, feed-in costs 0.02 → a kWh of own solar power is worth 0.06. Negative prices count too.';
      $('solar-grid-now').innerHTML = r.grid
        ? `${esc(r.grid.name)} now: ${r.grid.net_w == null ? 'not readable' : `${tidy(r.grid.net_w)} W, so you are ${r.grid.net_w < 0 ? '<strong>exporting</strong>' : '<strong>importing</strong>'}`}. Check that this matches what you see.`
        : '<span class="differ">No grid meter: set it up in Settings › Grid first. The app sees the surplus there.</span>';
      $('solar-current-note').innerHTML = r.current_method
        ? `Through ${esc(r.current_method.label)} (Settings › Charger). The app sets the current back to the maximum when it charges at full power again.`
        : '<span class="differ">Your charger has no way to set the current from Home Assistant. Solar charging then only starts when the surplus covers the full charging power.</span>';
      $('solar-phase-note').textContent = r.phase_methods.length
        ? 'Below 6 A on three phases (about 4.1 kW) the charger switches to one phase (from about 1.4 kW), and back when there is enough sun. At most every 10 minutes.'
        : 'Phase switching is possible with Easee, go-e and Peblar, when their integration offers it.';
      const n = r.now;
      $('solar-status').innerHTML = c.enabled ? `<div class="card"><h2>${shape('sun', 'amber', true)} Solar now</h2>
          <p class="small">Mode on Home: <strong>${esc({ plan: 'Price plan', plan_solar: 'Plan + solar', solar: 'Solar only' }[r.mode])}</strong>${r.pv_now_w != null ? ` · solar power ${tidy(r.pv_now_w)} W` : ''}${n && Number.isFinite(n.available_w) ? ` · available for the car ${tidy(Math.max(0, n.available_w))} W` : ''}</p>
          ${n && n.reason ? `<p class="muted small">${esc(n.reason)}</p>` : ''}</div>` : '';
      syncSolar();
    }

    $('settings-export').onclick = async () => {
      const box = $('settings-import');
      try {
        const d = await api('GET', 'api/settings/export');
        const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `smart-charging-planner-settings-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        box.innerHTML = '<p class="small"><span class="ok">Exported.</span> Keep the file somewhere safe; it contains the names of your entities and devices.</p>';
      } catch (err) {
        box.innerHTML = `<p class="small differ">${esc(err.message)}</p>`;
      }
    };
    $('settings-file').onchange = (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (file) importFlow(file, $('settings-import'), () => {
        $('settings-import').innerHTML = '<p class="small"><span class="ok">Settings imported.</span> Check Settings › Overview to see that everything is set up.</p>';
      });
    };
    // Import: preview first, then replace after "Replace my settings".
    async function importFlow(file, box, done) {
      let data;
      try {
        data = JSON.parse(await file.text());
      } catch {
        box.innerHTML = '<p class="small differ">This file is not readable (no JSON).</p>';
        return;
      }
      try {
        const r = await api('POST', 'api/settings/import/preview', data);
        const sm = r.summary;
        const row = (k, val) => `<div class="row"><span class="label">${k}</span><span>${val}</span></div>`;
        box.innerHTML = `
          <div class="note" style="margin-top:12px">
            <p class="small"><strong>Replace all settings with this file?</strong> From version ${esc(sm.from_version || '?')}${sm.exported_at ? `, exported ${esc(dayHm(Date.parse(sm.exported_at)))}` : ''}.</p>
            ${row('Car', esc(sm.vehicle || '–'))}${row('Charger', esc(sm.charger || '–'))}${row('Prices', esc(sm.prices || '–'))}${row('Solar', sm.solar ? 'on' : 'off')}${row('Home battery', sm.battery ? 'on' : 'off')}
            ${sm.notes.length ? `<ul class="small differ">${sm.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p class="small ok">Everything in the file was found in this Home Assistant.</p>'}
            <div class="buttons"><button class="primary" id="settings-import-go">Replace my settings</button><button class="secondary" id="settings-import-cancel">Cancel</button></div>
          </div>`;
        $('settings-import-cancel').onclick = () => { box.innerHTML = ''; };
        $('settings-import-go').onclick = async () => {
          $('settings-import-go').disabled = true;
          try {
            await api('POST', 'api/settings/import', data);
            done();
          } catch (err) {
            box.innerHTML = `<p class="small differ">${esc(err.message)}</p>`;
          }
        };
      } catch (err) {
        box.innerHTML = `<p class="small differ">${esc(err.message)}</p>`;
      }
    }
    $('diag-download').onclick = async () => {
      const out = $('diag-result');
      out.textContent = 'Collecting…';
      try {
        const d = await api('GET', 'api/diagnostics');
        const text = JSON.stringify(d, null, 2);
        out.innerHTML = '<p>Review the technical data below before sharing it. This public report uses anonymous identifiers and omits free text and raw logs. Values and timestamps can still reveal usage patterns.</p><details open><summary>Public report preview</summary><pre class="diagnostics-preview"></pre></details><button class="secondary" id="diag-save">Download reviewed report</button>';
        out.querySelector('pre').textContent = text;
        $('diag-save').onclick = () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
          a.download = `smart-charging-planner-diagnostics-${d.app_version}-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        };
      } catch (err) { out.textContent = err.message; }
    };
    $('solar-form').addEventListener('change', syncSolar);
    document.querySelectorAll('#battery-test-buttons [data-bat]').forEach((b) => {
      b.onclick = async () => {
        const out = $('battery-test-result');
        out.innerHTML = '<p class="muted small">Sending…</p>';
        try {
          const r = await api('POST', 'api/battery/test', { action: b.dataset.bat });
          out.innerHTML = `<p class="small"><span class="ok">Sent: ${esc(r.action)}</span><br><span class="src">${r.sent.map(esc).join('<br>')}</span></p>`;
        } catch (err) {
          out.innerHTML = `<p class="small differ">${esc(err.message)}</p>`;
        }
      };
    });
    $('solar-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const err = f.querySelector('.form-error');
      const btn = f.querySelector('button[type=submit]');
      err.hidden = true;
      try {
        await api('POST', 'api/solar', {
          enabled: f.enabled.checked, forecast: f.forecast.value, forecast_entity: f.forecast_entity.value,
          forecast_factor: f.forecast_factor.value, house_base_w: f.house_base_w.value, pv_entity: f.pv_entity.value,
          grid_sign: f.grid_sign.value, start_delay_min: f.start_delay_min.value, stop_delay_min: f.stop_delay_min.value,
          grid_allow_w: f.grid_allow_w.value, max_soc: f.max_soc.value, current_control: f.current_control.checked,
          phase_switching: f.phase_switching.checked, phase_method_id: f.phase_method_id.value,
          feed_in: { mode: f.fi_mode.value, fee: f.fi_fee.value, fixed: f.fi_fixed.value, vat_percent: f.fi_vat.value },
          solar_control: $('sol-who').hidden ? 'app' : f.solar_control.value,
        });
        document.activeElement.blur();
        await loadSolar();
        btn.textContent = 'Saved ✓';
        setTimeout(() => { btn.textContent = 'Save solar settings'; }, 2000);
      } catch (x) {
        err.textContent = x.message;
        err.hidden = false;
      }
    });

    // ---------- Settings › Battery ----------
    const ACTION_TEXT = { auto: 'normal (own mode)', charge: 'charge from the grid', discharge: 'discharge', hold: 'hold (save)', no_discharge: 'no discharging' };
    let batteryData = null;

    function syncBattery() {
      const f = $('battery-form');
      f.querySelectorAll('.bat-on').forEach((el) => { el.hidden = !f.enabled.checked; });
      const c = batteryData && batteryData.candidates.find((x) => x.soc_entity === f.battery.value);
      $('battery-detail').innerHTML = c ? `
        <p class="small">${shape('battery', 'teal', true)} <strong>${esc(c.brand)}</strong> · ${esc(c.integration)} · now ${c.soc != null ? `${tidy(c.soc)} %` : '–'}${c.power_kw != null ? ` · ${c.power_kw >= 0 ? 'charging' : 'discharging'} ${tidy(Math.abs(c.power_kw))} kW` : ''}${c.capacity_kwh ? ` · ${tidy(c.capacity_kwh)} kWh` : ''}</p>
        <p class="small">${c.control.supported.length ? `The app can: ${c.control.supported.map((a) => esc(ACTION_TEXT[a] || a)).join(', ')}.` : '<span class="differ">The app can only read this battery; the plan is advice.</span>'} ${c.control.note ? `<span class="muted">${esc(c.control.note)}</span>` : ''}</p>
        ${c.sign_verified ? '' : '<p class="muted small">The sign of the power sensor is not documented in the integration; check below that charging shows as charging.</p>'}` : '';
      const range = f.ev_discharge.value === 'range';
      $('bat-ev-range').hidden = !range;
      if (range) $('bat-ev-bar').innerHTML = levelBarHtml(Number(f.min_pct.value), Number(f.ev_to_pct.value), Number(f.ev_from_pct.value), Number(f.max_pct.value), c && c.soc);
      const warn = $('bat-ev-warn');
      const cannot = c && c.control.supported.length && !c.control.protects_car && f.ev_discharge.value !== 'always';
      warn.hidden = !cannot;
      warn.textContent = cannot ? `${c.brand} cannot be told to stop discharging from Home Assistant, so while the car charges the battery may still discharge into it.` : '';
    }

    // The battery levels as one bar: never below / kept for the house / for
    // the car once started / starts charging the car; with the level now.
    function levelBarHtml(minP, toP, fromP, maxP, socNow) {
      const ok = [minP, toP, fromP, maxP].every(Number.isFinite) && minP <= toP && toP < fromP && fromP <= maxP;
      if (!ok) return '<p class="small differ">The levels do not fit: never below ≤ stop &lt; start ≤ never above.</p>';
      const seg = (cls, a, b) => (b > a ? `<span class="${cls}" style="width:${b - a}%"></span>` : '');
      const mark = (p, text, below) => `<span class="levelmark${below ? ' below' : ''}" style="left:${Math.min(97, Math.max(3, p))}%">${text}</span>`;
      return `
        <div class="levelwrap">
          ${mark(toP, `stop ${toP}%`)}${mark(fromP, `start ${fromP}%`)}
          ${Number.isFinite(socNow) ? mark(socNow, `now ${Math.round(socNow)}%`, true) : ''}
          <div class="levelbar">${seg('lv-off', 0, minP)}${seg('lv-house', minP, toP)}${seg('lv-car', toP, fromP)}${seg('lv-start', fromP, 100)}</div>
        </div>
        <div class="levellegend">
          <span><i style="background:color-mix(in srgb, var(--c-grey) 35%, transparent)"></i>never used (below ${minP}%)</span>
          <span><i style="background:color-mix(in srgb, var(--c-amber) 55%, transparent)"></i>only for the house</span>
          <span><i style="background:color-mix(in srgb, var(--c-teal) 45%, transparent)"></i>for the car, once started</span>
          <span><i style="background:color-mix(in srgb, var(--c-teal) 85%, transparent)"></i>starts charging the car</span>
        </div>
        <p class="muted small">While the car charges, the battery helps from ${fromP}% until it is at ${toP}%. It starts again only when it is back at ${fromP}%.</p>`;
    }

    async function loadBattery() {
      const f = $('battery-form');
      if (f.contains(document.activeElement)) return;
      let r;
      try {
        r = await api('GET', 'api/battery');
      } catch (err) {
        $('battery-status').innerHTML = `<div class="card error">${esc(err.message)}</div>`;
        return;
      }
      batteryData = r;
      const c = r.settings;
      f.battery.innerHTML = '<option value="">— no home battery —</option>' + r.candidates.map((x) => `<option value="${esc(x.soc_entity)}" data-platform="${esc(x.platform)}" ${x.soc_entity === c.soc_entity ? 'selected' : ''}>${esc(x.name)} (${esc(x.brand)})</option>`).join('');
      if (!c.soc_entity && r.candidates[0]) f.battery.value = r.candidates[0].soc_entity;
      f.enabled.checked = !!c.enabled;
      for (const k of ['capacity_kwh', 'efficiency', 'charge_kw', 'discharge_kw', 'min_pct', 'max_pct', 'wear']) f[k].value = c[k];
      f.phases.value = String(c.phases === 1 ? 1 : 3);
      f.phase.value = c.phase || '';
      if (!c.soc_entity) {
        const cand = r.candidates.find((x) => x.soc_entity === f.battery.value);
        if (cand && cand.capacity_kwh) f.capacity_kwh.value = tidy(cand.capacity_kwh);
        if (cand) f.power_sign.value = cand.power_sign === 'discharge_positive' ? 'discharge_positive' : 'charge_positive';
      } else f.power_sign.value = c.power_sign;
      f.arbitrage.checked = c.arbitrage !== false;
      f.ev_discharge.value = c.ev_discharge;
      f.ev_from_pct.value = c.ev_from_pct ?? 80;
      f.ev_to_pct.value = c.ev_to_pct ?? 40;
      f.solar_priority.value = c.solar_priority;
      $('battery-brands').innerHTML = r.brands.map((b) => `${b.read_only ? shape('alert', 'grey', true) : shape('check', 'green', true)} ${esc(b.name)} <span class="muted">(${esc(b.integration)}${b.read_only ? ', read only' : ''})</span>`).join('<br>');
      const allowed = r.control_allowed && r.battery_control_allowed;
      $('battery-status').innerHTML = c.enabled && r.now ? `<div class="card"><h2>${shape('battery', 'teal', true)} Battery now</h2>
          <p class="small">${r.now.soc != null ? `${tidy(r.now.soc)} %` : 'level unknown'}${r.now.power_kw != null ? ` · ${r.now.power_kw >= 0 ? 'charging' : 'discharging'} ${tidy(Math.abs(r.now.power_kw))} kW` : ''} · stored solar power about ${tidy(r.ledger.solar_kwh)} kWh</p>
          <p class="muted small">${allowed && !(r.status && r.status.blocked) ? 'Battery control is enabled; current limits and available stop controls are checked before commands.' : 'Advice only: turn on Allow control and Allow home battery control in Home Assistant › Apps › Smart Charging Planner › Configuration to let the app steer the battery.'}</p></div>` : '';
      if (r.status && r.status.error) $('battery-status').innerHTML += `<div class="card error">${esc(r.status.error)}</div>`;
      if (r.recovery && r.recovery.legacy) {
        $('battery-status').innerHTML += '<div class="card"><h2>Older battery recovery record</h2><p>The previous version did not save the original settings. Turn battery planning off, restore the settings in Home Assistant, then confirm below. This button only clears the old record.</p><button class="secondary" id="battery-recovery-confirm">Confirm I restored the settings</button><p id="battery-recovery-result" class="small"></p></div>';
        $('battery-recovery-confirm').onclick = async () => {
          try { await api('POST', 'api/battery/recovery', { action: 'confirm_manual_restore' }); await loadBattery(); }
          catch (err) { $('battery-recovery-result').textContent = err.message; }
        };
      }
      syncBattery();
    }

    $('battery-form').addEventListener('change', syncBattery);
    $('battery-form').addEventListener('input', (e) => { if (['ev_from_pct', 'ev_to_pct', 'min_pct', 'max_pct'].includes(e.target.name)) syncBattery(); });
    $('battery-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const err = f.querySelector('.form-error');
      const btn = f.querySelector('button[type=submit]');
      err.hidden = true;
      const opt = f.battery.selectedOptions[0];
      try {
        await api('POST', 'api/battery', {
          soc_entity: f.battery.value, platform: opt ? opt.dataset.platform : undefined,
          enabled: f.enabled.checked, capacity_kwh: f.capacity_kwh.value, efficiency: f.efficiency.value,
          charge_kw: f.charge_kw.value, discharge_kw: f.discharge_kw.value, min_pct: f.min_pct.value, max_pct: f.max_pct.value,
          wear: f.wear.value, power_sign: f.power_sign.value, arbitrage: f.arbitrage.checked,
          phases: f.phases.value, phase: f.phase.value,
          ev_discharge: f.ev_discharge.value, solar_priority: f.solar_priority.value,
          ev_from_pct: f.ev_from_pct.value, ev_to_pct: f.ev_to_pct.value,
        });
        document.activeElement.blur();
        await loadBattery();
        btn.textContent = 'Saved ✓';
        setTimeout(() => { btn.textContent = 'Save battery settings'; }, 2000);
      } catch (x) {
        err.textContent = x.message;
        err.hidden = false;
      }
    });

    // Home: may the battery charge the car?
    function EV_TEXT(b) {
      switch (b.ev_discharge) {
        case 'always': return 'The battery may charge the car.';
        case 'solar_only': return 'The battery charges the car only with stored solar power.';
        case 'range': return `The battery charges the car from ${b.ev_from_pct}% down to ${b.ev_to_pct}%${b.ev_range_active ? ' (allowed now)' : ''}.`;
        default: return 'The battery does not charge the car.';
      }
    }

    // Home: the battery plan as periods.
    function batteryHtml(d) {
      const b = d.battery;
      if (!b) return '';
      if (b.error) return `<div class="card"><h2>${shape('battery', 'teal', true)} Home battery</h2><div class="error">${esc(b.error)}</div></div>`;
      const now = d.battery_now;
      const periods = [];
      for (const a of b.actions || []) {
        const last = periods[periods.length - 1];
        if (last && last.action === a.action && Math.abs(last.end - a.start) < 1000) { last.end = a.end; last.soc = a.soc_pct; }
        else periods.push({ start: a.start, end: a.end, action: a.action, soc: a.soc_pct });
      }
      const shown = periods.filter((x) => x.action !== 'auto').slice(0, 6);
      return `
        <div class="card">
          <h2>${shape('battery', 'teal', true)} Home battery</h2>
          <p class="small">${esc(b.name || '')}: <strong>${b.soc != null ? `${tidy(b.soc)} %` : '–'}</strong>${b.power_kw != null ? ` · ${b.power_kw >= 0 ? 'charging' : 'discharging'} ${tidy(Math.abs(b.power_kw))} kW` : ''}${now ? ` · now: <strong>${esc(ACTION_TEXT[now.action] || now.action)}</strong> <span class="muted">(${esc(now.reason)})</span>` : ''}</p>
          ${now && now.error ? `<p class="error">${esc(now.error)}</p>` : ''}
          <p class="muted small">App-level checks depend on fresh data and device response. Configure the battery's native safety limits too.</p>
          ${shown.length ? `<table class="periods"><tr><th>When</th><th>Battery</th><th class="n">Level after</th></tr>
            ${shown.map((x) => `<tr><td>${esc(dayHm(x.start))}–${esc(hm(x.end))}</td><td>${esc(ACTION_TEXT[x.action] || x.action)}</td><td class="n">${tidy(x.soc)} %</td></tr>`).join('')}</table>
            <p class="muted small">Other times: normal (its own mode, covering the house and taking the sun).</p>` : '<p class="muted small">The battery stays in its own mode: nothing to gain by steering it with the known prices.</p>'}
          ${b.saving > 0.005 ? `<p class="small">Expected saving compared with leaving it alone: <strong>${money(b.saving)}</strong>.</p>` : ''}
          <p class="muted small">${shape('car', b.ev_discharge === 'never' ? 'grey' : 'teal', true)} ${esc(EV_TEXT(b))}</p>
          ${b.control_allowed ? '' : `<p class="muted small">${b.control.supported.length ? 'Advice only: the app steers the battery once Allow home battery control is on.' : esc(b.control.note || 'This battery can only be read.')}</p>`}
        </div>`;
    }

    // ---------- Settings › Overview: is everything set up well? ----------
    async function loadChecklist() {
      const box = $('setup-body');
      try {
        const r = await api('GET', 'api/checklist');
        const look = { ok: ['check', 'green'], warn: ['alert', 'orange'], missing: ['alert', 'red'], optional: ['check', 'grey'] };
        const stateLabel = { ok: 'Ready', warn: 'Check', missing: 'Required', optional: 'Optional' };
        const tile = (i) => {
          const tag = i.page ? 'a' : 'div';
          const attrs = i.page ? ` href="#" data-goto="${esc(i.page)}"` : '';
          return `<${tag} class="settings-tile state-${esc(i.state)}"${attrs}>
            ${shape(...look[i.state], true)}
            <span class="settings-tile-copy"><strong>${esc(i.title)}</strong><small>${esc(i.detail)}</small></span>
            <span class="settings-state">${esc(stateLabel[i.state] || i.state)}</span>
          </${tag}>`;
        };
        const todo = r.items.filter((i) => i.state === 'missing' || i.state === 'warn');
        const complete = r.ready && !todo.length;
        box.innerHTML = `
          <div class="card settings-hero ${complete ? 'is-ready' : r.ready ? 'has-warnings' : 'needs-work'}">
            <div class="entity">
              ${shape(complete ? 'check' : 'alert', complete ? 'green' : r.ready ? 'orange' : 'red')}
              <div class="txt">
                <span class="page-eyebrow">SETUP STATUS</span>
                <div class="headline">${r.ready ? (todo.length ? 'Ready, with a few points' : 'Everything is set up') : 'Not ready yet'}</div>
                <div class="secondary">Open a tile to view or adjust that part. Daily choices stay on Home; departures live under Plan.</div>
              </div>
              <span class="settings-count">${todo.length ? `${todo.length} to check` : 'All clear'}</span>
            </div>
          </div>
          <div class="settings-grid">${r.items.map(tile).join('')}</div>
          ${lastPlan && lastPlan.planning ? (() => { const d = lastPlan; return `
          <div class="card settings-note-card">
            <h2>${shape('control', 'grey', true)} Planning settings in Home Assistant</h2>
            <p class="muted small">Charging loss margin ${esc(d.planning.loss_percent)} % · ${d.planning.continuous !== false ? `one continuous period, unless splitting saves at least ${money(d.planning.min_split_saving)}` : 'split charging allowed'} · house load ${d.planning.use_house_load !== false ? 'on' : 'off'} · Allow control ${d.control_allowed ? 'on' : 'off'}.</p>
            <p class="muted small">These options and the safety switches are managed in Home Assistant: Settings → Apps → Smart Charging Planner → Configuration.</p>
          </div>`; })() : ''}`;
      } catch (err) {
        box.innerHTML = `<div class="card error">${esc(err.message)}</div>`;
      }
    }

    // ---------- Notifications: recipients ----------
    let notifyMeta = { categories: [], messages: [], choices: [], cars: [] };
    function recipientCard(r = {}) {
      const { categories, messages, choices, cars } = notifyMeta;
      const off = new Set(r.off || []);
      const el = document.createElement('div');
      el.className = 'card inner recipient';
      el.dataset.id = r.id || '';
      const known = choices.some((c) => c.id === r.service);
      const opts = '<option value="">— choose —</option>' + choices.map((c) => `<option value="${esc(c.id)}"${c.id === r.service ? ' selected' : ''}>${esc(c.id)}</option>`).join('')
        + (r.service && !known ? `<option value="${esc(r.service)}" selected>${esc(r.service)} (not found in Home Assistant)</option>` : '');
      const carsHtml = cars.length > 1 ? `<div class="field"><label>For which cars</label><div class="days">${cars.map((c) => `<label><input type="checkbox" name="car" value="${esc(c.id)}"${!Array.isArray(r.cars) || r.cars.includes(c.id) ? ' checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></div>` : '';
      const groups = categories.map((cat) => {
        const list = messages.filter((m) => m.category === cat.id);
        const on = list.filter((m) => !off.has(m.id)).length;
        return `<details class="ncat" data-cat="${esc(cat.id)}">
          <summary><label class="check" onclick="event.stopPropagation()"><input type="checkbox" class="cat-toggle"${on === list.length ? ' checked' : ''}> <strong>${esc(cat.name)}</strong></label> <span class="muted small cat-count">${on} of ${list.length}</span></summary>
          <p class="muted small">${esc(cat.text)}</p>
          ${list.map((m) => `<label class="check"><input type="checkbox" name="msg" value="${esc(m.id)}"${off.has(m.id) ? '' : ' checked'}> ${esc(m.name)}</label>`).join('')}
        </details>`;
      }).join('');
      const last = r.last ? `<div class="src">Last: ${esc(dayHm(r.last.at))} · ${esc(r.last.title)}${r.last.sent ? '' : ` <span class="differ">not sent: ${esc(r.last.error || '')}</span>`}</div>` : '';
      el.innerHTML = `<div class="two">
          <div class="field"><label>Name</label><input name="name" maxlength="40" placeholder="e.g. Alex's phone" value="${esc(r.name || '')}"></div>
          <div class="field"><label>Notify action</label><select name="service">${opts}</select></div>
        </div>
        ${carsHtml}
        <div class="field"><label>Messages</label>${groups}</div>
        ${last}
        <div class="buttons"><button class="secondary" type="button" data-act="test">Send test</button><button class="secondary" type="button" data-act="remove">Remove</button></div>
        <div class="rec-result"></div>`;
      const sync = (d) => {
        const boxes = [...d.querySelectorAll('input[name=msg]')];
        const n = boxes.filter((b) => b.checked).length;
        const t = d.querySelector('.cat-toggle');
        t.checked = n === boxes.length;
        t.indeterminate = n > 0 && n < boxes.length;
        d.querySelector('.cat-count').textContent = `${n} of ${boxes.length}`;
      };
      el.querySelectorAll('details.ncat').forEach((d) => {
        sync(d);
        d.querySelector('.cat-toggle').addEventListener('change', (e) => {
          d.querySelectorAll('input[name=msg]').forEach((b) => { b.checked = e.target.checked; });
          sync(d);
        });
        d.querySelectorAll('input[name=msg]').forEach((b) => b.addEventListener('change', () => sync(d)));
      });
      el.querySelector('[data-act=remove]').onclick = () => el.remove();
      el.querySelector('[data-act=test]').onclick = async () => {
        const out = el.querySelector('.rec-result');
        if (!el.dataset.id) { out.innerHTML = '<div class="note">Save first, then send a test.</div>'; return; }
        try {
          await api('POST', 'api/notify/test', { recipient_id: el.dataset.id });
          out.innerHTML = '<div class="note">Sent. Check the phone.</div>';
        } catch (err) {
          out.innerHTML = `<div class="error">${esc(err.message)}</div>`;
        }
      };
      $('notify-list').appendChild(el);
      return el;
    }
    function readRecipients() {
      return [...document.querySelectorAll('#notify-list .recipient')].map((el) => {
        const carBoxes = [...el.querySelectorAll('input[name=car]')];
        return {
          id: el.dataset.id || null,
          name: el.querySelector('[name=name]').value,
          service: el.querySelector('[name=service]').value,
          cars: carBoxes.length && carBoxes.some((b) => !b.checked) ? carBoxes.filter((b) => b.checked).map((b) => b.value) : null,
          off: [...el.querySelectorAll('input[name=msg]')].filter((b) => !b.checked).map((b) => b.value),
        };
      });
    }
    async function loadNotifyStatus() {
      try {
        const [n, v] = await Promise.all([api('GET', 'api/notify'), api('GET', 'api/vehicles').catch(() => ({ vehicles: [] }))]);
        const tm = dayHm; // in Home Assistant's time zone, like the rest of the page
        notifyMeta = { categories: n.categories || [], messages: n.messages || [], choices: n.choices || [], cars: (v.multi_car ? v.vehicles : []).map((x) => ({ id: x.id, name: x.name })) };
        $('notify-list').innerHTML = '';
        (n.recipients || []).forEach((r) => recipientCard(r));
        $('notify-state').innerHTML = (n.recipients || []).length ? ''
          : (notifyMeta.choices.length ? 'No recipients yet: add one, for example your phone (notify.mobile_app_…).' : '<span class="differ">No notify actions found in Home Assistant. Install the Home Assistant app on your phone to get notify.mobile_app_….</span>');
        const l = n.last_notification;
        $('notify-last').innerHTML = l ? `${esc(tm(l.at))} · ${esc(l.title)}${l.to ? ` → ${esc(l.to.join(', '))}` : ''}${l.sent ? '' : ` <span class="differ">not sent: ${esc(l.error || '')}</span>`}<div class="src">${esc(l.message)}</div>` : '<span class="muted">none yet</span>';
        const p = n.last_publish;
        $('sensors-state').innerHTML = n.publish_sensors
          ? `<span class="ok">On</span>${p ? `<div class="src">${p.error ? `<span class="differ">${esc(p.error)}</span>` : `last update ${esc(tm(p.at))}`}</div>` : ''}<div class="src">sensor.smart_charging_status, _next_start, _next_end, _planned_energy, _planned_cost, _saving, _departure, binary_sensor.smart_charging_charge_now</div>`
          : 'Off';
      } catch {
        // status card stays as it is
      }
    }

    $('notify-add').addEventListener('click', () => {
      const el = recipientCard({ name: '', service: '', cars: null, off: [] });
      el.querySelector('[name=name]').focus();
    });
    $('notify-save').addEventListener('click', async () => {
      const btn = $('notify-save');
      const out = $('notify-test-result');
      btn.disabled = true;
      btn.textContent = 'Saving…';
      try {
        await api('POST', 'api/notify', { recipients: readRecipients() });
        out.innerHTML = '<div class="note">Saved. Use "Send test" on a recipient to check it.</div>';
        loadNotifyStatus();
      } catch (err) {
        out.innerHTML = `<div class="error">${esc(err.message)}</div>`;
      }
      btn.textContent = 'Save';
      btn.disabled = false;
    });


    $('wizard-again').addEventListener('click', async () => {
      await api('POST', 'api/setup', { done: false });
      wizStep = 0;
      checkWizard();
    });

    // ---------- Tabs ----------
    // Use: Home, Planning, History. Set up once: Settings.
    const SETTINGS_SUBS = ['setup', 'vehicle', 'charger', 'grid', 'prices', 'solar', 'battery', 'ctlset', 'status', 'diag'];
    const HISTORY_SUBS = ['savings', 'log', 'trips'];
    let settingsSub = 'setup';
    let historySub = 'savings';

    // Show a tab. Sub pages can be named directly ('charger', 'log').
    const PAGE_META = {
      departures: ['PLAN', 'Plan departures', 'Choose when the car must be ready and which battery level you need.', 'departures', 'blue'],
      savings: ['ACTIVITY', 'Savings', 'See what smart charging changed compared with charging immediately.', 'savings', 'green'],
      log: ['ACTIVITY', 'Charging activity', 'Follow decisions, charger commands and conflicts in one place.', 'log', 'blue'],
      trips: ['ACTIVITY', 'Trips', 'The real use of every drive, and what the cold does to it.', 'car', 'teal'],
      setup: ['SETTINGS', 'Settings overview', 'Check the complete setup and jump straight to anything that needs attention.', 'settings', 'blue'],
      vehicle: ['SETTINGS', 'Vehicle', 'Choose the battery and connection data the plan should use.', 'car', 'green'],
      charger: ['SETTINGS', 'Charger', 'Connect the charger and verify how it can be controlled.', 'charger', 'blue'],
      grid: ['SETTINGS', 'Grid', 'Set the grid meter and the electrical limits the plan must respect.', 'grid', 'orange'],
      prices: ['SETTINGS', 'Prices', 'Configure real electricity prices and an optional multi-day forecast.', 'prices', 'green'],
      solar: ['SETTINGS', 'Solar', 'Plan with solar production and control charging on live surplus.', 'sun', 'amber'],
      battery: ['SETTINGS', 'Home battery', 'Balance the car, home battery, solar energy and electricity prices.', 'battery', 'teal'],
      ctlset: ['SETTINGS', 'Charging rules', 'Fine-tune safety, timing and the way the app controls charging.', 'control', 'green'],
      status: ['SETTINGS', 'Notifications', 'Choose where updates are sent and inspect published sensors.', 'status', 'blue'],
      diag: ['SETTINGS', 'Diagnostics', 'Check the connection, test control and export troubleshooting data.', 'alert', 'grey'],
    };

    function ensurePageHeading(name) {
      const section = $('tab-' + name);
      const meta = PAGE_META[name];
      if (!section || !meta) return;
      section.classList.add('app-page', 'page-' + name);
      if (section.querySelector(':scope > .page-heading')) return;
      section.insertAdjacentHTML('afterbegin', `
        <header class="page-heading">
          ${shape(meta[3], meta[4])}
          <div>
            <span class="page-eyebrow">${esc(meta[0])}</span>
            <h2>${esc(meta[1])}</h2>
            <p>${esc(meta[2])}</p>
          </div>
        </header>`);
    }

    let currentShow = 'overview';
    function showTab(name) {
      if (name === 'control') name = 'ctlset';
      let main = name;
      let sub = null;
      if (SETTINGS_SUBS.includes(name)) { main = 'settings'; sub = name; settingsSub = name; }
      else if (HISTORY_SUBS.includes(name)) { main = 'history'; sub = name; historySub = name; }
      else if (name === 'settings') sub = settingsSub;
      else if (name === 'history') sub = historySub;
      document.querySelectorAll('#main-nav .tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === main));
      $('settings-nav').hidden = main !== 'settings' || wizardActive;
      $('history-nav').hidden = main !== 'history';
      document.querySelectorAll('#settings-nav .subtab, #history-nav .subtab').forEach((b) => b.classList.toggle('active', b.dataset.sub === sub));
      // The settings search (#68): on Plan and on every Settings page.
      $('settings-search').hidden = !(main === 'settings' || main === 'departures') || wizardActive;
      closeSearch();
      const show = sub || main;
      currentShow = show;
      ensurePageHeading(show);
      document.querySelectorAll('main > section').forEach((s) => { s.hidden = s.id !== 'tab-' + show; });
      if (show === 'status') loadNotifyStatus();
      if (show === 'diag') { loadStatus(); loadControl(); }
      if (show === 'setup') loadChecklist();
      if (show === 'solar') loadSolar();
      if (show === 'battery') loadBattery();
      if (show === 'overview') loadOverview();
      if (show === 'departures') loadDepartures();
      if (show === 'savings') loadSavings();
      if (show === 'trips') loadTrips();
      if (show === 'log' || show === 'ctlset' || show === 'charger') loadControl();
      [0, 250, 1000].forEach((delay) => setTimeout(() => refreshRangeValues(), delay));
    }
    // ---------- Settings search (#68) ----------
    // Finds a setting by its name or its explanation, on Plan and every
    // Settings page. A click opens the page, scrolls to the setting and
    // lights it up for a moment. The search reads the page itself, so new
    // settings are found without a list to keep up to date.
    // Dutch words find the English settings too (the app is in English).
    const SEARCH_WORDS = {
      agenda: 'calendar', afspraak: 'event', afspraken: 'events', rit: 'trip', ritten: 'trips', reis: 'trip',
      vertrek: 'departure', vertrektijd: 'departure', weekschema: 'schedule', schema: 'schedule', doel: 'target',
      laden: 'charg', opladen: 'charg', lading: 'charg', laadpaal: 'charger', lader: 'charger', laadpunt: 'charger',
      laadstroom: 'current', stroom: 'current', ampere: 'current', fase: 'phase', fases: 'phase',
      auto: 'car', wagen: 'car', voertuig: 'vehicle', accu: 'battery', batterij: 'battery', thuisbatterij: 'battery',
      percentage: 'level', niveau: 'level', minimum: 'minimum', voorverwarmen: 'precondition', voorconditioneren: 'precondition',
      verwarmen: 'precondition', koelen: 'precondition', zon: 'solar', zonne: 'solar', zonnepanelen: 'solar', overschot: 'surplus',
      prijs: 'price', prijzen: 'price', tarief: 'price', kosten: 'cost', besparing: 'saving', belasting: 'tax', btw: 'vat',
      net: 'grid', aansluiting: 'connection', zekering: 'fuse', hoofdzekering: 'fuse', meter: 'meter', verbruik: 'use',
      melding: 'notif', meldingen: 'notif', bericht: 'notif', telefoon: 'phone', locatie: 'location', plek: 'place',
      plekken: 'places', thuis: 'home', huis: 'home', werk: 'work', laadstop: 'stop', laadstops: 'stop', snelladen: 'charging stop',
      route: 'route', kou: 'cold', winter: 'cold', temperatuur: 'temperature', kilometerstand: 'odometer', afstand: 'distance',
      pauze: 'pause', pauzeren: 'pause', regels: 'rules', besturing: 'control', woord: 'word', woorden: 'words', overslaan: 'skip',
      herinnering: 'reminder', taal: 'language', diagnose: 'diagnostic', storing: 'diagnostic', logboek: 'log',
    };
    const searchNorm = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
    let searchHits = [];

    // Every setting on Plan and the Settings pages: its name, explanation,
    // card title and page.
    function searchIndex() {
      const pages = [['departures', 'Plan'], ...SETTINGS_SUBS.filter((x) => x !== 'setup').map((x) => {
        const b = document.querySelector(`#settings-nav .subtab[data-sub="${x}"]`);
        return [x, `Settings › ${b ? b.textContent.trim() : x}`];
      })];
      const out = [];
      for (const [page, pageName] of pages) {
        const sec = $('tab-' + page);
        if (!sec) continue;
        sec.querySelectorAll('label, h2').forEach((el) => {
          if (el.closest('.page-heading')) return;
          const name = el.textContent.replace(/\s+/g, ' ').trim();
          if (!name || name.length < 3) return;
          const card = el.closest('.card');
          const h2 = card && card.querySelector('h2');
          const title = h2 ? h2.textContent.replace(/\s+/g, ' ').trim() : '';
          let help = '';
          const field = el.closest('.field');
          const after = el.tagName === 'H2' ? el.nextElementSibling : (field ? field.querySelector('p.muted') : el.nextElementSibling);
          if (after && after.matches('p.muted')) help = after.textContent;
          out.push({ page, path: el.tagName === 'H2' ? pageName : `${pageName}${title ? ` › ${title}` : ''}`, name, help, kind: el.tagName === 'H2' ? 'card' : 'setting' });
        });
      }
      // The same name twice on one page (for example per car) is shown once.
      const seen = new Set();
      return out.filter((x) => { const k = `${x.page}|${x.name}`; if (seen.has(k)) return false; seen.add(k); return true; });
    }

    // Each word must be found (or its English word for a Dutch one); a hit in
    // the name counts more than one in the explanation.
    function searchFind(query) {
      const words = searchNorm(query).split(' ').filter((w) => w.length >= 2);
      if (!words.length) return [];
      const alts = words.map((w) => [w, ...Object.entries(SEARCH_WORDS).filter(([k]) => w.length >= 3 && k.startsWith(w)).map(([, v]) => v)]);
      return searchIndex().map((x) => {
        const name = searchNorm(x.name);
        const all = searchNorm(`${x.name} ${x.path} ${x.help}`);
        let score = 0;
        for (const a of alts) {
          if (a.some((w) => name.includes(w))) score += 3;
          else if (a.some((w) => all.includes(w))) score += 1;
          else return null;
        }
        return { ...x, score: score + (x.kind === 'card' ? 1 : 0) };
      }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 15);
    }

    function showSearch() {
      const box = $('search-results');
      const q = $('search-input').value;
      if (searchNorm(q).length < 2) { box.hidden = true; box.innerHTML = ''; return; }
      searchHits = searchFind(q);
      box.innerHTML = searchHits.length
        ? searchHits.map((x, i) => `<a href="#" class="search-hit" role="option" data-goto="${esc(x.page)}" data-search-hit="${i}"><strong>${esc(x.name)}</strong><span>${esc(x.path)}</span></a>`).join('')
        : '<div class="search-none">No setting found. Try another word.</div>';
      box.hidden = false;
    }
    function closeSearch() {
      if (!$('search-results')) return;
      $('search-results').hidden = true;
    }

    // After the page is open: find the setting again (the page may have been
    // drawn again), scroll to it and light it up. A setting inside a part that
    // is closed (its option is off) lights up the nearest visible part.
    function goToHit(hit) {
      setTimeout(() => {
        const sec = $('tab-' + hit.page);
        if (!sec) return;
        const el = [...sec.querySelectorAll('label, h2')].find((x) => x.textContent.replace(/\s+/g, ' ').trim() === hit.name);
        if (!el) return;
        let target = el.tagName === 'H2' ? (el.closest('.card') || el) : (el.closest('.field') || el);
        while (target && target !== sec && !target.getClientRects().length) target = target.parentElement;
        if (!target || target === sec) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('search-flash');
        void target.offsetWidth;
        target.classList.add('search-flash');
        setTimeout(() => target.classList.remove('search-flash'), 2600);
        const input = target.querySelector && target.querySelector('input:not([type=hidden]), select');
        if (input && el.tagName !== 'H2') input.focus({ preventScroll: true });
      }, 350);
    }

    $('search-input').addEventListener('input', showSearch);
    $('search-input').addEventListener('focus', showSearch);
    $('search-input').addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { $('search-input').value = ''; closeSearch(); }
      if (e.key === 'Enter') {
        e.preventDefault();
        const first = $('search-results').querySelector('[data-search-hit]');
        if (first) first.click();
      }
    });
    // A result is a data-goto link: the unsaved-changes guard asks first, the
    // link handler opens the page, and this handler scrolls to the setting.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-search-hit]');
      if (a) {
        const hit = searchHits[Number(a.dataset.searchHit)];
        closeSearch();
        if (hit) goToHit(hit);
        return;
      }
      if (!e.target.closest('#settings-search')) closeSearch();
    });

    document.querySelectorAll('#main-nav .tab').forEach((btn) => btn.addEventListener('click', () => showTab(btn.dataset.tab)));
    document.querySelectorAll('#settings-nav .subtab, #history-nav .subtab').forEach((btn) => btn.addEventListener('click', () => showTab(btn.dataset.sub)));

    // Icons on the tabs.
    const NAV_ICONS = { overview: 'overview', departures: 'departures', history: 'chart', savings: 'savings', log: 'log', trips: 'car', settings: 'settings',
      setup: 'check', vehicle: 'car', charger: 'charger', grid: 'grid', prices: 'prices', solar: 'sun', battery: 'battery', ctlset: 'control', status: 'bell', diag: 'status' };
    document.querySelectorAll('#main-nav .tab, #settings-nav .subtab, #history-nav .subtab').forEach((b) => {
      const label = b.textContent.replace('⚙', '').trim();
      b.innerHTML = `${icon(NAV_ICONS[b.dataset.tab || b.dataset.sub])}<span>${esc(label)}</span>`;
    });
    $('app-title').insertAdjacentHTML('afterbegin', shape('charger', 'blue'));
    document.querySelectorAll('h2[data-icon]').forEach((h) => h.insertAdjacentHTML('afterbegin', shape(h.dataset.icon, h.dataset.color, true)));

    // ---------- Start ----------
    // Unsaved changes: an orange bar with Save and Discard, and a question
    // before leaving a settings page with changes that are not saved yet.
    // Only the forms on the Settings pages count (not Charge now, trips, …).
    const GUARDED = SETTINGS_SUBS.filter((s) => s !== 'diag').map((s) => `tab-${s}`);
    unsavedGuard.init({
      nav: '#main-nav .tab, #settings-nav .subtab, #history-nav .subtab, #charger-bar [data-bar], [data-goto]',
      scope: (form) => { const s = form.closest('main > section'); return !!s && GUARDED.includes(s.id); },
      onDiscard: (group) => { if (group.id === 'cstops-card' && cstopsNow) showCstops(cstopsNow); },
    });
    for (const kind of Object.keys(SECTIONS)) {
      sectionShell(kind);
      loadSaved(kind);
    }
    enhanceRangeControls();
    setTimeout(() => refreshRangeValues(), 0);
    // The start/stop method is part of setting up the charger.
    $('charger-extra').appendChild($('method-card'));
    loadStatus();
    loadPrices();
    loadPlaces();
    loadCstops();
    loadChargerBar().finally(() => checkWizard().then((active) => { if (!active) loadOverview(); }));
    setInterval(() => {
      const busy = document.activeElement.form === $('boost-form') || ($('boost-check') && $('boost-check').innerHTML);
      if (!wizardActive && !$('tab-overview').hidden && !busy) loadOverview(false, true);
    }, 60000);
    setInterval(() => {
      for (const kind of Object.keys(SECTIONS)) {
        // Never reload a page with unsaved changes: that would undo them.
        const busy = $(`tab-${kind}`).contains(document.activeElement) || unsavedGuard.isDirty($(`tab-${kind}`)) || ($('control-result') && $('control-result').innerHTML && kind === 'charger');
        if ($(`${kind}-saved`).innerHTML && !busy && !$(`tab-${kind}`).hidden) loadSaved(kind);
      }
    }, 30000);
