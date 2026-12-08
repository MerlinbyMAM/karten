/* =====================================================================
   MAM Familienkarten – 3D-Engine (AR auf der Karte + 3D-Ansicht ohne Kamera)
   ---------------------------------------------------------------------
   Kartenkoordinaten im 3D-Raum: Breite 1, Höhe = ASP (1.5), Mitte = (0,0),
   y nach oben, z zeigt aus der Karte heraus zum Betrachter.
   px(x,y) wandelt Bildpixel (Kartenbild IW×IH) in diese Koordinaten.
   Ein Spiel liefert: { init(ctx), start(mode, ctx), update(dt, t, ctx),
                         down(p, ctx), move(p, ctx), up(p, ctx) }
   p = { x, y } in Kartenkoordinaten (Schnitt mit der Kartenebene) + ray.
   TON: genau EIN AudioContext, beim ersten Tippen angelegt.
   ===================================================================== */
const $ = id => document.getElementById(id);
if(new URLSearchParams(location.search).has('raf')) window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);   // nur zum Testen im versteckten Fenster

// iPhone/iPad: Doppeltipp- und Zwei-Finger-Zoom im Spiel verhindern (Safari ignoriert user-scalable=no)
(function noZoom(){
  let last = 0;
  const inUI = el => el && el.closest && el.closest('.btn,.mode,.mbtn,#topBtns button,a,input,select,textarea');
  document.addEventListener('touchend', e => { const now = Date.now(); if(now - last < 380 && !inUI(e.target)) e.preventDefault(); last = now; }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  for(const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if(e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // falls doch gezoomt wurde: Zoom sofort zurücksetzen
  const meta = document.querySelector('meta[name=viewport]');
  const reset = () => { if(!meta) return; const c = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'; meta.setAttribute('content', c + ',minimum-scale=1'); setTimeout(() => meta.setAttribute('content', c), 60); };
  if(window.visualViewport) visualViewport.addEventListener('resize', () => { if(visualViewport.scale > 1.01) reset(); });
  const st = document.createElement('style'); st.textContent = 'button,.btn,.mode,#tlJoy,#tlCam,.tlBtn,.stk{touch-action:manipulation;-webkit-tap-highlight-color:transparent}#tlJoy,#tlCam,.tlBtn,.stk{touch-action:none}'; document.head.appendChild(st);
})();
export function startFamily(cfg){
  const IW = cfg.iw || 1152, IH = cfg.ih || 1728, ASP = IH / IW;
  const px = (x, y) => ({ x: x / IW - .5, y: ASP / 2 - y / IW });
  const css = document.createElement('style');
  css.textContent = `
  html,body{margin:0;height:100%;height:100dvh;background:${cfg.bg || '#0b1626'};color:#fff;font-family:Georgia,'Times New Roman',serif;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
  #view,#ar{position:fixed;left:0;top:0;width:100vw;height:100dvh}#ar{display:none}
  #view canvas,#ar canvas{touch-action:none}
  .ov{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:22px;box-sizing:border-box;z-index:10;text-align:center;
      background:radial-gradient(circle at 50% 30%,${cfg.ovA || 'rgba(70,28,30,.93)'},${cfg.ovB || 'rgba(8,12,22,.97)'});overflow:auto}
  .ov h1{margin:0;font-size:clamp(30px,9vw,46px);color:${cfg.accent || '#f3c98b'};font-style:italic;text-shadow:0 3px 10px #000}
  .ov p{margin:0;max-width:440px;line-height:1.4;opacity:.92}
  .btn{font:inherit;font-size:1.1em;padding:13px 26px;border-radius:30px;border:2px solid ${cfg.accent || '#f3c98b'};background:${cfg.button || '#a3263a'};color:#fff;box-shadow:0 4px 14px #0009;min-width:min(300px,80vw)}
  .btn.alt{background:transparent}
  .modes{display:grid;gap:10px;width:min(420px,92vw)}
  .mode{font:inherit;border:0;border-radius:18px;padding:12px 14px;background:#fff8ef;color:#2a1810;text-align:left;box-shadow:0 4px 0 #0006}
  .mode b{display:block;font-size:1.15em}.mode span{font-size:.85em;opacity:.8}.mode i{font-style:normal;font-size:1.7em;float:right}
  #hud{position:fixed;left:0;right:0;top:calc(10px + env(safe-area-inset-top));display:none;justify-content:space-between;align-items:center;padding:0 14px;z-index:6;font-size:1.25em;text-shadow:0 2px 6px #000;pointer-events:none}
  #hud b{color:${cfg.accent || '#f3c98b'}}
  #topBtns{position:fixed;right:10px;bottom:calc(14px + env(safe-area-inset-bottom));display:none;gap:8px;z-index:7}
  #topBtns button{width:46px;height:46px;border-radius:50%;border:0;background:#0009;color:#fff;font-size:20px}
  #toast{position:fixed;left:50%;top:22%;transform:translate(-50%,-50%) scale(.6);opacity:0;z-index:8;font-size:clamp(26px,8vw,40px);color:${cfg.accent || '#f3c98b'};font-style:italic;text-shadow:0 3px 10px #000;transition:all .35s;pointer-events:none;white-space:nowrap}
  #hint{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));text-align:center;z-index:6;background:#000a;padding:10px 12px;border-radius:14px;display:none;pointer-events:none}
  .bar{width:240px;height:10px;background:#fff3;border-radius:5px;overflow:hidden}.bar div{height:100%;width:0;background:${cfg.accent || '#f3c98b'}}
  `;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', `
  <div id="view"></div><div id="ar"></div>
  <div id="hud"><div id="hudL"></div><div id="hudR"></div></div>
  <div id="topBtns"><button id="bMusic">🎵</button><button id="bMenu">☰</button></div>
  <div id="toast"></div><div id="hint"></div>
  <div class="ov" id="start" style="display:flex"><div style="font-size:3em">${cfg.emoji || '🎄'}</div><h1>${cfg.title}</h1><p>${cfg.sub || ''}</p>
    <button class="btn" id="bAR">📷 Karte zum Leben erwecken</button><button class="btn alt" id="bFlat">Ohne Kamera spielen</button>
    <p style="font-size:.85em;opacity:.75">Für die Kamera: Karte flach hinlegen, gut beleuchten und das Handy darüber halten.</p></div>
  <div class="ov" id="load"><p id="loadT">Lade die Karte …</p><div class="bar"><div id="loadB"></div></div></div>
  <div class="ov" id="menu"><h1 style="font-size:2em">${cfg.title}</h1><div class="modes" id="modes"></div></div>
  <div class="ov" id="res"><div id="resE" style="font-size:3em"></div><h1 id="resT"></h1><p id="resP"></p><button class="btn" id="bAgain">Nochmal</button><button class="btn alt" id="bBack">Andere Spiele</button></div>
  `);
  const ctx = { cfg, px, IW, IH, ASP, $, mode: null, running: false, ar: false };
  /* ---------- Ton ---------- */
  let AC = null, master = null, musicOn = true, musicT = 0, musicI = 0;
  const audio = () => { if(!AC){ AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination); } if(AC.state !== 'running') AC.resume(); return AC; };
  const tone = (f, d = .15, type = 'sine', v = .2, when = 0, slide = 0) => { if(!AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .05); };
  const noise = (d = .3, v = .3, hp = 2000, when = 0) => { if(!AC) return; const t = AC.currentTime + when, n = AC.createBufferSource(), b = AC.createBuffer(1, Math.ceil(AC.sampleRate * d), AC.sampleRate), a = b.getChannelData(0);
    for(let i = 0; i < a.length; i++) a[i] = (Math.random()*2 - 1) * Math.pow(1 - i/a.length, 2.5); n.buffer = b; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = AC.createGain(); g.gain.value = v; n.connect(f); f.connect(g); g.connect(master); n.start(t); };
  const bell = (f, v = .12, when = 0) => { tone(f, 1.2, 'sine', v, when); tone(f*2.01, .6, 'sine', v*.35, when); tone(f*3.02, .3, 'sine', v*.15, when); };
  ctx.sfx = { audio, tone, noise, bell,
    glass(){ noise(.45, .35, 3500); for(let i = 0; i < 6; i++) tone(2400 + Math.random()*3000, .12, 'triangle', .05, Math.random()*.25); },
    catch(){ bell(1318, .1); bell(1760, .08, .08); },
    win(){ [523, 659, 784, 1046].forEach((f, i) => bell(f, .12, i*.12)); },
    meow(p = 1){ if(!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(520*p, t); o.frequency.linearRampToValueAtTime(820*p, t + .18); o.frequency.linearRampToValueAtTime(480*p, t + .55);
      f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1700, t + .2); f.frequency.linearRampToValueAtTime(800, t + .55);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .05); g.gain.linearRampToValueAtTime(.15, t + .4); g.gain.linearRampToValueAtTime(0, t + .6);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + .65); },
    purr(level){ if(!AC) return; if(!this._p){ const n = AC.createBufferSource(), b = AC.createBuffer(1, AC.sampleRate*2, AC.sampleRate), a = b.getChannelData(0);
        for(let i = 0; i < a.length; i++) a[i] = (Math.random()*2 - 1); n.buffer = b; n.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
        const am = AC.createGain(); am.gain.value = 0; const lfo = AC.createOscillator(); lfo.frequency.value = 24; const lg = AC.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(am.gain);
        const g = AC.createGain(); g.gain.value = 0; n.connect(lp); lp.connect(am); am.connect(g); g.connect(master); n.start(); lfo.start(); this._p = g; }
      this._p.gain.setTargetAtTime(Math.min(1.4, level)*.9, AC.currentTime, .15); } };
  // Spieluhr-Melodie (gemeinfrei) leise im Hintergrund
  const MEL = cfg.melody || [];
  function musicTick(t){ if(!AC || !musicOn || !MEL.length || !ctx.running) return; if(t < musicT) return; const [f, d] = MEL[musicI % MEL.length]; if(f) bell(f, .045); musicT = t + d * (cfg.tempo || .42); musicI++; }
  $('bMusic').onclick = () => { musicOn = !musicOn; $('bMusic').style.opacity = musicOn ? 1 : .45; };
  /* ---------- HUD ---------- */
  ctx.hud = (l, r) => { $('hudL').innerHTML = l || ''; $('hudR').innerHTML = r || ''; };
  let toastT = null; ctx.toast = (s, ms = 900) => { const e = $('toast'); e.textContent = s; e.style.opacity = 1; e.style.transform = 'translate(-50%,-50%) scale(1)'; clearTimeout(toastT); toastT = setTimeout(() => { e.style.opacity = 0; e.style.transform = 'translate(-50%,-50%) scale(.6)'; }, ms); };
  ctx.hint = (s, ms = 3500) => { const e = $('hint'); e.textContent = s; e.style.display = s ? 'block' : 'none'; if(s && ms) setTimeout(() => { if(e.textContent === s) e.style.display = 'none'; }, ms); };
  ctx.best = (k, v) => { const key = 'mamfam_' + cfg.id + '_' + k; let b = 0; try{ b = +localStorage.getItem(key) || 0; if(v > b){ localStorage.setItem(key, v); } }catch(e){} return Math.max(b, v || 0); };
  ctx.end = (emoji, title, text) => { ctx.running = false; $('hud').style.display = 'none'; $('resE').textContent = emoji; $('resT').textContent = title; $('resP').innerHTML = text; setTimeout(() => $('res').style.display = 'flex', 900); };
  function showMenu(){ ctx.running = false; $('hud').style.display = 'none'; $('res').style.display = 'none'; $('menu').style.display = 'flex'; }
  function play(id){ audio(); try{ const d = document.documentElement; if(d.requestFullscreen && !document.fullscreenElement && matchMedia('(pointer:coarse)').matches) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }catch(e){} $('menu').style.display = 'none'; $('res').style.display = 'none'; $('hud').style.display = 'flex'; $('topBtns').style.display = 'flex'; ctx.mode = id; ctx.running = true; musicT = 0; cfg.game.start(id, ctx); }
  $('modes').innerHTML = cfg.modes.map(m => `<button class="mode" data-m="${m.id}"><i>${m.icon}</i><b>${m.name}</b><span>${m.desc}</span></button>`).join('');
  $('modes').querySelectorAll('.mode').forEach(b => b.onclick = () => play(b.dataset.m));
  $('bAgain').onclick = () => play(ctx.mode); $('bBack').onclick = showMenu; $('bMenu').onclick = showMenu;
  /* ---------- 3D-Grundlagen ---------- */
  let THREE, renderer, scene, camera, root, cardMesh, plane, ray, clock;
  async function base(container, arMode){
    THREE = await import('three'); ctx.THREE = THREE;
    ray = new THREE.Raycaster(); clock = new THREE.Clock();
    root = new THREE.Group(); ctx.root = root;
    // AR-Maßstab ohne Kartengröße: Handyhöhe über dem Tisch (≈ 42 cm beim Spielen) ist das Metermaß – Kartenformat (13×18, A4 …) egal
    ctx.upm = (grp) => { const g = grp || root; g.updateMatrixWorld(true); const c = g.worldToLocal(ctx.camera.getWorldPosition(new THREE.Vector3())); return Math.max(.6, Math.abs(c.z))/.42; };
    const tl = new THREE.TextureLoader();
    ctx.tex = (src) => { const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    ctx.sprite = (src, w, h, opt = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ctx.tex(src), transparent: true, depthWrite: false, ...opt })); return m; };
    // Licht + Umgebung für glänzende Dinge
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x1a2238, 1.1); root.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2b0, 1.6); sun.position.set(-.5, .8, 1.5); root.add(sun);
    plane = new THREE.Mesh(new THREE.PlaneGeometry(1, ASP), new THREE.MeshBasicMaterial({ visible: false })); root.add(plane);
    if(!arMode){
      cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, ASP), new THREE.MeshBasicMaterial({ map: ctx.tex(cfg.karte || 'karte.jpg') }));
      cardMesh.position.z = -.001; root.add(cardMesh);
    }
    // Schneeflocken vor der Karte
    const N = 220, g = new THREE.BufferGeometry(), P = new Float32Array(N*3), S = [];
    for(let i = 0; i < N; i++){ P[i*3] = Math.random() - .5; P[i*3+1] = (Math.random() - .5)*ASP; P[i*3+2] = Math.random()*.45; S.push(.03 + Math.random()*.06); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const fl = document.createElement('canvas'); fl.width = fl.height = 32; const fc = fl.getContext('2d'); const gr = fc.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); fc.fillStyle = gr; fc.fillRect(0, 0, 32, 32);
    const snow = new THREE.Points(g, new THREE.PointsMaterial({ size: .018, map: new THREE.CanvasTexture(fl), transparent: true, depthWrite: false, opacity: cfg.snow === false ? 0 : .85 }));
    root.add(snow); ctx.snowAmount = 1;
    ctx.glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.25, 'rgba(255,210,120,.6)'); r.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    ctx.step = (dt, t) => { const a = g.attributes.position.array; for(let i = 0; i < N; i++){ a[i*3+1] -= S[i]*dt*ctx.snowAmount; a[i*3] += Math.sin(t*.8 + i)*.0006; if(a[i*3+1] < -ASP/2){ a[i*3+1] = ASP/2; a[i*3] = Math.random() - .5; } } g.attributes.position.needsUpdate = true; };
    ctx.toLocal = (v) => root.worldToLocal(v.clone());
  }
  function pick(e, el){ const r = el.getBoundingClientRect(); const v = new ctx.THREE.Vector2(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
    ray.setFromCamera(v, camera); const h = ray.intersectObject(plane, false)[0]; const loc = h ? root.worldToLocal(h.point.clone()) : null;
    return { x: loc ? loc.x : 0, y: loc ? loc.y : 0, hit: !!h, ray: ray.ray, raycaster: ray, cx: e.clientX, cy: e.clientY }; }
  function bindInput(el){
    el.addEventListener('pointerdown', e => { audio(); if(!ctx.running) return; el.setPointerCapture && el.setPointerCapture(e.pointerId); cfg.game.down && cfg.game.down(pick(e, el), ctx); });
    el.addEventListener('pointermove', e => { if(ctx.running && cfg.game.move) cfg.game.move(pick(e, el), ctx); });
    el.addEventListener('pointerup', e => { if(ctx.running && cfg.game.up) cfg.game.up(pick(e, el), ctx); });
  }
  function loop(){ const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
    if(ctx.mind && camera.far < 2e6){ camera.far = 2e6; camera.updateProjectionMatrix(); }   // MindAR schneidet sonst nach wenigen Metern ab (Flugzeug/Tiere laufen weit in den Raum)
    if(cfg.freeAnchor && ctx.ar){ if(ctx.tracked && ctx.anchor){ root.matrix.copy(ctx.anchor.group.matrix); root.visible = true; } else if(cfg.game.pose){ root.visible = cfg.game.pose(root.matrix, ctx); } root.updateMatrixWorld(true); } ctx.step(dt, t); try{ if(ctx.running){ musicTick(t); cfg.game.update(dt, t, ctx); } else if(cfg.game.idle) cfg.game.idle(dt, t, ctx); }catch(e){ console.error(e); } renderer.render(scene, camera); }
  /* ---------- Ohne Kamera: 3D-Ansicht ---------- */
  let flatOn = false;
  async function flat(){ if(flatOn) return; flatOn = true;   // Doppeltipp auf „Ohne Kamera“ darf keine zweite 3D-Ansicht anlegen
    $('start').style.display = 'none';
    await base(null, false);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    $('view').appendChild(renderer.domElement); scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg || '#0b1626');
    camera = new THREE.PerspectiveCamera(38, 1, .01, 50); scene.add(root); root.rotation.x = cfg.lay ? -Math.PI/2 : -.18;
    const fit = () => { const vv = window.visualViewport, w = Math.round(vv ? vv.width : innerWidth), h = Math.round(vv ? vv.height : innerHeight); window.scrollTo(0, 0); renderer.setSize(w, h); camera.aspect = w/h; const fov = camera.fov*Math.PI/180;
      const dh = (ASP*1.08/2)/Math.tan(fov/2), dw = (1.08/2)/Math.tan(fov/2)/camera.aspect; const d = Math.max(dh, dw); camera.position.set(0, -.05, d); camera.lookAt(0, -.02, 0); camera.updateProjectionMatrix(); };
    fit(); addEventListener('resize', fit);
    // Handy drehen: Safari meldet die neue Größe erst verzögert (Adressleiste) → mehrfach nachmessen
    const refit = () => [60, 250, 600, 1200].forEach(t => setTimeout(fit, t)); addEventListener('orientationchange', refit); if(window.visualViewport) visualViewport.addEventListener('resize', refit); if(cfg.lay){ scene.background = new THREE.Color(cfg.sky || '#0b1626'); ctx.flatFit = fit; } ctx.camera = camera; ctx.scene = scene; ctx.renderer = renderer;
    bindInput(renderer.domElement); await cfg.game.init(ctx); renderer.setAnimationLoop(loop); showMenu();
  }
  /* ---------- AR: Karte erkennen, Spiel liegt direkt darauf ---------- */
  async function ar(){
    $('start').style.display = 'none'; $('load').style.display = 'flex';
    try{
      if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('keine Kamera');
      let url = null; try{ const r = await fetch('targets.mind?v=' + (cfg.v || 1)); if(r.ok) url = URL.createObjectURL(new Blob([await r.arrayBuffer()])); }catch(e){}
      if(!url){ const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('karte')); i.src = cfg.karte || 'karte.jpg'; });
        const lib = await import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js'); const Compiler = lib.Compiler || (window.MINDAR && window.MINDAR.IMAGE.Compiler);
        const c = new Compiler(); await c.compileImageTargets([im], p => $('loadB').style.width = Math.round(p*.8) + '%'); url = URL.createObjectURL(new Blob([await c.exportData()])); }
      $('loadB').style.width = '90%';
      await base(null, true);
      // Lagesensor: ist die Karte aus dem Bild, dreht sich die Welt mit dem Handy weiter (Raum-Modus ohne WebXR, auch iPhone/iPad)
      const ori = { q: null }; ctx.ori = ori;
      addEventListener('deviceorientation', e => { if(e.alpha == null) return; const T3 = THREE, E = new T3.Euler(), q = new T3.Quaternion(), d = Math.PI/180;
        E.set(e.beta*d, e.alpha*d, -e.gamma*d, 'YXZ'); q.setFromEuler(E); q.multiply(new T3.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)));
        const o = (screen.orientation && screen.orientation.angle || window.orientation || 0)*d; q.multiply(new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 0, 1), -o)); ori.q = q; });
      // Waagrecht ausrichten: die Karte liegt flach (Tisch/Boden). MindAR schätzt die Kartenneigung oft um einige Grad falsch – weit draußen
      // (Piste, Tiere in Raumgröße) schwebt dann alles in der Luft. Der Lagesensor kennt die echte Schwerkraft: daraus die Korrektur für eine Ebene durch die Karte.
      ctx.level = (grp, dt) => { const T3 = THREE; if(!ori.q){ return false; }
        const cq = camera.getWorldQuaternion(new T3.Quaternion()), rq = root.getWorldQuaternion(new T3.Quaternion());
        const up = new T3.Vector3(0, 1, 0).applyQuaternion(ori.q.clone().invert()).applyQuaternion(cq).applyQuaternion(rq.invert()).normalize();
        const z = new T3.Vector3(0, 0, 1), tgt = new T3.Quaternion(); if(up.angleTo(z) < .6) tgt.setFromUnitVectors(z, up);   // > 35°: Karte liegt nicht flach → keine Korrektur
        grp.quaternion.slerp(tgt, dt == null ? 1 : 1 - Math.exp(-dt*4)); return true; };
      ctx.gyroHold = () => { if(!ori.q) return false; ctx.gyroM0 = root.matrix.clone(); ctx.gyroQ0 = ori.q.clone(); return true; };
      ctx.gyroPose = (m) => { if(!ctx.gyroM0 || !ori.q) return false; const rel = ori.q.clone().invert().multiply(ctx.gyroQ0); m.copy(new THREE.Matrix4().makeRotationFromQuaternion(rel).multiply(ctx.gyroM0)); return true; };
      const { MindARThree } = await import('mindar-image-three');
      $('ar').style.display = 'block';
      const mind = new MindARThree({ container: $('ar'), imageTargetSrc: url, uiScanning: 'no', uiLoading: 'no', uiError: 'no', filterMinCF: .0001, filterBeta: .001 });
      renderer = mind.renderer; scene = mind.scene; camera = mind.camera; renderer.outputColorSpace = THREE.SRGBColorSpace; ctx.camera = camera; ctx.scene = scene; ctx.renderer = renderer; ctx.ar = true;
      const anchor = mind.addAnchor(0); ctx.anchor = anchor;
      if(cfg.freeAnchor){ scene.add(root); root.matrixAutoUpdate = false; root.visible = false; ctx.tracked = false; } else anchor.group.add(root);
      let found = false;
      anchor.onTargetFound = () => { ctx.tracked = true; ctx.hint(''); if(!found){ found = true; if(!ctx.running) showMenu(); } cfg.game.found && cfg.game.found(ctx); };
      anchor.onTargetLost = () => { ctx.tracked = false; if(cfg.game.lost && cfg.game.lost(ctx)) return; ctx.hint('📷 Karte wieder ins Bild holen', 0); };
      bindInput(renderer.domElement);
      await cfg.game.init(ctx);
      // Kamera-Brennweite: MindAR rechnet fest mit 45° Bildwinkel auf der Video-Höhe. Echte Handy-Hauptkameras (≈ 24–26 mm KB) sehen
      // deutlich mehr (hochkant ≈ 70°). Folge: Karte wird zu weit weg geschätzt, Handyhöhe ~2× zu groß → Spielebene/Piste schwebt bis ~1 m über dem Tisch.
      // Lösung: beim Start (dort baut MindAR seine Kameramatrix) den echten Bildwinkel aus Videoformat + Kleinbild-Brennweite einsetzen.
      const T0 = Math.tan, A45 = 45*Math.PI/180/2, mm = cfg.camMM || 25;
      const tanHalf = () => { const v = document.querySelector('#ar video'), vw = (v && v.videoWidth) || 640, vh = (v && v.videoHeight) || 480, L = Math.max(vw, vh), Sd = Math.min(vw, vh);
        const longMM = L/Sd >= 4/3 ? 34.6 : 25.96*L/Sd, shortMM = L/Sd >= 4/3 ? 34.6*Sd/L : 25.96; const t = (vh >= vw ? longMM : shortMM)/2/mm; ctx.camInfo = { vw, vh, fovy: 2*Math.atan(t)*180/Math.PI }; return t; };
      Math.tan = x => Math.abs(x - A45) < 1e-9 ? tanHalf() : T0(x);
      try{ await mind.start(); } finally { Math.tan = T0; } ctx.mind = mind;
      renderer.setAnimationLoop(loop);
      $('load').style.display = 'none'; ctx.hint('📷 Halte die Kamera über die Karte', 0);
    }catch(e){ console.error(e); $('load').style.display = 'none'; $('ar').style.display = 'none';
      ctx.toast('AR klappt hier nicht', 2500); ctx.hint('(' + String(e && (e.message || e.name) || e).slice(0, 70) + ') – es geht ohne Kamera weiter', 6000); flat(); }
  }
  $('bAR').onclick = () => { audio(); try{ if(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); }catch(e){} if(cfg.onARClick) cfg.onARClick(ctx); ar(); };
  // Eigener Renderer (z. B. WebXR-Raum-Modus auf Android)
  ctx.custom = async (setup) => { $('start').style.display = 'none'; await base(null, true);
    const r = await setup(ctx); renderer = r.renderer; scene = r.scene; camera = r.camera; ctx.camera = camera; ctx.scene = scene; ctx.renderer = renderer; ctx.ar = true;
    scene.add(root); root.matrixAutoUpdate = false; root.visible = false; bindInput(r.input || renderer.domElement); await cfg.game.init(ctx); renderer.setAnimationLoop(loop); return ctx; };
  $('bFlat').onclick = () => { audio(); flat(); };
  ctx.showMenu = showMenu; ctx.play = play; window.__fam = ctx;
  // iPhone/iPad im Querformat: Safari blendet seine Leiste nicht aus – Hinweis auf den Vollbild-Weg (einmal pro Sitzung)
  { const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
    let told = false; const chk = () => { if(told || !ios || standalone || innerWidth <= innerHeight) return; told = true; setTimeout(() => ctx.toast('Tipp für echtes Vollbild: Teilen ⬆ → „Zum Home-Bildschirm“ – dann die Karte von dort starten.', 6000), 900); };
    addEventListener('orientationchange', () => setTimeout(chk, 500)); addEventListener('resize', chk); chk(); }
  if(new URLSearchParams(location.search).has('flat')) flat();
  return ctx;
}
