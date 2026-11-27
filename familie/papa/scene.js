// Papa – „König der Lüfte“: der gedruckte Segler hebt von der Karte ab und wird mit zwei Knüppeln (Mode 2) geflogen.
// Kamera-AR: Start auf der Karte; verliert die Kamera die Karte, fliegt er per Lagesensor weiter durch den Raum (Handy + iPad).
// Raum-Modus (Android/WebXR): Karte auf dem Tisch antippen, dann frei im Raum fliegen.
// Ohne Kamera: Ansicht aus Pilotensicht am Rand des Flugfelds.
import { startFamily } from '../core3d.js?v=2';
const A = await (await fetch('assets.json?v=1')).json();
const IW = 1152;
let T, S = {}, C;
const HS = .5, HIT = 1.1, NEAR = 2.2;   // Häuser halb so groß, Trefferzone am Kamin
// Höhe, auf der ein Geschenk aufkommt: Kamin, Dach oder Schneefeld
function hitHeight(x, y){ let z = .03; for(const h of S.houses || []){ const c = Math.cos(-h.rz), sn = Math.sin(-h.rz), dx = x - h.hx, dy = y - h.hy, lx = dx*c - dy*sn, ly = dx*sn + dy*c;
  if(Math.abs(lx) < .8*HS && Math.abs(ly) < .56*HS) z = Math.max(z, (.9 + Math.max(0, .54 - Math.abs(ly)/HS)/.54*.93)*HS); if(Math.hypot(x - h.x, y - h.y) < .16*HS) z = Math.max(z, 1.75*HS); } return z; }
const G = 6, THR = 8, DRAG = .12, VS = 1.7, VMAX = 9, ROOM = 26, CEIL = 16;
// ---------- Knüppel (DOM) ----------
const stickCss = `.stk{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom));width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#ffffff1a,#ffffff08 70%);border:2px solid #ffffff55;z-index:7;display:none;touch-action:none}
.stk.l{left:14px}.stk.r{right:14px}.stk i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9d6e6 60%,#7f93ad);box-shadow:0 3px 10px #0008}
.stk b{position:absolute;left:0;right:0;top:-22px;text-align:center;font:600 12px system-ui;opacity:.8;text-shadow:0 1px 3px #000}
#thrBar{position:fixed;right:170px;bottom:calc(30px + env(safe-area-inset-bottom));width:10px;height:120px;border-radius:5px;background:#0006;border:1px solid #fff5;z-index:7;display:none;overflow:hidden}
#thrBar div{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#ffd166,#f77f00)}
#gift{position:fixed;left:178px;bottom:calc(60px + env(safe-area-inset-bottom));width:64px;height:64px;border-radius:50%;border:2px solid #ffd166;background:#a3263acc;font-size:30px;z-index:7;display:none}
#xrBtn{display:none}
#gift.jetzt{background:#2a9d4a;box-shadow:0 0 0 6px #5cff7a88,0 0 24px #5cff7a;transform:scale(1.12)}
#tgtArrow{position:fixed;width:56px;height:56px;z-index:6;display:none;pointer-events:none}
#tgtArrow i{position:absolute;inset:0;font-style:normal;font-size:40px;line-height:56px;text-align:center;color:#ffd166;text-shadow:0 0 8px #000}`;
document.head.insertAdjacentHTML('beforeend', `<style>${stickCss}</style>`);
document.body.insertAdjacentHTML('beforeend', `<div class="stk l" id="stL"><b>Höhe · Seite</b><i></i></div><div class="stk r" id="stR"><b>Gas · Quer</b><i></i></div><div id="thrBar"><div></div></div><button id="gift">🎁</button><div id="tgtArrow"><i>➤</i></div>`);
const K = { thr: 0, rud: 0, ele: 0, ail: 0 };
function stick(el, onMove, center){
  const knob = el.querySelector('i'); let id = null, r = 0, cx = 0, cy = 0;
  const set = (x, y) => { knob.style.transform = `translate(${x*46}px,${y*46}px)`; onMove(x, y); };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); const b = el.getBoundingClientRect(); cx = b.left + b.width/2; cy = b.top + b.height/2; r = b.width/2 - 18; mv(e); e.stopPropagation(); });
  const mv = e => { if(e.pointerId !== id) return; let x = (e.clientX - cx)/r, y = (e.clientY - cy)/r; const l = Math.hypot(x, y); if(l > 1){ x /= l; y /= l; } set(x, y); };
  el.addEventListener('pointermove', mv);
  const up = e => { if(e.pointerId !== id) return; id = null; center(set); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  center(set);
}
// Sender-Mode 1–4 (Gas-Knüppel bleibt stehen wie am echten Sender, alles andere federt zurück)
const MODES = { 1: { L: ['rud', 'ele'], R: ['ail', 'thr'] }, 2: { L: ['rud', 'thr'], R: ['ail', 'ele'] }, 3: { L: ['ail', 'ele'], R: ['rud', 'thr'] }, 4: { L: ['ail', 'thr'], R: ['rud', 'ele'] } };
const NAMES = { rud: 'Seite', ele: 'Höhe', ail: 'Quer', thr: 'Gas' };
let MODE = 1; try{ MODE = +localStorage.getItem('mamfam_papa_mode') || 1; }catch(e){}
let thrY = 1; const setters = {};
const thrSide = () => MODES[MODE].L[1] === 'thr' ? 'L' : 'R';
// Expo wie am Sender: um die Mitte feinfühlig, voller Ausschlag bleibt erhalten (Gas linear)
const EXPO = .65, expo = v => Math.sign(v)*((1 - EXPO)*Math.abs(v) + EXPO*Math.abs(v)**3);
function onStick(side, x, y){ const [ax, ay] = MODES[MODE][side]; K[ax] = expo(x);
  if(ay === 'thr'){ thrY = y; K.thr = (1 - y)/2; document.querySelector('#thrBar div').style.height = (K.thr*100) + '%'; } else K[ay] = expo(y); }
stick(document.getElementById('stL'), (x, y) => onStick('L', x, y), set => { setters.L = set; set(0, MODES[MODE].L[1] === 'thr' ? thrY : 0); });
stick(document.getElementById('stR'), (x, y) => onStick('R', x, y), set => { setters.R = set; set(0, MODES[MODE].R[1] === 'thr' ? thrY : 0); });
function setThrKnob(){ document.querySelector('#st' + thrSide() + ' i').style.transform = `translate(0px,${thrY*46}px)`; document.querySelector('#thrBar div').style.height = (K.thr*100) + '%'; }
function applyMode(m){ MODE = m; try{ localStorage.setItem('mamfam_papa_mode', m); }catch(e){}
  for(const sd of ['L', 'R']){ const [a, b] = MODES[m][sd]; document.querySelector('#st' + sd + ' b').textContent = `${NAMES[b]} · ${NAMES[a]}`; }
  K.rud = K.ele = K.ail = 0; const tb = document.getElementById('thrBar'); if(thrSide() === 'L'){ tb.style.left = '170px'; tb.style.right = 'auto'; } else { tb.style.right = '170px'; tb.style.left = 'auto'; }
  for(const sd of ['L', 'R']) if(setters[sd]) setters[sd](0, MODES[m][sd][1] === 'thr' ? thrY : 0);
  document.querySelectorAll('.mbtn').forEach(b => b.classList.toggle('on', +b.dataset.m === m)); }
