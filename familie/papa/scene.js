// Papa – „König der Lüfte“: der gedruckte Segler hebt von der Karte ab und wird mit zwei Knüppeln (Mode 2) geflogen.
// Kamera-AR: Start auf der Karte; verliert die Kamera die Karte, fliegt er per Lagesensor weiter durch den Raum (Handy + iPad).
// Raum-Modus (Android/WebXR): Karte auf dem Tisch antippen, dann frei im Raum fliegen.
// Ohne Kamera: Ansicht aus Pilotensicht am Rand des Flugfelds.
import { startFamily } from '../core3d.js?v=8';
const A = await (await fetch('assets.json?v=3')).json();
const IW = 1152;
let T, S = {}, C;
const ZONES = [1.1, 2.3, 3.5, 4.7, 5.9], HIT = ZONES[1], NEAR = ZONES[4];   // riesige Zielscheibe: Mitte 150, dann 100/70/45/25 Punkte   // Häuser halb so groß, Trefferzone am Kamin
// Höhe, auf der ein Geschenk aufkommt: Schneefeld
function hitHeight(x, y){ return .03; }
const G = 6, GF = 3, ROOM = 32, CEIL = 11, PSC = .6;   // GF = Schwerkraft im Flug, PSC = Modellgröße (Spannweite ≈ 1/3 Kartenbreite – maßstäblich zur Piste)
// Flugzeugtypen: Ruderwirkung (Rolle/Nicken/Gieren pro s), Schub, Widerstand, Abreißgeschwindigkeit, Höchstgeschwindigkeit, Sinken, Landegrenze
const PLANES = {   // Geschwindigkeiten in Kartenbreiten/s; Segler und Cub gutmütig und langsam, Extra und Jet schnell und spitz
  segler: { name: 'Motorsegler', icon: '🪂', roll: 1.5, pitch: 1.3, yaw: .9, thr: 3, drag: .23, vs: .8, vmax: 3.6, sink: .09, vland: 2.4, vref: 1.6, vapp: 1.9, tk: .55, banner: true, snd: 'e' },
  extra:  { name: 'Extra 330', icon: '🔴', roll: 3.2, pitch: 2.0, yaw: 1.6, thr: 4.5, drag: .35, vs: .9, vmax: 3.6, sink: .12, vland: 2.4, vref: 2, vapp: 2, tk: .75, banner: false, snd: 'k' },
  cub:    { name: 'Super Cub', icon: '🟡', roll: 1.4, pitch: 1.3, yaw: 1.1, thr: 2.8, drag: .3, vs: .7, vmax: 3, sink: .12, vland: 2.2, vref: 1.5, vapp: 1.7, tk: .6, banner: true, snd: 'k' },
  f18:    { name: 'F/A-18 Jet', icon: '✈️', roll: 2.6, pitch: 1.6, yaw: .7, thr: 6, drag: .3, vs: 1.2, vmax: 4.5, sink: .15, vland: 3, vref: 2.6, vapp: 2.7, tk: .85, banner: false, snd: 'j' } };
