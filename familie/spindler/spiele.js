// Spindler-Weihnachtskarte – weitere Spiele (v3)
//  laden    „Samstag, 11:55“ – Theke + Werkstatt: nervige Kunden bedienen, ihre Geräte reparieren, rechtzeitig zurückgeben
//  theke    Nur Theke: Kundensprüche schlagfertig und freundlich beantworten
//  werk     Meisterwerkstatt: Fehler finden, reparieren, Probestart
//  maeh     Mähroboter-Chaos: Rasen mähen, Igel, Beete und Spielzeug umfahren, Akku laden
//  miet     Mietpark-Rückgabe: Schäden finden, die „schon vorher da waren“
//  fall     Fallkerb: Christbäume genau auf den Anhänger fällen
//  winter   Winterdienst: den Hof räumen, bevor die ersten Kunden kommen
// Alle Maße in Metern. In AR steht die jeweilige Szene vor dir auf dem Tisch; Maßstab aus der Handyhöhe (C.upm), nie aus der Kartengröße.
export function setupSpiele(U){
const { T, C, S, K, M, box, cyl, glow, canvasTex, logoTex, lightChain, blobShadow, scenery, ex, labels } = U;
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Z = V3(0, 0, 1);
const rnd = (a, b) => a + Math.random()*(b - a), pickR = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => { for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = id => document.getElementById(id);
const SFX = () => C.sfx;
// ---------- Oberfläche (HTML) ----------
document.head.insertAdjacentHTML('beforeend', `<style>
#talk{position:fixed;left:10px;right:10px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:7;display:none;flex-direction:column;gap:8px;max-width:560px;margin:0 auto}
#talkQ{background:#fffdf6;color:#241a12;border-radius:18px;padding:12px 14px;font:600 17px system-ui;box-shadow:0 4px 14px #0008;position:relative}
#talkQ small{display:block;font-weight:500;font-size:13px;opacity:.65;margin-bottom:3px}
#talkQ:after{content:'';position:absolute;left:28px;top:-12px;border:8px solid transparent;border-bottom:8px solid #fffdf6}
#talkA{display:flex;flex-direction:column;gap:7px}
#talkA button{font:600 15px system-ui;text-align:left;padding:11px 13px;border-radius:14px;border:2px solid #f3d08b;background:#123d24ee;color:#fff;box-shadow:0 3px 8px #0007}
#talkA button:active{transform:scale(.98)}
#stepBar{position:fixed;left:50%;transform:translateX(-50%);top:calc(48px + env(safe-area-inset-top));z-index:7;display:none;background:#000b;color:#fff;font:600 15px system-ui;padding:8px 14px;border-radius:16px;max-width:92vw;text-align:center;pointer-events:none}
#gauge{position:fixed;right:14px;top:30%;width:26px;height:38%;z-index:7;display:none;border-radius:13px;background:#0008;border:2px solid #fff8;overflow:hidden}
#gauge i{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(0deg,#e0a020,#ffd27a)}
#gauge b{position:absolute;left:0;right:0;border-top:2px solid #6f6;border-bottom:2px solid #6f6;background:#3f33}
.sbtn2{position:fixed;z-index:7;display:none;padding:9px 15px;border-radius:22px;border:1px solid #fff6;background:#000a;color:#fff;font:600 15px system-ui}
#swBtn{right:12px;top:calc(96px + env(safe-area-inset-top))}
#bigBtn{left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:18px 30px;font-size:20px;border-radius:40px;background:#b3202a;border:2px solid #f3d08b;touch-action:none}
#bigBtn.on{background:#e0462a}
#okBtn{left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#237435;border-color:#9dffb4}
#ticket{position:fixed;left:12px;top:calc(96px + env(safe-area-inset-top));z-index:7;display:none;background:#000a;color:#fff;font:600 13px system-ui;padding:8px 12px;border-radius:14px;line-height:1.45;pointer-events:none}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div id="talk"><div id="talkQ"></div><div id="talkA"></div></div><div id="stepBar"></div><div id="gauge"><b></b><i></i></div>
<button class="sbtn2" id="swBtn">🔧 Werkstatt</button><button class="sbtn2" id="bigBtn">🪚 Sägen (halten)</button><button class="sbtn2" id="okBtn">✔ Richtung passt</button><div id="ticket"></div>`);
for(const id of ['swBtn', 'bigBtn', 'okBtn', 'talk']) $(id).addEventListener('pointerdown', e => e.stopPropagation());
const show = (id, on, disp = 'block') => { $(id).style.display = on ? disp : 'none'; };
function talk(q, who, answers, cb){ $('talkQ').innerHTML = (who ? `<small>${who}</small>` : '') + q; const A = $('talkA'); A.innerHTML = '';
  answers.forEach((a, i) => { const b = document.createElement('button'); b.textContent = a.t; b.onclick = e => { e.stopPropagation(); show('talk', false); cb(a, i); }; A.appendChild(b); }); show('talk', true, 'flex'); }
const stepBar = t => { $('stepBar').innerHTML = t || ''; show('stepBar', !!t); };
function gauge(v, lo, hi){ if(v == null){ show('gauge', false); return; } show('gauge', true); $('gauge').querySelector('i').style.height = (Math.min(1, v)*100) + '%'; const b = $('gauge').querySelector('b');
  if(lo == null){ b.style.display = 'none'; } else { b.style.display = 'block'; b.style.bottom = (lo*100) + '%'; b.style.height = ((hi - lo)*100) + '%'; } }
function allOff(){ for(const id of ['talk', 'stepBar', 'gauge', 'swBtn', 'bigBtn', 'okBtn', 'ticket']) show(id, false); }
// ---------- kleine Bausteine ----------
function emojiTex(e, s = 128){ return canvasTex(s, s, x => { x.font = `${Math.round(s*.78)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, s/2, s*.56); }); }
function sprite(tex, sc, p){ const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.setScalar(sc); if(p) p.add(sp); return sp; }
const EMO = {}; const emo = e => EMO[e] || (EMO[e] = emojiTex(e));
function label(text, w, h, col = '#ffd34d', font = 'bold 64px Georgia'){ return canvasTex(w, h, (x, W, H) => { x.fillStyle = col; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W/2, H/2); }); }
function plane(w, h, mat, p){ const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); if(p) p.add(m); return m; }
function fir(p, x, y, s = 1, lights = false){ const g = new T.Group(); g.position.set(x, y, 0); g.scale.setScalar(s); p.add(g); const tm = M(0x1c4630, { roughness: .9 }), sm = M(0xf4f8ff, { roughness: 1 });
  cyl(.18, 1, M(0x5a3a22), 0, 0, .5, g); for(let i = 0; i < 4; i++){ const c = new T.Mesh(new T.ConeGeometry(1.5 - i*.32, 1.5, 9), tm); c.rotation.x = Math.PI/2; c.position.z = 1.2 + i*.95; g.add(c);
    const sn = new T.Mesh(new T.ConeGeometry(.55 - i*.1, .45, 9), sm); sn.rotation.x = Math.PI/2; sn.position.z = 1.75 + i*.95; g.add(sn); }
  if(lights) for(let i = 0; i < 26; i++){ const a = i*2.4, z = .8 + i*.13, r = 1.45*(1 - (z - .5)/4.3) + .05; const l = glow([0xff5050, 0xffd060, 0xffffff][i % 3], .28, g); l.position.set(Math.cos(a)*r, Math.sin(a)*r, z); l.userData.k = i; S.chains.push(l); }
  return g; }
// Raycast auf eine Liste von Objekten
const shown = o => { while(o){ if(o.visible === false) return false; o = o.parent; } return true; };
function hits(p, objs){ return p && p.raycaster ? p.raycaster.intersectObjects(objs, true).filter(x => shown(x.object) && !x.object.userData.skin && !(x.object.userData.cleared) && !(partOf(x.object) && partOf(x.object).userData.cleared)) : []; }
function hitList(p, objs){ const h = hits(p, objs); return h.length ? h[0] : null; }
function partOf(o){ while(o && !(o.userData && o.userData.part)) o = o.parent; return o; }
// AR: Szene vor den Spieler auf den Tisch stellen. s = wie viele echte Meter ein Modellmeter ist; focus = Punkt der Szene, der vor dem Spieler liegen soll; d = Abstand in echten Metern
function placeAR(W, s, focus, d){ if(C.level) C.level(S.LV); C.root.updateMatrixWorld(true); const upm = C.upm(S.LV), cam = S.LV.worldToLocal(C.camera.getWorldPosition(V3()));
  const f = V3(0, 0, -1).applyQuaternion(C.camera.getWorldQuaternion(new T.Quaternion())).applyQuaternion(S.LV.getWorldQuaternion(new T.Quaternion()).invert());
  let hx = f.x, hy = f.y; const l = Math.hypot(hx, hy); if(l < .2){ hx = -cam.x; hy = -cam.y; const m = Math.hypot(hx, hy) || 1; hx /= m; hy /= m; if(m < .01){ hx = 0; hy = 1; } } else { hx /= l; hy /= l; }
  const k = s*upm, th = Math.atan2(hy, hx) - Math.PI/2, tg = V3(cam.x + hx*d*upm, cam.y + hy*d*upm, 0);
  W.scale.setScalar(k); W.rotation.set(0, 0, th); W.position.copy(tg).sub(focus.clone().multiplyScalar(k).applyAxisAngle(Z, th)); W.updateMatrixWorld(true); }
function look(W, E, tg, fov, wide){ const cam = C.camera; const asp = cam.aspect || 1; if(wide && asp < 1) fov = Math.min(100, 2*Math.atan(Math.tan(fov*Math.PI/360)/Math.max(.45, asp)*.9)*180/Math.PI); cam.position.copy(W.localToWorld(E.clone())); cam.up.set(0, 1, 0); cam.lookAt(W.localToWorld(tg.clone())); cam.fov = fov; cam.near = .004; cam.updateProjectionMatrix(); }
function motor(sec = 1.4, base = 58){ const s = SFX(); for(let i = 0; i < sec*10; i++){ s.tone(base + Math.random()*8 + (i < 4 ? i*6 : 24), .12, 'sawtooth', .05, i*.1); } s.noise(sec, .06, 900); }
function sawSound(){ const s = SFX(); s.tone(180 + Math.random()*30, .14, 'sawtooth', .05); s.noise(.14, .08, 2400); }
// ---------- Menschen ----------
const SKIN = [0xf1c7a1, 0xe0a77f, 0xc68a5e, 0x8d5a3b], JACK = [0x2a5ea8, 0xb3202a, 0x3c6e3a, 0x7a4b9a, 0xd08a1a, 0x444b52, 0x1f6f78], HAIR = [0x3b2a1e, 0x7a5230, 0xd9c38a, 0x222222, 0x9a9a9a];
function person(o = {}){ const g = new T.Group(), skin = M(o.skin ?? pickR(SKIN)), jack = M(o.jacket ?? pickR(JACK), { roughness: .7 }), pants = M(o.pants ?? pickR([0x2b3340, 0x4a3b2a, 0x1d2228]), { roughness: .8 });
  for(const sx of [-.09, .09]){ cyl(.075, .85, pants, sx, 0, .43, g, 'y'); g.children[g.children.length - 1].rotation.set(Math.PI/2, 0, 0); box(.13, .24, .08, M(0x1b1b1b), sx, .05, .04, g); }
  const body = new T.Mesh(new T.CylinderGeometry(.2, .23, .66, 14), jack); body.rotation.x = Math.PI/2; body.position.z = 1.18; g.add(body);
  const arms = []; for(const sx of [-1, 1]){ const a = new T.Group(); a.position.set(sx*.25, 0, 1.46); g.add(a); const m = new T.Mesh(new T.CylinderGeometry(.06, .055, .6, 10), jack); m.rotation.x = Math.PI/2; m.position.z = -.3; a.add(m);
    const h = new T.Mesh(new T.SphereGeometry(.06, 10, 8), skin); h.position.z = -.62; a.add(h); arms.push(a); }
  const head = new T.Group(); head.position.z = 1.66; g.add(head); const hd = new T.Mesh(new T.SphereGeometry(.14, 16, 12), skin); hd.scale.set(1, .95, 1.1); head.add(hd);
  for(const sx of [-.05, .05]){ const e = new T.Mesh(new T.SphereGeometry(.018, 8, 6), M(0x111111)); e.position.set(sx, -.125, .03); head.add(e); }
  const nose = new T.Mesh(new T.SphereGeometry(.025, 8, 6), skin); nose.position.set(0, -.14, -.005); head.add(nose);
  const mouth = new T.Mesh(new T.TorusGeometry(.04, .009, 6, 14, Math.PI), M(0x6a1a1a)); mouth.position.set(0, -.13, -.055); mouth.rotation.set(Math.PI/2, 0, Math.PI); head.add(mouth);
  const hairM = M(o.hair ?? pickR(HAIR), { roughness: .9 }); const hat = o.hat ?? pickR(['haar', 'haar', 'muetze', 'kappe', 'nikolaus', 'glatze']);
  if(hat === 'haar'){ const h = new T.Mesh(new T.SphereGeometry(.15, 14, 10, 0, Math.PI*2, 0, Math.PI/2), hairM); h.rotation.x = Math.PI/2; h.position.z = .02; head.add(h); }
  if(hat === 'muetze'){ const h = new T.Mesh(new T.SphereGeometry(.152, 14, 10, 0, Math.PI*2, 0, Math.PI/2), M(pickR([0xb3202a, 0x2a5ea8, 0x3c6e3a, 0xd08a1a]))); h.rotation.x = Math.PI/2; h.position.z = .03; head.add(h); const b = new T.Mesh(new T.SphereGeometry(.05, 8, 6), M(0xffffff)); b.position.z = .2; head.add(b); }
  if(hat === 'kappe'){ const h = new T.Mesh(new T.SphereGeometry(.15, 14, 10, 0, Math.PI*2, 0, Math.PI/2), M(0x237435)); h.rotation.x = Math.PI/2; h.position.z = .03; head.add(h); box(.2, .14, .02, M(0x237435), 0, -.17, .06, head); }
  if(hat === 'nikolaus'){ const h = new T.Mesh(new T.ConeGeometry(.15, .32, 14), M(0xc0182a)); h.rotation.x = Math.PI/2; h.position.set(0, .02, .2); h.rotation.y = .3; head.add(h); const b = new T.Mesh(new T.SphereGeometry(.05, 8, 6), M(0xffffff)); b.position.set(.08, .02, .34); head.add(b); }
  if(o.bart || Math.random() < .25){ const b = new T.Mesh(new T.SphereGeometry(.1, 12, 8), hairM); b.scale.set(1.1, .7, .8); b.position.set(0, -.08, -.1); head.add(b); }
  const mood = sprite(emo('🙂'), .32, g); mood.position.z = 2.15; mood.visible = false;
  g.userData = { arms, head, mouth, mood, walk: 0 }; return g; }
function setMood(p, m){ const u = p.userData; u.mouth.rotation.z = m >= .5 ? Math.PI : 0; u.mouth.position.z = m >= .5 ? -.055 : -.075; u.mood.material.map = emo(m > .75 ? '😄' : m > .5 ? '🙂' : m > .3 ? '😐' : m > .12 ? '😠' : '🤬'); u.mood.visible = true; u.mood.material.needsUpdate = true; }
function animPerson(p, dt, moving, t){ const u = p.userData; u.walk += dt*(moving ? 7 : 0); const s = moving ? Math.sin(u.walk)*.45 : Math.sin(t*1.3 + (p.userData.pid || 0))*.04; u.arms[0].rotation.x = s; u.arms[1].rotation.x = -s; p.position.z = moving ? Math.abs(Math.sin(u.walk))*.03 : 0; }
// ---------- Geräte ----------
// Jedes Teil, das man antippen kann, bekommt userData.part = Name. Deckel & Co. haben userData.off (Versatz beim Öffnen).
const NAMES = { tankDeckel: 'der Tankdeckel', oelDeckel: 'der Öldeckel', haube: 'die Haube', kerze: 'die Zündkerze', stecker: 'der Zündkerzenstecker', filter: 'der Luftfilter', raddeckel: 'der Kettenraddeckel',
  kette: 'die Kette', schwert: 'das Schwert', griff: 'der Anwerfgriff', geraet: 'das Gerät', messer: 'das Messer', gras: 'Gras', kanister: 'der Benzinkanister', oelkanne: 'die Ölflasche', neueKerze: 'die neue Zündkerze',
  neuesMesser: 'das neue Messer', klinge: 'eine Klinge', radgras: 'Gras am Rad', display: 'das Bedienfeld', body: 'das Gehäuse', feile: 'die Feile' };
function mkPart(m, name, off, rot){ m.userData.part = name; if(off) m.userData.off = off; if(rot) m.userData.rot = rot; m.userData.home = m.position.clone(); m.userData.homeR = m.rotation.clone(); m.userData.open = 0; m.userData.t = 0; return m; }
function grp(name, p, x = 0, y = 0, z = 0){ const g = new T.Group(); g.position.set(x, y, z); if(p) p.add(g); if(name) mkPart(g, name); return g; }
function buildSaege(){ const D = { type: 'saege', root: new T.Group(), parts: {} }, g = D.root, orange = M(0xe8661c, { roughness: .4 }), blk = M(0x1d1f21, { roughness: .6 }), steel = M(0xc2c8cc, { metalness: .8, roughness: .3 });
  const body = box(.34, .2, .2, orange, 0, 0, .14, g); mkPart(body, 'body');
  box(.14, .2, .06, blk, -.12, 0, .05, g); box(.06, .05, .24, blk, -.24, 0, .17, g); box(.16, .05, .05, blk, -.3, 0, .27, g);   // hinterer Griff
  const hb = new T.Mesh(new T.TorusGeometry(.13, .016, 8, 20, Math.PI), blk); hb.position.set(.06, 0, .2); hb.rotation.x = Math.PI/2; g.add(hb);   // Bügelgriff
  box(.03, .22, .12, M(0x222222), .18, 0, .2, g);   // Handschutz
  const haube = grp('haube', g, 0, 0, .26); box(.15, .15, .05, orange, 0, 0, 0, haube); mkPart(haube, 'haube', V3(-.05, .25, .12), V3(0, -.6, 0));
  const lg = plane(.14, .04, new T.MeshBasicMaterial({ map: logoTex(256, 64, 'SPINDLER', null, '#fff'), transparent: true }), haube); lg.position.z = .026;
  const kerze = grp('kerze', g, -.03, .03, .24); cyl(.012, .06, M(0xf0f0ea), 0, 0, .0, kerze, 'z'); cyl(.016, .02, steel, 0, 0, -.03, kerze, 'z'); mkPart(kerze, 'kerze', V3(0, 0, .16));
  const st = grp('stecker', g, -.03, .03, .275); cyl(.019, .03, blk, 0, 0, 0, st, 'z'); mkPart(st, 'stecker', V3(.06, .1, .1));
  const filt = grp('filter', g, .01, -.03, .245); box(.09, .09, .035, M(0x6d5a3a, { roughness: 1 }), 0, 0, 0, filt); mkPart(filt, 'filter');
  const tank = cyl(.032, .025, blk, -.135, .06, .25, g, 'z'); mkPart(tank, 'tankDeckel', V3(0, 0, .12), V3(0, 0, 2.5));
  const oil = cyl(.026, .022, M(0x3a3f44), .1, -.07, .25, g, 'z'); mkPart(oil, 'oelDeckel', V3(0, 0, .12), V3(0, 0, 2.5));
  const rd = box(.13, .035, .12, orange, .2, -.118, .12, g); mkPart(rd, 'raddeckel', V3(.02, -.18, .02));
  const sw = box(.55, .012, .07, steel, .5, -.09, .12, g); mkPart(sw, 'schwert');
  // Kette: Glieder rund ums Schwert, jedes mit „Zahn“ in Laufrichtung
  const ch = grp('kette', g, .5, -.09, .12); D.teeth = []; const tm = M(0x55595e, { metalness: .7, roughness: .3 });
  for(let i = 0; i < 34; i++){ const u = i/34, per = .55*2 + Math.PI*.035*2; let s = u*per, x, z, a;
    if(s < .55){ x = -.275 + s; z = .042; a = 0; } else if(s < .55 + Math.PI*.035){ const q = (s - .55)/.035; x = .275 + Math.sin(q)*.035; z = Math.cos(q)*.042; a = -q; } else if(s < 1.1 + Math.PI*.035){ x = .275 - (s - .55 - Math.PI*.035); z = -.042; a = Math.PI; } else { const q = (s - 1.1 - Math.PI*.035)/.035; x = -.275 - Math.sin(q)*.035; z = -Math.cos(q)*.042; a = Math.PI - q; }
    const lk = new T.Group(); lk.position.set(x, 0, z); lk.rotation.y = -a; ch.add(lk); box(.016, .02, .01, tm, 0, 0, 0, lk); const tooth = box(.012, .018, .012, tm, .002, 0, .008, lk); tooth.rotation.y = .6; D.teeth.push(tooth); }
  const hitK = box(.6, .05, .11, new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, ch); D.chainHit = hitK;
  const gr = box(.07, .03, .035, blk, -.08, -.135, .2, g); mkPart(gr, 'griff'); const rope = cyl(.004, .012, M(0xdddddd), -.08, -.115, .2, g, 'y'); D.rope = rope;
  D.parts = collect(g); D.fuel = 1; geraetSkin(D); return D; }
function buildMaeher(){ const D = { type: 'maeher', root: new T.Group(), parts: {} }, g = D.root, red = M(0xb3202a, { roughness: .4 }), blk = M(0x1d1f21, { roughness: .7 }), steel = M(0xc2c8cc, { metalness: .8, roughness: .3 });
  const tilt = grp(null, g); D.tilt = tilt;   // kippt um die Hinterachse
  const deck = new T.Mesh(new T.CylinderGeometry(.27, .29, .1, 28), red); deck.rotation.x = Math.PI/2; deck.position.z = .14; tilt.add(deck); mkPart(deck, 'geraet');
  for(const [x, y] of [[.2, .22], [-.2, .22], [.2, -.22], [-.2, -.22]]) cyl(.075, .04, blk, x, y, .075, tilt, 'x');
  const eng = cyl(.12, .16, M(0x2a2d30), 0, .02, .27, tilt, 'z');
  const haube = grp('haube', tilt, 0, .02, .37); cyl(.125, .05, red, 0, 0, 0, haube, 'z'); mkPart(haube, 'haube', V3(.22, .1, .08), V3(.5, 0, 0));
  const lg = plane(.18, .045, new T.MeshBasicMaterial({ map: logoTex(256, 64, 'SPINDLER', null, '#fff'), transparent: true }), haube); lg.position.z = .026;
  const kerze = grp('kerze', tilt, .07, .06, .34); cyl(.011, .05, M(0xf0f0ea), 0, 0, 0, kerze, 'z'); mkPart(kerze, 'kerze', V3(0, 0, .16));
  const st = grp('stecker', tilt, .07, .06, .38); cyl(.017, .04, blk, 0, 0, 0, st, 'z'); mkPart(st, 'stecker', V3(.06, .08, .08));
  const filt = grp('filter', tilt, -.06, -.02, .35); box(.09, .07, .03, M(0x6d5a3a, { roughness: 1 }), 0, 0, 0, filt); mkPart(filt, 'filter');
  const tank = cyl(.03, .03, blk, .17, .13, .21, tilt, 'z'); mkPart(tank, 'tankDeckel', V3(0, 0, .14), V3(0, 0, 2.5));
  const oil = cyl(.024, .05, M(0xf2b40a), -.12, .15, .23, tilt, 'z'); mkPart(oil, 'oelDeckel', V3(0, 0, .14), V3(0, 0, 2.5));
  // Holm + Fangkorb
  const holm = grp(null, tilt); D.holm = holm; for(const sx of [-.17, .17]){ const h = cyl(.012, .75, blk, sx, -.5, .45, holm, 'y'); h.rotation.x = .85; } box(.36, .025, .025, blk, 0, -.72, .7, holm);
  const yel = M(0xffc21a, { roughness: .35, emissive: 0x000000 });
  const gr = grp(null, holm, .07, -.64, .64); mkPart(gr, 'griff'); box(.13, .04, .04, yel, 0, 0, 0, gr); box(.025, .025, .05, yel, 0, .01, -.035, gr);   // T-Griff
  cyl(.06, .05, M(0x3a3e42), .07, -.07, .33, tilt, 'y');   // Seilzug-Gehäuse am Motor
  { const A = V3(.07, -.62, .62), Bp = V3(.07, -.1, .34), dv = Bp.clone().sub(A), r2 = new T.Mesh(new T.CylinderGeometry(.006, .006, dv.length(), 6), M(0xf2f2f2)); r2.position.copy(A).add(Bp).multiplyScalar(.5); r2.quaternion.setFromUnitVectors(V3(0, 1, 0), dv.normalize()); holm.add(r2); D.rope2 = r2; }
  box(.32, .26, .2, M(0x2f6a3a, { roughness: .9 }), 0, -.42, .15, holm);
  // Unterseite: Messer + Grasklumpen
  const ms = grp('messer', tilt, 0, 0, .085); box(.44, .05, .008, steel, 0, 0, 0, ms); mkPart(ms, 'messer', V3(0, 0, -.12)); D.blade = ms;
  D.clumps = []; for(let i = 0; i < 7; i++){ const a = i/7*Math.PI*2, c = new T.Mesh(new T.SphereGeometry(.05, 8, 6), M(0x3f7a2a, { roughness: 1 })); c.scale.set(1.2, 1, .45); c.position.set(Math.cos(a)*.18, Math.sin(a)*.18, .1); tilt.add(c); mkPart(c, 'gras'); D.clumps.push(c); }
  D.parts = collect(g); geraetSkin(D); return D; }
function buildRobot(){ const D = { type: 'robot', root: new T.Group(), parts: {} }, g = D.root, wh = M(0xf1f3f1, { roughness: .3 }), grn = M(0x237435, { roughness: .4 }), blk = M(0x1d1f21, { roughness: .7 }), steel = M(0xc2c8cc, { metalness: .8, roughness: .3 });
  const flip = grp(null, g); D.flip = flip; const sh = new T.Mesh(new T.SphereGeometry(.3, 24, 12, 0, Math.PI*2, 0, Math.PI/2), wh); sh.scale.set(1.15, .9, .42); sh.rotation.x = Math.PI/2; sh.position.z = .08; flip.add(sh); mkPart(sh, 'geraet');
  box(.5, .4, .06, grn, 0, 0, .07, flip); const dp = box(.12, .08, .02, M(0x101418), 0, -.05, .2, flip); mkPart(dp, 'display'); const led = glow(0x40ff70, .06, flip); led.position.set(.04, -.05, .215); D.led = led;
  const lg = plane(.2, .05, new T.MeshBasicMaterial({ map: logoTex(256, 64, 'SPINDLER', null, '#1d6b33'), transparent: true }), flip); lg.position.set(0, .1, .2);
  D.wheels = []; for(const sx of [-.27, .27]){ const w = cyl(.09, .05, blk, sx, .1, .09, flip, 'x'); D.wheels.push(w); } cyl(.035, .03, blk, 0, -.2, .035, flip, 'x');
  const disc = grp(null, flip, 0, -.02, .02); cyl(.11, .012, steel, 0, 0, 0, disc, 'z'); D.disc = disc; D.blades = [];
  for(let i = 0; i < 3; i++){ const a = i*Math.PI*2/3, b = box(.05, .015, .004, M(0x8a6a3a), Math.cos(a)*.1, Math.sin(a)*.1, -.008, disc); b.rotation.z = a; mkPart(b, 'klinge'); D.blades.push(b); }
  D.wgrass = []; for(const w of D.wheels) for(let i = 0; i < 3; i++){ const c = new T.Mesh(new T.TorusGeometry(.098, .016, 6, 14), M(0x3f7a2a, { roughness: 1 })); c.rotation.y = Math.PI/2; c.position.copy(w.position); c.position.x += (i - 1)*.016; c.scale.setScalar(1 + i*.03); flip.add(c); mkPart(c, 'radgras'); D.wgrass.push(c); }
  D.parts = collect(g); geraetSkin(D); return D; }

// ---------- Echte 3D-Geräte (Grok-Bild → MakerLab Meshy 7.1 → Blender, 40k Dreiecke) ----------
// Die Meshy-Hülle ist nur Optik; die antippbaren Teile (Deckel, Kerze, Griff, Kette …) bleiben eigene Teile und sitzen auf der Hülle.
const GSK = { ready: false, pend: [] }, GHOST = () => new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const SKINDEF = {
  saege: { files: ['geraete/Kettensaege.glb'], rz: Math.PI, s: .566, p: [.22, 0, .228] },
  maeher: { files: ['geraete/Rasenmaeher_Koerper.glb', 'geraete/Rasenmaeher_Holm.glb'], rz: -Math.PI/2, s: .643, p: [0, -.311, .553] },
  robot: { files: ['geraete/Maehroboter.glb'], rz: Math.PI/2, s: .43, p: [0, 0, .18] } };
async function loadSkins(){ try{ const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const ld = new GLTFLoader();
    for(const [k, d] of Object.entries(SKINDEF)){ d.scenes = await Promise.all(d.files.map(f => ld.loadAsync(f).then(r => r.scene))); }
    GSK.ready = true; GSK.pend.splice(0).forEach(geraetSkin); }catch(e){ console.warn('Geräte-Modelle nicht geladen', e); } }
function skinMesh(sc, d, parent){ const g = new T.Group(); g.rotation.set(Math.PI/2, 0, 0); const o = new T.Group(); o.rotation.z = d.rz; o.scale.setScalar(d.s); o.position.set(...d.p); parent.add(o); o.add(g); const c = sc.clone(true);
  c.traverse(m => { if(m.isMesh){ m.castShadow = true; m.userData.skin = true; } }); g.add(c); return o; }
function setHome(o, x, y, z){ o.position.set(x, y, z); if(o.userData.home) o.userData.home.copy(o.position); }
function geraetSkin(D){ if(!GSK.ready){ GSK.pend.push(D); return; } if(D.skinned) return; D.skinned = true; const d = SKINDEF[D.type]; if(!d) return;
  const ghostParts = { body: 1, geraet: 1, schwert: 1 }, keep = new Set();
  // was sichtbar bleibt: alle Teile (außer Hülle), Kette, Messer, Gras, Klingen
  D.root.traverse(o => { const pt = o.userData && o.userData.part; if(pt && !ghostParts[pt]) o.traverse(q => keep.add(q)); });
  if(D.disc) D.disc.traverse(q => keep.add(q)); if(D.rope) keep.add(D.rope);
  D.root.traverse(o => { if(!(o.isMesh || o.isSprite) || keep.has(o)) return; const pt = partOf(o); if(pt && ghostParts[pt.userData.part]){ o.material = GHOST(); return; } o.visible = false; });
  const P = n => (D.parts[n] || [])[0];
  if(D.type === 'saege'){ skinMesh(d.scenes[0], d, D.root);
    setHome(P('tankDeckel'), -.135, .06, .325); setHome(P('oelDeckel'), .1, -.07, .325); setHome(P('haube'), 0, 0, .335); setHome(P('kerze'), -.03, .03, .31); setHome(P('stecker'), -.03, .03, .345); setHome(P('filter'), .01, -.03, .315);
    setHome(P('griff'), -.08, -.18, .2); P('kette').scale.x = .93; }
  if(D.type === 'maeher'){ skinMesh(d.scenes[0], d, D.tilt); skinMesh(d.scenes[1], d, D.holm);
    const hb = P('haube'); setHome(hb, 0, -.06, .45); hb.traverse(m => { if(m.isMesh && m.material.color && !m.material.map) m.material = M(0x2a2d30, { roughness: .5 }); });
    setHome(P('kerze'), .07, -.02, .43); setHome(P('stecker'), .07, -.02, .47); setHome(P('filter'), -.06, -.1, .44); setHome(P('tankDeckel'), .15, .1, .21); setHome(P('oelDeckel'), -.12, .14, .23);
    setHome(P('messer'), 0, 0, .045); (D.clumps || []).forEach(c => setHome(c, c.position.x, c.position.y, .05));
    const gr = P('griff'); setHome(gr, .186, -.735, .894); gr.traverse(m => { if(m.isMesh) m.material = GHOST(); }); box(.18, .1, .1, GHOST(), 0, 0, 0, gr); }
  if(D.type === 'robot'){ skinMesh(d.scenes[0], d, D.flip);
    const dp = P('display'); setHome(dp, 0, .02, .355); dp.material = GHOST(); dp.scale.set(1.6, 1.8, 1.5); if(D.led) D.led.visible = false;
    if(D.disc) D.disc.position.z = .04;
    (D.wgrass || []).forEach((c, k) => { const w = Math.floor(k/3), i = k % 3, sx = w ? .245 : -.245; c.position.set(sx + (i - 1)*.016, .23, .142); c.scale.setScalar((1 + i*.03)*1.45); if(c.userData.home) c.userData.home.copy(c.position); }); }
  D.parts = collect(D.root); }
function collect(g){ const P = {}; g.traverse(o => { if(o.userData && o.userData.part){ (P[o.userData.part] = P[o.userData.part] || []).push(o); } }); return P; }
function animParts(D, dt){ D.root.traverse(o => { const u = o.userData; if(!u || !u.home) return; u.t += ((u.open ? 1 : 0) - u.t)*(1 - Math.exp(-dt*9));
  o.position.copy(u.home); if(u.off) o.position.addScaledVector(u.off, u.t); o.rotation.copy(u.homeR); if(u.rot){ o.rotation.x += u.rot.x*u.t; o.rotation.y += u.rot.y*u.t; o.rotation.z += u.rot.z*u.t; } }); }
// ---------- Fehlerbilder ----------
const F = {
  tank: { name: 'Tank leer', dev: ['saege', 'maeher'], steps: [['tankDeckel', 'tap', 'Tankdeckel aufschrauben'], ['kanister', 'hold', 'Benzin einfüllen – Kanister gedrückt halten'], ['tankDeckel', 'tap', 'Tankdeckel zuschrauben']] },
  oil: { name: 'Kein Öl', dev: ['saege', 'maeher'], steps: [['oelDeckel', 'tap', 'Öldeckel aufmachen'], ['oelkanne', 'fill', 'Öl nachfüllen – im grünen Bereich loslassen!'], ['oelDeckel', 'tap', 'Öldeckel zumachen']] },
  kette: { name: 'Kette verkehrt herum drauf', dev: ['saege'], steps: [['raddeckel', 'tap', 'Kettenraddeckel abschrauben'], ['kette', 'tap', 'Kette umdrehen'], ['raddeckel', 'tap', 'Deckel wieder festschrauben']] },
  stumpf: { name: 'Kette stumpf', dev: ['saege'], steps: [['kette', 'swipe', 'Kette schärfen: mit dem Finger 6× über die Kette feilen']] },
  kerze: { name: 'Zündkerze verrußt', dev: ['saege', 'maeher'], steps: [['haube', 'tap', 'Haube abnehmen'], ['stecker', 'tap', 'Zündkerzenstecker abziehen'], ['kerze', 'tap', 'Alte Zündkerze herausdrehen'], ['neueKerze', 'tap', 'Neue Zündkerze aus der Kiste nehmen'], ['stecker', 'tap', 'Stecker wieder aufstecken'], ['haube', 'tap', 'Haube wieder drauf']] },
  filter: { name: 'Luftfilter verstopft', dev: ['saege', 'maeher'], steps: [['haube', 'tap', 'Haube abnehmen'], ['filter', 'multi', 'Luftfilter ausklopfen (5× tippen)'], ['haube', 'tap', 'Haube wieder drauf']] },
  gras: { name: 'Gehäuse voller Gras, Messer stumpf', dev: ['maeher'], steps: [['geraet', 'tap', 'Mäher zum Reinigen kippen'], ['gras', 'clear', 'Gras herauskratzen'], ['messer', 'tap', 'Stumpfes Messer abschrauben'], ['neuesMesser', 'tap', 'Neues Messer aus dem Regal nehmen'], ['geraet', 'tap', 'Mäher wieder hinstellen']] },
  robot: { name: 'Räder und Klingen voller Gras', dev: ['robot'], steps: [['geraet', 'tap', 'Roboter umdrehen'], ['radgras', 'clear', 'Gras von den Rädern ziehen'], ['klinge', 'clear', 'Stumpfe Klingen tauschen'], ['geraet', 'tap', 'Roboter wieder umdrehen']] } };
const DECOY = { saege: ['Vergaser verharzt', 'Zündspule defekt'], maeher: ['Seilzug gerissen', 'Vergaser verharzt'], robot: ['Akku tiefentladen', 'Begrenzungsdraht gerissen'] };
const DEVNAME = { saege: 'Motorsäge', maeher: 'Rasenmäher', robot: 'Mähroboter' };
// ---------- Kunden (Marios Sprüche + mehr) ----------
// a: Antworten [Text, Wirkung]: +1 gut, 0 geht so, -1 frech. dev/fault: Gerät für die Werkstatt
const KUNDEN = [
  { q: '„Natürlich habe ich getankt!“', dev: 'saege', fault: 'tank', a: [['Kein Problem – ich schau gleich mal mit Ihnen in den Tank.', 1], ['Hm. Komisch.', 0], ['Mit Luft allein läuft sie halt nicht.', -1]] },
  { q: '„Oh … Öl hab ich nicht nachgeschaut!“', dev: 'maeher', fault: 'oil', a: [['Gut, dass Sie gleich kommen – wir füllen auf und prüfen den Motor.', 1], ['Das merkt man spätestens beim Kolbenfresser.', 0], ['Dann hat er jetzt halt Durst.', -1]] },
  { q: '„Gestern ging das Ding noch einwandfrei!“', dev: 'maeher', fault: 'kerze', a: [['Das glaube ich Ihnen – wir schauen sofort nach.', 1], ['Das sagen sie alle.', 0], ['Und heute ist eben heute.', -1]] },
  { q: '„Gestern ging das Ding noch einwandfrei!“', dev: 'saege', fault: 'filter', a: [['Klar – ich schau mir die Säge direkt an.', 1], ['Gestern war auch noch Sommer …', 0], ['Gestern war sie ja auch noch nicht bei Ihnen.', -1]] },
  { q: '„Die schneidet nichts!“', dev: 'saege', fault: 'kette', a: [['Ich schau mir die Kette an – manchmal ist sie nur verkehrt herum drauf.', 1], ['Haben Sie fester gedrückt?', 0], ['Man sollte die Kette auch richtig herum draufmachen!', -1]] },
  { q: '„Die schneidet nichts mehr, wie ein Buttermesser!“', dev: 'saege', fault: 'stumpf', a: [['Die Kette ist stumpf – ich schärfe sie Ihnen gleich.', 1], ['Butter schneidet sie bestimmt noch.', 0], ['Steine sägen macht sie halt nicht mit.', -1]] },
  { q: '„Den hab ich nur einmal benutzt!“', dev: 'maeher', fault: 'gras', a: [['Dann machen wir ihn wieder wie neu – Reinigung und neues Messer.', 1], ['Einmal – aber dafür richtig lang?', 0], ['Einmal? Im Moor?', -1]] },
  { q: '„Der Mähroboter mäht nur noch im Kreis!“', dev: 'robot', fault: 'robot', a: [['Das sind meistens die Räder voller Gras – ich schau gleich nach.', 1], ['Vielleicht ist ihm schwindlig.', 0], ['Der will halt auch mal Karussell fahren.', -1]] },
  { q: '„Im Internet kostet der aber 30 € weniger!“', a: [['Bei uns sind Aufbau, Einweisung und Service vor Ort dabei.', 1], ['Dann kaufen Sie ihn doch im Internet.', -1], ['Hm, ich frag mal den Chef.', 0]] },
  { q: '„Ich leih den Häcksler nur kurz aus – so zwei Wochen.“', a: [['Gern! Für zwei Wochen machen wir Ihnen einen guten Wochenpreis.', 1], ['Kurz ist bei uns ein halber Tag.', 0], ['Zwei Wochen ist nicht kurz.', -1]] },
  { q: '„Haben Sie den auch in Rot?“', a: [['In Rot leider nicht – aber in unserem Grün schneidet er genauso gut.', 1], ['Nein.', 0], ['Wir können ihn anmalen – gegen Aufpreis.', -1]] },
  { q: '„Mein Mann sagt, das ist auf Garantie!“', a: [['Ich schau mir den Kaufbeleg an und prüfe das fair für Sie.', 1], ['Ist Ihr Mann Mechaniker?', 0], ['Dann soll Ihr Mann ihn reparieren.', -1]] },
  { q: '„Können Sie da mal schnell drüberschauen? Dauert doch nur zwei Minuten.“', dev: 'maeher', fault: 'filter', a: [['Klar – ich schau gleich, was er hat.', 1], ['Zwei Minuten dauert schon das Abladen.', 0], ['Bei Ihnen vielleicht.', -1]] },
  { q: '„Brauch ich für die Säge echt eine Schutzhose?“', a: [['Ja, unbedingt – ich zeig Ihnen gleich unsere Schnittschutzhosen.', 1], ['Nur wenn Sie Ihre Beine behalten wollen.', 0], ['Nein, Jeans reichen. (Bitte nicht!)', -1]] },
  { q: '„Ich hab den Mäher im Winter mit vollem Tank in den Schuppen gestellt …“', dev: 'maeher', fault: 'kerze', a: [['Passiert oft – ich mach ihn wieder startklar.', 1], ['Mutig.', 0], ['Dann hat er jetzt Winterschlaf.', -1]] } ];
// =====================================================================
// LADEN – Theke + Werkstatt (Modi: laden, theke, werk)
// =====================================================================
const L = { W: null, q: [], wait: [], done: [], bench: null, view: 'theke' };
function buildShop(){ const W = new T.Group(); L.W = W; S.LV.add(W); W.visible = false;
  const floor = plane(26, 16, M(0x8c8f8a, { roughness: .95 }), W); floor.position.set(5, 3, 0); floor.receiveShadow = true;
  const fl2 = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#9a9d97'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7e817b'; x.lineWidth = 3; for(let i = 0; i <= w; i += 64){ x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
  fl2.wrapS = fl2.wrapT = T.RepeatWrapping; fl2.repeat.set(6, 4); floor.material.map = fl2;
  const wallM = M(0xe9e4d6, { roughness: .95 });
  if(!C.ar){ const ceil = plane(26, 16, M(0xf2efe6, { roughness: 1, side: T.DoubleSide }), W); ceil.position.set(5, 3, 4); for(let i = 0; i < 4; i++) for(let j = 0; j < 3; j++){ const lp = plane(1.6, .3, new T.MeshBasicMaterial({ color: 0xfffbe8, side: T.DoubleSide }), W); lp.position.set(-5 + i*6, j*4, 3.98); } } box(26, .2, 4, wallM, 5, 11, 2, W); box(.2, 16, 4, wallM, -8, 3, 2, W); box(.2, 16, 4, wallM, 18, 3, 2, W); box(.2, 6, 4, wallM, 7, 8, 2, W); box(.2, 6, 4, wallM, 7, -2, 2, W);   // Trennwand Laden | Werkstatt mit Durchgang
  // Regale mit Geräten an der Rückwand
  for(let r = 0; r < 3; r++){ box(10, .5, .05, M(0x6b4a2a), -1.5, 10.6, .8 + r*.9, W); for(let i = 0; i < 9; i++){ const c = pickR([0xe8661c, 0x237435, 0xb3202a, 0xf2b40a, 0x2a5ea8]); box(.7, .4, .5, M(c, { roughness: .5 }), -5.6 + i*1.05, 10.6, 1.08 + r*.9, W); } }
  const shopSign = plane(5, 1.1, new T.MeshBasicMaterial({ map: logoTex(1024, 220, 'SPINDLER', '#237435', '#fff') }), W); shopSign.rotation.x = Math.PI/2; shopSign.position.set(-1.5, 10.88, 3.4);
  // Theke
  box(5.2, .8, 1.05, M(0x4a3524, { roughness: .6 }), 0, 1.6, .52, W); box(5.4, .95, .06, M(0x2b2f31, { roughness: .4 }), 0, 1.6, 1.07, W);
  const tf = plane(3, .7, new T.MeshBasicMaterial({ map: logoTex(1024, 240, 'SPINDLER', '#237435', '#fff') }), W); tf.rotation.x = Math.PI/2; tf.position.set(0, 2.01, .55);
  box(.4, .35, .25, M(0x23272a), -1.9, 1.5, 1.22, W); const scr = plane(.3, .2, new T.MeshBasicMaterial({ color: 0x3aa0ff }), W); scr.position.set(-1.9, 1.38, 1.38); scr.rotation.x = 1.2;   // Kasse
  const bell = new T.Mesh(new T.SphereGeometry(.07, 12, 8, 0, Math.PI*2, 0, Math.PI/2), M(0xd4af37, { metalness: .9, roughness: .2 })); bell.rotation.x = Math.PI/2; bell.position.set(1.9, 1.8, 1.1); W.add(bell);
  fir(W, -6.5, 8.5, .7, true); fir(W, 5.8, 9.5, .45, true);
  S.chains.push(...lightChain(W, [[-8, 10.8, 3.6], [7, 10.8, 3.6]], 40, .22));
  for(const [x, y] of [[-5.5, 2.5], [-5.5, 3.6], [-5.5, 4.7]]){ box(.55, .55, .08, M(0x237435), x, y, .48, W); box(.08, .55, .55, M(0x237435), x - .27, y, .75, W); for(const [dx, dy] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) cyl(.025, .45, M(0x222222), x + dx, y + dy, .22, W, 'z'); }   // Wartestühle
  const ws = plane(2.6, .5, new T.MeshBasicMaterial({ map: label('Wartebereich', 512, 96, '#ffffff', 'bold 52px Arial'), transparent: true }), W); ws.rotation.set(Math.PI/2, Math.PI/2, 0); ws.position.set(-7.88, 3.6, 2.2);
  // Werkstatt
  box(3, 1.1, .08, M(0x6f7478, { metalness: .5, roughness: .4 }), 12, 1.4, .9, W); for(const [x, y] of [[10.6, .9], [13.4, .9], [10.6, 1.9], [13.4, 1.9]]) box(.08, .08, .86, M(0x333333), x, y, .43, W);
  const peg = plane(3.2, 1.6, M(0xc9a978, { roughness: 1 }), W); peg.rotation.x = Math.PI/2; peg.position.set(12, 2.2, 1.9);
  for(let i = 0; i < 9; i++){ const t = box(.05, .02, .35 + Math.random()*.2, M(pickR([0xb3202a, 0x2a5ea8, 0x222222, 0xf2b40a])), 10.7 + i*.32, 2.17, 1.85, W); t.rotation.y = Math.random()*.4 - .2; }
  const lamp = glow(0xfff0d0, 1.2, W); lamp.position.set(12, 1.3, 2.6); box(1.4, .12, .05, M(0x222222), 12, 1.3, 2.62, W);
  const wl = plane(2.2, .5, new T.MeshBasicMaterial({ map: label('Meisterwerkstatt', 512, 110, '#ffffff', 'bold 60px Arial'), transparent: true }), W); wl.rotation.x = Math.PI/2; wl.position.set(12, 2.18, 3.1);
  // Ersatzteil-Ablage
  L.tray = new T.Group(); L.tray.position.set(12.75, 1.05, .94); W.add(L.tray); box(.7, .5, .04, M(0x2b2f31), 0, 0, 0, L.tray);
  const kan = grp('kanister', L.tray, -.18, .05, .14); box(.18, .09, .24, M(0xc0182a), 0, 0, 0, kan); box(.03, .03, .08, M(0x222222), .06, 0, .14, kan); mkPart(kan, 'kanister');
  const ok = grp('oelkanne', L.tray, .05, .12, .1); cyl(.045, .16, M(0x2a5ea8), 0, 0, 0, ok, 'z'); cyl(.015, .05, M(0xffffff), 0, 0, .1, ok, 'z'); mkPart(ok, 'oelkanne');
  const nk = grp('neueKerze', L.tray, .2, -.1, .05); box(.12, .06, .06, M(0xf3d08b), 0, 0, 0, nk); mkPart(nk, 'neueKerze');
  const nm = grp('neuesMesser', L.tray, .03, -.13, .03); box(.3, .05, .01, M(0xc2c8cc, { metalness: .8 }), 0, 0, 0, nm); mkPart(nm, 'neuesMesser');
  L.trayParts = collect(L.tray);
  L.sparks = []; }
// Kunde erzeugen
let PID = 0;
function newCustomer(){ const k = L.pool.length ? L.pool.pop() : pickR(KUNDEN); const p = person(); p.userData.pid = PID++; p.position.set(3.2, 9.6, 0); p.rotation.z = 0; L.W.add(p); setMood(p, .7); p.userData.mood.visible = false;
  return { p, k, mood: .72, pat: 1, state: 'kommt', tgt: null, dev: null }; }
function qPos(i){ return V3(.2 + i*.35, 2.45 + i*1.0, 0); }
function walkTo(c, dt){ if(!c.tgt) return false; const d = c.tgt.clone().sub(c.p.position); d.z = 0; const l = d.length(); if(l < .05){ c.p.position.x = c.tgt.x; c.p.position.y = c.tgt.y; animPerson(c.p, dt, false, S.t); return false; }
  const v = Math.min(l, 1.9*dt); c.p.position.addScaledVector(d.normalize(), v); c.p.rotation.z = Math.atan2(-d.x, d.y) + Math.PI; animPerson(c.p, dt, true, S.t); return true; }
function ladenStart(mode, ctx){ L.mode = mode; L.W.visible = true; for(const c of [...L.q, ...L.wait, ...L.done]) { c.p.parent && c.p.parent.remove(c.p); if(c.dev) c.dev.root.parent && c.dev.root.parent.remove(c.dev.root); } if(L.bench){ L.bench.dev.root.parent && L.bench.dev.root.parent.remove(L.bench.dev.root); }
  L.q = []; L.wait = []; L.done = []; L.bench = null; L.repQ = []; L.view = mode === 'werk' ? 'werk' : 'theke'; L.t = 0; L.next = 1; L.money = 0; L.score = 0; L.happy = 0; L.angry = 0; L.reps = 0; L.stars = []; L.talking = null; L.served = 0;
  L.pool = shuffle(KUNDEN.filter(k => mode === 'theke' ? true : mode === 'werk' ? !!k.dev : true).slice());
  L.limit = mode === 'laden' ? 240 : 1e9; L.goal = mode === 'theke' ? 10 : mode === 'werk' ? 6 : 0;
  allOff(); show('swBtn', mode === 'laden'); swLabel(); show('ticket', mode !== 'theke');
  if(mode === 'werk'){ for(let i = 0; i < L.goal; i++){ const k = L.pool[i % L.pool.length]; L.repQ.push({ k, c: null }); } nextBench(); }
  if(ctx.ar) placeView(); ctx.hint(mode === 'laden' ? 'Samstag, 11:55 Uhr – gleich ist Feierabend! Vorne an der Theke warten die Kunden, hinten in der Werkstatt ihre Geräte. Oben rechts wechselst du zwischen Theke und Werkstatt. Bis 12:00 Uhr alles erledigen!'
    : mode === 'theke' ? 'Hinter der Theke: Hör dir an, was die Kunden sagen, und antworte so, dass sie zufrieden wieder gehen. Frech ist lustig – kostet aber Sterne!'
    : 'Meisterwerkstatt: Erst herausfinden, was das Gerät hat, dann reparieren (die Teile antippen) – und zum Schluss Probestart!', 9000); }
const swLabel = () => { $('swBtn').textContent = L.view === 'theke' ? '🔧 Werkstatt' + (L.repQ && L.repQ.length + (L.bench ? 1 : 0) ? ` (${L.repQ.length + (L.bench ? 1 : 0)})` : '') : '🧾 Theke' + (L.q && L.q.length ? ` (${L.q.length})` : ''); };
$('swBtn').addEventListener('click', () => { L.view = L.view === 'theke' ? 'werk' : 'theke'; swLabel(); show('talk', false); if(L.view === 'werk'){ stepBar(L.bench ? L.bench.hint : 'Keine Geräte da – zurück an die Theke!'); if(L.bench && L.bench.phase === 'diag') diagAsk(); } else { stepBar(''); gauge(null); L.talking = null; } if(C.ar) placeView(); SFX().tone(660, .08, 'sine', .05); });
function placeView(){ if(L.view === 'theke') placeAR(L.W, 1/6, V3(0, 2.4, 0), .42); else placeAR(L.W, 1/2.4, V3(12, 1.4, 0), .34); }
function ladenUpdate(dt, ctx){ L.t += dt; const m = L.mode;
  // Kunden kommen
  if(m !== 'werk'){ L.next -= dt; const maxQ = m === 'theke' ? 1 : 4; const nAct = L.q.filter(c => c.state !== 'geht').length; if(L.next <= 0 && nAct < maxQ && (m !== 'theke' || L.served + nAct < L.goal) && L.t < L.limit - 20){ const c = newCustomer(); L.q.push(c); L.next = m === 'theke' ? 1.5 : rnd(14, 22); SFX().bell && SFX().bell(1320, .05); } }
  const act = L.q.filter(c => c.state !== 'geht'); act.forEach((c, i) => { c.tgt = qPos(i); walkTo(c, dt); if(i > 0 || c.state !== 'dran') { c.pat -= dt/(m === 'laden' ? 75 : 1e9); } c.p.userData.mood.visible = m === 'laden';
    if(m === 'laden') setMood(c.p, Math.max(0, c.mood*(.4 + .6*c.pat)));
    if(c.pat <= 0 && c.state !== 'geht'){ c.state = 'geht'; L.angry++; L.stars.push(1); C.toast('Kunde ist sauer gegangen! ⭐', 1300); SFX().tone(140, .4, 'square', .06); } });
  // vorderster Kunde ist dran
  const c0 = act[0]; if(c0 && c0.state === 'kommt' && c0.p.position.distanceTo(qPos(0)) < .1){ c0.state = 'dran'; if(c0.k.dev){ c0.dev = mkDev(c0.k.dev); c0.dev.root.position.set(.75, 1.6, 1.1); c0.dev.root.rotation.z = c0.k.dev === 'maeher' ? Math.PI : 0; c0.dev.root.scale.setScalar(.85); L.W.add(c0.dev.root); } }
  if(c0 && c0.state === 'dran' && L.view === 'theke' && !L.talking){ L.talking = c0; c0.p.rotation.z = 0; ask(c0); }
  // Abholer: fertiges Gerät zurückgeben, sobald Theke frei ist
  if(L.view === 'theke' && !L.talking && L.done.length && (!c0 || c0.state === 'kommt')){ const d = L.done.shift(); returnDevice(d); }
  // wartende Kunden
  L.wait.forEach((c, i) => { if(c.state === 'wartet'){ c.tgt = V3(-5.1, 2.5 + i*1.1, 0); if(!walkTo(c, dt)) c.p.rotation.z = Math.PI/2; c.pat -= dt/110; setMood(c.p, Math.max(0, c.mood*(.4 + .6*c.pat)));
    if(c.pat <= 0){ c.state = 'geht'; L.angry++; L.stars.push(1); C.toast('„Ich hol ihn morgen!“ – sauer gegangen ⭐', 1400); } } });
  // gehende Kunden zur Tür
  for(const c of [...L.q, ...L.wait]) if(c.state === 'geht'){ c.tgt = V3(3.2, 10.2, 0); if(!walkTo(c, dt)){ c.p.parent && c.p.parent.remove(c.p); c.gone = true; } }
  L.q = L.q.filter(c => !c.gone && c.state !== 'wartet'); L.wait = L.wait.filter(c => !c.gone);
  // Werkstatt
  if(L.bench){ animParts(L.bench.dev, dt); benchUpdate(dt); } animParts({ root: L.tray }, dt);
  for(const s of L.sparks){ s.t += dt; s.o.position.addScaledVector(s.v, dt); s.v.z -= 3*dt; s.o.material.opacity = Math.max(0, 1 - s.t*1.6); if(s.t > .8){ s.o.parent && s.o.parent.remove(s.o); s.dead = true; } } L.sparks = L.sparks.filter(s => !s.dead);
  // Anzeigen
  const clock = m === 'laden' ? (() => { const sec = Math.min(L.limit, L.t)/L.limit*300; return `11:${String(55 + Math.floor(sec/60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`; })() : null;
  const st = L.stars.length ? (L.stars.reduce((a, b) => a + b, 0)/L.stars.length).toFixed(1).replace('.', ',') : '–';
  C.hud(m === 'werk' ? `🔧 <b>${L.reps}</b>/${L.goal}` : `⭐ <b>${st}</b>`, m === 'laden' ? `🕛 <b>${clock}</b>` : m === 'theke' ? `🧾 <b>${L.served}</b>/${L.goal}` : `💶 <b>${L.money}</b> €`);
  if(m !== 'theke') $('ticket').innerHTML = `🔧 Werkstatt: ${L.repQ.length + (L.bench ? 1 : 0)} Gerät(e)<br>✅ Fertig zum Abholen: ${L.done.length}<br>🪑 Wartende: ${L.wait.filter(c => c.state === 'wartet').length}<br>💶 ${L.money} €`;
  if(L.view === 'theke') swLabel();
  if(!ctx.ar) ladenCam(dt);
  if(m === 'laden' && L.t >= L.limit) return ladenEnd('zeit'); if(m === 'theke' && L.served >= L.goal && !L.talking) return ladenEnd(); if(m === 'werk' && L.reps >= L.goal) return ladenEnd(); }
// Kamera so weit weg, dass die Szene bei jedem Seitenverhältnis (Handy hochkant!) ganz ins Bild passt
function frame(tg, dir, span, fov, aspO){ const asp = aspO || C.camera.aspect || 1, vf = fov*Math.PI/180, hf = 2*Math.atan(Math.tan(vf/2)*asp), d = (span/2)/Math.tan(Math.min(hf, vf*1.6)/2); return tg.clone().add(dir.clone().normalize().multiplyScalar(d)); }
function ladenCam(dt){ const w = L.view === 'werk', bs = w && L.bench && L.bench.phase === 'start' && L.bench.dev.type === 'maeher' && L.bench.dev.parts.griff, gp = bs ? L.W.worldToLocal(L.bench.dev.parts.griff[0].getWorldPosition(V3())) : null, wt = gp ? V3(12.15, 1.25, .95).lerp(gp, .5) : V3(12.15, 1.25, .95), ca = C.camera.aspect || 1, tgt = w ? { t: wt, E: frame(wt, V3(0, -1, 1.05), gp ? 3.1 : 2.15, 52, Math.max(1, ca)), f: ca < 1 ? Math.min(100, 2*Math.atan(Math.tan(26*Math.PI/180)/ca)*180/Math.PI) : 52 } : { t: V3(.3, 3.6, 1.3), E: V3(0, (C.camera.aspect || 1) < 1 ? .95 : .15, 1.75), f: Math.min(88, 2*Math.atan(Math.tan(36.5*Math.PI/180)/(C.camera.aspect || 1))*180/Math.PI) };
  L.camE = L.camE ? L.camE.lerp(tgt.E, 1 - Math.pow(.004, dt)) : tgt.E.clone(); L.camT = L.camT ? L.camT.lerp(tgt.t, 1 - Math.pow(.004, dt)) : tgt.t.clone(); look(L.W, L.camE, L.camT, tgt.f); }
function ask(c){ const k = c.k, answers = shuffle(k.a.map(([t, v]) => ({ t, v }))); setMood(c.p, c.mood);
  talk(k.q, '🧑 Kunde' + (k.dev ? ` · bringt einen ${DEVNAME[k.dev]}` : ''), answers, a => { c.mood = Math.max(0, Math.min(1, c.mood + a.v*.28)); setMood(c.p, c.mood); L.served++;
    const pts = a.v > 0 ? 100 : a.v === 0 ? 30 : 10; L.score += pts;
    if(a.v > 0){ SFX().catch(); C.toast('Top Antwort! 👍', 900); } else if(a.v < 0){ SFX().tone(220, .25, 'square', .05); C.toast(pickR(['Autsch! 😬', 'Frech! 😅', 'Das gibt Ärger …']), 1000); } else C.toast('Naja … 🤷', 800);
    if(k.dev && L.mode !== 'theke'){ // Gerät in die Werkstatt, Kunde wartet
      c.state = 'wartet'; L.wait.push(c); L.repQ.push({ k, c }); if(c.dev){ c.dev.root.parent && c.dev.root.parent.remove(c.dev.root); c.dev = null; } if(!L.bench) nextBench(); C.hint('Gerät ist in der Werkstatt – der Kunde wartet. Ab nach hinten! 🔧', 2500); }
    else { L.stars.push(Math.max(1, Math.round(1 + c.mood*4))); c.state = 'geht'; if(c.dev){ const d = c.dev; setTimeout(() => d.root.parent && d.root.parent.remove(d.root), 600); } }
    setTimeout(() => { L.talking = null; }, 700); }); }
function returnDevice(d){ const c = d.c; L.reps; if(!c || c.state !== 'wartet'){ return; } c.state = 'geht'; const speed = Math.max(0, c.pat);
  const pay = 40 + Math.round(speed*60); L.money += pay; L.score += 150 + Math.round(speed*100); c.mood = Math.min(1, c.mood + .3); setMood(c.p, c.mood); L.stars.push(Math.max(1, Math.min(5, Math.round(1 + c.mood*4))));
  C.toast(`Abgeholt! +${pay} € 💶`, 1200); SFX().win && SFX().catch(); }
function mkDev(type){ return type === 'saege' ? buildSaege() : type === 'maeher' ? buildMaeher() : buildRobot(); }
// Werkbank
function nextBench(){ if(L.bench || !L.repQ.length){ if(!L.bench && L.view === 'werk') stepBar(L.mode === 'laden' ? 'Keine Geräte da – zurück an die Theke!' : ''); return; }
  for(const arr of Object.values(L.trayParts)) for(const o of arr){ o.visible = true; o.userData.cleared = false; o.userData.open = 0; }   // Ablage für jedes Gerät neu bestücken
  const job = L.repQ.shift(), D = mkDev(job.k.dev), fault = job.k.fault; D.root.position.set(11.75, 1.25, .94); D.root.rotation.z = job.k.dev === 'saege' ? 0 : job.k.dev === 'maeher' ? Math.PI : 0; L.W.add(D.root);
  if(fault === 'kette'){ D.teeth.forEach(t => t.rotation.y = -.6); D.chainRev = true; } if(fault === 'filter') D.parts.filter[0].children[0].material.color.setHex(0x3a2c18); if(fault === 'kerze') D.parts.kerze[0].children[0].material.color.setHex(0x2a2a2a);
  if(fault === 'stumpf') D.teeth.forEach(t => t.scale.set(1, 1, .4)); if(fault !== 'gras' && D.clumps) D.clumps.forEach(c => c.visible = false); if(fault !== 'robot' && D.wgrass) D.wgrass.forEach(c => c.visible = false); if(fault === 'robot') D.blades.forEach(b => b.material = M(0x6a4a2a));
  L.bench = { job, dev: D, fault, phase: 'diag', step: 0, t: 0, err: 0, hold: 0, level: .2, cnt: 0, swipe: 0, hint: '', ex: null };
  if(L.view === 'werk') diagAsk(); }
function diagAsk(){ const b = L.bench; if(!b || b.phase !== 'diag') return; const dt = b.job.k.dev, pool = Object.keys(F).filter(f => F[f].dev.includes(dt) && f !== b.fault).map(f => ({ t: F[f].name, f })).concat(DECOY[dt].map(t => ({ t, f: '-' }))), opts = shuffle(pool).slice(0, 2); opts.push({ t: F[b.fault].name, f: b.fault }); shuffle(opts);
  stepBar(`🔍 ${DEVNAME[dt]}: Was hat das Gerät?`); b.hint = `🔍 ${DEVNAME[dt]}: Was hat das Gerät?`;
  talk(`Der Kunde sagt: ${b.job.k.q}`, '🔍 Diagnose', opts, a => { if(a.f === b.fault){ SFX().catch(); C.toast('Richtig erkannt! 🔍', 900); L.score += 100; b.phase = 'rep'; b.step = 0; b.t = 0; setStep(); }
    else { b.err++; L.score -= 40; SFX().tone(200, .25, 'square', .05); C.toast('Nein – schau nochmal genau hin!', 1100); setTimeout(diagAsk, 900); } }); }
function setStep(){ const b = L.bench, st = F[b.fault].steps[b.step]; if(!st){ b.phase = 'start'; const D = b.dev; if(D.tilt && D.tiltOn){ D.tiltOn = false; D.tilt.rotation.x = 0; D.tilt.position.set(0, 0, 0); D.holm.visible = true; }
    b.hint = D.type === 'robot' ? '▶ Probelauf: aufs blinkende Bedienfeld tippen' : D.type === 'maeher' ? '▶ Probestart: gelben Anlasser-Griff am Holm antippen und schnell wegziehen!' : '▶ Probestart: Anwerfgriff schnell wegziehen!'; stepBar(b.hint); gauge(null); startMarker(true); return; }
  b.hint = `🔧 ${b.step + 1}/${F[b.fault].steps.length}: ${st[2]}`; stepBar(b.hint); b.t = 0; b.hold = 0; b.cnt = 0; b.swipe = 0; gauge(st[1] === 'hold' ? 0 : st[1] === 'fill' ? b.level : null, st[1] === 'fill' ? .72 : null, .9); }
function partsNamed(n){ const b = L.bench; return (b.dev.parts[n] || []).concat(L.trayParts[n] || []); }
function benchUpdate(dt){ const b = L.bench; b.t += dt; const st = b.phase === 'rep' ? F[b.fault].steps[b.step] : null;
  // Hinweis: nach 6 s blinkt das richtige Teil
  const tgtName = st ? st[0] : b.phase === 'start' ? (b.dev.type === 'robot' ? 'display' : 'griff') : null;
  b.dev.root.traverse(o => { if(o.material && o.material.emissive && o.userData.glowSet) { o.material.emissive.setHex(0); o.userData.glowSet = false; } }); L.tray.traverse(o => { if(o.material && o.material.emissive && o.userData.glowSet){ o.material.emissive.setHex(0); o.userData.glowSet = false; } });
  if(L.marker){ L.marker.visible = !!L.markerOn && L.view === 'werk' && !!L.bench && L.bench.phase === 'start'; }
  if(L.marker && L.marker.visible){ L.marker.position.z = L.marker.userData.z + Math.sin(S.t*6)*.03; L.marker.quaternion.copy(C.camera.quaternion); L.marker.quaternion.premultiply(L.W.getWorldQuaternion(new T.Quaternion()).invert()); }
  if(tgtName && (b.t > 6 || b.phase === 'start') && L.view === 'werk'){ const on = Math.sin(b.t*8) > 0; for(const p of partsNamed(tgtName)) p.traverse(o => { if(o.material && o.material.emissive){ o.material.emissive.setHex(on ? 0x336622 : 0); o.userData.glowSet = true; } }); }
  if(st && (st[1] === 'hold' || st[1] === 'fill') && b.holding){ const r = st[1] === 'hold' ? .45 : .32; if(st[1] === 'hold'){ b.hold += dt*r; gauge(b.hold); } else { b.level += dt*r; gauge(b.level, .72, .9); }
    if(Math.random() < dt*8) SFX().noise(.08, .03, 500);
    if(st[1] === 'hold' && b.hold >= 1){ b.holding = false; stepDone(); }
    if(st[1] === 'fill' && b.level > 1){ b.holding = false; b.level = .45; b.err++; L.score -= 30; C.toast('Zu viel Öl! Wieder abgelassen …', 1200); SFX().tone(180, .3, 'square', .05); gauge(b.level, .72, .9); } }
  if(b.phase === 'run'){ b.runT -= dt; if(b.dev.type === 'saege'){ b.dev.teeth.forEach((t, i) => t.parent.visible = ((i + Math.floor(b.t*30)) % 3) !== 0); } if(b.dev.blade) b.dev.blade.rotation.z += dt*40; if(b.dev.disc) b.dev.disc.rotation.z += dt*30;
    b.dev.root.position.z = .94 + Math.sin(b.t*70)*.003; if(b.runT <= 0) finishRepair(); } }
function stepDone(){ const b = L.bench; SFX().tone(880, .08, 'sine', .05); b.step++; setStep(); }
function benchDown(p){ const b = L.bench; if(!b || L.view !== 'werk') return; if(b.phase === 'diag'){ diagAsk(); return; }
  let h = hitList(p, [b.dev.root, L.tray]); let part = h ? partOf(h.object) : null, nm = part ? part.userData.part : null;
  const all = hits(p, [b.dev.root]).map(x => partOf(x.object)).filter(Boolean).map(o => o.userData.part);
  if(b.phase === 'start'){ if(all.includes('griff') && b.dev.type !== 'robot'){ b.pull = { y: p.cy, x: p.cx, t: performance.now() }; return; } if(all.includes('display') && b.dev.type === 'robot'){ startRun(); return; } if(nm) wrong(nm); return; }
  const st = F[b.fault].steps[b.step]; if(!st) return; const [want, kind] = st;
  if(kind === 'clear' && h && nm !== want){ const ws = L.W.getWorldScale(V3()).x; let best = null, bd = .16*ws; for(const o of partsNamed(want)){ if(o.userData.cleared || !shown(o)) continue; const d = o.getWorldPosition(V3()).distanceTo(h.point); if(d < bd){ bd = d; best = o; } } if(best){ part = best; nm = want; } }
  if(want === 'geraet' && kind === 'tap' && h && !L.tray.getObjectById(h.object.id) && (!nm || ['geraet', 'body', 'display', 'haube'].includes(nm))){ act('geraet', part); stepDone(); return; }
  if(nm !== want && h){ const hs = hits(p, [b.dev.root, L.tray]); const ix = hs.findIndex(x => { const o = partOf(x.object); return o && o.userData.part === want && !o.userData.cleared && o.visible !== false; });
    if(ix > 0 && !(nm === 'haube' && !part.userData.open)){ part = partOf(hs[ix].object); nm = want; h = hs[ix]; } }
  if(nm !== want && !(want === 'kette' && h && h.object === b.dev.chainHit) && !(kind === 'clear' && nm === want)){ if(nm) wrong(nm); return; }
  if(kind === 'tap'){ act(want, part); stepDone(); }
  else if(kind === 'hold' || kind === 'fill'){ b.holding = true; }
  else if(kind === 'multi'){ b.cnt++; puff(h.point); part.children[0].material.color.lerp(new T.Color(0xf3ecd8), .25); SFX().noise(.1, .1, 300); if(b.cnt >= 5) stepDone(); }
  else if(kind === 'clear'){ if(part.userData.cleared) return; part.userData.cleared = true; if(want === 'klinge'){ part.material = M(0xd8dde0, { metalness: .8, roughness: .3 }); } else { part.visible = false; puff(h.point, 0x4f8a2f); } SFX().noise(.12, .08, 700);
    if(partsNamed(want).filter(o => o.visible !== false && !o.userData.cleared).length === 0 || partsNamed(want).every(o => o.userData.cleared)) stepDone(); }
  else if(kind === 'swipe'){ b.swiping = true; b.lastSw = L.W.worldToLocal(h.point.clone()); } }
function benchMove(p){ const b = L.bench; if(!b || L.view !== 'werk') return; const st = b.phase === 'rep' ? F[b.fault].steps[b.step] : null;
  if(b.swiping && st && st[1] === 'swipe'){ const h = hitList(p, [b.dev.chainHit]); if(h){ const lp = L.W.worldToLocal(h.point.clone()); if(b.lastSw){ b.swipe += lp.distanceTo(b.lastSw); } b.lastSw = lp; if(Math.random() < .5) spark(h.point); if(Math.random() < .25) SFX().noise(.05, .05, 3500);
      const strokes = Math.floor(b.swipe/.3); stepBar(`🔧 Kette schärfen: ${Math.min(6, strokes)}/6`); if(strokes >= 6){ b.swiping = false; b.dev.teeth.forEach(t => t.scale.set(1, 1, 1)); stepDone(); } } }
  if(b.pull && b.phase === 'start'){ const d = Math.hypot(p.cx - b.pull.x, p.cy - b.pull.y), tt = performance.now() - b.pull.t; if(b.dev.rope) b.dev.rope.scale.y = 1 + d*.6; if(d > 110){ b.pull = null; if(b.dev.rope) b.dev.rope.scale.y = 1; if(tt < 650){ startRun(); } else { C.toast('Schneller ziehen! 💪', 900); SFX().tone(90, .2, 'sawtooth', .05); } } } }
function benchUp(){ const b = L.bench; if(!b) return; const st = b.phase === 'rep' ? F[b.fault].steps[b.step] : null;
  if(st && st[1] === 'fill' && b.holding){ b.holding = false; if(b.level >= .72 && b.level <= .9){ SFX().tone(520, .12, 'triangle', .06); C.toast('Ölstand passt! 👍', 900); stepDone(); } else if(b.level < .72) C.toast('Noch zu wenig – nochmal halten', 1000); }
  b.holding = false; b.swiping = false; b.lastSw = null; if(b.pull){ b.pull = null; if(b.dev.rope) b.dev.rope.scale.y = 1; } }
function wrong(nm){ const b = L.bench; b.err++; L.score -= 10; C.toast(`Das ist ${NAMES[nm] || nm} 😉`, 900); SFX().tone(240, .12, 'triangle', .04); }
function act(name, part){ const b = L.bench, D = b.dev;
  if(name === 'kette'){ D.teeth.forEach(t => t.rotation.y = .6); D.chainRev = false; SFX().noise(.2, .08, 1200); return; }
  if(name === 'kerze'){ part.userData.open = 1; setTimeout(() => part.visible = false, 300); return; }
  if(name === 'neueKerze'){ const k = D.parts.kerze[0]; k.visible = true; k.userData.open = 0; k.children[0].material.color.setHex(0xf0f0ea); part.visible = false; return; }
  if(name === 'messer'){ part.userData.open = 1; setTimeout(() => part.visible = false, 300); return; }
  if(name === 'neuesMesser'){ const m = D.parts.messer[0]; m.visible = true; m.userData.open = 0; m.children[0].material = M(0xe8eef2, { metalness: .9, roughness: .15 }); part.visible = false; return; }
  if(name === 'geraet'){ if(D.tilt){ D.tiltOn = !D.tiltOn; D.tilt.rotation.x = D.tiltOn ? 1.3 : 0; D.tilt.position.set(0, D.tiltOn ? .05 : 0, D.tiltOn ? .3 : 0); D.holm.visible = !D.tiltOn; } if(D.flip){ D.flipOn = !D.flipOn; D.flip.rotation.y = D.flipOn ? Math.PI : 0; D.flip.position.z = D.flipOn ? .22 : 0; } SFX().noise(.15, .1, 250); return; }
  part.userData.open = part.userData.open ? 0 : 1; SFX().tone(part.userData.open ? 520 : 400, .06, 'sine', .04); }
function tagTex(t){ return canvasTex(512, 128, (x, w, h) => { x.fillStyle = 'rgba(20,30,24,.85)'; x.beginPath(); x.roundRect ? x.roundRect(4, 14, w - 8, h - 28, 40) : x.rect(4, 14, w - 8, h - 28); x.fill(); x.strokeStyle = '#ffd34d'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#ffd34d'; x.font = 'bold 58px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w/2, h/2 + 2); }); }
function startMarker(on){ const b = L.bench; if(!L.marker){ const m = new T.Group(); L.W.add(m); L.marker = m;
    const lab = new T.Mesh(new T.PlaneGeometry(.72, .18), new T.MeshBasicMaterial({ map: tagTex('Anlasser ziehen!'), transparent: true, depthTest: false })); lab.position.y = .2; lab.renderOrder = 9; m.add(lab);
    const ar = new T.Mesh(new T.ConeGeometry(.045, .1, 12), new T.MeshBasicMaterial({ color: 0xffd34d, depthTest: false })); ar.rotation.z = Math.PI; ar.position.y = .06; ar.renderOrder = 9; m.add(ar); L.markerLab = lab; }
  const m = L.marker; m.visible = false; L.markerOn = false; if(!on || !b) return; const tg = (partsNamed(b.dev.type === 'robot' ? 'display' : 'griff') || [])[0]; if(!tg) return;
  L.markerLab.material.map = tagTex(b.dev.type === 'robot' ? 'Hier tippen!' : 'Anlasser ziehen!'); L.markerLab.material.needsUpdate = true;
  b.dev.root.updateMatrixWorld(true); const p = L.W.worldToLocal(tg.getWorldPosition(V3())); m.position.copy(p); m.userData.z = p.z + .05; L.markerOn = true; }
function startRun(){ startMarker(false); const b = L.bench; b.phase = 'run'; b.runT = 2.2; stepBar('🎉 Läuft!'); if(b.dev.type === 'robot'){ const s = SFX(); [880, 1100, 1320].forEach((f, i) => s.tone(f, .1, 'sine', .05, i*.12)); s.noise(1.8, .03, 400); } else motor(2); }
function finishRepair(){ const b = L.bench, secs = b.t, pts = Math.max(60, 400 - b.err*30 - Math.round(secs*2)); L.score += pts; L.reps++; C.toast(`Repariert! +${pts}`, 1100); SFX().win && SFX().catch();
  b.dev.root.parent && b.dev.root.parent.remove(b.dev.root); if(b.job.c) L.done.push(b.job); else L.money += 60; L.bench = null; gauge(null); stepBar(''); nextBench(); if(L.mode === 'laden' && L.bench == null && L.view === 'werk') stepBar('Fertig! Zurück an die Theke zum Abholen 🧾'); }
function puff(pt, col = 0xb09a70){ for(let i = 0; i < 8; i++){ const s = sprite(C.glowTex, .05, L.W); s.material = s.material.clone(); s.material.color.setHex(col); s.material.blending = T.NormalBlending; s.position.copy(L.W.worldToLocal(pt.clone())); L.sparks.push({ o: s, v: V3(rnd(-.4, .4), rnd(-.4, .4), rnd(.2, .8)), t: 0 }); } }
function spark(pt){ const s = sprite(C.glowTex, .04, L.W); s.material = s.material.clone(); s.material.color.setHex(0xffb040); s.material.blending = T.AdditiveBlending; s.position.copy(L.W.worldToLocal(pt.clone())); L.sparks.push({ o: s, v: V3(rnd(-.8, .8), rnd(-.8, .8), rnd(.3, 1.2)), t: 0 }); }
function ladenEnd(why){ if(!C.running) return; L.markerOn = false; allOff(); const st = L.stars.length ? L.stars.reduce((a, b) => a + b, 0)/L.stars.length : 3, sterne = '⭐'.repeat(Math.max(1, Math.round(st)));
  const m = L.mode, pts = Math.max(0, Math.round(L.score + (m === 'laden' ? L.money*2 + st*100 : m === 'theke' ? st*80 : 0)));
  const b = C.best(m, pts); const sternTxt = st.toFixed(1).replace('.', ',');
  if(m === 'laden') C.end('🕛🎄', 'Feierabend!', `12:00 Uhr – Ladenschluss!<br><b>${L.reps}</b> Geräte repariert · <b>${L.money} €</b> Umsatz · Google-Bewertung <b>${sternTxt}</b> ${sterne}${L.angry ? `<br>${L.angry}× ist jemand sauer gegangen` : ''}<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${b}</b><br><br>Schönes Wochenende – und frohe Weihnachten vom Spindler-Team! 🌻`);
  else if(m === 'theke') C.end('🧾😄', 'Schicht an der Theke geschafft!', `${L.served} Kunden bedient · Google-Bewertung <b>${sternTxt}</b> ${sterne}<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${b}</b><br><br>Danke für eure Geduld mit allen Kunden – frohe Weihnachten! 🌻`);
  else C.end('🔧🏆', 'Meister-Leistung!', `${L.reps} Geräte repariert<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${b}</b><br><br>Ohne unsere Werkstatt läuft hier nichts – frohe Weihnachten! 🌻`);
  U.ui(false); }
// =====================================================================
// MÄHROBOTER
// =====================================================================
const R = { W: null };
const GX = 10, GY = 7, GN = [100, 70];
function buildGarden(){ const W = new T.Group(); R.W = W; S.LV.add(W); W.visible = false;
  const around = plane(30, 22, M(0xe8eef4, { roughness: 1 }), W); around.position.set(0, 3.5, -.02);
  R.cv = document.createElement('canvas'); R.cv.width = 600; R.cv.height = 420; R.cx = R.cv.getContext('2d'); R.tex = new T.CanvasTexture(R.cv); R.tex.colorSpace = T.SRGBColorSpace;
  const lawn = plane(GX, GY, new T.MeshStandardMaterial({ map: R.tex, roughness: .95 }), W); lawn.position.set(0, GY/2, 0); lawn.receiveShadow = true;
  // Terrasse, Zaun mit Lichterkette, Haus-Andeutung
  box(GX + 1, 1.4, .06, M(0x9a8f80, { roughness: .9 }), 0, -.75, .03, W);
  for(let x = -5.2; x <= 5.2; x += .4){ box(.08, .05, .9, M(0x6b4a2a), x, GY + .2, .45, W); } box(10.6, .05, .08, M(0x6b4a2a), 0, GY + .2, .75, W);
  for(const sx of [-1, 1]) for(let y = .2; y <= GY; y += .4) box(.05, .08, .9, M(0x6b4a2a), sx*5.2, y, .45, W);
  S.chains.push(...lightChain(W, [[-5.2, GY + .2, .95], [5.2, GY + .2, .95]], 30, .14));
  fir(W, -6.8, 4, .8, true); fir(W, 6.8, 6, .7, false);
  // Hindernisse
  R.obs = [];
  const bed = { type: 'beet', x: -3, y: 5.2, rx: 1.1, ry: .6 }; R.obs.push(bed); const bm = new T.Mesh(new T.CircleGeometry(1, 28), M(0x5a3e28, { roughness: 1 })); bm.scale.set(bed.rx, bed.ry, 1); bm.position.set(bed.x, bed.y, .01); W.add(bm);
  bed.fl = []; for(let i = 0; i < 16; i++){ const a = Math.random()*6.28, r = Math.sqrt(Math.random())*.85; const f = new T.Group(); f.position.set(bed.x + Math.cos(a)*r*bed.rx, bed.y + Math.sin(a)*r*bed.ry, 0); W.add(f); cyl(.012, .25, M(0x2f6a2a), 0, 0, .12, f, 'z');
    const h = new T.Mesh(new T.SphereGeometry(.06, 8, 6), M(pickR([0xc0182a, 0xf2b40a, 0xffffff, 0x9a3fb0]))); h.position.z = .26; f.add(h); bed.fl.push(f); }
  const sand = { type: 'kasten', x: 3.2, y: 1.6, hx: .7, hy: .7 }; R.obs.push(sand); box(1.4, 1.4, .1, M(0xe2cc94, { roughness: 1 }), sand.x, sand.y, .05, W); for(const [dx, dy, w, d] of [[0, .7, 1.5, .1], [0, -.7, 1.5, .1], [.7, 0, .1, 1.5], [-.7, 0, .1, 1.5]]) box(w, d, .25, M(0x8a5a2a), sand.x + dx, sand.y + dy, .12, W);
  const tree = { type: 'baum', x: 2.6, y: 5.3, r: .3 }; R.obs.push(tree); cyl(.25, 1.8, M(0x5a3a22), tree.x, tree.y, .9, W, 'z'); const crown = new T.Mesh(new T.SphereGeometry(1, 14, 10), M(0x2f5a2a, { roughness: .9 })); crown.position.set(tree.x, tree.y, 2.3); W.add(crown);
  S.chains.push(...lightChain(W, [[tree.x - .26, tree.y, .4], [tree.x, tree.y - .26, .9], [tree.x + .26, tree.y, 1.4], [tree.x, tree.y + .26, 1.8]], 8, .12));
  const gnome = { type: 'zwerg', x: -1.2, y: 2.6, r: .18 }; R.obs.push(gnome); const gg = new T.Group(); gg.position.set(gnome.x, gnome.y, 0); W.add(gg); cyl(.13, .3, M(0x2a5ea8), 0, 0, .15, gg, 'z');
  const gh = new T.Mesh(new T.SphereGeometry(.09, 10, 8), M(0xf1c7a1)); gh.position.z = .37; gg.add(gh); const gb = new T.Mesh(new T.ConeGeometry(.09, .16, 10), M(0xffffff)); gb.rotation.x = -Math.PI/2; gb.position.set(0, -.05, .3); gg.add(gb);
  const gc = new T.Mesh(new T.ConeGeometry(.1, .25, 10), M(0xc0182a)); gc.rotation.x = Math.PI/2; gc.position.z = .55; gg.add(gc);
  // Ball (schiebbar)
  R.ball = { x: 1, y: 3.6, vx: 0, vy: 0, r: .14 }; R.ballM = new T.Mesh(new T.SphereGeometry(.14, 16, 12), M(0xe03030, { roughness: .4 })); W.add(R.ballM);
  // Igel
  R.igel = new T.Group(); W.add(R.igel); const ib = new T.Mesh(new T.SphereGeometry(.15, 14, 10), M(0x5a4030, { roughness: 1 })); ib.scale.set(1, 1.3, .8); ib.position.z = .1; R.igel.add(ib);
  for(let i = 0; i < 40; i++){ const a = Math.random()*6.28, e = Math.random()*1.2; const sp = new T.Mesh(new T.ConeGeometry(.015, .09, 4), M(0x3a2a20)); const n = V3(Math.cos(a)*Math.cos(e), Math.sin(a)*Math.cos(e)*1.3 + .1, Math.sin(e)*.8).normalize();
    if(n.y < -.6) continue; sp.position.copy(n.clone().multiplyScalar(.13)).add(V3(0, 0, .1)); sp.quaternion.setFromUnitVectors(V3(0, 1, 0), n); R.igel.add(sp); }
  const face = new T.Mesh(new T.ConeGeometry(.07, .14, 10), M(0xb08a6a)); face.rotation.x = Math.PI; face.position.set(0, -.2, .08); face.rotation.set(-Math.PI/2 - .3, 0, 0); face.position.set(0, .22, .08); R.igel.add(face);
  const nose = new T.Mesh(new T.SphereGeometry(.02, 8, 6), M(0x111111)); nose.position.set(0, .3, .06); R.igel.add(nose);
  // Ladestation
  R.dock = { x: -4.4, y: .35 }; const dk = new T.Group(); dk.position.set(R.dock.x, R.dock.y, 0); W.add(dk); box(.7, .5, .04, M(0x23272a), 0, .1, .02, dk); box(.7, .12, .35, M(0xf1f3f1), 0, -.17, .18, dk); R.dockLed = glow(0x40ff70, .18, dk); R.dockLed.position.set(0, -.1, .38);
  const dl = plane(1.2, .3, new T.MeshBasicMaterial({ map: label('Ladestation', 512, 128, '#ffffff', 'bold 60px Arial'), transparent: true }), W); dl.position.set(R.dock.x, R.dock.y - .7, .02);
  R.dev = buildRobot(); R.dev.root.scale.setScalar(1.1); W.add(R.dev.root); R.dev.wgrass.forEach(c => c.visible = false); }
function lawnPaint(full){ const x = R.cx, w = R.cv.width, h = R.cv.height; if(full){ x.fillStyle = '#3f7a32'; x.fillRect(0, 0, w, h); for(let i = 0; i < 3500; i++){ x.fillStyle = `rgba(${30 + Math.random()*40},${90 + Math.random()*50},${30 + Math.random()*20},.5)`; x.fillRect(Math.random()*w, Math.random()*h, 2, 4); } } }
function maehStart(ctx){ R.W.visible = true; lawnPaint(true); R.tex.needsUpdate = true; R.cut = new Uint8Array(GN[0]*GN[1]); R.cells = 0; for(let j = 0; j < GN[1]; j++) for(let i = 0; i < GN[0]; i++){ if(!blockedCell(i, j)) R.cells++; }
  Object.assign(R, { x: R.dock.x, y: R.dock.y + .55, h: 0, v: 0, w: 0, bat: 1, t: 0, limit: 150, pen: 0, igelHits: 0, beet: 0, charge: 0, msgs: {} });
  Object.assign(R.ball, { x: 1, y: 3.6, vx: 0, vy: 0 }); R.ig = { x: -2, y: 1.2, h: 0, roll: 0, t: 0 }; R.obs[0].fl.forEach(f => { f.scale.set(1, 1, 1); f.userData.flat = false; });
  labels('↕ Fahren · ↔ Drehen', ''); if(ctx.ar) placeAR(R.W, 1/10, V3(0, 2.4, 0), .55);
  ctx.hint('Mähroboter: Mäh den Rasen, bevor die Zeit abläuft! Igel, Blumenbeet und Zwerg umfahren, den Ball darfst du schubsen. Geht der Akku zur Neige: zurück in die Ladestation (links vorne).', 9000); }
function blockedCell(i, j){ const x = (i + .5)/GN[0]*GX - GX/2, y = (j + .5)/GN[1]*GY; const s = R.obs[1]; if(Math.abs(x - s.x) < s.hx + .05 && Math.abs(y - s.y) < s.hy + .05) return true; const t = R.obs[2]; if(Math.hypot(x - t.x, y - t.y) < t.r + .1) return true;
  const b = R.obs[0]; if(((x - b.x)/b.rx)**2 + ((y - b.y)/b.ry)**2 < 1) return true; return false; }
function maehUpdate(dt, ctx){ R.t += dt; const D = R.dev;
  // Fahren (Differential)
  const tv = -ex(K.ly)*1.3, tw = -ex(K.lx)*2.2, docked = Math.hypot(R.x - R.dock.x, R.y - (R.dock.y + .25)) < .3;
  if(R.bat <= 0 && !docked){ R.v *= Math.pow(.05, dt); R.w = 0; if(!R.msgs.leer){ R.msgs.leer = 1; C.toast('Akku leer! 🪫 Zurückschieben kostet Zeit …', 1500); } R.pen += dt*5; R.bat = 0; const dx = R.dock.x - R.x, dy = R.dock.y + .25 - R.y, l = Math.hypot(dx, dy); R.x += dx/l*.5*dt; R.y += dy/l*.5*dt; }
  else { R.v += (tv - R.v)*(1 - Math.exp(-dt*4)); R.w += (tw - R.w)*(1 - Math.exp(-dt*6)); }
  const o = { x: R.x, y: R.y, h: R.h }; R.h += R.w*dt; R.x += -Math.sin(R.h)*R.v*dt; R.y += Math.cos(R.h)*R.v*dt;
  // Begrenzungsdraht + Hindernisse
  let bump = null; if(Math.abs(R.x) > GX/2 - .3 || R.y < .3 || R.y > GY - .3) bump = 'draht';
  const sb = R.obs[1]; if(Math.abs(R.x - sb.x) < sb.hx + .3 && Math.abs(R.y - sb.y) < sb.hy + .3) bump = 'sand';
  for(const q of [R.obs[2], R.obs[3]]) if(Math.hypot(R.x - q.x, R.y - q.y) < q.r + .3) bump = q.type;
  if(bump){ Object.assign(R, o); R.v *= -.3; if(!R.bumpT || R.t - R.bumpT > 1){ R.bumpT = R.t; SFX().tone(300, .1, 'square', .04); if(bump === 'zwerg') C.toast('Pass auf den Zwerg auf! 🎅', 900); } }
  // Beet: Blumen werden platt
  const bd = R.obs[0]; if(((R.x - bd.x)/bd.rx)**2 + ((R.y - bd.y)/bd.ry)**2 < 1.1){ for(const f of bd.fl) if(!f.userData.flat && Math.hypot(f.position.x - R.x, f.position.y - R.y) < .35){ f.userData.flat = true; f.scale.set(1.3, 1.3, .15); R.beet++; R.pen += 25; if(!R.bT || R.t - R.bT > 1.5){ R.bT = R.t; C.toast('Die Blumen! 🌷😱', 900); SFX().tone(330, .2, 'triangle', .05); } } }
  // Ball schubsen
  const bl = R.ball, dbx = bl.x - R.x, dby = bl.y - R.y, dl = Math.hypot(dbx, dby); if(dl < bl.r + .33){ const n = dl || 1; bl.vx += dbx/n*Math.abs(R.v)*1.6 + dbx/n*.4; bl.vy += dby/n*Math.abs(R.v)*1.6 + dby/n*.4; SFX().tone(200, .05, 'sine', .04); }
  bl.x += bl.vx*dt; bl.y += bl.vy*dt; bl.vx *= Math.pow(.3, dt); bl.vy *= Math.pow(.3, dt); if(Math.abs(bl.x) > GX/2 - .2){ bl.vx *= -.6; bl.x = Math.sign(bl.x)*(GX/2 - .2); } if(bl.y < .2 || bl.y > GY - .2){ bl.vy *= -.6; bl.y = Math.max(.2, Math.min(GY - .2, bl.y)); }
  R.ballM.position.set(bl.x, bl.y, bl.r); R.ballM.rotation.x += bl.vy*dt/bl.r; R.ballM.rotation.y -= bl.vx*dt/bl.r;
  // Igel spaziert; Berührung = rollt sich ein
  const ig = R.ig; ig.t += dt; if(ig.roll > 0){ ig.roll -= dt; } else { if(Math.random() < dt*.5) ig.h += rnd(-1.5, 1.5); const sp = .22; ig.x += -Math.sin(ig.h)*sp*dt; ig.y += Math.cos(ig.h)*sp*dt; if(Math.abs(ig.x) > GX/2 - .5 || ig.y < .5 || ig.y > GY - .5){ ig.h += Math.PI; ig.x = Math.max(-GX/2 + .5, Math.min(GX/2 - .5, ig.x)); ig.y = Math.max(.5, Math.min(GY - .5, ig.y)); } }
  if(Math.hypot(ig.x - R.x, ig.y - R.y) < .45 && ig.roll <= 0){ ig.roll = 3; R.igelHits++; R.pen += 150; Object.assign(R, o); R.v = -.5; C.toast('Der Igel! 🦔 Bitte außen herum!', 1400); SFX().tone(160, .3, 'square', .05); }
  R.igel.position.set(ig.x, ig.y, 0); R.igel.rotation.z = ig.h; const rs = ig.roll > 0 ? .75 : 1; R.igel.scale.set(rs, rs, ig.roll > 0 ? 1.1 : 1);
  // Mähen
  const moving = Math.abs(R.v) > .05 || Math.abs(R.w) > .3; if(R.bat > 0 && moving){ const r = .24, ci = (R.x + GX/2)/GX*GN[0], cj = R.y/GY*GN[1], rr = r/GX*GN[0]; let n = 0;
    for(let j = Math.floor(cj - rr - 1); j <= cj + rr + 1; j++) for(let i = Math.floor(ci - rr - 1); i <= ci + rr + 1; i++){ if(i < 0 || j < 0 || i >= GN[0] || j >= GN[1]) continue; if((i + .5 - ci)**2 + (j + .5 - cj)**2 > rr*rr) continue; const k = j*GN[0] + i; if(!R.cut[k] && !blockedCell(i, j)){ R.cut[k] = 1; R.cells2 = (R.cells2 || 0); n++; } }
    R.cutN = (R.cutN || 0) + n; const px = (R.x + GX/2)/GX*R.cv.width, py = (1 - R.y/GY)*R.cv.height; const g = R.cx; g.save(); g.translate(px, py); g.rotate(-R.h); g.fillStyle = (Math.floor(R.y*1.4) % 2) ? '#6fae4e' : '#62a046'; g.beginPath(); g.arc(0, 0, r/GX*R.cv.width, 0, 7); g.fill(); g.restore(); R.texDirty = true; }
  if(R.texDirty && (R.t*12 | 0) !== R.lastTx){ R.lastTx = R.t*12 | 0; R.tex.needsUpdate = true; R.texDirty = false; }
  // Akku
  if(docked && Math.abs(R.v) < .2){ R.bat = Math.min(1, R.bat + dt*.25); if(!R.msgs.lad || R.t - R.msgs.lad > 4){ R.msgs.lad = R.t; C.toast('Lädt … ⚡', 700); } R.msgs.leer = 0; } else if(moving && R.bat > 0) R.bat -= dt/70;
  D.root.position.set(R.x, R.y, 0); D.root.rotation.z = R.h; D.disc.rotation.z += dt*(R.bat > 0 ? 25 : 0); D.wheels.forEach((w, i) => w.rotation.x += (R.v + (i ? 1 : -1)*R.w*.27)*dt/.09); D.led.material.color.setHex(R.bat > .25 ? 0x40ff70 : R.bat > 0 ? 0xffb020 : 0xff2020); R.dockLed.material.opacity = docked ? .5 + .5*Math.sin(R.t*6) : 1;
  const pct = Math.min(100, Math.round((R.cutN || 0)/R.cells*100)); R.pct = pct; for(const m of [50, 75, 90]) if(pct >= m && !R.msgs['p' + m]){ R.msgs['p' + m] = 1; C.toast(`${m} % gemäht! 🌱`, 1100); SFX().catch(); }
  const left = Math.max(0, R.limit - R.t); C.hud(`🌱 <b>${pct}</b> %  🔋 <b>${Math.round(R.bat*100)}</b> %`, `⏱ <b>${Math.floor(left/60)}:${String(Math.floor(left % 60)).padStart(2, '0')}</b>`);
  if(!ctx.ar){ const E = V3(R.x*.75, R.y - 3.4, 3.1), tg = V3(R.x*.92, R.y + .9, 0); R.camE = R.camE ? R.camE.lerp(E, 1 - Math.pow(.05, dt)) : E; R.camT = R.camT ? R.camT.lerp(tg, 1 - Math.pow(.05, dt)) : tg; look(R.W, R.camE, R.camT, 55, true); }
  if(R.t >= R.limit || pct >= 99) maehEnd(); }
function maehEnd(){ if(!C.running) return; allOff(); const pts = Math.max(0, Math.round(R.pct*10 + (R.pct >= 99 ? (R.limit - R.t)*5 : 0) - R.pen)); const b = C.best('maeh', pts);
  C.end('🤖🌱', R.pct >= 99 ? 'Alles gemäht!' : 'Zeit um!', `<b>${R.pct} %</b> gemäht${R.igelHits ? ` · Igel ${R.igelHits}× erschreckt 🦔` : ' · Igel unversehrt 🦔'}${R.beet ? ` · ${R.beet} Blumen platt` : ''}<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${b}</b><br><br>Rasenpflege im Schlaf – frohe Weihnachten vom Spindler-Team! 🌻`); U.ui(false); }
// =====================================================================
// MIETPARK-RÜCKGABE
// =====================================================================
const P = { W: null };
const DMG = { delle: 'Delle', kratzer: 'Kratzer', riss: 'Riss in der Scheibe', dreck: 'Dreckkruste', oel: 'Ölfleck', rost: 'Rostfleck' };
function buildMiet(){ const W = new T.Group(); P.W = W; S.LV.add(W); W.visible = false; if(!C.ar) scenery(W, 14);
  const pad = plane(9, 9, M(0x6a6f72, { roughness: .9 }), W); pad.position.z = .005; const ring = canvasTex(256, 256, x => { x.strokeStyle = '#ffd34d'; x.lineWidth = 10; x.setLineDash([24, 14]); x.strokeRect(8, 8, 240, 240); });
  const rm = plane(8.4, 8.4, new T.MeshBasicMaterial({ map: ring, transparent: true, depthWrite: false }), W); rm.position.z = .01;
  const sg = plane(4, .9, new T.MeshBasicMaterial({ map: label('Mietpark-Rückgabe', 768, 160, '#ffd34d', 'bold 84px Arial'), transparent: true }), W); sg.position.set(0, -4.7, .02);
  P.tex = { delle: canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 60); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.5, 'rgba(40,40,40,.45)'); g.addColorStop(.8, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
    kratzer: canvasTex(128, 128, x => { x.strokeStyle = 'rgba(230,230,230,.9)'; x.lineWidth = 3; for(let i = 0; i < 6; i++){ x.beginPath(); x.moveTo(10 + i*6, 30 + i*8); x.lineTo(118 - i*4, 70 + i*6); x.stroke(); } x.strokeStyle = 'rgba(40,40,40,.7)'; x.lineWidth = 1.5; for(let i = 0; i < 6; i++){ x.beginPath(); x.moveTo(12 + i*6, 32 + i*8); x.lineTo(116 - i*4, 72 + i*6); x.stroke(); } }),
    riss: canvasTex(128, 128, x => { x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2; for(let k = 0; k < 7; k++){ x.beginPath(); x.moveTo(64, 64); let px = 64, py = 64; const a = k/7*6.28; for(let s = 0; s < 5; s++){ px += Math.cos(a + rnd(-.4, .4))*12; py += Math.sin(a + rnd(-.4, .4))*12; x.lineTo(px, py); } x.stroke(); } }),
    dreck: canvasTex(128, 128, x => { for(let i = 0; i < 26; i++){ x.fillStyle = `rgba(${70 + Math.random()*30},${50 + Math.random()*20},${25},.85)`; x.beginPath(); x.ellipse(64 + rnd(-40, 40), 64 + rnd(-40, 40), rnd(6, 18), rnd(5, 14), rnd(0, 3), 0, 7); x.fill(); } }),
    oel: canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(10,10,14,.95)'); g.addColorStop(.6, 'rgba(30,20,40,.8)'); g.addColorStop(.85, 'rgba(80,60,120,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
    rost: canvasTex(128, 128, x => { for(let i = 0; i < 40; i++){ x.fillStyle = `rgba(${140 + Math.random()*60},${60 + Math.random()*30},${20},.7)`; x.beginPath(); x.arc(64 + rnd(-38, 38), 64 + rnd(-38, 38), rnd(3, 10), 0, 7); x.fill(); } }) };
  P.ring = new T.Mesh(new T.TorusGeometry(.32, .04, 8, 30), new T.MeshBasicMaterial({ color: 0xff3030 })); }
const MIET_QUOTES = ['„Der war schon so, als ich ihn geholt hab!“', '„Den hab ich genau so zurückgebracht, wie ich ihn bekommen hab!“', '„Das war bestimmt schon vorher!“', '„Ich hab den nur einmal ganz kurz benutzt …“'];
function mietRound(){ const W = P.W; if(P.mach){ W.remove(P.mach); } P.marks && P.marks.forEach(m => W.remove(m)); P.marks = [];
  const which = P.order[P.round]; let g, s, sc = 1; if(which === 'bagger'){ g = U.B.g.clone(true); s = 1/11; } else if(which === 'lader'){ g = U.TL.g.clone(true); s = 1/14; } else { const D = buildMaeher(); g = D.root; sc = 3.2; s = 1/11; D.clumps.forEach(c => c.visible = false); }
  g.position.set(0, 0, 0); g.rotation.set(0, 0, which === 'lader' ? .5 : -.4); g.scale.setScalar(sc); W.add(g); P.mach = g; g.updateMatrixWorld(true);
  // Schadstellen per Strahl auf die echte Oberfläche setzen
  const meshes = []; g.traverse(o => { if(o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.visible !== false) meshes.push(o); });
  W.updateMatrixWorld(true); const ws = W.getWorldScale(V3()).x, wb = new T.Box3().setFromObject(g), bb = new T.Box3(); for(let c = 0; c < 8; c++) bb.expandByPoint(W.worldToLocal(V3(c & 1 ? wb.max.x : wb.min.x, c & 2 ? wb.max.y : wb.min.y, c & 4 ? wb.max.z : wb.min.z)));
  const ctr = bb.getCenter(V3()), size = bb.getSize(V3()), rc = new T.Raycaster(); P.dmg = []; const kinds = shuffle(['delle', 'kratzer', 'dreck', 'rost', 'delle', 'kratzer', 'riss']);
  let tries = 0; while(P.dmg.length < 5 && tries++ < 900){ const az = Math.random()*6.28, el = rnd(.15, .8), dir = V3(-Math.cos(az)*Math.cos(el), -Math.sin(az)*Math.cos(el), -Math.sin(el));
    const tgt = ctr.clone().add(V3(rnd(-.4, .4)*size.x, rnd(-.4, .4)*size.y, rnd(-.3, .4)*size.z)), orgL = tgt.clone().sub(dir.clone().multiplyScalar(30)), dW = dir.clone().transformDirection(W.matrixWorld).normalize(); rc.set(W.localToWorld(orgL), dW); const h = rc.intersectObjects(meshes, false)[0]; if(!h || !h.face) continue;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize(); if(n.dot(dW) > -.3) continue; if(W.worldToLocal(h.point.clone()).z < .25) continue; if(P.dmg.some(d => d.p.distanceTo(h.point) < ws*(which === 'maeher' ? .3 : .6))) continue;
    const kind = kinds[P.dmg.length % kinds.length], isGlass = h.object.material.transparent; const k = isGlass ? 'riss' : kind === 'riss' ? 'delle' : kind;
    const dec = plane(.8, .8, new T.MeshBasicMaterial({ map: P.tex[k], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), W); dec.position.copy(W.worldToLocal(h.point.clone().add(n.clone().multiplyScalar(.012*ws))));
    dec.quaternion.setFromUnitVectors(Z, n.clone().applyQuaternion(W.getWorldQuaternion(new T.Quaternion()).invert())); dec.rotateZ(Math.random()*6.28); if(which === 'maeher') dec.scale.setScalar(.45);
    P.dmg.push({ p: h.point.clone(), lp: dec.position.clone(), k, m: dec, found: false }); }
  // Ölfleck auf dem Boden
  const oa = Math.random()*6.28, od = which === 'maeher' ? 1.1 : 2.3; const ol = plane(1.3, .9, new T.MeshBasicMaterial({ map: P.tex.oel, transparent: true, depthWrite: false }), W); ol.position.set(Math.cos(oa)*od, Math.sin(oa)*od, .02); P.dmg.push({ p: null, lp: ol.position.clone(), k: 'oel', m: ol, found: false });
  P.t = 0; P.yaw = -.6; P.pitch = .45; P.which = which; P.scl = s;
  if(C.ar) placeAR(W, s, V3(0, 0, 0), .45);
  C.hint(`${MIET_QUOTES[P.round % MIET_QUOTES.length]}<br>Runde ${P.round + 1}/3: Finde die 6 Schäden am ${which === 'bagger' ? 'Bagger' : which === 'lader' ? 'Teleskoplader' : 'Rasenmäher'}! ${C.ar ? 'Geh ums Gerät herum.' : 'Wischen dreht die Ansicht.'}`, 5000); }
function mietStart(ctx){ P.W.visible = true; P.order = ['bagger', 'lader', 'maeher']; P.round = 0; P.score = 0; P.miss = 0; P.found = 0; P.fee = 0; mietRound(); }
function mietUpdate(dt, ctx){ P.t += dt; const lim = 45, left = Math.max(0, lim - P.t), f = P.dmg.filter(d => d.found).length;
  C.hud(`🔍 <b>${f}</b>/${P.dmg.length}  · Runde ${P.round + 1}/3`, `⏱ <b>${Math.ceil(left)}</b> s`); P.marks.forEach(m => m.rotation.z += dt);
  if(!ctx.ar){ const r = P.which === 'maeher' ? 3.2 : 7.5, E = V3(Math.sin(P.yaw)*r*Math.cos(P.pitch), -Math.cos(P.yaw)*r*Math.cos(P.pitch), .6 + Math.sin(P.pitch)*r); look(P.W, E, V3(0, 0, P.which === 'maeher' ? .5 : 1.3), 50, true); }
  if(f === P.dmg.length || left <= 0){ const fee = f*120; P.fee += fee; C.toast(f === P.dmg.length ? `Alles gefunden! Kaution einbehalten: ${fee} € 💶` : `Zeit um! ${f}/${P.dmg.length} gefunden`, 1800); P.round++; if(P.round >= 3) return mietEnd(); mietRound(); } }
function mietDown(p){ P.drag = { x: p.cx, y: p.cy, yaw: P.yaw, pitch: P.pitch, moved: 0 }; P.tap = p; }
function mietMove(p){ if(!P.drag) return; const dx = p.cx - P.drag.x, dy = p.cy - P.drag.y; P.drag.moved = Math.max(P.drag.moved, Math.hypot(dx, dy)); if(!C.ar){ P.yaw = P.drag.yaw - dx*.008; P.pitch = Math.max(.05, Math.min(1.2, P.drag.pitch + dy*.005)); } }
function mietUp(){ if(!P.drag) return; const moved = P.drag.moved; P.drag = null; if(moved > 12 || !P.tap || !P.tap.raycaster) return; const ray = P.tap.raycaster.ray;
  const meshes = []; P.mach.traverse(o => { if(o.isMesh && o.material && o.material.isMeshStandardMaterial && !(o.material.transparent && o.material.opacity < .5)) meshes.push(o); }); const hit = P.tap.raycaster.intersectObjects(meshes, false)[0], occ = hit ? hit.distance : Infinity;
  let best = null, bd = Infinity; const tol = .45*P.W.getWorldScale(V3()).x*(P.which === 'maeher' ? .5 : 1);
  for(const d of P.dmg){ if(d.found) continue; const wp = P.W.localToWorld(d.lp.clone()), dist = ray.distanceToPoint(wp), along = wp.clone().sub(ray.origin).dot(ray.direction); if(dist < tol && along < occ + tol && dist < bd){ bd = dist; best = d; } }
  if(best){ best.found = true; P.found++; P.score += 100 + Math.round(Math.max(0, 45 - P.t)*3); const r = P.ring.clone(); r.position.copy(best.lp); r.quaternion.copy(best.m.quaternion); r.scale.setScalar(best.k === 'oel' ? 1.8 : P.which === 'maeher' ? .5 : 1); P.W.add(r); P.marks.push(r);
    C.toast(`${DMG[best.k]}! 🔍`, 900); SFX().catch(); }
  else { P.miss++; P.score -= 15; SFX().tone(200, .1, 'triangle', .04); } }
function mietEnd(){ if(!C.running) return; allOff(); const pts = Math.max(0, P.score); const b = C.best('miet', pts); C.end('🔍💶', 'Kaution gesichert!', `${P.found} Schäden gefunden · ${P.fee} € Kaution einbehalten${P.miss ? ` · ${P.miss} Fehlklicks` : ''}<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${b}</b><br><br>Bei uns kommt nichts „schon so“ zurück – frohe Weihnachten! 🌻`); U.ui(false); }
// =====================================================================
// FALLKERB – Christbäume genau auf den Anhänger fällen
// =====================================================================
const FB = { W: null };
function buildWald(){ const W = new T.Group(); FB.W = W; S.LV.add(W); W.visible = false;
  const gr = new T.Mesh(new T.CircleGeometry(40, 48), M(0xeef3f8, { roughness: 1 })); gr.position.z = -.01; W.add(gr);
  for(let i = 0; i < 70; i++){ const a = Math.random()*6.28, r = rnd(18, 38); fir(W, Math.cos(a)*r, Math.sin(a)*r, rnd(1.2, 2.2)); }
  // Anhänger als Ziel
  FB.trailer = new T.Group(); W.add(FB.trailer); box(3, 1.8, .1, M(0x6b4a2a), 0, 0, .7, FB.trailer); for(const [x, y] of [[0, .9], [0, -.9]]) box(3, .06, .4, M(0x8a6a4a), x, y, .95, FB.trailer); box(.06, 1.8, .4, M(0x8a6a4a), 1.5, 0, .95, FB.trailer); box(.06, 1.8, .4, M(0x8a6a4a), -1.5, 0, .95, FB.trailer);
  for(const sy of [-.75, .75]) cyl(.3, .15, M(0x1d1f21), -.2, sy*1.25, .3, FB.trailer, 'y'); box(1.2, .08, .08, M(0x333333), 2.1, 0, .55, FB.trailer);
  const tl = plane(2.6, .55, new T.MeshBasicMaterial({ map: logoTex(512, 110, 'SPINDLER', '#237435', '#fff') }), FB.trailer); tl.rotation.set(Math.PI/2, 0, 0); tl.position.set(0, -.93, .95);
  const tr = new T.Mesh(new T.RingGeometry(1.9, 2.15, 40), new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .8, depthWrite: false })); tr.position.z = .03; FB.trailer.add(tr); FB.tRing = tr;
  FB.aim = new T.Mesh(new T.ConeGeometry(.6, 1.4, 3), new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .9 })); W.add(FB.aim);
  FB.aimLine = plane(.12, 1, new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .6, depthWrite: false }), W);
  FB.saw = buildSaege(); FB.saw.root.scale.setScalar(1.6); W.add(FB.saw.root); FB.trees = []; }
function mkTree(){ const g = new T.Group(), H = 8 + Math.random()*1.5; const trunk = cyl(.2, H*.6, M(0x5a3a22), 0, 0, H*.3, g, 'z'); const tm = M(0x1c4a30, { roughness: .9 }), sm = M(0xf4f8ff, { roughness: 1 });
  for(let i = 0; i < 5; i++){ const r = 1.9 - i*.32, c = new T.Mesh(new T.ConeGeometry(r, H*.22, 10), tm); c.rotation.x = Math.PI/2; c.position.z = 2.2 + H*.1 + i*(H - 2.2)*.17; g.add(c); const s = new T.Mesh(new T.ConeGeometry(r*.4, H*.08, 10), sm); s.rotation.x = Math.PI/2; s.position.z = 2.2 + H*.19 + i*(H - 2.2)*.17; g.add(s); }
  const kerb = box(.22, .01, .01, M(0x2a1a10), 0, 0, .5, g); kerb.visible = false; const back = box(.01, .4, .02, M(0x2a1a10), 0, 0, .58, g); back.visible = false;
  return { g, H, kerb, back }; }
function fallStart(ctx){ FB.W.visible = true; FB.trees.forEach(t => FB.W.remove(t.g)); FB.trees = []; FB.n = 0; FB.score = 0; FB.hits = 0; FB.log = []; nextTree(); labels('', ''); if(ctx.ar) placeAR(FB.W, 1/26, V3(0, 3, 0), .5);
  ctx.hint('Fallkerb: 1. Wisch, bis der Pfeil auf den Anhänger zeigt. 2. Fallkerb sägen (Knopf halten, im grünen Bereich loslassen). 3. Fällschnitt von hinten – Bruchleiste stehen lassen! Ziel: Baumspitze auf den Anhänger.', 10000); }
function nextTree(){ const t = mkTree(); FB.W.add(t.g); FB.cur = t; t.g.position.set(0, 0, 0); FB.trees.push(t);
  const a = rnd(-.9, .9) + Math.PI/2, d = t.H*.85; FB.trailer.position.set(Math.cos(a)*d, Math.sin(a)*d, 0); FB.trailer.rotation.z = a + Math.PI/2; FB.tgtA = a;
  FB.dir = a + rnd(-.9, .9)*(Math.random() < .5 ? 1 : -1); FB.phase = 'aim'; FB.kerb = 0; FB.back = 0; FB.err = 0; FB.fallT = 0; t.kerb.visible = false; t.back.visible = false;
  allOff(); show('okBtn', true); $('okBtn').textContent = '✔ Richtung passt'; stepBar(`🌲 Baum ${FB.n + 1}/5: Wischen, bis der Pfeil auf den Anhänger zeigt`); FB.aim.visible = true; FB.aimLine.visible = true; }
$('okBtn').addEventListener('click', () => { if(FB.phase !== 'aim') return; FB.phase = 'kerb'; show('okBtn', false); show('bigBtn', true); $('bigBtn').textContent = '🪚 Fallkerb sägen (halten)'; stepBar('Fallkerb: Knopf halten – bei ⅓ des Stamms (grün) loslassen'); gauge(0, .22, .36); });
const big = $('bigBtn'); big.addEventListener('pointerdown', e => { e.preventDefault(); if(S.game !== 'fall') return; FB.holding = true; big.classList.add('on'); });
for(const ev of ['pointerup', 'pointercancel', 'pointerleave']) big.addEventListener(ev, () => { if(!FB.holding) return; FB.holding = false; big.classList.remove('on'); if(S.game === 'fall') fallRelease(); });
function fallRelease(){ if(FB.phase === 'kerb' && FB.kerb > .05){ const k = FB.kerb; FB.kq = k < .22 ? 'flach' : k > .36 ? 'tief' : 'gut'; C.toast(FB.kq === 'gut' ? 'Sauberer Fallkerb! 👌' : FB.kq === 'flach' ? 'Fallkerb zu flach …' : 'Fallkerb zu tief …', 1000);
    FB.phase = 'back'; $('bigBtn').textContent = '🪚 Fällschnitt (halten)'; stepBar('Fällschnitt von hinten: Bruchleiste stehen lassen – im grünen Bereich loslassen'); gauge(0, .82, .93); }
  else if(FB.phase === 'back' && FB.back > .05){ const b = FB.back; if(b < .82){ C.toast('Der Baum steht noch – weiter sägen!', 1100); SFX().tone(120, .2, 'triangle', .05); return; } fell(b); } }
function fell(b){ const hinge = b > .93 ? (b > .99 ? 'keine' : 'dünn') : 'gut'; let dev = 0; if(FB.kq === 'flach') dev += rnd(-.22, .22); if(FB.kq === 'tief') dev += rnd(-.15, .15); if(hinge === 'dünn') dev += rnd(-.3, .3); if(hinge === 'keine') dev += rnd(-.9, .9); dev += rnd(-.04, .04);
  FB.fallDir = FB.dir + dev; FB.phase = 'fall'; FB.fallT = 0; show('bigBtn', false); gauge(null); stepBar(''); FB.aim.visible = false; FB.aimLine.visible = false; SFX().noise(.4, .2, 300); SFX().tone(90, .5, 'sawtooth', .05); C.toast('Baum fällt! 🌲', 900); FB.hinge = hinge; }
function fallUpdate(dt, ctx){ const t = FB.cur; if(!t) return; const tp = V3(0, 0, 0);
  if(FB.phase === 'aim' || FB.phase === 'kerb' || FB.phase === 'back'){ const d = V3(Math.cos(FB.dir), Math.sin(FB.dir), 0); FB.aim.position.copy(d.clone().multiplyScalar(FB.phase === 'aim' ? 3.2 : 5)).setZ(.25); FB.aim.scale.setScalar(FB.phase === 'aim' ? 1 : .55); FB.aim.rotation.set(0, 0, FB.dir - Math.PI/2); FB.aim.rotation.x = 0;
    FB.aimLine.position.copy(d.clone().multiplyScalar(t.H*.5)).setZ(.03); FB.aimLine.scale.y = t.H*.9; FB.aimLine.rotation.z = FB.dir - Math.PI/2;
    FB.saw.root.position.copy(d.clone().multiplyScalar(FB.phase === 'back' ? -.55 : .55)).setZ(FB.phase === 'back' ? .6 : .52); FB.saw.root.rotation.z = FB.dir + (FB.phase === 'back' ? 0 : Math.PI) + Math.PI/2; FB.saw.root.visible = FB.phase !== 'aim'; }
  if(FB.holding){ if(FB.phase === 'kerb'){ FB.kerb = Math.min(.6, FB.kerb + dt*.22); gauge(FB.kerb, .22, .36); t.kerb.visible = true; t.kerb.scale.set(1, FB.kerb*40, 12); t.kerb.position.copy(V3(Math.cos(FB.dir), Math.sin(FB.dir), 0).multiplyScalar(.2 - FB.kerb*.2)).setZ(.5); t.kerb.rotation.z = FB.dir - Math.PI/2; }
    if(FB.phase === 'back'){ FB.back = Math.min(1, FB.back + dt*.2); gauge(FB.back, .82, .93); t.back.visible = true; t.back.scale.set(1, FB.back, 1); t.back.position.copy(V3(Math.cos(FB.dir), Math.sin(FB.dir), 0).multiplyScalar(-.2 + FB.back*.2)).setZ(.58); t.back.rotation.z = FB.dir - Math.PI/2; if(FB.back >= 1){ FB.holding = false; fell(1); } }
    if(Math.random() < dt*12) sawSound(); FB.saw.root.position.z += Math.sin(S.t*80)*.01; if(FB.phase === 'kerb' || FB.phase === 'back'){ FB.saw.teeth.forEach((q, i) => q.parent.visible = ((i + Math.floor(S.t*30)) % 3) !== 0); } }
  if(FB.phase === 'fall'){ FB.fallT += dt; const k = Math.min(1, (FB.fallT/1.8)**2), ang = k*Math.PI/2*(FB.hinge === 'keine' ? .98 : 1); t.g.rotation.set(0, 0, 0); t.g.rotateOnAxis(V3(-Math.sin(FB.fallDir), Math.cos(FB.fallDir), 0).normalize(), ang); FB.saw.root.visible = false;
    if(FB.fallT > 1.8 && !FB.landed){ FB.landed = true; SFX().noise(.6, .3, 150); SFX().tone(60, .4, 'sine', .08); const top = V3(Math.cos(FB.fallDir), Math.sin(FB.fallDir), 0).multiplyScalar(t.H*.85), dist = top.distanceTo(FB.trailer.position);
      const pts = Math.max(0, Math.round(500 - dist*90)); FB.score += pts; if(dist < 1.3){ FB.hits++; C.toast(`Volltreffer! 🎯 +${pts}`, 1400); SFX().catch(); } else C.toast(dist < 3 ? `Knapp daneben (${dist.toFixed(1)} m) +${pts}` : `Daneben – ${dist.toFixed(1)} m 😅`, 1400); FB.log.push(dist);
      setTimeout(() => { if(!C.running || S.game !== 'fall') return; FB.n++; FB.landed = false; if(FB.n >= 5) return fallEnd(); FB.W.remove(t.g); nextTree(); }, 2200); } }
  C.hud(`🌲 <b>${FB.n + 1}</b>/5  🎯 <b>${FB.hits}</b>`, `<b>${FB.score}</b> P`);
  if(!ctx.ar){ const d = V3(Math.cos(FB.dir), Math.sin(FB.dir), 0), side = V3(-d.y, d.x, 0); let E, tg;
    if(FB.phase === 'fall'){ E = d.clone().multiplyScalar(-4).add(side.clone().multiplyScalar(9)).setZ(5); tg = d.clone().multiplyScalar(t.H*.45).setZ(1); }
    else if(FB.phase === 'aim'){ E = d.clone().multiplyScalar(-6).add(side.clone().multiplyScalar(3)).setZ(4.5); tg = d.clone().multiplyScalar(5).setZ(.5); }
    else { E = d.clone().multiplyScalar(-2).add(side.clone().multiplyScalar(4.6)).setZ(1.25); tg = d.clone().multiplyScalar(.8).setZ(1.05); }
    FB.camE = FB.camE ? FB.camE.lerp(E, 1 - Math.pow(.08, dt)) : E; FB.camT = FB.camT ? FB.camT.lerp(tg, 1 - Math.pow(.08, dt)) : tg; look(FB.W, FB.camE, FB.camT, 58, true); } }
function fallDown(p){ FB.drag = { x: p.cx, d: FB.dir }; }
function fallMove(p){ if(!FB.drag || FB.phase !== 'aim') return; FB.dir = FB.drag.d - (p.cx - FB.drag.x)*.006; }
function fallUp(){ FB.drag = null; }
function fallEnd(){ if(!C.running) return; allOff(); const b = C.best('fall', FB.score); C.end('🌲🎯', 'Holz vor der Hütte!', `${FB.hits}/5 Bäume genau auf dem Anhänger<br>Punkte: <b>${FB.score}</b> · Bestleistung: <b>${b}</b><br><br>Mit Profi-Technik vom Fachhändler – frohe Weihnachten! 🌻`); U.ui(false); }
// =====================================================================
// WINTERDIENST – Hof räumen
// =====================================================================
const WD = { W: null }, YX = 24, YY = 15, SN = [96, 60];
function buildWinter(){ const W = new T.Group(); WD.W = W; S.LV.add(W); W.visible = false; if(!C.ar) scenery(W, 22);
  const asph = canvasTex(1024, 640, (x, w, h) => { x.fillStyle = '#3b4045'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8eef2'; x.lineWidth = 6; for(let i = 0; i < 8; i++){ x.beginPath(); x.moveTo(80 + i*115, h*.62); x.lineTo(80 + i*115, h); x.stroke(); } x.fillStyle = '#ffd34d'; x.font = 'bold 60px Arial'; x.fillText('KUNDENPARKPLÄTZE', 280, h*.96); });
  const a = plane(YX, YY, new T.MeshStandardMaterial({ map: asph, roughness: .9 }), W); a.position.set(0, YY/2 - 2, 0);
  const lag = plane(3.4, YY, new T.MeshBasicMaterial({ map: label('Schneelager', 512, 128, '#ffd34d', 'bold 62px Arial'), transparent: true, depthWrite: false }), W); lag.rotation.z = Math.PI/2; lag.position.set(YX/2 + 1.6, YY/2 - 2, .02);
  const geo = new T.PlaneGeometry(YX + 3.4, YY, SN[0], SN[1]); geo.setAttribute('color', new T.BufferAttribute(new Float32Array((SN[0] + 1)*(SN[1] + 1)*3), 3));
  WD.mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); WD.mesh.position.set(1.7, YY/2 - 2, 0); W.add(WD.mesh); WD.h = new Float32Array((SN[0] + 1)*(SN[1] + 1));
  // Kommunaltraktor mit Räumschild
  const g = new T.Group(); WD.trac = g; W.add(g); const or = M(0xe8731a, { roughness: .4 }), blk = M(0x1d1f21, { roughness: .8 });
  box(1.2, 2.4, .6, or, 0, 0, .85, g); box(1.1, 1.1, 1.2, M(0x2a2d30), 0, -.6, 1.75, g); for(const [px, py, w, d] of [[0, -.04, 1.0, .02], [0, -1.16, 1.0, .02]]) box(w, d, 1.0, new T.MeshStandardMaterial({ color: 0x9ccbe0, transparent: true, opacity: .35 }), px, py, 1.75, g);
  box(1.15, 1.15, .08, or, 0, -.6, 2.38, g); const bc = glow(0xffa020, .6, g); bc.position.set(0, -.6, 2.5); WD.beacon = bc;
  WD.wheels = []; for(const [x, y, r] of [[.72, .8, .42], [-.72, .8, .42], [.72, -.85, .55], [-.72, -.85, .55]]){ const piv = new T.Group(); piv.position.set(x, y, r); g.add(piv); const w = cyl(r, .35, blk, 0, 0, 0, piv, 'x', 20); WD.wheels.push({ piv, w, front: y > 0, r }); }
  const blade = new T.Group(); blade.position.set(0, 1.75, .3); g.add(blade); WD.blade = blade; box(2.6, .12, .7, or, 0, 0, .35, blade); box(2.6, .05, .06, M(0x222222), 0, .06, .02, blade); for(const sx of [-1, 1]) glow(0xff4020, .3, blade).position.set(sx*1.35, -.05, .75);
  const lt = plane(1.4, .35, new T.MeshBasicMaterial({ map: logoTex(512, 128, 'SPINDLER', null, '#ffffff'), transparent: true }), g); lt.rotation.set(Math.PI/2, Math.PI/2, 0); lt.position.set(.61, .2, .9); const lt2 = lt.clone(); lt2.rotation.set(Math.PI/2, -Math.PI/2, 0); lt2.position.x = -.61; g.add(lt2);
  blobShadow(2.4, 3.4, g); }
function snowAt(x, y){ const i = Math.round((x - 1.7 + (YX + 3.4)/2)/(YX + 3.4)*SN[0]), j = Math.round((y - (YY/2 - 2) + YY/2)/YY*SN[1]); if(i < 0 || j < 0 || i > SN[0] || j > SN[1]) return -1; return j*(SN[0] + 1) + i; }
function cellXY(n){ const i = n % (SN[0] + 1), j = Math.floor(n/(SN[0] + 1)); return [i/SN[0]*(YX + 3.4) - (YX + 3.4)/2 + 1.7, j/SN[1]*YY - YY/2 + YY/2 - 2]; }
function winterStart(ctx){ WD.W.visible = true; for(let n = 0; n < WD.h.length; n++){ const [x] = cellXY(n); WD.h[n] = x > YX/2 ? .05 : .18 + Math.random()*.05; } snowMesh();
  Object.assign(WD, { x: 0, y: -4.2 + 2, hd: 0, v: 0, steer: 0, bladeUp: false, t: 0, limit: 180, msgs: {} }); WD.y = -.6; labels('↕ Fahren · ↔ Lenken', '↕ Schild (zurück = hoch)');
  if(ctx.ar) placeAR(WD.W, 1/32, V3(0, 4, 0), .55);
  ctx.hint('Winterdienst: 6:00 Uhr, es hat die ganze Nacht geschneit! Räum die Kundenparkplätze, bevor um 7:00 die ersten Kunden kommen. Schieb den Schnee nach rechts ins Schneelager – je mehr vor dem Schild liegt, desto schwerer geht es.', 9000); }
function slump(){ const N0 = SN[0] + 1, h = WD.h, lim = .32;
  for(let j = 1; j < SN[1]; j++) for(let i = 1; i < SN[0]; i++){ const n = j*N0 + i; if(h[n] < .5) continue;
    for(const m of [n + 1, n - 1, n + N0, n - N0]){ const d = h[n] - h[m]; if(d > lim){ const t = (d - lim)*.25; h[n] -= t; h[m] += t; } } } }
function snowMesh(){ const g = WD.mesh.geometry, pa = g.attributes.position, co = g.attributes.color, N0 = SN[0] + 1;
  for(let j = 0; j <= SN[1]; j++) for(let i = 0; i <= SN[0]; i++){ const n = j*N0 + i, vi = (SN[1] - j)*N0 + i, h = WD.h[n]; pa.setZ(vi, h > .012 ? h : -.03); const gx = (WD.h[i < SN[0] ? n + 1 : n] - WD.h[i > 0 ? n - 1 : n]), gy = (WD.h[j < SN[1] ? n + N0 : n] - WD.h[j > 0 ? n - N0 : n]); const sh = Math.max(.55, 1 - Math.min(.45, (Math.abs(gx)*.9 + gy*1.3 + Math.max(0, -gy)*.3)*2.2)); const c = (.9 + Math.min(.08, h*.1))*sh; co.setXYZ(vi, c*.93, c*.97, Math.min(1, c*1.06)); }
  pa.needsUpdate = true; co.needsUpdate = true; g.computeVertexNormals(); }
function winterUpdate(dt, ctx){ WD.t += dt;
  // Fahren (Vorderradlenkung)
  const tv = -ex(K.ly)*4.2; const load = WD.load || 0, drag = Math.max(.5, 1 - load*.5); WD.v += (tv*drag - WD.v)*(1 - Math.exp(-dt*2)); WD.steer += (ex(K.lx) - WD.steer)*(1 - Math.exp(-dt*5));
  if(K.ry > .5) WD.bladeUp = true; if(K.ry < -.5) WD.bladeUp = false;   // wie Bagger/Lader: Hebel zurück = Schild hoch
  WD.blade.position.z += ((WD.bladeUp ? .55 : .02) - WD.blade.position.z)*(1 - Math.exp(-dt*6));
  const df = -WD.steer*.6, wb = 1.65; WD.hd += WD.v*Math.tan(df)/wb*dt; WD.x += -Math.sin(WD.hd)*WD.v*dt; WD.y += Math.cos(WD.hd)*WD.v*dt;
  WD.x = Math.max(-YX/2 + 1, Math.min(YX/2 + 2.6, WD.x)); WD.y = Math.max(-2 + 1, Math.min(YY - 2 - 1, WD.y));
  WD.trac.position.set(WD.x, WD.y, 0); WD.trac.rotation.z = WD.hd; WD.wheels.forEach(w => { w.piv.rotation.z = w.front ? df : 0; w.w.rotation.x += WD.v*dt/w.r; });
  // Schild schiebt Schnee: Zellen unter dem Schild leeren, Masse vor das Schild legen
  WD.load = 0; if(!WD.bladeUp && WD.v > .05){ const fx = -Math.sin(WD.hd), fy = Math.cos(WD.hd), sx = Math.cos(WD.hd), sy = Math.sin(WD.hd), bx = WD.x + fx*1.85, by = WD.y + fy*1.85; let mass = 0; WD.wall = 0;
    for(let k = -6; k <= 6; k++) for(const d of [-.15, .05]){ const px = bx + sx*k*.21 + fx*d, py = by + sy*k*.21 + fy*d, n = snowAt(px, py); if(n < 0) continue; if(WD.h[n] > 1.1){ WD.wall++; continue; } mass += WD.h[n]; WD.h[n] = 0; }
    if(mass > 0){ let m2 = 0; for(let k = -6; k <= 6; k++){ const px = bx + sx*k*.21 + fx*.42, py = by + sy*k*.21 + fy*.42, n = snowAt(px, py); if(n < 0) continue; WD.h[n] += mass/13; m2 += WD.h[n]; }
      // seitlich abfließen lassen, wenn der Wall zu hoch wird
      for(let k = -6; k <= 6; k++){ const px = bx + sx*k*.21 + fx*.42, py = by + sy*k*.21 + fy*.42, n = snowAt(px, py); if(n < 0 || WD.h[n] < 2.6) continue; const ex2 = WD.h[n] - 2.6; WD.h[n] = 2.6; const s2 = snowAt(px + fx*.3, py + fy*.3); if(s2 >= 0) WD.h[s2] += ex2; }
      if(WD.wall > 4){ WD.v = Math.min(WD.v, .25); WD.x -= fx*WD.v*dt*.8; WD.y -= fy*WD.v*dt*.8; }
      WD.load = Math.min(1, m2/8); if(Math.random() < dt*6) SFX().noise(.1, .03 + WD.load*.04, 300); } }
  slump();
  // es schneit leicht weiter – aber nur dort, wo noch Schnee liegt (Geräumtes bleibt frei)
  if((WD.t*4 | 0) !== WD.sn){ WD.sn = WD.t*4 | 0; for(let n = 0; n < WD.h.length; n++) if(WD.h[n] > .06 && WD.h[n] < .4) WD.h[n] += .0006; } snowMesh();
  WD.beacon.material.opacity = .4 + .6*Math.max(0, Math.sin(WD.t*9));
  // Wertung: Anteil geräumter Parkfläche (nur Hof, ohne Schneelager)
  let tot = 0, clr = 0; for(let n = 0; n < WD.h.length; n += 3){ const [x] = cellXY(n); if(x > YX/2 - .2) continue; tot++; if(WD.h[n] < .05) clr++; } WD.pct = Math.round(clr/tot*100);
  for(const m of [50, 75, 90]) if(WD.pct >= m && !WD.msgs[m]){ WD.msgs[m] = 1; C.toast(`${m} % geräumt! ❄️`, 1100); SFX().catch(); }
  const gm = Math.floor(WD.t/WD.limit*60); C.hud(`❄️ <b>${WD.pct}</b> % frei`, `🕕 <b>6:${String(Math.min(59, gm)).padStart(2, '0')}</b>`);
  if(!ctx.ar){ const hh = WD.hd, E = V3(WD.x + Math.sin(hh)*7, WD.y - Math.cos(hh)*7, 6), tg = V3(WD.x - Math.sin(hh)*3, WD.y + Math.cos(hh)*3, .5); WD.camE = WD.camE ? WD.camE.lerp(E, 1 - Math.pow(.03, dt)) : E; WD.camT = WD.camT ? WD.camT.lerp(tg, 1 - Math.pow(.03, dt)) : tg; look(WD.W, WD.camE, WD.camT, 60, true); }
  if(WD.t >= WD.limit) winterEnd(); }
function winterEnd(){ if(!C.running) return; allOff(); const pts = WD.pct*12; const b = C.best('winter', pts); C.end('❄️🚜', '7:00 Uhr – Kunden kommen!', `<b>${WD.pct} %</b> der Parkplätze geräumt${WD.pct >= 90 ? ' – perfekt!' : WD.pct >= 70 ? ' – gut gemacht!' : ' – da rutscht noch einer …'}<br>Punkte: <b>${pts}</b> · Bestleistung: <b>${b}</b><br><br>Winterdienst mit Spindler-Technik – frohe Weihnachten! 🌻`); U.ui(false); }
// =====================================================================
// Schnittstelle zur Karte
// =====================================================================
const G = {
  laden: { W: () => L.W, start: c => ladenStart('laden', c), update: ladenUpdate, down: benchDown, move: benchMove, up: benchUp, sticks: '' },
  theke: { W: () => L.W, start: c => ladenStart('theke', c), update: ladenUpdate, down: () => {}, move: () => {}, up: () => {}, sticks: '' },
  werk: { W: () => L.W, start: c => ladenStart('werk', c), update: ladenUpdate, down: benchDown, move: benchMove, up: benchUp, sticks: '' },
  maeh: { W: () => R.W, start: maehStart, update: maehUpdate, sticks: 'left' },
  miet: { W: () => P.W, start: mietStart, update: mietUpdate, down: mietDown, move: mietMove, up: mietUp, sticks: '' },
  fall: { W: () => FB.W, start: fallStart, update: fallUpdate, down: fallDown, move: fallMove, up: fallUp, sticks: '' },
  winter: { W: () => WD.W, start: winterStart, update: winterUpdate, sticks: 'both' } };
return {
  init(ctx){ loadSkins(); buildShop(); buildGarden(); buildMiet(); buildWald(); buildWinter(); window.__SP = { L, R, P, FB, WD, F, KUNDEN, nextBench }; },
  has: m => !!G[m], sticks: m => G[m] ? G[m].sticks : 'both', all: () => Object.values(G).map(g => g.W()),
  start(m, ctx){ for(const g of Object.values(G)) g.W().visible = false; allOff(); if(!ctx.ar){ for(const g of Object.values(G)){ const W = g.W(); W.scale.setScalar(1); W.position.set(0, 0, 0); W.rotation.set(0, 0, 0); } }
    const indoor = m === 'laden' || m === 'theke' || m === 'werk'; C.scene.fog = indoor ? null : S.fogOut; C.root.children.forEach(o => { if(o.isPoints) o.visible = !indoor; }); G[m].start(ctx); },
  update(m, dt, t, ctx){ G[m].update(dt, ctx); },
  down(m, p){ G[m].down && G[m].down(p); }, move(m, p){ G[m].move && G[m].move(p); }, up(m, p){ G[m].up && G[m].up(p); },
  hide(){ allOff(); }, // AR: Szene neu vor den Spieler stellen (z. B. nach Kartenverlust)
  replace(m, ctx){ if(m === 'laden' || m === 'theke' || m === 'werk') placeView(); }
};
}
