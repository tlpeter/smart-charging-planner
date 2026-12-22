# Changelog

## 0.40.0

- Stable release of 0.39.1-dev through 0.39.16-dev.
- **Sleeping car:** the app wakes a car that takes no power with its Start charge button (on by default for a Renault), warns when it still does not charge, and keeps the charger on when time is up (#70).
- **Calendar:** only "doel: 80", "goal: 80" or "target: 80" makes an event a trip with Events with a target (#71); keywords count as whole words, with options for only events with a place and skip words (#67).
- **Trip estimates in winter** no longer count the cold twice or use an indoor sensor (#73); later days in Looking ahead start at the expected level (#72).
- **New:** the route to the next trip on your phone (#66), a search field for settings (#68), Looking ahead for 24 hours (#52) and checks on the price forecast (#27).
- Security update of the `ws` library (#74); the Home Assistant Core check runs on 2026.12.3 (#69).

## 0.39.16

- **The charger stays on when a car that takes no power runs out of time.** After 10 minutes without power, Ready Guard said "The car is not charging" but also stopped protecting the departure. In an expensive hour the charger was then turned off just before you had to leave, and the two tries to wake the car started over. Now, once the latest safe start has passed, the charger stays on, and "The car is not charging" is the message you get. (#70)
- **Trip log:** a found outside temperature sensor that has no value for a while (after a restart, or when the car's cloud is away) is kept. Before, the log dropped it and read the whole history again, and the learned cold was gone in the meantime. (#73)
- **Looking ahead:** on days after the known prices, a car that is home only briefly between two trips now leaves with what can be charged in that time, not always with the full target. Only the estimate changed. (#72)
- Security update of the `ws` library (8.23.0), used for the connection with Home Assistant. (#74)
- Tests: the real Home Assistant Core check now runs on 2026.12.3 (and still on 2026.4.2, the oldest). (#69)

## 0.39.15

- Tests: the check for later days in Looking ahead now runs with prices for today and tomorrow only, so those days really have no known prices. No change for you. (#72)

## 0.39.14

- **Trip estimates in winter are no longer too high.** Two things together made a daily work trip look much more expensive than it is. 1) The trip log could take an indoor sensor as the outside temperature, for example the "ambient" sensor of a heater in the hallway (38 °C on a freezing day), so the cold was never learned. Now a sensor with "outside", "outdoor" or "buiten" in its name comes first, and a sensor with an indoor word (room, kamer, hall, gang, heater, radiator, …) is never used; when the temperature sensor changes, the log reads the history again. 2) Until the cold is learned, the extra per degree was added on top of a use that was already learned from cold drives, so the cold counted twice. Now only the difference with the temperature of your latest drives counts. Looking ahead now also shows the cold part of a trip. Check Activity › Trips: the outside temperature under the totals should be a real outdoor sensor; choose one under Settings › Vehicle if not. (#73)

## 0.39.13

- **Looking ahead: later days start at the target again.** On days after the last known price, the list showed "to 80% (prices not known yet)" after a trip, but the next day still started at the level the car came back with (7 %, 0 %, then below zero). Now these days count on that expected charging, as the line says: the next day leaves at the target. Only the estimate on later days changed; the planned charging itself did not. (#72)

## 0.39.12

- **Calendar: only a real target makes an event a trip.** With **Events with a target**, an event now counts only with "doel: 80", "goal: 80" or "target: 80" (also with `=`) in the title or description. Before, a meeting text with "50%" or "soc 80" could count too. "goal: 80" is new and works everywhere, like "target: 80". Tip: use this mode when your calendar also has meetings with a location, so a meeting is no longer planned as a drive. (#71)

## 0.39.11

- Wake the car: the setting can be set back to its default (on for a Renault) by the tests; the settings test now checks the default after other tests changed it. No change for you. (#70)

## 0.39.10

- **A sleeping car is woken up, and you hear about it when it does not charge.** A car that sleeps (Renault) did not see a raised charge limit at night and asked for no power although the charger was on; the app only logged it, and the car left with 80 % instead of the 100 % in the calendar. Now, when the app wants to charge and no power flows for 2 minutes, it presses the car's own **Start charge** button to wake it (one retry after 15 minutes). New option **Wake the car when it takes no power** in Settings › Rules, on by default for a Renault. After 10 minutes without power Ready Guard shows **The car is not charging** and sends that as a notification right away. (#70)

## 0.39.9

- Tests: the real Home Assistant Core check now runs on 2026.11.2 (and still on 2026.4.2, the oldest), and the fake Home Assistant reports 2026.11.2. The app itself did not change. (#69)

## 0.39.8

- **Price forecast checks.** The app checks the forecast sensor before it uses it: when it was last updated (a forecast older than 48 hours, adjustable, is not used and Home warns), that it has a list of prices, its unit and how far it reaches. Test on Settings › Prices shows all of this. DOCS has a recipe for a forecast sensor from a provider's API with Home Assistant's RESTful integration. (#27)

## 0.39.7

- **Looking ahead: 24 hours.** A new button next to 7, 14 and 30 days on Home shows only until this time tomorrow: will the car charge tonight, and is it ready for tomorrow's trip. 7 days stays the default and older choices keep working. Plan then shows 7 days. (#52)

## 0.39.6

- Settings search: the result list takes its background only from the theme (no fixed fallback colour), so the theme check passes again. (#68)

## 0.39.5

- **Settings search:** the list of results is now solid and lies above the page tabs. With a dark Home Assistant theme the page showed through it, so the results were hard to read. (#68)

## 0.39.4

- **Search the settings:** a search field on Plan and on every Settings page. Type a word and the matching settings show up with where they are (for example "Plan › Calendar › Only events with a place"); it also searches the explanations, and a few Dutch words find the English settings ("agenda", "accu", "laadpaal"). A click opens the page, scrolls to the setting and lights it up. Only the display: the search changes nothing. (#68)

## 0.39.3

- **Calendar: reminders are no longer trips.** The keyword now counts only as a whole word: `EV` matches "EV to Rivertown", not "leveller". **Keywords** can be more words with a comma between them (`EV, trip`): an event with one of them is a trip. Two new options under Plan › Departures › Calendar, off by default: **Only events with a place** (an event without a location is not a trip, unless its title is a known place or a trip home, or it has a target or "precondition:") and **Skip events with these words** (an event with one of them is never a trip). Before, with "Every event with a time", a reminder without a place could start charging right away at an expensive price. (#67)

## 0.39.2

- **Route to the next trip on your phone** (Settings › Rules, off by default): a set number of minutes before a calendar trip with a location leaves (default 30), the app sends one notification. A tap opens the route in Google Maps; a car with Google built-in (for example openR Link) can get it from there with "Send to car". Not for a trip home or a trip without a location; once per trip, also after a restart. Other notify actions get the link in the text. Only a message: nothing is sent to the car or charger. The message is "Route to the next trip" under **Car** in Settings › Notifications. (#66)

## 0.39.1

- Released 0.39.0 on main. Dev continues as 0.39.1-dev; the documentation check stops at the stable release heading below.

## 0.39.0

- Stable release of 0.38.1-dev through 0.38.10-dev.
- **Trip log:** the real use of every drive from the car's odometer, also from history, with use against the outside temperature; **Use more in the cold** is now on by default (#61).
- **Trip home ("Naar huis"):** the car is home at the start of the trip home plus the drive, with a Drive home row (#62).
- **Looking ahead:** preconditioning in the whole schedule (#64), and the expected battery level at Back home stays visible while the car is away (#65).
- **The look of Home Assistant:** the app uses the active Home Assistant theme for everything (#63); on/off switches are easy to see when off (#59).
- **Preconditioning** before a trip home with only "precondition: ja" (#58).
- **Charging stops:** with preferred operators, only their stations are used (#60).
- **Easee v2026.11.0:** Equalizer actions are never a charger method (#57).

## 0.38.10

- **Arrival percentage stays visible:** Looking ahead keeps the expected battery level at Back home while the car is away, in the day summary and the expanded row. The estimate belongs to the same vehicle, calendar and trip, survives a restart and expires at arrival or after 48 hours. Zero and a battery shortage remain visible; missing data is shown as unknown. The live battery at the top of Home and charging decisions are unchanged. (#65)

## 0.38.9

- **Preconditioning in the whole Looking ahead schedule:** each drive with preconditioning shows it. A day's line has the ❄ time in the line of its trip ("Office 07:30–17:00 · ❄ 16:45 · home ±17:45"), and in the day details the drive itself says "❄ Preconditioning from 07:15", next to the preconditioning row. Only what the app will really ask for is shown: a drive without preconditioning, or with preconditioning off for the car, shows nothing. The weekly schedule, the helper and the one-off departure now give preconditioning for the whole range (30 days), not only the first week. Only the display changed, not when the app asks the car. (#64)

## 0.38.8

- **The look of Home Assistant, in your own theme:** the app now uses the theme that is active in Home Assistant, for every user and for every part of the app: the primary colour, background, cards, text, the energy colours for solar and battery, the success, warning and error colours, and the font. Light or dark follows Home Assistant, not the phone or computer, and a theme change shows right away. Tabs, filter chips, buttons, text fields and switches look like those in Home Assistant. The battery bar goes from the theme's error colour (empty) through its warning colour to its success colour (full), still by the battery level only. When the Home Assistant page cannot be read (for example when the app is opened on its own), the app uses Home Assistant's default theme. Only the look changed. (#63)

## 0.38.7

- **Trip home ("Naar huis"):** the car is home at the start of the trip home plus the drive (the route's drive time, else 70 km/h), not at the end of the appointment. Home shows a row **Drive home** with the level when leaving, then **±Back home**; Looking ahead shows "Werk 06:30–16:30 · home ±17:35" instead of "Werk 06:30–18:00"; Plan › Trips from your calendar marks it **Trip home**, with when the car is home and when preconditioning starts. The plan, the expected charging and "the car is away now" use the same moment. Routes now also keep their drive time (looked up once more for routes saved before). (#62)

## 0.38.6

- **Trip log** (Settings › Vehicle, on by default; Activity › Trips): every drive with its real km from the car's odometer, the battery used (and kWh), the use per 100 km and the outside temperature. Built from Home Assistant's long-term statistics, so earlier drives (up to three years) show at once; new drives are added every hour and kept. Drives with charging on the way, shorter than 15 km or without a battery level are listed but not used. A chart shows the use against the outside temperature with the learned line. With enough drives the trip estimates and the cold correction use the log instead of the planned distances. The odometer and an outdoor temperature sensor are found by themselves, or can be chosen. Only reads statistics. (#61)
- **Use more in the cold** is now on by default, and turned on once for cars saved before; turn it off under Settings › Vehicle. Without a chosen weather forecast the first one in Home Assistant is used; without any, the correction does nothing (before, saving was refused). (#61)

## 0.38.5

- **Easee integration v2026.11.0:** its new Equalizer action "Set Equalizer max continuous limit" was offered as a way to set the charger's current, although it sets a limit for the whole house. Equalizer actions are now never a charger method, also when only the device choice asks for an Equalizer. "Set charger dynamic limit" stays the recommended method, and the Charger enabled switch stays the start/stop method. (#57)
- Tests: the real Home Assistant Core check now runs on 2026.11.0 (and still on 2026.4.2), and the fake Home Assistant reports 2026.11.0.

## 0.38.4

- **Charging stops: only your preferred operators.** When you choose preferred operators, only their stations are used for a stop, never another operator. The stop is at the latest of their stations the car can reach. Before, a preferred station a little earlier on the way was skipped for a later station of another operator, and when none of yours was on the way the app suggested other operators. Now the trip says that no station fits your settings. Without preferred operators nothing changes. (#60)

## 0.38.3

- **On/off switches easier to read:** a switch that is off now has a grey outline and a grey knob, so you can see it in the dark theme too; a switch that is on is the accent colour with a white knob. Before, an off switch was dark on dark and the knob was almost invisible. Only the look changed. (#59)

## 0.38.2

- **Preconditioning before a trip home:** a "Naar huis" / "To home" event with only "precondition: ja" (no target, no keyword) now starts preconditioning before it. Before, the calendar setting "events with a target" (the default) or "keyword" left it out, so nothing started for the drive home. The same goes for any event with a "precondition:" tag. This is only for preconditioning; which events count as trips for the charging plan is unchanged. (#58)

## 0.38.1

- Development continued after the 0.38.0 release.

## 0.38.0

- Stable release of 0.37.1-dev through 0.37.6-dev.
- **Pause until** a time, until unplugged or until you resume, and **Hand back control** (#33).
- **Preconditioning:** the charger is turned off again when the cable is unplugged, and kept on for 15 minutes at most (#55).
- **Departure not used:** a warning when a later departure drops an earlier one on the same day; all-day events that look like a trip are listed as not used (#25).
- **Battery care** in green in the chart, and an optional saving threshold to charge above the care level earlier (#39).
- **Use more in the cold:** trip estimates with the temperature from a weather forecast, learned per car (#56).

## 0.37.6

- **Use more in the cold** (Settings › Vehicle, off by default): below 15 °C a trip in your calendar is estimated to use more battery, a percentage per degree colder (default 1.5 %, at most +80 % in total), with the temperature from a weather forecast in Home Assistant at the time of the trip (read only, `weather.get_forecasts`). Learned trips now remember the outside temperature; after 4 trips with at least 5 degrees between the coldest and the warmest, the app uses your car's own extra use per degree. Not applied to the car's range sensor. Trips show the temperature and the extra, for example "3 °C: +18% for the cold". (#56)

## 0.37.5

- **Battery care in the chart:** the part that charges above the care level is **green** in the price chart, with a legend entry "Battery care (above 80%)", a line in the tooltip and a chip in the plan table. Before, it looked like any other planned block, so a later, more expensive block looked like a mistake. (#39)
- **Battery care: charge earlier when it saves enough** (Settings › Rules › Battery care, empty = never, the default): when charging the part above the care level at the cheapest time saves at least this amount, the app does that instead of waiting for the last hours; the car's charge limit then goes up right away. The Battery care note on Home says what charging early saves, or that it would save only a small amount. (#39)

## 0.37.4

- **Departure not used:** on each day one source counts (one-off, then calendar, then helper, then weekly schedule). When a later departure of a higher source drops an earlier one on the same day (a calendar trip at 18:00 and the weekly schedule at 07:00), Home and Departures now warn: "Departure not used", with both times. Before, the earlier departure was only crossed out in a folded list. The planning itself is unchanged. (#25)
- **All-day events:** an all-day event that looks like a trip (with a target or the keyword) is not used, because it has no time to leave. Departures › Trips from your calendar now lists it as "Not used as a trip". (#25)
- **Manual:** Departure priority explains which departure counts on a day, two trips in one day, a trip after midnight, all-day events and car tags that match no car or more than one. (#25)

## 0.37.3

- **Preconditioning and the charger:** when the cable is unplugged while the app keeps the charger on for preconditioning, the app now turns the charger off again (only with Allow control on, one retry when it fails). Before, the charger stayed on with no car. The charger is also kept on for preconditioning for 15 minutes at most and never after the departure time; before, it could stay on until 15 minutes after the departure. (#55)

## 0.37.2

- Test only: the pause test waits for one more control step on a slow test machine, and the hand-back test checks the app's own record while control is handed back (after Resume control the app may set the current again for solar charging). No app changes. (#33)

## 0.37.1

- **Pause until** (Home › Quick choices): no charging until a time, until the car is unplugged, or until you resume. It is sent right away and wins over the plan, the minimum, Ready Guard and preconditioning; a timed pause moves the plan to after it. Kept across a restart; Charge now ends it. Before, a stop by hand held for only 3 minutes. (#33)
- **Hand back control** (Activity › Log › Who controls the devices): shows what the app controls and what it changed, then puts back a charging current and phases it changed and the home battery settings, checks what the devices report, and sends nothing to the chargers, the car and the battery until you press Resume control. Phases are never switched while the car charges. The start/stop switch and the car's charge limit are left as they are. (#33)

## 0.36.0

- Stable release of 0.36.0-dev through 0.36.19-dev.
- **Where is the car:** when the car is not plugged in, the app no longer assumes it is at home; it uses the car location, a person or the calendar, else "not known" (#46).
- **Sharing the connection per phase** across chargers and the home battery, with a fresh-reading check and step-by-step changes (#29).
- **Charging stops in all of Europe:** more countries, routes across a border, more stops on a long trip, "Charge to at a stop" and "Arrive at a charger with at least" (#40); a stop as late as possible at the best station, alternatives marked (#50); addresses abroad are found (#49); easier country and operator lists (#48).
- **Route map** (off by default): the route and the stops on a map, one click from Looking ahead, with zoom and drag (#47, #54).
- **Fix:** what you opened on Home stays open across the reload every minute (#51).
- **Compatibility overview** and a Beta test report form; the app image is built for amd64 and aarch64 and checked against Home Assistant Core 2026.4.2 and 2026.10.4 (#28).

## 0.36.19

- **Zoom and drag on the route map:** the map now uses Leaflet (the map library Home Assistant uses too), shipped with the app and only loaded when a map opens. Zoom in on a stop, drag the map, tap a stop for its station (power, points, level on arrival, link). In the page the mouse wheel and one finger still scroll the page; in the big window they move the map. When Leaflet cannot load, the fixed map is shown. (#54)

## 0.36.18

- **The route map in one click:** a trip with charging stops gets a map icon 🗺 in its line in Looking ahead. It opens the route map in a big window without opening the day (close with ✕, Esc or a click next to it). Needs Route map set to OpenStreetMap or your own tile server; map images load only when the window opens. (#47)

## 0.36.17

- **Removed again: charging stops on the Home Assistant map** (from 0.36.14 to 0.36.16). A Home Assistant map shows points but cannot draw the planned route, so the app's own route map is used instead. The option, the sensors `sensor.smart_charging_stop_*` and `sensor.smart_charging_trip_destination`, the Browser Mod popup and the Browser Mod requirement are gone. If you tried it: the sensors disappear when Home Assistant restarts. (#47)

## 0.36.16

- Test only: the Home Assistant map check in the settings test (removed again in 0.36.17, see issue 53).

## 0.36.15

- Charging stops on the Home Assistant map: switching the option off removes the points right away (removed again in 0.36.17, see issue 53).

## 0.36.14

- Charging stops on the Home Assistant map, with a popup via Browser Mod (removed again in 0.36.17, see issue 53).

## 0.36.13

- **The route on a map:** new **Route map** under Plan › Charging stops on the way (off by default): OpenStreetMap or your own tile server. A trip with charging stops then gets **Show the route on a map**, with the route, home, the destination, the stops (numbered) and their other stations, and a link to open the route on openstreetmap.org. Map images are only loaded when you open a map; the open map stays open when Home reloads. (#47)

## 0.36.12

- **Fix: what you opened on Home closed again every minute.** A day in Looking ahead, Plan details, the plan table and Next days on Plan now stay open (or closed) when the page reloads, and a reload that changes nothing leaves the page as it is. (#51)

## 0.36.11

- **Fix: charging stops were sometimes planned early, with a lot of battery left.** A stop is now as late as the battery allows, where the car arrives nearly empty (down to "Arrive at a charger with at least"), and at the best station there: your operators first, then the most power, then the most charging points. Each stop shows one recommended station and up to two others under "Or:", each with its own level on arrival and number of points. (#50)

## 0.36.10

- Test data and documentation only: every address, town, postcode and position in the tests is now made up (positions in the sea), and AGENTS.md says that everything public stays anonymous. No app changes.

## 0.36.9

- **Fix: addresses abroad were not found.** The address search only looked in the country of your Home Assistant, so a trip abroad said "The address was not found on OpenStreetMap" (and got no trip cost and no charging stops). Now the app searches in your own country first and, when nothing is found there, in every country. (#49)

## 0.36.8

- **Charging stops settings, easier to use:** Countries and Preferred operators are now lists that open and close, with a search field and one item per row, instead of rows of boxes. Your chosen operators show as small labels with ✕ above the list. The operators are grouped: across Europe, then per ticked country. New group **Seen on your routes**: the operators of the stations found along your trips, also ones that are not in the app's own list, so any operator can be preferred (recognised by its Open Charge Map number, not its name). (#48)

## 0.36.7

- **Charging stops in all of Europe, and more stops on a long trip:** the country list has every European country, and you can tick more than one. A route across a border gets stations in every country on it; "Only suggest stops in these countries" (off by default) limits it to your ticked countries. The operator list has the main networks per country (for example EnBW, Aral pulse, Izivia, Atlante, Ewiva, Circle K, Mer, Recharge). When one stop is not enough, the trip shows one block per stop: where, the level on arrival and how far to charge (new: "Charge to at a stop", default 80 %; at the last stop only what is needed). A station that would leave too much of the trip after charging is no longer suggested as the only stop. A longer route asks Open Charge Map for more stations, only with enough power. New: "Arrive at a charger with at least" (default 10 %, the same as the level for a stop): most cars charge fastest when nearly empty, so below the level for a stop the app looks for a station and may drive on to this level to reach one; a station where you arrive between the two comes first. (#40)

## 0.36.6

- Test only: the per-phase test checks how the connection is shared, not whether an Easee has already switched to one phase. No app changes. (#29)

## 0.36.5

- **Sharing the connection per phase** (more chargers): the app now keeps a budget for L1, L2 and L3 instead of one number. A one-phase charger only uses its own phase (new: "Phase used when it charges on one phase" in Settings › Charger); when that phase is not known, the app keeps room on all three, to be safe. With phase current sensors, each phase is checked on its own; with net power only, the house is spread over the phases as before. A grid reading older than 5 minutes is not used: without a fresh reading only the first charger charges, at 6 A. A charger goes up only as far as the others have already come down; chargers that go down are switched first. A load balancer can now protect only some chargers (Settings › Grid); the app shares for the others. The home battery (planning on) charges from the grid only with the room the chargers leave on its phases (new: battery phases in Settings › Home battery); the cars go first. One charger: nothing changes. (#29)

## 0.36.4

- **Where is the car?** When the car is not plugged in, the app no longer assumes it is at home. It checks, in this order: the car's own location (a device tracker, new in Settings › Vehicle), a person who drives (for example a phone with the Companion app, also new), a trip home in the calendar ("Naar huis"). When none of them knows, Home says so: Looking ahead counts from the battery level now and shows the planned charging as "if plugged in by then", with the level it would give next to it. A location that is unknown or unavailable is skipped, so a broken sensor never makes the plan worse. The status on Home shows "Car away (car location)" or "At home (person)". Both settings are empty by default. (#46)

## 0.36.3

- **Compatibility overview:** COMPATIBILITY.md lists per charger, car and home battery integration what the app can read and steer, marks read-only devices (Tesla Wall Connector, Zonneplan, Growatt, Anker, EcoFlow, Powerwall) and shows what was checked on real hardware. It is built from the tests, so it only claims what a test checks. A new issue form **Beta test report** collects anonymous real-hardware results. The tests now also build the app image for amd64 and aarch64 and run the real Home Assistant Core check on 2026.4.2 as well as 2026.10.4. No app changes. (#28)

## 0.36.2

- Release workflow: it uses the Home Assistant Core check of the newest commit that changed the app code, because that check does not run for a change to workflows or documentation only. No app changes.

## 0.36.1

- The GitHub release of a stable version is now made by GitHub itself after the tests on main pass (tag, notes, zip, milestone); nobody pushes a tag by hand. No app changes.

## 0.35.0

- Stable release of 0.34.1 through 0.35.9.
- **Charging stops on the way** (Netherlands and Belgium, Open Charge Map, off by default): stations along the route when a trip needs more than the battery holds, on your side of the road, with the saved key shown clearly (#37, #41, #42).
- **Preconditioning before a departure** (off by default): the car's button or switch is used a set number of minutes before a drive, from the calendar, the weekly schedule, the helper and one-off departures, and on the way back (#44, #45).
- **Battery Care after a short trip:** a small refill joins the planned final session; Home and Looking ahead show each session's own goal (#43).
- **Trip distances and privacy:** choose what may be sent to look up a trip's distance, or work offline (#31).
- **Forecast price basis:** chosen explicitly, so VAT is never added twice (#26).
- Tests: a third full set-up (Kia + Zaptec) and a documentation check; GitHub releases with notes per version.

## 0.35.9

- Each stable version gets a GitHub release (tag, notes per issue, the release zip) and a milestone for the issues it brings. A new workflow makes the release when the tag `vX.Y.Z` is pushed on main, with the notes from `release-notes/vX.Y.Z.md`; the steps are in AGENTS.md › GitHub releases. No app changes.

## 0.35.8

- **Preconditioning for every departure source:** the weekly schedule has a **Precondition** tick per day, the helper a tick (or an on/off entity that is only read and decides per departure), and the one-off departure a tick. Such a departure asks for preconditioning the set minutes before, like a calendar trip with `precondition: yes`. A day where a calendar trip wins is left to the calendar. Ready-for choices follow the departure they are based on. (#45)

## 0.35.7

- **Preconditioning before a departure** (Settings › Rules, per car, off by default): the app presses a button or turns on a switch of your car (for example "Start air conditioner") a set number of minutes before it leaves, default 15. From home only for a calendar trip with `precondition: yes`. For the next drive of a trip and a trip home in the calendar, that event decides. With no event for the drive home, the new setting **Preconditioning on the way back** decides, before the event ends. The car does not need to be plugged in; when it is, the charger stays on. Shown in Looking ahead. With "Allow control" off it is only shown. (#44)

## 0.35.6

- Tests: a third complete set-up, a Kia Niro EV (Kia Uvo) with a Zaptec Go (start and stop with its buttons, current with its number), runs every setting on each push next to Renault + Easee and Skoda + Wallbox. No app changes.

## 0.35.5

- **Battery Care after a short trip:** a drop of up to 5 percentage points below the holding level (75–80% for an 80% hold) joins the planned final charging window, if that window can still deliver the full target. A separate hard minimum, Charge now and departure protection still take priority. Old period locks and price hysteresis cannot keep the car charging past its holding level. (#43)
- **Home matches the current session:** an early Battery Care session shows its holding-level target and its own finish time. Looking ahead lists separate sessions with their own battery levels. A declined trip-top-up message uses the current trip estimate instead of its old saved estimate; it hides when that estimate is unavailable. (#43)

## 0.35.4

- **Open Charge Map key:** a clear Key saved badge and placeholder stay visible after saving and reloading. A replacement is marked as unsaved until Save succeeds. Remove key takes effect on Save and turns charging stops off; Discard keeps the saved key. The stored key is never sent to the page. (#42)

## 0.35.3

- **Charging stops: the right side of the road.** The detour of a suggested station is now the real detour by road (OSRM), not the straight distance to the route. A service area on the other side of a motorway, which needs a drive to the next exit and back, no longer looks like a stop on the way; it is only shown when nothing else fits, marked as a longer detour. When the car gets to the destination with enough left, the stop is suggested on the way back, so on the side of the road going home. (#41)

## 0.35.2

- A new check keeps the documentation up to date: the README and the release checklist must name the current version, and every issue fixed on dev since the last stable release must be listed in both. The steps for each change and each release are in AGENTS.md › Documentation.

## 0.35.1

- Documentation only: the README (development candidate, roadmap, what is on dev) and the release checklist are up to date for 0.35.x-dev.

## 0.35.0

- **Charging stops on the way** (Plan, off by default): when a trip needs more than the battery holds, the day's details under Looking ahead suggest up to three public charging stations along the route, with how much to charge there. Choose the countries (Netherlands, Belgium), preferred operators, connector, minimum power, maximum detour and the level below which a stop is suggested. Station data comes from Open Charge Map with your own free API key; the route line goes to OSRM and Open Charge Map, nothing else. Only when Trip distances may go online. The data is not live. (#37)

## 0.34.1

- **Trip distances and privacy** (Plan): choose what may be sent to look up a trip's distance: the OpenStreetMap public services, your own Nominatim/OSRM servers, offline (zones, distances you enter, places looked up before), or off. The page says exactly what goes where. A new install sends nothing until you choose; an older install keeps OpenStreetMap and shows a notice until you confirm. My places can have a distance (km one way) instead of an address. (#31)
- **Forecast price basis** (Settings › Prices): what the forecast price is (excl. VAT, incl. VAT, all-in) must be chosen and is no longer copied from the real prices, so an all-in forecast does not get VAT a second time. Test shows how one forecast price is built and compares an hour that has both a real and a forecast price, with a warning when VAT looks applied twice or not at all. (#26)

## 0.34.0

- Stable release of 0.33.1 through 0.33.7.
- **Looking ahead: 7, 14 or 30 days**, with days after the last known price marked as an estimate (#4).
- **Tibber with more homes, Nord Pool with more areas**: choose yours under Settings › Prices (#16).
- **Nord Pool from HACS** works next to Home Assistant's own Nord Pool integration (#17).
- **Charge now keeps its priority** when chargers share the connection (#35).
- Tested against Home Assistant 2026.10.4.

## 0.33.7

- Tests now run against Home Assistant 2026.10.4. No app changes were needed.

## 0.33.6

- **Looking ahead: 7, 14 or 30 days.** Choose it above the list on Home; this browser remembers it. Plan follows the same choice. Days after the last known price are marked **estimate**, with a note until when prices are known. The calendar is now read 31 days ahead. (#4)

## 0.33.5

- Privacy: the remaining real place names in tests and the changelog were replaced with made-up ones.

## 0.33.4

- Nord Pool: an empty answer for tomorrow (before the prices are published) means no prices for that day, not a missing area. Test: Nord Pool answers per date. (#16)

## 0.33.3

- **Tibber with more homes, Nord Pool with more areas**: choose yours under Settings › Prices (after Test). Before, the app always used the first one in the answer, which could be another home's or area's prices. With only one, nothing changes. A chosen home or area that disappears gives a clear error instead of other prices. (#16)

## 0.33.2

- **Nord Pool from HACS works**: the app no longer offers Home Assistant's Nord Pool price action when only the HACS integration (same name) is installed, and its sensor with `raw_today`/`raw_tomorrow` is offered instead of hidden. The unit comes from the sensor's currency and unit, and VAT is assumed included, as that integration does by default. An action source is only offered when Home Assistant has that action. (#17)

## 0.33.1

- **Charge now keeps its priority** when sharing the connection between chargers, also while that car is below its minimum. Before, the minimum rule gave the charging reason and Charge now was not seen, so the car could stay second. (#35)

## 0.32.24

- Duplicate detection accepts the app's millisecond start times as well as Home Assistant calendar timestamps, so both preview and writing use the same trip identity. (#38)

## 0.32.23

- Changing the calendar-writing language no longer creates the same trip again. Duplicate checks keep different destinations, car tags and actual start times separate, including the repeated winter-time hour. (#38)
- Added contribution guidance under the existing MIT license, retaining third-party notices and matching package license metadata. (#32)
- Updated the candidate version and release notes, and brought main's prioritized GitHub roadmap onto dev so the next release preserves it.

## 0.32.22

- Tests: the checks for "Add trip" now expect the new default (English when Home Assistant is not in Dutch).

## 0.32.21

- **Language for trips the app adds** (Plan › Departures › Calendar): English ("To Work", "target: 80 precondition: no") or Dutch ("Naar Werk", "doel: 80 precondition: nee"). The default follows the language of Home Assistant. Reading still understands both, also mixed in one calendar.
- The Documentation tab has a new section **Calendar words** with every word the app reads and writes, in English and Dutch.
- Examples in the app and the documentation are now in English.
- Real addresses and company names in examples, tests and code comments were replaced with made-up ones.

## 0.32.20

- Public diagnostics retain an identifier's domain only when it is a known Home Assistant domain; a private/custom namespace is anonymised completely. (#20)

## 0.32.19

- Refreshing one charger now rebuilds every charger plan before the shared battery decision, including immediately after adding a second charger or changing settings. Regression checks reverse primary/secondary roles and require non-zero demand from both cars. (#11)

## 0.32.18

- The native-reserve regression check allows the stronger reserve used to stop discharging, while still requiring the original zero reserve to be restored. (#9, #19)

## 0.32.17

- The partial-price regression check now verifies loaded forecasts independently of the chart's departure horizon, so it also works later in the day.

- Huawei forced-power requests now respect the user's original power cap instead of requesting more than the integration accepts. (#9, #19)
- The new recovery integration test compares numeric simulator state as a number, matching how Home Assistant reports number entities as text. (#9)

## 0.32.16

- Battery control now checks fresh live levels and stops charging/discharging before app bounds, using available native targets without lowering an existing reserve or raising an existing ceiling. Unsupported stop capabilities block control with an explanation. Timed control leases are shorter. (#19)
- Every battery setting the app writes is saved before the write and restored to its original value, including modes, zero reserves and non-default power limits. Failed or unconfirmed restoration remains pending across restart. Older records without originals require explicit manual recovery. (#9)
- One site-level battery decision now includes all enabled chargers' measured/requested charging and all EV plans, including a secondary or externally started charger. Unknown energy origin is not counted as stored solar. (#11)
- Public diagnostics now use an allowlist, consistent anonymous identifiers and structured decisions. Free text, private settings fields and raw logs are omitted. Preview the exact report before downloading; private settings backups remain separate. (#20)

## 0.32.15

- Solar sensor forecasts now integrate the actual period duration, split energy across hour boundaries and merge today/tomorrow lists. Overlapping representations prefer finer periods instead of counting them twice. (#12)
- Explicit kWh prices keep their value, even above 5 or below -5. MWh and cents are converted only from their declared unit. Missing/unsupported units and an explicit currency mismatch now require correcting the source instead of guessing a conversion. (#15)

## 0.32.14

- The battery bar now uses the actual level for its color: empty red, middle yellow, full green. The target marker, fill width and readiness status keep their own meaning; unknown levels are not shown as empty. (#36)
- On a temporary calendar failure, the app keeps locally confirmed events for up to 24 hours, including after restart. Home and Plan show when the source was last confirmed, and a problem notification can be sent through the existing notification settings. Successful changes or cancellations replace the old events immediately. (#24)

## 0.32.13

- The new connection-sharing integration tests now disable the first car's minimum rule before selecting Charge now, so the test reaches the intended first-priority allocation. Application behavior is unchanged. (#5, #22)

## 0.32.12

- Connection sharing pauses any charger that cannot fit, including the first charger and start/stop-only models. A capacity pause also takes precedence over the manual-start grace period. (#5)
- Connection sharing uses the configured import/export sign, also with solar control off, through the same net-power reader as solar. (#22)
- Home distinguishes skipped price data from a failed price source. A combined source gives each warning once, with the affected time and source; valid prices remain in use. This does not repair missing timestamps in the source itself. (#34)

## 0.32.11

- Made the stale-car integration test establish its plug-in session before taking the trusted reading, and allow enough charging time for the displayed energy precision. The new failure/restart suite, all hardware-fixture matrices and Core compatibility already pass. Application behaviour is unchanged. (#13)

## 0.32.10

- The new recovery harness now supplies the calendar defaults required by the departures API. The stale-car regression uses a recent in-session reading far enough back to show delivered energy at the displayed 0.01 kWh precision. Only test setup changed. (#7, #8, #13)

## 0.32.9

- Corrected the weekly-schedule setup in the new real-app recovery tests, so failure and restart scenarios reach the controller. (#7, #8)
- The test-plan workflow now refuses to publish old results over a newer code revision.

## 0.32.8

- Price times: the repeated winter-time hour stays distinct when the source supplies UTC offsets. Ambiguous or nonexistent local clock times are skipped with a warning; day coverage uses 23, 24 or 25 real hours. (#18)
- Missing, blank and boolean prices are no longer treated as free energy. Real zero and negative prices still work. (#14)
- A followed current limit of 0–5 A now pauses charging, also for Charge now, preconditioning and Ready Guard. Live limits are checked between plan refreshes. (#6)
- Required current limits are applied before charging is enabled. Phase changes pause the charger first, wait for the load to stop, and wait for the charger to settle. A failed required command keeps charging paused and is retried. (#7)
- The app saves its current, phase and battery-control ownership before sending commands, so it can recover after a crash or update. A battery release that fails is kept for recovery. Original battery-limit restoration is still tracked separately in #9. (#8)
- Failed battery transitions are retried at the next control step instead of being hidden for 15–30 minutes. (#10)
- An estimated car level only uses energy from that car's observed session on that charger. A trip, car change or restart breaks that continuity. Ready Guard does not say Ready now from an estimate. (#13)
- Documentation: custom forecast price bases and DST timestamps, known public-beta limitations, and a release checklist. Added regression and real-app restart/failure checks to GitHub Actions.


## 0.32.7

- Roadmap: looking ahead 7, 14 or 30 days. Only the README changed, not the app. (#4)

## 0.32.6

- Plan page: after a Yes to charging more for a trip, **Next departure** and **Trips from your calendar** now show the raised target (for example 100 %, "was 85 %"), the same as Home. Before, the Plan page still showed the calendar target. Only the display changed, not the planning. (#3)

## 0.32.5

- Test Y13: the last step only removes Sport from the calendar, without a new place, so no route has to be looked up in the middle of it. Only the test changed, not the app. (#2)

## 0.32.4

- Test Y13 (ask to charge more): with a car that has a range sensor, the use per km comes from that sensor, so a lower kWh/100 km did not make the trip cheaper. The test now moves the trips to nearer places instead. Only the test changed, not the app. (#2)

## 0.32.3

- Test Y13 (ask to charge more) now also works with a smaller battery, where the first question is already 100 %. Only the test changed, not the app. (#2)

## 0.32.2

- Volvo: "Charging connection status" is no longer taken as the charging sensor (it is the plug); "Charging status" is.
- Hyundai / Kia: a car saved before the app knew the charge limit now also gets the AC limit, not the DC limit.
- Test fix: the cars run counted the car's limit only after the first plan, when it had already been set.

## 0.32.1

- **Better recognition of cars** (Settings › Vehicle › Find): checked against the real entity names of 10 car integrations, read from their source code. Fixed:
  - **Tesla** (Tesla Fleet, Teslemetry, Tessie): the "Charge cable" sensor is now found as the plug sensor.
  - **Volkswagen ID**: the battery level is "State of Charge", no longer "Target State of Charge"; the charge limit ("Target State Of Charge") is found; the plug is "Plug Connection State", not "Auto Unlock Plug When Charged".
  - **Hyundai / Kia**: the AC charge limit is used, not the DC limit.
  - **Volvo** and **Polestar**: "Charging connection status" / "Charger Connection Status" is found as the plug, and Volvo's "Distance to empty battery" as the range.
  - **Mercedes-Benz**: "Max State of Charge" is found as the (read-only) charge limit, and is no longer taken as the battery level.
  - The electric range comes before a total range (hybrids), and an on/off charging sensor before a status text.
- A car's plug sensor that says "connected" / "disconnected" or "plugged" / "unplugged" now counts, not only on/off.
- Tests: a new unit test for every car integration (`tests/cars.test.js`), and a new run in GitHub Actions with each car and an Easee: found, battery level, charge limit, charging and only its own commands.
- Tests now run against Home Assistant 2026.10.3.
## 0.30.23

- Fix, Ask to charge more when a trip needs it: after a Yes, the raised target now **goes down again when the trip gets shorter**. Before, it stayed, so the car could still be charged to 100 % after you removed a place from the calendar. Now the app keeps checking what the trip costs: costs less, the target goes down to what is needed (never below the target from the calendar or schedule); not needed any more, the Yes ends and the normal target counts again. An open question that is no longer needed is removed from Home. The trip grows again: you get the question again, and "No" there now keeps your own target (from the calendar or schedule), not the raised one. Test Y13. (#2)

## 0.30.22

- Look ahead, more places in a row: each place now shows the level **when the car arrives there**, after the drive to it, with the place it comes from ("~223 km from Gym (leaves with 41.5%, arrives with −38%)"). Before, a place showed the level when leaving the place before, so a long drive looked almost free. Back home shows the last drive too. Test Y12. (#1)

## 0.30.21

- New option in Settings › Rules: **Ask to charge more when a trip needs it** (off by default). When the next trip costs more than your target leaves room for, plus a reserve to be back home with (default 10 %), you get one question on your phone: "Charge to 95% for this trip?", with **Yes** and **No** buttons. Home shows the same question. Only Yes raises the target, for that one trip. No, or no answer: the target stays.
- The app now listens for taps on its own notification buttons (only that event; it changes nothing in Home Assistant). New message "A trip needs more charge" under Action needed. Test Y13.

## 0.30.20

- Look ahead: the level after a trip can now be **below 0 %**. Before, the timeline stopped at 0 %, so you could not see how much the battery falls short. Now it shows for example −12 %, with "The battery runs out on this trip: about 12 % short". The next charging plan still starts from 0 %. Test Y12.

## 0.30.19

- Look ahead: **more places in a row**. When the next calendar trip starts before or when the trip before ends, and it is not a trip home, the car does not come home in between. Example: "Naar Werk" 06:00–16:30 (Rivertown), then "Naar Gym" 16:30–20:30, then "Naar Thuis": the trip is now home → Rivertown → Gym → home. The part to Gym is the distance from Rivertown, not from home, and no charging at home is expected while the car is away. Before, the app saw Werk as there and back and planned charging at home at 11:00, and a trip that started exactly when the one before ended was left out.
- The timeline shows the next place as its own row (with the level when the car leaves there), the day line as "Werk → Gym", and a warning when the car is back below 10 %.
- Learning from trips counts the whole trip. Test Y12.

## 0.30.18

- The price chart on Home can look further back: choose **12 h**, **24 h**, **3 days** or **7 days** above the chart (the same as in Smart Heating Planner and Smart Ventilation). This browser remembers the choice. The part after now (the plan) stays the same.
- The older part shows the prices from the app's price history (or the fixed tariff) and, in yellow, the blocks the car really charged in (from the charger power sensor; Home Assistant keeps those 5-minute values for 10 days). Older prices are there from the moment the app stored them.
- New: `GET /api/past` (only reading). Test E11.
- Test S3 (solar) no longer fails in the afternoon when there is still some sun left today.

## 0.30.17

- New option in Settings › Rules: **Restart the car when it takes no power** (off by default). On Tuesday morning the Renault had ended its session at 80 % at night and did not start again after the app raised its limit to 100 % at 07:00: the charger was on and ready (`ready_to_charge`), but the car asked for no power. Changing the limit once more started it. With this option on, the app does that itself: when it wants to charge and no power flows for 2 minutes, it sets the car's limit one step lower and back. At most once every 30 minutes; shown under Why? on Home and in the log
- Docs: the new option
- Tests: settings test J6c (the fake Home Assistant can now play a car that does not start)

## 0.30.16

- Unsaved changes in Settings are no longer lost without warning. While a settings page has changes that are not saved, an orange bar shows **Save** and **Discard**. Leaving the page (another tab, another charger) first asks: save, discard or stay
- Fix: a settings page reloaded itself every 30 seconds when the cursor was not in a field, and that undid changes that were not saved yet. A page with unsaved changes is no longer reloaded
- A change only counts as saved when the app said it was saved. When saving fails, the bar stays and shows why
- The same guard (`unsaved.js`) is used in Smart Heating Planner and Smart Ventilation
- Tests: settings test A2

## 0.30.15

- **Why?** under the charging status on Home: the facts behind it, as the app sees them at the last check. What the app wants and why, the charger switch (on/off and since when), the charger's status in its own words with what it means, the power now, the car (plugged in, battery, charge limit, target), Battery care, Ready Guard and the next planned charging
- When the app wants to charge and the charger is on, but no power flows for more than a minute, the status now says **"The charger is on, but the car takes no power"**, with the charger's status and since when it is on, instead of "Starting to charge" for as long as it lasts
- Docs: Why? and the new status
- Tests: chargestate

## 0.30.14

- Fix: tapping a notification on an Android phone showed "Unable to connect to Home Assistant". It now opens the Smart Charging page from the sidebar

## 0.30.13

- The charging status on Home now says **"Battery care · charging starts at 09:36"** while the car stays at the care level (for example 80 %) until the last hours before the departure. Before, it could say "Starting to charge" when the charger was on but the car did not take power because of Battery care
- Docs: the charging status during Battery care
- Tests: chargestate

## 0.30.12

- Tapping a notification on your phone now opens the Smart Charging page instead of the Home Assistant home screen. Only for the Home Assistant phone app (`notify.mobile_app_…`); other notify actions get the message as before
- Docs: what a tap on a notification opens
- Tests: settings test H2b

## 0.30.11

- Looking ahead on Home is shorter: **one line per day** with the charging, the trips (with their times) and the battery level when leaving and when back, for example "Tue 20 · ⚡ 02:00 to 100% · Main Street 11:00–16:00 · 100% → 32%". Tap a day for all its details, as before. A day where the battery falls short is orange
- Docs: Looking ahead per day

## 0.30.10

- Fix: a trip home in the calendar ("Naar huis", "Naar Thuis", "Home", "Naar Home", "Going home", or your home as location) was taken as a departure when it was the next event, for example "Naar huis 16:30 · target 80%" while the car was at work. A trip home is never a departure now
- Fix: with the car away and a trip home in the calendar, the plan charged while the car was still away (for example 13:00–15:00, back at 17:30). Charging is now planned only from when the car is back, and Looking ahead starts with "Back home"
- Because of the first fix, Looking ahead again knows the battery level after each trip (it showed "?" everywhere)
- Docs: trips home and the car being away
- Tests: settings test Y11

## 0.30.9

- Tests: the app is now tested against Home Assistant Core 2026.10.2 (was 2026.10.1), and the fake Home Assistant reports 2026.10.2

## 0.30.8

- New: **Just turn it on** on Home (under Charge now). One tap and the charger charges right away: no goal, no cheap hours, no car data. For a visitor's car or any car the app does not know. It keeps charging until you press Stop or the car is unplugged; a full car stops by itself
- While it is on, the app does not change your own car's charge limit and does not learn a trip from the plugging in and out. The chart and Plan details show no plan meanwhile; the status on top says "Charge now: on until you press Stop or unplug"
- Docs: Just turn it on
- Tests: settings test J6b, charging status (chargestate)

## 0.30.7

- Home › Show plan table now also lists **every planned block**: its price, the energy, and whether the whole block is used. A block that is only partly needed shows when it really charges (for example "partly: 11:22–11:30, 8 of 15 min"), with a short explanation why charging starts at that time
- Plan tables on phones: the numbers no longer touch each other
- Docs: the plan table per block

## 0.30.6

- Fix: some charger status texts were read wrongly. Wallbox **Locked** and OCPP / Alfen **Reserved** (no car) counted as a car plugged in; now they do not. Alfen **Solar Charging** now counts as charging, **Charging Non Charging** and **Not Charging** as not charging
- Fix: a charger that reports a problem (Peblar fault or invalid, OCPP Faulted, Alfen errors and Off, go-e Unknown/Error, Wallbox Updating, …) counted as a car plugged in. Now it counts as a charger problem: the status on Home turns orange ("Charger reports a problem", with the charger's own words), and the app pauses charging after 2 minutes, as with an unavailable charger
- Fix: with more chargers, switching charger while Home was still loading could show the plan of the charger before. A manual Refresh is also no longer overtaken by the automatic reload
- Fix: the time of the last notification (Settings › Notifications) is shown in Home Assistant's time zone, like the rest of the page
- Fix: when saving a battery level you entered by hand failed, nothing was shown; now the error is shown
- Docs: the charger status texts, a charger that reports a problem
- Tests: the full status lists of Easee, Zaptec, Alfen, Wallbox, go-e (marq24), Peblar, OCPP and Ohme, taken from their integrations, and their problem texts (brands); the status card for a charger problem (chargestate)

## 0.30.5

- Fix: below your minimum, Battery care was off for the rest of the plan (for example to 100 % in the cheapest hours, days before the departure). Now the minimum comes first, and the part above the care level still waits for the last hours before the departure
- Fix: a minimum above the departure's target (for example minimum 40 %, target 30 %): the charger charged to 40 %, but the plan, the chart and Looking ahead stopped at 30 %. They now show the minimum too (not above the car's own charge limit)
- Fix: a notification that reached no phone still counted as sent, so it was held back for hours (Ready Guard 6 hours). Now it is tried again at the next check
- Fix: in Looking ahead, the minimum after a trip could run past the next departure on a slow charger; it now stops at the departure
- Docs: Battery care with the minimum, a minimum above the target, notifications that are tried again
- Tests: new notify.test.js; minimum with Battery care and minimum until the departure (forecast)

## 0.30.4

- Fix: with an on/off sensor as charger status, "off" counted as a car plugged in (since 0.30.1), and a plug sensor that was "on" counted as charging, so the app never sent "start". Now a plug sensor says plugged in or not; a charging sensor says charging or not, and the car's own sensor says whether it is plugged in
- Fix: "Always charge below a minimum" with a maximum price kept charging when the price went above that maximum, sometimes for hours (the minimum part was taken as a normal planned block and locked). Now that part follows the minimum rule only: it stops when the price is too high or the minimum is reached. The minimum is also planned only in blocks at or below the maximum price
- Docs: on/off sensor as charger status; the minimum with a maximum price
- Tests: on/off status sensors (brands), minimum and maximum price (forecast, reliability)

## 0.30.3

- Fix: the charging status on top of Home showed the plan's target (for example "21% → 80%") while the car was only charging to your minimum. Below your minimum it now says **Charging to your minimum**, "21% → 40%", ready when the minimum is reached, and "your minimum first, then the plan"
- With Charge now or Quick minimum to a level, the status shows that level and when it is reached, and which of the two it is
- Docs: the charging status card on Home, its colours and what it charges to
- Tests: two checks in chargestate.test.js

## 0.30.2

- Tests: "plugged in" is now checked for all 10 charger brands (Easee, Zaptec, Alfen, Wallbox, go-e ×2, Peblar, OCPP, Ohme, Tesla Wall Connector), every status text, each with the car's own sensor on and off. The charger saying "connected" wins; otherwise the car's sensor counts

## 0.30.1

- Fix: just after plugging in, Home still said the car was not plugged in. The app trusted the car's own "Plugged in" sensor first, and that comes through the car's cloud (Renault, MySkoda), often minutes later. Now a charger that says a car is connected wins, so the app sees it right away. The car's sensor still counts when the charger cannot tell
- Tests: settings test V5

## 0.29.20

- The price chart uses the full width. Quick choices sits beside Plan details below the chart, and below it on phones.

## 0.29.19

- The price chart now follows the timeline up to 7 days ahead, as far as prices are available. Minimum charging after a later trip (purple) and the rest of the expected charging (orange) stay visible instead of being cut off after 3 days.
- Test: settings test Y10 checks minimum charging on day 4 and the later charging before day 6.

## 0.29.18

- **Refresh on Home also fetches the calendar**: it first asks Home Assistant to fetch the departures calendar again (`homeassistant.update_entity`, only for that calendar), then calculates the plan. A trip you just added in Google Calendar is in the plan right away, like the refresh button on your own dashboard. The automatic recalculation does not do this
- Docs: why a trip added in Google Calendar takes a few minutes, and step by step how to let Home Assistant fetch the calendar every 5 minutes (or with a dashboard button)
- Tests: settings test U5b (the fake Google calendar only shows a new trip after it is fetched again)

## 0.29.17

- **Charging status in colour**: ready **green**, charging **red**, waiting **yellow**, anything in the way **orange**, not connected or nothing to do **grey**.
- More states: **Ready Guard charging**, **Charging on solar**, **Waiting for the sun**, **Waiting for the other charger**, **Charger not reachable**, **Car not reachable**, **The charger did not start**, **Cannot plan**, and **Advice only** when Allow control is off.
- Tests: charging status checks (every state and colour); settings test J8.

## 0.29.16

- **Charging status on top of Home**: one clear line with what the charger does right now (checked every minute): **Charging now** (power, level, ready around), **Not charging now · starts at 12:00**, **Ready**, **Car not connected**, or what is in the way.
- Fix: with "Don't change the car's charge limit" on and the car's limit below your trip (for example 80 % for a trip that needs 100 %), the app quietly planned to 80 % and said "Battery is at the target". Now Home and Ready Guard say **"Car's charge limit is 80 %"** (action needed) and you get the notification "Ready Guard needs you", with how to fix it.
- Ready Guard: a cheapest plan that starts after the latest safe start now says **"Ready Guard starts earlier"** instead of "On track".
- Tests: Ready Guard checks for both; settings test J8.

## 0.29.15

- **The minimum after a trip**: with "Always charge when the battery is below a minimum" on and the car expected back below it (for example back at 26 % with a minimum of 40 %), the timeline and the chart now show that the car charges right away to the minimum when it is back (purple), and the rest in the cheapest hours (orange). Before, all of it was planned in the cheapest hours, which is not what happens
- A block that is partly for the minimum counts each part on its own line in the timeline
- Tests: the real Home Assistant Core check now uses **2026.10.1**; settings test Y9

## 0.29.14

- **The minimum in purple in the chart**: charging for a minimum has its own colour. That is: "Always charge when the battery is below a minimum" (Settings › Rules), **Quick minimum** on Home, and the minimum before an earlier departure with **Ready for**. The legend shows "Minimum (40%)"; the tooltip says how much of a block is for the minimum
- Below the minimum the plan now shows what really happens: that part is charged right away, the rest in the cheapest hours (before, the plan did not show the immediate charging)
- The home battery is **turquoise** now (in the chart and on its page), so it does not look like the minimum
- Docs: "Default minimum for the quick choices" is the starting level for the quick choices, not a switch
- Tests: settings tests G2b, J3, J5b and planner checks

## 0.29.13

- The app has an icon and a logo in Home Assistant: a charging pole with a price chart on its screen (cheap hours green, expensive hours red).

## 0.29.12

- **Prices and plan shows what was charged**: past blocks in which the charger really charged are now **yellow**, with the kWh in the tooltip. Read from the charger power sensor (Home Assistant's 5-minute statistics)
- The chart now always reaches back at least **12 hours**, also early in the morning: yesterday's prices come from the price history the app keeps (as far as it has them)
- Fix: when a trip distance came in while the plan was being calculated, the plan could keep showing the old estimate until the next refresh
- Tests: settings test E10

## 0.29.11

- **Notifications to more than one phone**: add recipients in Settings › Notifications, each with its own notify action (a phone or a notify group)
- Per recipient: **which messages**, in five groups (Problems, Action needed, Car, Start and pause, Home battery). A group switch turns the whole group on or off; open it to choose message by message (16 messages)
- Per recipient, with more than one car: **which cars**. A message about a car only goes to the recipients of that car, for example your own car to you and the other car to your partner, or both cars to both
- **Send test** per recipient, and the last message per recipient
- Your current notify action becomes recipient "My phone" with the same messages as before. "Notify every start and pause" in the Configuration tab is only used for that, once
- Recipients are part of the settings export and import
- Tests: settings tests H4, H5, J11 and W9

## 0.29.10

- Fix: with the car's range sensor, later trips in the timeline cost far too much (Naar Werk 93 % instead of about 47 %, so "back home 0 %"). The range is the range at the battery level now, but it was divided by the level when leaving (80 %). Now the use per km always comes from the level now, so the same distance costs the same every time
- Tests: settings test Y8

## 0.29.9

- **Zones in Home Assistant** are used as places, automatically: a zone "Werk" makes "Naar Werk" (location "Werk", or a title "Naar Werk" with "Northwind Labs" as location) show what the trip costs, with the zone's GPS position. No address needed
- Plan › My places lists the zones the app found; a name in My places goes before a zone with the same name. The Home zone is your home
- Docs: which place a trip goes to (location, address, title, zone, My places)
- Tests: settings test Y7 and a tripcost check

## 0.29.8

- **My places** (Plan): give names you use in the calendar an address, for example "Werk" → "Industrieweg 10, Rivertown". A trip whose location is that name ("Werk", "Northwind Labs"), or whose title is "Naar Werk", then shows what it costs, and the timeline knows the battery level when you are back. A real address in the event still wins
- When the distance of a trip is not known, Home says why ("Not an address", "not found on OpenStreetMap") and offers **Add "Werk" to My places**, which opens Plan with the name filled in
- My places are part of the settings export and import
- Tests: settings test Y6 and a tripcost check

## 0.29.7

- **Looking ahead is now a timeline** of the coming days (up to 7 days, 6 departures), in the order things happen: charging (blue, the real plan), leaving (target and what the trip costs), back home (with about how much battery), expected charging (orange), leaving again, … The battery level is on the right of each step. Replaces "Next stop" and "Next goal", which repeated Ready Guard and were hard to follow
- **The chart** goes on past the departure to the expected charging (at most 3 days ahead): expected charging in orange, the time the car is away shaded ("away"), later departures as orange dashed lines with their target
- A trip that costs more than the battery holds says so ("charge on the way")
- Tests: settings test Y5 (a week with trips, back home and expected charging)

## 0.29.6

- Fix: a trip added with **Add trip** did not show up on Plan and under Looking ahead until the next refresh (up to 5 minutes). Now it counts right away
- Fix: when OpenStreetMap has found an address (or the route), Plan and Home show what the trip costs right away instead of "Looking up the distance…" until the next refresh
- Fix: with the calendar read by keyword ("EV"), a trip added by the app was not read back (it has "doel: 80" but not the keyword). Events with "doel:" or "target:" in the description now always count
- Add trip is refused when the calendar is not used for departures (the trip would never count); the form already hid itself then
- Add trip: optional **Back home at**: the event lasts until then, so Looking ahead knows when the car is back (without it: 15 minutes, so the car was "back" right after leaving)
- With one car Add trip has no car to choose: the trip is for that car (the **For** choice only appears with more than one car)
- Tests: group U, Add trip for real (written to the calendar, shown right away on Plan and Home, duplicates, keyword calendar, calendar off, more cars)

## 0.29.5

- **Test plan written automatically**: after every push GitHub runs all tests and writes `tests/TESTPLAN.md` from the results (settings, every unit test with every check, and the charger × battery matrix), and saves it in the branch when it changed. The plan can no longer fall behind the code
- `node tests/testplan.js all` does the same on your own computer
- The test plan now also lists the unit tests (more cars, more chargers, look ahead, Ready Guard, …) and has a summary at the top; doubled lines are gone
- The saved test plan is a small extra commit by GitHub ("Test plan: results of …"); pull before pushing again
- The results of each test run are also shown on the run's summary page in GitHub Actions

## 0.29.4

- Fix: looking ahead took a trip home **after another trip** as the way back. Example: Lakeside on Sunday, then Naar Werk and Naar Thuis on Monday: the car was "back" on Monday 16:45 and Monday's Naar Werk was skipped as next goal. Now only the very next calendar trip counts as the way back, and only when it is a trip home; otherwise the trip is counted there and back and the car is back at the end of its event
- A trip to your own home address (within 1 km of the home in Home Assistant) counts as a trip home, like "Thuis"
- Addresses with a company or place name in front ("Northwind Labs, Industrieweg 10, …") are found: when OpenStreetMap does not find the whole text, the app tries again without the first part
- Plan shows "Address not found on OpenStreetMap" for a trip whose address cannot be found
- Tests: settings test Y2b (this calendar)

## 0.29.3

- Ready Guard's **Expected ready** time now follows the end of the actual scheduled charging blocks instead of pretending charging starts continuously right now
- The uninterrupted charging estimate remains separate and is still used internally when Ready Guard must take over

## 0.29.2

- **Apple iCloud calendars** (Home Assistant 2026.10+: each iCloud calendar is a calendar entity) work for departures like any other calendar: "doel: 80", "precondition: ja" and "auto: …" are read from the event
- iCloud calendars are read only in Home Assistant: the calendar list marks read-only calendars, and Add trip says so (and refuses with a clear reason) instead of failing; add those trips in the calendar app itself. The app checks the calendar's "create event" feature, so this works for every read-only calendar
- Docs: which calendars work
- Tests: settings test Z1 (departure from a read-only iCloud calendar, adding refused)

## 0.29.1

- Looking ahead now separates **Next stop** (the first upcoming trip, including its required battery level) from **Next goal** (the departure after the car is back). An extra calendar trip such as Harbourtown therefore moves in front of a later 100% trip automatically
- The fast Home Assistant simulator now reports Core 2026.10.0
- A separate free GitHub Actions compatibility test starts a real, isolated Home Assistant Core 2026.10.0 container every Monday, on relevant `dev` changes and on demand. It checks the WebSocket contracts and the app's vehicle, charger, grid, price, control and solar discovery routes

## 0.29.0

- **Looking ahead**: Home shows the **next goal** after the coming departure, also when the current target is already reached and also when the prices for then are not known yet
- **What a trip costs**: for a calendar trip with an address in its location, the distance by road (OpenStreetMap: Nominatim and OSRM; the straight line × 1.3 when no route is found) and the battery % there and back (+10 % margin). A later trip home in the calendar ("Naar Thuis", or to "Thuis") is used as the way back
- The expected battery level when the car is back, and the expected charging for the next goal from then, in **orange** in the chart (with a "next goal" marker); the card is orange when the car is expected back below the next goal. An expectation only: nothing is steered by it
- Use per km, best first: learned from your own trips (battery level when the car leaves and when it is back), the car's range sensor, or the new **Use per 100 km** in Settings › Vehicle (default 18 kWh/100 km)
- The Plan tab shows the distance and % per calendar trip
- Home location and country from Home Assistant (Settings → System → General); every address is looked up once and remembered (places.json), one lookup per second
- Tests: settings test group Y (next goal with a reached target, trip cost, return trip, no route, not an address) and tests/tripcost.test.js

## 0.28.1

- **Battery care** (Settings › Rules, on by default): for a target above 80 % (for example 100 % for a long trip), the app charges up to 80 % whenever it is cheapest and the rest only in the last 4 hours before departure, so the battery does not stand full for days. The level (50–95 %) and the hours (1–24) can be set; when the rest needs more time, it starts earlier
- The car's own charge limit follows: 80 % until the last hours, then the target. Charge now and solar charging (its own "up to" level) still go higher right away
- Home › Plan details explains it ("Battery care: up to 80 % when it is cheapest; the last part to 100 % from Sun 02:00")
- Tests: settings test J13 (up to 80 % in the cheap night, the rest from 19:00, car limit 80 %; off: everything in the night)
- Documentation: the README has an overview of every feature and option (where to find it and its default); DOCS.md (the Documentation tab) explains Ready Guard, Battery care, more cars and more chargers, and uses the new page names (Plan, Activity)

## 0.28.0

- **More than one charger** (an option, off by default): Settings › Charger › "I have more than one charger". With it off, nothing changes
- With it on: add up to 4 chargers. Every charger has its own plan, Charge now, Ready for, charging mode, control, start/stop and current method, and log. A bar at the top chooses the charger that Home, Plan, Rules and Activity show
- Every charger can have a usual car. The app finds the car on each charger from the cars' plug sensors; a car that another charger already has is not a candidate, so the cars can also be the other way round. With nothing plugged in, a charger plans for its usual car
- **Sharing the connection**: when the main fuse is too small for all chargers, the car with the least room to spare goes first: the earliest "latest safe start" (Ready Guard: what it still needs and when it leaves). So a car that leaves later for a long trip can go before a car that leaves early but needs little. Charge now goes before everything, then a car below its minimum or preconditioning, then a car Ready Guard protects
- What is left is shared fairly by the other chargers (at least 6 A each, where the current can be set); a charger that can only start and stop charges with its full current or waits. Free current = main fuse − what the house uses now (grid meter minus the chargers) − 1 A. With a load balancer (Settings › Grid) the load balancer shares and the app does not limit
- Solar: only the car that goes first charges on the sun. The home battery and the Easee Equalizer are steered by the first charger
- Home shows all chargers at a glance: which car, its target, whether it charges, waits or goes first, and how much current is free
- Notifications name the charger; the first charger keeps sensor.smart_charging_*, another charger gets sensor.smart_charging_<charger>_*
- The checklist says how the connection is shared (or that the grid meter and main fuse are needed)
- Export/import and diagnostics include the chargers, the option and the last sharing
- Internal: everything the app keeps per charger lives in a scope per charger (scope.js); the first charger keeps its old files
- Tests: settings test group X (option off, adding a charger, a plan per charger, sharing 16 A + 6 A, waiting when the house uses more, cars the other way round, sensors per charger, turning it off) and tests/sharing.test.js

## 0.27.1

- **One calendar for more cars**: "auto: renault" or "car: EV6" in a calendar event says which car the trip is for (Dutch and English both work, also "vehicle:" and "voertuig:"). A trip without it is for every car. The car is found by its new "Name in the calendar" (Settings › Vehicle), its name, or its brand when only one car has that brand; a car that is not recognised counts for every car and is marked on Plan
- Adding trips (Plan) has a "For" choice with more cars: the trip gets "auto: …" in the event, or nothing for every car
- "voorverwarmen: ja" / "voorconditioneren: ja" are read like "precondition: ja"
- Tests: settings test group W7b (one calendar, two cars) and calendar checks in tests/activecar.test.js

## 0.27.0

- **More than one car on one charger** (an option, off by default): Settings › Vehicle › "I have more than one car". With it off, nothing changes
- With it on: add up to 6 cars (with or without a car integration) and switch between them in Settings › Vehicle
- The app recognises which car is connected by each car's "Plugged in" sensor. A car without one is recognised when no other car says it is plugged in. When both say they are plugged in (for example one at a public charger), the car that is charging decides; otherwise Home asks which car it is, with one notification
- Home shows the connected car and lets you choose it yourself; your choice holds until the charger is unplugged. With nothing plugged in, the plan is for the last car that was connected
- The plan, Ready Guard, the car's charge limit, "car not reachable" and the checklist follow the connected car. The car's charge limit is never changed while the app is not sure which car is connected
- Departures are shared by all cars, unless a car has its own (Plan › choose the car › "has its own departures"): schedule, calendar, helper and one-off departure per car
- With more than one car, "plugged in" for the charger comes from the charger status, because a car's own plug sensor also says "plugged in" at a public charger
- The status sensor (sensor.smart_charging_status) has the connected car as attribute; diagnostics and export/import include the cars and the option
- Tests: settings test group W (option off, adding a car, recognising the car, asking, your choice, a car without a plug sensor, own departures, turning it off) and tests/activecar.test.js

## 0.26.2

- Plan, Activity and every Settings subpage now share the same Mushroom-style page headers, cards, spacing, controls and responsive layout as Home
- Settings Overview is a clear tile dashboard with status badges and direct links to Vehicle, Charger, Grid, Prices, Solar, Battery, Rules, Notifications and Diagnostics
- Plan uses a compact two-column desktop layout with a prominent next-departure card, clearer forms and mobile-friendly stacking
- Activity gives savings, charging decisions and log tables a stronger visual hierarchy without hiding technical detail
- Forms use consistent inset field tiles, switches, sliders and sticky save actions; status rows and tables use the same card language throughout
- Each functional area has a calm accent colour, including solar, battery, grid, prices and charging rules

## 0.26.1

- **Home rebuilt around one Ready Guard card**: the duplicate status card is gone; technical plan information is available in a compact expandable section
- Desktop uses a focused two-column layout with the price plan on the left and Mushroom-style quick choices on the right; mobile collapses to one column
- Quick choices use clear action tiles, pill controls and a live minimum slider instead of long form-like rows
- Ready Guard only shows relevant facts: an already reached target no longer says "Continuous charging"; the battery bar shows both the current level and target marker
- The chart reserves separate label lanes for now, latest safe start and ready by, so close markers no longer overlap
- Settings use the same card, switch and slider language throughout; battery, solar and control sliders keep their own calm accent colours
- Long durations are readable ("3 d 14 h"), incomplete future prices are described honestly, and an unavailable optional forecast no longer marks an otherwise complete plan at risk
- Tests include the Ready Guard price-forecast regression

## 0.26.0

- **Ready Guard / plan reliability**: every departure now gets an honest status (on track, at risk, action needed or not achievable), based on conservative charging power, connection, battery-data freshness and price coverage
- Ready Guard calculates a latest safe start with at least 30 minutes of margin; once that point is reached it temporarily overrides cheap-hour and solar-only waiting and charges continuously at full power
- Home has a clear Mushroom-style Ready Guard card with target progress, safety facts and the reasons behind the status; the price chart marks the latest safe start
- The full app uses a calmer Mushroom-inspired palette, softer cards and clearer navigation; bounded battery, target, timing and solar settings use touch-friendly sliders with live values
- A Home Assistant sensor exposes Ready Guard state, timing, margin and shortfall for dashboards and automations
- Tests cover Ready Guard decisions, advice-only mode and impossible targets


## 0.25.5

- Reliability: a charger command that Home Assistant rejects or cannot deliver is retried at the next control step instead of being suppressed for 15 minutes
- Reliability: after Home Assistant reconnects, the plan is recalculated immediately before live control resumes
- Storage: Charge now, Ready for, charging mode and remembered car data are saved atomically, preventing partial JSON after a power loss
- Settings import now validates nested structures and rejects malformed backups before anything is changed
- Maintenance: the frontend is split into HTML, CSS and JavaScript; persistence and import validation have their own modules
- Tests: reconnect and failed-command regressions, atomic persistence, syntax checking and minimum line/function/branch coverage


## 0.25.4

- **Import settings in the setup wizard**: a fresh install (for example the dev version) shows the setup wizard first, so Settings › Diagnostics could not be reached. The wizard now has "Have a settings file? Import it instead"; after the import the wizard closes by itself when car, charger and prices are in the file
- Fix: times on the page (for example in the import preview) failed before the first plan was loaded ("Cannot read properties of null (reading 'time_zone')"); they now use the browser's time zone until then

## 0.25.3

- **Export and import settings** (Settings › Diagnostics › Back up or move your settings): all settings of the app in one file (car, charger, grid, prices, departures, rules, solar, home battery, notifications, how to charge). Import shows first what is in the file and what this Home Assistant does not have, and only replaces your settings after you confirm. A car limit, home battery, Equalizer or notify action that is not found here is left out, with the same checks as when you set them by hand. "Allow control" and the other Configuration options are never in the file and never changed by an import
- Use it as a backup, or to move your settings to the test version (dev)
- Tests: settings test group M (export, refused files, import in a fresh install, things this Home Assistant does not have)

## 0.25.2

- **Car not reachable** (the car maker's cloud is down, for every car integration): when the battery level is unavailable or has not been read for longer than "Car data counts as old after" (Settings › Vehicle, default 3 hours), the plan goes on with the last good level plus the energy the charger delivered since. Before, the app stopped deciding ("leave as it is"), so a paused charger stayed paused. With no level known at all, it plans as if the car is at your minimum (or 20 %)
- While the car cannot be reached the app does not send the car's charge limit, and Home shows the estimate and why; one notification when it drops out and one when it is back
- The diagnostics file includes the car data state
- Tests: settings test group V (unavailable, not read for a long time, energy added since, nothing known yet, notifications)

## 0.25.1

- **Download diagnostics** (Settings › Diagnostics › Report a problem): one file with your settings, the control check, what the app found (chargers, cars, batteries, Equalizer, inverters), the entities it uses, the plan, the last decisions and log lines. Names, trip titles, places, e-mail addresses and the notify target are removed; tokens are never in it. Attach it to a bug report on GitHub
- **GitHub**: bug report and idea forms, a pull request checklist, SECURITY.md for private security reports, and all tests run automatically on every push and pull request (Actions → Tests)
- **Stable and test version**: `main` is stable, `dev` is the test version (add the repository with `#dev`). See the README
- The decision order at the top of `controller.js` now includes Charge now and solar
- Tests: settings test L4 (diagnostics, and that personal details are removed)

## 0.25.0

- **Easee Equalizer surplus charging**: with an Easee charger and an Equalizer, Settings › Solar asks who follows the solar surplus: the app, or the Easee Equalizer. With the Equalizer, the app switches its surplus charging on for solar and off for full power (planned blocks, Charge now, the minimum level) with `easee.set_surplus_charging`, keeps the charger on and sends no current or phase commands. When you go back to the app, surplus charging that the app switched on is switched off. With the app following the surplus, the page warns when Equalizer surplus charging is on (they would fight)
- **Home battery and the car: "Between two levels"**: a fourth choice next to Never / Only stored solar power / Always. The battery helps the car from a start level down to a stop level that stays for the house, and starts again only at the start level. Settings › Battery shows the levels on a bar with the level now; Home shows the rule. The battery plan follows the same levels
- Fix: with the Equalizer doing solar the charger is on all day, but the car only charges when there is surplus. The home battery now goes by what the car really does, so it keeps covering the house in the evening
- Tests: Equalizer (settings test S12, S13, T8b, with the old code T8b fails), "between two levels" in the plan and live (T7b), the fake Equalizer waits without sun

## 0.24.5

- **Easee: start and stop with the "Charger enabled" switch** (on/off), now the default start/stop method for Easee. Before, the app chose `easee.action_command` pause/resume, which Easee ignores while the charger is switched off: the charger stayed on "awaiting start". Charging current and phases (solar) still use Easee's own actions. A method you chose yourself in Settings › Charger stays as it is
- Tests: the fake Easee starts and stops with that switch; the matrix test no longer fails on two timing moments (a battery that first protects the car and then follows its plan; a pause that takes one more step)

## 0.24.4

- Home › Quick choices: "Solar" is only shown when solar is set up. Without solar there is nothing to choose there; setting it up stays in Settings › Solar (and in Settings › Overview)

## 0.24.3

- **Fix, Easee**: starting and pausing failed with "value should be a string at 'device_id'". The Easee actions (`action_command`, `set_charger_dynamic_limit`, `set_charger_phase_mode`) have a `device_id` field and no target; the app sent the device as a target, which Home Assistant passes on as a list. The device now goes in the data as text for every integration action with a `device_id` field (as a target only for actions that have one)
- Tests: the fake Home Assistant now checks `device_id` the same way (the old code fails on it); the Easee fixtures follow the integration's real `services.yaml`. The test prices no longer have cheap hours today, so the results no longer depend on the time of day the tests run

## 0.24.2

- **Ready for**: a choice made for a departure (schedule, calendar, helper) ends by itself when that departure is removed, with a notification. Before, it stayed until its time, so the plan kept aiming at a day you no longer leave
- **Ready for**: Home and the Planning tab show when the choice was made and for which departure; the Planning tab has a **Back to normal** button too, and says clearly that the plan uses the choice instead of the next departure
- **Home battery plan, fix**: small discharges were rounded up to a whole 0.25 kWh step, which made "hold" look cheaper than it is. With a short first block or a small house load the plan could hold the battery all day. The plan now reads the value between steps
- Tests: two Ready-for checks in the settings test, a battery plan check for the rounding; settings tests S3 and T6 no longer depend on the time of day

## 0.24.1

- **Home battery and the car**: the battery also stops discharging when the car charges without the app starting it (charging started by the car or the charger itself, or a charger the app cannot steer such as the Tesla Wall Connector). A pause the app just sent counts as stopping
- **Switching to another battery** first puts the previous one back in its own mode, and forgets its saved values (backup reserve, strategy)
- The battery test buttons in Diagnostics also remember the values to put back (Tesla backup reserve, Sessy strategy)
- "No discharging" that a brand does as "hold" is no longer sent again when the reason changes
- Settings › Battery warns when the battery cannot be stopped from discharging into the car (GoodWe, Marstek Local API)
- **New test** `tests/matrix.test.js`: every charger (Easee, Zaptec, Alfen, Wallbox, go-e ×2, Peblar, OCPP, Ohme, Tesla Wall Connector) with every home battery (15 integrations) in the real app: 960 checks. Charger and battery fixtures shared in `tests/fixtures.js`
- Settings test G6 no longer fails depending on the time of day (an earlier started period that is still being finished)

## 0.24.0

**Home battery**: the app plans and steers the home battery next to the car.

- **Settings › Battery**: battery (found automatically), capacity, charging and discharging power, never below / never above, round-trip efficiency, wear per kWh, sign of the power sensor, charging from the grid on/off, "May the home battery charge the car?" (never / only stored solar power / always) and "Who gets the sun first?" (smart / car / battery)
- **Plan**: per price block normal, charge from the grid, hold or no discharging, chosen over the whole period (dynamic programming over the battery level). Charging from the grid only when the difference covers losses and wear. Shown on Home with the expected saving, and in the chart
- **Smart sun**: while the car needs energy, the sun the battery would take counts for the car; the battery holds while the car charges on solar
- **Brands**, tested one by one against the integrations' own entity and action names: Sigenergy, Huawei, SolarEdge, Victron, GoodWe, Tesla (Teslemetry, Fleet), HomeWizard, Marstek (Modbus, Local API), Sessy. Read only: Zonneplan Nexus, Growatt, Anker Solix, EcoFlow, local Powerwall
- **New option Allow home battery control** (off by default): steering only with this and Allow control both on; a separate guard only lets through the battery's own entities and actions
- Diagnostics: battery status and a test button per action; Settings › Overview: a line for the battery
- Tests: `tests/battery.test.js` (15 brands and the plan) and a Home battery group in the settings test for both set-ups

## 0.23.0

**Solar**: charge with your own solar power.

- **Settings › Solar**: forecast (Energy dashboard: Forecast.Solar, Solcast, Open-Meteo; or a sensor), how much of it to count on, house use, the value of your own solar power, charging on surplus (start/stop delay, allowed grid power, "charge with solar up to"), the grid meter's sign, following the surplus with the charging current, switching to one phase, and an optional solar power sensor
- **Home › Quick choices › How to charge**: Price plan, Plan + solar or Solar only, with what happens now ("exporting 1.2 kW · charging on solar at 7 A")
- **No more salderen from 2027**: a kWh of sun is valued at the feed-in compensation (dynamic market price minus feed-in costs, or a fixed amount). The plan only uses the sun for the car when that is cheaper than buying at another time, with taxes included
- **Plan**: per block a solar part (expected surplus at its value) and a grid part. The chart shows the expected sun for the car (dashed line) and blocks on solar in yellow. "One continuous period" never holds back charging on the sun
- **Live**: every minute; starts on enough surplus for 6 A, follows it with the current, stops after too little surplus; phases switch at most every 10 minutes; current and phases go back to the maximum at full-power charging (only what the app changed itself)
- **Chargers, current and phases**: Easee (dynamic limit, phase mode), go-e (amp, psm), Peblar (charge limit, force single phase), Wallbox, Zaptec, Alfen, OCPP (current only); Ohme and go-e (cathiele) start/stop only
- **Inverters** found for the solar power now: SolarEdge, Enphase, SMA, Fronius, GoodWe, Huawei, Sigenergy, APsystems and more
- The car's charge limit follows "charge with solar up to" in the solar modes
- Fix: keeping charging when the price is close to the planned price (hysteresis) only continues a planned session, not charging that started on solar
- Settings › Overview: a line for solar
- Tests: `tests/solar.test.js` (inverters, forecasts, feed-in value, surplus logic, brand by brand), charger brands with current and phase switching, and a Solar group in the settings test for both set-ups

## 0.22.3

- Settings test with a second set-up: **Skoda Enyaq (MySkoda) + Wallbox Pulsar Plus** (`SCP_PROFILE=skoda_wallbox node tests/settings.test.js`), next to Renault + Easee. Entity names from the integrations' own source code. All checks pass for both; `tests/TESTPLAN.md` shows both side by side
- New checks: the charger's own smart mode is warned about (Wallbox Eco-smart), and a target the car cannot set exactly (Enyaq: steps of 10 %) is rounded up for the car's limit while the plan still stops at the target
- No changes to the app itself

## 0.22.2

- New test of every setting: `node tests/settings.test.js` starts the real app against a fake Home Assistant (car, charger, P1 meter, prices with forecast, calendar, helpers, notifications) and checks what is saved, what is refused, what the plan does and what is sent. 77 checks; the plan and results are in `tests/TESTPLAN.md`
- The app port can be changed for tests (`SCP_PORT`); in Home Assistant it stays 8099

## 0.22.1

- Planning: the next-departure card shows an active **Ready for** choice from Home (ready when, at what level, and the minimum for departures before then)

## 0.22.0

New layout: what you use day to day is apart from what you set once.

- **Tabs**: **Home** (plan and quick choices), **Planning** (departures), **History** (Savings and Log) and **⚙ Settings**
- **Settings › Overview**: a checklist "is everything set up well?" with a link to fix each point (vehicle, battery capacity, charger, start/stop, prices, forecast, departures, Allow control, the car's charge limit, your own automations, notifications, grid), plus the planning settings from Home Assistant
- **Vehicle, Charger and Grid** are shown directly as filled-in forms, like Prices. Another device or choosing manually is under "Use a different …"; **Search again** keeps your settings
- How the app starts and stops charging moved to **Settings › Charger**; **Rules** keeps the rules; the **Manual test** and the status of the connection moved to **Settings › Diagnostics**; **Notifications** has its own page
- **Quick choices** on Home:
  - **Charge now** (as before)
  - **Quickly to a minimum**: 20–45 %, then the plan takes over
  - **Ready for tomorrow / the day after tomorrow**: time and battery level from your schedule or calendar, adjustable. Departures before then get a minimum (20–45 %), charged first in the cheapest hours before that departure; the rest before the chosen day. Shows whether the prices up to then are known or come from the forecast. Ends by itself, or with **Back to normal**
- **The car's charge limit follows every choice**, automatically when the car supports it (no more option to turn on, no more button): the highest active goal (departure, Charge now as a level or as kWh, Ready for), and back down when it ends. Every choice shows beforehand what happens with the limit. Turn it off only in Settings › Rules (**Don't change the car's charge limit**)
- New rule: the default minimum for the quick choices
- Planner: two goals (a minimum before a departure in between, the full target later)
- A started planned period is not finished when you make a new Ready-for choice
- Small screens: the main tabs wrap instead of scrolling

## 0.21.2

- Settings › Prices shows the settings right away as a form, filled with what is saved: source, costs and forecast. No more **Change** button; adjust a field and press Save. "Saved." confirms it
- On top: **Prices now**, the live summary of today, tomorrow and the forecast
- **Search for price sources again** keeps what is filled in
- A purchase fee or energy tax of 0 is shown as 0 instead of the grey example value

## 0.21.1

- **Change** no longer starts from empty forms. On Settings › Vehicle, Charger and Grid the form is filled with what is saved now (entities, battery capacity, phases, maximum current, following the charger's limit, main fuse, load balancer) and shown first. Nothing changes until you save
- A saved entity that is not found by the new detection stays available as "(saved)", so it is not lost by accident; the same for a saved price source on Settings › Prices
- New button **Cancel, keep the current settings**

## 0.21.0

- **Price forecast** (optional, Settings › Prices): choose a sensor with expected prices for the coming days, for example a template that combines the real prices with a weekly forecast. Only the hours after the last real price are used, up to your departure
  - When a later day is expected to be cheaper, the plan waits for it instead of charging today. The app never charges on a forecast price: as soon as the real prices come out (around 13:00 for the next day) the plan is recalculated
  - **Safety margin** (default 0.02 per kWh) is added to every forecast price, so the app only waits when the forecast is clearly cheaper. 0 = trust the forecast fully
  - The forecast can be market or all-in; the same fees, tax and VAT as the main source are used
  - Without a departure the forecast is not used, so the app never waits days for a cheap hour
- Overview: forecast prices are striped in the chart, forecast periods are marked in the plan table and headline, with a note that explains it. The chart's time labels are shown again, also for several days
- Price sensors whose list marks entries as a forecast (e.g. `source: forecast`) are recognised: as the main price source only the real prices are used
- Price times without a time zone (e.g. "2026-10-03 13:00:00") are now always read in Home Assistant's time zone
- Sensor `sensor.smart_charging_next_start` has an attribute `forecast`

## 0.20.0

New look, in the style of Home Assistant's default theme and Mushroom cards:

- Tabs and settings pages as rounded chips with icons
- Round tinted icons that show the state at a glance: charging (green), Charge now (amber), planned (blue), nothing to do (grey), missing data (red)
- Rounded cards, softer buttons and input fields, and the amounts on the Overview as small tiles with icons
- Light and dark mode follow your device, like Home Assistant
- Icons are Material Design Icons, the same set Home Assistant uses

## 0.19.0

- New price source **Fixed or day/night tariff**, for contracts without dynamic prices. Always offered in Settings › Prices:
  - **Day and night**: a normal and a low price, the low tariff hours (also across midnight, and on the quarter hour) and optionally the whole weekend low. The plan charges in the low hours before your departure
  - **One price all day**: the plan charges right away; departures, the car's limit, Charge now and notifications work as usual
  - Prices are entered all-in, as on the energy bill. The Savings tab calculates past days from the same tariff
- When no dynamic price integration is found, the Prices page now says so and offers the fixed tariff instead of stopping
- Documentation: the grid meter is optional (it was listed as required); the requirements now say what is required and why

## 0.18.2

- Settings › Control: the lists for preconditioning and the minimum battery level are much shorter. They show the entities of your car first ("From your car"), then only entities whose name fits (preconditioning, HVAC, airco; a minimum charge level), instead of every helper in Home Assistant
- The preconditioning rule is explained: while the chosen entity is on, the charger stays on, so heating or cooling the car uses grid power instead of the battery

## 0.18.1

- Settings › Control is split into clear sections: **Charger** (start/stop method), **Car** (managing the car's charge limit, minimum battery level), **Timing and price** (force window, keep charging, preconditioning) and **Manual test**
- Fields under an option are only shown when that option is on
- The Car section shows the car's current charge limit, and says when it cannot be changed or "Allow control" is off

## 0.18.0

Security review and fixes.

- **Only Home Assistant may talk to the app**: requests that do not come through Home Assistant ingress (for example from other apps on the internal network) are refused
- **Protection against other websites (CSRF)**: changes are only accepted as JSON from the same site; plain web forms and cross-site requests are refused
- **The charger must be a real charger**: the device and its integration are taken from Home Assistant's registry, and control only works for a device that is recognised as an EV charger. Settings can no longer point the app at another device, such as a garage door or a pump
- Control commands are limited to switches, buttons, choices and numbers, and the actions of known charger integrations
- **The car's charge limit** must be a % entity that looks like a charge limit, on the car's own device; values stay between 50 and 100 %
- Buttons are matched on whole words ("restart" is no longer seen as "start")
- Requests are limited to 100 kB; invalid requests get a clear error instead of a crash
- The installed library versions are fixed with a lock file (`npm ci`, with integrity checks)

## 0.17.0

- **Charger brands** checked against the real names of their Home Assistant integrations (from their source code), with a test per brand (`tests/brands.test.js`):
  - Easee (pause/resume action), Zaptec (resume/stop buttons), Alfen (charging switch), Wallbox (pause/resume switch), go-e (Force state choice, or the allow charging switch of the older integration), Peblar (charge switch), OCPP (Charge control switch), Ohme (Charge mode choice)
  - New start/stop method: a **choice (select)**, for go-e "Force state", Ohme "Charge mode" and, as a last resort, Alfen "Operation mode"
  - More status texts are understood, such as Zaptec `connected_charging`, Peblar `no_ev_connected`, Wallbox "Ready", OCPP "SuspendedEV", Alfen "Charging Normal" and go-e "charging finished"
  - Better suggestions for the status and power sensor per brand
  - Warnings when the charger's own smart or solar mode is on (Wallbox Eco-Smart, Peblar smart charging, Alfen solar mode, go-e PV surplus, Ohme smart charge); Easee's "Smart charging" switch is no longer reported, because it only changes the LED colour
  - Notes for Alfen (only one login at a time), OCPP (the charger must connect to Home Assistant) and Tesla Wall Connector (can only read, not control)
- **Possible conflicts**: the Log tab and Settings › Control list automations that are on and use the charger's start/stop, the charger itself or the car's charge limit, also through a script. Each can be ignored. The app never turns automations off

## 0.16.1

- Managing the car's charge limit: a new limit is now sent **right away, once** (for example back to your departure target as soon as Charge now ends). It is only sent again when the car still shows the old value after 15 minutes, at most twice; then you get a notification
- The Log tab no longer shows each sent command twice (only one command was sent)

## 0.16.0

- New rule in Settings › Control: **Let the app manage the car's own charge limit** (off by default, only with "Allow control" on)
  - While Charge now runs up to a level, the car's limit is set to that level (rounded up to a value the car accepts)
  - Otherwise the car's limit follows your next departure, for example "doel: 80" from the calendar
  - Only while the car is plugged in, and only when the limit differs
  - Right away when you start Charge now or use the button; otherwise at most once every 15 minutes since the last limit sent, because the car's cloud API limits the number of calls
  - Every change is logged in the Log tab and notified (with "Notify every start and pause")
- With the rule on, the plan and Charge now no longer stop at the car's current limit, because the app sets it

## 0.15.1

Charge now is a firmer overrule:

- The decision uses whether Charge now is on right now, not the last calculated plan. A plan calculated just before you pressed Charge now (or Stop) can no longer pause or start the charger
- After Charge now or Stop, the plan is calculated again once the running calculation is done, so it always includes your change
- For 3 minutes after you start charging (Charge now, manual test), the app does not pause the charger, whatever a calculation says
- Raising the car's limit rounds up to a value the car accepts (Renault: steps of 5, so 83% becomes 85%)

## 0.15.0

- The app now knows the **car's own charge limit** (for example Renault "Target charge level"). The car stops charging there, whatever the charger does
  - Found automatically on the car's device, also for vehicles set up earlier; can be chosen in Settings › Vehicle
  - The plan aims for the lower of your target and the car's limit, and says so on the Overview ("80% (car limit)")
  - Charge now warns when the chosen level is above the car's limit, and does not start; Charge now up to a level stops at the limit
  - With "Allow control" on, a button **Raise the car's limit to …%** sets the limit in the car (only that entity; logged in the Log tab). The app does not lower it again afterwards

## 0.14.2

- The "Notify action" field is removed from the Configuration tab. Choose where notifications go only from the list in the app, under Settings › Status

## 0.14.1

- Choose where notifications go from a **list** in Settings › Status: the app shows the notify actions that exist in your Home Assistant (your phones first). The Configuration tab cannot show such a list, so the "Notify action" field there is now only a fallback

## 0.14.0

- **Notifications** to your phone, with a notify action set in the Configuration tab ("Notify action")
  - Problems are always sent: a failed command, a charger that does not start or pause within 5 minutes after a command, and a car that will not be ready at the departure
  - Every start and pause, with the reason; can be switched off with "Notify every start and pause"
  - The same problem is not repeated for a while
- **Watchdog**: 5 minutes after each start or pause the app checks that the charger followed. If not, it is logged ("Charger did not react") and notified
- **Sensors for dashboards**, with "Publish sensors" in the Configuration tab: status, next start and end, planned energy and cost, saving, departure, and Charge now. They are written again after Home Assistant restarts
- Settings › Status shows notifications and sensors, with a **Send test notification** button
- Safety: the app can only send to the one notify action you set, and only write its own `sensor.smart_charging_*` and `binary_sensor.smart_charging_*` entities

## 0.13.0

New layout.

- **Five tabs**: Overview, Departures, Savings, Log and **⚙ Settings**
  - Settings has pages for Vehicle, Charger, Grid, Prices, Control and Status
  - The Log tab shows what the app wants right now and the log; the control method, the rules and the manual test moved to Settings › Control
- **Setup wizard** on first start: Vehicle → Charger → Grid (optional) → Prices. You can run it again from Settings › Status. Existing setups skip it
- The **planning settings** moved from the Overview to the app's **Configuration** tab in Home Assistant: charging loss margin, prefer one continuous period, minimum saving to split, and account for house load. The Overview shows the current values. Values saved earlier in the app are replaced by the Configuration tab (the defaults are the same as before)
- The Configuration tab is in a clearer order: control and calendar first, then planning, then refresh and log level
- The "Charging current" choice says that it is not used yet

## 0.12.1

- New **Clear log** button on the Control tab (click twice to confirm). The log keeps the last 500 lines; after clearing, the current decision is logged again right away

## 0.12.0

**Live control.** With "Allow control" on, the app now starts and pauses the charger by itself. With it off (the default) nothing changes: everything is advice and a dry run.

- The charger follows the plan, Charge now and the rules on the Control tab (minimum battery level, preconditioning, force window, locked period, hysteresis)
- Only start/stop is sent, with the method chosen on the Control tab. The charging current is not changed; your load balancer keeps doing that
- With a switch as start/stop method, its own on/off state decides whether a command is needed, so nothing is sent when it is already right
- The same command is not repeated within 15 minutes, so the app does not keep fighting with something else that changes the charger
- With control on, the charger is checked every minute between plan refreshes, so plugging in and the start of a planned period are followed quickly
- Charge now: when it ends, the plan takes over directly (instead of always pausing)
- Every command sent is shown as "SENT" in the Control log and as "SENDING to charger" in the app log
- Automations, scripts, helpers and other settings are still never touched

**Turn off your own charging automation** before turning on "Allow control", or the two will fight.

## 0.11.0

**First version that can really control the charger**, only when you turn on "Allow control" in the Configuration tab. The charging plan itself is still a dry run.

- **Charge now** really starts the charger when "Allow control" is on, and pauses it again when the goal is reached or you select **Stop charge now**. If the charger was already charging before, it is left alone. When the car is unplugged nothing is sent
- New **Manual test** on the Control tab: **Start charging** and **Stop charging** send one command, to check that control works with your charger
- Only the start/stop method chosen on the Control tab is used, and only its own action or entity. The charging current is not changed
- Safety:
  - With "Allow control" off (the default) nothing is sent; the log shows "Not sent"
  - Automations, scripts, scenes, helpers and other settings are never touched, whatever is chosen
  - Everything that is sent is logged in the app log ("SENDING to charger") and in the Control log ("SENT")
- Turn off your own charging automation while testing, or it may undo what the app does

## 0.10.0

Still a dry run: nothing is sent to the charger.

- New **Charge now** on the Overview, for when you need the car sooner than the plan
  - Choose how much: up to the plan's target, up to a battery level, or a fixed amount in kWh
  - **Check** first shows:
    - whether the plan is already charging now, or starts charging within the next hour
    - when charging now would be ready and what it costs, compared with the cheapest hours before your departure
  - **Charge now** then replaces the plan: the Overview and the chart show charging from now on, and the Control dry run wants to charge ("Charge now, started by you")
  - It stops by itself when the goal is reached or the car is unplugged, or with **Stop charge now**; then the normal plan takes over again
  - Can only be started while the car is plugged in

## 0.9.2

- The plan now uses the **real charging power**: the app learns from the charger power sensor (last 10 days) at what power the car really charges, and uses that when it is lower than the charger maximum. A load balancer, the car's own on-board charger or a lower voltage no longer make the plan too optimistic
- The Overview shows again what the charger is doing now ("charging now at 9.2 kW", measured), and on a separate line which power the plan uses and why
- Without a charging power sensor or enough measured charging, the plan uses the charger maximum as before, and says so

## 0.9.1

- Removed "charging at … kW" from the Overview. It showed the power the plan calculates with, not what the charger really does, which was confusing

## 0.9.0

- **Cars without an integration** are now supported. On the Vehicle tab, under "No car integration?", choose:
  - **I enter the battery level myself**: enter it on the Overview when you plug in; the app adds the energy charged since then (from the charger's power sensor) and estimates the level. The entered level is forgotten when the car is unplugged
  - **Charge a fixed amount each time**: for example 20 kWh per session; the app plans the rest of that amount after plugging in
- Plugging in and unplugging is followed through the charger status when there is no plugged-in sensor
- The Overview shows the estimated battery level or the amount charged in this session

## 0.8.0

Still a dry run: nothing is sent to the charger.

- **Choose how the charger is controlled** on the Control tab: any start/stop and current method found by the control check (for example an action with pause/resume, or a switch your own automation already uses), or no current setting at all
- New control **rules**, checked in this order:
  - Charger status briefly invalid (restart, hiccup): keep things as they are for up to 2 minutes
  - **Minimum battery level**: always charge below it, optionally only up to a maximum price; the level can come from an entity (such as the car's own minimum charge level)
  - **Preconditioning**: charge while a chosen entity is on
  - **Force window**: charge in the last X minutes before departure
  - **Locked period**: once a planned period has started, it is finished even if a new calculation would move it
  - **Hysteresis**: keep charging when the price is at most a set amount above the planned price, to avoid on-off-on
- The dry run shows when a period is locked

## 0.7.0

- New **Control** tab with a **dry run** of charger control (phase A)
  - At every refresh the app decides what it would do now: charge at a certain current, pause, or nothing (car not plugged in / data missing)
  - Shows the exact commands it would send, using the methods found by the control check (for Easee: `easee.action_command` pause/resume and `easee.set_charger_dynamic_limit`)
  - Compares with what the charger is really doing, and logs every change, so you can review a few nights
- **Nothing is sent**, also not when "Allow control" is on. Sending comes in a later version, after you have reviewed the dry run

## 0.6.2

- The maximum charging current is now read from the charger's own limit sensors, for any charger integration (for Easee: "Max charger limit" and "Max circuit limit")
  - The lowest limit is followed live: change it in the charger's own app and the plan follows
  - A manually entered maximum still works, as an extra cap
  - Limit sensors that exist but are disabled in Home Assistant are named, with where to enable them
- The Charger tab shows where the maximum current comes from

## 0.6.1

- Charger detection no longer suggests the charger's smart charging switch (or a switch that turns the whole charger off) as start/stop switch; it only suggests a real start/stop switch
- Long sensor values are rounded (9.15299987792969 kW is shown as 9.15 kW)

## 0.6.0

- New **Control check** on the Charger tab: the app finds out by itself how your charger could be controlled, for any charger integration
  - Looks at the actions of the charger's integration (with their fields and choices) and at the charger's own entities (current setting, switches, buttons)
  - Shows the method it would use for start/stop (preferring pause/resume) and for the charging current (preferring a temporary limit that expires by itself), plus the alternatives
  - Warns when the charger's own smart charging is on, when only a switch that turns the whole charger off is available, or when nothing suitable is found
  - Nothing is sent to the charger
- Reading the list of available actions is added to the read-only list

## 0.5.2

- New planning setting **Prefer one continuous charging period** (on by default): the plan charges in one go, unless splitting saves at least a set amount (default 0.50)
- The Overview says which choice was made and how much splitting would save
- Uses the same price blocks and house load as before; only the choice of blocks changes

## 0.5.1

- Departures: more trips from the same source on one day are no longer crossed out. They are shown as "later that day"; the plan prepares for the first departure of each day. Crossing out is only used when a higher priority source replaces a departure
- The departure time of a calendar trip is shown everywhere; with a buffer, "ready by" is shown next to it (also on the Overview)

## 0.5.0

- New **Add trip** form on the Departures tab: leave at, destination, target battery level, precondition, repeat on weekdays and weeks ahead
  - Creates events in the same format the app reads: "Naar <destination>", the destination as location, and "doel: 80 precondition: ja" as description
  - Trips that are already in the calendar (same title and time) are skipped
- **Test mode by default**: a new option **Allow adding trips to calendar** in the Configuration tab is off by default. While off, the form only shows which events it would add and nothing is written
- Adding a calendar event is the only write the app can do, and only when that option is on, and only to the calendar chosen on the Departures tab. Charger control stays off and separate ("Allow control")
- The Status tab shows whether adding trips is allowed

## 0.4.2

- New option **Refresh interval** in the app's Configuration tab (1 to 60 minutes, default 5)
- The app now reads prices, departures and states and recalculates the plan in the background at that interval, also when nobody has the page open
- Opening the page uses the latest plan instead of calculating it again; after a settings change the plan is recalculated right away
- The Overview shows when the plan was last updated, with a **Refresh now** link
- The Status tab shows the refresh interval and the last refresh

## 0.4.1

- Calendar trips reworked:
  - New choice which events are trips: events with a target in the description (such as "doel: 80"), events with a keyword, or every event with a time. New setups use the target
  - The target in an event ("doel: 80", "target: 90" or "85%") is used for that trip; otherwise the fallback level
  - The start of the event is the departure; the buffer before the event now defaults to 0 minutes
  - "precondition: ja/nee" and the event location are read and shown (not used yet)
  - New card "Trips from your calendar" on the Departures tab with the trips of the next 14 days
- Calendars set up in 0.2.0 keep working with their keyword

## 0.4.0

- New **Savings** tab: per charging session over the last 30 days
  - **Actually paid**: the energy the charger used per hour, times the all-in price of that hour
  - **Charging right away**: the same energy charged from the moment the car was plugged in
  - **With the plan**: the same energy in the cheapest hours while the car was plugged in
  - Totals, and how much your current way of charging saved compared with charging right away
- Charging sessions come from the history of the charger power sensor (Charger tab); plugged-in times from the vehicle's plugged-in sensor (Vehicle tab), when set
- The app now keeps a history of all prices it fetches. EnergyZero, easyEnergy, Tibber and Nord Pool can also look back for missing days
- Reading state history is added to the read-only list

## 0.3.0

- **House load**: the plan now estimates how much current is left for the charger in each block, like a load balancer does
  - Uses the last 14 days of long-term statistics of the grid meter (Grid tab), per hour of the day
  - The charger's own power is subtracted, so earlier charging sessions do not count as house load
  - Room for the charger = main fuse minus typical house load, capped at the charger's maximum current; below 6 A a block is skipped
  - The Overview shows the charging power range, the room for the charger per block (hover) and a summary of the typical house load
  - Can be switched off with "Account for house load" in the planning settings
- Reading long-term statistics is added to the read-only list

## 0.2.0

- New **Departures** tab with four sources for when the car must be ready and how full:
  - **Weekly schedule**: a time and battery level per day, each day on or off
  - **Home Assistant helper**: an `input_datetime` (date and time, or time only) and optionally an `input_number` for the battery level
  - **Calendar**: events with a keyword (default "EV") become a departure, with a buffer before the event; all-day events are skipped
  - **One-off departure**: for a trip that differs from normal; removed automatically after it has passed
- Priority on a day: one-off, then calendar, then helper, then schedule. The earliest day with a departure is planned for
- Overview of the next 7 days, showing which departures were replaced by a higher priority source
- The plan uses the next departure and its battery level; without a departure it uses the cheapest known blocks and the default level
- The earlier "ready by" and target settings are carried over into the weekly schedule
- A partly used price block is placed against the next planned block, so charging runs in one go
- Reading calendar events is added to the read-only list; nothing else can be called

## 0.1.1

- Saving the planning settings now shows clear feedback ("Saving…", then "Saved – plan updated") and scrolls to the updated plan

## 0.1.0

First planning version. **Advice only: nothing is controlled.**

- New **Overview** tab (now the first tab):
  - Price chart for today and tomorrow with the planned charging blocks highlighted, the current time and the "ready by" moment
  - Charging plan: how much energy is needed and in which blocks it is cheapest to charge before the deadline
  - Expected cost of the plan compared with charging right away after plugging in
  - Clear messages when data is missing, tomorrow's prices are not published yet, or there is not enough time
- Planning settings: target battery level (default 80%), ready by (default 07:00) and a charging loss margin (default 10%)
- Charging power follows the charger's phases and maximum current (16 A assumed when not set)
- Amounts are shown in the currency set in Home Assistant
- **Safety:** the app can now only send read-only commands to Home Assistant. Any other command is refused and logged, so nothing in your setup can be changed by the app
- Tabs scroll on small screens

## 0.0.6

- Added the **Prices** tab: detects and tests your dynamic electricity price source
  - Integration actions: EnergyZero, easyEnergy, Tibber and Nord Pool
  - Any sensor that keeps a list of prices in its attributes, such as ENTSO-e, Nord Pool (custom), EPEX Spot, Frank Energie and Zonneplan
  - Hourly and 15-minute prices; Nord Pool prices per MWh are converted to per kWh
  - Costs on top of the price: purchase fee, energy tax and VAT, to show what you really pay
  - **Test** shows the price now, lowest, highest and average today, and whether tomorrow's prices are published
- New options in the app's **Configuration** tab:
  - **Log level**: use debug when reporting a problem
  - **Allow control**: master switch, off by default. While off, the app never changes anything
- The **Status** tab shows whether control is allowed and the log level

## 0.0.5

- Added the **Grid** tab: detects the meter that measures your grid connection
  - Recognises P1 and smart meter readers (DSMR, HomeWizard P1, SlimmeLezer, P1 Monitor, Tibber Pulse)
  - A load balancer that measures the connection (such as the Easee Equalizer) can also be used
  - Meters for a single device (charger, washing machine, heat pump) are skipped
  - Suggests net power, or import and export power, and the current per phase
- Detects existing load balancers, with the choice "built into the charger or not in Home Assistant"
- Main fuse (A) and number of phases can be set

## 0.0.4

- Load balancers (such as the Easee Equalizer), kWh meters and P1 meters are no longer shown as a charger
- Devices that report no data are marked **Offline** and listed last, for both vehicles and chargers
- Charging power can now come from a sensor on another device, such as a separate kWh meter

## 0.0.3

- Added the **Charger** tab: detects EV chargers in Home Assistant
  - Recognises known charger integrations (Easee, Wallbox, Zaptec, go-e, OCPP, Alfen, Peblar and more)
  - Recognises other chargers by a charger-like name plus a power sensor or current setting
  - Vehicles are never shown as a charger, even when they have their own charging current setting
  - Suggests the status, charging power, current setting (A) and start/stop switch; each can be changed
  - Shows when a charger can only be controlled through actions
  - Phases and maximum current can be set
- Nothing is controlled yet: this version only checks what the charger offers

## 0.0.2

- Added the **Vehicle** tab: detects electric and plug-in hybrid vehicles in Home Assistant
  - Recognises known car integrations (Renault, Tesla, BMW, Kia/Hyundai, Volkswagen and more)
  - Recognises other vehicles by their sensors: a battery % sensor plus a range or distance sensor
  - Suggests the battery (SoC), range, charging and plugged-in entities; each can be changed
  - Manual choice of any % sensor when no vehicle is found
- The chosen vehicle is saved and shown with live values
- Optional battery capacity (kWh), needed later for planning
- Connection check moved to the **Status** tab, now also showing the time zone

## 0.0.1

- First version: app skeleton with ingress and a connection check to Home Assistant