let PT = 'segler'; try{ const v = localStorage.getItem('mamfam_papa_plane'); if(PLANES[v]) PT = v; }catch(e){}
let P = PLANES[PT];
// ---------- Knüppel (DOM) ----------
const stickCss = `.stk{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom));width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#ffffff1a,#ffffff08 70%);border:2px solid #ffffff55;z-index:7;display:none;touch-action:none}
.stk.l{left:14px}.stk.r{right:14px}.stk i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9d6e6 60%,#7f93ad);box-shadow:0 3px 10px #0008}
.stk b{position:absolute;left:0;right:0;top:-22px;text-align:center;font:600 12px system-ui;opacity:.8;text-shadow:0 1px 3px #000}
#thrBar{position:fixed;right:170px;bottom:calc(30px + env(safe-area-inset-bottom));width:10px;height:120px;border-radius:5px;background:#0006;border:1px solid #fff5;z-index:7;display:none;overflow:hidden}
#thrBar div{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#ffd166,#f77f00)}
#gift{position:fixed;left:178px;bottom:calc(60px + env(safe-area-inset-bottom));width:64px;height:64px;border-radius:50%;border:2px solid #ffd166;background:#a3263acc;font-size:30px;z-index:7;display:none}
#xrBtn{display:none}
#gift.jetzt{background:#2a9d4a;box-shadow:0 0 0 6px #5cff7a88,0 0 24px #5cff7a;transform:scale(1.12)}
#slowBtn{position:fixed;left:50%;top:calc(54px + env(safe-area-inset-top));transform:translateX(-50%);z-index:7;display:none;padding:8px 16px;border-radius:22px;border:1px solid #fff6;background:#0009;color:#fff;font:600 15px system-ui}
#slowBtn.on{background:#2a9d4a;border-color:#9dffb4;box-shadow:0 0 14px #5cff7a88}
#tgtArrow{position:fixed;width:56px;height:56px;z-index:6;display:none;pointer-events:none}
#tgtArrow i{position:absolute;inset:0;font-style:normal;font-size:40px;line-height:56px;text-align:center;color:#ffd166;text-shadow:0 0 8px #000}`;
document.head.insertAdjacentHTML('beforeend', `<style>${stickCss}</style>`);
document.body.insertAdjacentHTML('beforeend', `<div class="stk l" id="stL"><b>Höhe · Seite</b><i></i></div><div class="stk r" id="stR"><b>Gas · Quer</b><i></i></div><div id="thrBar"><div></div></div><button id="gift">🎁</button><div id="tgtArrow"><i>➤</i></div><button id="slowBtn">🐢 Zeitlupe</button>`);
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
let EXPO = .65; try{ const v = localStorage.getItem('mamfam_papa_expo'); if(v !== null) EXPO = +v; }catch(e){}
const expo = v => { const n = 3 + Math.max(0, EXPO - .5)*8; return Math.sign(v)*((1 - EXPO)*Math.abs(v) + EXPO*Math.abs(v)**n); };   // ab 50 % wird die Kurve deutlich weicher (Exponent 3 → 5,4 bei 80 %)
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
function sticks(on){ for(const id of ['stL', 'stR', 'thrBar', 'slowBtn']) document.getElementById(id).style.display = on ? 'block' : 'none'; if(!on) document.getElementById('tgtArrow').style.display = 'none'; document.getElementById('gift').style.display = on && S.mode === 'post' ? 'block' : 'none'; }
document.getElementById('gift').addEventListener('pointerdown', e => { e.stopPropagation(); dropGift(); });
document.getElementById('slowBtn').addEventListener('pointerdown', e => { e.stopPropagation(); S.slow = !S.slow; e.currentTarget.classList.toggle('on', S.slow); e.currentTarget.textContent = S.slow ? '🐢 Zeitlupe AN' : '🐢 Zeitlupe'; C.toast(S.slow ? 'Zeitlupe: alles halb so schnell – in Ruhe sortieren' : 'Normale Geschwindigkeit', 1300); });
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
    const pl = b('platz'); S.platz = at(ctx.sprite('platz.png?v=3', pl.w, pl.h), pl.cx, pl.cy, .0005); S.platz.visible = false; root.add(S.platz);
    const sg = b('segler'); S.print = at(ctx.sprite('segler.png?v=3', sg.w, sg.h), sg.cx, sg.cy, .002); S.print.visible = false; root.add(S.print);
    const fa = b('fahne'); S.fahneTex = ctx.tex('fahne.png?v=3'); S.fahneSize = [fa.w, fa.h];
    S.printPos = px(sg.cx - 35, sg.cy + 15);   // Rumpfmitte
    // 3D-Segler (eigenes Modell: weiß, rote Randbögen, Krone am Seitenleitwerk)
    // Flugwelt: alles, was fliegt oder zur Piste gehört, hängt an FG. Ohne Kamera deckungsgleich mit der Karte; in AR wird FG weit vor den Piloten gelegt
    // und auf Raumgröße vergrößert (arPlace) – die Karte selbst bleibt, wo sie liegt.
    const LV = new T.Group(); S.LV = LV; root.add(LV); const FG = new T.Group(); S.FG = FG; LV.add(FG);   // LV: Waagrecht-Korrektur in AR (ctx.level)
    S.plane = buildPlane(PT); S.plane.visible = false; FG.add(S.plane);
    // Schleppbanner (verformbar)
    const bg = new T.PlaneGeometry(fa.w*PSC*(ctx.ar ? ARP : 1), fa.h*PSC*(ctx.ar ? ARP : 1), 16, 1); S.banner = new T.Mesh(bg, new T.MeshBasicMaterial({ map: S.fahneTex, transparent: true, side: T.FrontSide, depthWrite: false }));
    const back = S.fahneTex.clone(); back.wrapS = T.RepeatWrapping; back.repeat.x = -1; back.offset.x = 1; back.needsUpdate = true;
    S.banner.add(new T.Mesh(bg, new T.MeshBasicMaterial({ map: back, transparent: true, side: T.BackSide, depthWrite: false })));
    S.banner.frustumCulled = false; S.banner.children[0].frustumCulled = false; S.banner.visible = false; FG.add(S.banner); S.trail = [];
    // Thermik, Ringe, Ziele
    S.glow = (col, s) => { const g = new T.Sprite(new T.SpriteMaterial({ map: ctx.glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); g.scale.setScalar(s); FG.add(g); return g; };
    S.therm = []; S.rings = []; S.fx = []; S.gifts = [];
    // Abwurfziele: riesige Zielscheiben weit draußen auf dem Schneefeld (wechseln nach jedem Treffer)
    S.houses = [[-17, 15], [0, 22], [17, 14], [-22, 3], [22, 1], [-11, 21], [12, 21]].map(([x, y]) => ({ x, y, z: 0 }));
    S.beacon = new T.Mesh(new T.CylinderGeometry(.035, .035, 1.6, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    S.beacon.rotation.x = Math.PI/2; S.beacon.visible = false; FG.add(S.beacon);
    // Abwurfziel deutlich: goldene Zielscheibe am Boden (innen = Treffer, Ring = knapp), dicke Lichtsäule, großes Geschenk-Symbol oben
    const add = (m) => { m.material.transparent = true; m.material.depthWrite = false; return m; };
    S.tgt = new T.Group(); S.tgt.visible = false; FG.add(S.tgt);
    // Zielscheibe: 5 Ringe rot/weiß, gelbe Mitte; Radien = Wertungszonen
    const ringCol = [0xffd34d, 0xd8202a, 0xffffff, 0xd8202a, 0xffffff];
    ZONES.forEach((r, i) => { const r0 = i ? ZONES[i - 1] : 0; const m = add(new T.Mesh(r0 ? new T.RingGeometry(r0, r, 72) : new T.CircleGeometry(r, 72), new T.MeshBasicMaterial({ color: ringCol[i], opacity: .92 }))); m.position.z = .006 + i*.0005; S.tgt.add(m); });
    const edge = add(new T.Mesh(new T.RingGeometry(ZONES[4], ZONES[4] + .12, 96), new T.MeshBasicMaterial({ color: 0x1a1a1a, opacity: .9 }))); edge.position.z = .009; S.tgt.add(edge);
    S.tgtIn = add(new T.Mesh(new T.CircleGeometry(ZONES[0], 48), new T.MeshBasicMaterial({ color: 0xffffff, opacity: .0, blending: T.AdditiveBlending }))); S.tgtIn.position.z = .012; S.tgt.add(S.tgtIn);
    // Landepunkt-Vorhersage: zeigt am Boden, wo das Geschenk aufkäme, wenn du JETZT wirfst
    S.pred = add(new T.Mesh(new T.RingGeometry(.25, .38, 32), new T.MeshBasicMaterial({ color: 0xffffff, opacity: .9 }))); S.pred.visible = false; FG.add(S.pred);
    S.predDot = add(new T.Mesh(new T.CircleGeometry(.12, 16), new T.MeshBasicMaterial({ color: 0xffffff, opacity: .9 }))); S.pred.add(S.predDot);
    const k = A.kranz; S.kranz = px(k[0], k[1]); S.kranzR = A.kranzR/IW;
    S.target = new T.Mesh(new T.RingGeometry(S.kranzR*.9, S.kranzR*1.1, 48), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .0, blending: T.AdditiveBlending, depthWrite: false }));
    S.target.position.set(S.kranz.x, S.kranz.y, .003); FG.add(S.target);
    // Schatten (weich, wird mit der Höhe größer und blasser)
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'); const sgr = sx.createRadialGradient(64, 64, 4, 64, 64, 64); sgr.addColorStop(0, 'rgba(0,0,0,.75)'); sgr.addColorStop(.6, 'rgba(0,0,0,.35)'); sgr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sgr; sx.fillRect(0, 0, 128, 128);
    S.shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false })); S.shadow.position.z = .004; S.shadow.visible = false; FG.add(S.shadow);
    // Landebahn durch den Kranz (in Längsrichtung), Mittellinie, Schwellen, Randfeuer
    const rc = document.createElement('canvas'); rc.width = 128; rc.height = 1024; const rx = rc.getContext('2d'); rx.fillStyle = '#e9eef6'; rx.fillRect(0, 0, 128, 1024);
    rx.fillStyle = '#b9c4d6'; rx.fillRect(0, 0, 8, 1024); rx.fillRect(120, 0, 8, 1024); rx.fillStyle = '#c8202a'; for(let y = 30; y < 1000; y += 70) rx.fillRect(60, y, 8, 36);
    for(const y0 of [6, 990]) for(let x = 14; x < 114; x += 14) rx.fillRect(x, y0, 8, 28);
    const RL = 8, RW = .9; S.RL = RL; S.runway = new T.Mesh(new T.PlaneGeometry(RW, RL), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: .9, depthWrite: false }));
    S.runway.rotation.z = Math.PI/2; S.runway.position.set(S.kranz.x, S.kranz.y, .002); FG.add(S.runway);
    S.rwLights = []; for(let i = 0; i <= 12; i++) for(const side of [1, -1]){ const l = S.glow(i === 0 || i === 12 ? 0x60ff80 : 0xffd27a, .09); l.position.set(S.kranz.x - RL/2 + i*RL/12, S.kranz.y + side*(RW/2 + .03), .02); l.userData.i = i; S.rwLights.push(l); }
    // Große Landepiste für die Ziellandung, weit draußen quer vor dem Piloten (wie am Modellflugplatz)
    S.bigRW = { x: 0, y: 4.2, L: 24, W: 2.2, Z: 1.2 }; /* maßstäblich: Piste ~90 m × 10 m, Pilot ~20 m neben der Mittellinie */ S.bigRWg = new T.Group(); S.bigRWg.visible = false; FG.add(S.bigRWg);
    { const R = S.bigRW, c2 = document.createElement('canvas'); c2.width = 2048; c2.height = 256; const x2 = c2.getContext('2d');
      x2.fillStyle = '#4c5866'; x2.fillRect(0, 0, 2048, 256); x2.fillStyle = '#eef2f8'; x2.fillRect(0, 10, 2048, 8); x2.fillRect(0, 238, 2048, 8);
      for(let i = 40; i < 2008; i += 90) x2.fillRect(i, 122, 48, 12);
      for(const x0 of [14, 1990]) for(let y = 30; y < 230; y += 22) x2.fillRect(x0, y, 44, 12);
      x2.fillStyle = '#f3d08b'; x2.beginPath(); x2.arc(1024, 128, 104, 0, 7); x2.lineWidth = 10; x2.strokeStyle = '#f3d08b'; x2.stroke(); x2.font = 'bold 70px serif'; x2.textAlign = 'center'; x2.fillText('♛', 1024, 152);
      const rw = new T.Mesh(new T.PlaneGeometry(R.L, R.W), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c2) })); rw.position.set(R.x, R.y, .006); S.bigRWg.add(rw);
      for(let i = 0; i <= 16; i++) for(const sd of [1, -1]){ const l = S.glow(i === 0 || i === 16 ? 0x60ff80 : 0xffd27a, .22); l.position.set(R.x - R.L/2 + i*R.L/16, R.y + sd*(R.W/2 + .12), .05); l.userData.i = i; S.bigRWg.add(l); S.rwLights.push(l); }
      for(const sd of [1, -1]){ const wind = new T.Mesh(new T.ConeGeometry(.12, .5, 10, 1, true), new T.MeshBasicMaterial({ color: 0xff7a1a, side: T.DoubleSide })); wind.rotation.z = Math.PI/2; wind.position.set(R.x + sd*(R.L/2 + 1), R.y + R.W/2 + 1, 1.1); S.bigRWg.add(wind);
        const pole = new T.Mesh(new T.CylinderGeometry(.02, .02, 1.2), new T.MeshStandardMaterial({ color: 0xdddddd })); pole.rotation.x = Math.PI/2; pole.position.set(R.x + sd*(R.L/2 + 1) + .3, R.y + R.W/2 + 1, .6); S.bigRWg.add(pole); } }
    // Ohne Kamera: Schneefeld, ferne Tannen, Pilotensicht
    if(!ctx.ar){
      const ground = new T.Mesh(new T.CircleGeometry(60, 64), new T.MeshStandardMaterial({ color: 0x9fb0cc, roughness: 1 })); ground.position.z = -.004; root.add(ground);
      const tree = new T.ConeGeometry(.5, 1.8, 7), tm = new T.MeshStandardMaterial({ color: 0x1d3b33, roughness: .9 }), sm = new T.MeshStandardMaterial({ color: 0xffffff });
      for(let i = 0; i < 90; i++){ const a = Math.random()*Math.PI*2, r = 22 + Math.random()*30, s = .8 + Math.random()*1.4; const m = new T.Mesh(tree, tm); m.rotation.x = Math.PI/2; m.position.set(Math.cos(a)*r, Math.sin(a)*r, .9*s); m.scale.setScalar(s); root.add(m);
        const cap = new T.Mesh(new T.ConeGeometry(.22, .6, 7), sm); cap.rotation.x = Math.PI/2; cap.position.set(m.position.x, m.position.y, 1.55*s); cap.scale.setScalar(s); root.add(cap); }
      ctx.scene.fog = new T.Fog(0x0b1830, 14, 55); ctx.camera.fov = 55; ctx.camera.far = 120; ctx.camera.updateProjectionMatrix();
      S.cam = { pos: new T.Vector3(0, -7, 1), look: new T.Vector3(0, 0, .3) };   // Pilot steht seitlich der Landebahn
      placeCam(1);
    }
    resetFlight(true);
  },
  idle(dt, t){ if(!C.ar) placeCam(dt); fx(dt); },
  start(mode, ctx){
    S.mode = mode; S.score = 0; S.t = 0; S.crashT = 0; S.landed = 0; S.tries = 0; S.giftsLeft = 8; S.hits = 0;
    clearObjs(); resetFlight(false); if(mode === 'landung'){ approachStart(); } else groundStart();
    if(mode === 'rund'){ makeThermals(); makeRings(); ctx.hint(modeText() + ' Dein Flugzeug steht auf der Piste: Gas langsam hoch, bei genug Fahrt Höhe ziehen. Dann durch die goldenen Ringe – Thermik (Funkeln) trägt dich nach oben!', 8000); }
    if(mode === 'post'){ makeThermals(); nextHouse(); ctx.hint('Erst starten: Gas hoch, bei genug Fahrt Höhe ziehen. Weit draußen liegt eine riesige Zielscheibe im Schnee (der Pfeil am Rand zeigt die Richtung). Der weiße Kreis zeigt, wo dein Geschenk landet – wird er GRÜN, drück 🎁! Die Mitte gibt die meisten Punkte.', 9500); }
    if(ctx.ar) arPlace();
    const big = mode === 'landung' || ctx.ar;   // in AR startet und landet man immer auf der großen Piste weit draußen
    S.bigRWg.visible = big;
    S.runway.visible = !big; S.rwLights.forEach(l => { if(l.parent !== S.bigRWg) l.visible = !big; });
    if(mode === 'landung'){ S.target.position.set(S.bigRW.x, S.bigRW.y, .012); S.target.scale.setScalar(S.bigRW.Z/S.kranzR); }
    else { S.target.position.set(S.kranz.x, S.kranz.y, .003); S.target.scale.setScalar(1); }
    sticks(true); hud();
  },
  update(dt, t, ctx){
    const rdt = dt; if(S.slow) dt *= .5;   // Zeitlupe: Flugzeug, Ruder, Geschenke, Thermik – alles halb so schnell
    S.t += dt;
    if(S.phase === 'lift') liftOff(dt);
    else if(S.phase === 'ground') groundRoll(dt);
    else if(S.phase === 'hold'){ if(Math.abs(K.ail) + Math.abs(K.ele) + Math.abs(K.rud) > .12 || Math.abs(K.thr - S.thr0) > .05){ S.phase = 'fly'; C.hint(''); } }
    else if(S.phase === 'fly') fly(dt);
    else if(S.phase === 'crash'){ S.crashT -= dt; if(S.crashT <= 0){ if(S.mode === 'landung' && S.tries >= 3) return finish(); resetFlight(false); if(S.mode === 'landung') approachStart(); else groundStart(); } }
    else if(S.phase === 'landed'){ S.v *= Math.pow(.15, dt); S.pos.addScaledVector(fwd(), S.v*dt); S.pos.z = S.plane.userData.gh1; S.landT -= dt; if(S.landT <= 0){ if(S.mode === 'landung' && S.tries < 3){ resetFlight(false); approachStart(); } else if(S.mode === 'landung') finish(); else { S.phase = 'ground'; S.v = 0; S.banner.visible = false; S.rotHint = 0; } } }
    pose(); banner(dt); thermals(dt, t); rings(dt, t); gifts(dt); beacon(t); fx(dt);
    if(!ctx.ar) placeCam(rdt); else if(ctx.level) ctx.level(S.LV, rdt);
    arrow();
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
  const dk = new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .7 });   // Fahrwerk: Einziehrad unter dem Rumpf, Sporn am Heck
  const wl = new T.Mesh(new T.CylinderGeometry(.018, .018, .011, 18), dk); wl.position.set(.035, 0, -.04); g.add(wl);
  const wb = new T.Mesh(new T.BoxGeometry(.03, .016, .012), white); wb.position.set(.035, 0, -.027); g.add(wb);
  const sk = new T.Mesh(new T.BoxGeometry(.016, .004, .012), dk); sk.position.set(-.3, 0, -.008); g.add(sk);
  g.scale.setScalar(PSC);
  // Positionslichter (nachts)
  g.userData.lights = [[0xff3040, .03, .45], [0x30ff60, .03, -.45], [0xffffff, -.42, 0]].map(([c, xx, yy]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.position.set(xx/1.5, yy/1.5, .02); s.scale.setScalar(.06); g.add(s); return s; });
  return g;
}
// ---------- weitere Flugzeuge (vorn +X, oben +Z), Größe passend zum Segler ----------
function lights(g, span, tail){ g.userData.lights = [[0xff3040, 0, span], [0x30ff60, 0, -span], [0xffffff, -tail, 0]].map(([c, xx, yy]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.position.set(xx, yy, .02); s.scale.setScalar(.06); g.add(s); return s; }); }
const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .45, ...o });
function lathe(prof, mat, seg = 22){ const m = new T.Mesh(new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), seg), mat); m.rotation.z = -Math.PI/2; return m; }
function wingShape(root, tip, span, sweep, th, mat, side){ const sh = new T.Shape(); sh.moveTo(root/2, 0); sh.lineTo(root/2 - sweep, span*side); sh.lineTo(root/2 - sweep - tip, span*side); sh.lineTo(-root/2, 0); sh.closePath();
  return new T.Mesh(new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }), mat); }
