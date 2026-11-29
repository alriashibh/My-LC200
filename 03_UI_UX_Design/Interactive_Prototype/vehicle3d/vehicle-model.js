/* Original procedural approximation of a Toyota Land Cruiser 200 (2016 facelift, GXR-style, no accessories).
 * This is NOT a production-grade or dimensionally exact model. See 03_UI_UX_Design/3D_Vehicle/vehicle_model_specification.md.
 * Axes: +X front, +Y up, +Z vehicle right. Driver side (LHD) is -Z. Units: metres.
 * Reference envelope (published figures, rounded): L 4.95, W 1.98, H ~1.90, wheelbase 2.85. */
(function (LC) {
  'use strict';
  var T = THREE;
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }

  function extrude(shape, width, bevel) {
    var g = new T.ExtrudeGeometry(shape, {
      depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
      bevelOffset: -bevel, bevelSegments: 2, curveSegments: 22
    });
    g.translate(0, 0, -(width - 2 * bevel) / 2);
    return g;
  }
  function deform(g, fn) {
    var p = g.attributes.position, v = new T.Vector3();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
    p.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  function poly(pts) { var s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
  /* Tumblehome: the cabin narrows towards the roof. */
  function cabinTaper(v) { var t = Math.min(1, Math.max(0, (v.y - 1.24) / 0.64)); v.z *= 1 - 0.14 * t; }
  /* Plan-view rounding of nose and tail. */
  function noseTaper(v) {
    if (v.x > 1.9) { var t = (v.x - 1.9) / 0.575; v.z *= 1 - 0.12 * t * t; }
    else if (v.x < -2.0) { var u = (-2.0 - v.x) / 0.475; v.z *= 1 - 0.07 * u * u; }
  }
  function box(w, h, d, mat, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

  function plateTexture(text, masked) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 140;
    var x = c.getContext('2d');
    x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, 512, 140);
    x.fillStyle = '#b3202a'; x.fillRect(0, 0, 112, 140);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 26px Tahoma, Arial, sans-serif'; x.fillText('البحرين', 56, 46);
    x.font = '700 17px Arial, sans-serif'; x.fillText('BAHRAIN', 56, 98);
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 134);
    x.fillStyle = '#141414'; x.font = '700 96px "Arial Narrow", Arial, sans-serif';
    var chars = (masked ? '••••••' : String(text)).split(''), step = Math.min(64, 372 / chars.length), x0 = 312 - step * (chars.length - 1) / 2;
    x.font = '700 88px "Arial Narrow", Arial, sans-serif'; chars.forEach(function (ch, i) { x.fillText(ch, x0 + i * step, 76); });
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }

  LC.buildVehicle = function (opts) {
    opts = opts || {};
    var g = new T.Group(), M = {};
    M.paint = new T.MeshPhysicalMaterial({ color: lin(opts.color || '#f1f0ea'), roughness: 0.38, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
    M.glass = new T.MeshPhysicalMaterial({ color: lin('#0d1318'), roughness: 0.06, metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.03 });
    M.black = new T.MeshStandardMaterial({ color: lin('#121315'), roughness: 0.45, metalness: 0.3 });
    M.dark = new T.MeshStandardMaterial({ color: lin('#17181a'), roughness: 0.9, metalness: 0 });
    M.chrome = new T.MeshStandardMaterial({ color: lin('#c4c8cc'), roughness: 0.32, metalness: 0.9 });
    M.tire = new T.MeshStandardMaterial({ color: lin('#141414'), roughness: 0.95, metalness: 0 });
    M.alloy = new T.MeshStandardMaterial({ color: lin('#b9bcc0'), roughness: 0.35, metalness: 0.85 });
    M.lens = new T.MeshStandardMaterial({ color: lin('#aeb7bd'), roughness: 0.12, metalness: 0.75, emissive: lin('#fff3d6'), emissiveIntensity: 0 });
    M.tail = new T.MeshStandardMaterial({ color: lin('#7c1016'), roughness: 0.25, metalness: 0.2, emissive: lin('#ff2a1e'), emissiveIntensity: 0 });
    M.plate = new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });

    /* Lower body: lofted along X from rounded cross-sections, so the flanks, hood edges and nose corners are curved.
       top(x) and bottom(x) describe the side silhouette; bottom(x) rises into the two wheel arches. */
    function interp(pts, x) {
      for (var i = 1; i < pts.length; i++) if (x <= pts[i][0]) { var a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
      return pts[pts.length - 1][1];
    }
    var TOP = [[-2.475, 1.00], [-2.46, 1.13], [-2.38, 1.27], [1.05, 1.25], [2.40, 1.09], [2.465, 1.045], [2.475, 1.00]];
    var BOT = [[-2.475, 0.66], [-2.44, 0.50], [-1.96, 0.36], [-1.925, 0.40], [-0.925, 0.40], [-0.90, 0.30], [0.90, 0.30], [0.925, 0.40], [1.925, 0.40], [1.97, 0.36], [2.36, 0.38], [2.46, 0.46], [2.475, 0.60]];
    function bottom(x) {
      var d1 = Math.abs(x + 1.425), d2 = Math.abs(x - 1.425);
      if (d1 < 0.5) return 0.40 + Math.sqrt(0.25 - d1 * d1);
      if (d2 < 0.5) return 0.40 + Math.sqrt(0.25 - d2 * d2);
      return interp(BOT, x);
    }
    function halfWidth(x) {
      var w = 0.97;
      if (x > 1.9) { var t = (x - 1.9) / 0.575; w *= 1 - 0.09 * t * t; if (x > 2.36) { var q = (x - 2.36) / 0.115; w *= 1 - 0.07 * q * q; } }
      else if (x < -2.0) { var u = (-2.0 - x) / 0.475; w *= 1 - 0.06 * u * u; if (x < -2.38) { var r = (-2.38 - x) / 0.095; w *= 1 - 0.05 * r * r; } }
      return w;
    }
    var xs = [], xi;
    for (xi = -2.475; xi < 2.4751; xi += 0.045) xs.push(Math.min(2.475, xi));
    [-1.925, -0.925, 0.925, 1.925, -1.9, -1.86, -0.95, -0.99, 0.95, 0.99, 1.86, 1.9, -2.46, -2.44, 2.46, 2.44, 2.475].forEach(function (v) { xs.push(v); });
    xs.sort(function (a, b) { return a - b; });
    xs = xs.filter(function (v, i) { return i === 0 || v - xs[i - 1] > 0.004; });
    var RING = 40, EXP = 2 / 7, pos = [], idx = [];
    xs.forEach(function (x) {
      var yt = interp(TOP, x), yb = bottom(x), yc = (yt + yb) / 2, hh = (yt - yb) / 2, w = halfWidth(x);
      for (var j = 0; j < RING; j++) {
        var th = j / RING * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        pos.push(x, yc + hh * (sn < 0 ? -1 : 1) * Math.pow(Math.abs(sn), EXP), w * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), EXP));
      }
    });
    for (var k = 0; k < xs.length - 1; k++) for (var j2 = 0; j2 < RING; j2++) {
      var a0 = k * RING + j2, a1 = k * RING + (j2 + 1) % RING, b0 = a0 + RING, b1 = a1 + RING;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
    [0, xs.length - 1].forEach(function (st) { /* flat end caps */
      var base = pos.length / 3, x = xs[st], yc = (interp(TOP, x) + bottom(x)) / 2;
      pos.push(x, yc, 0);
      for (var j = 0; j < RING; j++) pos.push(pos[(st * RING + j) * 3], pos[(st * RING + j) * 3 + 1], pos[(st * RING + j) * 3 + 2]);
      for (var m = 0; m < RING; m++) idx.push(base, base + 1 + m, base + 1 + (m + 1) % RING);
    });
    var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
    M.paint.side = T.DoubleSide;
    g.add(new T.Mesh(bg, M.paint));

    /* Cabin glass volume, then roof and pillars on top of it. */
    var gh = poly([[1.15, 1.12], [0.34, 1.86], [-2.06, 1.885], [-2.39, 1.12]]);
    g.add(new T.Mesh(deform(extrude(gh, 1.86, 0), cabinTaper), M.glass));
    var roof = poly([[0.46, 1.79], [0.30, 1.885], [-2.08, 1.91], [-2.17, 1.80]]);
    g.add(new T.Mesh(deform(extrude(roof, 1.885, 0.02), cabinTaper), M.paint));
    function pillar(pts, mat) {
      [-1, 1].forEach(function (side) {
        var pg = new T.ExtrudeGeometry(poly(pts), { depth: 0.06, bevelEnabled: false });
        pg.translate(0, 0, side > 0 ? 0.885 : -0.945);
        g.add(new T.Mesh(deform(pg, cabinTaper), mat));
      });
    }
    pillar([[1.20, 1.12], [1.05, 1.12], [0.26, 1.84], [0.40, 1.84]], M.paint);   /* A */
    pillar([[-0.03, 1.12], [-0.15, 1.12], [-0.15, 1.84], [-0.05, 1.84]], M.black); /* B */
    pillar([[-1.17, 1.12], [-1.29, 1.12], [-1.29, 1.84], [-1.19, 1.84]], M.black); /* C */
    pillar([[-1.90, 1.12], [-2.44, 1.12], [-2.10, 1.86], [-1.84, 1.86]], M.paint); /* D */

    /* Underbody and wheel wells. */
    g.add(box(4.5, 0.56, 1.58, M.dark, 0, 0.62, 0));
    [-1, 1].forEach(function (side) { g.add(box(1.76, 0.045, 0.17, M.dark, 0, 0.30, side * 0.985)); }); /* side steps */

    /* Hood: raised outer sections leave the facelift's recessed centre channel. */
    [-1, 1].forEach(function (side) {
      var h = box(1.26, 0.022, 0.42, M.paint, 1.74, 1.172, side * 0.47); h.rotation.z = -0.118; g.add(h);
    });

    /* Front fascia. */
    g.add(box(0.06, 0.36, 1.04, M.black, 2.462, 0.89, 0));
    [[1.00, 1.06], [0.89, 0.99], [0.78, 0.90]].forEach(function (b) { g.add(box(0.05, 0.062, b[1], M.chrome, 2.495, b[0], 0)); });
    var badge = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.02, 28), M.chrome); /* plain oval placeholder, no logo */
    badge.rotation.z = Math.PI / 2; badge.scale.set(1, 1, 1.45); badge.position.set(2.53, 0.89, 0); g.add(badge);
    [-1, 1].forEach(function (side) {
      var hh2 = box(0.10, 0.165, 0.35, M.black, 2.378, 0.975, side * 0.612); hh2.rotation.y = -side * 0.33; g.add(hh2);
      var hl = box(0.10, 0.11, 0.30, M.lens, 2.396, 0.968, side * 0.607); hl.rotation.y = -side * 0.33; g.add(hl);
      var fog = box(0.05, 0.065, 0.15, M.lens, 2.40, 0.50, side * 0.62); fog.rotation.y = -side * 0.3; g.add(fog);
      /* mirrors */
      g.add(box(0.11, 0.15, 0.22, M.paint, 0.93, 1.34, side * 1.07));
      g.add(box(0.06, 0.04, 0.10, M.black, 0.93, 1.28, side * 0.96));
      /* door shut lines and handles */
      [0.86, -0.09, -0.90].forEach(function (x) { g.add(box(0.012, 0.88, 0.012, M.black, x, 0.80, side * 0.9705)); });
      [0.02, -0.80].forEach(function (x) { g.add(box(0.17, 0.035, 0.03, M.paint, x, 1.09, side * 0.982)); });
      /* tail lamps */
      g.add(box(0.07, 0.25, 0.30, M.tail, -2.435, 1.10, side * 0.745));
      g.add(box(0.05, 0.13, 0.26, M.tail, -2.455, 1.115, side * 0.44));
      g.add(box(0.03, 0.04, 0.16, M.tail, -2.452, 0.52, side * 0.74));
    });
    g.add(box(0.05, 0.10, 0.92, M.black, 2.452, 0.47, 0));           /* lower intake */
    g.add(box(0.04, 0.05, 0.58, M.chrome, -2.47, 1.125, 0));         /* tailgate garnish */

    /* Licence plates. Front offset is owner-reported and configurable. */
    var frontPlate = new T.Mesh(new T.PlaneGeometry(0.46, 0.125), M.plate);
    frontPlate.rotation.y = Math.PI / 2; g.add(frontPlate);
    var frontBack = box(0.012, 0.14, 0.48, M.black, 0, 0, 0); g.add(frontBack);
    var rearPlate = new T.Mesh(new T.PlaneGeometry(0.46, 0.125), M.plate);
    rearPlate.rotation.y = -Math.PI / 2; rearPlate.position.set(-2.487, 0.86, 0); g.add(rearPlate);
    g.add(box(0.012, 0.14, 0.48, M.black, -2.478, 0.86, 0));

    /* Wheels. */
    var tireGeo = new T.LatheGeometry([[0.24, -0.14], [0.365, -0.1425], [0.40, -0.105], [0.40, 0.105], [0.365, 0.1425], [0.24, 0.14]]
      .map(function (p) { return new T.Vector2(p[0], p[1]); }), 44);
    tireGeo.rotateX(Math.PI / 2);
    function wheel(x, side) {
      var w = new T.Group(), out = side * 0.105;
      w.add(new T.Mesh(tireGeo, M.tire));
      var disc = new T.Mesh(new T.CylinderGeometry(0.245, 0.245, 0.03, 36), M.dark); disc.rotation.x = Math.PI / 2; disc.position.z = out; w.add(disc);
      var lip = new T.Mesh(new T.TorusGeometry(0.236, 0.02, 8, 44), M.alloy); lip.position.z = out + side * 0.02; w.add(lip);
      for (var i = 0; i < 6; i++) {
        var sp = box(0.19, 0.058, 0.03, M.alloy, 0, 0, 0), a = i * Math.PI / 3;
        sp.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, out + side * 0.022); sp.rotation.z = a; w.add(sp);
      }
      var cap = new T.Mesh(new T.CylinderGeometry(0.062, 0.062, 0.04, 20), M.alloy); cap.rotation.x = Math.PI / 2; cap.position.z = out + side * 0.03; w.add(cap);
      w.position.set(x, 0.40, side * 0.835); g.add(w);
    }
    wheel(1.425, 1); wheel(1.425, -1); wheel(-1.425, 1); wheel(-1.425, -1);

    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });

    var state = { text: opts.plate || '', masked: !!opts.masked, offset: opts.plateOffset == null ? -0.36 : opts.plateOffset };
    function applyPlate() {
      if (M.plate.map) M.plate.map.dispose();
      M.plate.map = plateTexture(state.text, state.masked); M.plate.needsUpdate = true;
      frontPlate.position.set(2.486, 0.64, state.offset); frontBack.position.set(2.476, 0.64, state.offset);
    }
    applyPlate();

    return {
      group: g, materials: M,
      setColor: function (hex) { M.paint.color.copy(lin(hex)); },
      setPlate: function (text, masked) { state.text = text; state.masked = !!masked; applyPlate(); },
      setPlateOffset: function (z) { state.offset = z; applyPlate(); },
      setLamps: function (k) { M.lens.emissiveIntensity = 1.6 * k; M.tail.emissiveIntensity = 1.1 * k; },
      setEnvIntensity: function (k) { for (var n in M) { M[n].envMapIntensity = k; } }
    };
  };
})(window.LC = window.LC || {});
