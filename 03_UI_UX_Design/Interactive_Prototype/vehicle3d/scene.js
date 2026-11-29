/* 3D scene: WebGL renderer, procedural desert, time-of-day lighting, touch orbit controls, hotspot projection.
 * Renders on demand only (camera movement, lighting transition, resize) to respect head-unit performance. */
(function (LC) {
  'use strict';
  var T = THREE, RAD = Math.PI / 180;

  /* Lighting presets. Colours are sRGB hex. Mirrored in Desert_Environment/lighting_presets.json. */
  LC.lightingPresets = {
    dawn:    { top: '#86a9cf', hor: '#f3d3ad', sand: '#d6b68c', sunCol: '#ffd29a', sunI: 0.62, elev: 9,  az: -78,  hemiSky: '#ffe3c4', hemiGnd: '#a8865e', hemiI: 0.46, fog: 0.0052, stars: 0,   key: 0,    lamps: 0,   envI: 0.55, disc: 0.9,  ui: 'light' },
    day:     { top: '#4a8fd0', hor: '#cfe1ec', sand: '#cdb489', sunCol: '#fff4e2', sunI: 0.80, elev: 46, az: -64,  hemiSky: '#dcecff', hemiGnd: '#c2a77e', hemiI: 0.42, fog: 0.0034, stars: 0,   key: 0,    lamps: 0,   envI: 0.60, disc: 1.0,  ui: 'light' },
    sunset:  { top: '#4f5f93', hor: '#f0a05a', sand: '#b98858', sunCol: '#ff9448', sunI: 0.95, elev: 5,  az: -128, hemiSky: '#ffc49a', hemiGnd: '#7a563e', hemiI: 0.55, fog: 0.0055, stars: 0.05, key: 0.15, lamps: 0.5, envI: 0.55, disc: 1.0,  ui: 'dark' },
    evening: { top: '#172244', hor: '#6b5066', sand: '#514858', sunCol: '#aab8ff', sunI: 0.28, elev: 24, az: -80,  hemiSky: '#5a6792', hemiGnd: '#352f3b', hemiI: 0.55, fog: 0.0060, stars: 0.45, key: 0.55, lamps: 1,   envI: 0.50, disc: 0,    ui: 'dark' },
    night:   { top: '#060a15', hor: '#182036', sand: '#272a3a', sunCol: '#9db2ff', sunI: 0.30, elev: 42, az: -70,  hemiSky: '#2b3760', hemiGnd: '#15151d', hemiI: 0.50, fog: 0.0065, stars: 1,   key: 0.75, lamps: 1,   envI: 0.42, disc: 0,    ui: 'dark' }
  };
  var COLS = ['top', 'hor', 'sand', 'sunCol', 'hemiSky', 'hemiGnd'], NUMS = ['sunI', 'elev', 'az', 'hemiI', 'fog', 'stars', 'key', 'lamps', 'envI', 'disc'];

  LC.views = { hero: { az: -35, el: 7.5, dist: 10.4 }, front: { az: 0, el: 6, dist: 10.2 }, rear: { az: 180, el: 8, dist: 10.6 }, left: { az: -90, el: 6, dist: 10.8 }, right: { az: 90, el: 6, dist: 10.8 } };

  LC.Scene3D = function (canvas, overlay, opts) {
    var self = this; opts = opts || {};
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { this.failed = true; return; }
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pixelRatio);

    var scene = new T.Scene(); scene.fog = new T.FogExp2(0xffffff, 0.005);
    var camera = new T.PerspectiveCamera(28, 1, 0.2, 1500);
    var target = new T.Vector3(0, 0.88, 0);

    /* Sky dome (also the source for image-based lighting). */
    var skyU = { uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uGround: { value: new T.Color() },
                 uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color() } };
    var skyMat = new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'varying vec3 vDir; uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGround; uniform vec3 uSunDir; uniform vec3 uSunCol;',
        'void main(){ vec3 d = normalize(vDir); float h = d.y;',
        ' vec3 up = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.5)); vec3 dn = mix(uHor, uGround, clamp(-h * 8.0, 0.0, 1.0));',
        ' vec3 c = mix(dn, up, step(0.0, h));',
        ' float s = clamp(dot(d, normalize(uSunDir)), 0.0001, 1.0);',
        ' c += uSunCol * (pow(s, 900.0) * 1.6 + pow(s, 14.0) * 0.22);',
        ' gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }'  /* required: the IBL pass renders this into an RGBE target */].join('\n')
    });
    scene.add(new T.Mesh(new T.SphereGeometry(900, 32, 20), skyMat));
    var envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), skyMat));
    var pmrem = new T.PMREMGenerator(renderer), envRT = null;

    /* Stars. */
    var sp = [];
    for (var i = 0; i < 420; i++) {
      var a = Math.random() * Math.PI * 2, e = 0.06 + Math.random() * 1.45, r = 800;
      sp.push(Math.cos(e) * Math.cos(a) * r, Math.sin(e) * r, Math.cos(e) * Math.sin(a) * r);
    }
    var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    var starMat = new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
    scene.add(new T.Points(sg, starMat));

    /* Dunes: one displaced plane, flat around the vehicle. */
    var ground = new T.PlaneGeometry(1400, 1400, 180, 180); ground.rotateX(-Math.PI / 2);
    (function () {
      var p = ground.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), z = p.getZ(i), d = Math.sqrt(x * x + z * z);
        var k = Math.min(1, Math.max(0, (d - 22) / 140)); k = k * k * (3 - 2 * k);
        var far = Math.min(1, d / 420);
        var h = Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) * 2.2 + Math.sin((x + z * 0.6) * 0.008 + 2.0) * (2.5 + 7 * far) + Math.sin(x * 0.06 + z * 0.045) * 0.5;
        p.setY(i, Math.max(-1.2, h) * k);
      }
      ground.computeVertexNormals();
    })();
    var sandMat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }); sandMat.envMapIntensity = 0;
    var gmesh = new T.Mesh(ground, sandMat); gmesh.receiveShadow = true; scene.add(gmesh);
    /* Soft contact shadow under the vehicle. */
    var cs = document.createElement('canvas'); cs.width = cs.height = 128;
    var cx = cs.getContext('2d'), gr = cx.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    var blob = new T.Mesh(new T.PlaneGeometry(6.6, 3.2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cs), transparent: true, depthWrite: false, fog: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; scene.add(blob);

    /* Lights. */
    var hemi = new T.HemisphereLight(0xffffff, 0x888888, 0.6); scene.add(hemi);
    var sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.radius = 3;
    var sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 5; sc.far = 90;
    scene.add(sun); scene.add(sun.target);
    var key = new T.PointLight(0xffe2bd, 0, 26, 1.6); key.position.set(5.5, 4.2, -5.5); scene.add(key);

    /* Vehicle. */
    var vehicle = LC.buildVehicle(opts.vehicle || {}); scene.add(vehicle.group);
    this.vehicle = vehicle;

    /* ---- Lighting state and transitions ---- */
    var cur = {}, tgt = null, from = null, tStart = 0, midEnv = false, phase = null, tmpV = new T.Vector3();
    function load(p) { var o = {}; COLS.forEach(function (k) { o[k] = new T.Color(p[k]); }); NUMS.forEach(function (k) { o[k] = p[k]; }); return o; }
    function sunDir(el, az, out) { return out.set(Math.cos(el * RAD) * Math.cos(az * RAD), Math.sin(el * RAD), Math.cos(el * RAD) * Math.sin(az * RAD)); }
    function refreshEnv() {
      var rt = pmrem.fromScene(envScene, 0.03);
      scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt;
    }
    function applyLighting() {
      skyU.uTop.value.copy(cur.top).convertSRGBToLinear(); skyU.uHor.value.copy(cur.hor).convertSRGBToLinear(); skyU.uGround.value.copy(cur.sand).convertSRGBToLinear();
      sunDir(cur.elev, cur.az, tmpV); skyU.uSunDir.value.copy(tmpV);
      skyU.uSunCol.value.copy(cur.sunCol).convertSRGBToLinear().multiplyScalar(cur.disc);
      sun.position.copy(tmpV).multiplyScalar(40);
      sun.color.copy(cur.sunCol).convertSRGBToLinear(); sun.intensity = cur.sunI;
      hemi.color.copy(cur.hemiSky).convertSRGBToLinear(); hemi.groundColor.copy(cur.hemiGnd).convertSRGBToLinear(); hemi.intensity = cur.hemiI;
      scene.fog.color.copy(cur.hor).convertSRGBToLinear(); scene.fog.density = cur.fog;
      sandMat.color.copy(cur.sand).convertSRGBToLinear();
      starMat.opacity = cur.stars; key.intensity = cur.key;
      vehicle.setLamps(cur.lamps); vehicle.setEnvIntensity(cur.envI);
      blob.material.opacity = 0.35 + 0.5 * Math.min(1, cur.hemiI);
    }
    this.setPhase = function (name, instant) {
      var p = LC.lightingPresets[name]; if (!p || name === phase && !instant) return;
      phase = name;
      if (instant || !cur.top) { cur = load(p); tgt = null; applyLighting(); refreshEnv(); dirty = true; }
      else { from = cur; cur = load(p); COLS.forEach(function (c) { cur[c].copy(from[c]); }); NUMS.forEach(function (n) { cur[n] = from[n]; }); tgt = load(p); tStart = performance.now(); midEnv = false; }
    };
    this.phase = function () { return phase; };
    this.transitioning = function () { return !!tgt; };

    /* ---- Camera / orbit ---- */
    var cam = { az: LC.views.hero.az, el: LC.views.hero.el, dist: LC.views.hero.dist }, goal = { az: cam.az, el: cam.el, dist: cam.dist };
    var locked = false, dirty = true, W = 1, H = 1, focusX = 0.69, focusY = 0.5;
    function placeCamera() {
      var el = cam.el * RAD, az = cam.az * RAD;
      camera.position.set(target.x + cam.dist * Math.cos(el) * Math.cos(az), target.y + cam.dist * Math.sin(el), target.z + cam.dist * Math.cos(el) * Math.sin(az));
      camera.lookAt(target);
    }
    this.setView = function (name) {
      var v = LC.views[name] || LC.views.hero, d = v.az - goal.az; d = ((d + 540) % 360) - 180; /* shortest turn */
      goal.az += d; goal.el = v.el; goal.dist = v.dist; dirty = true;
    };
    this.zoom = function (factor) { if (locked || !Number.isFinite(factor) || factor <= 0) return; goal.dist = Math.min(14.5, Math.max(6.5, goal.dist * factor)); dirty = true; };
    this.cameraState = function () { return { az: cam.az, el: cam.el, dist: cam.dist, locked: locked }; };
    this.setLocked = function (b) { locked = !!b; };
    this.setFocus = function (fx, fy) { focusX = fx; focusY = fy == null ? 0.5 : fy; resize(); };
    var ptrs = {}, pinch = 0;
    function count() { return Object.keys(ptrs).length; }
    canvas.addEventListener('pointerdown', function (e) { if (locked) return; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} pinch = 0; });
    canvas.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId]; if (!p || locked) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (count() === 1) { goal.az += dx * 0.32; goal.el = Math.min(58, Math.max(2, goal.el + dy * 0.22)); }
      else if (count() === 2) {
        var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) goal.dist = Math.min(14.5, Math.max(6.5, goal.dist * pinch / d)); pinch = d;
      }
      dirty = true;
    });
    function up(e) { delete ptrs[e.pointerId]; pinch = 0; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) { if (locked) return; e.preventDefault(); goal.dist = Math.min(14.5, Math.max(6.5, goal.dist * (e.deltaY > 0 ? 1.07 : 0.935))); dirty = true; }, { passive: false });

    /* ---- Hotspots ---- */
    var spots = [], v3 = new T.Vector3(), n3 = new T.Vector3(), ray = new T.Raycaster();
    /* Simple occlusion proxies (lower body and cabin), slightly smaller than the real shell. */
    var pm = new T.MeshBasicMaterial({ side: T.DoubleSide }), proxies = [
      new T.Mesh(new T.BoxGeometry(4.84, 0.70, 1.86), pm), new T.Mesh(new T.BoxGeometry(3.1, 0.62, 1.6), pm)];
    proxies[0].position.set(0, 0.72, 0); proxies[1].position.set(-0.75, 1.52, 0);
    proxies.forEach(function (m) { m.updateMatrixWorld(true); });
    this.setHotspots = function (list, onSelect) {
      overlay.innerHTML = ''; spots = [];
      list.forEach(function (h) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'hotspot'; b.dataset.id = h.id;
        b.innerHTML = '<span class="hs-dot"></span>';
        b.addEventListener('click', function () { onSelect(h.id); });
        overlay.appendChild(b); spots.push({ def: h, el: b });
      });
      dirty = true;
    };
    this.updateHotspot = function (id, status, label, tag) {
      spots.forEach(function (s) {
        if (s.def.id !== id) return;
        s.el.dataset.status = status; s.el.setAttribute('aria-label', label);
        s.el.dataset.sim = tag || '';
      });
    };
    this.selectHotspot = function (id) { spots.forEach(function (s) { s.el.classList.toggle('selected', s.def.id === id); }); };
    function projectHotspots() {
      spots.forEach(function (s) {
        v3.fromArray(s.def.anchor); n3.fromArray(s.def.normal);
        var dist = tmpV.copy(v3).sub(camera.position).length();
        var facing = n3.dot(tmpV.copy(camera.position).sub(v3).normalize()) > 0.06;
        if (facing) { /* hide markers that sit behind the body from this angle */
          ray.set(camera.position, tmpV.copy(v3).sub(camera.position).normalize()); ray.far = dist - 0.05;
          facing = ray.intersectObjects(proxies, false).length === 0;
        }
        v3.project(camera);
        s.el.style.transform = 'translate(' + ((v3.x * 0.5 + 0.5) * W).toFixed(1) + 'px,' + ((-v3.y * 0.5 + 0.5) * H).toFixed(1) + 'px)';
        s.el.classList.toggle('away', !facing);
      });
    }

    /* ---- Resize, loop, adaptive quality ---- */
    function resize() {
      var r = canvas.parentElement.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
      renderer.setSize(W, H, false); camera.aspect = W / H;
      camera.fov = W / H < 0.8 ? 78 : W / H < 1.1 ? 56 : W / H < 1.4 ? 34 : 28;
      camera.setViewOffset(W, H, -(focusX - 0.5) * W, -(focusY - 0.5) * H, W, H);
      camera.updateProjectionMatrix(); dirty = true;
    }
    this.resize = resize; window.addEventListener('resize', resize);
    var last = performance.now(), slow = 0, running = true, lost = false, reduced = false;
    this.setRunning = function (b) { running = b; if (b) dirty = true; };
    this.setReducedMotion = function (b) { reduced = b; };
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; if (opts.onContextLost) opts.onContextLost(); });
    canvas.addEventListener('webglcontextrestored', function () { lost = false; refreshEnv(); dirty = true; if (opts.onContextRestored) opts.onContextRestored(); });
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!running || lost) return;
      var k = reduced ? 1 : 1 - Math.exp(-dt * 7), moving = false;
      ['az', 'el', 'dist'].forEach(function (p) { var d = goal[p] - cam[p]; if (Math.abs(d) > 0.01) { cam[p] += d * k; moving = true; } else cam[p] = goal[p]; });
      if (tgt) {
        /* Time-based (not frame-based) so the transition always ends, even at very low frame rates. */
        var u = reduced ? 1 : Math.min(1, (now - tStart) / 2600), e = u * u * (3 - 2 * u);
        COLS.forEach(function (c) { cur[c].copy(from[c]).lerp(tgt[c], e); });
        NUMS.forEach(function (n) { cur[n] = from[n] + (tgt[n] - from[n]) * e; });
        if (u >= 1) { cur = tgt; tgt = null; from = null; }
        applyLighting();
        if (!tgt || (!midEnv && u > 0.5)) { refreshEnv(); midEnv = true; }
        moving = true;
      }
      if (!moving && !dirty) return;
      dirty = false;
      placeCamera(); renderer.render(scene, camera); projectHotspots();
      /* Adaptive quality: sustained slow frames drop resolution first, then shadows. */
      if (moving) {
        slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 25) {
          slow = 0;
          if (pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(1); resize(); }
          else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; sandMat.needsUpdate = true; }
        }
      }
    }
    this.renderNow = function () { placeCamera(); renderer.render(scene, camera); projectHotspots(); };
    this.snapCamera = function () { cam.az = goal.az; cam.el = goal.el; cam.dist = goal.dist; dirty = true; };
    this.quality = function () { return { pixelRatio: pixelRatio, shadows: renderer.shadowMap.enabled }; };
    resize(); requestAnimationFrame(frame);
  };
})(window.LC = window.LC || {});
