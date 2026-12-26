(function(){
var HD=window.HD||(window.HD={});

var seed=12345;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
function range(a,b){return a+rnd()*(b-a);}

function mat(color,opts){
  var o=opts||{};
  return new THREE.MeshStandardMaterial({
    color:color,flatShading:true,roughness:o.roughness||0.7,metalness:o.metalness||0
  });
}

function tex(name,draw){
  var c=document.createElement('canvas');
  c.width=64;c.height=64;
  var g=c.getContext('2d');draw(g);
  var t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.encoding=THREE.sRGBEncoding;
  t.name=name;
  return t;
}
function rep(t,x,y){t.repeat.set(x,y||x);t.needsUpdate=true;return t;}

var T={
 stone:tex('stone',function(g){
   g.fillStyle='#b8b0a4';g.fillRect(0,0,64,64);
   g.fillStyle='#8e8778';
   for(var i=0;i<40;i++){g.fillRect(rnd()*64,rnd()*64,2+rnd()*4,2+rnd()*4);}
 }),
 planks:tex('planks',function(g){
   g.fillStyle='#8a5a33';g.fillRect(0,0,64,64);
   g.fillStyle='#5a3a22';
   for(var y=0;y<64;y+=16){g.fillRect(0,y,64,2);}
   g.fillStyle='#a67245';
   for(var i=0;i<20;i++){g.fillRect(rnd()*64,rnd()*64,1+rnd()*3,1+rnd()*3);}
 }),
 grass:tex('grass',function(g){
   g.fillStyle='#3f9e4d';g.fillRect(0,0,64,64);
   g.fillStyle='#2e7d3b';
   for(var i=0;i<30;i++){g.fillRect(rnd()*64,rnd()*64,3+rnd()*5,3+rnd()*5);}
   g.fillStyle='#5fb56a';
   for(var i=0;i<20;i++){g.fillRect(rnd()*64,rnd()*64,2,2);}
 }),
 shingles:tex('shingles',function(g){
   g.fillStyle='#c65a2e';g.fillRect(0,0,64,64);
   g.fillStyle='#9e3a1c';
   for(var y=0;y<64;y+=10){
     g.fillRect(0,y,64,2);
     if(y%20===0)g.fillRect(0,y+1,64,1);
   }
   g.fillStyle='#e0703a';
   for(var i=0;i<16;i++){g.fillRect(rnd()*64,rnd()*64,2,1);}
 }),
 dirt:tex('dirt',function(g){
   g.fillStyle='#5a3a22';g.fillRect(0,0,64,64);
   g.fillStyle='#3e2814';
   for(var i=0;i<50;i++){g.fillRect(rnd()*64,rnd()*64,1+rnd()*2,1+rnd()*2);}
   g.fillStyle='#7a5036';
   for(var i=0;i<30;i++){g.fillRect(rnd()*64,rnd()*64,1,1);}
 }),
 parchment:tex('parchment',function(g){
   g.fillStyle='#f2e3c2';g.fillRect(0,0,64,64);
   g.fillStyle='#d9c89e';
   for(var i=0;i<14;i++){g.beginPath();g.moveTo(rnd()*64,rnd()*64);g.lineTo(rnd()*64,rnd()*64);g.stroke();}
 })
};

function box(parent,w,h,d,material,x,y,z,rx,ry,rz){
  if(typeof material==='number') material=mat(material);
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
function cyl(parent,r,h,material,x,y,z,rx,ry,rz){
  if(typeof material==='number') material=mat(material);
  var m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),material);
  m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
function cone(parent,r,h,material,x,y,z,rx,ry,rz){
  if(typeof material==='number') material=mat(material);
  var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),material);
  m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
function sph(parent,r,material,x,y,z,rx,ry,rz){
  if(typeof material==='number') material=mat(material);
  var m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),material);
  m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
function limb(parent,r,ax,ay,az,bx,by,bz,material){
  if(typeof material==='number') material=mat(material);
  var dx=bx-ax,dy=by-ay,dz=bz-az;
  var len=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(len<0.001)return null;
  var m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,10),material);
  m.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);
  m.lookAt(bx,by,bz);
  m.rotateX(Math.PI/2);
  m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}

var P={
 skyTop:0x2b2a6b,skyMid:0xc94f7c,skyLow:0xff9a3c,
 grass:0x3f9e4d,grassD:0x2e7d3b,
 pine:0x14532d,pineL:0x1b6b3a,
 river:0x19b8d6,
 stone:0xd8c9a8,
 roof:0xc65a2e,slate:0x3e6b8f,
 cream:0xf2e3c2,beam:0x5a3a22,
 windowLit:0xffc95e,wood:0x8a5a33,
 crimson:0x9e1b32,steel:0xb9c4cc,
 gold:0xd9a441,
 skin:0xe8b08a,hair:0x3a2417,
 horse:0x8a4f2a,mane:0x2a1a12
};

var state={scene:null,camera:null,renderer:null,group:null,anim:[],mode:null};

function sky(parent){
  var c=document.createElement('canvas');c.width=256;c.height=128;
  var g=c.getContext('2d');
  var lg=g.createLinearGradient(0,0,0,128);
  lg.addColorStop(0,'#2b2a6b');lg.addColorStop(0.5,'#c94f7c');lg.addColorStop(1,'#ff9a3c');
  g.fillStyle=lg;g.fillRect(0,0,256,128);
  var t=new THREE.CanvasTexture(c);
  var sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,24),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide}));
  parent.add(sky);

  var sc=document.createElement('canvas');sc.width=64;sc.height=64;var sg=sc.getContext('2d');var rg=sg.createRadialGradient(32,32,2,32,32,32);rg.addColorStop(0,'#fff6c2');rg.addColorStop(0.4,'#ffd966');rg.addColorStop(1,'rgba(255,154,60,0)');sg.fillStyle=rg;sg.fillRect(0,0,64,64);var st=new THREE.CanvasTexture(sc);
  var sunMat=new THREE.SpriteMaterial({map:st,transparent:true,opacity:1});
  var sun=new THREE.Sprite(sunMat);sun.position.set(6,11,-80);sun.scale.set(14,14,1);
  parent.add(sun);

  var starMat=new THREE.SpriteMaterial({color:0xffffff,transparent:true,opacity:0.7});
  for(var si=0;si<60;si++){
    var st=new THREE.Sprite(starMat);
    st.position.set(range(-300,300),range(20,120),range(-600,-50));
    st.scale.set(1.5,1.5,1);
    parent.add(st);
  }

  var cloudMat=new THREE.MeshStandardMaterial({color:0xffe3cc,flatShading:true});
  for(var i=0;i<9;i++){
    var cx=range(-120,120),cy=range(38,54),cz=range(-220,-40);
    var cl=new THREE.Group();
    cl.position.set(cx,cy,cz);
    for(var j=0;j<3;j++){
      sph(cl,range(1.5,3.5),cloudMat,range(-4,4),range(-1,1),range(-3,3));
    }
    parent.add(cl);
    cl.userData={ox:cx,oy:cy,oz:cz,speed:range(0.002,0.008)};
    state.anim.push(function(dt,t){
      cl.position.x=cl.userData.ox+Math.sin(t*cl.userData.speed)*20;
    });
  }

  var birds=[];
  var birdMat=new THREE.MeshStandardMaterial({color:0x1a1a1a,flatShading:true});
  for(var i=0;i<12;i++){
    var b=sph(parent,0.6,birdMat,range(-60,60),range(20,40),range(-100,-30));
    b.userData={ox:b.position.x,oy:b.position.y,oz:b.position.z,phase:rnd()*Math.PI*2,speed:range(0.003,0.01)};
    birds.push(b);
  }
  state.anim.push(function(dt,t){
    birds.forEach(function(b){
      b.position.x=b.userData.ox+Math.sin(t*b.userData.speed+b.userData.phase)*12;
      b.position.z=b.userData.oz+Math.cos(t*b.userData.speed+b.userData.phase)*12;
      b.position.y=b.userData.oy+Math.sin(t*0.005+b.userData.phase)*2;
    });
  });
}