function finShape(root, tip, h, sweep, th, mat){ const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(root, 0); sh.lineTo(root - sweep, h); sh.lineTo(root - sweep - tip, h); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(Math.PI/2); g.translate(0, th/2, 0); return new T.Mesh(g, mat); }
function prop(g, x, r, mat){ const p = new T.Group(); p.position.x = x; for(let i = 0; i < 2; i++){ const b = new T.Mesh(new T.BoxGeometry(.004, r*2, .012), mat); b.rotation.x = i*Math.PI/2; p.add(b); }
  const disc = new T.Mesh(new T.CircleGeometry(r, 24), new T.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: .12, side: T.DoubleSide, depthWrite: false })); disc.rotation.y = Math.PI/2; p.add(disc); g.add(p); g.userData.prop = p; }
function controls(g, rx, rz, rh, ex, ez, ew, mat){ const rG = new T.Group(); rG.position.set(rx, 0, rz); const r = new T.Mesh(new T.BoxGeometry(.03, .004, rh), mat); r.position.set(-.015, 0, rh/2); rG.add(r); g.add(rG); g.userData.rudder = rG;
  const eG = new T.Group(); eG.position.set(ex, 0, ez); const e = new T.Mesh(new T.BoxGeometry(.02, ew, .004), mat); e.position.x = -.01; eG.add(e); g.add(eG); g.userData.elev = eG; }
