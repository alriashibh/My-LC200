# Interactive prototype

Open `index.html` in Chrome or Edge. It uses classic scripts (no ES modules), so it runs from `file://` without a server.
If your browser blocks anything, run `start_prototype.bat` (needs Python) and open http://localhost:8765/.

- Everything about the vehicle on screen is simulated and labelled DEMO DATA. Switch scenario in Settings; "No vehicle connection" is the real state today.
- Weather: live Open-Meteo when online, last saved reading when offline, unavailable otherwise.
- The 3D model is an original procedural approximation, not an exact Land Cruiser.
- `assets/three.min.js` is three.js r128 (MIT, licence alongside).

Layout: `app.js` (shell, routing, events), `services/` (store, i18n, weather+environment, telemetry+alerts+maintenance),
`vehicle3d/` (model, scene), `screens/` (renderers), `demo-data/` (synthetic data only).
