/* =====================================================================
   MAM Familienkarten – „Tierlauf“: echtes 3D-Tier (in Blender geriggt und animiert)
   springt aus der Karte und läuft durchs Wohnzimmer: Ringe passieren, Wollknäuel jagen.
   ---------------------------------------------------------------------
   Einheit im Spiel: L = Tierlänge (Nase bis Po). Boden = y 0, y nach oben.
   Drei Bühnen:
     flat – eigenes 3D-Wohnzimmer, Kamera folgt dem Tier (ohne Kamera spielen)
     ar   – MindAR auf der Karte: Tier läuft auf und um die echte Karte herum
     xr   – Android-Raum-Modus (WebXR): Tier in echter Größe auf dem Fußboden
   Steuerung: Joystick links, Sprung- und Mimik-Knopf rechts (Tastatur: WASD/Pfeile, Leertaste, E).
   Aufruf: addTierlauf(game, opt) erweitert das vorhandene Kartenspiel um den Modus 'tierlauf'.
   ===================================================================== */
const MODE = 'tierlauf';
export function addTierlauf(game, opt){
  const G0 = { ...game };
  const TL = { on: false, loaded: false };
  const SZ = opt.size || 1, CS = Math.min(SZ, 1.9), SZB = Math.sqrt(SZ); window.__TL = TL;   // __TL nur zur Fehlersuche   // Tiergröße (Katze = 1), Kamera- und Ballmaßstab
  let T, C, W;                                   // THREE, ctx, Welt-Gruppe
  game.init = async (ctx) => { await G0.init(ctx); C = ctx; T = ctx.THREE; window.__TL = TL; ui(); };
  game.start = (mode, ctx) => { if(mode === MODE) startTL(); else { stopTL(); G0.start(mode, ctx); } };
  const inTL = (ctx) => TL.on || (ctx.mode === MODE && ctx.running);      // auch während das Tier noch lädt
  game.update = (dt, t, ctx) => { if(inTL(ctx)) updateTL(dt, t, true); else G0.update(dt, t, ctx); };
  game.idle = (dt, t, ctx) => { if(inTL(ctx)) updateTL(dt, t, false); else if(G0.idle) G0.idle(dt, t, ctx); };
  for(const k of ['down', 'move', 'up']) game[k] = (p, ctx) => { if(inTL(ctx)) return; if(G0[k]) G0[k](p, ctx); };
  // Karte aus dem Bild: im Parcours läuft das Tier weiter, die Welt dreht sich per Lagesensor mit dem Handy (wie Papas Raumflug)
  game.lost = (ctx) => { if(inTL(ctx) && TL.stage === 'ar' && ctx.gyroHold && ctx.gyroHold()){ ctx.hint('🐾 Karte ist aus dem Bild – dreh dich mit dem Handy, um dem Tier zu folgen', 3000); return true; } return G0.lost ? G0.lost(ctx) : false; };
  game.pose = (m, ctx) => { if(inTL(ctx) && TL.stage === 'ar' && ctx.gyroPose) return ctx.gyroPose(m); return G0.pose ? G0.pose(m, ctx) : false; };
  game.found = (ctx) => { ctx.gyroM0 = null; if(G0.found) G0.found(ctx); };

  /* ---------------- Bedienelemente ---------------- */
  const J = { x: 0, y: 0, id: null, keys: {} }, CJ = { x: 0, y: 0, id: null, t: 0 };
  function ui(){
    const css = document.createElement('style');
    css.textContent = `#tlJoy{position:fixed;left:calc(18px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;background:radial-gradient(circle,#fff2,#fff1 60%,#fff3);border:2px solid #fff5;z-index:7;display:none;touch-action:none}
    #tlKnob{position:absolute;left:43px;top:43px;width:50px;height:50px;border-radius:50%;background:${opt.accent || '#f3d08b'};box-shadow:0 3px 10px #0008;pointer-events:none}
    .tlBtn{position:fixed;right:calc(16px + env(safe-area-inset-right));z-index:7;display:none;border:0;border-radius:50%;color:#fff;font:inherit;box-shadow:0 4px 12px #0009;touch-action:none}
    #tlCam{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(74px + env(safe-area-inset-bottom));width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#fff2,#fff1 60%,#fff3);border:2px solid #fff5;z-index:7;display:none;touch-action:none}
    #tlCam i{position:absolute;left:37px;top:37px;width:46px;height:46px;border-radius:50%;background:#ffffffcc;box-shadow:0 3px 10px #0008;pointer-events:none;font-style:normal;font-size:22px;line-height:46px;text-align:center}
    #tlJump{bottom:calc(208px + env(safe-area-inset-bottom));right:calc(30px + env(safe-area-inset-right));width:80px;height:80px;background:${opt.button || '#a3263a'};font-size:14px}
    #tlFace{bottom:calc(222px + env(safe-area-inset-bottom));right:calc(124px + env(safe-area-inset-right));width:56px;height:56px;background:#0009;font-size:24px}
    #tlJump b{display:block;font-size:28px;line-height:1}`;
    document.head.appendChild(css);
    document.body.insertAdjacentHTML('beforeend', `<div id="tlJoy"><div id="tlKnob"></div></div><div id="tlCam"><i>👁</i></div><button class="tlBtn" id="tlJump"><b>⤴</b>Sprung</button><button class="tlBtn" id="tlFace">${opt.faceIcon || '😺'}</button>`);
    const joy = document.getElementById('tlJoy'), knob = document.getElementById('tlKnob');
    const set = (e) => { const r = joy.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width/2), dy = e.clientY - (r.top + r.height/2); const l = Math.hypot(dx, dy), m = 52; if(l > m){ dx *= m/l; dy *= m/l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; J.x = dx/m; J.y = -dy/m; };
    joy.addEventListener('pointerdown', e => { e.preventDefault(); C.sfx.audio(); J.id = e.pointerId; try{ joy.setPointerCapture(e.pointerId); }catch(_){} set(e); });
    joy.addEventListener('pointermove', e => { if(e.pointerId === J.id) set(e); });
    const rel = e => { if(e.pointerId !== J.id) return; J.id = null; J.x = J.y = 0; knob.style.transform = ''; };
    joy.addEventListener('pointerup', rel); joy.addEventListener('pointercancel', rel);
    const cam = document.getElementById('tlCam'), ck = cam.querySelector('i');
    const cset = (e) => { const r = cam.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width/2), dy = e.clientY - (r.top + r.height/2); const l = Math.hypot(dx, dy), m = 44; if(l > m){ dx *= m/l; dy *= m/l; }
      ck.style.transform = `translate(${dx}px,${dy}px)`; CJ.x = dx/m; CJ.y = -dy/m; };
    cam.addEventListener('pointerdown', e => { e.preventDefault(); C.sfx.audio(); CJ.id = e.pointerId; try{ cam.setPointerCapture(e.pointerId); }catch(_){} cset(e); });
    cam.addEventListener('pointermove', e => { if(e.pointerId === CJ.id) cset(e); });
    const crel = e => { if(e.pointerId !== CJ.id) return; CJ.id = null; CJ.x = CJ.y = 0; ck.style.transform = ''; CJ.t = 0; };
    cam.addEventListener('pointerup', crel); cam.addEventListener('pointercancel', crel);
    document.getElementById('tlJump').addEventListener('pointerdown', e => { e.preventDefault(); C.sfx.audio(); TL.wantJump = true; });
    document.getElementById('tlFace').addEventListener('pointerdown', e => { e.preventDefault(); C.sfx.audio(); TL.wantFace = true; });
    addEventListener('keydown', e => { if(!TL.on) return; J.keys[e.key.toLowerCase()] = true; if(e.key === ' ') TL.wantJump = true; if(e.key.toLowerCase() === 'e') TL.wantFace = true; });
    addEventListener('keyup', e => { J.keys[e.key.toLowerCase()] = false; });
    // Menü oder Ergebnis offen → Knöpfe weg; Menü offen → Tierlauf beenden
    new MutationObserver(() => { const menu = document.getElementById('menu').style.display === 'flex', res = document.getElementById('res').style.display === 'flex';
      if(menu || res) controls(false); if(menu && TL.on) stopTL(); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style'] });
  }
  const controls = (on) => { for(const id of ['tlJoy', 'tlJump', 'tlFace']) document.getElementById(id).style.display = on ? 'block' : 'none';
    document.getElementById('tlCam').style.display = on && TL.stage === 'flat' ? 'block' : 'none'; if(!on){ J.x = J.y = 0; CJ.x = CJ.y = 0; } };
  const stick = () => { let x = J.x, y = J.y; const k = J.keys; if(k.w || k.arrowup) y = 1; if(k.s || k.arrowdown) y = -1; if(k.a || k.arrowleft) x = -1; if(k.d || k.arrowright) x = 1; const l = Math.hypot(x, y); return l > 1 ? { x: x/l, y: y/l, l: 1 } : { x, y, l }; };

  /* ---------------- Laden: Tier + Fell + Welt ---------------- */
  async function load(){
    const ov = document.getElementById('load'), bar = document.getElementById('loadB'); ov.style.display = 'flex'; document.getElementById('loadT').textContent = opt.loadText || 'Das Tier wacht auf …'; bar.style.width = '5%';
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new Promise((res, rej) => new GLTFLoader().load(opt.glb, res, x => { if(x.total) bar.style.width = Math.round(5 + 90*x.loaded/x.total) + '%'; }, rej));
    bar.style.width = '100%';
    W = new T.Group(); W.name = 'tierlauf';
    // Tier auf Länge 1 bringen, Pfoten auf den Boden, Mitte auf 0
    const model = gltf.scene; let mesh = null; model.traverse(o => { if(o.isSkinnedMesh && (!mesh || o.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = o; if(o.isMesh) o.frustumCulled = false; });   // Körper = größtes Netz (Maul/Zähne/Zunge sind eigene Netze)
    model.updateMatrixWorld(true); mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    const len = bb.max.z - bb.min.z, s = SZ/len; model.scale.setScalar(s); model.position.set(-(bb.min.x + bb.max.x)/2*s, -bb.min.y*s, -(bb.min.z + bb.max.z)/2*s);   // Länge = SZ (Katze 1, Tiger größer)
    TL.height = (bb.max.y - bb.min.y)*s;
    const mat = mesh.material; mat.metalness = 0; mat.roughness = .86; if(mat.map) mat.map.anisotropy = 8;
    // Fell: Schalen auf dem gleichen Skelett, Haare per Zufallsmuster, unten dunkler
    const nd = new Uint8Array(128*128*4); for(let i = 0; i < nd.length; i++) nd[i] = Math.random()*255;
    const noise = new T.DataTexture(nd, 128, 128); noise.wrapS = noise.wrapT = T.RepeatWrapping; noise.magFilter = noise.minFilter = T.NearestFilter; noise.generateMipmaps = false; noise.needsUpdate = true;
    const NS = opt.shells || 10, FL = (opt.furLen || .028)*len;      // Felllänge in Modell-Einheiten
    TL.fur = [];
    for(let i = 1; i <= NS; i++){
      const k = i/NS, m = new T.MeshStandardMaterial({ map: mat.map, roughness: 1, metalness: 0 });
      m.onBeforeCompile = (sh) => { sh.uniforms.uK = { value: k }; sh.uniforms.uLen = { value: FL }; sh.uniforms.uN = { value: noise }; sh.uniforms.uRep = { value: opt.furRep || 260 };
        sh.vertexShader = 'uniform float uK; uniform float uLen;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += normalize(objectNormal)*uLen*uK; transformed.y -= uLen*uK*uK*.35;');
        sh.fragmentShader = 'uniform float uK; uniform sampler2D uN; uniform float uRep;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float fn = texture2D(uN, vMapUv*uRep).r; if(fn < uK*.92 + .04) discard; diffuseColor.rgb *= mix(.82, 1.0, uK);'); };
      m.customProgramCacheKey = () => 'fell';
      const sm = new T.SkinnedMesh(mesh.geometry, m); sm.bind(mesh.skeleton, mesh.bindMatrix); sm.frustumCulled = false; sm.position.copy(mesh.position); sm.quaternion.copy(mesh.quaternion); sm.scale.copy(mesh.scale);
      mesh.parent.add(sm); TL.fur.push(sm);
    }
    const animal = new T.Group(); animal.add(model); TL.animal = animal; TL.model = model; W.add(animal);
    // Animationen
    TL.mixer = new T.AnimationMixer(model); TL.A = {};
    for(const clip of gltf.animations){ const a = TL.mixer.clipAction(clip); TL.A[clip.name] = a; }
    for(const n of ['stehen', 'schritt', 'trab', 'galopp']){ const a = TL.A[n]; a.play(); a.setEffectiveWeight(n === 'stehen' ? 1 : 0); }
    for(const n of ['sprung', 'fauchen', 'putzen', 'sitzen', 'strecken', 'miau']) if(TL.A[n]){ TL.A[n].setLoop(n === 'putzen' ? T.LoopRepeat : T.LoopOnce); TL.A[n].clampWhenFinished = true; }
    TL.bone = n => model.getObjectByName(n);
    TL.eyes = ['augeL', 'augeR'].map(TL.bone).filter(Boolean); TL.jaw = TL.bone('kiefer'); TL.head = TL.bone('kopf'); TL.neck = TL.bone('hals2');
    TL.rest = [...TL.eyes, TL.jaw, TL.head, TL.neck].filter(Boolean).map(b => ({ b, q: b.quaternion.clone(), s: b.scale.clone() }));
    console.log('Tierlauf Knochen', TL.eyes.length, !!TL.jaw, !!TL.head, !!TL.neck, Object.keys(TL.A));
    // Schatten (weicher Fleck, wandert mit)
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d'); const gr = sx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
    TL.shadowTex = new T.CanvasTexture(sc);
    TL.shadow = new T.Mesh(new T.PlaneGeometry(.55, 1.15).rotateX(-Math.PI/2), new T.MeshBasicMaterial({ map: TL.shadowTex, transparent: true, depthWrite: false })); TL.shadow.renderOrder = 1; W.add(TL.shadow);
    buildRoom(); buildRings(); buildBall();
    TL.loaded = true; ov.style.display = 'none';
  }

  /* ---------------- Wohnzimmer (nur ohne Kamera) ---------------- */
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if(rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  function buildRoom(){
    const R = new T.Group(); TL.room = R; W.add(R); const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .8, ...o });
    // Licht
    R.add(new T.HemisphereLight(0xfff0dc, 0x5a4a3a, 1.6)); const key = new T.DirectionalLight(0xffe8c8, 2.2); key.position.set(-3, 7, 5); R.add(key);
    const warm = new T.PointLight(0xffa850, 6, 9, 1.6); warm.position.set(-4.2, 2.2, -4.2); R.add(warm); TL.treeLight = warm;
    // Dielenboden
    const floor = canvasTex(512, 512, (x, w, h) => { for(let i = 0; i < 8; i++){ const l = 120 + Math.random()*30; x.fillStyle = `hsl(28,${42 + Math.random()*10}%,${l/4}%)`; x.fillRect(0, i*64, w, 64);
      for(let k = 0; k < 40; k++){ x.strokeStyle = `rgba(60,30,10,${Math.random()*.18})`; x.beginPath(); const y = i*64 + Math.random()*64; x.moveTo(0, y); x.bezierCurveTo(w*.3, y + 4, w*.6, y - 4, w, y + 2); x.stroke(); }
      x.fillStyle = '#2a170a'; x.fillRect(0, i*64, w, 2); const o = (i%2)*256 + 120; x.fillRect(o % w, i*64, 2, 64); } }, [6, 6]);
    const fl = new T.Mesh(new T.PlaneGeometry(12, 12).rotateX(-Math.PI/2), std(0xffffff, { map: floor, roughness: .55 })); R.add(fl);
    // Teppich
    const rug = canvasTex(512, 512, (x, w) => { x.fillStyle = '#7a1424'; x.beginPath(); x.arc(256, 256, 255, 0, 7); x.fill(); for(let r = 230; r > 20; r -= 34){ x.strokeStyle = r % 68 ? '#e8c27a' : '#2f6b4f'; x.lineWidth = 7; x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); }
      for(let i = 0; i < 24; i++){ const a = i/24*Math.PI*2; x.fillStyle = '#e8c27a'; x.beginPath(); x.arc(256 + Math.cos(a)*150, 256 + Math.sin(a)*150, 9, 0, 7); x.fill(); } });
    const rg = new T.Mesh(new T.CircleGeometry(2.4, 64).rotateX(-Math.PI/2), std(0xffffff, { map: rug, roughness: .95 })); rg.position.y = .004; R.add(rg);
    // Wände mit Fenster und Schneenacht
    const wallT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#efe2cc'; x.fillRect(0, 0, w, h); for(let i = 0; i < w; i += 32){ x.fillStyle = 'rgba(180,140,100,.10)'; x.fillRect(i, 0, 14, h); } }, [6, 2]);
    const wall = std(0xffffff, { map: wallT, roughness: .95 });
    [[0, -6, 0], [0, 6, Math.PI], [-6, 0, Math.PI/2], [6, 0, -Math.PI/2]].forEach(([x, z, r]) => { const m = new T.Mesh(new T.PlaneGeometry(12, 4), wall); m.position.set(x, 2, z); m.rotation.y = r; R.add(m);
      const b = new T.Mesh(new T.BoxGeometry(12, .22, .06), std(0xf6f0e6)); b.position.set(x, .11, z); b.rotation.y = r; b.translateZ(.03); R.add(b); });
    const night = canvasTex(256, 320, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1838'); g.addColorStop(1, '#2b3f6e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; for(let i = 0; i < 90; i++){ x.globalAlpha = Math.random(); x.beginPath(); x.arc(Math.random()*w, Math.random()*h, Math.random()*2.2, 0, 7); x.fill(); } x.globalAlpha = 1; x.fillStyle = '#e8eef8'; x.fillRect(0, h - 40, w, 40);
      x.fillStyle = '#f7e9a8'; x.beginPath(); x.arc(196, 60, 22, 0, 7); x.fill(); });
    for(const wx of [-2.4, 2.4]){ const win = new T.Mesh(new T.PlaneGeometry(1.6, 2), new T.MeshBasicMaterial({ map: night })); win.position.set(wx, 2.1, -5.98); R.add(win);
      const fr = std(0xfbf7ef); for(const [w, h, dx, dy] of [[1.8, .1, 0, 1.05], [1.8, .14, 0, -1.05], [.1, 2.2, -.85, 0], [.1, 2.2, .85, 0], [.06, 2, 0, 0], [1.6, .06, 0, .3]]){ const b = new T.Mesh(new T.BoxGeometry(w, h, .08), fr); b.position.set(wx + dx, 2.1 + dy, -5.95); R.add(b); } }
    // Christbaum mit Lichtern und Stern
    const tree = new T.Group(); tree.position.set(-4.4, 0, -4.4); R.add(tree); const tg = std(0x1d5a35, { roughness: .9 });
    for(let i = 0; i < 5; i++){ const c = new T.Mesh(new T.ConeGeometry(1.35 - i*.24, 1.1, 18), tg); c.position.y = .75 + i*.55; tree.add(c); }
    const st = new T.Mesh(new T.CylinderGeometry(.14, .18, .5), std(0x5a3a1e)); st.position.y = .2; tree.add(st);
    const star = new T.Mesh(new T.OctahedronGeometry(.2), std(0xffd35a, { emissive: 0xffb020, emissiveIntensity: 1.2, metalness: .6, roughness: .3 })); star.position.y = 3.6; tree.add(star); TL.star = star;
    TL.lights = []; for(let i = 0; i < 46; i++){ const h = .5 + Math.random()*2.8, r = (1.35 - (h - .5)/2.75*1.2)*.95, a = Math.random()*7; const s = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: [0xffd27a, 0xff5a5a, 0x8ad0ff, 0xfff0c0][i%4], transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      s.position.set(Math.cos(a)*r, h, Math.sin(a)*r); s.scale.setScalar(.22); s.userData.ph = Math.random()*9; tree.add(s); TL.lights.push(s); }
    for(let i = 0; i < 14; i++){ const h = .7 + Math.random()*2.4, r = (1.35 - (h - .5)/2.75*1.2)*.9, a = Math.random()*7; const b = new T.Mesh(new T.SphereGeometry(.09, 16, 12), std([0xc8202a, 0xe0b040, 0xd8d8e0][i%3], { metalness: .7, roughness: .25 })); b.position.set(Math.cos(a)*r, h - .08, Math.sin(a)*r); tree.add(b); }
    // Geschenke (man kann draufspringen)
    TL.obs = [];
    const gift = (x, z, w, h, d, c, rib) => { const g = new T.Group(); g.position.set(x, 0, z); const b = new T.Mesh(new T.BoxGeometry(w, h, d), std(c, { roughness: .5 })); b.position.y = h/2; g.add(b);
      const rm = std(rib, { metalness: .5, roughness: .35 }); const r1 = new T.Mesh(new T.BoxGeometry(w + .01, h + .01, .08), rm); r1.position.y = h/2; g.add(r1); const r2 = new T.Mesh(new T.BoxGeometry(.08, h + .01, d + .01), rm); r2.position.y = h/2; g.add(r2);
      const bow = new T.Mesh(new T.TorusKnotGeometry(.07, .025, 40, 6, 2, 3), rm); bow.position.y = h + .05; g.add(bow); R.add(g); TL.obs.push({ x0: x - w/2, x1: x + w/2, z0: z - d/2, z1: z + d/2, h }); };
    gift(-2.9, -4.7, .7, .45, .6, 0xc8202a, 0xe8c27a); gift(-4.6, -2.8, .6, .35, .7, 0x2f6b4f, 0xf0f0f0); gift(-3.1, -3.4, .45, .3, .45, 0xe0b040, 0xc8202a); gift(1.6, 1.9, .8, .5, .8, 0x355c9a, 0xffd35a);
    TL.obs.push({ x0: -5.6, x1: -3.2, z0: -5.6, z1: -3.2, h: 99, round: true });
    // Sofa an der rechten Wand (oben draufspringen geht)
    const sofa = new T.Group(); sofa.position.set(5.1, 0, 0); R.add(sofa); const so = std(0x6b2f3a, { roughness: .95 });
    const sb = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), so); m.position.set(x, y, z); sofa.add(m); };
    sb(1.4, .55, 3.6, 0, .275, 0); sb(.35, 1.2, 3.6, .55, .6, 0); sb(1.4, .85, .3, 0, .42, -1.95); sb(1.4, .85, .3, 0, .42, 1.95);
    for(const z of [-.9, .9]){ const k = new T.Mesh(new T.BoxGeometry(1.05, .2, 1.65), std(0x7d3a46, { roughness: 1 })); k.position.set(-.1, .65, z); sofa.add(k); }
    const pil = new T.Mesh(new T.SphereGeometry(.32, 20, 14).scale(1, .75, .35), std(0xe8c27a)); pil.position.set(.25, 1.0, -1.1); pil.rotation.y = -1.3; sofa.add(pil);
    TL.obs.push({ x0: 4.4, x1: 5.8, z0: -2.1, z1: 2.1, h: .75 });
    // Karte steht im Raum – daraus springt das Tier
    const card = new T.Group(); card.position.set(0, 0, -5.45); R.add(card); TL.cardPos = new T.Vector3(0, 0, -5.45);
    const cm = new T.Mesh(new T.PlaneGeometry(1.05, 1.575), new T.MeshBasicMaterial({ map: C.tex(C.cfg.karte || 'karte.jpg') })); cm.position.y = .86; cm.rotation.x = -.12; card.add(cm); TL.cardMesh = cm;
    const back = new T.Mesh(new T.BoxGeometry(1.09, 1.615, .02), std(0xf4ead8)); back.position.set(0, .86, -.012); back.rotation.x = -.12; card.add(back);
    TL.obs.push({ x0: -.6, x1: .6, z0: -5.65, z1: -5.25, h: 1.6 });
    TL.bounds = { x0: -5.65, x1: 5.65, z0: -5.65, z1: 5.65 };
  }

  /* ---------------- Ringe + Wollknäuel ---------------- */
  const RINGS = [[-2, .62, 1, .3], [2.4, .62, -1.6, 1.2], [0, .62, 3.6, 0], [-3.4, .62, -.6, 1.4], [1.6, 1.32, 1.9, .2], [-1.2, 1.3, -1.9, 2.2], [3.6, 1.35, 3.6, .8], [-3.8, 1.28, 2.9, -.6]];
  function buildRings(){
    TL.rings = []; const gold = new T.MeshStandardMaterial({ color: 0xffcf5a, metalness: .85, roughness: .25, emissive: 0x8a5a00, emissiveIntensity: .55 });
    const tor = new T.TorusGeometry(.5, .045, 14, 60);
    for(const [x, y, z, r] of RINGS){ const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r; const m = new T.Mesh(tor, gold); g.add(m);
      for(let i = 0; i < 14; i++){ const a = i/14*Math.PI*2, s = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: i%2 ? 0xff6060 : 0xfff0a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.position.set(Math.cos(a)*.5, Math.sin(a)*.5, 0); s.scale.setScalar(.13); s.userData.ph = i; g.add(s); }
      const ribbon = new T.Mesh(new T.BoxGeometry(.12, .5 - .05, .02), new T.MeshStandardMaterial({ color: 0xc8202a })); ribbon.position.y = -.5 - (y - .5)/2; ribbon.scale.y = Math.max(.05, (y - .5)/.45); g.add(ribbon);
      W.add(g); TL.rings.push({ g, base: new T.Vector3(x, y, z), done: false, side: 0, pop: 0 }); }
  }
  function buildBall(){
    const yarn = canvasTex(256, 128, (x, w, h) => { x.fillStyle = opt.ballColor || '#c8202a'; x.fillRect(0, 0, w, h); x.lineWidth = 3; for(let i = 0; i < 70; i++){ x.strokeStyle = `rgba(${Math.random() < .5 ? '255,220,200' : '90,0,10'},${.25 + Math.random()*.3})`; x.beginPath(); const y = Math.random()*h; x.moveTo(0, y); x.bezierCurveTo(w*.3, y + Math.random()*60 - 30, w*.6, y + Math.random()*60 - 30, w, y); x.stroke(); } });
    const b = new T.Mesh(new T.SphereGeometry(.15*SZB, 28, 20), new T.MeshStandardMaterial({ map: yarn, roughness: 1 })); W.add(b);
    const tail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, -.13, 0), new T.Vector3(.12, -.15, .1), new T.Vector3(.3, -.15, .05), new T.Vector3(.45, -.15, .2)]), 20, .012, 6), new T.MeshStandardMaterial({ color: opt.ballColor || '#c8202a', roughness: 1 }));
    TL.ball = { m: b, tail, p: new T.Vector3(2, .15, 1), v: new T.Vector3(), cool: 0 }; W.add(tail);
    TL.ballShadow = new T.Mesh(new T.PlaneGeometry(.4, .4).rotateX(-Math.PI/2), new T.MeshBasicMaterial({ map: TL.shadowTex, transparent: true, depthWrite: false })); W.add(TL.ballShadow);
    TL.fx = [];
  }

  /* ---------------- Start / Ende ---------------- */
  async function startTL(){
    if(TL.busy) return; TL.busy = true;
    try{ if(!TL.loaded) await load(); }catch(e){ console.error(e); document.getElementById('load').style.display = 'none'; C.toast('Das Tier konnte nicht laden', 2500); TL.busy = false; C.showMenu(); return; }
    TL.busy = false;
    TL.stage = C.xrRoom ? 'xr' : C.ar ? 'ar' : 'flat';
    const st = TL.stage;
    // Welt einhängen
    if(TL.on){ /* Nochmal: Welt hängt schon */ } else if(st === 'flat'){ C.scene.add(W); W.scale.setScalar(1); W.rotation.set(0, 0, 0); W.position.set(0, 0, 0); C.root.visible = false;
      TL.cam0 = { p: C.camera.position.clone(), q: C.camera.quaternion.clone(), fov: C.camera.fov, bg: C.scene.background }; C.scene.background = new T.Color(0x1a120c); C.camera.fov = 55; C.camera.near = .03; C.camera.far = 60; C.camera.updateProjectionMatrix(); }
    else { if(!TL.LV){ TL.LV = new T.Group(); C.root.add(TL.LV); } TL.LV.quaternion.identity(); (st === 'ar' ? TL.LV : C.root).add(W); W.rotation.set(Math.PI/2, 0, 0); W.position.set(0, 0, 0); const unit = st === 'xr' ? (opt.realLen || .45)/.0957 : .5; W.scale.setScalar(unit);
      TL.hidden = C.root.children.filter(o => o !== W && o !== TL.LV && o.visible && !o.isLight); TL.hidden.forEach(o => o.visible = false); }
    if(st === 'ar'){ W.position.set(0, 0, 0); W.scale.setScalar(.5); }   // klein aus der Karte – wächst danach auf echte Größe (growAR)
    TL.grow = st === 'ar' ? 0 : 1; TL.g0 = null;
    TL.room.visible = st === 'flat';
    TL.bounds = st === 'flat' ? { x0: -5.65, x1: 5.65, z0: -5.65, z1: 5.65 } : null; TL.R = st === 'xr' ? 4.2 : st === 'ar' ? 9*SZB : 3.1;
    // Ringe neu (in AR/XR enger und um die Karte verteilt)
    TL.rings.forEach((r, i) => { r.done = false; r.pop = 0; r.g.visible = true; r.g.scale.setScalar(SZ); const p = r.base.clone(); p.y = Math.min(p.y*SZ, 3.85 - .55*SZ); if(st !== 'flat'){ const a = i/8*Math.PI*2 + .3, d = (i%2 ? 2.2 : 1.5)*(st === 'xr' ? 1.25 : .9); p.x = Math.cos(a)*d; p.z = Math.sin(a)*d; r.g.rotation.y = -a; } r.g.position.copy(p); r.side = 0; });
    const b = TL.ball; b.p.set(st === 'flat' ? 1.8 : 1.2, .15, st === 'flat' ? .6 : 1.2); b.v.set(0, 0, 0); b.cool = 0;
    // Tier: startet in der Karte
    TL.pos = st === 'flat' ? new T.Vector3(0, .55, -5.35) : new T.Vector3(0, -.6, 0); TL.vy = 0; TL.yaw = 0; TL.speed = 0; TL.air = false; TL.ground = 0;
    TL.intro = 0; TL.introFrom = TL.pos.clone(); TL.introTo = st === 'flat' ? new T.Vector3(0, 0, -3.95) : new T.Vector3(0, 0, .9);
    TL.shot = null; TL.idleT = 0; TL.blinkT = 1.5; TL.blink = 0; TL.squint = 0; TL.jawT = 0; TL.score = 0; TL.balls = 0; TL.t = 0; TL.camYaw = TL.stage === 'flat' ? Math.PI : 0; TL.camOff = 0; TL.camPitch = 0; TL.cp = null; TL.won = false;
    TL.animal.visible = true; TL.animal.scale.setScalar(.05); TL.on = true; TL.air = true; C.snowAmount = st === 'flat' ? 0 : 1;
    for(const n of ['sprung', 'fauchen', 'putzen', 'sitzen', 'strecken', 'miau']) TL.A[n] && TL.A[n].stop();
    oneShot('sprung', .3, 1.0); C.sfx.noise(.25, .25, 1200);
    if(st === 'flat'){ C.camera.position.set(0, 1.2, .8); C.camera.lookAt(0, .7, -3); }
    hud(); controls(true);
    C.hint(opt.hint || 'Joystick: laufen (weiter drücken = schneller) · ⤴ springen · Ringe passieren und das Wollknäuel fangen!', 6000);
  }
  function stopTL(){ if(!TL.on) return; TL.on = false; controls(false); W.parent && W.parent.remove(W); C.snowAmount = 1;
    if(TL.stage === 'flat'){ C.root.visible = true; const c = TL.cam0; C.camera.position.copy(c.p); C.camera.quaternion.copy(c.q); C.camera.fov = c.fov; C.camera.updateProjectionMatrix(); C.scene.background = c.bg; dispatchEvent(new Event('resize')); }
    else (TL.hidden || []).forEach(o => o.visible = true); C.sfx.purr(0); }

  /* ---------------- Animation ---------------- */
  function oneShot(name, from = 0, ts = 1, fade = .12){ const a = TL.A[name]; if(!a) return; if(TL.shot && TL.shot.a !== a) TL.shot.a.fadeOut(fade);
    a.reset(); a.enabled = true; a.setEffectiveTimeScale(ts); a.time = from*a.getClip().duration; a.setEffectiveWeight(1); a.fadeIn(fade); a.play(); TL.shot = { a, name, t: 0, len: (a.getClip().duration*(1 - from))/ts }; }
  function endShot(f = .25){ if(!TL.shot) return; TL.shot.a.fadeOut(f); TL.shot = null; }
  // Gangarten nach Bewegungsstudien: Geschwindigkeit je Gang (in Tierlängen/s) aus Schrittlänge und Takt der Blender-Zyklen → Pfoten rutschen nicht
  const GV0 = opt.gait || { w: .30, t: .96, g: 2.46 }, GV = { w: GV0.w*SZ, t: GV0.t*SZ, g: GV0.g*SZ };
  function locomotion(v, k){ const A = TL.A, cl = (x) => Math.max(0, Math.min(1, x)), g = GV;
    let wi = cl(1 - v/(g.w*.45)), ww = v < g.w ? cl(v/g.w) : cl((g.t - v)/(g.t - g.w)), wt = v < g.t ? cl((v - g.w)/(g.t - g.w)) : cl((g.g - v)/(g.g - g.t)), wg = cl((v - g.t)/(g.g - g.t));
    const s = wi + ww + wt + wg || 1; [wi, ww, wt, wg] = [wi/s, ww/s, wt/s, wg/s];
    A.stehen.setEffectiveWeight(wi*k); A.schritt.setEffectiveWeight(ww*k); A.trab.setEffectiveWeight(wt*k); A.galopp.setEffectiveWeight(wg*k);
    A.schritt.setEffectiveTimeScale(Math.max(.45, Math.min(1.7, v/g.w))); A.trab.setEffectiveTimeScale(Math.max(.6, Math.min(1.5, v/g.t))); A.galopp.setEffectiveTimeScale(Math.max(.75, Math.min(1.25, v/g.g))); }
  // Mimik direkt an den Knochen: Blinzeln, Augen zukneifen, Maul, Kopf schaut zum Ball
  const _q = () => new T.Quaternion();
  function worldRot(bone, axis, ang){ if(!bone || !ang) return; const pq = bone.parent.getWorldQuaternion(_q()), r = _q().setFromAxisAngle(axis, ang); bone.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)); }
  function face(dt){
    TL.blinkT -= dt; if(TL.blinkT < 0){ TL.blink = .16; TL.blinkT = 2 + Math.random()*3.5; } TL.blink = Math.max(0, TL.blink - dt);
    const close = Math.max(TL.blink > 0 ? Math.sin((1 - TL.blink/.16)*Math.PI) : 0, TL.squint > 0 ? .55 : 0); TL.squint = Math.max(0, TL.squint - dt);
    for(const e of TL.eyes){ e.scale.x *= 1 - close*.75; e.scale.z *= 1 - close*.82; }   // Grundwert wird vor jedem Bild zurückgesetzt (s. updateTL)
    TL.model.updateMatrixWorld(true);
    const ax = new T.Vector3(1, 0, 0).applyQuaternion(TL.animal.getWorldQuaternion(_q())), up = new T.Vector3(0, 1, 0).applyQuaternion(TL.animal.getWorldQuaternion(_q()));
    // Kopf zum Wollknäuel drehen
    // Kopf schaut dorthin, wo das Tier hinläuft (in Kurven etwas voraus); nur im Stehen schaut es dem Wollknäuel nach
    const d = TL.ball.p.clone().sub(TL.pos); const rel = Math.atan2(d.x, d.z) - TL.yaw; let a = Math.atan2(Math.sin(rel), Math.cos(rel));
    const moving = TL.speed > .12 || TL.air, near = !moving && d.length() < 4 && Math.abs(a) < 1.5 && !TL.shot;
    let cr = (TL.camDirYaw ?? TL.yaw) - TL.yaw; cr = Math.atan2(Math.sin(cr), Math.cos(cr)); const camLook = !moving && TL.stage === 'flat' && Math.abs(TL.camOff || 0) > .3 && Math.abs(cr) < 1.9;
    const want = moving ? Math.max(-.5, Math.min(.5, (TL.turnErr || 0)*.6)) : camLook ? Math.max(-.7, Math.min(.7, cr)) : near ? Math.max(-.6, Math.min(.6, a)) : 0;
    TL.look = (TL.look || 0) + (want - (TL.look || 0))*Math.min(1, dt*(moving ? 8 : 4));
    worldRot(TL.neck, up, TL.look*.45); TL.model.updateMatrixWorld(true); worldRot(TL.head, up, TL.look*.55);
    if(TL.jawT > 0 && TL.A.miau){ TL.jawT = 0; if(TL.speed < .3*SZ && !TL.air && !TL.shot) oneShot('miau', 0, 1.15); }   // echtes Maul: Miauen als Bewegung statt Kiefer-Drehung
    if(TL.jawT > 0){ TL.jawT -= dt; TL.model.updateMatrixWorld(true); worldRot(TL.jaw, ax, Math.sin(Math.min(1, (.6 - TL.jawT)/.6)*Math.PI)*.42); }   // nur noch für alte Modelle ohne Miau-Bewegung
  }
  function gesture(){ const list = opt.gestures || ['miau', 'fauchen', 'putzen', 'strecken', 'sitzen']; TL.gi = ((TL.gi ?? -1) + 1) % list.length; const g = list[TL.gi];
    if(g === 'miau'){ if(TL.A.miau && TL.speed < .3*SZ && !TL.air) oneShot('miau', 0, 1); else TL.jawT = .6; opt.voice ? opt.voice(C, 'ruf') : C.sfx.meow(1 + Math.random()*.15); return; }
    if(g === 'fauchen'){ oneShot('fauchen', 0, 1.1); opt.voice ? opt.voice(C, 'fauch') : C.sfx.noise(.7, .35, 2500); return; }
    oneShot(g, 0, 1); if(g === 'sitzen' || g === 'putzen') { TL.squint = 2.5; } }

  /* ---------------- Spielschleife ---------------- */
  function updateTL(dt, t, live){
    if(!TL.loaded || !TL.on) return; TL.t += live ? dt : 0;
    if(TL.stage === 'ar' && TL.LV && C.level) C.level(TL.LV, dt);   // Tisch/Boden waagrecht (Lagesensor)
    const st = TL.stage; let s = live && TL.intro >= 1 && TL.grow >= 1 ? stick() : { x: 0, y: 0, l: 0 };
    // Intro: Tier springt aus der Karte
    if(TL.intro < 1){ TL.intro = Math.min(1, TL.intro + dt/1.1); const k = TL.intro, e = 1 - Math.pow(1 - k, 3);
      TL.pos.lerpVectors(TL.introFrom, TL.introTo, e); TL.pos.y = TL.introFrom.y*(1 - k) + Math.sin(k*Math.PI)*.55*Math.sqrt(SZ); TL.animal.scale.setScalar(.05 + .95*Math.min(1, k*1.6));
      if(k >= 1){ TL.pos.y = 0; C.sfx.noise(.15, .2, 600); opt.voice ? opt.voice(C, 'ruf') : C.sfx.meow(1.05); TL.jawT = .6; if(TL.grow < 1){ TL.rings.forEach(r => r.g.visible = false); TL.ball.m.visible = TL.ball.tail.visible = TL.ballShadow.visible = false; } } }
    else if(TL.grow < 1) growAR(dt);
    // Richtung relativ zur Kamera
    const cam = C.camera; const cp = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), cf = new T.Vector3(0, 0, -1).transformDirection(cam.matrixWorld);
    const a0 = W.worldToLocal(cp.clone()), a1 = W.worldToLocal(cp.clone().add(cf)); let cfx = a1.x - a0.x, cfz = a1.z - a0.z; const cfl = Math.hypot(cfx, cfz) || 1; cfx /= cfl; cfz /= cfl; TL.camDirYaw = Math.atan2(cfx, cfz);
    const dx = cfx*s.y - cfz*s.x, dz = cfz*s.y + cfx*s.x;
    const vmax = GV.g*1.05, want = s.l*vmax;
    TL.turnErr = 0;
    if(s.l > .08){ TL.idleT = 0; let dy = Math.atan2(dx, dz) - TL.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); TL.turnErr = dy; TL.yaw += Math.max(-1, Math.min(1, dy))*Math.min(1, dt*7)*(TL.air ? .4 : 1);
      if(TL.shot && TL.shot.name !== 'sprung') endShot(.2); }
    else TL.idleT += dt;
    TL.speed += (want*(s.l > .08 ? Math.max(.2, Math.cos(Math.min(1.5, Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - TL.yaw), Math.cos(Math.atan2(dx, dz) - TL.yaw)))))) : 0) - TL.speed)*Math.min(1, dt*(TL.air ? .5 : 4));
    // Springen
    if(TL.wantJump && !TL.air && TL.intro >= 1 && TL.grow >= 1 && live){ TL.air = true; TL.vy = 5.2*Math.sqrt(SZ); oneShot('sprung', .3, 1.05, .08); C.sfx.noise(.18, .18, 900); TL.idleT = 0; }
    TL.wantJump = false; if(TL.wantFace && live && TL.intro >= 1){ gesture(); TL.idleT = 0; } TL.wantFace = false;
    if(TL.intro >= 1 && TL.grow >= 1){
      const sp = TL.speed; TL.pos.x += Math.sin(TL.yaw)*sp*dt; TL.pos.z += Math.cos(TL.yaw)*sp*dt;
      collide(TL.pos, .28*SZ, TL.pos.y);
      const gh = groundAt(TL.pos.x, TL.pos.z, TL.pos.y);
      if(TL.air){ TL.vy -= 14*dt; TL.pos.y += TL.vy*dt; if(TL.pos.y <= gh && TL.vy < 0){ TL.pos.y = gh; TL.air = false; TL.vy = 0; C.sfx.noise(.12, .15, 500); } }
      else { if(TL.pos.y > gh + .03){ TL.air = true; TL.vy = 0; } else TL.pos.y = gh; }
    }
    // Leerlauf: putzt sich, streckt sich oder setzt sich
    if(TL.idleT > 7 && !TL.shot && !TL.air){ TL.idleT = 0; const g = ['putzen', 'strecken', 'sitzen'][Math.floor(Math.random()*3)]; oneShot(g, 0, 1); if(g !== 'strecken') TL.squint = 2; if(g === 'sitzen' && !opt.voice) C.sfx.purr(.25); }
    if(TL.shot){ TL.shot.t += dt; if(TL.shot.name === 'sprung' && !TL.air && TL.shot.t > .25) endShot(.18); else if(TL.shot.name !== 'sitzen' && TL.shot.t > TL.shot.len + .05) endShot(.3); if(TL.shot && TL.shot.name !== 'sitzen' && TL.shot.name !== 'putzen') {} }
    if(!TL.shot || TL.shot.name !== 'sitzen') C.sfx.purr(TL.squint > 0 && !opt.voice ? .3 : 0);
    const shotW = TL.shot ? TL.shot.a.getEffectiveWeight() : 0;
    locomotion(TL.air ? Math.min(TL.speed, 1.4*SZ) : TL.speed, Math.max(0, 1 - shotW));
    for(const r of TL.rest){ r.b.quaternion.copy(r.q); r.b.scale.copy(r.s); }   // Mimik-Knochen erst auf Ruhe, dann Animation drüber
    TL.mixer.update(dt);
    TL.animal.position.copy(TL.pos); TL.animal.rotation.set(0, TL.yaw, 0);
    // leichte Schräglage in Kurven
    face(dt);
    TL.shadow.position.set(TL.pos.x, groundAt(TL.pos.x, TL.pos.z, TL.pos.y) + .006, TL.pos.z); TL.shadow.rotation.y = TL.yaw; const hs = Math.max(.4, 1 - (TL.pos.y - groundAt(TL.pos.x, TL.pos.z, TL.pos.y))*.5); TL.shadow.scale.setScalar(hs*SZ); TL.shadow.material.opacity = hs;
    ball(dt, live); rings(dt, t, live); fx(dt);
    if(st === 'flat') { follow(dt); TL.lights.forEach(l => l.material.opacity = .55 + .45*Math.sin(t*2.3 + l.userData.ph)); TL.star.rotation.y += dt*.6; TL.treeLight.intensity = 5.5 + Math.sin(t*3)*.6; }
    if(live) hud();
    if(live && !TL.won && TL.rings.every(r => r.done) && TL.balls >= (opt.ballGoal || 5)) win();
  }
  // AR: nach dem Sprung aus der Karte läuft das Tier vom Handy weg in den Raum und wächst dabei auf echte Größe (Katze ≈ 40 cm, Tiger 2,6×),
  // am Ziel dreht es sich zu dir um. Danach liegt die Spielwelt (Ringe, Ball) um diesen Punkt.
  function growAR(dt){
    if(!TL.g0){ if(C.level) C.level(TL.LV); C.root.updateMatrixWorld(true); const P = W.parent;
      const A0 = P.worldToLocal(W.localToWorld(TL.pos.clone())), cam = P.worldToLocal(C.camera.getWorldPosition(new T.Vector3()));
      let vx = A0.x - cam.x, vy = A0.y - cam.y; const l = Math.hypot(vx, vy); if(l < .3){ vx = 0; vy = 1; } else { vx /= l; vy /= l; }
      const um = C.upm ? C.upm(P) : 1/.115, lenR = (opt.arLen || 3.6)*.115*um*(opt.arSize || SZ), D = Math.max(l, .8*um + 1.2*lenR);   // in Metern (Handyhöhe als Maß), nicht in Kartenbreiten
      const A1 = new T.Vector3(cam.x + vx*D, cam.y + vy*D, 0); A0.z = 0;
      const dl = new T.Vector3(vx, vy, 0).applyQuaternion(W.quaternion.clone().invert()), away = Math.atan2(dl.x, dl.z);
      TL.g0 = { A0, A1, u0: W.scale.x, u1: lenR/SZ, away, dist: A0.distanceTo(A1) }; TL.yaw0 = TL.yaw; }
    const g = TL.g0, dur = 2.2; TL.grow = Math.min(1, TL.grow + dt/dur); const k = TL.grow, e = k*k*(3 - 2*k), u = g.u0 + (g.u1 - g.u0)*e;
    W.scale.setScalar(u); W.position.copy(g.A0).lerp(g.A1, e); TL.pos.set(0, 0, 0); TL.air = false;
    const turn = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))*f;
    TL.yaw = k < .15 ? turn(TL.yaw0, g.away, k/.15) : k < .8 ? g.away : turn(g.away, g.away + Math.PI, (k - .8)/.2);
    TL.speed = Math.min(GV.g*1.2, g.dist*6*k*(1 - k)/dur/u)*(k < .8 ? 1 : 0);
    if(k >= 1){ TL.speed = 0; TL.yaw = g.away + Math.PI; W.position.copy(g.A1); W.scale.setScalar(g.u1);
      TL.rings.forEach((r, i) => { if(r.done) return; const bb = g.away + (i/7 - .5)*3.6, d = i%2 ? 2.7 : 1.7, a = Math.atan2(Math.cos(bb), Math.sin(bb));   // Fächer hinter dem Tier (vom Handy weg), nie direkt vor der Kamera
        r.g.position.set(Math.cos(a)*d, Math.min(r.base.y*SZ, 3.85 - .55*SZ), Math.sin(a)*d); r.g.rotation.y = -a; r.g.visible = true; r.side = 0; });
      TL.ball.p.set(Math.sin(g.away + .9)*2, .15, Math.cos(g.away + .9)*2); TL.ball.m.visible = TL.ball.tail.visible = TL.ballShadow.visible = true; TL.jawT = .6; opt.voice ? opt.voice(C, 'ruf') : C.sfx.meow(1); } }
  function groundAt(x, z, y){ let g = 0; if(TL.stage === 'flat') for(const o of TL.obs){ if(o.round || o.h > 5) continue; if(x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && y >= o.h - .12) g = Math.max(g, o.h); } return g; }
  function collide(p, r, y){
    if(TL.stage === 'flat'){ const b = TL.bounds; p.x = Math.max(b.x0 + r, Math.min(b.x1 - r, p.x)); p.z = Math.max(b.z0 + r, Math.min(b.z1 - r, p.z));
      for(const o of TL.obs){ if(y >= o.h - .12) continue; if(o.round){ const cx = (o.x0 + o.x1)/2, cz = (o.z0 + o.z1)/2, R = (o.x1 - o.x0)/2*.55 + r, d = Math.hypot(p.x - cx, p.z - cz); if(d < R){ p.x = cx + (p.x - cx)/d*R; p.z = cz + (p.z - cz)/d*R; } continue; }
        const cx = Math.max(o.x0, Math.min(o.x1, p.x)), cz = Math.max(o.z0, Math.min(o.z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if(d < r){ if(d > 1e-4){ p.x = cx + dx/d*r; p.z = cz + dz/d*r; } else { const m = [p.x - o.x0, o.x1 - p.x, p.z - o.z0, o.z1 - p.z], i = m.indexOf(Math.min(...m)); if(i === 0) p.x = o.x0 - r; if(i === 1) p.x = o.x1 + r; if(i === 2) p.z = o.z0 - r; if(i === 3) p.z = o.z1 + r; } } } }
    else { const d = Math.hypot(p.x, p.z), R = TL.R; if(d > R){ p.x *= R/d; p.z *= R/d; } }
  }
  function follow(dt){ const cam = C.camera; if(TL.camFix){ cam.position.copy(TL.camFix.p); cam.lookAt(TL.camFix.l); return; }
    // eigene Kameraposition merken (ein Größenwechsel des Fensters setzt die Kamera sonst zurück)
    if(!TL.cp || TL.intro < .05) TL.cp = new T.Vector3(0, 1.25*CS, -1.75 + .6*(CS - 1));
    if(TL.intro < 1){ const k = TL.intro; TL.cp.lerp(new T.Vector3(0, 1.25*CS, -1.75 + .6*(CS - 1)), Math.min(1, dt*2)); cam.position.copy(TL.cp); cam.lookAt(TL.pos.x, .55*CS, TL.pos.z - .4*(1 - k)); return; }
    let d = TL.yaw - TL.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); TL.camYaw += d*Math.min(1, dt*(TL.speed > .3 ? 1.6 : 0));
    // Kamera-Joystick: rundherum umschauen (links/rechts) und höher/tiefer; beim Laufen kehrt die Kamera langsam hinter das Tier zurück
    TL.camOff = (TL.camOff || 0) + CJ.x*2.4*dt; TL.camPitch = Math.max(-.3, Math.min(.7, (TL.camPitch || 0) + CJ.y*1.3*dt)); CJ.t += dt;
    if(CJ.id === null && TL.speed > .3 && CJ.t > 1.2){ TL.camOff *= Math.max(0, 1 - dt*1.2); TL.camPitch *= Math.max(0, 1 - dt*1.2); }
    const yc = TL.camYaw + TL.camOff, dist = 2.35*CS*Math.cos(TL.camPitch*.8);
    const tgt = new T.Vector3(TL.pos.x, TL.pos.y*.6 + .4*CS, TL.pos.z); const want = new T.Vector3(tgt.x - Math.sin(yc)*dist, 1.2*CS + TL.pos.y*.4 + TL.camPitch*2.0*CS, tgt.z - Math.cos(yc)*dist);
    want.x = Math.max(-5.7, Math.min(5.7, want.x)); want.z = Math.max(-5.7, Math.min(5.7, want.z)); TL.cp.lerp(want, Math.min(1, dt*4)); cam.position.copy(TL.cp); cam.lookAt(tgt); }
  function ball(dt, live){ const b = TL.ball; b.cool -= dt;
    const d = new T.Vector3(b.p.x - TL.pos.x, 0, b.p.z - TL.pos.z), dl = d.length();
    // flüchtet langsam, wenn das Tier kommt
    if(live && TL.intro >= 1 && dl < 2.4 && dl > .01){ const f = (2.4 - dl)*1.1*dt; b.v.x += d.x/dl*f; b.v.z += d.z/dl*f; }
    if(live && dl < .5*SZ && TL.pos.y < .5*SZ && b.cool <= 0 && TL.intro >= 1){ b.cool = 1.1; TL.balls++; TL.score += 50; const kx = d.x/(dl || 1), kz = d.z/(dl || 1); b.v.set(kx*3.2 + Math.sin(TL.yaw)*TL.speed*.6, 0, kz*3.2 + Math.cos(TL.yaw)*TL.speed*.6);
      C.sfx.catch(); TL.squint = 1.2; TL.jawT = .6; opt.voice ? opt.voice(C, 'freu') : C.sfx.meow(1.2); C.toast(`${opt.ballName || 'Wollknäuel'}! ${TL.balls}/${opt.ballGoal || 5}`, 800); burst(b.p, 0xffe9a0, 14); }
    b.v.multiplyScalar(Math.max(0, 1 - dt*1.1)); const sp = Math.hypot(b.v.x, b.v.z); if(sp > 3.5){ b.v.x *= 3.5/sp; b.v.z *= 3.5/sp; }
    b.p.x += b.v.x*dt; b.p.z += b.v.z*dt; const q = b.p.clone(); collide(q, .15*SZB, 0); if(q.x !== b.p.x) b.v.x *= -.7; if(q.z !== b.p.z) b.v.z *= -.7; b.p.copy(q); b.p.y = .15*SZB;
    b.m.position.copy(b.p); if(sp > .01){ const ax = new T.Vector3(b.v.z, 0, -b.v.x).normalize(); b.m.rotateOnWorldAxis(ax, sp*dt/(.15*SZB)); }
    b.tail.position.copy(b.p); b.tail.rotation.y = Math.atan2(-b.v.x, -b.v.z) - .4; TL.ballShadow.position.set(b.p.x, .005, b.p.z); }
  function rings(dt, t, live){ const c = new T.Vector3(TL.pos.x, TL.pos.y + TL.height*.55, TL.pos.z);
    for(const r of TL.rings){ const g = r.g; if(r.done){ if(r.pop < 1){ r.pop = Math.min(1, r.pop + dt*2.2); g.scale.setScalar(SZ*(1 + r.pop*.6)); g.children.forEach(o => { if(o.material) { o.material.transparent = true; o.material.opacity = 1 - r.pop; } }); if(r.pop >= 1) g.visible = false; } continue; }
      g.children.forEach(o => { if(o.isSprite) o.material.opacity = .5 + .5*Math.sin(t*4 + o.userData.ph); });
      const loc = g.worldToLocal(W.localToWorld(c.clone())); const side = Math.sign(loc.z) || 1;
      if(live && r.side && side !== r.side && Math.hypot(loc.x, loc.y) < .44 && Math.abs(loc.z) < .6){ r.done = true; TL.score += 100; C.sfx.bell(880, .12); C.sfx.bell(1320, .1, .1); C.sfx.bell(1760, .08, .2); burst(g.position, 0xffd35a, 26);
        const left = TL.rings.filter(x => !x.done).length; C.toast(left ? `Ring! Noch ${left}` : 'Alle Ringe!', 800); }
      r.side = Math.hypot(loc.x, loc.y) < .9 ? side : 0; } }
  function burst(p, col, n){ for(let i = 0; i < n; i++){ const s = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.position.copy(p); s.scale.setScalar(.12);
      W.add(s); TL.fx.push({ m: s, v: new T.Vector3(Math.random() - .5, Math.random()*.8 + .2, Math.random() - .5).multiplyScalar(2.4), life: .9 }); } }
  function fx(dt){ TL.fx = TL.fx.filter(f => { f.life -= dt; f.v.y -= 3*dt; f.m.position.addScaledVector(f.v, dt); f.m.material.opacity = Math.max(0, f.life); if(f.life <= 0){ W.remove(f.m); return false; } return true; }); }
  function hud(){ const n = TL.rings.filter(r => r.done).length; C.hud(`⭕ <b>${n}</b>/8 &nbsp; ${opt.ballIcon || '🧶'} <b>${Math.min(TL.balls, opt.ballGoal || 5)}</b>/${opt.ballGoal || 5}`, `⏱ <b>${Math.floor(TL.t)}</b> s`); }
  function win(){ TL.won = true; const pts = Math.max(100, 3000 - Math.round(TL.t*12)); const best = C.best('tierlauf', pts); C.sfx.win(); TL.squint = 4; oneShot('sitzen', 0, 1); if(!opt.voice) C.sfx.purr(.5); else opt.voice(C, 'freu');
    for(let i = 0; i < 4; i++) burst(TL.pos.clone().add(new T.Vector3(0, .8, 0)), [0xffd35a, 0xff6080, 0x8ad0ff, 0xffffff][i], 18);
    controls(false); C.end(opt.winEmoji || '🏆', opt.winTitle || 'Geschafft!', `Alle 8 Ringe und ${opt.ballGoal || 5}× ${opt.ballName || 'Wollknäuel'} in <b>${Math.round(TL.t)}</b> s<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${best}</b><br><br>${opt.winText || ''}`); }
  TL.controls = controls;
  return game;
}

