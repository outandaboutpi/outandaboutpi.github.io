# Out & About at Plum Island

Things to do near Plum Island, plus island weather, tides, alerts, power and refuge parking: https://outandaboutpi.github.io

- `index.html`: the page, its tabs and the event listings, which come from `lists.json` (updated every morning).
- `weather.js`, `weather.css`, `feeds.js`: the Weather tab, the strip and alerts on Today, and refuge parking on Places. Forecast and alerts are read live from the National Weather Service.
- Water temperature and power come from `beachplum/data.json`, saved every hour by the `beachplum` repository, so that repository must stay in place.
- `joppa.json`: programs at Mass Audubon's Joppa Flats, in the same shape as the parts of `lists.json`.
- `goat.json`: live music at The Goat, Newburyport, in the same shape. Checked every morning by the posting task; only nights with a named act.
- `refuge.json`: closure notices from the Parker River refuge, checked a few times a day.
- `surf.json`: backup copy of the National Weather Service surf forecast (zone MAZ007), saved by the posting task. The page reads the live one from api.weather.gov and uses whichever is newer; the surf box hides itself when both are over 36 hours old.
- `tides.json`: NOAA station 8440452, worked out ahead through 2036.
- The sponsor banner at the foot of every page is the link with id `sp` in `index.html`; taps on it are counted in GoatCounter as `sponsor-huntress-sports`.
- `visits/`: a private counter page. It holds no numbers and no key; the owner pastes a read-only GoatCounter key, which stays on that phone.
- `cal/`: one calendar file per showing, written by `node make-calendar.js` after `lists.json` changes.

After changing `index.html`, `weather.js`, `weather.css`, `feeds.js` or `cal.js`, change the build code everywhere it appears in `index.html`, so open copies on phones pick up the new page.

Visits are counted with GoatCounter (outandaboutpi.goatcounter.com). Five quick taps on the lighthouse picture leave a device out of the count.