function lights(parent){
  var hemi=new THREE.HemisphereLight(0x6a4c93,0x4f7a4f,0.6);
  parent.add(hemi);
  var sun=new THREE.DirectionalLight(0xffd966,1);
  sun.position.set(30,50,10);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  var sh=sun.shadow.camera;
  sh.left=sh.bottom=-60;sh.right=sh.top=60;sh.near=1;sh.far=220;
  parent.add(sun);
  var rim=new THREE.DirectionalLight(0xb9c4cc,0.45);
  rim.position.set(-30,20,-10);parent.add(rim);
  state.scene.fog=new THREE.Fog(0xffd5a3,10,260);
}

function init(scene,camera,renderer){
  state.scene=scene;state.camera=camera;state.renderer=renderer;
  state.mode=null;
  var group=new THREE.Group();scene.add(group);state.group=group;
  sky(group);
  lights(group);
  return group;
}

//__V12_NEXT__
var dummy = new THREE.Object3D();
function emMat(color, em, intensity) {
  var m = mat(color);
  m.emissive = new THREE.Color(em);
  m.emissiveIntensity = intensity;
  return m;
}
function transMat(color, op) {
  var m = mat(color);
  m.transparent = true;
  m.opacity = op;
  return m;
}
function buildCover() {
  var g = state.group;
  var H = window.HD;
  var baseY = function (x, z) {
    try { if (H && H.terrain && H.terrain.getHeight) return H.terrain.getHeight(x, z) || 0; } catch (e) {}
    return 0;
  };

  // ground: flat stage floor (top at y = 0)
  var ground = box(g, 220, 0.2, 220, mat(0x5a8e4d), 0, -0.1, 0);
  ground.receiveShadow = true;
  // path sand ribbon
  box(g, 8, 0.1, 120, transMat(0xd2b48c, 1), 0, 0.05, -30);

  // river ribbon behind path
  box(g, 10, 0.1, 220, transMat(0x19a8c6, 0.85), -4, 0.15, 0);

  // bridge over river midground: deck (-1, deckY, 7)
  var bridgeMat = mat(0x8a6d3b);
  var deckY = 0.35;
  var deck = box(g, 6, 0.3, 26, bridgeMat, -1, deckY - 0.15, 7);
  deck.castShadow = true; deck.receiveShadow = true;
  // rails both sides along deck length z 7-13 .. 7+13
  for (var rs = 0; rs < 2; rs++) {
    var rx = -1 + (rs ? 3 : -3);
    for (var rz = -5; rz <= 20; rz += 5) {
      cyl(g, 0.09, 0.9, mat(0x5a3a22), rx, deckY + 0.4, 7 - 13 + rz + 6.5, 0, 0, 0);
    }
    box(g, 0.16, 0.12, 26, mat(0x6a4a32), rx, deckY + 0.85, 7);
    box(g, 0.16, 0.12, 26, mat(0x6a4a32), rx, deckY + 0.55, 7);
  }

  // path to castle: winding stone path
  var pathMat = mat(0xc9a064, { roughness: 0.95 });
  var pathZ = -40;
  for (var pi = 0; pi < 10; pi++) {
    var t = pi / 9;
    var px = Math.sin(t * Math.PI) * 6;
    var pz = pathZ - t * 50;
    box(g, 2, 0.07, 5, pathMat, px, 0.14, pz);
  }
  // lanterns along path
  var lampMat = emMat(0xffd9a0, 0xffb35c, 2);
  for (var li = 0; li < 5; li++) {
    var lt = li / 4;
    var lx = Math.sin(lt * Math.PI) * 5;
    var lz = pathZ - lt * 48;
    var ly = baseY(lx, lz) + 0.1;
    cyl(g, 0.06, 1.6, mat(0x5a3a22), lx, ly + 0.8, lz);
    sph(g, 0.14, lampMat, lx, ly + 1.7, lz).castShadow = false;
  }

  // mountains in background
  for (var mi = 0; mi < 6; mi++) {
    var mx = range(-60, -20), mz = range(-90, -40);
    var mr = range(8, 14), mh = range(14, 22);
    cone(g, mr, mh, mat(0x5a5a6e, { flatShading: true }), mx, baseY(mx, mz) - 2 + mh / 2, mz, 0, 0, 0);
    cone(g, mr * 0.4, mh * 0.4, mat(0xece9e2, { flatShading: true }), mx, baseY(mx, mz) - 2 + mh - mh * 0.4 / 2, mz, 0, 0, 0);
  }

  // castle at (17,-42)
  castle(g, 17, -42);

  // village: 4 houses x-20..-11 z-22..-28
  house(g, -20, -22, 0.2);
  house(g, -14, -24, -0.2);
  house(g, -18, -27, 0.15);
  house(g, -11, -28, -0.1);

  // windmill at (-24,-30)
  windmill(g, -24, -30);

  // framing pines: (-15,10)s1.6, (16,8)s1.4
  function pine(x, z, sc) {
    var tr = cyl(g, 0.22 * sc, 4 * sc, mat(0x6a4a32), x, baseY(x, z) + 2 * sc, z);
    var pm = mat(0x14532d, { flatShading: true });
    cone(g, 2.1 * sc, 2 * sc, pm, x, baseY(x, z) + 3.4 * sc, z);
    cone(g, 1.5 * sc, 1.8 * sc, pm, x, baseY(x, z) + 4.6 * sc, z);
    cone(g, 0.9 * sc, 1.4 * sc, pm, x, baseY(x, z) + 5.6 * sc, z);
  }
  pine(-15, 10, 1.6);
  pine(16, 8, 1.4);

  // clusters banks/forest behind village: 30+ pines varied
  for (var ci = 0; ci < 34; ci++) {
    var cx = range(-30, -8), cz = range(-46, -32);
    var cs = range(0.7, 1.5);
    pine(cx, cz, cs);
  }

  // round trees (deciduous)
  for (var ri = 0; ri < 12; ri++) {
    var rx = range(-20, 20), rz = range(-40, -30);
    var rt = sph(g, range(1.2, 2), mat(0x2e7d3b), rx, baseY(rx, rz) + 1.5, rz);
    cyl(g, 0.25, 3, mat(0x6a4a32), rx, baseY(rx, rz) + 1.5, rz);
  }

  // grassFlowers
  var flGeo = new THREE.SphereGeometry(0.08, 6, 5);
  var flMats = [mat(0xff6b6b), mat(0xffe29e), mat(0xffffff)];
  var flIMs = flMats.map(function (m) { var im = new THREE.InstancedMesh(flGeo, m, 40); im.castShadow = true; g.add(im); return im; });
  var fcnt = [0, 0, 0], fguard = 0;
  while (fcnt[0] + fcnt[1] + fcnt[2] < 90 && fguard < 3000) {
    fguard++;
    var fx = range(-18, 18), fz = range(-35, -15);
    var ci2 = (fcnt[0] + fcnt[1] + fcnt[2]) % 3;
    dummy.position.set(fx, baseY(fx, fz) + 0.08, fz);
    dummy.scale.setScalar(0.6 + rnd() * 0.6);
    dummy.updateMatrix();
    flIMs[ci2].setMatrixAt(fcnt[ci2], dummy.matrix);
    fcnt[ci2]++;
  }
  for (var fi = 0; fi < 3; fi++) { flIMs[fi].instanceMatrix.needsUpdate = true; flIMs[fi].count = fcnt[fi]; }

  // fences/rocks
  var fenceMat = mat(0x6a4a32);
  var postMat = mat(0x4a3220);
  function fence(x0, z0, x1, z1) {
    var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    var ry = Math.atan2(-dz, dx);
    var n = Math.max(2, Math.floor(len / 1.5));
    for (var i = 0; i <= n; i++) {
      var t = i / n, xx = x0 + dx * t, zz = z0 + dz * t;
      var yy = baseY(xx, zz);
      cyl(g, 0.06, 0.85, postMat, xx, yy + 0.42, zz, 0, ry, 0);
      if (i > 0) {
        var t2 = (i - 1) / n, xp = x0 + dx * t2, zp = z0 + dz * t2;
        box(g, Math.sqrt((xx - xp) * (xx - xp) + (zz - zp) * (zz - zp)) + 0.1, 0.12, 0.1, fenceMat, (xx + xp) / 2, yy + 0.95, (zz + zp) / 2, 0, ry, 0);
      }
    }
  }
  fence(-10, -30, 10, -30);
  fence(10, -30, 10, -12);

  for (var xi = 0; xi < 12; xi++) {
    var rm = new THREE.Mesh(new THREE.DodecahedronGeometry(range(0.4, 0.7), 0), mat(0x8a8a96, { flatShading: true, roughness: 0.95 }));
    var rx2 = range(-8, 8), rz2 = range(-20, -10);
    rm.position.set(rx2, baseY(rx2, rz2) + 0.25, rz2);
    rm.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    g.add(rm);
  }

  // elder npc at bridge near end (3.5, 0, 10) facing hero
  var elder = npc(g, 3.5, 10, P.cream, true);
  elder.rotation.y = Math.atan2(-3.5, -10);

  // 3 villager npcs village animated
  var vills = [];
  for (var vi = 0; vi < 3; vi++) {
    var vx = range(-20, -11), vz = range(-22, -28);
    var v = npc(g, vx, vz, P.cream, false);
    v.rotation.y = rnd() * Math.PI * 2;
    vills.push(v);
  }
  state.anim.push(function (dt, t) {
    vills.forEach(function (v) {
      v.position.x += Math.sin(t * 0.015) * dt * 0.05;
      v.rotation.y += 0.002;
    });
  });

  // hero: horse + rider on bridge at (-1, deckY, 7), galloping toward
  // camera-left/front diagonal so head+face read 3/4 to camera at south-west
  var hr = horse(g);
  hr.group.scale.set(2.3,2.3,2.3);
  hr.group.position.set(-1, deckY + 0.65 * 2.3, 7);
  var hf = new THREE.Vector3(-0.55, 0, 0.83).normalize();
  hr.group.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), hf);
  var rd = rider(g);
  rd.group.scale.set(2.3,2.3,2.3);
  rd.group.position.set(-1, deckY + 1.1 * 2.3, 7);
  rd.group.rotation.y = Math.atan2(hf.x, hf.z);
  gallop(hr, rd);

  // contact shadow under horse on the deck
  var shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 });
  var shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(-1, deckY + 0.01, 7);
  g.add(shadowDisc);
}