function buildExtra(){ // Extra 330: runde Motorhaube, schlanker Rumpf, gerader Trapezflügel (Mitteldecker) mit rotem Sonnenstrahlen-Design, Blasenhaube, hohes Seitenleitwerk, Radverkleidungen, Spornrad, Dreiblatt-Prop
  const g = new T.Group(), rd = M(0xd0182a, { emissive: 0x3a0006, emissiveIntensity: .5 }), dk = M(0x1c1c1c), gl = M(0x4a6f9c, { roughness: .05, metalness: .4, emissive: 0x1a3050, emissiveIntensity: .6 });
  const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#f6f6f8'; x.fillRect(0, 0, w, h); x.fillStyle = '#d0182a'; fn(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const skin = map => new T.MeshStandardMaterial({ map, roughness: .4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25 });
  // Rumpf als Rotationskörper mit gleichmäßiger Teilung (für die Bemalung): rote Haube vorn, rote Strahlen nach hinten
  const N = 32, prof = []; for(let i = 0; i <= N; i++){ const t = i/N, y = -.24 + t*.39; let r = .007 + .03*Math.min(1, Math.pow(t/.78, .8)); if(t > .86){ const k = (t - .86)/.14; r = .037*Math.sqrt(Math.max(0, 1 - k*k)); } prof.push([r, y]); }
  const fusTex = paint(512, 512, (x, w, h) => { x.fillRect(0, 0, w, h*.15);
    for(const u0 of [.25, .75]) for(const [du, v1, wd] of [[0, .3, .1], [-.15, .55, .035], [.15, .55, .035]]){ x.beginPath(); x.moveTo((u0 + du - wd)*w, h*.15); x.lineTo((u0 + du*1.4)*w, (1 - v1)*h); x.lineTo((u0 + du + wd)*w, h*.15); x.closePath(); x.fill(); } });
  const fus = lathe(prof, skin(fusTex), 32); fus.scale.set(.86, 1, 1); g.add(fus);
  const spin = lathe([[0, 0], [.018, .002], [.014, .022], [0, .042]], M(0xf6f6f8)); spin.position.x = .15; g.add(spin);
  { const p = new T.Group(); p.position.x = .16; for(let i = 0; i < 3; i++){ const b = new T.Mesh(new T.BoxGeometry(.004, .07, .013), dk); b.position.y = .035; const a = new T.Group(); a.rotation.x = i*Math.PI*2/3; a.add(b); p.add(a); }
    const disc = new T.Mesh(new T.CircleGeometry(.072, 24), new T.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: .12, side: T.DoubleSide, depthWrite: false })); disc.rotation.y = Math.PI/2; p.add(disc); g.add(p); g.userData.prop = p; }
  const can = new T.Mesh(new T.SphereGeometry(.022, 18, 12), gl); can.scale.set(3.1, .85, .95); can.position.set(-.005, 0, .03); g.add(can);
  // Flügel: gerade Vorderkante, Trapez nach hinten, oben + unten Sonnenstrahlen
  const wTex = paint(256, 256, (x, w, h) => { for(let i = 0; i < 4; i++){ const a0 = i*.25, a1 = a0 + .12; x.beginPath(); x.moveTo(w*.62, h); x.lineTo(w*(1 - a0), 0); x.lineTo(w*(1 - a1), 0); x.closePath(); x.fill(); } x.fillRect(0, 0, w, h*.06); });
  for(const sd of [1, -1]){ const sh = new T.Shape(); sh.moveTo(.055, 0); sh.lineTo(.045, .205*sd); sh.lineTo(-.012, .205*sd); sh.lineTo(-.05, 0); sh.closePath();
    const w = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false }), M(0xf6f6f8, { emissive: 0x404858, emissiveIntensity: .5 })); w.position.set(.045, 0, -.012); g.add(w);
    for(const zz of [.0085, -.0005]){ const dg = new T.ShapeGeometry(sh), uv = dg.attributes.uv, ps = dg.attributes.position; for(let i = 0; i < ps.count; i++) uv.setXY(i, (ps.getX(i) + .05)/.105, Math.abs(ps.getY(i))/.205);
      const dm = new T.Mesh(dg, new T.MeshStandardMaterial({ map: wTex, roughness: .4, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: wTex, emissiveIntensity: .25 })); dm.position.set(.045, 0, -.012 + zz); g.add(dm); }
    const hs = wingShape(.06, .036, .088, .02, .005, rd, sd); hs.position.set(-.2, 0, -.002); g.add(hs);
    // Hauptfahrwerk: Federbein schräg nach außen, rote Radverkleidung, Rad
    const leg = new T.Mesh(new T.BoxGeometry(.012, .005, .066), dk); leg.position.set(.075, .043*sd, -.05); leg.rotation.x = .78*sd; g.add(leg);
    const pant = new T.Mesh(new T.SphereGeometry(.012, 14, 10), rd); pant.scale.set(2.4, .65, .95); pant.position.set(.072, .068*sd, -.075); g.add(pant);
    const wl = new T.Mesh(new T.CylinderGeometry(.011, .011, .007, 14), dk); wl.position.set(.072, .068*sd, -.08); g.add(wl); }
  const finS = new T.Shape(); finS.moveTo(0, 0); finS.lineTo(.075, 0); finS.lineTo(.052, .07); finS.quadraticCurveTo(.045, .1, .02, .1); finS.lineTo(0, .1); finS.closePath();
  const fg = new T.ExtrudeGeometry(finS, { depth: .005, bevelEnabled: false }); fg.rotateX(Math.PI/2); fg.translate(0, .0025, 0); const fin = new T.Mesh(fg, M(0xf6f6f8, { emissive: 0x404858, emissiveIntensity: .5 })); fin.position.set(-.24, 0, .006); g.add(fin);
  const tw = new T.Mesh(new T.SphereGeometry(.007, 8, 6), dk); tw.position.set(-.215, 0, -.02); g.add(tw);
  const twl = new T.Mesh(new T.BoxGeometry(.004, .003, .014), dk); twl.position.set(-.212, 0, -.011); g.add(twl);
  controls(g, -.24, .006, .1, -.2, -.002, .17, rd); g.scale.setScalar(PSC); lights(g, .205, .26); return g; }
function buildCub(){ // Piper Super Cub: gelber Schulterdecker mit Streben, großen Rädern und Spornrad
  const g = new T.Group(), ye = M(0xffcf1f, { emissive: 0x5a4200, emissiveIntensity: .6 }), bk = M(0x161616), gl = M(0x24344e, { roughness: .1, metalness: .5 });
  g.add(lathe([[0, -.19], [.012, -.18], [.024, -.12], [.034, -.04], [.036, .04], [.032, .11], [.024, .15], [.016, .16], [0, .162]], ye));
  const cab = new T.Mesh(new T.BoxGeometry(.09, .05, .04), gl); cab.position.set(.06, 0, .03); g.add(cab); prop(g, .17, .065, bk);
  const nose = new T.Mesh(new T.CylinderGeometry(.016, .02, .02, 14), bk); nose.rotation.z = Math.PI/2; nose.position.x = .162; g.add(nose);
  for(const sd of [1, -1]){ const w = wingShape(.085, .085, .3, 0, .009, ye, sd); w.position.set(.1, 0, .05); g.add(w);
    const tip = new T.Mesh(new T.BoxGeometry(.085, .01, .01), bk); tip.position.set(.058, .3*sd, .054); g.add(tip);
    const strut = new T.Mesh(new T.CylinderGeometry(.002, .002, .2), bk); strut.position.set(.06, .09*sd, .005); strut.rotation.x = -1.15*sd; g.add(strut);
    const wheel = new T.Mesh(new T.CylinderGeometry(.026, .026, .014, 18), bk); wheel.position.set(.1, .055*sd, -.075); g.add(wheel);
    const leg = new T.Mesh(new T.BoxGeometry(.008, .006, .055), bk); leg.position.set(.1, .035*sd, -.05); leg.rotation.x = -.6*sd; g.add(leg);
    const hs = wingShape(.045, .03, .085, .01, .005, ye, sd); hs.position.set(-.16, 0, .0); g.add(hs); }
  const stripe = new T.Mesh(new T.BoxGeometry(.3, .073, .006), bk); stripe.position.set(-.01, 0, .0); g.add(stripe);
  const tw = new T.Mesh(new T.SphereGeometry(.008, 8, 6), bk); tw.position.set(-.18, 0, -.02); g.add(tw);
  const fin = finShape(.05, .03, .065, .015, .005, ye); fin.position.set(-.19, 0, .008); g.add(fin);
  controls(g, -.19, .01, .065, -.165, .002, .16, ye); g.scale.setScalar(PSC); lights(g, .2, .2); return g; }
function buildF18(){ // F/A-18: grauer Jet, gepfeilte Flügel, zwei schräge Seitenleitwerke, zwei Düsen mit Nachbrenner
  const g = new T.Group(), gr = M(0x8a96a6, { emissive: 0x2a3240, emissiveIntensity: .6, metalness: .3 }), dg = M(0x5a6472), gl = M(0xc8a24a, { roughness: .1, metalness: .8 });
  g.add(lathe([[0, -.25], [.03, -.24], [.034, -.12], [.03, 0], [.024, .12], [.014, .22], [.004, .28], [0, .29]], gr));
  const can = new T.Mesh(new T.SphereGeometry(.018, 14, 10), gl); can.scale.set(2.8, .9, .9); can.position.set(.13, 0, .022); g.add(can);
  for(const sd of [1, -1]){ const w = wingShape(.16, .05, .2, .11, .006, gr, sd); w.position.set(-.02, 0, -.004); g.add(w);
    const lex = wingShape(.12, .0, .04, .1, .006, gr, sd); lex.position.set(.1, 0, -.003); g.add(lex);
    const hs = wingShape(.08, .03, .09, .05, .005, dg, sd); hs.position.set(-.215, 0, -.006); g.add(hs);
    const fin = finShape(.085, .035, .085, .05, .004, gr); fin.position.set(-.235, .03*sd, .012); fin.rotation.x = -.35*sd; g.add(fin);
    const noz = new T.Mesh(new T.CylinderGeometry(.016, .018, .04, 14), dg); noz.rotation.z = Math.PI/2; noz.position.set(-.255, .016*sd, -.002); g.add(noz);
    const ab = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: 0xff9a40, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); ab.position.set(-.29, .016*sd, -.002); ab.scale.setScalar(.05); g.add(ab); (g.userData.ab = g.userData.ab || []).push(ab);
    const intake = new T.Mesh(new T.BoxGeometry(.06, .02, .024), dg); intake.position.set(.03, .032*sd, -.014); g.add(intake); }
  for(const [x, y, len] of [[.17, 0, .04], [-.07, .045, .036], [-.07, -.045, .036]]){ const leg = new T.Mesh(new T.CylinderGeometry(.003, .003, len), dg); leg.rotation.x = Math.PI/2; leg.position.set(x, y, -.02 - len/2); g.add(leg);
    const w = new T.Mesh(new T.CylinderGeometry(.011, .011, .008, 14), M(0x161616)); w.position.set(x, y, -.02 - len); g.add(w); }
  const rG = new T.Group(); rG.position.set(-.26, 0, .01); g.add(rG); g.userData.rudder = rG;
  const eG = new T.Group(); eG.position.set(-.24, 0, -.006); g.add(eG); g.userData.elev = eG;
  g.scale.setScalar(PSC); lights(g, .2, .3); return g; }
