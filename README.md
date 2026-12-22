# Smart Charging Planner

A Home Assistant app that plans EV and home battery charging around dynamic electricity prices.

> Status: public beta. With "Allow control" off (default) everything is advice and a dry run; with it on, the app starts and pauses the charger itself; the home battery also needs "Allow home battery control".

## Version 0.40.0 and compatibility

Version **0.40.0** wakes a sleeping car that takes no power and warns when it does not charge (#70). In the calendar only "doel: 80", "goal: 80" or "target: 80" makes an event a trip with Events with a target (#71), keywords count as whole words, and events without a place or with certain words can be left out (#67). Trip estimates in winter no longer count the cold twice (#73), and later days in Looking ahead start at the expected level (#72). New are the route to the next trip on your phone (#66), a search field for settings (#68), Looking ahead for 24 hours (#52) and checks on the price forecast (#27). It includes a security update of the `ws` library (#74). Version 0.39.0 added a **trip log** with the real use of every drive from the car's odometer, also from history, with use against the outside temperature; **Use more in the cold** is now on by default (#61). A trip home ("Naar huis") ends at the start of the trip plus the drive, with a Drive home row (#62). Looking ahead shows preconditioning in the whole schedule (#64) and keeps the expected battery level at Back home visible while the car is away (#65). The app follows the active Home Assistant theme for everything (#63), and on/off switches are easy to see when off (#59). Preconditioning also starts before a trip home with only "precondition: ja" (#58). With preferred operators, charging stops use only their stations (#60). Easee v2026.11.0: Equalizer actions are never offered as a charger method (#57). Version 0.38.0 added **Pause until** (a time, until unplugged, or until you resume) and **Hand back control**, which puts back what the app changed and then sends nothing until you resume (#33). The charger is turned off again when the cable is unplugged during preconditioning, and kept on for preconditioning for 15 minutes at most (#55). Home and Plan warn when a later departure drops an earlier one on the same day, and all-day events that look like a trip are listed as not used (#25). Battery care shows the part above the care level in green in the chart, with an optional saving threshold to charge it earlier (#39). Trip estimates can use more battery in the cold, with the temperature from a weather forecast, learned per car (#56). Version 0.36.0 no longer assumes an unplugged car is at home: it uses the car location, a person or the calendar (#46). Chargers and the home battery share the connection per phase (L1, L2, L3), with a fresh-reading check and step-by-step changes (#29). Charging stops work in all of Europe, across borders and with more stops on a long trip (#40), as late as possible at the best station (#50); addresses abroad are found (#49) and the country and operator lists are easier to use (#48). An optional route map shows the route and the stops, with zoom and drag (#47, #54). What you open on Home stays open across the reload every minute (#51). A compatibility overview and a beta test report form are new (#28). Version 0.35.0 added charging-stop suggestions in the Netherlands and Belgium (#37, #41, #42), preconditioning before a departure (#44, #45), a small Battery Care refill after a short trip (#43), an explicit choice of what is sent to look up trip distances (#31) and an explicit forecast price basis (#26). Version 0.34.0 added a 7-, 14- or 30-day look-ahead (#4), choosing the Tibber home or Nord Pool area (#16), the HACS Nord Pool integration (#17) and kept Charge now first when chargers share the connection (#35). Version 0.33.0 repaired clock-change price input, zero/low current limits, charger command ordering, restart recovery and stale-car estimates. It also rejects missing prices instead of treating them as free energy. Connection sharing now pauses the first charger when it cannot fit and respects the configured grid sign. Partial price warnings are shown separately from source failures. The battery bar follows the actual SoC from red to green, and temporary calendar failures retain confirmed events for at most 24 hours with an explicit warning. Solar sensor periods are integrated without overlap, and price conversions use declared units instead of guessing from their magnitude. The latest candidate also checks live battery bounds, restores original battery settings, includes every charger in battery protection and previews anonymized public diagnostics. Trips can be written in English or Dutch; switching language skips an equivalent existing trip instead of creating it again. See [CHANGELOG.md](smart_charging_planner/CHANGELOG.md) and the [release checklist](RELEASE.md).

A green test matrix means the expected commands work against the test fixtures; it does not mean every car, charger, firmware or battery has been physically verified.

**[COMPATIBILITY.md](COMPATIBILITY.md)** lists per charger, car and home battery integration what the app can read and steer, which devices are read only, and what was checked on real hardware. It is generated from the tests; report your own hardware with the issue form **Beta test report**.

| Capability | What to expect |
| --- | --- |
| Car and charger detection | Check the suggested sensors and control method. Some integrations can only read. The car-sensor fixes tracked in #21 are included. |
| Solar phase switching | Requires supported hardware and current control. The app pauses, waits for the load to stop, applies the mode and allows settling before enabling again. Service-only phase methods acknowledge a requested mode; verify the real hardware during setup. |
| Home battery | Control checks fresh SoC, available stop capabilities and all chargers. App-owned settings are restored from a persistent snapshot. Unsupported bounds can make control unavailable; native inverter protections remain necessary. Read-only models remain advice only. |
| Multiple chargers | Live sharing is available, but site planning and physical phase allocation are not yet complete. Keep hardware load balancing in place. |
| Week prices | A forecast is optional. A custom sensor must provide timed price rows with a stated unit and an explicit raw/all-in basis. See the recipe below. |
| Public diagnostics | Preview the public report before downloading. Only selected technical fields and anonymous identifiers are included; raw logs and free text are omitted. Numeric values/timestamps can still reveal usage patterns. Keep settings backups private. |

Known limitations and remaining work are tracked in the [issues](https://github.com/tlpeter/smart-charging-planner/issues). Do not use the app as a substitute for the charger's electrical protections or a hardware load balancer.

## Installation

Choose **one** version before adding the repository:

| Version | Recommended for | Repository URL | Name in Home Assistant |
| --- | --- | --- | --- |
| **Stable (`main`)** | Published beta; check the limitations above | `https://github.com/tlpeter/smart-charging-planner` | **Smart Charging Planner** |
| **Test (`dev`)** | Testing the newest changes and reporting problems | `https://github.com/tlpeter/smart-charging-planner#dev` | **Smart Charging Planner (dev)** |

The test version may contain unfinished or less-tested changes. Its version number ends in `-dev`.

1. In Home Assistant, go to **Settings → Apps → App store**.
2. Open the menu (⋮) in the top right and choose **Repositories**.
3. Paste the repository URL for the version you chose and select **Add**.
4. Find the matching app name in the store and install it.
5. Start the app and open **Smart Charging** in the sidebar. A setup wizard walks you through the first steps.

> [!WARNING]
> Install only one version. Stable and test installations have separate settings, and if control is enabled in both, they may both try to control the same charger or home battery.

## What it does

The app makes a charging plan for your car in the cheapest hours before you leave, and (with **Allow control** on) starts and pauses the charger itself. Optionally it also plans your home battery, uses your solar power, and handles more cars and chargers.

The app has four pages:

- **Home**: what happens now and the quick choices you use day to day.
- **Plan**: when the car must be ready (departures and trips).
- **Activity**: savings and the log of every decision and command.
- **Settings**: things you set once.

The full explanation of every feature is in [DOCS.md](smart_charging_planner/DOCS.md) (also the **Documentation** tab of the app in Home Assistant).

### Home: quick choices

| Choice | What it does |
| --- | --- |
| **Charge now** | Charge right away instead of waiting for the plan: up to the plan's target, a battery level or an amount in kWh. Shows first what it costs extra. Stops by itself at the goal or when the car is unplugged. |
| **Quick minimum** | Charge right away up to 20–45 %, then the plan takes over. |
| **How to charge** (with solar) | **Price plan**, **Plan + solar** (default: the plan plus charging on surplus whenever there is some) or **Solar only**. |
| **Ready later** | Have the car ready tomorrow or the day after instead of at the next departure, when that is cheaper. Departures in between get a minimum. Ends by itself. |
| **Connected car** (more cars) | Which car is on the charger: recognised automatically, or choose it yourself until it is unplugged. |
| **Chargers** (more chargers) | All chargers at a glance: which car, its target, charging or waiting, and who goes first. |

Home also shows the **Ready Guard** card (will the car be ready in time, and the latest safe start), the price chart with the plan, the plan details and the home battery plan.

**Looking ahead** (always on): Home shows the coming 24 hours, 7, 14 or 30 days (your choice) as one timeline: charging, leaving, back home, expected charging, leaving again, … with the battery level at each step. For a trip with an address in the calendar event (or a zone in Home Assistant, or a name from **My places** on Plan, such as "Work") the app calculates what it costs there and back (the distance by road from OpenStreetMap, the car's use per km, +10 %). The expected charging after each trip is **orange**, in the timeline and in the chart (which also shades when the car is away). With the minimum rule on, charging right away to the minimum is **purple**. Days after the last known price are marked as an estimate. The chart reaches the last expected charging, up to 7 days ahead, as far as prices are available. It is an expectation and never steers anything.

### Plan: departures

| Source | What it does |
| --- | --- |
| **Weekly schedule** | A time and battery level per weekday. |
| **Calendar** | Trips from any Home Assistant calendar: Google, Local calendar, CalDAV, and Apple iCloud (Home Assistant 2026.10+, read only: add trips in the calendar app itself). Which events count: events with a target in the description ("target: 90", "85%", or in Dutch "doel: 90"), events with a keyword, or every event with a time. Be ready a number of minutes before the event. With more cars, "car: EV6" (Dutch: "auto: EV6") says which car the trip is for; a trip without it is for every car. English and Dutch words both work; the full list is in [DOCS.md](smart_charging_planner/DOCS.md#calendar-words). |
| **Helper** | An `input_datetime` (and optionally an `input_number` for the level), for example from a dashboard. |
| **One-off departure** | A trip that differs from normal; removed after it has passed. |
| **What a trip costs** | For calendar trips with an address in the location: the distance (OpenStreetMap) and the battery % there and back. A later "Home" or "To home" (or a trip with your home as location) is used as the way back. |
| **Add trip** | Writes trips to the calendar the app reads, as "To &lt;destination&gt;" with the destination as location and "target: … precondition: …" (or in Dutch, see **Language for trips the app adds** in the calendar settings); optional **Back home at** (test mode until **Allow adding trips to calendar** is on). With one car there is nothing to choose: the trip is for that car. |
| **Own departures per car** (more cars) | A car can have its own schedule, calendar and one-off departure; otherwise all cars share them. |

When several sources give a departure on one day: one-off, then calendar, then helper, then schedule.

### Settings

| Page | Options (default) |
| --- | --- |
| **Overview** | Checklist: is everything set up well, with a link to fix each point. |
| **Vehicle** | Detect the car or choose its sensors (battery level, range, charging, plugged in, the car's own charge limit). Battery capacity. **Use per 100 km** (optional, for trip estimates; the app learns it from your own trips, otherwise it uses the range sensor or 18 kWh/100 km). **Car data counts as old after** (3 h): when the car's cloud is down, the plan goes on with an estimate. **No car integration?**: enter the level when you plug in, or a fixed amount per session. **I have more than one car** (off): add up to 6 cars, each with an optional **Name in the calendar**. |
| **Charger** | Detect the charger or choose its entities, phases, maximum current (optionally follow the charger's own limit live). **Control check** and **How the app starts and stops charging** (start/stop method and current method). **I have more than one charger** (off): up to 4 chargers, each with its own plan and control, and a **Usual car**. |
| **Grid** | Grid meter (for example P1), **main fuse** and load balancer. Needed for the house load, solar, and sharing the connection between chargers. |
| **Prices** | A dynamic price source (EnergyZero, Nord Pool, Tibber, …) with your purchase fee, energy tax and VAT, or **Fixed or day/night tariff**. Optional **price forecast** with a safety margin, so the plan can wait for a cheaper day. |
| **Solar** | Solar forecast (Energy dashboard or a sensor), **Count on this part of the forecast** (80 %), house use, the **feed-in compensation** (dynamic or fixed), **Charge with solar up to** (90 %), **Grid power allowed while charging on solar**, start/stop delays, current control and one/three-phase switching. **Who follows the surplus?**: the app or the **Easee Equalizer**. |
| **Battery** | Home battery plan: charge from the grid when it pays, hold for expensive hours. Capacity, power, efficiency, wear per kWh, **Never below / Never above**. **May the home battery charge the car?** (never / only stored solar / always / between two levels). **Who gets the sun first?** (smart / car / battery). 10 brands steered (only with **Allow home battery control**). |
| **Rules** | **Don't change the car's charge limit** (off: the limit follows every choice). **Default minimum for the quick choices** (30 %). **Always charge below a minimum** (off; optional entity and price limit). **Force charging before departure** (0 min). **Hysteresis** (0.03 per kWh). **Keep charging while the car preconditions**. **Ready Guard** (on, margin 30 min). **Battery care** (on: above 80 % only in the last 4 hours before departure; a small refill within 5 percentage points joins that session when it still fits). |
| **Notifications** | Recipients (phones or groups): per recipient its notify action, which cars, and which messages (5 groups, each message on or off); a test per recipient. |
| **Diagnostics** | Connection, manual start/stop test, the setup wizard, **Preview diagnostics** (public report for a bug report), **Export / Import settings** (backup, or move to the test version). |

### Configuration tab (in Home Assistant)

Settings → Apps → Smart Charging Planner → **Configuration**. Saving restarts the app.

| Option | Default | What it does |
| --- | --- | --- |
| **Allow control** | off | Master switch. Off: advice only. On: the app starts and pauses the charger and sets the car's charge limit. |
| **Allow home battery control** | off | With Allow control also on: the app steers the home battery. |
| **Allow adding trips to calendar** | off | Off: "Add trip" only shows what it would add. |
| **Publish sensors** | off | Writes `sensor.smart_charging_*` for dashboards and automations (with more chargers: `sensor.smart_charging_<charger>_*` for the others). |
| **Notify every start and pause** | on | Only used once, when updating from a version before recipients; choose messages per recipient in Settings › Notifications. |
| **Charging loss margin** | 10 % | Extra energy to plan for. |
| **Prefer one continuous charging period** | on | Charge in one go unless splitting saves at least… |
| **Split only when it saves at least** | 0.50 | …this amount. |
| **Account for house load** | on | Less room for the charger in hours the house uses more (needs Grid). |
| **Refresh interval** | 5 min | How often the plan is recalculated. |
| **Log level** | info | Use `debug` when reporting a problem. |

### How the app decides (every minute with Allow control on)

1. Car not plugged in → nothing to do.
2. Charger status invalid for a while → leave it as it is.
3. Below the minimum (and the price is OK) → charge.
4. Preconditioning → charge.
5. Charge now / quick minimum → charge.
6. Ready Guard: the latest safe start is reached → charge continuously.
7. Solar surplus (Plan + solar, Solar only) → charge on solar.
8. At the target → pause.
9. Within the force window before departure → charge.
10. A planned period that already started → finish it.
11. A planned block → charge.
12. Already charging and the price is close to the planned price (hysteresis) → keep charging.
13. Otherwise → pause.

With more chargers and too little room on the main fuse: Charge now first, then a car below its minimum or preconditioning, then a car Ready Guard protects, then the car with the least room to spare (the earliest latest safe start). The rest is shared fairly (at least 6 A each); a charger that can only start and stop charges at full current or waits.

## Custom combined price sensors

For a sensor containing actual and forecast prices:

- Use rows such as `{ "time": "2026-10-25T02:00:00+02:00", "price": 0.22, "source": "forecast" }`. Preserve UTC or the offset from the upstream data. The repeated hour `02:00+01:00` is a different delivery hour.
- Select the actual and forecast price bases separately. If a template already adds tax, supplier fees or an adjustment calibrated against an all-in tariff, do not add those amounts again in the app. For an already adjusted consumer forecast, choose **All-in** as its forecast basis, then add only the desired forecast margin.
- A raw market forecast should instead receive the configured taxes/fees once. A fixed learned adjustment against actual tariffs is an approximation, not an exact tax formula.
- Missing prices are gaps. They are not zero. On clock-change days an offset-free ambiguous or nonexistent hour is skipped and reported; the app never guesses which repeated hour a price means.
- The app does not install a scraping automation or depend on a particular public forecast endpoint. Keep the source's supported integration/API and freshness visible.

## Roadmap

GitHub issues track the scope, acceptance checks and current status. P1 comes before broader public promotion; P2 improves reliability and usability; P3 is a later extension. Features listed as available may still have [open bugs](https://github.com/tlpeter/smart-charging-planner/issues?q=is%3Aissue%20is%3Aopen%20label%3Abug); a completed feature is not a claim that every physical device is verified.

### Available features

- [x] Setup checks: vehicle, charger, grid, price source
- [x] Charging plan as advice, with price chart
- [x] Departure times: schedule, helper, calendar, one-off
- [x] House load per hour
- [x] Savings overview
- [x] Charge now and manual start/stop (only when "Allow control" is on)
- [x] Charger control by the plan (only when "Allow control" is on)
- [x] Notifications and dashboard sensors
- [x] Price forecast, Ready for tomorrow / the day after tomorrow, the car's charge limit follows every choice
- [x] Solar: forecast in the plan, charging on surplus with current control and one/three-phase switching
- [x] Home battery: plan (charging from the grid, holding), smart sun, battery and car, 10 brands steered
- [x] Ready Guard: conservative safety margin, latest safe start and automatic full-power fallback
- [x] More than one car on one charger (an option): recognises the connected car, own departures per car
- [x] More than one charger (an option): a plan and control per charger, the car with the least room to spare goes first when the connection is too small
- [x] Battery care: above 80 % only in the last hours before departure
- [x] Calendar: confirmed departures are kept during temporary read failures, for at most 24 hours with a visible warning [#24](https://github.com/tlpeter/smart-charging-planner/issues/24)
- [x] Battery bar from red at empty to green at full [#36](https://github.com/tlpeter/smart-charging-planner/issues/36)
- [x] Trips added in English or Dutch, calendar read in both
- [x] MIT license and contribution guidance [#32](https://github.com/tlpeter/smart-charging-planner/issues/32)
- [x] Look ahead 7, 14 or 30 days, with estimates marked beyond known prices [#4](https://github.com/tlpeter/smart-charging-planner/issues/4)
- [x] Explicit forecast price basis, so VAT is never added twice [#26](https://github.com/tlpeter/smart-charging-planner/issues/26)
- [x] Trip distances and privacy: choose what is sent, or work offline [#31](https://github.com/tlpeter/smart-charging-planner/issues/31)
- [x] Charging stops on the way (Netherlands and Belgium), on your side of the road [#37](https://github.com/tlpeter/smart-charging-planner/issues/37) [#41](https://github.com/tlpeter/smart-charging-planner/issues/41) [#42](https://github.com/tlpeter/smart-charging-planner/issues/42)
- [x] Battery Care: a small refill after a short trip joins the planned session [#43](https://github.com/tlpeter/smart-charging-planner/issues/43)
- [x] Preconditioning before a departure and on the way back, for every departure source [#44](https://github.com/tlpeter/smart-charging-planner/issues/44) [#45](https://github.com/tlpeter/smart-charging-planner/issues/45)
- [x] Where is the car when it is not plugged in: car location, person or calendar, else not known [#46](https://github.com/tlpeter/smart-charging-planner/issues/46)
- [x] Sharing the connection per phase across chargers and the home battery, with load-balancer scope [#29](https://github.com/tlpeter/smart-charging-planner/issues/29)
- [x] Compatibility overview per integration and a beta test report form [#28](https://github.com/tlpeter/smart-charging-planner/issues/28)
- [x] Charging stops in all of Europe, across borders, more stops on a long trip [#40](https://github.com/tlpeter/smart-charging-planner/issues/40) [#50](https://github.com/tlpeter/smart-charging-planner/issues/50)
- [x] Addresses abroad are found [#49](https://github.com/tlpeter/smart-charging-planner/issues/49)
- [x] Charging stops settings: country and operator lists that open and close, with search [#48](https://github.com/tlpeter/smart-charging-planner/issues/48)
- [x] Route map with the route and the stops (off by default), zoom and drag [#47](https://github.com/tlpeter/smart-charging-planner/issues/47) [#54](https://github.com/tlpeter/smart-charging-planner/issues/54)
- [x] What you open on Home stays open across the reload every minute [#51](https://github.com/tlpeter/smart-charging-planner/issues/51)
- [x] Pause until a time, until the car is unplugged or until you resume, and Hand back control [#33](https://github.com/tlpeter/smart-charging-planner/issues/33)
- [x] Preconditioning: the charger is turned off again when the cable is unplugged, and kept on for 15 minutes at most [#55](https://github.com/tlpeter/smart-charging-planner/issues/55)
- [x] Departure priority explained, with a warning when a departure is not used and all-day events listed as not used [#25](https://github.com/tlpeter/smart-charging-planner/issues/25)
- [x] Battery care in green in the chart, and an optional saving threshold to charge above the care level earlier [#39](https://github.com/tlpeter/smart-charging-planner/issues/39)
- [x] Trip estimates use more battery in the cold, from a weather forecast, learned per car [#56](https://github.com/tlpeter/smart-charging-planner/issues/56)
- [x] A trip log with the real use of every drive from the odometer, also from history, with use against the outside temperature; "Use more in the cold" on by default [#61](https://github.com/tlpeter/smart-charging-planner/issues/61)
- [x] Trip home ("Naar huis"): home at the start plus the drive, with a Drive home row [#62](https://github.com/tlpeter/smart-charging-planner/issues/62)
- [x] The app uses the active Home Assistant theme for everything; on/off switches easy to see when off [#63](https://github.com/tlpeter/smart-charging-planner/issues/63) [#59](https://github.com/tlpeter/smart-charging-planner/issues/59)
- [x] Looking ahead: preconditioning in the whole schedule, and the expected battery level at Back home visible while the car is away [#64](https://github.com/tlpeter/smart-charging-planner/issues/64) [#65](https://github.com/tlpeter/smart-charging-planner/issues/65)
- [x] Preconditioning before a trip home with only "precondition: ja" [#58](https://github.com/tlpeter/smart-charging-planner/issues/58)
- [x] Charging stops: with preferred operators, only their stations are used [#60](https://github.com/tlpeter/smart-charging-planner/issues/60)
- [x] Easee v2026.11.0: Equalizer actions are never a charger method [#57](https://github.com/tlpeter/smart-charging-planner/issues/57)
- [x] A sleeping car is woken with its Start charge button when it takes no power (on by default for a Renault), with a warning when it still does not charge [#70](https://github.com/tlpeter/smart-charging-planner/issues/70)
- [x] Calendar: with "Events with a target" only "doel: 80", "goal: 80" or "target: 80" makes an event a trip [#71](https://github.com/tlpeter/smart-charging-planner/issues/71)
- [x] Calendar: keywords as whole words, more words with a comma, only events with a place, and skip words [#67](https://github.com/tlpeter/smart-charging-planner/issues/67)
- [x] Route to the next trip on your phone, opened in Google Maps (off by default) [#66](https://github.com/tlpeter/smart-charging-planner/issues/66)
- [x] Search field for settings on Plan and every Settings page, also with Dutch words [#68](https://github.com/tlpeter/smart-charging-planner/issues/68)
- [x] Looking ahead: a 24 hours range next to 7, 14 and 30 days [#52](https://github.com/tlpeter/smart-charging-planner/issues/52)
- [x] Price forecast: checks on freshness, the list of prices, unit and reach, with a documented recipe [#27](https://github.com/tlpeter/smart-charging-planner/issues/27)
- [x] Looking ahead: on days after the known prices, the next day starts at the level after the expected charging [#72](https://github.com/tlpeter/smart-charging-planner/issues/72)
- [x] Trip estimates in winter: only an outdoor sensor, and the cold is not counted twice [#73](https://github.com/tlpeter/smart-charging-planner/issues/73)

### Before broader public promotion (P1)

No open items at the moment.

### Reliability and usability (P2)

- [ ] Plan all chargers against shared capacity before charging time, including realistic readiness estimates. [#30](https://github.com/tlpeter/smart-charging-planner/issues/30)

### Later extensions (P3)

- None open.

## Tests

**[tests/TESTPLAN.md](tests/TESTPLAN.md)** shows every test and the result of the last run. GitHub writes it after every push, so it always matches the code; `node tests/testplan.js all` runs everything and writes it here (several minutes).

`node tests/settings.test.js` tests every setting against a fake Home Assistant with a Renault and an Easee (about a minute); `SCP_PROFILE=skoda_wallbox node tests/settings.test.js` does the same with a Skoda Enyaq and a Wallbox, and `SCP_PROFILE=kia_zaptec` with a Kia Niro EV (Kia Uvo) and a Zaptec Go.

`node tests/solar.test.js` checks solar brand by brand: inverters, forecasts, the value of own solar power and charging on surplus.

`node tests/matrix.test.js` runs every charger with every home battery in the real app (several minutes).

`node tests/battery.test.js` checks the home battery brand by brand (detection, commands, the guard) and the battery plan.

`node tests/forecast.test.js` checks the price forecast (forecast entries, time zone, planner) and the planner with two goals.

`node tests/activecar.test.js` checks which car is connected and the car in calendar events; `node tests/sharing.test.js` checks how more chargers share the connection; `node tests/reliability.test.js` checks Ready Guard.

`node tests/cars.test.js` checks, per car integration (Tesla Fleet, Teslemetry, Tessie, Renault, Hyundai/Kia, MySkoda, Volkswagen ID, Volvo, Polestar, Mercedes-Benz), which battery level, range, plug, charging and charge limit sensors the app picks, with their real entity names. `SCP_CARS=all SCP_CHARGERS=none node tests/matrix.test.js` runs each of these cars in the real app with an Easee.

`node tests/brands.test.js` checks detection, the control check and the status texts against the real entity and action names of the common charger integrations (Easee, Zaptec, Alfen, Wallbox, go-e, Peblar, OCPP, Ohme, Tesla Wall Connector). Run `npm install` in `smart_charging_planner/app` first.

## Release process

- `main` contains the stable version.
- `dev` contains the newest test version.
- Every push and pull request runs the complete GitHub Actions test suite.
- A version moves from `dev` to `main` only after the tests pass and it has run reliably for a while.
- On `main`, the app name and version do not contain `(dev)` or `-dev`.

## Reporting a problem

1. In the app: Settings › Diagnostics › **Preview diagnostics**, review the public report, then **Download reviewed report**. Identifiers are anonymous and free text/raw logs are omitted; review values and timestamps before sharing. A settings backup is private and must not be attached publicly.
2. Open a [bug report](https://github.com/tlpeter/smart-charging-planner/issues/new/choose) and attach the file.

Security problems: please report them privately, see [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE): free to use, change and share, also commercially, as long as the license text stays with it. No warranty.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for bug reports, proposed changes, validation and contribution licensing. Changes submitted for inclusion use the project's MIT License; preserve third-party notices.

## Credits

Icons: [Material Design Icons](https://pictogrammers.com/library/mdi/) (`@mdi/js` 7.4.47, Apache License 2.0), the same icons Home Assistant and Mushroom use. The look follows Home Assistant's default theme and the [Mushroom](https://github.com/piitaya/lovelace-mushroom) card style.