function buildHUD(mode) {
  // remove #v11-hud + #minimap/#compass/#quest-card if present
  var old = document.getElementById('v11-hud');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  old = document.getElementById('minimap');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  old = document.getElementById('compass');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  old = document.getElementById('quest-card');
  if (old && old.parentNode) old.parentNode.removeChild(old);

  var d = document;
  var hud = d.createElement('div');
  hud.id = 'v12-hud';
  hud.style.position = 'fixed';
  hud.style.inset = '0';
  hud.style.pointerEvents = 'none';
  hud.style.zIndex = '900';
  hud.style.fontFamily = 'Georgia, "Times New Roman", serif';
  d.body.appendChild(hud);

  // quest panel top-left
  var qp = d.createElement('div');
  qp.style.position = 'absolute';
  qp.style.top = '14px';
  qp.style.left = '14px';
  qp.style.width = '300px';
  qp.style.background = 'rgba(16,12,24,0.82)';
  qp.style.border = '2px solid #d9a441';
  qp.style.borderRadius = '10px';
  qp.style.padding = '10px 14px';
  qp.style.color = '#fff3d6';
  qp.style.backdropFilter = 'blur(6px)';
  var qt = d.createElement('div');
  qt.style.color = '#d9a441';
  qt.style.fontWeight = 'bold';
  qt.style.fontSize = '16px';
  qt.style.marginBottom = '6px';
  qt.textContent = 'Chapter III';
  var ql = d.createElement('div');
  ql.style.color = '#f5e6cf';
  ql.style.fontSize = '13px';
  ql.style.lineHeight = '1.45';
  ql.textContent = 'Cross the bridge to the castle before dusk.';
  qp.appendChild(qt); qp.appendChild(ql);
  hud.appendChild(qp);

  // round minimap canvas 168 top-right gold ring
  var mw = d.createElement('div');
  mw.style.position = 'absolute';
  mw.style.top = '10px';
  mw.style.right = '10px';
  mw.style.width = '168px';
  mw.style.height = '168px';
  mw.style.borderRadius = '50%';
  mw.style.border = '4px solid #d9a441';
  mw.style.overflow = 'hidden';
  mw.style.background = 'rgba(8,6,16,0.6)';
  mw.style.boxShadow = '0 0 18px rgba(217,164,65,0.45)';
  var mc = d.createElement('canvas');
  mc.width = 168; mc.height = 168;
  mc.style.width = '168px'; mc.style.height = '168px';
  mw.appendChild(mc);
  var mctx = mc.getContext('2d');
  var C = 84;
  mctx.clearRect(0, 0, 168, 168);
  mctx.save();
  mctx.beginPath(); mctx.arc(C, C, 82, 0, Math.PI * 2); mctx.clip();
  mctx.fillStyle = '#245c3a'; mctx.fillRect(0, 0, 168, 168);
  // terrain blobs
  mctx.fillStyle = '#3d8f4f';
  mctx.beginPath(); mctx.arc(40, 40, 22, 0, Math.PI * 2); mctx.fill();
  mctx.beginPath(); mctx.arc(120, 120, 26, 0, Math.PI * 2); mctx.fill();
  mctx.beginPath(); mctx.arc(130, 50, 16, 0, Math.PI * 2); mctx.fill();
  // river band
  mctx.strokeStyle = '#26c9c9'; mctx.lineWidth = 7;
  mctx.beginPath(); mctx.moveTo(30, 84); mctx.quadraticCurveTo(84, 72, 140, 84); mctx.stroke();
  // route dashed
  mctx.strokeStyle = '#d9a441'; mctx.lineWidth = 3; mctx.setLineDash([8, 8]);
  mctx.beginPath(); mctx.moveTo(84, 130); mctx.lineTo(84, 100); mctx.quadraticCurveTo(90, 86, 100, 72); mctx.stroke();
  mctx.setLineDash([]);
  // markers
  mctx.fillStyle = '#c9a064'; mctx.fillRect(96, 44, 5, 14);
  mctx.fillStyle = '#d9a441'; mctx.fillRect(96, 38, 5, 5);
  mctx.fillStyle = '#e8b64c'; mctx.beginPath(); mctx.arc(66, 66, 3, 0, Math.PI * 2); mctx.fill();
  // hero arrow
  mctx.fillStyle = '#ffffff';
  mctx.beginPath(); mctx.moveTo(84, 84); mctx.lineTo(90, 96); mctx.lineTo(84, 90); mctx.lineTo(78, 96); mctx.closePath(); mctx.fill();
  mctx.fillRect(83, 90, 2, 8);
  mctx.restore();
  mctx.fillStyle = '#ffffff';
  mctx.font = 'bold 14px serif';
  mctx.textAlign = 'center';
  mctx.fillText('N', C, 22);
  var vg = mctx.createRadialGradient(C, C, 56, C, C, 82);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
  mctx.fillStyle = vg;
  mctx.beginPath(); mctx.arc(C, C, 82, 0, Math.PI * 2); mctx.fill();
  mctx.strokeStyle = 'rgba(217,164,65,0.5)';
  mctx.lineWidth = 2;
  mctx.beginPath(); mctx.arc(C, C, 81, 0, Math.PI * 2); mctx.stroke();
  hud.appendChild(mw);

  // title top-centre cover only
  if (mode === 'cover') {
    var title = d.createElement('div');
    title.id = 'v12-title';
    title.style.position = 'absolute';
    title.style.top = '14px';
    title.style.left = '50%';
    title.style.transform = 'translateX(-50%)';
    title.style.fontFamily = '"Times New Roman", serif';
    title.style.fontSize = '64px';
    title.style.fontWeight = 'bold';
    title.style.color = '#ffd966';
    title.style.textShadow = '3px 3px 0 #000, 2px 2px 0 #5a3a22';
    title.style.pointerEvents = 'auto';
    title.textContent = 'HORIZON DRIFT';
    hud.appendChild(title);
  }

  // controls pill bottom-centre key caps
  var pill = d.createElement('div');
  pill.style.position = 'absolute';
  pill.style.bottom = '14px';
  pill.style.left = '50%';
  pill.style.transform = 'translateX(-50%)';
  pill.style.background = 'rgba(16,12,24,0.72)';
  pill.style.border = '1px solid rgba(217,164,65,0.4)';
  pill.style.borderRadius = '999px';
  pill.style.padding = '8px 18px';
  pill.style.fontFamily = 'sans-serif';
  pill.style.fontSize = '13px';
  pill.style.color = '#efe6cf';
  pill.innerHTML = '<span style="background:rgba(255,255,255,0.12);border:1px solid rgba(217,164,65,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#d9a441">WASD</span>Move · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(217,164,65,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#d9a441">Shift</span>Gallop · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(217,164,65,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#d9a441">E</span>Talk · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(217,164,65,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#d9a441">F</span>Attack · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(217,164,65,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#d9a441">M</span>Map · <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(217,164,65,0.5);border-radius:4px;padding:2px 6px;margin:0 3px;color:#d9a441">I</span>Bag';
  hud.appendChild(pill);

  // HP/stamina bottom-left
  var hp = d.createElement('div');
  hp.style.position = 'absolute';
  hp.style.bottom = '14px';
  hp.style.left = '14px';
  hp.style.width = '150px';
  hp.style.background = 'rgba(16,12,24,0.75)';
  hp.style.border = '1px solid rgba(217,164,65,0.4)';
  hp.style.borderRadius = '8px';
  hp.style.padding = '8px 12px';
  hp.style.color = '#f5e6cf';
  hp.innerHTML = '<div style="color:#d9a441;font-weight:bold;font-size:12px">HP</div><div style="background:rgba(255,255,255,0.15);height:6px;border-radius:3px;width:100%"><div style="background:#e84a30;height:100%;width:88%"></div></div><div style="color:#d9a441;font-weight:bold;font-size:12px;margin-top:4px">STA</div><div style="background:rgba(255,255,255,0.15);height:6px;border-radius:3px;width:100%"><div style="background:#8bc34a;height:100%;width:72%"></div></div>';
  hud.appendChild(hp);

  // clock bottom-right
  var clock = d.createElement('div');
  clock.style.position = 'absolute';
  clock.style.bottom = '14px';
  clock.style.right = '14px';
  clock.style.background = 'rgba(16,12,24,0.75)';
  clock.style.border = '1px solid rgba(217,164,65,0.4)';
  clock.style.borderRadius = '8px';
  clock.style.padding = '8px 14px';
  clock.style.color = '#f5e6cf';
  clock.style.fontSize = '16px';
  clock.style.fontWeight = 'bold';
  clock.textContent = '18:47';
  hud.appendChild(clock);

  // elder dialogue bottom-left cover only
  if (mode === 'cover') {
    var dia = d.createElement('div');
    dia.style.position = 'absolute';
    dia.style.left = '14px';
    dia.style.bottom = '110px';
    dia.style.width = '340px';
    dia.style.background = 'rgba(16,12,24,0.85)';
    dia.style.border = '1px solid rgba(217,164,65,0.45)';
    dia.style.borderRadius = '12px';
    dia.style.padding = '12px 16px';
    dia.style.backdropFilter = 'blur(6px)';
    dia.style.color = '#fff3d6';
    var dn = d.createElement('div');
    dn.style.color = '#d9a441';
    dn.style.fontWeight = 'bold';
    dn.style.fontSize = '15px';
    dn.style.marginBottom = '4px';
    dn.textContent = 'Elder Maren';
    var dl = d.createElement('div');
    dl.style.color = '#f5e6cf';
    dl.style.fontSize = '13px';
    dl.style.lineHeight = '1.45';
    dl.textContent = 'The bridge bells are silent, rider. Cross to the castle before dusk.';
    dia.appendChild(dn); dia.appendChild(dl);
    hud.appendChild(dia);
  }
  HD.artV12._hideLegacy();
}