const ARP = 2.8;   // AR: Flugzeug (und Banner) im Raum größer, damit man es weit draußen gut erkennt
function buildPlane(t){ const g = t === 'extra' ? buildExtra() : t === 'cub' ? buildCub() : t === 'f18' ? buildF18() : buildGlider(); if(C && C.ar) g.scale.multiplyScalar(ARP); gearUp(g); return g; }
// Fahrwerk: tiefsten Punkt (ohne Propeller/Lichter) je Nicklage messen; Standlage = Lage mit kleinster Höhe (Haupt- und Spornrad berühren beide den Boden)
function gearUp(g){ const h = p => { g.rotation.set(0, -p, 0); g.updateMatrixWorld(true); const b = new T.Box3();
    g.traverse(o => { if(!o.isMesh) return; let q = o; while(q && q !== g){ if(q === g.userData.prop) return; q = q.parent; } b.expandByObject(o); }); return -b.min.z; };
  let gp = 0, best = h(0); for(let p = .01; p <= .4; p += .01){ const v = h(p); if(v < best - 1e-6){ best = v; gp = p; } }
  const bb = new T.Box3(); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); g.traverse(o => { if(o.isMesh) bb.expandByObject(o); }); g.userData.span = bb.max.y - bb.min.y; g.userData.gp = gp; g.userData.gh1 = best + .002; g.userData.gh0 = h(0) + .002; g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); }
function setPlane(t){ PT = t; P = PLANES[t]; try{ localStorage.setItem('mamfam_papa_plane', t); }catch(e){}
  if(S.plane){ const vis = S.plane.visible; S.plane.parent && S.plane.parent.remove(S.plane); S.plane = buildPlane(t); S.plane.visible = vis; S.FG.add(S.plane); } }
function resetFlight(first){ S.pos = new T.Vector3(S.printPos.x, S.printPos.y, .01); S.yaw = 0.12; S.pitch = .1; S.roll = 0; S.v = 0; S.landed = 0; setQ();
  S.print.visible = true; S.print.material.opacity = 1; S.platz.visible = false; S.plane.visible = false; S.banner.visible = false; S.trail = []; if(first){ S.print.visible = false; } }
function approachStart(){ // Queranflug weit draußen, dann selbst in den Endanflug auf die große Piste eindrehen
  const end = Math.random() < .5 ? 1 : -1, side = C.ar ? 1 : Math.random() < .5 ? 1 : -1, R = S.bigRW;   // AR: Gegenanflug hinter der Piste, nie neben dem Piloten
  S.pos.set(R.x + end*(R.L/2 + 9), R.y + side*7, 2.6); S.yaw = side > 0 ? -Math.PI/2 : Math.PI/2; S.pitch = -.06; S.roll = 0; S.v = P.vapp; setQ();
  K.thr = .35; thrY = .3; setThrKnob(); S.thr0 = K.thr; S.phase = 'hold';
  S.print.visible = false; S.platz.visible = true; S.plane.visible = true; S.banner.visible = P.banner; S.trail = []; S.target.material.opacity = .8;
  C.hint('Das Flugzeug wartet im Queranflug – sobald du einen Knüppel bewegst, geht es los. In Ruhe auf die Achse der großen Piste eindrehen, dann Endanflug – mit Gas die Höhe halten, über dem goldenen Aufsetzpunkt Gas raus und aufsetzen.', 6000); }
window.__papaS = S;   // nur zur Fehlersuche im Browser
function groundStart(){ // Flugzeug steht am Anfang der Kartenpiste (AR: der großen Piste weit draußen), Gas zu – starten tut der Pilot selbst
  const k = S.kranz, R = S.bigRW; S.rotHint = 0; if(C.ar) S.pos.set(R.x - R.L*.3, R.y, S.plane.userData.gh1); else S.pos.set(k.x - S.RL/2 + .5, k.y, S.plane.userData.gh1); S.yaw = 0; S.pitch = S.plane.userData.gp; S.roll = 0; S.v = 0; setQ(); S.phase = 'ground';
  K.thr = 0; thrY = 1; setThrKnob();
  S.print.visible = false; S.platz.visible = true; S.plane.visible = true; S.banner.visible = false; S.trail = [];
  C.hint((C.ar ? 'Dein Flugzeug ist von der Karte auf die große Piste weit vor dir gerollt (Pfeil am Rand zeigt hin). ' : '') + 'Dein Flugzeug steht startbereit auf der Piste. Gas langsam hochschieben, mit dem Seitenruder geradeaus rollen und bei genug Fahrt Höhe ziehen – dann hebt es ab.', 7000); }
function groundRoll(dt){ // Rollen am Boden: Gas, Rollreibung, Seitenruder lenkt; Abheben erst mit Fahrt UND gezogenem Höhenruder
  S.v += (K.thr*P.thr*.35 - P.drag*S.v*S.v*1.5 - (S.v > 0 ? P.thr*.05 : 0))*dt;   // am Boden sanfter beschleunigen (Rollwiderstand) S.v = Math.max(0, Math.min(P.vmax, S.v));
  S.yaw -= K.rud*1.3*Math.min(1, S.v/.5)*dt; const tl = Math.max(0, Math.min(1, 1 - S.v/(P.vs*1.15))); S.pitch = S.plane.userData.gp*tl; S.roll = 0; setQ();   // Spornradler: Schwanz hebt sich mit der Fahrt
  S.pos.addScaledVector(new T.Vector3(Math.cos(S.yaw), Math.sin(S.yaw), 0), S.v*dt); const ud = S.plane.userData; S.pos.z = ud.gh0 + (ud.gh1 - ud.gh0)*tl;
  const rr = Math.hypot(S.pos.x, S.pos.y); if(rr > ROOM - 1){ S.pos.multiplyScalar((ROOM - 1)/rr); S.v = Math.min(S.v, .3); if(!S.edgeHint){ S.edgeHint = 1; C.toast('Ende der Wiese – Gas raus, mit Seitenruder umdrehen', 1600); } } else S.edgeHint = 0;
  if(S.v > P.vs*1.25 && K.ele > .2){ S.phase = 'fly'; S.pitch = .1 + K.ele*.1; S.pos.z = S.plane.userData.gh0 + .03; setQ(); S.banner.visible = P.banner; S.trail = []; C.sfx.noise(.4, .1, 900); }
  else if(S.v > P.vs*1.25 && !S.rotHint){ S.rotHint = 1; C.toast('Genug Fahrt – jetzt Höhe ziehen!', 1200); } }
function liftOff(dt){ S.liftT += dt; const a = Math.min(1, S.liftT/1.6), e = a*a*(3 - 2*a);
  S.print.visible = a < .25; S.print.material.opacity = 1 - a*4; S.platz.visible = true; S.plane.visible = a > .12; S.banner.visible = P.banner && a > .2;
  S.pos.set(S.printPos.x - e*.6, S.printPos.y + e*.3, .01 + e*1.4); S.pitch = .35*(1 - e) + .05; S.yaw = Math.PI - .12 - e*.5; S.roll = Math.sin(a*Math.PI)*.35; S.v = 1 + e*3.5; setQ();   // gedruckter Segler fliegt nach links
  if(S.liftT < .05) C.sfx.noise(.6, .12, 800);
  if(a >= 1){ S.phase = 'fly'; K.thr = .55; thrY = -.1; setThrKnob(); if(S.mode === 'landung'){ approachStart(); } } }
// Lage als Quaternion (erlaubt Rollen, Loopings, Turns); yaw/pitch/roll werden daraus abgeleitet
const AX = () => new T.Vector3(1, 0, 0), AY = () => new T.Vector3(0, 1, 0), AZ = () => new T.Vector3(0, 0, 1);
function setQ(){ S.Q = S.Q || new T.Quaternion(); S.Q.setFromEuler(new T.Euler(S.roll, -S.pitch, S.yaw, 'ZYX')); }
function fromQ(){ const f = AX().applyQuaternion(S.Q), u = AZ().applyQuaternion(S.Q), l = AY().applyQuaternion(S.Q);
  S.yaw = Math.atan2(f.y, f.x); S.pitch = Math.asin(Math.max(-1, Math.min(1, f.z))); S.roll = Math.atan2(l.z, u.z); S.up = u; }
