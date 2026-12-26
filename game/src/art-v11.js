// Horizon Drift v11 art module — cover environment base (chunk 1)
(function () {
  'use strict';
  var THREE = window.THREE;
  var HD = window.HD || {};

  var state = { scene: null, camera: null, renderer: null, mode: null, group: null, anim: [], stage: null, hud: null };

  // ---------------------------------------------------------------- rng
  var _rseed = 1;
  function rngSeed(s) { _rseed = (s >>> 0) || 1; }
  function rng() {
    _rseed = (_rseed + 0x6D2B79F5) >>> 0;
    var t = _rseed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rngRange(a, b) { return a + rng() * (b - a); }

  // ---------------------------------------------------------------- materials
  function mat(color, opts) {
    opts = opts || {};
    var m = new THREE.MeshStandardMaterial({ color: (color === undefined ? 0xffffff : color) });
    if (opts.emissive !== undefined) m.emissive = new THREE.Color(opts.emissive);
    if (opts.emissiveIntensity !== undefined) m.emissiveIntensity = opts.emissiveIntensity;
    if (opts.roughness !== undefined) m.roughness = opts.roughness;
    if (opts.metalness !== undefined) m.metalness = opts.metalness;
    if (opts.transparent !== undefined) m.transparent = opts.transparent;
    if (opts.opacity !== undefined) m.opacity = opts.opacity;
    if (opts.map !== undefined) m.map = opts.map;
    if (opts.flatShading !== undefined) m.flatShading = opts.flatShading;
    if (opts.side !== undefined) m.side = opts.side;
    if (opts.wireframe !== undefined) m.wireframe = opts.wireframe;
    return m;
  }

  // ---------------------------------------------------------------- meshes
  function box(parent, w, h, d, material, x, y, z, rx, ry, rz) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function cyl(parent, r, h, material, x, y, z, rx, ry, rz, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 24), material);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function cone(parent, r, h, material, x, y, z, rx, ry, rz, seg) {
    var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 24), material);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function sph(parent, r, material, x, y, z, rx, ry, rz, seg) {
    var s = seg || 24;
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.max(8, s >> 1)), material);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function limb(parent, r, x1, y1, z1, x2, y2, z2, material) {
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), material);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    var dir = new THREE.Vector3(dx, dy, dz).normalize();
    m.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function shadowDisc(parent, x, y, z, r) {
    var m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), mat(0x000000, { transparent: true, opacity: 0.35 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.02, z);
    m.receiveShadow = true;
    m.castShadow = false;
    if (parent) parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------- ground
  function baseY(x, z) {
    var h = 0;
    try { if (window.HD && HD.terrain && HD.terrain.getHeight) h = HD.terrain.getHeight(x, z) || 0; } catch (e) {}
    return h + 0.32;
  }
  function stageGroup(mode) {
    var want = (mode === 'boss') ? 'artV9BossStage' : 'artV9CoverStage';
    var scene = state.scene;
    if (!scene) return null;
    var found = null;
    try {
      scene.traverse(function (o) { if (!found && o.name === want) found = o; });
    } catch (e) {}
    return found;
  }
  function hideLegacyAndStage() {
    try {
      var H = window.HD;
      if (H && H.hero && H.hero.object) H.hero.object.visible = false;
      if (H && H.horse && H.horse.object) H.horse.object.visible = false;
      if (H && H.creatures && H.creatures.bosses) {
        var bs = H.creatures.bosses;
        for (var i = 0; i < bs.length; i++) {
          var e = bs[i];
          if (e && e.bossKind === 'ember' && e.mesh) e.mesh.visible = false;
        }
      }
    } catch (e) {}
    var st = state.stage;
    if (st && st.children) {
      for (var i = 0; i < st.children.length; i++) {
        var c = st.children[i];
        if (c !== state.group && c.name !== 'artV11Group') c.visible = false;
      }
    }
  }

  // ---------------------------------------------------------------- textures
  function procTexture(kind) {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var ctx = c.getContext('2d');
    rngSeed(77);
    if (kind === 'grass') {
      ctx.fillStyle = '#4a9450'; ctx.fillRect(0, 0, 128, 128);
      for (var i = 0; i < 220; i++) {
        var bx = rng() * 128, by = rng() * 128;
        var g = ['#3d7a42', '#57a85c', '#66b35f'][Math.floor(rng() * 3)];
        ctx.strokeStyle = g; ctx.lineWidth = 1 + rng() * 2;
        ctx.beginPath();
        ctx.moveTo(bx, by + 4);
        ctx.quadraticCurveTo(bx + (rng() - 0.5) * 6, by - 6, bx + (rng() - 0.5) * 8, by - 14);
        ctx.stroke();
      }
    } else if (kind === 'stone') {
      ctx.fillStyle = '#8a8a92'; ctx.fillRect(0, 0, 128, 128);
      for (var j = 0; j < 14; j++) {
        var sx = rng() * 110, sy = rng() * 110, sw = 14 + rng() * 22, sh = 10 + rng() * 10;
        ctx.fillStyle = ['#9a9aa2', '#7a7a82', '#969696'][Math.floor(rng() * 3)];
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#6a6a72'; ctx.lineWidth = 1; ctx.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);
      }
      for (var k2 = 0; k2 < 60; k2++) { ctx.fillStyle = '#707078'; ctx.fillRect(rng() * 128, rng() * 128, 2, 2); }
    } else if (kind === 'wood') {
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(0, 0, 128, 128);
      for (var p = 0; p < 9; p++) {
        var px = p * 14 + 4;
        ctx.fillStyle = ['#9a6a42', '#7a4a32', '#a5744a'][p % 3];
        ctx.fillRect(px, 0, 11, 128);
        ctx.strokeStyle = '#6a3a28'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px + 5, 0); ctx.quadraticCurveTo(px + 5 + (p % 2 ? 3 : -3), 64, px + 5, 128); ctx.stroke();
      }
    } else if (kind === 'roof') {
      ctx.fillStyle = '#b06030'; ctx.fillRect(0, 0, 128, 128);
      for (var row = 0; row < 16; row++) {
        var ry = row * 8;
        ctx.fillStyle = (row % 2) ? '#c07038' : '#a85828';
        ctx.fillRect(0, ry, 128, 7);
        for (var tx = 4; tx < 128; tx += 16) {
          ctx.strokeStyle = '#904820'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(tx, ry + 7, 3.2, Math.PI, Math.PI * 2); ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = '#103838'; ctx.fillRect(0, 0, 128, 128);
      ctx.globalAlpha = 0.5;
      for (var s = 0; s < 26; s++) {
        ctx.strokeStyle = ['#26c9c9', '#3ad6d6', '#18b8b8'][s % 3];
        ctx.lineWidth = 2 + (s % 3);
        var yy = 6 + s * 4.6;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(128, yy + (s % 2 ? 6 : -6)); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  var _texCache = {};
  function tex(kind) {
    if (!_texCache[kind]) _texCache[kind] = procTexture(kind);
    return _texCache[kind];
  }

  // ---------------------------------------------------------------- api core
  function init(scene, camera, renderer) {
    state.scene = scene; state.camera = camera; state.renderer = renderer;
    try {
      if (renderer) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;
        if (renderer.outputColorSpace !== undefined) renderer.outputColorSpace = THREE.sRGBEncoding;
        else if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
        if (typeof window.devicePixelRatio === 'number') renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      }
    } catch (e) {}
  }

  function removeHUD() {
    var old = document.getElementById('v11-hud');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    state.hud = null;
  }

  function buildHUD(mode) {
    removeHUD();
    var d = document;
    try {
      var mm = d.getElementById('minimap'); if (mm) mm.style.display = 'none';
      var cp = d.getElementById('compass'); if (cp) cp.style.display = 'none';
      var q = d.getElementById('quest-card');
      if (q) {
        q.style.background = 'rgba(20,16,32,0.72)';
        q.style.border = '2px solid #e8b64c';
        q.style.borderRadius = '12px';
        q.style.color = '#fff3d6';
        q.style.backdropFilter = 'blur(6px)';
      }
    } catch (e) {}
    var hud = d.createElement('div');
    hud.id = 'v11-hud';
    hud.style.position = 'fixed';
    hud.style.inset = '0';
    hud.style.pointerEvents = 'none';
    hud.style.zIndex = '950';
    d.body.appendChild(hud);
    state.hud = hud;

    // circular minimap top-right
    var wrap = d.createElement('div');
    wrap.style.position = 'absolute';
    wrap.style.top = '10px';
    wrap.style.right = '10px';
    wrap.style.width = '176px';
    wrap.style.height = '176px';
    wrap.style.borderRadius = '50%';
    wrap.style.border = '3px solid #e8b64c';
    wrap.style.overflow = 'hidden';
    wrap.style.background = 'rgba(10,14,24,0.55)';
    wrap.style.boxShadow = '0 0 14px rgba(232,182,76,0.35)';
    var cv = d.createElement('canvas');
    cv.width = 176; cv.height = 176;
    cv.style.width = '176px'; cv.style.height = '176px';
    wrap.appendChild(cv);
    hud.appendChild(wrap);
    drawMini(cv.getContext('2d'), mode);

    // controls pill bottom-centre
    var pill = d.createElement('div');
    pill.style.position = 'absolute';
    pill.style.bottom = '14px';
    pill.style.left = '50%';
    pill.style.transform = 'translateX(-50%)';
    pill.style.background = 'rgba(16,14,24,0.68)';
    pill.style.border = '1px solid rgba(232,182,76,0.35)';
    pill.style.borderRadius = '999px';
    pill.style.padding = '8px 18px';
    pill.style.fontFamily = 'sans-serif';
    pill.style.fontSize = '13px';
    pill.style.color = '#efe6cf';
    pill.style.letterSpacing = '0.5px';
    pill.innerHTML = '<span style="background:rgba(255,255,255,0.12);border:1px solid rgba(232,182,76,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#e8b64c">WASD</span>Move · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(232,182,76,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#e8b64c">Shift</span>Gallop · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(232,182,76,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#e8b64c">E</span>Talk · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(232,182,76,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#e8b64c">F</span>Attack · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(232,182,76,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#e8b64c">M</span>Map · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(232,182,76,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#e8b64c">I</span>Bag';
    hud.appendChild(pill);

    if (mode === 'cover') {
      var dia = d.createElement('div');
      dia.style.position = 'absolute';
      dia.style.left = '16px';
      dia.style.bottom = '86px';
      dia.style.width = '330px';
      dia.style.background = 'rgba(20,16,32,0.78)';
      dia.style.border = '1px solid rgba(232,182,76,0.4)';
      dia.style.borderRadius = '12px';
      dia.style.padding = '10px 14px';
      dia.style.backdropFilter = 'blur(6px)';
      var nm = d.createElement('div');
      nm.style.color = '#e8b64c';
      nm.style.fontWeight = 'bold';
      nm.style.fontSize = '15px';
      nm.style.marginBottom = '4px';
      nm.textContent = 'Elder Maren';
      var ln = d.createElement('div');
      ln.style.color = '#fff3d6';
      ln.style.fontSize = '13px';
      ln.style.lineHeight = '1.45';
      ln.textContent = 'The bridge bells are silent, rider. Cross to the castle before dusk.';
      var hk = d.createElement('div');
      hk.style.color = '#e8b64c';
      hk.style.fontSize = '11px';
      hk.style.marginTop = '6px';
      hk.style.opacity = '0.85';
      hk.textContent = 'E — Talk';
      dia.appendChild(nm); dia.appendChild(ln); dia.appendChild(hk);
      hud.appendChild(dia);
    }
  }

  function drawMini(ctx, mode) {
    var W = 176, C = 88;
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.beginPath(); ctx.arc(C, C, 86, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#24663a'; ctx.fillRect(0, 0, W, W);
    var blobs = [[30,40,26,18],[120,30,22,20],[60,120,30,16],[140,110,24,22],[20,90,18,14],[100,60,16,16],[50,30,14,12],[130,140,20,18]];
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      ctx.fillStyle = ['#2f7a45', '#3d8f4f', '#57a85c'][i % 3];
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(b[0], b[1], b[2], b[3], 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1f5c33';
    for (var f = 0; f < 40; f++) {
      var fx = 10 + Math.sin(f * 5.7) * 70 + 88, fy = 20 + ((f * 37) % 140);
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    // river band curving
    ctx.strokeStyle = '#26c9c9'; ctx.lineWidth = 7; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(30, 86); ctx.quadraticCurveTo(88, 78, 146, 90); ctx.stroke();
    ctx.globalAlpha = 1;
    // road tan curve
    ctx.strokeStyle = '#d9a864'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.moveTo(88, 120); ctx.lineTo(88, 96); ctx.quadraticCurveTo(92, 84, 104, 70); ctx.stroke();
    ctx.globalAlpha = 1;
    // castle icon top
    ctx.fillStyle = '#c9a064';
    ctx.fillRect(100, 44, 6, 14); ctx.fillRect(112, 44, 6, 14); ctx.fillRect(96, 50, 26, 8);
    ctx.fillStyle = '#e8b64c';
    ctx.fillRect(100, 38, 6, 6); ctx.fillRect(112, 38, 6, 6);
    // village houses left
    ctx.fillStyle = '#b08050';
    ctx.fillRect(48, 78, 9, 8); ctx.fillRect(60, 82, 9, 8); ctx.fillRect(40, 90, 10, 8);
    ctx.fillStyle = '#7a4a32'; ctx.fillRect(51, 74, 3, 5);
    // windmill dot
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(66, 66, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(66, 58); ctx.lineTo(66, 50); ctx.moveTo(60, 62); ctx.lineTo(53, 59); ctx.moveTo(72, 62); ctx.lineTo(79, 59); ctx.stroke();
    // quest diamond gold
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath(); ctx.moveTo(88, 66); ctx.lineTo(94, 72); ctx.lineTo(88, 78); ctx.lineTo(82, 72); ctx.closePath(); ctx.fill();
    // player arrow centre pointing up
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(88, 74); ctx.lineTo(92, 84); ctx.lineTo(88, 81); ctx.lineTo(84, 84); ctx.closePath(); ctx.fill();
    ctx.fillRect(87, 84, 2, 10);
    if (mode === 'boss') {
      ctx.fillStyle = '#ff4a4a';
      ctx.beginPath(); ctx.arc(88, 104, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(85, 104, 6, 2);
    }
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', C, 20);
    var vg = ctx.createRadialGradient(C, C, 60, C, C, 88);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg;
    ctx.beginPath(); ctx.arc(C, C, 88, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(C, C, 85, 0, Math.PI * 2); ctx.stroke();
  }

  var BUILDERS = {};

  function setupShot(mode) {
    state.mode = mode;
    state.anim = [];
    state.birds = [];
    state.clouds = [];
    removeHUD();
    if (mode === 'cover' || mode === 'boss') {
      var stage = stageGroup(mode);
      state.stage = stage;
      var grp = null;
      if (stage) {
        var old = stage.getObjectByName('artV11Group');
        if (old) { try { stage.remove(old); } catch (e) {} }
        grp = new THREE.Group();
        grp.name = 'artV11Group';
        stage.add(grp);
      }
      state.group = grp;
      if (grp) {
        rngSeed(mode === 'boss' ? 7701 : 4242);
        try { if (BUILDERS[mode]) BUILDERS[mode](grp, { scene: state.scene, camera: state.camera, renderer: state.renderer, baseY: baseY }); } catch (e) {}
        if (mode === 'cover') hideLegacyAndStage();
      }
      buildHUD(mode);
      var camf = BUILDERS[mode + 'Cam'];
      if (camf) { try { var r = camf(); if (r) return r; } catch (e) {} }
      return null;
    }
    if (mode === 'map' || mode === 'inventory') {
      rngSeed(mode === 'map' ? 8802 : 8803);
      try { if (BUILDERS[mode]) BUILDERS[mode](null, { scene: state.scene, camera: state.camera, renderer: state.renderer, baseY: baseY }); } catch (e) {}
      return null;
    }
    return null;
  }

  function assertSky(mode) {
    var scene = state.scene;
    if (!scene) return;
    var fogCol, fogNear, fogFar, tCol, mCol, bCol;
    if (mode === 'cover') { fogCol = 0xf2a56b; fogNear = 90; fogFar = 620; tCol = 0x2a1a5e; mCol = 0xc94f7c; bCol = 0xffb35c; }
    else { fogCol = 0x8a4a52; fogNear = 45; fogFar = 380; tCol = 0x1c1038; mCol = 0x8a3049; bCol = 0xff8a3d; }
    try { scene.fog = new THREE.Fog(fogCol, fogNear, fogFar); } catch (e) {}
    var sky = null;
    try {
      scene.traverse(function (o) {
        if (!sky && o.material && o.material.uniforms && o.material.uniforms.topColor && o.name && o.name.toLowerCase().indexOf('sky') >= 0) sky = o;
      });
    } catch (e) {}
    if (!sky || !sky.material || !sky.material.uniforms) return;
    var u = sky.material.uniforms;
    try { if (u.topColor && u.topColor.value) { if (u.topColor.value.set) u.topColor.value.set(tCol); else u.topColor.value = tCol; } } catch (e) {}
    try { if (u.midColor && u.midColor.value) { if (u.midColor.value.set) u.midColor.value.set(mCol); else u.midColor.value = mCol; } } catch (e) {}
    try { if (u.bottomColor && u.bottomColor.value) { if (u.bottomColor.value.set) u.bottomColor.value.set(bCol); else u.bottomColor.value = bCol; } } catch (e) {}
  }

  function update(dt, t) {
    var mode = state.mode;
    if (mode === 'cover' || mode === 'boss') {
      try { if (mode === 'cover') hideLegacyAndStage(); } catch (e) {}
      if (state.group) state.group.visible = true;
      var a = state.anim;
      for (var i = 0; i < a.length; i++) { try { a[i](dt, t); } catch (e) {} }
      try {
        var mm = document.getElementById('minimap'); if (mm) mm.style.display = 'none';
        var cp = document.getElementById('compass'); if (cp) cp.style.display = 'none';
      } catch (e) {}
      try { assertSky(mode); } catch (e) {}
    }
  }

  BUILDERS.cover = function (g, ctx) {
    var C = { x: -630, z: -380 };
    var by = ctx.baseY(C.x, C.z);
    var gtex = tex('grass');
    gtex.repeat.set(10, 10);
    var woodMat = mat(0xc98a5a, { map: tex('wood'), roughness: 0.85 });
    var stoneMat = mat(0x8a8a96, { map: tex('stone'), roughness: 0.95, flatShading: true });
    var tanMat = mat(0xc9a064, { roughness: 0.9 });

    // ground disc
    var gr = new THREE.Mesh(new THREE.CircleGeometry(110, 64), mat(0x4aa05c, { map: gtex, side: THREE.DoubleSide }));
    gr.rotation.x = -Math.PI / 2;
    gr.position.set(C.x, by - 0.05, C.z);
    gr.receiveShadow = true; gr.castShadow = false;
    g.add(gr);

    // gentle hill ring
    var hillAngles = [15, 60, 105, 145, 30, 75, 120, 160, 350, 25];
    var hillCols = [0x4da653, 0x3f9150, 0x4da653, 0x3f9150, 0x4da653];
    for (var hi = 0; hi < 10; hi++) {
      var ha = hillAngles[hi] * Math.PI / 180;
      var hd = rngRange(70, 100);
      var hx = C.x + Math.cos(ha) * hd, hz = C.z + Math.sin(ha) * hd;
      var hr = rngRange(22, 40);
      var hm = new THREE.Mesh(new THREE.SphereGeometry(hr, 20, 12), mat(hillCols[hi % 5], { flatShading: true }));
      hm.scale.set(1, 0.10, 1);
      var hy = ctx.baseY(hx, hz) - hr * 0.10 * 0.5;
      hm.position.set(hx, hy, hz);
      hm.castShadow = true; hm.receiveShadow = true;
      g.add(hm);
    }

    // far mountains blue-violet with small snow caps
    for (var mi = 0; mi < 7; mi++) {
      var mx = rngRange(-700, -565), mz = rngRange(-290, -276);
      var mr = rngRange(14, 22), mh = rngRange(15, 24);
      var my = ctx.baseY(mx, mz);
      var mc = 0x7a76b8;
      cone(g, mr, mh, mat(mc, { flatShading: true }), mx, my - 1.2 + mh / 2, mz, 0, 0, 0);
      var capH = mh * 0.34, capR = mr * 0.38;
      cone(g, capR, capH, mat(0xece9e2, { flatShading: true }), mx, my - 1.2 + mh - capH / 2 - 0.5, mz, 0, 0, 0);
    }
    // two low green hill ridges
    for (var ti = 0; ti < 2; ti++) {
      var tx = rngRange(-660, -600), tz = rngRange(-340, -318);
      var tr = rngRange(26, 34);
      var tm = new THREE.Mesh(new THREE.SphereGeometry(tr, 20, 12), mat(0x4d8a45, { flatShading: true }));
      tm.scale.set(1, 0.10, 1);
      tm.position.set(tx, ctx.baseY(tx, tz) - tr * 0.10 * 0.5, tz);
      tm.castShadow = true; tm.receiveShadow = true;
      g.add(tm);
    }

    // river
    var waterMat = mat(0x26c6c6, { map: tex('water'), transparent: true, opacity: 0.92, emissive: 0x113322, emissiveIntensity: 0.25, roughness: 0.4 });
    box(g, 180, 0.12, 8, waterMat, -630, ctx.baseY(-630, -370) + 0.06, -370, 0, 0, 0).castShadow = false;
    var foamMat = mat(0xfff6ec, { emissive: 0x443322, emissiveIntensity: 0.4 });
    var foams = [];
    function foamStreak(x, z, len, ph) {
      var f = box(g, len, 0.05, 0.5, foamMat, x, ctx.baseY(x, z) + 0.16, z, 0, 0, 0);
      f.castShadow = false;
      f.userData.ph = ph || 0;
      foams.push(f);
    }
    for (var fx = -715; fx < -535; fx += 13) {
      foamStreak(fx + rng() * 4, -374.3, 1.4 + rng() * 1.6, rng() * 12);
      foamStreak(fx + rng() * 4, -365.7, 1.4 + rng() * 1.6, rng() * 12);
    }
    [ -373.6, -371.4, -369.2, -366.8 ].forEach(function (pz) {
      foamStreak(-630.9, pz, 1.0, rng() * 12);
      foamStreak(-629.1, pz, 1.0, rng() * 12);
    });
    state.anim.push(function (dt, t) {
      var off = ((t * 14) % 12) - 6;
      for (var i = 0; i < foams.length; i++) {
        var f = foams[i];
        var base = f.userData.bx;
        if (base === undefined) { base = f.position.x; f.userData.bx = base; }
        f.position.x = base + off;
      }
    });
    // sandy banks
    box(g, 180, 0.08, 2.4, tanMat, -630, ctx.baseY(-630, -375.7) + 0.04, -375.7, 0, 0, 0).castShadow = false;
    box(g, 180, 0.08, 2.4, tanMat, -630, ctx.baseY(-630, -364.3) + 0.04, -364.3, 0, 0, 0).castShadow = false;

    // bridge
    var bz0 = -392, bz1 = -354, bx = -630, bw = 5.4, bn = 26;
    var plankMat = mat(0xc98a5a, { map: tex('wood'), roughness: 0.85 });
    for (var pi = 0; pi < bn; pi++) {
      var pt = (pi + 0.5) / bn;
      var pz = bz0 + (bz1 - bz0) * pt;
      var py = by + 0.4 + 1.5 * Math.sin(Math.PI * pt);
      var plank = box(g, bw, 0.16, (bz1 - bz0) / bn * 0.96, plankMat, bx, py - 0.08, pz, 0, 0, 0);
      plank.material.map.repeat.set(2, 1);
    }
    var beamMat = mat(0xa07048, { roughness: 0.9 });
    var edges = [bx - bw / 2 + 0.1, bx + bw / 2 - 0.1];
    for (var si = 0; si < 12; si++) {
      var s0 = si / 12, s1 = (si + 1) / 12;
      var z0 = bz0 + (bz1 - bz0) * s0, z1 = bz0 + (bz1 - bz0) * s1;
      var y0 = by + 0.4 + 1.5 * Math.sin(Math.PI * s0), y1 = by + 0.4 + 1.5 * Math.sin(Math.PI * s1);
      for (var e = 0; e < 2; e++) {
        var bm = box(g, 0.25, 0.2, Math.abs(z1 - z0) + 0.06, beamMat, edges[e], (y0 + y1) / 2 + 0.07, (z0 + z1) / 2, Math.atan2(y1 - y0, z1 - z0), 0, 0);
        bm.castShadow = true;
      }
    }
    // posts every plank pair + rails + rope swags
    var postMat = mat(0x8a5a3a, { roughness: 0.9 });
    var railMat = mat(0x6a4a2a, { roughness: 0.8 });
    var ropeMat = mat(0x4a3220, { roughness: 0.7 });
    var posts = [];
    for (var pj = 0; pj <= 13; pj++) {
      var q = pj / 13;
      var qz = bz0 + (bz1 - bz0) * q;
      var qy = by + 0.4 + 1.5 * Math.sin(Math.PI * q);
      for (var pe = 0; pe < 2; pe++) {
        var px = bx + (pe ? bw / 2 + 0.18 : -(bw / 2 + 0.18));
        var post = cyl(g, 0.08, 0.95, postMat, px, qy + 0.1 + 0.475, qz, 0, 0, 0);
        posts.push({ x: px, y: qy + 1.02, z: qz });
      }
    }
    function ropeSpan(pa, pb) {
      for (var lv = 0; lv < 2; lv++) {
        var ly1 = pa.y - 0.92 + lv * 0.38, ly2 = pb.y - 0.92 + lv * 0.38;
        limb(g, 0.045, pa.x, ly1, pa.z, pb.x, ly2, pb.z, railMat);
      }
      var q1x = pa.x + (pb.x - pa.x) / 3, q1z = pa.z + (pb.z - pa.z) / 3, q1y = pa.y - 0.32;
      var q2x = pa.x + (pb.x - pa.x) * 2 / 3, q2z = pa.z + (pb.z - pa.z) * 2 / 3, q2y = pb.y - 0.42;
      limb(g, 0.02, pa.x, pa.y, pa.z, q1x, q1y, q1z, ropeMat);
      limb(g, 0.02, q1x, q1y, q1z, q2x, q2y, q2z, ropeMat);
      limb(g, 0.02, q2x, q2y, q2z, pb.x, pb.y, pb.z, ropeMat);
    }
    for (var rj = 0; rj < posts.length - 2; rj += 2) { ropeSpan(posts[rj], posts[rj + 2]); }
    for (var rj2 = 1; rj2 < posts.length - 1; rj2 += 2) { ropeSpan(posts[rj2], posts[rj2 + 2]); }
    // stone piers
    [ -373.5, -371.3, -369.1, -366.9 ].forEach(function (pz) {
      var tq = (pz - bz0) / (bz1 - bz0);
      var deckY = by + 0.4 + 1.5 * Math.sin(Math.PI * tq) - 0.2;
      var py2 = ctx.baseY(-630, pz) - 0.25;
      box(g, 1.0, Math.max(0.5, deckY - py2), 1.0, stoneMat, -630, py2 + Math.max(0.5, deckY - py2) / 2, pz, 0, 0, 0);
    });
    // lantern posts along route (-630,-354)->(-646,-314)
    var lampPosZ = [-354, -344, -334, -324];
    var lampOffset = 0;
    var lampMat = mat(0xffd9a0,{emissive:0xffb35c,emissiveIntensity:2.2});
    lampPosZ.forEach(function (lz, li) {
      var lq = (lz - bz0) / (bz1 - bz0);
      var ly = by + 0.4 + 1.5 * Math.sin(Math.PI * lq);
      var dx = -16 * (li / (lampPosZ.length - 1));
      var lx = -630 + dx - bw / 2 + 0.4;
      cyl(g, 0.07, 1.5, postMat, lx, ly + 0.75, lz, 0, 0, 0);
      sph(g, 0.15, lampMat, lx, ly + 1.55, lz, 0, 0, 0).castShadow = false;
    });
    var lampLight1 = new THREE.PointLight(0xff9a4a, 0.7, 18);
    lampLight1.position.set(-627.4, by + 0.4 + 1.5 * Math.sin(Math.PI * ((-377 - bz0) / (bz1 - bz0))) + 1.6, -377);
    g.add(lampLight1);
    var lampLight2 = new THREE.PointLight(0xff9a4a, 0.7, 18);
    lampLight2.position.set(-632.6, by + 0.4 + 1.5 * Math.sin(Math.PI * ((-365 - bz0) / (bz1 - bz0))) + 1.6, -365);
    g.add(lampLight2);

    // paths
    var pathMat = mat(0xc9a064, { roughness: 0.95 });
    for (var npi = 0; npi < 6; npi++) {
      var nt = (npi + 0.5) / 6;
      var nx = -630 - Math.pow(nt, 0.8) * 14, nz = -354 + nt * 22;
      box(g, 2.2, 0.07, 4.6, pathMat, nx, ctx.baseY(nx, nz) + 0.04, nz, 0, 0, 0).castShadow = false;
    }
    for (var spi = 0; spi < 8; spi++) {
      var sz = -392 - (spi + 0.5) * 4.8;
      box(g, 2.2, 0.07, 4.6, pathMat, -630 - Math.abs(sz - bz0) * 14 / 38, ctx.baseY(-630, sz) + 0.04, sz, 0, 0, 0).castShadow = false;
    }

    // foreground pines
function pine(x, z, sc) {
      var tr = cyl(g, 0.22 * sc, 4 * sc, mat(0x6a4a32, { roughness: 0.9 }), x, ctx.baseY(x, z) + 2 * sc, z);
      var pm = mat(0x0a4a2e, { flatShading: true });
      cone(g, 2.1 * sc, 2 * sc, pm, x, ctx.baseY(x, z) + 3.2 * sc + 1 * sc, z);
      cone(g, 1.5 * sc, 1.8 * sc, pm, x, ctx.baseY(x, z) + 4.4 * sc + 0.9 * sc, z);
      cone(g, 0.9 * sc, 1.4 * sc, pm, x, ctx.baseY(x, z) + 5.4 * sc + 0.7 * sc, z);
      cone(g, 1.0 * sc, 0.4 * sc, mat(0x0e5c38, { flatShading: true }), x, ctx.baseY(x, z) + 4.2 * sc + 1 * sc, z);
      cone(g, 0.7 * sc, 0.3 * sc, mat(0x083d26, { flatShading: true }), x, ctx.baseY(x, z) + 5.2 * sc + 0.9 * sc, z);
    }
    pine(-639.5, -391, 1.4);
    pine(-620.5, -392, 1.3);

    // scatter grass instanced
    var grassGeo = new THREE.ConeGeometry(0.1, 0.55, 6);
    var grassIM = new THREE.InstancedMesh(grassGeo, mat(0x4e9a4f, { flatShading: true }), 400);
    grassIM.castShadow = true; grassIM.receiveShadow = true;
    g.add(grassIM);
    var dummy = new THREE.Object3D();
    var placed = 0, guard = 0;
    while (placed < 400 && guard < 6000) {
      guard++;
      var ax = C.x + rngRange(-45, 45), az = C.z + rngRange(-45, 45);
      if (az > -376.5 && az < -363.5) continue;
      if (Math.abs(ax + 630) < 4 && az > -393 && az < -353) continue;
      if (Math.abs(ax + 630) < 2.2 && az < -391) continue;
      var segTr = (az + 354) / 24;
      var segT = segTr < 0 ? 0 : (segTr > 1 ? 1 : segTr);
      var nearX = -630 + Math.pow(segT, 0.8) * 16;
      if (Math.abs(ax - nearX) < 2.4 && az > -354 && az < -330) continue;
      var ay = ctx.baseY(ax, az) + 0.2;
      dummy.position.set(ax, ay, az);
      dummy.rotation.set(rng() * 0.3, rng() * 6.28, 0);
      dummy.scale.set(1, 0.7 + rng() * 0.7, 1);
      dummy.updateMatrix();
      grassIM.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    grassIM.instanceMatrix.needsUpdate = true;
    grassIM.count = placed;
    // flowers instanced
    var flMat = [mat(0xff9ec8), mat(0xffe29e), mat(0xffffff)];
    var flIMs = [];
    [50, 50, 50].forEach(function (cnt, ci) {
      var im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5), flMat[ci], cnt);
      im.castShadow = true;
      g.add(im);
      flIMs.push(im);
    });
    var fplaced = [0, 0, 0], fguard = 0;
    while (fplaced[0] + fplaced[1] + fplaced[2] < 150 && fguard < 4000) {
      fguard++;
      var fx2 = C.x + rngRange(-44, 44), fz2 = C.z + rngRange(-44, 44);
      if (fz2 > -376 && fz2 < -364) continue;
      if (Math.abs(fx2 + 630) < 4 && fz2 > -393 && fz2 < -353) continue;
      var ci2 = (fplaced[0] + fplaced[1] + fplaced[2]) % 3;
      dummy.position.set(fx2, ctx.baseY(fx2, fz2) + 0.12, fz2);
      dummy.scale.setScalar(0.7 + rng() * 0.8);
      dummy.updateMatrix();
      flIMs[ci2].setMatrixAt(fplaced[ci2], dummy.matrix);
      fplaced[ci2]++;
    }
    for (var fi = 0; fi < 3; fi++) { flIMs[fi].instanceMatrix.needsUpdate = true; flIMs[fi].count = fplaced[fi]; }
    // rocks
    for (var ri = 0; ri < 25; ri++) {
      var rx2 = C.x + rngRange(-44, 44), rz2 = C.z + rngRange(-44, 44);
      if (rz2 > -376 && rz2 < -364) continue;
      if (Math.abs(rx2 + 630) < 4 && rz2 > -393 && rz2 < -353) continue;
      var rm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + rng() * 0.5, 0), mat(0x8a8a96, { flatShading: true, roughness: 0.95 }));
      rm.position.set(rx2, ctx.baseY(rx2, rz2) + 0.25, rz2);
      rm.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      rm.castShadow = true; rm.receiveShadow = true;
      g.add(rm);
    }
    // bushes
    for (var bi = 0; bi < 30; bi++) {
      var bux = C.x + rngRange(-44, 44), buz = C.z + rngRange(-44, 44);
      if (buz > -376 && buz < -364) continue;
      if (Math.abs(bux + 630) < 4 && buz > -393 && buz < -353) continue;
      var bm2 = new THREE.Mesh(new THREE.SphereGeometry(0.7 + rng() * 0.5, 10, 8), mat(0x3d6b3d, { flatShading: true }));
      bm2.scale.set(1, 0.55, 1);
      bm2.position.set(bux, ctx.baseY(bux, buz) + 0.25, buz);
      bm2.castShadow = true; bm2.receiveShadow = true;
      g.add(bm2);
    }

    // birds
    var birdCol = mat(0x23212a);
    for (var bi2 = 0; bi2 < 9; bi2++) {
      var bird = new THREE.Group();
      var b1 = box(bird, 0.05, 0.04, 1.05, birdCol, -0.22, 0, 0, 0, 0.38, 0);
      var b2 = box(bird, 0.05, 0.04, 1.05, birdCol, 0.22, 0, 0, 0, -0.38, 0);
      b1.castShadow = false; b2.castShadow = false;
      bird.userData = { cx: rngRange(-660, -590), cz: rngRange(-345, -300), r: rngRange(16, 34), ph: rng() * 6.28, sp: 0.12 + rng() * 0.12, h: by + rngRange(18, 26), ang: rng() * 6.28 };
      g.add(bird);
      state.birds = state.birds || [];
      state.birds.push(bird);
    }
    state.anim.push(function (dt2, t2) {
      var bs = state.birds || [];
      for (var i = 0; i < bs.length; i++) {
        var bd = bs[i].userData;
        bd.ang += bd.sp * dt2 * 0.6;
        bs[i].position.set(bd.cx + Math.cos(bd.ang) * bd.r, bd.h + Math.sin(t2 * 1.3 + bd.ph) * 1.5, bd.cz + Math.sin(bd.ang) * bd.r * 0.6);
        bs[i].rotation.y = -bd.ang + Math.PI / 2;
      }
    });

    // clouds small pink-white high
    for (var cl = 0; cl < 7; cl++) {
      var cloud = new THREE.Group();
      var n = 2 + (cl % 3);
      var ccol = mat(0xfff0e8, { transparent: true, opacity: 0.9, flatShading: true, emissive: 0xffc9b8, emissiveIntensity: 0.35 });
      for (var cs = 0; cs < n; cs++) {
        var sp = sph(cloud, rngRange(1.2, 2.0), ccol, rngRange(-4, 4), rngRange(-1, 1), rngRange(-6, 6), 0, 0, 0);
        sp.scale.y = 0.55;
        sp.castShadow = false;
      }
      cloud.position.set(rngRange(-680, -560), by + rngRange(44, 56), rngRange(-340, -300));
      cloud.userData = { ph: rng() * 6.28, baseX: cloud.position.x };
      g.add(cloud);
      state.clouds = state.clouds || [];
      state.clouds.push(cloud);
    }
    state.anim.push(function (dt3, t3) {
      var cs2 = state.clouds || [];
      for (var i = 0; i < cs2.length; i++) {
        var cd = cs2[i].userData;
        cs2[i].position.x = cd.baseX + Math.sin(t3 * 0.08 + cd.ph) * 26;
      }
    });


    // particles golden motes around bridge
    var pCount = 350;
    var pPos = new Float32Array(pCount * 3);
    var pBase = [];
    for (var pi2 = 0; pi2 < pCount; pi2++) {
      var px3 = rngRange(-648, -612), py3 = by + rngRange(0.5, 5), pz3 = rngRange(-398, -350);
      pPos[pi2 * 3] = px3; pPos[pi2 * 3 + 1] = py3; pPos[pi2 * 3 + 2] = pz3;
      pBase.push({ x: px3, y: py3, z: pz3, ph: rng() * 6.28, sp: 0.5 + rng() * 1.2 });
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    var pMat = new THREE.PointsMaterial({ color: 0xffd98a, size: 0.12, transparent: true, opacity: 0.75, depthWrite: false });
    var pts = new THREE.Points(pGeo, pMat);
    g.add(pts);
    state.anim.push(function (dt4, t4) {
      var arr = pGeo.attributes.position.array;
      for (var i = 0; i < pCount; i++) {
        var b = pBase[i];
        arr[i * 3] = b.x + Math.sin(t4 * b.sp + b.ph) * 0.8;
        arr[i * 3 + 1] = b.y + Math.sin(t4 * 2.1 + b.ph * 2) * 0.5;
        arr[i * 3 + 2] = b.z + Math.cos(t4 * b.sp * 0.7 + b.ph) * 0.6;
      }
      pGeo.attributes.position.needsUpdate = true;
    });

    // lights
    var rim = new THREE.PointLight(0x66d9ff, 0.55, 26);
    rim.position.set(-630, by + 6, -368);
    g.add(rim);
    var hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3a2f1a, 0.5);
    g.add(hemi);
  };

   BUILDERS.coverCam = function () {
    var by2 = baseY(-630, -380);
    return { pos: new THREE.Vector3(-627.4, by2 + 4.6, -395), look: new THREE.Vector3(-631.6, by2 + 3.9, -366) };
   };

  var coverPrev = BUILDERS.cover;
  BUILDERS.cover = function (group, ctx) {
    try { coverPrev(group, ctx); } catch (e) { console.error('coverPrev failed', e); }
    try { coverChunk2(group, ctx); } catch (e) { console.error('coverChunk2 failed', e); }
    try { coverChunk3(group, ctx); } catch (e) { console.error('coverChunk3 failed', e); }
    try { coverChunk3Hero(group, ctx); } catch (e) { console.error('coverChunk3Hero failed', e); }
  };

  // ================================================================ chunk 2
  function coverChunk2(g, ctx) {
    var C = { x: -630, z: -380 };
    var by = ctx.baseY(C.x, C.z);
    var stoneT = mat(0xd8c2a8, { map: tex('stone'), roughness: 0.95, flatShading: true });
    var roofT = mat(0xb06030, { map: tex('roof'), roughness: 0.9 });
    var woodT = mat(0xc98a5a, { map: tex('wood'), roughness: 0.85 });
    var beamMat = mat(0x5a3a28, { roughness: 0.8 });
    var creamMat = mat(0xe8dcc8, { roughness: 0.9 });
    var goldMat = mat(0x5a3a10, { emissive: 0xffd24a, emissiveIntensity: 1.4, roughness: 0.5 });
    var amberMat = mat(0x331800, { emissive: 0xffb35c, emissiveIntensity: 2.4, roughness: 0.5 });
    var crimsonMat = mat(0x8a2030, { emissive: 0x44101a, emissiveIntensity: 0.4, roughness: 0.8 });
    var darkMat = mat(0x141018, { roughness: 0.7 });

    // ---- castle hill
    var hill = sph(g, 26, mat(0x6e8a4a, { flatShading: true }), -654, by + 4 - 26 * 0.22, -326);
    hill.scale.set(1, 0.22, 1);

    var castle = new THREE.Group();
    castle.position.set(-654, by + 4, -326);
    castle.rotation.y = Math.PI - 0.18;
    g.add(castle);
    castle.scale.setScalar(0.8);

    function cwin(parent, x, y, z, ry) {
      var fr = box(parent, 0.8, 1.0, 0.12, mat(0x2a2018, { roughness: 0.8 }), x, y, z + 0.02, 0, ry || 0, 0);
      fr.castShadow = false;
      var w = box(parent, 0.55, 0.8, 0.14, amberMat, x, y, z + 0.07, 0, ry || 0, 0);
      w.castShadow = false;
      return w;
    }

    // curtain wall front
    box(castle, 34, 7, 2.5, stoneT, 0, 3.5, 14);
    for (var ci = 0; ci < 9; ci++) {
      box(castle, 2.6, 1.2, 2.4, stoneT, -15.6 + ci * 3.9, 7 + 0.6, 14);
    }
    // side walls angled back
    function sideWall(x1, z1, x2, z2) {
      var dx = x2 - x1, dz = z2 - z1;
      var len = Math.sqrt(dx * dx + dz * dz);
      var ry2 = Math.atan2(-dz, dx);
      box(castle, len, 7, 2.5, stoneT, (x1 + x2) / 2, 3.5, (z1 + z2) / 2, 0, ry2, 0);
      for (var q = 1; q < 4; q++) {
        var qx = x1 + dx * (q / 4), qz = z1 + dz * (q / 4);
        box(castle, 2.2, 1.2, 2.2, stoneT, qx, 7 + 0.6, qz, 0, ry2, 0);
      }
    }
    sideWall(17, 14, 13, -11);
    sideWall(-17, 14, -13, -11);
    // wall windows
    cwin(castle, -10, 3.2, 14.35);
    cwin(castle, 10, 3.2, 14.35);
    cwin(castle, -5.4, 3.2, 14.35);
    cwin(castle, 5.4, 3.2, 14.35);

    // gatehouse towers
    var gateT = [];
    [-4.8, 4.8].forEach(function (gx) {
      cyl(castle, 2.6, 13, stoneT, gx, 6.5, 16);
      cone(castle, 3.0, 4, mat(0x14667a, { roughness: 0.8 }), gx, 13 + 2, 16);
      cwin(castle, gx, 4.6, 16.35);
      cwin(castle, gx, 7.4, 16.35);
      cwin(castle, gx, 10.2, 16.35);
      gateT.push(gx);
    });
    // arched gate
    box(castle, 5, 6.5, 1.4, darkMat, 0, 3.4, 15.5);
    box(castle, 5.9, 0.32, 0.5, goldMat, 0, 6.7, 15.6);
    box(castle, 0.32, 6.6, 0.5, goldMat, -2.95, 3.3, 15.6);
    box(castle, 0.32, 6.6, 0.5, goldMat, 2.95, 3.3, 15.6);
    for (var bar = 0; bar < 7; bar++) {
      cyl(castle, 0.055, 5.4, mat(0x3a3238, { emissive: 0x221822, emissiveIntensity: 0.5 }), -2.2 + bar * 0.73, 3.3, 15.42);
    }
    // banners either side of gate
    var banners = [];
    [-7.6, 7.6].forEach(function (bx) {
      var b = box(castle, 1.5, 4.2, 0.1, crimsonMat, bx, 8.4, 15.7);
      b.userData.ph = rng() * 6.28;
      banners.push(b);
      var d = cyl(castle, 0.5, 0.1, goldMat, bx, 7.9, 15.78);
      d.rotation.x = Math.PI / 2;
    });

    // keep
    box(castle, 12, 20, 12, stoneT, 0, 10, 0);
    for (var kr = 0; kr < 4; kr++) {
      var ky = 5.2 + kr * 3.6;
      cwin(castle, -3.4, ky, 6.08);
      cwin(castle, 3.4, ky, 6.08);
    }
    cwin(castle, -3.4, 9.0, -6.08, Math.PI);
    cwin(castle, 3.4, 9.0, -6.08, Math.PI);
    cwin(castle, 0, 9.0, 6.08);
    // corner turrets
    var turretCs = [[-5.8, -5.8], [5.8, -5.8], [-5.8, 5.8], [5.8, 5.8]];
    for (var tc = 0; tc < 4; tc++) {
      var tx2 = turretCs[tc][0], tz2 = turretCs[tc][1];
      cyl(castle, 1.8, 23, stoneT, tx2, 11.5, tz2);
      cone(castle, 2.2, 3.5, roofT, tx2, 23 + 1.75, tz2);
      cwin(castle, tx2 + 0.5, 8.5, tz2 + 1.9);
      cwin(castle, tx2 - 0.5, 14.5, tz2 - 1.9, Math.PI);
    }
    // main roof steep prism
    var mainRoof = cone(castle, 7.5, 10, roofT, 0, 25, 0, 0, Math.PI / 4, 0, 4);
    mainRoof.scale.set(1.25, 1.3, 1.25);
    mainRoof.material.map.repeat.set(3, 3);
    // finial
    sph(castle, 0.55, goldMat, 0, 30.8, 0);
    cone(castle, 0.32, 2.4, goldMat, 0, 32.7, 0);
    // big crimson flag on pole
    cyl(castle, 0.12, 9, beamMat, 0, 34.5, 0);
    var flagSegs = [];
    for (var fs = 0; fs < 3; fs++) {
      var fb = box(castle, 1.8, 1.0, 0.09, crimsonMat, 1.0, 36.2 + fs * 1.15, 0);
      fb.userData.ph = fs * 0.7;
      flagSegs.push(fb);
    }
    // rose window
    var rose = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), mat(0x103030, { emissive: 0x66d9c8, emissiveIntensity: 1.5, roughness: 0.5 }));
    rose.position.set(0, 15.3, 6.06);
    castle.add(rose);
    var rt = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.16, 10, 24), mat(0xc9a064, { emissive: 0xffd24a, emissiveIntensity: 0.5 }));
    rt.position.set(0, 15.3, 6.05);
    castle.add(rt);

    // flanking tall towers
    var flankFlags = [];
    function flankTower(xf, zf, r, h, coneR, coneH, nWin) {
      cyl(castle, r, h, stoneT, xf, h / 2, zf);
      cone(castle, coneR, coneH, roofT, xf, h + coneH / 2, zf);
      cyl(castle, 0.1, 7, beamMat, xf, h + coneH + 3.5, zf);
      for (var ff = 0; ff < 3; ff++) {
        var fbx = box(castle, 1.6, 0.9, 0.09, crimsonMat, xf + 0.9, h + coneH + 2.2 + ff * 1.1, zf);
        fbx.userData.ph = ff * 0.6;
        flankFlags.push(fbx);
      }
      for (var wi = 0; wi < nWin; wi++) {
        var wa = wi * 1.15;
        var wcx = xf + Math.cos(wa) * (r + 0.05), wcz = zf + Math.sin(wa) * (r + 0.05);
        cwin(castle, wcx, 3.6 + wi * 3.8, wcz, -wa);
      }
      for (var bb = 0; bb < 4; bb++) {
        var ba = bb * Math.PI / 2;
        box(castle, 0.8, 4.5, 0.8, stoneT, xf + Math.cos(ba) * (r + 0.5), 2.2, zf + Math.sin(ba) * (r + 0.5));
      }
      for (var iv = 0; iv < 6; iv++) {
        var ivm = sph(castle, 0.8 + rng() * 0.4, mat(0x3d7a3a, { flatShading: true }), xf + rngRange(-r * 0.8, r * 0.8), 1.5 + rng() * 6, zf + rngRange(-r * 0.8, r * 0.8));
        ivm.scale.set(1, 0.5, 1);
      }
    }
    flankTower(-13, -6, 3.4, 26, 3.8, 4.5, 5);
    flankTower(12, -6, 3, 21, 3.4, 4, 4);

    // lights
    var gateLight = new THREE.PointLight(0xff9a4a, 1.0, 24);
    gateLight.position.set(0, 7, 18);
    castle.add(gateLight);
    var rimLight = new THREE.PointLight(0x66d9ff, 0.45, 30);
    rimLight.position.set(0, 16, -14);
    castle.add(rimLight);

    // path lanterns bridge -> gate
    var gx0 = -630, gz0 = -354, gx1 = -609, gz1 = -303;
    for (var lp = 0; lp < 4; lp++) {
      var lt = 0.22 + lp * 0.19;
      var lx = gx0 + (gx1 - gx0) * lt, lz = gz0 + (gz1 - gz0) * lt;
      var lby = ctx.baseY(lx, lz);
      cyl(g, 0.08, 2.6, beamMat, lx, lby + 1.3, lz);
      var lm = sph(g, 0.17, mat(0xffd9a0, { emissive: 0xffb35c, emissiveIntensity: 2.2 }), lx, lby + 2.65, lz);
      lm.castShadow = false;
    }

    state.anim.push(function flagWave(dt, t) {
      for (var i = 0; i < flagSegs.length; i++) {
        flagSegs[i].rotation.z = Math.sin(t * 3 + flagSegs[i].userData.ph) * 0.5;
        flagSegs[i].rotation.y = Math.sin(t * 2 + flagSegs[i].userData.ph) * 0.3;
      }
      for (var j = 0; j < flankFlags.length; j++) {
        flankFlags[j].rotation.z = Math.sin(t * 2.6 + flankFlags[j].userData.ph) * 0.45;
      }
      for (var k2 = 0; k2 < banners.length; k2++) {
        banners[k2].rotation.z = Math.sin(t * 1.5 + banners[k2].userData.ph) * 0.25;
        banners[k2].rotation.y = Math.sin(t * 1.1 + banners[k2].userData.ph) * 0.15;
      }
    });
  }

  // ================================================================ chunk 3: village, windmill, trees
  function coverChunk3(g, ctx) {
    var beamMat = mat(0x5a3a28, { roughness: 0.8 });
    var creamMat = mat(0xf0d8a8, { roughness: 0.9 });
    var stoneMat = mat(0xd8c2a8, { roughness: 0.9, flatShading: true });
    var roofT = mat(0xb84a2e, { map: tex('roof'), roughness: 0.9 });
    var roofTeal = mat(0x14667a, { roughness: 0.9 });
    var roofBrown = mat(0x5a3a28, { roughness: 0.9 });
    var woodMat = mat(0xc98a5a, { map: tex('wood'), roughness: 0.85 });
    var darkMat = mat(0x141018, { roughness: 0.7 });
    var doorMat = mat(0x3a2a20, { roughness: 0.8 });
    var amberMat = mat(0x331800, { emissive: 0xffb35c, emissiveIntensity: 2.4, roughness: 0.5 });
    var frameMat = mat(0x2a2018, { roughness: 0.8 });
    var clothMats = [mat(0xff6b6b), mat(0x5aa9ff), mat(0xffe29e), mat(0xd48aff), mat(0x9ed4ff)];
    var goldMat = mat(0x5a3a10, { emissive: 0xffd24a, emissiveIntensity: 1.4, roughness: 0.5 });

    function vwin(parent, x, y, z, ry, s) {
      s = s || 1;
      var fr = box(parent, 0.9 * s, 1.1 * s, 0.1, frameMat, x, y, z + 0.06, 0, ry || 0, 0);
      fr.castShadow = false;
      var w = box(parent, 0.6 * s, 0.75 * s, 0.12, amberMat, x, y, z + 0.11, 0, ry || 0, 0);
      w.castShadow = false;
      return w;
    }

    function house(x, z, ry, roofKind, smoke) {
      var byh = ctx.baseY(x, z);
      var hw = 5.2, hh = 3.6, hd = 4.6;
      var h = new THREE.Group();
      h.position.set(x, byh, z);
      h.rotation.y = ry || 0;
      g.add(h);
      box(h, hw, hh, hd, creamMat, 0, hh / 2, 0);
      var b = 0.22;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
        box(h, b, hh, b, beamMat, c[0] * hw / 2 - b / 2, hh / 2, c[1] * hd / 2 - b / 2);
      });
      box(h, hw, b, b, beamMat, 0, hh * 0.5, hd / 2 - b / 2);
      box(h, hw, b, b, beamMat, 0, hh * 0.5, -hd / 2 + b / 2);
      box(h, b, b, hd, beamMat, hw / 2 - b / 2, hh * 0.5, 0);
      box(h, b, b, hd, beamMat, -hw / 2 + b / 2, hh * 0.5, 0);
      // ---- roof: sloped panel boxes + ridge, no undefined panel dims ----
      var roofMat = roofKind === 'teal' ? roofTeal : (roofKind === 'brown' ? roofBrown : roofT);
      box(h, 3.5, 0.18, 5.5, roofMat, -1.42, hh + 1.02, 0, 0, 0, 0);
      box(h, 3.5, 0.18, 5.5, roofMat, 1.42, hh + 1.02, 0, 0, 0, 0);
      box(h, 0.3, 0.24, 5.5, beamMat, 0, hh + 2.05, 0, 0, 0, 0);
      // front/back gable timber triangles (4-segment cones)
      var gbF = cone(h, 2.45, 2.1, creamMat, 0, hh + 1.0, hd / 2 - 0.25, 0, 0, 0, 4);
      gbF.scale.set(1.15, 1, 0.12);
      gbF.rotation.y = Math.PI / 4;
      var gbB = cone(h, 2.45, 2.1, creamMat, 0, hh + 1.0, -hd / 2 + 0.25, 0, 0, 0, 4);
      gbB.scale.set(1.15, 1, 0.12);
      gbB.rotation.y = Math.PI / 4;
      box(h, 0.7, 1.6, 0.7, stoneMat, hw * 0.35, hh + 2.6, hd * 0.35);
      box(h, 1.1, 1.9, 0.12, doorMat, 0, hh / 2 - 0.05, hd / 2 + 0.07);
      vwin(h, -1.5, hh / 2 + 0.5, hd / 2 + 0.06, 0, 1);
      vwin(h, 1.5, hh / 2 + 0.5, hd / 2 + 0.06, 0, 1);
      vwin(h, hw / 2 + 0.06, hh / 2 + 0.5, -1.2, Math.PI / 2, 0.8);
      box(h, 1.6, 0.25, 0.5, mat(0x5a3a28), -0.7, hh / 2 - 1.2, hd / 2 + 0.62);
      box(h, 1.6, 0.4, 0.5, mat(0xff5a5a), -0.7, hh / 2 - 0.95, hd / 2 + 0.62);
      shadowDisc(g, x, byh + 0.02, z, 3);
      if (smoke) {
        var sm = [];
        for (var s = 0; s < 3; s++) {
          var sp = sph(h, 0.5 + s * 0.25, mat(0xe8e8e8, { transparent: true, opacity: 0 }), hw * 0.35, hh + 2.6, hd * 0.35);
          sp.castShadow = false;
          sm.push({ m: sp, sx: hw * 0.35, sy: hh + 2.6, sz: hd * 0.35, ph: rng() * 6.28, life: rng() });
        }
        state.smokePuffs = state.smokePuffs || [];
        state.smokePuffs.push(sm);
      }
      return h;
    }

    house(-614, -350, 0.15, 'gable', null);
    house(-608, -342, -0.25, 'gable', true);
    house(-602, -354, 0.35, 'brown', null);
    house(-616, -357, -0.45, 'gable', true);
    house(-605, -346, 0.05, 'gable', null);
    house(-611, -340, -0.15, 'brown', true);

    var postMat = mat(0x6a4a32, { roughness: 0.9 });
    var railMat = mat(0x9a7a5a, { roughness: 0.8 });
    function fence(x0, z0, x1, z1, step) {
      var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
      var ry = Math.atan2(-dz, dx);
      var n = Math.max(2, Math.floor(len / step));
      for (var i = 0; i <= n; i++) {
        var t = i / n, xx = x0 + dx * t, zz = z0 + dz * t;
        var byf = ctx.baseY(xx, zz);
        cyl(g, 0.07, 0.9, postMat, xx, byf + 0.45, zz, 0, ry, 0);
        if (i > 0) {
          var t2 = (i - 1) / n, xp = x0 + dx * t2, zp = z0 + dz * t2;
          box(g, Math.sqrt((xx - xp) * (xx - xp) + (zz - zp) * (zz - zp)) + 0.1, 0.12, 0.1, railMat, (xx + xp) / 2, byf + 1.0, (zz + zp) / 2, 0, ry, 0);
        }
      }
    }
    fence(-657, -362, -636, -362, 2.2);
    fence(-657, -338, -636, -338, 2.2);

    var crateMat = mat(0x8a6d3b, { roughness: 0.85 });
    function crate(x, z, ry, w, hh, d) {
      box(g, w || 1, hh || 1, d || 1, crateMat, x, ctx.baseY(x, z) + (hh || 1) / 2, z, 0, ry || 0, 0);
    }
    function barrel(x, z) {
      cyl(g, 0.45, 0.9, crateMat, x, ctx.baseY(x, z) + 0.45, z);
    }
    crate(-651, -347, 0.3, 1, 0.9, 1);
    crate(-644, -351, -0.4, 0.9, 1.1, 0.9);
    barrel(-655, -353);
    barrel(-641, -343);

    var cartX = -647, cartZ = -352, cartBy = ctx.baseY(cartX, cartZ);
    var cart = new THREE.Group();
    cart.position.set(cartX, cartBy, cartZ);
    cart.rotation.y = 0.2;
    g.add(cart);
    box(cart, 2.4, 0.8, 1.5, darkMat, 0, 0.5, 0);
    box(cart, 2.0, 0.35, 1.2, creamMat, 0, 0.95, 0);
    [-1, 1].forEach(function (s) {
      cyl(cart, 0.3, 0.5, darkMat, s * 1.25, 0.5, 0.65, 0, 0, Math.PI / 2);
    });
    cone(cart, 1.1, 0.9, mat(0xe8c25a), 0, 1.45, -0.1);

    var wX = -638, wZ = -356, wBy = ctx.baseY(wX, wZ);
    cyl(g, 0.7, 1.1, stoneMat, wX, wBy + 0.55, wZ);
    box(g, 1.1, 0.18, 1.1, stoneMat, wX, wBy + 1.18, wZ);
    cyl(g, 0.09, 1.4, postMat, wX, wBy + 1.18 + 0.7, wZ);
    box(g, 0.5, 0.35, 0.5, roofT, wX, wBy + 1.18 + 1.45, wZ);
    box(g, 0.16, 0.4, 0.16, darkMat, wX, wBy + 1.25, wZ + 0.75);

    var mX = -652, mZ = -344, mBy = ctx.baseY(mX, mZ);
    var stall = new THREE.Group();
    stall.position.set(mX, mBy, mZ);
    stall.rotation.y = 0.1;
    g.add(stall);
    box(stall, 2.6, 0.8, 1.4, creamMat, 0, 0.5, 0);
    box(stall, 3.0, 0.2, 1.6, roofT, 0, 1.35, 0);
    box(stall, 3.0, 1.1, 0.18, mat(0xffd966), 0, 1.9, 0.6);
    box(stall, 3.0, 1.1, 0.18, mat(0xb06030), 0, 1.9, -0.6);
    crate(mX - 0.7, mZ + 0.4, 0, 0.7, 0.5, 0.7);
    crate(mX + 0.6, mZ + 0.5, 0.3, 0.6, 0.5, 0.6);

    var lX0 = -656, lZ0 = -346, lX1 = -640, lZ1 = -340;
    var lby0 = ctx.baseY(lX0, lZ0), lby1 = ctx.baseY(lX1, lZ1);
    cyl(g, 0.05, 2.2, postMat, lX0, lby0 + 1.1, lZ0);
    cyl(g, 0.05, 2.2, postMat, lX1, lby1 + 1.1, lZ1);
    var laundry = [];
    [-0.9, -0.3, 0.3, 0.9].forEach(function (off, i) {
      var t = (i + 1) / 5, lx = lX0 + (lX1 - lX0) * t, lz = lZ0 + (lZ1 - lZ0) * t, ly = ctx.baseY(lx, lz);
      var cloth = box(g, 0.7, 0.9, 0.08, clothMats[i % clothMats.length], lx, ly + 1.6, lz);
      cloth.userData = { ph: i, baseY: ly + 1.6 };
      laundry.push(cloth);
    });
    state.anim.push(function laundryWave(dt, t) {
      for (var i = 0; i < laundry.length; i++) {
        var c = laundry[i];
        c.rotation.z = Math.sin(t * 2 + c.userData.ph) * 0.15;
        c.position.y = c.userData.baseY + Math.sin(t * 1.5 + c.userData.ph) * 0.08;
      }
    });

    var beamMat = mat(0x8a5030, { roughness: 0.9 });
    var wmX = -603, wmZ = -350, wmBy = ctx.baseY(wmX, wmZ);
    var wm = new THREE.Group();
    wm.position.set(wmX, wmBy, wmZ);
    wm.scale.setScalar(0.85);
    g.add(wm);
    cyl(wm, 2.3, 5.2, stoneMat, 0, 2.6, 0);
    cyl(wm, 1.7, 4.6, stoneMat, 0, 5.2 + 2.3, 0);
    cyl(wm, 1.1, 3.2, stoneMat, 0, 5.2 + 4.6 + 1.6, 0);
    cone(wm, 2.0, 2.6, roofBrown, 0, 5.2 + 4.6 + 3.2 + 1.3, 0);
    box(wm, 2.9, 0.12, 2.9, woodMat, 0, 5.2 + 4.6 + 3.2 + 0.1, 0);
    box(wm, 0.8, 1.6, 0.12, doorMat, 0, 0.85, 1.52);
    vwin(wm, 0, 2.2, 1.52, 0, 0.7);
    var sails = new THREE.Group();
    sails.position.set(0, 13.4, -1.7);
    wm.add(sails);
    function makeSail() {
      var s = new THREE.Group();
      limb(s, 0.08, 0, 0, 0, 0, 5.2, 0, beamMat);
      box(s, 1.15, 3.7, 0.08, creamMat, 0.72, 2.9, 0);
      // frame bars thin around the panel
      box(s, 0.08, 3.7, 0.1, beamMat, 0.72 - 0.615, 2.9, 0);
      box(s, 0.08, 3.7, 0.1, beamMat, 0.72 + 0.615, 2.9, 0);
      box(s, 1.15, 0.08, 0.1, beamMat, 0.72, 2.9 + 1.89, 0);
      box(s, 1.15, 0.08, 0.1, beamMat, 0.72, 2.9 - 1.89, 0);
      return s;
    }
    [0.4, 0.4 + Math.PI / 2, 0.4 + Math.PI, 0.4 + 3 * Math.PI / 2].forEach(function (a) {
      var s = makeSail();
      s.rotation.z = a;
      sails.add(s);
    });
    var hubMesh = sph(sails, 0.35, beamMat, 0, 0, 0);
    cyl(sails, 0.08, 5.2, beamMat, 0, 2.6, 0);
    state.anim.push(function sailTurn(dt, t) {
      sails.rotation.z = 0.4 + t * 0.22;
    });
    // ensure windmill cap front faces camera (south, -z side)
    wm.rotation.y = 0;

    function pine2(x, z, sc) {
      sc = sc || 1;
      var byp = ctx.baseY(x, z);
      cyl(g, 0.22 * sc, 4 * sc, mat(0x6a4a32, { roughness: 0.9 }), x, byp + 2 * sc, z);
      var pm = mat(0x0a4a2e, { flatShading: true });
      cone(g, 2.1 * sc, 2 * sc, pm, x, byp + 3.2 * sc + 1 * sc, z);
      cone(g, 1.5 * sc, 1.8 * sc, pm, x, byp + 4.4 * sc + 0.9 * sc, z);
      cone(g, 0.9 * sc, 1.4 * sc, pm, x, byp + 5.4 * sc + 0.7 * sc, z);
      shadowDisc(g, x, byp, z, 1.6 * sc);
    }
    function rtree(x, z, sc) {
      sc = sc || 1;
      var byr = ctx.baseY(x, z);
      cyl(g, 0.18 * sc, 3 * sc, mat(0x6a4a32, { roughness: 0.9 }), x, byr + 1.5 * sc, z);
      sph(g, 1.4 * sc, mat(0x256b2e, { flatShading: true }), x, byr + 4 * sc, z);
      shadowDisc(g, x, byr, z, 1.4 * sc);
    }
    var pinePts = [-662, -350, -664, -340, -666, -332, -668, -358, -658, -360,
      -638, -360, -634, -366, -640, -372, -622, -376, -616, -370,
      -612, -360, -626, -350, -660, -370, -636, -348, -618, -356,
      -608, -348, -602, -340, -614, -330, -670, -346, -648, -328,
      -632, -322, -616, -322, -606, -328, -594, -340];
    for (var ti = 0; ti < pinePts.length; ti += 2) {
      pine2(pinePts[ti], pinePts[ti + 1], 0.9 + rng() * 0.5);
    }
    var rtreePts = [-644, -352, -638, -344, -652, -340, -628, -340, -622, -350,
      -636, -334, -646, -334, -630, -336, -620, -338, -640, -330,
      -626, -332, -634, -340];
    for (var ri = 0; ri < rtreePts.length; ri += 2) {
      rtree(rtreePts[ri], rtreePts[ri + 1], 0.8 + rng() * 0.5);
    }

    var bX = -622, bZ = -348, bBy = ctx.baseY(bX, bZ);
    cyl(g, 0.14, 2.2, postMat, bX, bBy + 1.1, bZ - 0.9);
    cyl(g, 0.14, 2.2, postMat, bX, bBy + 1.1, bZ + 0.9);
    box(g, 1.6, 0.18, 1.6, roofT, bX, bBy + 2.3, bZ);
    cone(g, 0.9, 1.0, roofBrown, bX, bBy + 2.85, bZ);
    sph(g, 0.3, goldMat, bX, bBy + 2.0, bZ);

    state.anim.push(function smokeRise(dt, t) {
      var sps = state.smokePuffs || [];
      for (var si = 0; si < sps.length; si++) {
        var sm = sps[si];
        for (var s = 0; s < sm.length; s++) {
          var p = sm[s];
          p.life += dt * 0.5;
          var rise = (p.life % 5) * 0.9;
          var op = Math.max(0, 0.6 - rise * 0.12);
          p.m.position.set(p.sx, p.sy + rise, p.sz);
          p.m.scale.setScalar(1 + rise * 0.25);
          p.m.material.opacity = op;
        }
      }
    });
  }

  // ================================================================ chunk 3 hero: rider + horse + NPCs
  function coverChunk3Hero(g, ctx) {
    var C = { x: -630, z: -380 };
    var by = ctx.baseY(C.x, C.z);

    // ---- horse group ----
    var horse = new THREE.Group();
    horse.position.set(-630.6, by + 1.51, -382);
    horse.rotation.y = -0.95;
    horse.scale.setScalar(1.12);
    g.add(horse);

    // body: horizontal cylinder rotated x 90deg, chestnut 0x8a4b26
    var body = cyl(horse, 0.72, 2.5, mat(0x8a4b26), 0, 2.05, 0, -Math.PI / 2, 0, 0);
    // chest sphere
    sph(horse, 0.66, mat(0x8a4b26), 0, 2.1, 1.05, 0, 0, 0);
    // rump sphere flattened
    sph(horse, 0.68, mat(0x8a4b26), 0, 2.12, -1.05, 0, 0, 0).scale.set(1, 0.9, 1);
    // belly sphere lighter 0xa8683a
    sph(horse, 0.6, mat(0xa8683a), 0, 1.82, 0, 0, 0, 0).scale.set(0.9, 0.75, 1.6);

    // neck: limb from (0,2.35,1.1) to (0,3.2,1.8)
    limb(horse, 0.36, 0, 2.35, 1.1, 0, 3.2, 1.8, mat(0x8a4b26));

    // head group at (0,3.42,2.02) rotation.x=0.45
    var head = new THREE.Group();
    head.position.set(0, 3.42, 2.02);
    head.rotation.x = 0.45;
    horse.add(head);

    // skull box(0.54,0.62,0.85)
    box(head, 0.54, 0.62, 0.85, mat(0x8a4b26), 0, 0, 0, 0, 0, 0);
    // muzzle box(0.4,0.42,0.55) at (0,-0.12,0.62) lighter
    box(head, 0.4, 0.42, 0.55, mat(0xa8683a), 0, -0.12, 0.62, 0, 0, 0);
    // nostrils 2 sph r0.055 dark (±0.11,-0.18,0.9)
    sph(head, 0.055, mat(0x1a1a1a), -0.11, -0.18, 0.9, 0, 0, 0);
    sph(head, 0.055, mat(0x1a1a1a), 0.11, -0.18, 0.9, 0, 0, 0);
    // eyes sph r0.075 dark (±0.29,0.14,0.22)+glint r0.025 white offset
    sph(head, 0.075, mat(0x1a1a1a), -0.29, 0.14, 0.22, 0, 0, 0);
    sph(head, 0.025, mat(0xffffff), -0.29, 0.14, 0.22, 0, 0, 0);
    sph(head, 0.075, mat(0x1a1a1a), 0.29, 0.14, 0.22, 0, 0, 0);
    sph(head, 0.025, mat(0xffffff), 0.29, 0.14, 0.22, 0, 0, 0);
    // ears cone r0.11 h0.42 (±0.18,0.5,-0.18) rz ∓0.25
    cone(head, 0.11, 0.42, mat(0x8b4513), -0.18, 0.5, -0.18, -0.25, 0, 0);
    cone(head, 0.11, 0.42, mat(0x8b4513), 0.18, 0.5, -0.18, 0.25, 0, 0);
    // forelock box dark (0,0.42,0.05)
    box(head, 0.1, 0.42, 0.05, mat(0x1a1a1a), 0, 0.42, 0.05, 0, 0, 0);

    // mane: 7 flattened boxes dark 0x3a2415 size(0.16,0.55,0.34) along neck back
    for (var mi = 0; mi < 7; mi++) {
      var yOff = 3.55 - mi * 0.175;
      var zOff = 1.55 - mi * 0.1;
      var rzVal = mi % 2 === 0 ? 0.3 : -0.3;
      box(horse, 0.16, 0.55, 0.34, mat(0x3a2415), 0, yOff, zOff, 0, 0, rzVal);
    }

    // bridle: torus r0.3 tube0.035 dark leather around muzzle rotation.x~1.1 at head local (0,-0.1,0.55)
    var bridle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 16, 24), mat(0x3d1f0f));
    bridle.position.set(0, -0.1, 0.55);
    bridle.rotation.x = 1.1;
    head.add(bridle);

    // reins: limb r0.03 from head world-local (0,3.25,2.35) to rider hands (0,3.75,0.55) two lines x±0.12
    limb(horse, 0.03, 0, 3.25, 2.35, 0.12, 3.75, 0.55, mat(0x3d1f0f));
    limb(horse, 0.03, -0.12, 3.25, 2.35, -0.12, 3.75, 0.55, mat(0x3d1f0f));

    // legs articulated gallop, each upper limb r0.17, lower r0.12, hoof box(0.24,0.16,0.3) dark
    // FL hip(-0.42,1.8,0.95) knee(-0.48,1.0,1.55) hoof(-0.5,0.18,1.95)
    // FR hip(0.42,1.8,0.95) knee(0.48,1.05,1.3) hoof(0.5,0.35,0.85)
    // HL hip(-0.44,1.85,-0.95) knee(-0.52,1.0,-1.6) hoof(-0.55,0.2,-2.05)
    // HR hip(0.44,1.85,-0.95) knee(0.5,1.1,-1.35) hoof(0.52,0.45,-0.8)
    // Thigh spheres r0.3 at hips

    // Front left leg group at hip
    var flLeg = new THREE.Group();
    flLeg.position.set(-0.42, 1.8, 0.95);
    horse.add(flLeg);
    sph(flLeg, 0.3, mat(0x8a4b26), 0, 0, 0, 0, 0, 0); // thigh sphere at hip
    limb(flLeg, 0.17, 0, 0, 0, -0.06, -0.8, 0.6, mat(0x8a4b26)); // upper leg
    box(flLeg, 0.24, 0.16, 0.3, mat(0x2a1a1a), -0.08, -1.62, 1.0, 0, 0, 0); // hoof

    // Front right leg group at hip
    var frLeg = new THREE.Group();
    frLeg.position.set(0.42, 1.8, 0.95);
    horse.add(frLeg);
    sph(frLeg, 0.3, mat(0x8a4b26), 0, 0, 0, 0, 0, 0); // thigh sphere at hip
    limb(frLeg, 0.17, 0, 0, 0, 0.06, -0.85, 0.6, mat(0x8a4b26)); // upper leg
    box(frLeg, 0.24, 0.16, 0.3, mat(0x2a1a1a), 0.04, -1.55, 0.75, 0, 0, 0); // hoof

    // Hind left leg group at hip
    var hlLeg = new THREE.Group();
    hlLeg.position.set(-0.44, 1.85, -0.95);
    horse.add(hlLeg);
    sph(hlLeg, 0.3, mat(0x8a4b26), 0, 0, 0, 0, 0, 0); // thigh sphere at hip
    limb(hlLeg, 0.17, 0, 0, 0, -0.08, -0.85, -0.6, mat(0x8a4b26)); // upper leg
    box(hlLeg, 0.24, 0.16, 0.3, mat(0x2a1a1a), -0.11, -1.85, -1.1, 0, 0, 0); // hoof

    // Hind right leg group at hip
    var hrLeg = new THREE.Group();
    hrLeg.position.set(0.44, 1.85, -0.95);
    horse.add(hrLeg);
    sph(hrLeg, 0.3, mat(0x8a4b26), 0, 0, 0, 0, 0, 0); // thigh sphere at hip
    limb(hrLeg, 0.17, 0, 0, 0, 0.08, -0.9, -0.65, mat(0x8a4b26)); // upper leg
    box(hrLeg, 0.24, 0.16, 0.3, mat(0x2a1a1a), 0.12, -1.7, -0.7, 0, 0, 0); // hoof

    // tail: 5 cone segments dark from (0,2.35,-1.6) streaming back-down to (0,1.5,-2.9), animated wave
    for (var ti = 0; ti < 5; ti++) {
      var tzVal = -1.6 + ti * (-1.3 / 4);
      var tyVal = 2.35 + ti * (-0.85 / 4);
      cone(horse, 0.12, 0.6, mat(0x4a3523), 0, tyVal, tzVal, Math.sin(ti) * 0.5, 0, 0);
    }

    // saddle blanket box(1.35,0.14,1.25) crimson 0x5e0a1e at (0,2.72,-0.05) + side panels crimson, gold trim thin bottom strip only
    box(horse, 1.35, 0.14, 1.25, mat(0x5e0a1e), 0, 2.72, -0.05, 0, 0, 0);
    box(horse, 0.08, 0.62, 1.1, mat(0x5e0a1e), -0.68, 2.42, -0.05, 0, 0, 0);
    box(horse, 0.08, 0.62, 1.1, mat(0x5e0a1e), 0.68, 2.42, -0.05, 0, 0, 0);
    box(horse, 0.08, 0.06, 1.1, mat(0xffd700), -0.68, 2.14, -0.05, 0, 0, 0);
    box(horse, 0.08, 0.06, 1.1, mat(0xffd700), 0.68, 2.14, -0.05, 0, 0, 0);
    // saddle box(0.85,0.22,0.95) leather 0x6a3a20 (0,2.86,-0.05)
    box(horse, 0.85, 0.22, 0.95, mat(0x6a3a20), 0, 2.86, -0.05, 0, 0, 0);
    // girth torus r0.78 tube0.05 scaled y1.05 rotation.y=0? torus in XY plane around body axis Z
    var girth = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 16, 24), mat(0xffd700));
    girth.position.set(0, 2.05, 0.25);
    girth.rotation.y = 0;
    horse.add(girth);

    // ---- rider group child of horse at (0,2.92,-0.08), faces +Z, bold proportions ----
    var rider = new THREE.Group();
    rider.position.set(0, 2.92, -0.08);
    horse.add(rider);

    // Hips box(0.62,0.34,0.44) dark teal (0,0.12,0)
    box(rider, 0.62, 0.34, 0.44, mat(0x008080), 0, 0.12, 0, 0, 0, 0);
    // torso cyl r0.36 len0.78 teal-blue 0x1e6f8e at (0,0.68,0) slight rx -0.12
    var torso = cyl(rider, 0.36, 0.78, mat(0x1e6f8e), 0, 0.68, 0, -0.12, 0, 0);
    // breastplate sph scaled(1,1.15,0.72) steel-blue 0x3a7ca8 (0,0.72,0.1)
    var breastplate = sph(rider, 0.4, mat(0x3a7ca8), 0, 0.72, 0.18);
    // chest gem sph r0.11 emissive cyan (0,0.82,0.4)
    new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat(0x00ffff, { emissive: 0x00ffff, emissiveIntensity: 2 })).position.set(0, 0.82, 0.4);
    // gold trim torus r0.37 tube0.035 rx=PI/2 (0,0.38,0)
    var goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 16, 24), mat(0xffd700));
    goldTrim.position.set(0, 0.38, 0);
    goldTrim.rotation.x = Math.PI / 2;
    rider.add(goldTrim);
    // belt box
    box(rider, 0.5, 0.1, 0.3, mat(0x8b4513), 0, 0.05, 0, 0, 0, 0);

    // Head group (0,1.42,0.02) rotation.y=0.55 (face 3/4 toward camera which is behind-left)
    var headGrp = new THREE.Group();
    headGrp.position.set(0, 1.42, 0.02);
    headGrp.rotation.y = 3.0;
    rider.add(headGrp);
    // face sph r0.34 skin 0xe8b088
    sph(headGrp, 0.36, mat(0xe8b088), 0, 0, 0, 0, 0, 0);
    // eyes sph r0.045 dark (±0.12,0.03,0.3)+glints
    sph(headGrp, 0.045, mat(0x1a1a1a), -0.12, 0.03, 0.3, 0, 0, 0);
    sph(headGrp, 0.045, mat(0x1a1a1a), 0.12, 0.03, 0.3, 0, 0, 0);
    sph(headGrp, 0.015, mat(0xffffff), -0.12, 0.03, 0.3, 0, 0, 0); // glint
    sph(headGrp, 0.015, mat(0xffffff), 0.12, 0.03, 0.3, 0, 0, 0); // glint
    // brows thin boxes
    box(headGrp, 0.2, 0.05, 0.03, mat(0x000000), -0.15, 0.2, 0, 0, 0, 0);
    box(headGrp, 0.2, 0.05, 0.03, mat(0x000000), 0.15, 0.2, 0, 0, 0, 0);
    // nose cone r0.06 h0.16 rx=PI/2 (0,-0.05,0.36)
    cone(headGrp, 0.06, 0.16, mat(0x000000), 0, -0.05, 0.36, Math.PI / 2, 0, 0);
    // mouth thin box (0,-0.16,0.31)
    box(headGrp, 0.1, 0.03, 0.31, mat(0x000000), 0, -0.16, 0.31, 0, 0, 0);
    // cheeks sph r0.07 pink flattened (±0.2,-0.1,0.26)
    sph(headGrp, 0.07, mat(0xffc0cb), -0.2, -0.1, 0.26, 0, 0, 0);
    sph(headGrp, 0.07, mat(0xffc0cb), 0.2, -0.1, 0.26, 0, 0, 0);
    // hair sph r0.37 scaled(1,0.82,1) brown 0x4a2c18 at (0,0.13,-0.05) + spikes 5 cones on top swept back