function setupShot(mode) {
  state.mode = mode;
  state.anim = [];
  if (state.group) state.group.visible = false;
  return null;
}

// horse: detailed chestnut horse facing +x, origin at ground under body centre
// body length ~2.6, back height ~1.75: barrel scaled sphere, chest+hindquarter spheres,
// arched neck (rotated scaled cylinder/sphere), head tapered (box+sphere muzzle, nostrils,
// eyes+glint, ears cones, white blaze stripe), mane layered flattened boxes along neck dark,
// tail curved layered segments, 4 legs at shoulder/hip pivots each upper+cannon+fetlock+dark hoof,
// one white sock; saddle brown seat+crimson blanket gold trim+girth+steel stirrups,
// bridle straps+reins curve to saddle front, breast collar gold medallion.
// rider: human ~1.8 seated pose origin at saddle seat: hips, crimson tunic torso under steel
// breastplate (scaled sphere/box ridge gold trim), layered pauldrons, arms bent forward holding
// reins (upper+forearm+gauntlet hands), legs bent down to stirrups (thigh+shin+boot), head skin
// with nose/eyes+glint/brows/mouth/ears, dark hair swept (sphere cap + strand cones), NO
// halo/ring/scarf, crimson cape segmented plane behind animated wave in state.anim,
// gold clasp, sheathed sword at hip, round shield on back steel rim crimson field gold bell emblem,
// head turned 3/4.
// npc: robe cone/cylinder, head+face, arms, elder: white beard cone+staff; return group; bob anim
// gallop: state.anim callback legs phase cycle, body bob/pitch, neck bob, tail/mane/cape wave,
// rider counter-bob, dust sprites at hooves
// v12 additions: house, windmill, castle
function horse(parent) {
  var group = new THREE.Group();
  parent.add(group);
  var c = P.horse;
  var m = P.mane;
  group.position.y = -0.5;
  // barrel
  var barrel = sph(group, 0.9, c, 0, 0.9, 0);
  // chest
  var chest = sph(group, 0.65, c, 1.1, 0.9, 0);
  // hindquarter
  var hind = sph(group, 0.7, c, -1.0, 0.9, 0);
  // neck arched
  var neckBase = cyl(group, 0.18, 1.3, c, 1.4, 0.85, 0, Math.PI/2, 0, 0);
  neckBase.rotation.z = Math.PI/5;
  // head group
  var headGroup = new THREE.Group();
  group.add(headGroup);
  // muzzle box
  var muzzle = box(headGroup, 0.35, 0.25, 0.45, c, 0.7, 0.05, 0);
  // nostrils
  var n1 = sph(headGroup, 0.07, 0x000000, 1.05, 0.05, 0.15);
  var n2 = sph(headGroup, 0.07, 0x000000, 1.05, -0.05, 0.15);
  // eyes + glint
  var eye = sph(headGroup, 0.13, 0x000000, 1.25, 0.15, 0.1);
  var eg = sph(headGroup, 0.04, 0xffffff, 1.3, 0.18, 0.1);
  // ears cones
  var earL = cone(headGroup, 0.08, 0.45, c, 1.5, 0.3, -0.3, Math.PI/2, 0, 0);
  var earR = cone(headGroup, 0.08, 0.45, c, 1.5, 0.3, 0.3, Math.PI/2, 0, Math.PI);
  // white blaze stripe
  var blaze = new THREE.Group();
  headGroup.add(blaze);
  box(blaze, 0.3, 0.08, 0.1, 0xffffff, 1.4, 0.05, 0);
  // mane layered flattened boxes
  var maneGroup = new THREE.Group();
  group.add(maneGroup);
  for (var _i = 0; _i < 5; _i++) {
    var mx = 1.3 + _i * 0.25;
    var mn = box(maneGroup, 0.18, 0.08, 0.4, m, mx, 1.1, 0);
    mn.rotation.z = (Math.PI/6) * (_i%2===1 ? -1 : 1);
  }
  // tail curved layered segments
  var tailGroup = new THREE.Group();
  group.add(tailGroup);
  for (var _i2 = 0; _i2 < 6; _i2++) {
    var sx = 0.12 + Math.random()*0.05;
    var sy = 0.25 + Math.random()*0.15;
    var sz = 0.25 + Math.random()*0.15;
    var seg = box(tailGroup, sx, sy, sz, m, 2.0 + _i2*0.35, 0.4, 0);
    seg.rotation.z = (Math.PI/4) * (_i2%2===1 ? -1 : 1);
    seg.position.z = -0.25 - _i2*0.35;
  }
  // 4 legs at shoulder/hip pivots each upper+cannon+fetlock+dark hoof, one white sock
  var legGroup = new THREE.Group();
  group.add(legGroup);
  var legs = [];
  function makeLeg(x, z, isLeft) {
    var leg = new THREE.Group();
    legGroup.add(leg);
    var upper = cyl(leg, 0.14, 0.65, c, x, 0.32, z, Math.PI/8, 0, 0);
    var cannon = cyl(leg, 0.09, 0.75, c, x, -0.12, z);
    var fetlock = cyl(leg, 0.07, 0.18, 0x2a1a12, x, -0.5, z);
    var hoof = sph(leg, 0.1, 0x1a1410, x, -0.65, z);
    if (isLeft) {
      sph(leg, 0.12, 0xffffff, x, 0.05, z);
    }
    legs.push(leg.position.clone());
    return leg;
  }
  legs.push(makeLeg(-0.55, 0.25, true));
  legs.push(makeLeg(0.55, 0.25, false));
  legs.push(makeLeg(-0.55, -0.25, true));
  legs.push(makeLeg(0.55, -0.25, false));
  // saddle: brown seat+crimson blanket gold trim+girth+steel stirrups
  var saddleGroup = new THREE.Group();
  group.add(saddleGroup);
  var seat = box(saddleGroup, 0.75, 0.2, 0.45, 0x5a3a22, 0, 0.45, 0);
  var blanket = box(saddleGroup, 0.75, 0.13, 0.35, P.crimson, 0, 0.3, 0);
  var goldTrim = box(saddleGroup, 0.75, 0.04, 0.15, P.gold, 0, 0.4, 0);
  var girth = cyl(saddleGroup, 0.04, 0.25, P.steel, 0, 0.08, 0);
  var stirrupL = box(saddleGroup, 0.12, 0.08, 0.25, P.steel, -0.32, 0.02, 0);
  var stirrupR = box(saddleGroup, 0.12, 0.08, 0.25, P.steel, 0.32, 0.02, 0);
  // bridle straps+reins curve to saddle front
  var bridle = new THREE.Group();
  group.add(bridle);
  var reinPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.7, 0),
    new THREE.Vector3(-0.4, 0.25, 0.5),
    new THREE.Vector3(-0.8, 0.15, 1)
  ]);
  var reinGeom = new THREE.TubeGeometry(reinPath, 16, 0.025, 8, false);
  var reinMat = mat(0x000000);
  var reins = new THREE.Mesh(reinGeom, reinMat);
  group.add(reins);
  // breast collar gold medallion
  var bcGroup = new THREE.Group();
  group.add(bcGroup);
  box(bcGroup, 0.55, 0.08, 0.2, P.gold, -0.45, 0.55, 0);
  box(bcGroup, 0.25, 0.08, 0.05, P.crimson, -0.2, 0.58, 0);
  // return {group,legs:[4 pivots],neck,head,tail,mane}
  return {group:group, legs:legs, neck:neckBase, head:headGroup, tail:tailGroup, mane:maneGroup};
}
function rider(parent) {
  var group = new THREE.Group();
  parent.add(group);
  // origin at saddle seat (hips)
  group.position.y = -0.4;
  // hips
  var hipGroup = new THREE.Group();
  group.add(hipGroup);
  sph(hipGroup, 0.2, 0xe8b08a, 0, 0.1, 0);
  // crimson tunic torso under steel breastplate gold trim
  var torsoGroup = new THREE.Group();
  group.add(torsoGroup);
  var tunic = box(torsoGroup, 0.5, 0.4, 0.3, P.crimson, 0, 0.2, 0);
  var breastplate = new THREE.Group();
  torsoGroup.add(breastplate);
  box(breastplate, 0.55, 0.35, 0.35, P.steel, 0, 0.25, 0);
  box(breastplate, 0.1, 0.1, 0.1, P.gold, 0.2, 0.3, 0);
  box(breastplate, 0.1, 0.1, 0.1, P.gold, -0.2, 0.3, 0);
  // layered pauldrons
  box(breastplate, 0.12, 0.25, 0.12, P.gold, 0.3, 0.5, 0);
  box(breastplate, 0.12, 0.25, 0.12, P.gold, -0.3, 0.5, 0);
  // arms bent forward holding reins (upper+forearm+gauntlet hands)
  var armGroup = new THREE.Group();
  group.add(armGroup);
  // left upper arm
  var la = cyl(armGroup, 0.04, 0.4, 0x5a3a22, -0.2, 0.3, 0, -Math.PI/6, 0, 0);
  // left forearm
  var lb = cyl(armGroup, 0.035, 0.35, 0x5a3a22, -0.5, 0.05, 0, -Math.PI/4, 0, 0);
  // left gauntlet hand
  var lh = box(armGroup, 0.1, 0.15, 0.1, 0x5a3a22, -0.7, 0.0, 0);
  // right upper arm
  var ra = cyl(armGroup, 0.04, 0.4, 0x5a3a22, 0.2, 0.3, 0, -Math.PI/6, 0, 0);
  // right forearm
  var rb = cyl(armGroup, 0.035, 0.35, 0x5a3a22, 0.5, 0.05, 0, -Math.PI/4, 0, 0);
  // right gauntlet hand
  var rh = box(armGroup, 0.1, 0.15, 0.1, 0x5a3a22, 0.7, 0.0, 0);
  // legs bent down to stirrups (thigh+shin+boot)
  var legGroup = new THREE.Group();
  group.add(legGroup);
  // left thigh
  var lth = cyl(legGroup, 0.05, 0.4, 0x5a3a22, -0.1, -0.2, 0, -Math.PI/8, 0, 0);
  // left shin
  var ls = cyl(legGroup, 0.03, 0.35, 0x5a3a22, -0.3, -0.7, 0, -Math.PI/4, 0, 0);
  // left boot
  var lbk = box(legGroup, 0.08, 0.2, 0.15, 0x5a3a22, -0.35, -1.0, 0);
  // right thigh
  var rth = cyl(legGroup, 0.05, 0.4, 0x5a3a22, 0.1, -0.2, 0, -Math.PI/8, 0, 0);
  // right shin
  var rs = cyl(legGroup, 0.03, 0.35, 0x5a3a22, 0.3, -0.7, 0, -Math.PI/4, 0, 0);
  // right boot
  var rbk = box(legGroup, 0.08, 0.2, 0.15, 0x5a3a22, 0.35, -1.0, 0);
  // head skin with nose/eyes+glint/brows/mouth/ears, dark hair swept (sphere cap + strand cones), NO halo/ring/scarf
  var headGroup = new THREE.Group();
  group.add(headGroup);
  // nose
  sph(headGroup, 0.08, 0x000000, 0.5, 0.1, 0.1);
  // eyes + glint
  var eyeR = sph(headGroup, 0.1, 0x000000, 0.7, 0.2, 0.1);
  var eyeGlR = sph(headGroup, 0.03, 0xffffff, 0.72, 0.22, 0.1);
  var eyeL = sph(headGroup, 0.1, 0x000000, 0.7, -0.2, 0.1);
  var eyeGlL = sph(headGroup, 0.03, 0xffffff, 0.72, -0.22, 0.1);
  // brows
  box(headGroup, 0.06, 0.04, 0.04, 0x000000, 0.85, 0.3, 0);
  box(headGroup, 0.06, 0.04, 0.04, 0x000000, 0.85, -0.3, 0);
  // mouth
  box(headGroup, 0.05, 0.04, 0.06, 0x000000, 0.5, -0.1, 0.05);
  // ears cones
  cone(headGroup, 0.05, 0.35, 0x3a2417, 1.0, 0.2, 0.3, Math.PI/2, 0, 0);
  cone(headGroup, 0.05, 0.35, 0x3a2417, 1.0, 0.2, -0.3, Math.PI/2, 0, Math.PI);
  // dark hair swept: sphere cap + strand cones
  var hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  sph(hairGroup, 0.25, 0x3a2417, 0, 0.5, 0); // sphere cap
  // strand cones
  for (var _i3 = 0; _i3 < 8; _i3++) {
    var strandPosX = (Math.random()-0.5)*0.3;
    var strandPosY = 0.6 + Math.random()*0.2;
    var strandPosZ = (Math.random()-0.5)*0.3;
    var sc = cone(hairGroup, 0.03, 0.25, 0x3a2417, strandPosX, strandPosY, strandPosZ, 0, Math.PI/2, 0);
    sc.rotation.z = Math.random()*Math.PI;
  }
  // NO halo/ring/scarf (intentionally omitted)
  // crimson cape segmented plane behind animated wave in state.anim
  var capeGroup = new THREE.Group();
  group.add(capeGroup);
  var cape = new THREE.PlaneGeometry(0.6, 0.8);
  var capeMat = new THREE.MeshStandardMaterial({color: P.crimson, flatShading:true});
  var capeMesh = new THREE.Mesh(cape, capeMat);
  capeMesh.rotation.x = -Math.PI/8;
  capeMesh.position.set(0, 0.1, -0.3);
  capeGroup.add(capeMesh);
  // gold clasp on breastplate
  var clasp = box(breastplate, 0.08, 0.08, 0.08, P.gold, 0.15, 0.35, 0.05);
  // sheathed sword at hip
  var swordGroup = new THREE.Group();
  group.add(swordGroup);
  var swordSheath = box(swordGroup, 0.15, 0.6, 0.1, 0x5a3a22, 0, -0.2, 0);
  var swordHilt = box(swordGroup, 0.1, 0.15, 0.1, P.gold, 0.05, -0.15, 0);
  // round shield on back steel rim crimson field gold bell emblem
  var shieldGroup = new THREE.Group();
  group.add(shieldGroup);
  var shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.05), mat(P.steel));
  shieldRim.position.set(0, 0.1, 0.02);
  shieldGroup.add(shieldRim);
  var shieldField = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.03), mat(P.crimson));
  shieldField.position.set(0, 0.12, 0.04);
  shieldGroup.add(shieldField);
  var bell = sph(shieldGroup, 0.08, P.gold, 0.1, 0.15, 0);
  bell.rotation.z = Math.PI/4;
  // head turned 3/4
  group.rotation.y = Math.PI/3;
  // return {group,head,cape,torso}
  return {group:group, head:headGroup, cape:capeGroup, torso:torsoGroup};
}
function npc(parent, x, z, robeColor, elder) {
  var group = new THREE.Group();
  parent.add(group);
  var robe = mat(robeColor || P.cream);
  // robe cone/cylinder
  var robeCone = cone(group, 0.3, 1.5, robe, x, 0.75, z);
  // head+face
  var head = new THREE.Group();
  group.add(head);
  var face = sph(head, 0.25, P.skin, 0, 0.3, 0);
  // white beard cone+staff for elder
  if (elder) {
    var beard = cone(head, 0.15, 0.6, 0xffffff, 0, 0.95, 0);
    var staff = cyl(group, 0.04, 1.2, P.wood, x, 0.6, z);
    staff.rotation.y = Math.PI/2;
  }
  // arms
  var armL = cyl(group, 0.03, 0.4, robe, x - 0.2, 0.5, z, -Math.PI/6, 0, 0);
  var armR = cyl(group, 0.03, 0.4, robe, x + 0.2, 0.5, z, -Math.PI/6, 0, 0);
  // bob anim
  state.anim.push(function(dt,t) {
    group.position.x = x + Math.sin(t*0.02) * 0.1;
    group.position.z = z + Math.cos(t*0.01) * 0.1;
    if (head) {
      head.position.y = 0.3 + Math.sin(t*0.03) * 0.05;
    }
  });
  return group;
}
function gallop(horseObj, riderObj) {
  var horseBaseY = horseObj.group.position.y;
  var riderBaseY = riderObj.group ? riderObj.group.position.y : 0;
  var legBases = horseObj.legs ? horseObj.legs.map(function(l){ return l.y; }) : [];
  state.anim.push(function(dt, t) {
    // legs phase cycle
    horseObj.legs.forEach(function(leg, i) {
      leg.y = (legBases[i] !== undefined ? legBases[i] : 0) + Math.sin(t * 8 + i * Math.PI/2) * 0.15;
    });
    // body bob/pitch around captured base (hooves stay on deck at scale 2.3)
    horseObj.group.position.y = horseBaseY + Math.sin(t * 5) * 0.1;
    horseObj.group.rotation.x = Math.sin(t * 5) * 0.02;
    // neck bob
    if (horseObj.neck) {
      horseObj.neck.rotation.y = Math.sin(t * 6) * 0.1;
    }
    // tail/mane/cape wave
    if (horseObj.tail && horseObj.tail.children) {
      horseObj.tail.children.forEach(function(seg, i) {
        seg.rotation.z = Math.sin(t * 4 + i) * 0.2;
      });
    }
    if (horseObj.mane && horseObj.mane.children) {
      horseObj.mane.children.forEach(function(m, i) {
        m.rotation.z = Math.sin(t * 5 + i * 0.5) * 0.1;
      });
    }
    // rider counter-bob around captured saddle base
    if (riderObj.group) {
      riderObj.group.position.y = riderBaseY - Math.sin(t * 5) * 0.08;
    }
    // dust sprites at hooves
    if (!riderObj.dust) {
      riderObj.dust = [];
    }
    if (t % 0.5 < 0.01) {
      riderObj.dust.forEach(function(d) {
        d.position.y -= 0.1;
        if (d.position.y < -0.5) {
          d.position.y = 0.3;
        }
      });
    }
  });
}
function house(parent, x, z, ry, s, roofColor) {
  s = s || 1;
  roofColor = roofColor || P.roof;
  var wallMat = mat(P.cream);
  var stoneMat = mat(P.stone);
  var beamMat = mat(P.beam);
  var roofMat = mat(roofColor);
  var winMat = mat(P.windowLit);
  var doorMat = mat(0x5a3a22);
  var fx = x, fz = z;

  // stone base
  box(parent, 6*s, 0.5, 4*s, stoneMat, fx, 0.25, fz);

  // walls
  box(parent, 5.8*s, 3.2*s, 3.8*s, wallMat, fx, 1.6*s, fz);

  // arched door: body + squashed cone arch top
  box(parent, 1*s, 2.2*s, 0.8*s, doorMat, fx - 2.3*s, 1.1*s, fz);
  cone(parent, 0.55*s, 0.55*s, doorMat, fx - 2.3*s, 3.3*s, fz, 0, ry || 0, 0);
  box(parent, 0.1*s, 0.2*s, 0.05*s, mat(P.gold), fx - 2.3*s + 0.4*s, 2.3*s, fz);

  // 3 lit windows with frames and cross bars
  var wy = 2.6*s;
  for (var i = 0; i < 3; i++) {
    var wx = fx - 1.5*s;
    var wz = fz + (i - 1) * 1.3*s + 0.5*s;
    // window frame top + sides
    box(parent, 0.08*s, 1.0*s, 0.08*s, beamMat, wx, wy + 0.4*s, wz);
    box(parent, 0.7*s, 0.08*s, 0.08*s, beamMat, wx, wy - 0.4*s, wz);
    // glass plane
    var win = new THREE.Mesh(new THREE.PlaneGeometry(0.6*s, 0.9*s), winMat);
    win.position.set(wx, wy, wz);
    win.rotation.y = ry || 0;
    parent.add(win);
    // cross bars
    var barMat = mat(0x000000);
    box(parent, 0.04*s, 0.8*s, 0.04*s, barMat, wx, wy + 0.3*s, wz);
    box(parent, 0.4*s, 0.04*s, 0.04*s, barMat, wx + 0.2*s, wy, wz);
  }

  // beam strips: vertical corners
  box(parent, 0.15*s, 3.2*s, 4*s, beamMat, fx - 2.9*s + 0.1*s, 0, fz, 0, ry || 0, 0);
  box(parent, 0.15*s, 3.2*s, 4*s, beamMat, fx + 2.75*s - 0.25*s, 0, fz, 0, ry || 0, 0);

  // horizontal beam band
  box(parent, 5.8*s, 0.15*s, 0.15*s, beamMat, fx, 3.2*s + 0.08*s, fz, 0, ry || 0, 0);

  // diagonal side beams
  box(parent, 0.2*s, 1.2*s, 0.2*s, beamMat, fx - 2.2*s, 1.8*s, fz - 1.6*s, 0, ry || 0, Math.PI/6);
  box(parent, 0.2*s, 1.2*s, 0.2*s, beamMat, fx - 2.2*s, 1.8*s, fz + 1.6*s, 0, ry || 0, -Math.PI/6);

  // pitched roof: two sloped boxes + gable triangles via cone squashed
  box(parent, 5.8*s, 1.5*s, 3*s, roofMat, fx - 0.1*s, 3.2*s + 1.5*s, fz, Math.PI/6, ry || 0, 0);
  box(parent, 5.8*s, 1.5*s, 3*s, roofMat, fx - 0.1*s, 3.2*s + 1.5*s, fz - 3.8*s, -Math.PI/6, ry || 0, Math.PI);
  cone(parent, 1.3*s, 1.3*s, mat(P.beam), fx - 2.9*s, 3.2*s + 2.2*s, fz, 0, ry || 0, 0);
  cone(parent, 1.3*s, 1.3*s, mat(P.beam), fx + 1.9*s, 3.2*s + 2.2*s, fz, 0, ry || 0, Math.PI);

  // chimney with animated smoke sprites in state.anim
  var chimney = box(parent, 0.5*s, 0.8*s, 0.5*s, stoneMat, fx + 2.2*s, 1.0*s + 0.4*s, fz - 1.5*s);
  var smokeMat = new THREE.SpriteMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.6 });
  var smokes = [];
  for (var si = 0; si < 3; si++) {
    var sp = new THREE.Sprite(smokeMat);
    sp.scale.set(0.4*s, 0.4*s, 1);
    sp.position.set(fx + 2.2*s, 1.4*s + 0.8*s, fz - 1.5*s);
    parent.add(sp);
    smokes.push(sp);
  }
  state.anim.push(function(dt,t){ smokes.forEach(function(sp){ sp.position.y += dt*0.05; sp.material.opacity -= dt*0.03; if(sp.material.opacity <= 0){ sp.position.y = 1.4*s + 0.8*s; sp.material.opacity = 0.6; } }); });

  // flower box with coloured dots
  box(parent, 1.5*s, 0.3*s, 0.5*s, stoneMat, fx - 2.5*s, 0.15*s, fz + 1.8*s);
  var dotColors = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00];
  for (var di = 0; di < 4; di++) {
    sph(parent, 0.1*s, mat(dotColors[di]), fx - 2.5*s + (di%2)*0.4*s, 0.2*s, fz + 1.8*s + (di>1)*0.2*s);
  }
}