function fwd(){ if(!S.Q) setQ(); return AX().applyQuaternion(S.Q); }
function fly(dt){
  const thr = K.thr, sf = Math.max(.35, Math.min(1.3, S.v/P.vref)), q = new T.Quaternion();
  // Ruder wirken im Flugzeug-Koordinatensystem: Quer = Rolle, Höhe = Nicken, Seite = Gieren
  S.Q.multiply(q.setFromAxisAngle(AX(), K.ail*P.roll*sf*dt));
  S.Q.multiply(q.setFromAxisAngle(AY(), -K.ele*P.pitch*sf*dt));
  S.Q.multiply(q.setFromAxisAngle(AZ(), -K.rud*P.yaw*sf*dt));
  fromQ(); const u = S.up, f = fwd();
  // Kurvenflug: Schräglage dreht den Segler (nur in Normallage), Rückenflug ohne Effekt
  if(u.z > .05) S.Q.premultiply(q.setFromAxisAngle(AZ(), -GF*Math.sin(S.roll)*u.z/Math.max(.8, S.v)*P.tk*dt));
  // Strömungsabriss: Nase fällt
  if(S.v < P.vs){ const ax = new T.Vector3().crossVectors(f, AZ()); if(ax.lengthSq() > 1e-4){ S.Q.premultiply(q.setFromAxisAngle(ax.normalize(), (P.vs - S.v)*1.6*dt)); }
    if(!S.stallWarn){ S.stallWarn = true; C.toast('Strömungsabriss!', 700); } } else S.stallWarn = false;
  // Grenze des Fluggebiets: sanft zurückdrehen
  const r = Math.hypot(S.pos.x, S.pos.y); if(r > ROOM){ const want = Math.atan2(-S.pos.y, -S.pos.x); let d = want - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.Q.premultiply(q.setFromAxisAngle(AZ(), d*1.2*dt)); if(!S.farWarn){ S.farWarn = 1; C.toast('Zu weit weg – zurück!', 800); } } else S.farWarn = 0;
  S.Q.normalize(); fromQ(); const F = fwd();
  S.v += (thr*P.thr - P.drag*S.v*S.v - GF*F.z)*dt; S.v = Math.max(0, Math.min(P.vmax, S.v));
  const vel = F.clone().multiplyScalar(S.v); vel.z -= P.sink + (1 - Math.max(0, S.up.z))*.25 + (S.v < P.vs ? (P.vs - S.v)*.8 : 0); vel.z += lift(S.pos)*Math.max(0, S.up.z);
  if(S.pos.z > CEIL) vel.z = Math.min(vel.z, -.2);
  S.pos.addScaledVector(vel, dt);
  // Boden
  if(S.pos.z <= S.plane.userData.gh0){ const vz = vel.z, onCard = C.ar ? Math.abs(S.pos.x - S.bigRW.x) < S.bigRW.L/2 && Math.abs(S.pos.y - S.bigRW.y) < S.bigRW.W/2 + .3 : Math.abs(S.pos.x) < .55 && Math.abs(S.pos.y) < .8;
    if(vz > -.8 && S.up.z > .85 && S.v < P.vland && F.z > -.35){ landing(onCard); } else crash(); }
}
function lift(p){ let l = 0; for(const th of S.therm){ const d = Math.hypot(p.x - th.x, p.y - th.y); if(d < th.r) l += th.s*(1 - d/th.r)*(p.z < 12 ? 1 : .3); } return l; }
function landing(onCard){ S.phase = 'landed'; S.landT = 2.2; S.roll = 0; S.yaw = Math.atan2(fwd().y, fwd().x); S.pitch = S.plane.userData.gp; S.pos.z = S.plane.userData.gh1; setQ(); C.sfx.noise(.5, .15, 600);
  if(S.mode === 'landung'){ S.tries++; const R = S.bigRW, d = Math.hypot(S.pos.x - R.x, S.pos.y - R.y), onRW = Math.abs(S.pos.x - R.x) < R.L/2 + .3 && Math.abs(S.pos.y - R.y) < R.W/2 + .35;
    const pts = !onRW ? 0 : d < R.Z ? 100 : Math.max(10, Math.round(100 - (d - R.Z)*8));
    S.score += pts; C.toast(pts >= 100 ? 'Volltreffer im Aufsetzpunkt! +100' : pts > 0 ? 'Gelandet! +' + pts : 'Neben der Piste gelandet', 1400); if(pts >= 100) C.sfx.win(); else C.sfx.catch(); burst(S.pos, pts >= 100 ? 30 : 10); }
  else { C.toast(onCard ? (C.ar ? 'Schöne Landung auf der Piste! ✈️' : 'Schöne Landung auf der Karte! ✈️') : 'Sauber gelandet!', 1300); if(onCard){ S.score += 25; C.sfx.catch(); } }
  hud(); }
function crash(){ S.phase = 'crash'; S.crashT = 1.6; S.v = 0; S.pos.z = .03; C.sfx.noise(.5, .35, 300); C.toast('Bruchlandung! 💥', 900); burst(S.pos, 18, 0xffffff); S.plane.rotation.y += .6;
  if(S.mode === 'landung') S.tries++; hud(); }
// Leuchtpunkt um das Flugzeug, wenn es weit weg und klein ist (bleibt auf dem Bildschirm etwa gleich groß)
function mark(){ if(!S.mark){ S.mark = S.glow(0xfff1c4, .3); } const m = S.mark, cam = C.camera; if(!cam || !S.plane.visible || S.phase === 'crash'){ m.visible = false; return; }
  const d = S.FG.worldToLocal(cam.getWorldPosition(new T.Vector3())).distanceTo(S.pos); m.visible = d > 5; m.position.copy(S.pos); m.scale.setScalar(d*.05); m.material.opacity = Math.min(.55, (d - 5)/10); }
function shadow(){ const sh = S.shadow; sh.visible = S.plane.visible && S.pos.z < 14; if(!sh.visible) return; const h = Math.max(0, S.pos.z);
  sh.position.x = S.pos.x + h*.15; sh.position.y = S.pos.y + h*.1; sh.rotation.z = S.yaw; const sp = S.plane.userData.span || .36; sh.scale.set(sp*1.05 + h*.05, sp + h*.05, 1); sh.material.opacity = Math.max(.15, 1 - h/6); }
function rwBlink(){ S.rwLights.forEach(l => { const k = ((S.t || 0)*2.2 - l.userData.i/6) % 1; l.material.opacity = .55 + (k < .12 ? .45 : 0); }); }
function pose(){ shadow(); rwBlink(); mark(); const p = S.plane; p.position.copy(S.pos); p.quaternion.copy(S.Q); if(p.userData.rudder) p.userData.rudder.rotation.z = -K.rud*.6; if(p.userData.elev) p.userData.elev.rotation.y = K.ele*.4; if(S.phase === 'crash') p.rotateX(1.2);
  const night = p.userData.lights; const bl = (S.t*1.3) % 1 < .12; night[2].material.opacity = bl ? 1 : .15;
  if(p.userData.prop) p.userData.prop.rotation.x += (S.phase === 'fly' || S.phase === 'ground' || S.phase === 'hold' ? 4 + K.thr*60 : 0)*.016;
  if(p.userData.ab) p.userData.ab.forEach(a => { const k = S.phase === 'fly' || S.phase === 'ground' || S.phase === 'hold' ? K.thr : 0; a.scale.setScalar(.03 + k*.09*(0.85 + Math.random()*.3)); a.material.opacity = .3 + k*.7; }); }
function banner(dt){ if(!S.banner.visible) return; S.trail.unshift(S.pos.clone().addScaledVector(fwd(), -.2*(C.ar ? ARP : 1))); if(S.trail.length > 90) S.trail.pop();
  const pos = S.banner.geometry.attributes.position, n = 17, L = S.fahneSize[0]*PSC*(C.ar ? ARP : 1), H = S.fahneSize[1]*PSC*(C.ar ? ARP : 1);
  // Bannerkante entlang der Spur (Abstand je Spalte), Höhe senkrecht nach unten
  let acc = 0, ti = 0; const pts = [S.trail[0]]; for(let i = 1; i < S.trail.length && pts.length < n; i++){ acc += S.trail[i].distanceTo(S.trail[i - 1]); if(acc >= L/(n - 1)){ pts.push(S.trail[i]); acc = 0; } }
  while(pts.length < n) pts.push(pts[pts.length - 1].clone().addScaledVector(fwd(), -L/(n - 1)));
  for(let i = 0; i < n; i++){ const q = pts[i], fl = Math.sin(S.t*9 - i*.7)*.012*(i/n);
    pos.setXYZ(i, q.x, q.y + fl, q.z); pos.setXYZ(i + n, q.x, q.y + fl, q.z - H); }
  pos.needsUpdate = true; S.banner.geometry.computeBoundingSphere(); }
function makeThermals(){ S.therm = []; for(let i = 0; i < 3; i++){ const a = i*2.1 + Math.random(), r = 4 + Math.random()*8; const th = { x: Math.cos(a)*r, y: Math.sin(a)*r, r: 1.6, s: 1.1, parts: [] };
  for(let k = 0; k < 26; k++){ const g = S.glow(0xbfe8ff, .12); g.material.opacity = .5; g.userData = { a: Math.random()*7, z: Math.random()*10, r: Math.random()*1.2 }; th.parts.push(g); } S.therm.push(th); } }
function thermals(dt){ for(const th of S.therm) for(const g of th.parts){ const u = g.userData; u.z += dt*1.6; u.a += dt*1.5; if(u.z > 12) u.z = 0; g.position.set(th.x + Math.cos(u.a)*u.r, th.y + Math.sin(u.a)*u.r, u.z); g.material.opacity = .45*Math.sin(u.z/12*Math.PI); } }
function makeRings(){ S.rings = []; S.ringIdx = 0; let a = .6;
  for(let i = 0; i < 10; i++){ a += .9 + Math.random()*.7; const r = 5 + Math.random()*9, z = 1.2 + Math.random()*3.5; const m = new T.Mesh(new T.TorusGeometry(.6, .05, 12, 40), new T.MeshStandardMaterial({ color: 0x2f7d4a, emissive: 0xffd166, emissiveIntensity: .25, roughness: .5 }));
    for(let b = 0; b < 8; b++){ const bow = new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshStandardMaterial({ color: b % 2 ? 0xd4a83a : 0xc81e2c, emissive: b % 2 ? 0x664400 : 0x440000 })); bow.position.set(Math.cos(b/8*Math.PI*2)*.6, Math.sin(b/8*Math.PI*2)*.6, 0); m.add(bow); }
    m.position.set(Math.cos(a)*r, Math.sin(a)*r, z); m.rotation.order = 'ZXY'; m.rotation.set(Math.PI/2, 0, a + Math.PI/2); m.visible = i === 0; S.FG.add(m); S.rings.push(m); } S.ringT0 = 0; }