sph(headGrp, 0.37, mat(0x4a2c18), 0, 0.13, -0.1, 0, 0, 0).scale.set(1, 0.82, 1);
for (var si = 0; si < 3; si++) {
  cone(headGrp, 0.05, 0.12, mat(0x4a2c18), 0, 0.45 + si * 0.08, -0.05, (si % 2 === 0 ? -0.3 : 0.3), 0, 0);
}
// headband torus
var headband = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 16, 24), mat(0xffd700));
headband.position.set(0, 0.26, 0);
headband.rotation.x = 1.25;
headGrp.add(headband);
    new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0x008b8b, { emissive: 0x008b8b, emissiveIntensity: 1 })).position.set(0, 0.85, 0);
    // scarf ring crimson torus r0.27 tube0.1 rx=PI/2 rider local (0,1.16,0); tails crimson boxes (0.22,0.07,0.8) (±0.16,1.02,-0.55) rx0.9
    var scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.1, 16, 24), mat(0x5e0a1e));
    scarfRing.position.set(0, 1.16, 0);
    scarfRing.rotation.x = Math.PI / 2;
    rider.add(scarfRing);
    box(rider, 0.22, 0.07, 0.8, mat(0x5e0a1e), -0.16, 1.02, -0.55, 0.9, 0, 0);
    box(rider, 0.22, 0.07, 0.8, mat(0x5e0a1e), 0.16, 1.02, -0.55, 0.9, 0, 0);

    // Cape: 5 panels box(0.32,1.35,0.07) crimson behind torso z=-0.44, x -0.44..0.44 y0.42, rx base 0.38 rz fan, flutter rx
    var capePanels = [];
    for (var ci = 0; ci < 5; ci++) {
      var panel = box(rider, 0.32, 1.35, 0.07, mat(0x5e0a1e), -0.44 + ci * 0.22, 0.42, -0.44, 0.38, 0, (ci - 2) * 0.12);
      capePanels.push(panel);
    }
    // Gold clasps sph shoulders
    sph(rider, 0.12, mat(0xffd700), -0.5, 1.02, 0, 0, 0, 0);
    sph(rider, 0.12, mat(0xffd700), 0.5, 1.02, 0, 0, 0, 0);

    // Pauldrons sph r0.24 steel (±0.48,1.02,0)
    sph(rider, 0.24, mat(0x708090), -0.48, 1.02, 0, 0, 0, 0);
    sph(rider, 0.24, mat(0x708090), 0.48, 1.02, 0, 0, 0, 0);

    // Left arm: limb r0.13 shoulder(-0.5,0.98,0) elbow(-0.62,0.55,0.32) hand(-0.3,0.78,0.62) holding reins
    limb(rider, 0.13, -0.5, 0.98, 0, -0.62, 0.55, 0.32, mat(0x1e6f8e));
    // Right arm raised: shoulder(0.5,0.98,0) elbow(0.78,1.35,-0.15) hand(0.72,1.78,-0.3)
    limb(rider, 0.13, 0.5, 0.98, 0, 0.78, 1.35, -0.15, mat(0x1e6f8e));

    // Sword group at right hand rotation.z=-0.5 rx=-0.4: grip cyl r0.045 len0.34 dark, crossguard box(0.42,0.07,0.09) gold, blade box(0.09,1.55,0.03) emissive cyan-white at y+0.95, tip cone
    var sword = new THREE.Group();
    sword.rotation.z = -0.5;
    sword.rotation.x = -0.4;
    // grip cyl r0.045 len0.34 dark
    var swordGrip = cyl(sword, 0.045, 0.34, mat(0x2a2a2a), 0, 0, 0, 0, 0, 0);
    // crossguard box(0.42,0.07,0.09) gold
    box(sword, 0.42, 0.07, 0.09, mat(0xffd700), 0, 0.15, 0, 0, 0, 0);
    // blade box(0.09,1.55,0.03) emissive cyan-white at y+0.95, tip cone
    var swordBlade = box(sword, 0.09, 1.55, 0.03, mat(0x00ffff, { emissive: 0x00ffff, emissiveIntensity: 3 }), 0, 0.95, 0, 0, 0, 0);
    // tip cone
    cone(sword, 0.045, 0.3, mat(0x00ffff, { emissive: 0x00ffff, emissiveIntensity: 3 }), 0, 1.5, 0, 0, 0, 0);
    sword.position.set(0, 1.5, 0); // at right hand
    rider.add(sword);

    // Legs: thighs limb r0.16 hip(±0.3,0.05,0.05) knee(±0.62,-0.42,0.28); greaves limb r0.13 knee to boot(±0.66,-0.95,0.12); boots box(0.2,0.16,0.42) dark at (±0.66,-1.0,0.2); stirrup straps thin boxes
    // Thighs
    limb(rider, 0.16, -0.3, 0.05, 0.05, -0.62, -0.42, 0.28, mat(0x1e6f8e)); // left thigh
    limb(rider, 0.16, 0.3, 0.05, 0.05, 0.62, -0.42, 0.28, mat(0x1e6f8e)); // right thigh
    // Greaves
    limb(rider, 0.13, -0.66, -0.95, 0.12, -0.66, -0.95, 0.12, mat(0x1e6f8e)); // wait, this doesn't make sense
    // Let me re-spec: greaves limb r0.13 knee to boot(±0.66,-0.95,0.12); boots box(0.2,0.16,0.42) dark at (±0.66,-1.0,0.2)
    // Actually the limb function creates a cylinder from (x1,y1,z1) to (x2,y2,z2)
    // For left greave: from knee area to boot area
    // knee is at (-0.62,-0.42,0.28) relative to rider origin, boot at (-0.66,-1.0,0.2)
    // Let me position the greave limb from knee towards boot
    limb(rider, 0.13, -0.62, -0.42, 0.28, -0.66, -1.0, 0.2, mat(0x1e6f8e)); // left greave
    limb(rider, 0.13, 0.62, -0.42, 0.28, 0.66, -1.0, 0.2, mat(0x1e6f8e)); // right greave
    // Boots
    box(rider, 0.2, 0.16, 0.42, mat(0x2a2a2a), -0.66, -1.0, 0.2, 0, 0, 0); // left boot
    box(rider, 0.2, 0.16, 0.42, mat(0x2a2a2a), 0.66, -1.0, 0.2, 0, 0, 0); // right boot
    // Stirrup straps thin boxes - positioned at boot area
    box(rider, 0.04, 0.3, 0.04, mat(0x8b4513), -0.66, -0.8, 0.25, 0, 0, 0); // left stirrup
    box(rider, 0.04, 0.3, 0.04, mat(0x8b4513), 0.66, -0.8, 0.25, 0, 0, 0); // right stirrup

    // Shield on back-left: box(0.62,0.85,0.08) teal + gold border boxes + bell disc cyl r0.16 gold, at (-0.42,0.72,-0.48) ry=0.4
    var shield = new THREE.Group();
    shield.position.set(-0.42, 0.72, -0.48);