const modeText = () => { const L = MODES[MODE].L.map(a => NAMES[a]), R = MODES[MODE].R.map(a => NAMES[a]); return `Mode ${MODE} – links: ${L[1]} und ${L[0]}, rechts: ${R[1]} und ${R[0]}.`; };
function sticks(on){ for(const id of ['stL', 'stR', 'thrBar']) document.getElementById(id).style.display = on ? 'block' : 'none'; if(!on) document.getElementById('tgtArrow').style.display = 'none'; document.getElementById('gift').style.display = on && S.mode === 'post' ? 'block' : 'none'; }
document.getElementById('gift').addEventListener('pointerdown', e => { e.stopPropagation(); dropGift(); });
// ---------- Lagesensor (Raumflug, wenn die Karte aus dem Bild ist) ----------
const ori = { q: null };
function onOri(e){ if(e.alpha == null) return; const E = new T.Euler(), q = new T.Quaternion(), d = Math.PI/180;
  E.set(e.beta*d, e.alpha*d, -e.gamma*d, 'YXZ'); q.setFromEuler(E); q.multiply(new T.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)));
  const o = (screen.orientation && screen.orientation.angle || window.orientation || 0)*d; q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -o)); ori.q = q; }
// ---------- Spiel ----------
const game = {
  async init(ctx){
    C = ctx; T = ctx.THREE; window.__S = S; window.__K = K; const { px, root } = ctx;
    addEventListener('deviceorientation', onOri);
    const at = (o, x, y, z = 0) => { const p = px(x, y); o.position.set(p.x, p.y, z); return o; };
    // gedruckter Segler + Fahne (zum Abheben) und Flicken darunter
    const b = (k) => { const [x0, y0, x1, y1] = A[k]; return { w: (x1-x0)/IW, h: (y1-y0)/IW, cx: (x0+x1)/2, cy: (y0+y1)/2 }; };
    const pl = b('platz'); S.platz = at(ctx.sprite('platz.png', pl.w, pl.h), pl.cx, pl.cy, .0005); S.platz.visible = false; root.add(S.platz);
    const sg = b('segler'); S.print = at(ctx.sprite('segler.png', sg.w, sg.h), sg.cx, sg.cy, .002); S.print.visible = false; root.add(S.print);
    const fa = b('fahne'); S.fahneTex = ctx.tex('fahne.png'); S.fahneSize = [fa.w, fa.h];
    S.printPos = px(sg.cx + 120, sg.cy - 20);   // Rumpfmitte
    // 3D-Segler (eigenes Modell: weiß, rote Randbögen, Krone am Seitenleitwerk)
    S.plane = buildGlider(); S.plane.visible = false; root.add(S.plane);
    // Schleppbanner (verformbar)
    const bg = new T.PlaneGeometry(fa.w*1.5, fa.h*1.5, 16, 1); S.banner = new T.Mesh(bg, new T.MeshBasicMaterial({ map: S.fahneTex, transparent: true, side: T.FrontSide, depthWrite: false }));
    const back = S.fahneTex.clone(); back.wrapS = T.RepeatWrapping; back.repeat.x = -1; back.offset.x = 1; back.needsUpdate = true;
    S.banner.add(new T.Mesh(bg, new T.MeshBasicMaterial({ map: back, transparent: true, side: T.BackSide, depthWrite: false })));
    S.banner.frustumCulled = false; S.banner.children[0].frustumCulled = false; S.banner.visible = false; root.add(S.banner); S.trail = [];
    // Thermik, Ringe, Ziele
    S.glow = (col, s) => { const g = new T.Sprite(new T.SpriteMaterial({ map: ctx.glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); g.scale.setScalar(s); root.add(g); return g; };
    S.therm = []; S.rings = []; S.fx = []; S.gifts = [];
    // Weihnachtsdorf: echte 3D-Häuser weit draußen (wie die Ringe 6–13 Kartenbreiten entfernt), Ziel = Kamin
    S.houses = []; S.village = new T.Group(); root.add(S.village);
    const wallM = new T.MeshStandardMaterial({ color: 0xe9d8b8, roughness: .9 }), roofM = new T.MeshStandardMaterial({ color: 0x8a2a22, roughness: .8 }), snowM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
      chM = new T.MeshStandardMaterial({ color: 0x7a4a3a, roughness: .9 }), winM = new T.MeshBasicMaterial({ color: 0xffd27a }), doorM = new T.MeshStandardMaterial({ color: 0x4a2a18 });
    for(const [hx, hy, rz] of [[-14, 9, .3], [-8, 15, -.2], [-1, 18, .1], [6, 16, -.4], [12, 11, .2], [-16, 15, .5], [15, 4, 0]]){
      const g = new T.Group(); g.position.set(hx, hy, 0); g.rotation.z = rz; g.scale.setScalar(HS); S.village.add(g);
      const body = new T.Mesh(new T.BoxGeometry(1.4, 1.1, .9), wallM); body.position.z = .45; g.add(body);
      const rg = new T.CylinderGeometry(.62, .62, 1.6, 3, 1); rg.rotateZ(-Math.PI/2); const roof = new T.Mesh(rg, roofM); roof.position.z = 1.21; g.add(roof);
      const cap = new T.Mesh(new T.BoxGeometry(1.66, .14, .08), snowM); cap.position.set(0, 0, 1.82); g.add(cap);
      const ch = new T.Mesh(new T.BoxGeometry(.26, .26, .8), chM); ch.position.set(.38, .18, 1.35); g.add(ch);
      for(const [wx, wy] of [[-.4, -.551], [.4, -.551], [-.4, .551], [.4, .551]]){ const w = new T.Mesh(new T.PlaneGeometry(.28, .3), winM); w.position.set(wx, wy, .55); w.rotation.x = Math.PI/2; if(wy > 0) w.rotation.y = Math.PI; g.add(w); }
      const door = new T.Mesh(new T.PlaneGeometry(.26, .5), doorM); door.position.set(0, -.552, .25); door.rotation.x = Math.PI/2; g.add(door);
      const glow = S.glow(0xffb050, .9*HS); glow.position.set(hx, hy, .5*HS); glow.material.opacity = .25;
      const c = ch.getWorldPosition(new T.Vector3()); const cl = root.worldToLocal(c.clone());
      S.houses.push({ x: cl.x, y: cl.y, z: 1.75*HS, hx, hy, rz }); }
    S.beacon = new T.Mesh(new T.CylinderGeometry(.035, .035, 1.6, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    S.beacon.rotation.x = Math.PI/2; S.beacon.visible = false; root.add(S.beacon);
    // Abwurfziel deutlich: goldene Zielscheibe am Boden (innen = Treffer, Ring = knapp), dicke Lichtsäule, großes Geschenk-Symbol oben
    const add = (m) => { m.material.transparent = true; m.material.depthWrite = false; return m; };
    S.tgt = new T.Group(); S.tgt.visible = false; root.add(S.tgt);
    S.tgtIn = add(new T.Mesh(new T.CircleGeometry(HIT, 48), new T.MeshBasicMaterial({ color: 0xffd166, opacity: .55, blending: T.AdditiveBlending }))); S.tgtIn.position.z = .006; S.tgt.add(S.tgtIn);
    S.tgtOut = add(new T.Mesh(new T.RingGeometry(HIT + .02, NEAR, 64), new T.MeshBasicMaterial({ color: 0xff5a5a, opacity: .35, blending: T.AdditiveBlending }))); S.tgtOut.position.z = .005; S.tgt.add(S.tgtOut);
    for(const r of [HIT, NEAR]){ const e = add(new T.Mesh(new T.RingGeometry(r - .012, r, 64), new T.MeshBasicMaterial({ color: 0xffffff, opacity: .9 }))); e.position.z = .007; S.tgt.add(e); }
    S.pillar = add(new T.Mesh(new T.CylinderGeometry(.06, .11, 5, 24, 1, true), new T.MeshBasicMaterial({ color: 0xffd166, opacity: .3, blending: T.AdditiveBlending, side: T.DoubleSide }))); S.pillar.rotation.x = Math.PI/2; S.pillar.position.z = 2.6; S.tgt.add(S.pillar);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'); gx.font = '96px serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillText('🎁', 64, 70);
    S.tgtIcon = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(gc), transparent: true, depthWrite: false })); S.tgtIcon.position.z = 5.3; S.tgtIcon.scale.setScalar(1.1); S.tgt.add(S.tgtIcon);
    // Landepunkt-Vorhersage: zeigt am Boden, wo das Geschenk aufkäme, wenn du JETZT wirfst
    S.pred = add(new T.Mesh(new T.RingGeometry(.12, .19, 32), new T.MeshBasicMaterial({ color: 0xffffff, opacity: .9 }))); S.pred.visible = false; root.add(S.pred);
    S.predDot = add(new T.Mesh(new T.CircleGeometry(.06, 16), new T.MeshBasicMaterial({ color: 0xffffff, opacity: .9 }))); S.pred.add(S.predDot);
    const k = A.kranz; S.kranz = px(k[0], k[1]); S.kranzR = A.kranzR/IW;
    S.target = new T.Mesh(new T.RingGeometry(S.kranzR*.9, S.kranzR*1.1, 48), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .0, blending: T.AdditiveBlending, depthWrite: false }));
    S.target.position.set(S.kranz.x, S.kranz.y, .003); root.add(S.target);
    // Schatten (weich, wird mit der Höhe größer und blasser)
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'); const sgr = sx.createRadialGradient(64, 64, 4, 64, 64, 64); sgr.addColorStop(0, 'rgba(0,0,0,.75)'); sgr.addColorStop(.6, 'rgba(0,0,0,.35)'); sgr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sgr; sx.fillRect(0, 0, 128, 128);
    S.shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false })); S.shadow.position.z = .004; S.shadow.visible = false; root.add(S.shadow);
    // Landebahn durch den Kranz (in Längsrichtung), Mittellinie, Schwellen, Randfeuer
    const rc = document.createElement('canvas'); rc.width = 128; rc.height = 1024; const rx = rc.getContext('2d'); rx.fillStyle = '#e9eef6'; rx.fillRect(0, 0, 128, 1024);
    rx.fillStyle = '#b9c4d6'; rx.fillRect(0, 0, 8, 1024); rx.fillRect(120, 0, 8, 1024); rx.fillStyle = '#c8202a'; for(let y = 30; y < 1000; y += 70) rx.fillRect(60, y, 8, 36);
    for(const y0 of [6, 990]) for(let x = 14; x < 114; x += 14) rx.fillRect(x, y0, 8, 28);
    const RL = 6, RW = .55; S.runway = new T.Mesh(new T.PlaneGeometry(RW, RL), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: .9, depthWrite: false }));
    S.runway.rotation.z = Math.PI/2; S.runway.position.set(S.kranz.x, S.kranz.y, .002); root.add(S.runway);
    S.rwLights = []; for(let i = 0; i <= 12; i++) for(const side of [1, -1]){ const l = S.glow(i === 0 || i === 12 ? 0x60ff80 : 0xffd27a, .09); l.position.set(S.kranz.x - RL/2 + i*RL/12, S.kranz.y + side*(RW/2 + .03), .02); l.userData.i = i; S.rwLights.push(l); }
    // Ohne Kamera: Schneefeld, ferne Tannen, Pilotensicht
    if(!ctx.ar){
      const ground = new T.Mesh(new T.CircleGeometry(60, 64), new T.MeshStandardMaterial({ color: 0x9fb0cc, roughness: 1 })); ground.position.z = -.004; root.add(ground);
      const tree = new T.ConeGeometry(.5, 1.8, 7), tm = new T.MeshStandardMaterial({ color: 0x1d3b33, roughness: .9 }), sm = new T.MeshStandardMaterial({ color: 0xffffff });
      for(let i = 0; i < 90; i++){ const a = Math.random()*Math.PI*2, r = 22 + Math.random()*30, s = .8 + Math.random()*1.4; const m = new T.Mesh(tree, tm); m.rotation.x = Math.PI/2; m.position.set(Math.cos(a)*r, Math.sin(a)*r, .9*s); m.scale.setScalar(s); root.add(m);
        const cap = new T.Mesh(new T.ConeGeometry(.22, .6, 7), sm); cap.rotation.x = Math.PI/2; cap.position.set(m.position.x, m.position.y, 1.55*s); cap.scale.setScalar(s); root.add(cap); }
      ctx.scene.fog = new T.Fog(0x0b1830, 14, 55); ctx.camera.fov = 55; ctx.camera.far = 120; ctx.camera.updateProjectionMatrix();
      S.cam = { pos: new T.Vector3(0, -2.7, .7), look: new T.Vector3(0, 0, .3) };   // Pilot steht seitlich der Landebahn
      placeCam(1);
    }
    resetFlight(true);
  },
  idle(dt, t){ if(!C.ar) placeCam(dt); fx(dt); },
  start(mode, ctx){
    S.mode = mode; S.score = 0; S.t = 0; S.crashT = 0; S.landed = 0; S.tries = 0; S.giftsLeft = 8; S.hits = 0;
    clearObjs(); resetFlight(false); S.phase = 'lift'; S.liftT = 0;
    if(mode === 'rund'){ makeThermals(); makeRings(); ctx.hint(modeText() + ' Flieg durch die goldenen Ringe – Thermik (Funkeln) trägt dich nach oben!', 6500); }
    if(mode === 'post'){ makeThermals(); nextHouse(); ctx.hint('Flieg hinaus zum Weihnachtsdorf – das Haus mit der goldenen Lichtsäule wartet (der Pfeil am Rand zeigt die Richtung). Der weiße Kreis zeigt, wo dein Geschenk landet – wird er GRÜN, drück 🎁!', 8000); }
    if(mode === 'landung'){  }
    sticks(true); hud();
  },
  update(dt, t, ctx){
    S.t += dt;
    if(S.phase === 'lift') liftOff(dt);
    else if(S.phase === 'fly') fly(dt);
    else if(S.phase === 'crash'){ S.crashT -= dt; if(S.crashT <= 0){ if(S.mode === 'landung' && S.tries >= 3) return finish(); resetFlight(false); S.phase = S.mode === 'landung' ? 'fly' : 'lift'; S.liftT = 0; if(S.mode === 'landung') approachStart(); } }
    else if(S.phase === 'landed'){ S.v *= Math.pow(.15, dt); S.pos.addScaledVector(fwd(), S.v*dt); S.pos.z = .02; S.landT -= dt; if(S.landT <= 0){ if(S.mode === 'landung' && S.tries < 3){ resetFlight(false); S.phase = 'fly'; approachStart(); } else if(S.mode === 'landung') finish(); else { resetFlight(false); S.phase = 'lift'; S.liftT = 0; } } }
    pose(); banner(dt); thermals(dt, t); rings(dt, t); gifts(dt); beacon(t); fx(dt);
    if(!ctx.ar) placeCam(dt);
    engine();
    if(S.mode === 'rund' && S.ringIdx >= S.rings.length && S.phase !== 'crash') finish();
    if(S.mode === 'post' && S.giftsLeft <= 0 && !S.gifts.length) finish();
  },
  // Raumflug: Karte verloren → Lage aus dem Gyro weiterführen
  lost(ctx){ if(!ctx.running || !ori.q) return false; S.M0 = ctx.root.matrix.clone(); S.q0 = ori.q.clone(); ctx.hint('🛩️ Raumflug – dreh dich mit dem Handy, um dem Segler zu folgen', 3500); return true; },
  pose(m, ctx){ if(ctx.xr) return true; if(!S.M0 || !ori.q || !ctx.running) return false; const rel = ori.q.clone().invert().multiply(S.q0); m.copy(new T.Matrix4().makeRotationFromQuaternion(rel).multiply(S.M0)); return true; },
  found(){ S.M0 = null; },
};
window.__G = game;
function buildGlider(){
  const g = new T.Group(), white = new T.MeshStandardMaterial({ color: 0xf6f7fa, roughness: .45, metalness: 0, emissive: 0x5a6478, emissiveIntensity: .9 }), red = new T.MeshStandardMaterial({ color: 0xc81e2c, roughness: .4 }), glass = new T.MeshStandardMaterial({ color: 0x1a2a44, roughness: .1, metalness: .6 });
  // Rumpf (vorn +X) aus Rotationskörper
  const prof = [[0, -.16], [.012, -.155], [.022, -.13], [.028, -.08], [.03, -.02], [.026, .04], [.018, .1], [.011, .14], [.0, .16]].map(([r, y]) => new T.Vector2(r, y));
  const fus = new T.Mesh(new T.LatheGeometry(prof, 20), white); fus.rotation.z = -Math.PI/2; fus.scale.set(1, 1.15, 1); g.add(fus);
  const tail = new T.Mesh(new T.CylinderGeometry(.006, .012, .16, 10), white); tail.rotation.z = Math.PI/2; tail.position.x = -.2; g.add(tail);
  const can = new T.Mesh(new T.SphereGeometry(.024, 16, 10), glass); can.scale.set(2.2, .9, .8); can.position.set(.07, 0, .02); g.add(can);
  // Tragflächen mit V-Form und roten Randbögen
    for(const side of [1, -1]){ const sh = new T.Shape(); const sp = .3*side; sh.moveTo(.028, 0); sh.lineTo(.006, sp); sh.lineTo(-.02, sp); sh.lineTo(-.027, 0); sh.closePath();
    const wg = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: false }), white); wg.position.set(.03, 0, .012); wg.rotation.x = .07*side; g.add(wg);
    const tip = new T.Mesh(new T.BoxGeometry(.026, .022, .008), red); tip.position.set(-.007, .29*side, .003); wg.add(tip); }
  // Leitwerk (T-Leitwerk) mit Krone
  const fin = new T.Shape(); fin.moveTo(0, 0); fin.lineTo(.07, 0); fin.lineTo(.045, .07); fin.lineTo(.0, .07); fin.closePath();
  const fg = new T.ExtrudeGeometry(fin, { depth: .004, bevelEnabled: false }); fg.rotateX(Math.PI/2); const fm = new T.Mesh(fg, white); fm.position.set(-.3, .002, .005); g.add(fm);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = '#d4a83a'; x.font = '54px serif'; x.textAlign = 'center'; x.fillText('♛', 32, 52);
  const crownTex = new T.CanvasTexture(cv); for(const s of [1, -1]){ const cr = new T.Mesh(new T.PlaneGeometry(.032, .032), new T.MeshBasicMaterial({ map: crownTex, transparent: true })); cr.position.set(-.272, .005*s, .04); cr.rotation.x = Math.PI/2; cr.rotation.y = s > 0 ? 0 : Math.PI; if(s < 0) cr.rotation.x = -Math.PI/2; g.add(cr); }
  const hs = new T.Mesh(new T.BoxGeometry(.025, .14, .004), white); hs.position.set(-.265, 0, .078); g.add(hs);
  const rudG = new T.Group(); rudG.position.set(-.3, 0, .005); const rud = new T.Mesh(new T.BoxGeometry(.028, .004, .07), red); rud.position.set(-.014, 0, .035); rudG.add(rud); g.add(rudG); g.userData.rudder = rudG;
  const elG = new T.Group(); elG.position.set(-.278, 0, .078); const el = new T.Mesh(new T.BoxGeometry(.016, .14, .003), white); el.position.x = -.008; elG.add(el); g.add(elG); g.userData.elev = elG;
  const hsTips = [1, -1].map(s => { const m = new T.Mesh(new T.BoxGeometry(.02, .012, .005), red); m.position.set(-.272, .068*s, .078); g.add(m); });
  g.scale.setScalar(1.5);
  // Positionslichter (nachts)
  g.userData.lights = [[0xff3040, .03, .45], [0x30ff60, .03, -.45], [0xffffff, -.42, 0]].map(([c, xx, yy]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.position.set(xx/1.5, yy/1.5, .02); s.scale.setScalar(.06); g.add(s); return s; });
  return g;
}
function resetFlight(first){ S.pos = new T.Vector3(S.printPos.x, S.printPos.y, .01); S.yaw = 0.12; S.pitch = .1; S.roll = 0; S.v = 0; S.landed = 0; setQ();
  S.print.visible = true; S.print.material.opacity = 1; S.platz.visible = false; S.plane.visible = false; S.banner.visible = false; S.trail = []; if(first){ S.print.visible = false; } }