/* ---------- Android: Raum-Modus (WebXR) – Tier läuft in echter Größe über den Fußboden ---------- */
export function addRaumModus(ctx, label){
  if(!(navigator.xr && navigator.xr.isSessionSupported)) return;
  navigator.xr.isSessionSupported('immersive-ar').then(ok => { if(!ok) return;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = label; b.onclick = () => { ctx.sfx.audio(); start().catch(e => { console.error(e); ctx.toast('Raum-Modus geht hier nicht', 2000); }); };
    document.getElementById('bFlat').before(b); }).catch(() => {});
  async function start(){ await ctx.custom(async (c) => { const THREE = c.THREE;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.getElementById('ar').style.display = 'block'; document.getElementById('ar').appendChild(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, .01, 60);
    scene.add(new THREE.HemisphereLight(0xfff1d6, 0x404040, 1.2)); const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(1, 3, 2); scene.add(sun);
    const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: document.body } });
    renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(session);
    const ref = await session.requestReferenceSpace('local'), view = await session.requestReferenceSpace('viewer'), hit = await session.requestHitTestSource({ space: view });
    const ret = new THREE.Mesh(new THREE.RingGeometry(.08, .1, 40).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({ color: 0xffd166 })); ret.matrixAutoUpdate = false; ret.visible = false; scene.add(ret);
    let placed = false; c.xrRoom = true; c.hint('Richte das Handy auf den Fußboden und tippe auf den Bildschirm', 0);
    const tick = (t, f) => { if(placed) return; if(f){ const r = f.getHitTestResults(hit); if(r.length){ ret.visible = true; ret.matrix.fromArray(r[0].getPose(ref).transform.matrix); } } session.requestAnimationFrame(tick); }; session.requestAnimationFrame(tick);
    session.addEventListener('select', () => { if(placed || !ret.visible) return; placed = true; ret.visible = false; const m = new THREE.Matrix4().copy(ret.matrix);
      const sc = .0957; m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)).multiply(new THREE.Matrix4().makeScale(sc, sc, sc)); c.root.matrix.copy(m); c.root.visible = true; c.hint(''); c.play('tierlauf'); });
    session.addEventListener('end', () => location.reload());
    return { renderer, scene, camera, input: document.body }; }); }
}