shield.rotation.y = 0.4;
shield.rotation.z = 0.15;
rider.add(shield);
box(shield, 0.62, 0.85, 0.08, mat(0x5e0a1e), 0, 0, 0, 0, 0, 0);
box(shield, 0.62, 0.85, 0.04, mat(0xb9c4cc), 0, 0, 0.06, 0, 0, 0);
    // gold border boxes
    box(shield, 0.1, 0.1, 0.04, mat(0xffd700), -0.25, 0.3, 0.01, 0, 0, 0);
    box(shield, 0.1, 0.1, 0.04, mat(0xffd700), 0.25, 0.3, 0.01, 0, 0, 0);
    // bell disc cyl r0.16 gold
    var bellDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), mat(0xffd700));
    bellDisc.position.set(0, 0.25, 0);
    bellDisc.rotation.x = -Math.PI / 2;
    shield.add(bellDisc);

    // shadow disc under horse on deck
    shadowDisc(g, -630.6, by + 1.56, -382, 2.4);

    // ---- NPCs: Elder at (-634.5, baseY, -378) bridge side near hero, facing camera/hero ----
    var elder = new THREE.Group();
    elder.position.set(-634.5, ctx.baseY(-634.5, -378), -378);
    elder.rotation.y = Math.PI + 0.3;
    elder.scale.setScalar(1.35);
    g.add(elder);
    // robe cone r0.55 h1.7 teal
    cone(elder, 0.55, 1.7, mat(0x008b8b), 0, 1.0, 0, 0, 0, 0);
    // head r0.3 skin
    sph(elder, 0.3, mat(0xc19a6b), 0, 1.8, 0, 0, 0, 0);
    // white beard cone hangs below face
    cone(elder, 0.15, 0.6, mat(0xffffff), 0, 1.45, 0, Math.PI, 0, 0);
    // hat cone
    cone(elder, 0.2, 0.8, mat(0x000000), 0, 2.2, 0, 0, 0, 0);
    // staff vertical beside body, amber orb on top
    cyl(elder, 0.1, 1.5, mat(0x8b4513), 0.55, 2.0, 0, 0, 0, 0);
    var orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), mat(0xffa500, { emissive: 0xffa500, emissiveIntensity: 3 }));
    orb.position.set(0.55, 2.9, 0);
    elder.add(orb);
    // arm raised waving animated
    limb(elder, 0.05, 0, 2.2, 0, 0.5, 2.8, mat(0x8b4513));

    // ---- 4 villagers near village houses (x -614..-604, z -348..-342) ----
    // villager 1: carrying crate at (x -614..-604, z -348..-342)
    var v1 = new THREE.Group();
    v1.position.set(-614, by + 0.1, -348);
    v1.rotation.y = -0.1;
    v1.scale.set(1, 1, 1);
    g.add(v1);
    sph(v1, 0.2, mat(0xc19a6b), 0, 0.8, 0, 0, 0, 0);
    box(v1, 0.3, 1.3, 0.3, mat(0x8b634c), 0, 1.05, 0, 0, 0, 0); // tunic
    // crate
    box(v1, 0.6, 0.6, 0.6, mat(0x6b5b3a), 0, 1.6, 0, 0, 0, 0);
    // arm poses
    limb(v1, 0.05, -0.3, 0.8, 0, 0.3, 1.5, mat(0xc19a6b));

    // villager 2: at x -610, z -340, varied tunic
    var v2 = new THREE.Group();
    v2.position.set(-610, by + 0.1, -340);
    v2.rotation.y = 0.15;
    v2.scale.set(1, 1, 1);
    g.add(v2);
    sph(v2, 0.2, mat(0xc19a6b), 0, 0.8, 0, 0, 0, 0);
    box(v2, 0.3, 1.3, 0.3, mat(0xff6b6b), 0, 0.85, 0, 0, 0, 0); // red tunic
    limb(v2, 0.05, -0.3, 1.0, 0, 0.5, 1.3, mat(0xc19a6b));

    // villager 3: holding lantern emissive at x -606, z -332
    var v3 = new THREE.Group();
    v3.position.set(-606, by + 0.1, -332);
    v3.rotation.y = -0.2;
    v3.scale.set(1, 1, 1);
    g.add(v3);
    sph(v3, 0.2, mat(0xc19a6b), 0, 0.8, 0, 0, 0, 0);
    box(v3, 0.3, 1.3, 0.3, mat(0x5aa9ff), 0, 0.85, 0, 0, 0, 0); // blue tunic
    // lantern emissive
    new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), mat(0xffa500, { emissive: 0xffa500, emissiveIntensity: 3 })).position.set(0, 1.2, 0.1);

    // villager 4: child scale0.65 at x -604, z -344
    var v4 = new THREE.Group();
    v4.position.set(-604, by + 0.05, -344);
    v4.rotation.y = 0.1;
    v4.scale.set(0.65, 0.65, 0.65);
    g.add(v4);
    sph(v4, 0.12, mat(0xc19a6b), 0, 0.5, 0, 0, 0, 0);
    box(v4, 0.2, 0.7, 0.2, mat(0xffe29e), 0, 0.5, 0, 0, 0, 0);

    // ---- one villager on bridge far end walking pose ----
    var vb = new THREE.Group();
    vb.position.set(-630, by + 0.1, -332);
    vb.rotation.y = 0.1;
    g.add(vb);
    sph(vb, 0.2, mat(0xc19a6b), 0, 0.7, 0, 0, 0, 0);
    box(vb, 0.3, 1.1, 0.3, mat(0x3d7a3a), 0, 0.6, 0, 0, 0, 0);
    // walking pose limbs
    limb(vb, 0.07, -0.4, 0.5, 0, -1.5, 0.5, mat(0xc19a6b));
    limb(vb, 0.07, 0.4, 0.5, 0, 1.5, -0.5, mat(0xc19a6b));

    // ---- extra foreground life: 2 ducks on river ----
    // duck 1
    var duck1 = new THREE.Group();
    duck1.position.set(-622, by + 0.05, -370);
    duck1.rotation.y = 0.1;
    g.add(duck1);
    sph(duck1, 0.2, mat(0xffe5b4), -0.2, 0, 0, 0, 0, 0); // body
    sph(duck1, 0.1, mat(0xffa500), 0.3, 0.3, 0, 0, 0, 0); // head
    cone(duck1, 0.08, 0.3, mat(0xffa500), 0.35, 0.5, 0, 0, 0, 0); // beak

    // duck 2
    var duck2 = new THREE.Group();
    duck2.position.set(-638, by + 0.05, -371);
    duck2.rotation.y = -0.15;
    g.add(duck2);
    sph(duck2, 0.2, mat(0xffe5b4), -0.2, 0, 0, 0, 0, 0);
    sph(duck2, 0.1, mat(0xffa500), 0.3, 0.3, 0, 0, 0, 0);
    cone(duck2, 0.08, 0.3, mat(0xffa500), 0.35, 0.5, 0, 0, 0, 0);

    // ---- butterflies 6 coloured wing pairs flutter near flowers ----
    var butterflyColors = [0xff0000, 0xff7f00, 0xffff00, 0x00ff00, 0x0000ff, 0x8b00ff];
    for (var bi = 0; bi < 6; bi++) {
      var bw = new THREE.Group();
      bw.position.set(-630 + (bi % 3) * 20, by + 1, -350 + Math.floor(bi / 3) * 15);
      bw.rotation.y = (bi % 2 === 0 ? 0.3 : -0.3);
      g.add(bw);
      // body
      sph(bw, 0.05, butterflyColors[bi], 0, 0, 0, 0, 0, 0);
      // wings: 2 pairs
      for (var wi = 0; wi < 2; wi++) {
        var wingPosY = wi === 0 ? 0.1 : -0.1;
        var wingRot = wi === 0 ? 0 : Math.PI / 2;
        var wing = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ color: butterflyColors[bi], transparent: true, opacity: 0.8 }));
        wing.position.set(0, wingPosY, 0);
        wing.rotation.z = wingRot;
        bw.add(wing);
      }
    }

    // ---- animation push ----
    state.anim.push(function (dt, t) {
      // gallop bob: horse.position.y = by+1.51+sin(t*7)*0.09, horse.rotation.x=sin(t*7+1)*0.03
      horse.position.y = by + 1.51;
      horse.rotation.x = Math.sin(t * 7 + 1) * 0.03;

      // legs swing (simple bob)
      if (flLeg) { flLeg.rotation.x = Math.sin(t * 7 + 0.1) * 0.3; }
      if (frLeg) { frLeg.rotation.x = Math.sin(t * 7 - 0.1) * 0.3; }
      if (hlLeg) { hlLeg.rotation.x = Math.sin(t * 7 + 0.2) * 0.3; }
      if (hrLeg) { hrLeg.rotation.x = Math.sin(t * 7 - 0.2) * 0.3; }

      // tail/mane/cape/scarf/flutter
      if (head) { head.rotation.z = Math.sin(t * 7) * 0.1; }
      if (capePanels) {
        for (var ci = 0; ci < capePanels.length; ci++) {
          capePanels[ci].rotation.z = Math.sin(t * 7 + ci) * 0.1;
        }
      }
      if (sword) {
        sword.rotation.z = Math.sin(t * 7) * 0.05;
        // sword emissive pulse
        if (sword.children[0] && sword.children[0].material && sword.children[0].material.emissive) {
          sword.children[0].material.emissiveIntensity = 2 + Math.sin(t * 7) * 1;
        }
      }
      if (headGrp) {
        headGrp.rotation.z = Math.sin(t * 7 + 0.5) * 0.05;
        // scarf flutter
        if (scarfRing) {
          scarfRing.rotation.z = Math.sin(t * 7 + 1) * 0.1;
        }
      }
      // rider bob
      rider.position.y = 2.92 + Math.sin(t * 7 + 0.25) * 0.05;
    });
  }

  var api = { init: init, setupShot: setupShot, update: update };
  window.HD = window.HD || {};
  window.HD.artV11 = api;
})();