function approachStart(){ // Queranflug weit draußen, dann selbst in den Endanflug eindrehen
  const end = Math.random() < .5 ? 1 : -1, side = Math.random() < .5 ? 1 : -1;
  S.pos.set(S.kranz.x + end*15, S.kranz.y + side*13, 4.2); S.yaw = side > 0 ? -Math.PI/2 : Math.PI/2; S.pitch = -.06; S.roll = 0; S.v = 4.6; setQ();
  K.thr = .35; thrY = .3; setThrKnob();
  S.print.visible = false; S.platz.visible = true; S.plane.visible = true; S.banner.visible = true; S.trail = []; S.target.material.opacity = .7;
  C.hint('Queranflug: in Ruhe auf die Pistenachse eindrehen, dann Endanflug – mit Gas die Höhe halten, über dem Kranz Gas raus und aufsetzen.', 6000); }
function liftOff(dt){ S.liftT += dt; const a = Math.min(1, S.liftT/1.6), e = a*a*(3 - 2*a);
  S.print.visible = a < .25; S.print.material.opacity = 1 - a*4; S.platz.visible = true; S.plane.visible = a > .12; S.banner.visible = a > .2;
  S.pos.set(S.printPos.x + e*.6, S.printPos.y + e*.3, .01 + e*1.4); S.pitch = .35*(1 - e) + .05; S.yaw = .12 + e*.5; S.roll = -Math.sin(a*Math.PI)*.35; S.v = 1 + e*3.5; setQ();
  if(S.liftT < .05) C.sfx.noise(.6, .12, 800);
  if(a >= 1){ S.phase = 'fly'; K.thr = .55; thrY = -.1; setThrKnob(); if(S.mode === 'landung'){ approachStart(); } } }