function windmill(parent, x, z) {
  var towerMat = mat(P.stone);
  var roofMat = mat(P.roof);
  var woodMat = mat(P.wood);
  var creamMat = mat(P.cream);

  // tapered stone cylinder tower
  cyl(parent, 3, 8, towerMat, x, 0, z);
  cyl(parent, 2.5, 6, towerMat, x, 1, z);
  cyl(parent, 2, 4, towerMat, x, 2, z);

  // cone cap
  cone(parent, 2.2, 2, roofMat, x, 5, z);

  // door
  box(parent, 1, 2, 0.5, mat(0x5a3a22), x - 2.5, 1, z);

  // lit windows
  var winMat = mat(P.windowLit);
  for (var i = 0; i < 4; i++) {
    var angle = (i * Math.PI / 2) + Math.PI / 4;
    var wx = x + Math.sin(angle) * 2.5;
    var wz = z + Math.cos(angle) * 2.5;
    var win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), winMat);
    win.position.set(wx, 2, wz);
    win.rotation.y = Math.PI/2;
    parent.add(win);
  }

  // balcony ring around tower
  for (var ri = 0; ri < 8; ri++) {
    var ar = ri * Math.PI / 4;
    box(parent, 0.12, 0.12, 0.12, creamMat, x + Math.sin(ar) * 3.2, 5.2, z + Math.cos(ar) * 3.2);
  }

  // rotor group: 4 lattice sails rotating in state.anim
  var rotor = new THREE.Group();
  rotor.position.set(x, 7, z);
  parent.add(rotor);

  var sailMatFrame = mat(P.beam);
  var sailMatCream = mat(P.cream);

  for (var i = 0; i < 4; i++) {
    var blade = new THREE.Group();
    blade.rotation.z = i * Math.PI / 2;
    rotor.add(blade);
    box(blade, 0.3, 5, 0.1, sailMatFrame, 0, 0, 0);
    var sail = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), sailMatCream);
    sail.position.set(2, 0, 0);
    blade.add(sail);
    box(blade, 0.2, 0.3, 0.2, sailMatCream, 1.8, 0, 0);
  }

  state.anim.push(function(dt,t){ rotor.rotation.z += dt * 0.1; });
}