function rings(dt, t){ if(S.mode !== 'rund' || S.ringIdx >= S.rings.length) return; const m = S.rings[S.ringIdx]; m.visible = true; m.scale.setScalar(1 + Math.sin(t*4)*.04);
  // Durchflug: Abstand zur Ringebene klein und innerhalb des Rings
  const loc = m.worldToLocal(S.FG.localToWorld(S.pos.clone())); if(Math.abs(loc.z) < .25 && Math.hypot(loc.x, loc.y) < .58){
    S.ringIdx++; S.score += 100; C.sfx.win(); C.toast('Ring ' + S.ringIdx + '/10 ✨', 700); burst(m.position, 24); m.visible = false; hud(); } }
function nextHouse(){ let h; do { h = S.houses[Math.floor(Math.random()*S.houses.length)]; } while(S.houses.length > 1 && h === S.house); S.house = h;
  S.beacon.visible = false; S.tgt.visible = true; S.tgt.position.set(h.x, h.y, 0); }
function beacon(t){ if(!S.tgt || !S.tgt.visible) return; S.tgtIn.material.opacity = .25 + .25*Math.sin(t*5);
  predict(); }
// Flugbahn des Geschenks vorausberechnen (gleiche Physik wie beim Abwurf)
function predict(){ const on = S.mode === 'post' && S.phase === 'fly' && S.giftsLeft > 0; S.pred.visible = on; if(!on) return;
  const p = S.pos.clone(); p.z -= .05; const v = fwd().multiplyScalar(S.v*.8), h = 1/60;
  for(let i = 0; i < 600 && p.z > hitHeight(p.x, p.y); i++){ { const dx = S.house.x - p.x, dy = S.house.y - p.y, dd = Math.hypot(dx, dy); if(dd < NEAR*1.6 && dd > .01){ const f = Math.min(3, 1.6/dd)*h; v.x += dx/dd*f*2.2; v.y += dy/dd*f*2.2; } } v.z -= G*.7*h; v.multiplyScalar(Math.pow(.6, h)); p.addScaledVector(v, h); }
  S.pred.position.set(p.x, p.y, hitHeight(p.x, p.y) + .01); const d = Math.hypot(p.x - S.house.x, p.y - S.house.y);
  const col = d < HIT ? 0x5cff7a : d < NEAR ? 0xffd166 : 0xffffff; S.pred.material.color.setHex(col); S.predDot.material.color.setHex(col); S.pred.scale.setScalar(d < HIT ? 1.4 : 1);
  S.predIn = d < HIT; document.getElementById('gift').classList.toggle('jetzt', d < HIT); }
// Pfeil am Bildschirmrand zeigt zum Ziel, wenn es nicht im Bild ist
function arrow(){ const el = document.getElementById('tgtArrow'); const tp = !C.running || !S.plane.visible ? null : S.mode === 'post' && S.house ? new T.Vector3(S.house.x, S.house.y, S.house.z || 0) : (S.mode === 'landung' && (S.phase === 'fly' || S.phase === 'hold')) || (C.ar && (S.phase === 'ground' || S.phase === 'landed')) ? (S.phase === 'ground' || S.phase === 'landed' ? S.pos.clone() : homeRW()) : null;
  if(!tp){ el.style.display = 'none'; return; }
  const w = S.FG.localToWorld(tp), q = w.clone().project(C.camera); const behind = q.z > 1;
  let x = q.x, y = q.y; if(behind){ x = -x; y = -y; } const off = behind || Math.abs(x) > .85 || Math.abs(y) > .85;
  const dist = Math.round(S.FG.localToWorld(S.pos.clone()).distanceTo(w)*10)/10;
  if(!off){ el.style.display = 'none'; return; } const a = Math.atan2(-y, x), r = Math.min(innerWidth, innerHeight)*.38;
  el.style.display = 'block'; el.style.left = (innerWidth/2 + Math.cos(a)*r - 28) + 'px'; el.style.top = (innerHeight/2 + Math.sin(a)*r - 28) + 'px'; el.querySelector('i').style.transform = `rotate(${a}rad)`; }
function dropGift(){ if(S.mode !== 'post' || S.phase !== 'fly' || S.giftsLeft <= 0) return; S.giftsLeft--; hud();
  const mr = new T.MeshStandardMaterial({ color: 0xc81e2c }), mg = new T.MeshStandardMaterial({ color: 0xd4a83a, emissive: 0x332200 }); const m = new T.Mesh(new T.BoxGeometry(.07, .07, .07), [mr, mr, mr, mr, mg, mg]);
  m.position.copy(S.pos); m.position.z -= .05; S.FG.add(m); S.gifts.push({ m, v: fwd().multiplyScalar(S.v*.8) }); C.sfx.tone(520, .12, 'triangle', .1, 0, 300); }
function gifts(dt){ S.gifts = S.gifts.filter(g => { { const dx = S.house.x - g.m.position.x, dy = S.house.y - g.m.position.y, dd = Math.hypot(dx, dy); if(dd < NEAR*1.6 && dd > .01){ const f = Math.min(3, 1.6/dd)*dt; g.v.x += dx/dd*f*2.2; g.v.y += dy/dd*f*2.2; } }
  g.v.z -= G*.7*dt; g.v.multiplyScalar(Math.pow(.6, dt)); g.m.position.addScaledVector(g.v, dt); g.m.rotation.x += dt*4; g.m.rotation.y += dt*3;
  if(g.m.position.z <= hitHeight(g.m.position.x, g.m.position.y)){ const d = Math.hypot(g.m.position.x - S.house.x, g.m.position.y - S.house.y);
    const zi = ZONES.findIndex(r => d < r), pts = [150, 100, 70, 45, 25][zi];
    if(zi === 0){ S.hits++; S.score += pts; C.sfx.win(); C.toast('Ins Schwarze! 🎯 +' + pts, 900); burst(g.m.position, 30); nextHouse(); }
    else if(zi > 0){ S.hits++; S.score += pts; C.sfx.catch(); C.toast('Getroffen! +' + pts, 800); burst(g.m.position, 14); if(zi <= 2) nextHouse(); }
    else { C.sfx.noise(.25, .1, 2000); C.toast('Daneben – im Schnee gelandet', 700); burst(g.m.position, 6, 0xffffff); }
    hud(); g.m.parent && g.m.parent.remove(g.m); return false; } return true; }); }
function burst(p, n, col = 0xffe08a){ for(let i = 0; i < n; i++){ const s = S.glow(col, .05 + Math.random()*.05); s.position.copy(p); const a = Math.random()*Math.PI*2, b = Math.random()*Math.PI;
  S.fx.push({ m: s, v: new T.Vector3(Math.cos(a)*Math.sin(b), Math.sin(a)*Math.sin(b), Math.cos(b)).multiplyScalar(.6 + Math.random()), life: .9 + Math.random()*.5 }); } }
function fx(dt){ S.fx = S.fx.filter(f => { f.life -= dt; f.v.z -= 1.2*dt; f.m.position.addScaledVector(f.v, dt); f.m.material.opacity = Math.min(1, f.life*1.5); if(f.life <= 0){ f.m.parent.remove(f.m); return false; } return true; }); }
function clearObjs(){ for(const th of S.therm) th.parts.forEach(p => p.parent && p.parent.remove(p)); S.therm = []; S.rings.forEach(m => m.parent && m.parent.remove(m)); S.rings = []; S.ringIdx = 0;
  S.gifts.forEach(g => g.m.parent && g.m.parent.remove(g.m)); S.gifts = []; S.beacon.visible = false; if(S.tgt) S.tgt.visible = false; if(S.pred) S.pred.visible = false; document.getElementById('tgtArrow').style.display = 'none'; S.target.material.opacity = 0; }
// Motorgeräusch (Elektromotor-Summen, nur bei Gas)
let eng = null; function engine(){ const AC = C.sfx.audio(); if(!eng){ const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); o.start(); o2.start(); eng = { o, o2, g }; }
  const on = C.running && (S.phase === 'fly' || S.phase === 'ground' || S.phase === 'hold'); const th = on ? K.thr : 0; const k = P.snd === 'j' ? [55, 140, 6, .07] : P.snd === 'k' ? [60, 170, 10, .06] : [90, 260, 16, .05];
  eng.o.frequency.setTargetAtTime(k[0] + th*k[1] + S.v*k[2], AC.currentTime, .1); eng.o2.frequency.setTargetAtTime((k[0] + th*k[1])/2, AC.currentTime, .1); eng.g.gain.setTargetAtTime(th*k[3], AC.currentTime, .15); }