// Lage als Quaternion (erlaubt Rollen, Loopings, Turns); yaw/pitch/roll werden daraus abgeleitet
const AX = () => new T.Vector3(1, 0, 0), AY = () => new T.Vector3(0, 1, 0), AZ = () => new T.Vector3(0, 0, 1);
function setQ(){ S.Q = S.Q || new T.Quaternion(); S.Q.setFromEuler(new T.Euler(S.roll, -S.pitch, S.yaw, 'ZYX')); }
function fromQ(){ const f = AX().applyQuaternion(S.Q), u = AZ().applyQuaternion(S.Q), l = AY().applyQuaternion(S.Q);
  S.yaw = Math.atan2(f.y, f.x); S.pitch = Math.asin(Math.max(-1, Math.min(1, f.z))); S.roll = Math.atan2(l.z, u.z); S.up = u; }
function fwd(){ if(!S.Q) setQ(); return AX().applyQuaternion(S.Q); }
function fly(dt){
  const thr = K.thr, sf = Math.max(.35, Math.min(1.3, S.v/4)), q = new T.Quaternion();
  // Ruder wirken im Flugzeug-Koordinatensystem: Quer = Rolle, Höhe = Nicken, Seite = Gieren
  S.Q.multiply(q.setFromAxisAngle(AX(), K.ail*2.9*sf*dt));
  S.Q.multiply(q.setFromAxisAngle(AY(), -K.ele*2.2*sf*dt));
  S.Q.multiply(q.setFromAxisAngle(AZ(), -K.rud*1.5*sf*dt));
  fromQ(); const u = S.up, f = fwd();
  // Kurvenflug: Schräglage dreht den Segler (nur in Normallage), Rückenflug ohne Effekt
  if(u.z > .05) S.Q.premultiply(q.setFromAxisAngle(AZ(), -G*Math.sin(S.roll)*u.z/Math.max(2, S.v)*.55*dt));
  // Strömungsabriss: Nase fällt
  if(S.v < VS){ const ax = new T.Vector3().crossVectors(f, AZ()); if(ax.lengthSq() > 1e-4){ S.Q.premultiply(q.setFromAxisAngle(ax.normalize(), (VS - S.v)*1.6*dt)); }
    if(!S.stallWarn){ S.stallWarn = true; C.toast('Strömungsabriss!', 700); } } else S.stallWarn = false;
  // Grenze des Fluggebiets: sanft zurückdrehen
  const r = Math.hypot(S.pos.x, S.pos.y); if(r > ROOM){ const want = Math.atan2(-S.pos.y, -S.pos.x); let d = want - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.Q.premultiply(q.setFromAxisAngle(AZ(), d*1.2*dt)); if(!S.farWarn){ S.farWarn = 1; C.toast('Zu weit weg – zurück!', 800); } } else S.farWarn = 0;
  S.Q.normalize(); fromQ(); const F = fwd();
  S.v += (thr*THR - DRAG*S.v*S.v - G*F.z)*dt; S.v = Math.max(0, Math.min(VMAX, S.v));
  const vel = F.clone().multiplyScalar(S.v); vel.z -= .18 + (1 - Math.max(0, S.up.z))*.45 + (S.v < VS ? (VS - S.v)*.8 : 0); vel.z += lift(S.pos)*Math.max(0, S.up.z);
  if(S.pos.z > CEIL) vel.z = Math.min(vel.z, -.3);
  S.pos.addScaledVector(vel, dt);
  // Boden
  if(S.pos.z <= .02){ const vz = vel.z, onCard = Math.abs(S.pos.x) < .55 && Math.abs(S.pos.y) < .8;
    if(vz > -1.4 && S.up.z > .85 && S.v < 5.2 && F.z > -.35){ landing(onCard); } else crash(); }
}
function lift(p){ let l = 0; for(const th of S.therm){ const d = Math.hypot(p.x - th.x, p.y - th.y); if(d < th.r) l += th.s*(1 - d/th.r)*(p.z < 12 ? 1 : .3); } return l; }
function landing(onCard){ S.phase = 'landed'; S.landT = 2.2; S.pos.z = .02; S.pitch = 0; S.roll = 0; setQ(); C.sfx.noise(.5, .15, 600);
  if(S.mode === 'landung'){ S.tries++; const d = Math.hypot(S.pos.x - S.kranz.x, S.pos.y - S.kranz.y); const pts = d < S.kranzR ? 100 : Math.max(0, Math.round(100 - (d - S.kranzR)*60));
    S.score += pts; C.toast(pts >= 100 ? 'Volltreffer im Kranz! +100' : pts > 0 ? 'Gelandet! +' + pts : 'Gelandet – aber weit weg', 1400); if(pts >= 100) C.sfx.win(); else C.sfx.catch(); burst(S.pos, pts >= 100 ? 30 : 10); }
  else { C.toast(onCard ? 'Schöne Landung auf der Karte! ✈️' : 'Sauber gelandet!', 1300); if(onCard){ S.score += 25; C.sfx.catch(); } }
  hud(); }