function castle(parent, x, z) {
  var stoneMat = mat(P.stone);
  var roofMat = mat(P.slate);
  var goldMat = mat(P.gold);
  var crimsonMat = mat(P.crimson);
  var windowMat = mat(P.windowLit);
  var wallHeight = 6;
  var fx = x, fz = z;

  // keep box (main keep)
  box(parent, 12, wallHeight, 12, stoneMat, fx, wallHeight/2, fz);

  // 5 towers with varied heights/radii and cone roofs
  var towerData = [
    {h: 16, r: 3},
    {h: 14, r: 2.5},
    {h: 12, r: 3.5},
    {h: 10, r: 2},
    {h: 11, r: 3}
  ];
  for (var ti = 0; ti < 5; ti++) {
    var td = towerData[ti];
    var tx = fx + (ti % 3 - 1) * (ti < 3 ? 5 : 8);
    var tz = fz + (Math.floor(ti/3) * 6);
    cyl(parent, td.r, td.h, stoneMat, tx, td.h/2, tz);
    cone(parent, td.r, 2, roofMat, tx, td.h, tz);
    // gold finial sphere
    sph(parent, td.r*0.4, goldMat, tx, td.h + 0.5, tz);
    // crenellations
    for (var ci = 0; ci < 4; ci++) {
      box(parent, 1, 0.5, 1, stoneMat, tx - td.r + ci*td.r/2, td.h, tz + (ci%2===0 ? -1 : 1));
    }
  }

  // buttresses along keep sides
  for (var bi = 0; bi < 8; bi++) {
    var bx = fx - 5 + bi*1.2;
    box(parent, 1.5, 3, 1.5, stoneMat, bx + 0.75, 1.5, fz);
  }

  // front wall with arched gate
  box(parent, 8, 4, 4, stoneMat, fx - 4, wallHeight/2, fz);
  // arched gate dark opening
  box(parent, 2, 3, 0.5, mat(0x141018), fx - 3.5, 1.5, fz + 0.5);
  // portcullis bars
  for (var bi = 0; bi < 3; bi++) {
    box(parent, 0.3, 1.5, 0.3, mat(0x5a3a22), fx - 3.5, 1.8 + bi*0.6, fz + 0.5);
  }
  // warm glow
  box(parent, 2, 0.3, 2, mat(P.gold), fx - 4, wallHeight + 0.2, fz);

  // 25+ lit arched windows
  for (var wi = 0; wi < 5; wi++) {
    for (var wj = 0; wj < 5; wj++) {
      if (wi === 2 && wj === 2) continue;
      var wx = fx - 3.5 + wi*1;
      var wz = fz - 3.5 + wj*1;
      var win = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.6), windowMat);
      win.position.set(wx, wallHeight - 0.2, wz);
      win.rotation.y = Math.PI/2;
      parent.add(win);
    }
  }

  // crimson banners animated wave (rotation in anim)
  for (var bi = 0; bi < 3; bi++) {
    var banner = new THREE.Group();
    banner.position.set(fx - 6 + bi*4, wallHeight + 1, fz + 6);
    banner.rotation.y = bi * Math.PI / 3;
    parent.add(banner);
    box(banner, 1.5, 2, 0.1, crimsonMat, 0, 0, 0);
    state.anim.push(function(dt,t){ banner.rotation.z = Math.sin(t*0.01 + bi) * 0.3; });
    sph(parent, 0.3, crimsonMat, banner.position.x, wallHeight + 2.5, fz + 6.5);
  }
}

HD.artV12={
  init:init,
  setupShot:setupShot,
  _hideLegacy:function(){},  update:function(dt,t){if(state.group)state.group.visible=false;},
  horse:horse,
  rider:rider,
  npc:npc,
  gallop:gallop,
  P:P,
  state:state
};
})();