function placeCam(dt){ if(!S.cam || !C.camera) return; const cam = C.camera, root = S.FG, E = S.cam.pos;
  const fl = S.plane && S.plane.visible, P0 = fl ? S.pos.clone() : new T.Vector3(0, 0, .3); let want = P0, fov = 60;
  const dP = P0.distanceTo(E); fov = Math.max(16, Math.min(50, 44 - (dP - 3)*2.6));   // Pilot bleibt stehen und zoomt mit dem Auge mit
  // Im Tiefflug (Anflug, Platzrunde) die Piste mit ins Bild nehmen, damit man sie anpeilen kann
  const rp = homeRW(); if(fl && rp && (S.phase === 'fly' || S.phase === 'hold') && S.pos.z < (S.mode === 'landung' ? 5 : 2.5)){
    const a = P0.clone().sub(E).normalize(), b = rp.clone().sub(E).normalize(), ang = a.angleTo(b);
    if(ang < 1.1){ const asp = Math.min(1, cam.aspect || 1), need = 2*Math.atan(Math.tan(ang*.62 + .08)/asp)*180/Math.PI;
      want = E.clone().add(a.multiplyScalar(.62).add(b.multiplyScalar(.38)).normalize().multiplyScalar(dP)); fov = Math.max(fov, Math.min(80, need)); } }
  S.cam.look.lerp(want, 1 - Math.pow(.0008, dt)); S.cam.fov = (S.cam.fov || fov) + (fov - (S.cam.fov || fov))*(1 - Math.pow(.05, dt));
  cam.position.copy(root.localToWorld(E.clone())); cam.up.set(0, 1, 0); cam.lookAt(root.localToWorld(S.cam.look.clone())); cam.fov = S.cam.fov; cam.updateProjectionMatrix(); }
// AR: Flugwelt wie im 3D-Modus um den echten Piloten legen – Pilot (Kamera) steht dort, wo er im 3D-Modus steht (seitlich vor der großen Piste),
// die Piste liegt quer vor ihm, weit weg, alles auf Raumgröße vergrößert (Augenhöhe über dem Tisch = Augenhöhe im 3D-Modus).
function arPlace(){ const FG = S.FG, root = S.LV; if(C.level) C.level(S.LV); C.root.updateMatrixWorld(true);
  const cam = root.worldToLocal(C.camera.getWorldPosition(new T.Vector3()));
  let vx = -cam.x, vy = -cam.y; const l = Math.hypot(vx, vy); if(l < .4){ vx = 0; vy = 1; } else { vx /= l; vy /= l; }   // Blickrichtung über die Karte (Kamera senkrecht darüber: Kartenoberkante)
  const k = .29*C.upm(root),   // Flugwelt-Einheit ≈ 29 cm, gemessen an der Handyhöhe – unabhängig vom Kartenformat
         th = Math.atan2(vy, vx) - Math.PI/2, PIL = new T.Vector3(0, -2.5, 0);   // Pilot steht vor der großen Piste (Mitte ≈ 6,7 Einheiten × Raumfaktor ≈ 2 m weit weg)
  FG.scale.setScalar(k); FG.rotation.set(0, 0, th); FG.position.set(cam.x, cam.y, 0).sub(PIL.multiplyScalar(k).applyAxisAngle(new T.Vector3(0, 0, 1), th)); FG.updateMatrixWorld(true); S.arK = k; }
// nächster Punkt der „eigenen“ Piste (Ziellandung: große Piste, sonst Kartenpiste)
function homeRW(){ if(!S.pos) return null; if(S.mode === 'landung' || C.ar){ const R = S.bigRW; return new T.Vector3(Math.max(R.x - R.L/2, Math.min(R.x + R.L/2, S.pos.x)), R.y, 0); }
  const k = S.kranz; return new T.Vector3(Math.max(k.x - S.RL/2, Math.min(k.x + S.RL/2, S.pos.x)), k.y, 0); }
function hud(){ const m = S.mode; if(m === 'rund') C.hud(`✨ <b>${S.ringIdx || 0}</b>/10`, `<b>${S.score}</b>`); if(m === 'post') C.hud(`🎁 <b>${S.giftsLeft}</b>`, `<b>${S.score}</b>`); if(m === 'landung') C.hud(`🎯 Versuch <b>${Math.min(3, S.tries + 1)}</b>/3`, `<b>${S.score}</b>`); }
function finish(){ if(!C.running) return; sticks(false); C.sfx.win(); const b = C.best(S.mode, S.score);
  const txt = { rund: `Alle 10 Ringe in <b>${Math.round(S.t)}</b> s`, post: `<b>${S.hits}</b> Geschenke auf der Zielscheibe`, landung: `Ziellande-Punkte: <b>${S.score}</b> von 300` }[S.mode];
  C.end('👑✈️', 'König der Lüfte!', `${txt}<br>Punkte: <b>${S.score}</b> · Bestleistung: <b>${b}</b><br><br>Über 50 Jahre Hände am Knüppel – und immer noch der Beste. Frohe Weihnachten, Papa! 🎄`); }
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
  accent: '#f3d08b', button: '#a3263a', bg: '#0b1530', sky: '#14254a', ovA: 'rgba(25,45,95,.93)', ovB: 'rgba(6,10,24,.97)', v: 4, karte: 'karte.jpg?v=4', lay: true, freeAnchor: true, snow: true,
  onARClick(){ try{ if(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); }catch(e){} },
  modes: [ { id: 'rund', icon: '✨', name: 'Rundflug', desc: 'Durch 10 goldene Kranz-Ringe – Rollen, Loopings und Turns erlaubt!' },
           { id: 'post', icon: '🎁', name: 'Christkind-Luftpost', desc: 'Geschenke auf die riesige Zielscheibe im Schnee werfen – die Mitte zählt am meisten.' },
           { id: 'landung', icon: '🎯', name: 'Ziellandung', desc: 'Platzrunde zur großen Piste weit draußen: Queranflug, Endanflug, am goldenen Aufsetzpunkt landen – 3 Versuche.' } ],
  game };
const ctx = startFamily(cfg);
// Sender-Mode im Menü wählbar (wird gemerkt)
document.head.insertAdjacentHTML('beforeend', `<style>.mrow{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:6px}.mbtn{font:inherit;width:46px;height:46px;border-radius:12px;border:2px solid #f3d08b;background:transparent;color:#fff;font-size:1.1em}.mbtn.on{background:#a3263a}</style>`);
document.getElementById('modes').insertAdjacentHTML('afterend', `<div class="mrow"><span style="opacity:.9">Sender-Mode:</span>${[1, 2, 3, 4].map(m => `<button class="mbtn" data-m="${m}">${m}</button>`).join('')}</div><p id="modeInfo" style="font-size:.85em;opacity:.8"></p>`);
document.querySelectorAll('.mbtn').forEach(b => b.onclick = () => { applyMode(+b.dataset.m); document.getElementById('modeInfo').textContent = modeText(); });
applyMode(MODE); document.getElementById('modeInfo').textContent = modeText();
// Flugzeugwahl und Expo (beides wird gemerkt)
document.head.insertAdjacentHTML('beforeend', `<style>.pbtn{font:inherit;padding:8px 10px;border-radius:12px;border:2px solid #f3d08b;background:transparent;color:#fff;font-size:.95em}.pbtn.on{background:#a3263a}.xbtn{font:inherit;min-width:46px;height:40px;border-radius:10px;border:2px solid #f3d08b;background:transparent;color:#fff}.xbtn.on{background:#a3263a}</style>`);
document.getElementById('modeInfo').insertAdjacentHTML('afterend', `<div class="mrow"><span style="opacity:.9">Flugzeug:</span>${Object.entries(PLANES).map(([k, v]) => `<button class="pbtn" data-p="${k}">${v.icon} ${v.name}</button>`).join('')}</div>
  <div class="mrow"><span style="opacity:.9">Expo:</span>${[0, 30, 50, 65, 80].map(x => `<button class="xbtn" data-x="${x}">${x ? x + ' %' : 'aus'}</button>`).join('')}</div>`);
const markP = () => document.querySelectorAll('.pbtn').forEach(b => b.classList.toggle('on', b.dataset.p === PT));
const markX = () => document.querySelectorAll('.xbtn').forEach(b => b.classList.toggle('on', Math.round(EXPO*100) === +b.dataset.x));
document.querySelectorAll('.pbtn').forEach(b => b.onclick = () => { setPlane(b.dataset.p); markP(); });
document.querySelectorAll('.xbtn').forEach(b => b.onclick = () => { EXPO = +b.dataset.x/100; try{ localStorage.setItem('mamfam_papa_expo', EXPO); }catch(e){} markX(); });
markP(); markX();
// Raum-Modus-Knopf nur zeigen, wenn das Gerät echtes Raum-AR kann (Android/Chrome)
if(navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then(ok => { if(!ok) return;
  const b = document.createElement('button'); b.className = 'btn'; b.textContent = '🏠 Raum-Modus: im ganzen Zimmer fliegen'; b.onclick = () => { ctx.sfx.audio(); xrStart(ctx).catch(e => { console.error(e); ctx.toast('Raum-Modus geht hier nicht', 2000); }); };
  document.getElementById('bFlat').before(b); }).catch(() => {});
// Knüppel ausblenden, sobald ein Menü/Ergebnis offen ist
new MutationObserver(() => { const open = ['menu', 'res'].some(id => document.getElementById(id).style.display === 'flex'); if(open) sticks(false); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style'] });