function crash(){ S.phase = 'crash'; S.crashT = 1.6; S.v = 0; S.pos.z = .03; C.sfx.noise(.5, .35, 300); C.toast('Bruchlandung! 💥', 900); burst(S.pos, 18, 0xffffff); S.plane.rotation.y += .6;
  if(S.mode === 'landung') S.tries++; hud(); }
function shadow(){ const sh = S.shadow; sh.visible = S.plane.visible && S.pos.z < 14; if(!sh.visible) return; const h = Math.max(0, S.pos.z);
  sh.position.x = S.pos.x + h*.15; sh.position.y = S.pos.y + h*.1; sh.rotation.z = S.yaw; sh.scale.set(.95 + h*.08, .9 + h*.08, 1); sh.material.opacity = Math.max(.15, 1 - h/8); }
function rwBlink(){ S.rwLights.forEach(l => { const k = ((S.t || 0)*2.2 - l.userData.i/6) % 1; l.material.opacity = .55 + (k < .12 ? .45 : 0); }); }
function pose(){ shadow(); rwBlink(); const p = S.plane; p.position.copy(S.pos); p.quaternion.copy(S.Q); if(p.userData.rudder) p.userData.rudder.rotation.z = -K.rud*.6; if(p.userData.elev) p.userData.elev.rotation.y = K.ele*.4; if(S.phase === 'crash') p.rotateX(1.2);
  const night = p.userData.lights; const bl = (S.t*1.3) % 1 < .12; night[2].material.opacity = bl ? 1 : .15; }
function banner(dt){ if(!S.banner.visible) return; S.trail.unshift(S.pos.clone().addScaledVector(fwd(), -.5)); if(S.trail.length > 90) S.trail.pop();
  const pos = S.banner.geometry.attributes.position, n = 17, L = S.fahneSize[0]*1.5, H = S.fahneSize[1]*1.5;
  // Bannerkante entlang der Spur (Abstand je Spalte), Höhe senkrecht nach unten
  let acc = 0, ti = 0; const pts = [S.trail[0]]; for(let i = 1; i < S.trail.length && pts.length < n; i++){ acc += S.trail[i].distanceTo(S.trail[i - 1]); if(acc >= L/(n - 1)){ pts.push(S.trail[i]); acc = 0; } }
  while(pts.length < n) pts.push(pts[pts.length - 1].clone().addScaledVector(fwd(), -L/(n - 1)));
  for(let i = 0; i < n; i++){ const q = pts[i], fl = Math.sin(S.t*9 - i*.7)*.012*(i/n);
    pos.setXYZ(i, q.x, q.y + fl, q.z); pos.setXYZ(i + n, q.x, q.y + fl, q.z - H); }
  pos.needsUpdate = true; S.banner.geometry.computeBoundingSphere(); }
function makeThermals(){ S.therm = []; for(let i = 0; i < 3; i++){ const a = i*2.1 + Math.random(), r = 4 + Math.random()*8; const th = { x: Math.cos(a)*r, y: Math.sin(a)*r, r: 1.6, s: 2.6, parts: [] };
  for(let k = 0; k < 26; k++){ const g = S.glow(0xbfe8ff, .12); g.material.opacity = .5; g.userData = { a: Math.random()*7, z: Math.random()*10, r: Math.random()*1.2 }; th.parts.push(g); } S.therm.push(th); } }
function thermals(dt){ for(const th of S.therm) for(const g of th.parts){ const u = g.userData; u.z += dt*1.6; u.a += dt*1.5; if(u.z > 12) u.z = 0; g.position.set(th.x + Math.cos(u.a)*u.r, th.y + Math.sin(u.a)*u.r, u.z); g.material.opacity = .45*Math.sin(u.z/12*Math.PI); } }
function makeRings(){ S.rings = []; S.ringIdx = 0; let a = .6;
  for(let i = 0; i < 10; i++){ a += .9 + Math.random()*.7; const r = 5 + Math.random()*9, z = 1.5 + Math.random()*5; const m = new T.Mesh(new T.TorusGeometry(.75, .07, 12, 40), new T.MeshStandardMaterial({ color: 0x2f7d4a, emissive: 0xffd166, emissiveIntensity: .25, roughness: .5 }));
    for(let b = 0; b < 8; b++){ const bow = new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshStandardMaterial({ color: b % 2 ? 0xd4a83a : 0xc81e2c, emissive: b % 2 ? 0x664400 : 0x440000 })); bow.position.set(Math.cos(b/8*Math.PI*2)*.75, Math.sin(b/8*Math.PI*2)*.75, 0); m.add(bow); }
    m.position.set(Math.cos(a)*r, Math.sin(a)*r, z); m.rotation.order = 'ZXY'; m.rotation.set(Math.PI/2, 0, a + Math.PI/2); m.visible = i === 0; C.root.add(m); S.rings.push(m); } S.ringT0 = 0; }
function rings(dt, t){ if(S.mode !== 'rund' || S.ringIdx >= S.rings.length) return; const m = S.rings[S.ringIdx]; m.visible = true; m.scale.setScalar(1 + Math.sin(t*4)*.04);
  // Durchflug: Abstand zur Ringebene klein und innerhalb des Rings
  const loc = m.worldToLocal(C.root.localToWorld(S.pos.clone())); if(Math.abs(loc.z) < .25 && Math.hypot(loc.x, loc.y) < .72){
    S.ringIdx++; S.score += 100; C.sfx.win(); C.toast('Ring ' + S.ringIdx + '/10 ✨', 700); burst(m.position, 24); m.visible = false; hud(); } }
function nextHouse(){ let h; do { h = S.houses[Math.floor(Math.random()*S.houses.length)]; } while(S.houses.length > 1 && h === S.house); S.house = h;
  S.beacon.visible = false; S.tgt.visible = true; S.tgt.position.set(h.x, h.y, h.z + .02); }
function beacon(t){ if(!S.tgt || !S.tgt.visible) return; const p = .5 + .5*Math.sin(t*5); S.pillar.material.opacity = .2 + p*.2; S.tgtIn.material.opacity = .4 + p*.3; S.tgtIcon.position.z = 5.3 + Math.sin(t*2)*.15; S.tgt.rotation.z += .004;
  predict(); arrow(); }
// Flugbahn des Geschenks vorausberechnen (gleiche Physik wie beim Abwurf)
function predict(){ const on = S.mode === 'post' && S.phase === 'fly' && S.giftsLeft > 0; S.pred.visible = on; if(!on) return;
  const p = S.pos.clone(); p.z -= .05; const v = fwd().multiplyScalar(S.v*.8), h = 1/60;
  for(let i = 0; i < 600 && p.z > hitHeight(p.x, p.y); i++){ { const dx = S.house.x - p.x, dy = S.house.y - p.y, dd = Math.hypot(dx, dy); if(dd < NEAR*1.6 && dd > .01){ const f = Math.min(3, 1.6/dd)*h; v.x += dx/dd*f*2.2; v.y += dy/dd*f*2.2; } } v.z -= G*.7*h; v.multiplyScalar(Math.pow(.6, h)); p.addScaledVector(v, h); }
  S.pred.position.set(p.x, p.y, hitHeight(p.x, p.y) + .01); const d = Math.hypot(p.x - S.house.x, p.y - S.house.y);
  const col = d < HIT ? 0x5cff7a : d < NEAR ? 0xffd166 : 0xffffff; S.pred.material.color.setHex(col); S.predDot.material.color.setHex(col); S.pred.scale.setScalar(d < HIT ? 1.4 : 1);
  S.predIn = d < HIT; document.getElementById('gift').classList.toggle('jetzt', d < HIT); }
// Pfeil am Bildschirmrand zeigt zum Ziel, wenn es nicht im Bild ist
function arrow(){ const el = document.getElementById('tgtArrow'); if(!(S.mode === 'post' && C.running)){ el.style.display = 'none'; return; }
  const w = C.root.localToWorld(new T.Vector3(S.house.x, S.house.y, S.house.z)), q = w.clone().project(C.camera); const behind = q.z > 1;
  let x = q.x, y = q.y; if(behind){ x = -x; y = -y; } const off = behind || Math.abs(x) > .85 || Math.abs(y) > .85;
  const dist = Math.round(C.root.localToWorld(S.pos.clone()).distanceTo(w)*10)/10;
  if(!off){ el.style.display = 'none'; return; } const a = Math.atan2(-y, x), r = Math.min(innerWidth, innerHeight)*.38;
  el.style.display = 'block'; el.style.left = (innerWidth/2 + Math.cos(a)*r - 28) + 'px'; el.style.top = (innerHeight/2 + Math.sin(a)*r - 28) + 'px'; el.querySelector('i').style.transform = `rotate(${a}rad)`; }
function dropGift(){ if(S.mode !== 'post' || S.phase !== 'fly' || S.giftsLeft <= 0) return; S.giftsLeft--; hud();
  const mr = new T.MeshStandardMaterial({ color: 0xc81e2c }), mg = new T.MeshStandardMaterial({ color: 0xd4a83a, emissive: 0x332200 }); const m = new T.Mesh(new T.BoxGeometry(.07, .07, .07), [mr, mr, mr, mr, mg, mg]);
  m.position.copy(S.pos); m.position.z -= .05; C.root.add(m); S.gifts.push({ m, v: fwd().multiplyScalar(S.v*.8) }); C.sfx.tone(520, .12, 'triangle', .1, 0, 300); }
function gifts(dt){ S.gifts = S.gifts.filter(g => { { const dx = S.house.x - g.m.position.x, dy = S.house.y - g.m.position.y, dd = Math.hypot(dx, dy); if(dd < NEAR*1.6 && dd > .01){ const f = Math.min(3, 1.6/dd)*dt; g.v.x += dx/dd*f*2.2; g.v.y += dy/dd*f*2.2; } }
  g.v.z -= G*.7*dt; g.v.multiplyScalar(Math.pow(.6, dt)); g.m.position.addScaledVector(g.v, dt); g.m.rotation.x += dt*4; g.m.rotation.y += dt*3;
  if(g.m.position.z <= hitHeight(g.m.position.x, g.m.position.y)){ const d = Math.hypot(g.m.position.x - S.house.x, g.m.position.y - S.house.y);
    if(d < HIT){ S.hits++; S.score += 150 - Math.round(d/HIT*100); C.sfx.win(); C.toast('Volltreffer im Kamin! 🎁 +' + (150 - Math.round(d/HIT*100)), 900); burst(g.m.position, 26); nextHouse(); }
    else if(d < NEAR){ S.score += 40; C.sfx.catch(); C.toast('Knapp daneben +40', 700); burst(g.m.position, 8); }
    else { C.sfx.noise(.25, .1, 2000); C.toast('Daneben – im Schnee gelandet', 700); burst(g.m.position, 6, 0xffffff); }
    hud(); C.root.remove(g.m); return false; } return true; }); }
function burst(p, n, col = 0xffe08a){ for(let i = 0; i < n; i++){ const s = S.glow(col, .05 + Math.random()*.05); s.position.copy(p); const a = Math.random()*Math.PI*2, b = Math.random()*Math.PI;
  S.fx.push({ m: s, v: new T.Vector3(Math.cos(a)*Math.sin(b), Math.sin(a)*Math.sin(b), Math.cos(b)).multiplyScalar(.6 + Math.random()), life: .9 + Math.random()*.5 }); } }
function fx(dt){ S.fx = S.fx.filter(f => { f.life -= dt; f.v.z -= 1.2*dt; f.m.position.addScaledVector(f.v, dt); f.m.material.opacity = Math.min(1, f.life*1.5); if(f.life <= 0){ f.m.parent.remove(f.m); return false; } return true; }); }
function clearObjs(){ for(const th of S.therm) th.parts.forEach(p => p.parent && p.parent.remove(p)); S.therm = []; S.rings.forEach(m => m.parent && m.parent.remove(m)); S.rings = []; S.ringIdx = 0;
  S.gifts.forEach(g => g.m.parent && g.m.parent.remove(g.m)); S.gifts = []; S.beacon.visible = false; if(S.tgt) S.tgt.visible = false; if(S.pred) S.pred.visible = false; document.getElementById('tgtArrow').style.display = 'none'; S.target.material.opacity = 0; }
// Motorgeräusch (Elektromotor-Summen, nur bei Gas)
let eng = null; function engine(){ const AC = C.sfx.audio(); if(!eng){ const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); o.start(); o2.start(); eng = { o, o2, g }; }
  const on = C.running && S.phase === 'fly'; const th = on ? K.thr : 0; eng.o.frequency.setTargetAtTime(90 + th*260 + S.v*8, AC.currentTime, .1); eng.o2.frequency.setTargetAtTime(45 + th*130, AC.currentTime, .1); eng.g.gain.setTargetAtTime(th*.05, AC.currentTime, .15); }
function placeCam(dt){ if(!S.cam || !C.camera) return; const cam = C.camera, root = C.root;
  const eye = root.localToWorld(S.cam.pos.clone()); const want = S.plane && S.plane.visible ? S.pos.clone() : new T.Vector3(0, 0, .3); S.cam.look.lerp(want, 1 - Math.pow(.02, dt));
  // Pilot bleibt stehen, Kamera zoomt nach Entfernung (wie mit dem Auge verfolgt)
  cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(root.localToWorld(S.cam.look.clone())); const d = S.cam.look.distanceTo(S.cam.pos); cam.fov = Math.max(26, Math.min(58, 58 - (d - 2)*1.6)); cam.updateProjectionMatrix(); }
function hud(){ const m = S.mode; if(m === 'rund') C.hud(`✨ <b>${S.ringIdx || 0}</b>/10`, `<b>${S.score}</b>`); if(m === 'post') C.hud(`🎁 <b>${S.giftsLeft}</b>`, `<b>${S.score}</b>`); if(m === 'landung') C.hud(`🎯 Versuch <b>${Math.min(3, S.tries + 1)}</b>/3`, `<b>${S.score}</b>`); }
function finish(){ if(!C.running) return; sticks(false); C.sfx.win(); const b = C.best(S.mode, S.score);
  const txt = { rund: `Alle 10 Ringe in <b>${Math.round(S.t)}</b> s`, post: `<b>${S.hits}</b> Geschenke im Kamin`, landung: `Ziellande-Punkte: <b>${S.score}</b> von 300` }[S.mode];
  C.end('👑✈️', 'König der Lüfte!', `${txt}<br>Punkte: <b>${S.score}</b> · Bestleistung: <b>${b}</b><br><br>40 Jahre Hände am Knüppel – und immer noch der Beste. Frohe Weihnachten, Papa! 🎄`); }
// Raum-Modus Android (WebXR): Karte antippen, dann im ganzen Raum fliegen
async function xrStart(ctx){ await ctx.custom(async (c) => { const THREE = c.THREE;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById('ar').style.display = 'block'; document.getElementById('ar').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, .01, 60);
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: document.body } });
  renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(session);
  const ref = await session.requestReferenceSpace('local'), view = await session.requestReferenceSpace('viewer'), hit = await session.requestHitTestSource({ space: view });
  const ret = new THREE.Mesh(new THREE.RingGeometry(.04, .05, 32).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({ color: 0xffd166 })); ret.matrixAutoUpdate = false; ret.visible = false; scene.add(ret);
  let placed = false; c.xr = true; c.hint('Richte das Handy auf die Karte auf dem Tisch und tippe auf den Bildschirm', 0);
  const onFrame = (t, frame) => { if(placed || !frame) return; const r = frame.getHitTestResults(hit); if(r.length){ const p = r[0].getPose(ref); ret.visible = true; ret.matrix.fromArray(p.transform.matrix); } };
  const tick = (t, f) => { onFrame(t, f); if(!placed) session.requestAnimationFrame(tick); }; session.requestAnimationFrame(tick);
  session.addEventListener('select', () => { if(placed || !ret.visible) return; placed = true; ret.visible = false; const m = new THREE.Matrix4().copy(ret.matrix);
    const sc = .0957; m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)).multiply(new THREE.Matrix4().makeScale(sc, sc, sc)); c.root.matrix.copy(m); c.root.visible = true; c.hint(''); c.showMenu(); });
  session.addEventListener('end', () => location.reload());
  return { renderer, scene, camera, input: document.body }; }); }
const cfg = { id: 'papa', title: 'König der Lüfte', sub: 'Frohe Weihnachten, Papa! Dein Segler wartet auf der Karte – Knüppel in die Hand und ab in die Luft.', emoji: '👑✈️🎄',
  accent: '#f3d08b', button: '#a3263a', bg: '#0b1530', sky: '#14254a', ovA: 'rgba(25,45,95,.93)', ovB: 'rgba(6,10,24,.97)', v: 1, lay: true, freeAnchor: true, snow: true,
  onARClick(){ try{ if(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); }catch(e){} },
  modes: [ { id: 'rund', icon: '✨', name: 'Rundflug', desc: 'Durch 10 goldene Kranz-Ringe – Rollen, Loopings und Turns erlaubt!' },
           { id: 'post', icon: '🎁', name: 'Christkind-Luftpost', desc: 'Geschenke zielgenau in die Kamine des Dorfs werfen.' },
           { id: 'landung', icon: '🎯', name: 'Ziellandung', desc: 'Platzrunde: Queranflug, Endanflug, sanft im Kranz aufsetzen – 3 Versuche.' } ],
  game };
const ctx = startFamily(cfg);
// Sender-Mode im Menü wählbar (wird gemerkt)
document.head.insertAdjacentHTML('beforeend', `<style>.mrow{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:6px}.mbtn{font:inherit;width:46px;height:46px;border-radius:12px;border:2px solid #f3d08b;background:transparent;color:#fff;font-size:1.1em}.mbtn.on{background:#a3263a}</style>`);
document.getElementById('modes').insertAdjacentHTML('afterend', `<div class="mrow"><span style="opacity:.9">Sender-Mode:</span>${[1, 2, 3, 4].map(m => `<button class="mbtn" data-m="${m}">${m}</button>`).join('')}</div><p id="modeInfo" style="font-size:.85em;opacity:.8"></p>`);
document.querySelectorAll('.mbtn').forEach(b => b.onclick = () => { applyMode(+b.dataset.m); document.getElementById('modeInfo').textContent = modeText(); });
applyMode(MODE); document.getElementById('modeInfo').textContent = modeText();
// Raum-Modus-Knopf nur zeigen, wenn das Gerät echtes Raum-AR kann (Android/Chrome)
if(navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then(ok => { if(!ok) return;
  const b = document.createElement('button'); b.className = 'btn'; b.textContent = '🏠 Raum-Modus: im ganzen Zimmer fliegen'; b.onclick = () => { ctx.sfx.audio(); xrStart(ctx).catch(e => { console.error(e); ctx.toast('Raum-Modus geht hier nicht', 2000); }); };
  document.getElementById('bFlat').before(b); }).catch(() => {});
// Knüppel ausblenden, sobald ein Menü/Ergebnis offen ist
new MutationObserver(() => { const open = ['menu', 'res'].some(id => document.getElementById(id).style.display === 'flex'); if(open) sticks(false); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style'] });
