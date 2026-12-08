// Elli – „Für mein Schwesterherz“: die getigerte Katze unterm Christbaum.
// Spiele: Kugeln retten (die Katze stupst die gedruckten Kugeln an, festhalten oder auffangen),
//         Katze streicheln (Schnurr-o-Meter), Kätzchen suchen (lugt hinter Geschenken, Sessel, Fensterbank hervor).
import { startFamily } from '../core3d.js?v=9';
import { addTierlauf, addRaumModus } from '../tierlauf.js?v=11';
const A = await (await fetch('assets.json?v=1')).json();
const COL = { rot: 0xc8202a, gold: 0xe0b040, gruen: 0x1f6f66, silber: 0xd8d8e0 };
const N = (f) => 440 * Math.pow(2, (f - 69) / 12);
const MEL = [[N(62),1],[N(67),.75],[N(67),.25],[N(67),1.5],[N(69),.5],[N(71),.75],[N(71),.25],[N(71),1.5],[N(71),.5],[N(69),.5],[N(71),.5],[N(72),1],[N(66),1],[N(69),1],[N(67),2],[0,1]];

let T, S = {}, ctx0;
const game = {
  async init(ctx){
    ctx0 = ctx; T = ctx.THREE; window.__S = S; const { px, root } = ctx;
        const at = (o, x, y, z = 0) => { const p = px(x, y); o.position.set(p.x, p.y, z); return o; };
    // Kugeln: Platz-Flicken (Baum ohne Kugel) + Sprite an Pendel-Gelenk
    S.balls = A.B.map(b => {
      const platz = at(ctx.sprite(`p${b.i}.png`, b.pw/1152, b.ph/1152), b.px + b.pw/2, b.py + b.ph/2, .0004); platz.visible = false; root.add(platz);
      const piv = new T.Group(); at(piv, b.x, b.y - b.r*1.32, .002); root.add(piv);
      const spr = ctx.sprite(`k${b.i}.png`, b.sw/1152, b.sh/1152); const c = px(b.sx + b.sw/2, b.sy + b.sh/2), h = px(b.x, b.y - b.r*1.32);
      spr.position.set(c.x - h.x, c.y - h.y, 0); spr.visible = false; piv.add(spr);
      const glow = new T.Sprite(new T.SpriteMaterial({ map: ctx.glowTex, color: 0xffe9a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }));
      glow.scale.setScalar(b.r/1152*4.2); glow.position.copy(spr.position); piv.add(glow);
      return { b, platz, piv, spr, glow, hook: piv.position.clone(), off: spr.position.clone(), state: 'hang', t: 0, v: new T.Vector3(), spin: 0, R: b.r/1152 };
    });
    // Pfote
    const P = A.paw; S.pawPlatz = at(ctx.sprite('pfote_platz.png', (P.w + 40)/1152, (P.h + 40)/1152), P.plx + (P.w + 40)/2, P.ply + (P.h + 40)/2, .0006); S.pawPlatz.visible = false; root.add(S.pawPlatz);
    S.paw = new T.Group(); at(S.paw, P.piv[0], P.piv[1], .003); root.add(S.paw);
    const ps = ctx.sprite('pfote.png', P.w/1152, P.h/1152); const pc = px(P.x + P.w/2, P.y + P.h/2), pv = px(P.piv[0], P.piv[1]); ps.position.set(pc.x - pv.x, pc.y - pv.y, 0); S.paw.add(ps); S.paw.visible = false;
    S.pawA = 0; S.pawT = 9;
    // Augenlider (Fell, das sich über die Augen schiebt)
    S.lids = A.eyes.map((e, i) => { const g = new T.Group(); at(g, e[0], e[1] - 30, .004); const m = ctx.sprite(i ? 'lidR.png' : 'lidL.png', 48/1152, 34/1152); m.geometry.translate(0, -17/1152, 0); m.scale.y = .001; g.add(m); root.add(g); return m; });
    S.blinkT = 2;
    // Kätzchen für das Versteckspiel
    const K = A.kopf; S.kitten = ctx.sprite('kopf.png', K.w/1152*.75, K.h/1152*.75); S.kitten.geometry.translate(0, K.h/1152*.75/2, 0); S.kitten.visible = false; root.add(S.kitten);
    S.kitTex = S.kitten.material.map; S.kitH = K.h/1152*.75;
    // Kätzchen taucht hinter einer Kante auf: nur der obere Teil (Anteil v) wird gezeigt, Unterkante = Versteckkante
    S.showKit = (v) => { v = Math.max(.001, Math.min(1, v)); S.kitten.scale.y = v; S.kitTex.repeat.set(1, v); S.kitTex.offset.set(0, 1 - v); };
    S.spots = [[1010, 1352], [820, 1442], [232, 1096], [330, 948], [118, 1590], [1090, 1345]];
    // Funkeln der Lichterkette
    S.tw = []; for(let i = 0; i < 26; i++){ const s = new T.Sprite(new T.SpriteMaterial({ map: ctx.glowTex, color: 0xffd88a, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }));
      const x = 640 + Math.random()*500, y = 300 + Math.random()*1050; if(Math.abs(x - 900) > (y - 250)*.45) { i--; continue; } at(s, x, y, .006); s.scale.setScalar(.03); s.userData.ph = Math.random()*9; root.add(s); S.tw.push(s); }
    // Herzen + Scherben + Funken
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d'); hx.fillStyle = '#ff5a7a'; hx.font = '54px serif'; hx.textAlign = 'center'; hx.fillText('♥', 32, 52);
    S.heartTex = new T.CanvasTexture(hc); S.fx = [];
    S.shardGeo = new T.BufferGeometry(); S.shardGeo.setAttribute('position', new T.Float32BufferAttribute([0, .012, 0, -.009, -.008, 0, .01, -.006, 0], 3)); S.shardGeo.computeVertexNormals();
    // Lampe flackert
    S.lamp = new T.Sprite(new T.SpriteMaterial({ map: ctx.glowTex, color: 0xffb050, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .5 })); at(S.lamp, 118, 865, .01); S.lamp.scale.setScalar(.22); root.add(S.lamp);
  },
  idle(dt, t){ twinkle(t); },
  start(mode, ctx){
    S.mode = mode; S.t = 0; S.score = 0; S.lives = 3; S.next = 1.4; S.level = 0; S.purr = 0; S.peeks = 0; S.peek = null; S.combo = 0;
    for(const k of S.balls) reset(k);
    S.fx.forEach(f => f.m.parent && f.m.parent.remove(f.m)); S.fx = [];
    S.paw.visible = S.pawPlatz.visible = (mode !== 'verstecken'); S.kitten.visible = false;
    ctx.sfx.purr(0);
    if(mode === 'rettung'){ ctx.hint('Die Katze stupst die Kugeln an! Tippe wackelnde Kugeln an, damit sie hängen bleiben – fallende kannst du noch auffangen.', 5000); }
    if(mode === 'streicheln'){ ctx.hint('Streichle die Katze mit dem Finger über Kopf und Rücken.', 4500); }
    if(mode === 'verstecken'){ ctx.hint('Ein Kätzchen versteckt sich! Tippe es an, sobald es hervorlugt.', 4500); S.next = 1.5; }
    hud();
  },
  update(dt, t, ctx){
    S.t += dt; twinkle(t); blink(dt);
    S.lamp.material.opacity = .42 + Math.sin(t*13)*.05 + Math.sin(t*7.3)*.05;
    // Pfote
    S.pawT += dt; const sw = S.pawT < .18 ? -S.pawT/.18 : S.pawT < .5 ? -1 + (S.pawT - .18)/.32 : 0; S.paw.rotation.z = sw*.28 + Math.sin(t*1.7)*.015;
    if(S.mode === 'rettung') rettung(dt, ctx);
    if(S.mode === 'streicheln'){ S.purr = Math.max(0, S.purr - dt*.05); ctx.sfx.purr(S.stroke > 0 ? .6 + S.purr : S.purr*.4); S.stroke = Math.max(0, (S.stroke || 0) - dt); hud();
      if(S.purr >= 1 && !S.done){ S.done = true; ctx.sfx.win(); for(let i = 0; i < 40; i++) heart(.1 + Math.random()*.6 - .5, -.05 + Math.random()*.3, true);
        ctx.sfx.purr(.3); ctx.end('💕', 'Schnurr!', 'Die Katze ist rundum glücklich –<br>genau wie ich, dass du meine Schwester bist. Frohe Weihnachten, Schwesterherz!'); } }
    if(S.mode === 'verstecken') verstecken(dt, ctx);
    fx(dt);
  },
  down(p, ctx){
    if(S.mode === 'rettung'){
      let best = null, bd = 1e9;
      for(const k of S.balls){ if(k.state !== 'wobble' && k.state !== 'fall') continue; const w = k.spr.getWorldPosition(new T.Vector3()); const d = p.ray.distanceToPoint(w) / worldScale(); const lim = k.R*(k.state === 'fall' ? 2.4 : 1.9);
        if(d < lim && d < bd){ bd = d; best = k; } }
      if(best){ const wasFall = best.state === 'fall'; S.combo++; const pts = (wasFall ? 2 : 1) * (best.b.c === 'gold' ? 2 : 1) + (S.combo >= 5 ? 1 : 0);
        S.score += pts; ctx.sfx.catch(); ctx.toast(wasFall ? 'Gefangen! +' + pts : (S.combo >= 5 ? 'Super! +' + pts : 'Gerettet! +' + pts), 700); sparkle(best); goHome(best); hud(); }
    }
    if(S.mode === 'streicheln'){ S.last = p; }
    if(S.mode === 'verstecken' && S.peek){ const w = S.kitten.localToWorld(new T.Vector3(0, S.kitH*.35, 0)); if(S.peek.st < 2 && p.ray.distanceToPoint(w)/worldScale() < .1){ S.score++; S.peek.st = 2; S.peek.t = 0; ctx.sfx.meow(1.25); ctx.toast('Gefunden! 🐾', 700); for(let i = 0; i < 6; i++) heart(S.kitten.position.x, S.kitten.position.y + S.kitH*.4, false); hud(); } }
  },
  move(p, ctx){
    if(S.mode !== 'streicheln' || !S.last || !p.hit) return;
    const pp = ctx.px(0, 0); const dx = p.x - S.last.x, dy = p.y - S.last.y, d = Math.hypot(dx, dy); S.last = p;
    const cat = ctx.px(455, 1150); const inCat = Math.abs(p.x - cat.x) < .24 && p.y > ctx.px(0, 1500).y && p.y < ctx.px(0, 830).y;
    if(inCat && d > .002){ S.purr = Math.min(1, S.purr + d*.55); S.stroke = .35; if(Math.random() < d*25) heart(p.x, p.y, false); }
  },
  up(){ S.last = null; },
};
function worldScale(){ return S.balls[0].piv.getWorldScale(new T.Vector3()).x; }
function hud(){ const c = ctx0;
  if(S.mode === 'rettung') c.hud(`🎄 <b>${S.score}</b>`, '❤️'.repeat(Math.max(0, Math.min(3, S.lives))) + '🤍'.repeat(Math.max(0, 3 - Math.max(0, S.lives))));
  if(S.mode === 'streicheln') c.hud('Schnurr-o-Meter', `<b>${Math.round(S.purr*100)} %</b>`);
  if(S.mode === 'verstecken') c.hud(`🐾 <b>${S.score}</b> / 15`, `Runde ${Math.min(15, S.peeks)}`); }
function reset(k){ k.state = 'hang'; k.t = 0; k.piv.position.copy(k.hook); k.piv.rotation.set(0, 0, 0); k.spr.position.copy(k.off); k.spr.rotation.z = 0; k.spr.visible = false; k.platz.visible = false; k.glow.material.opacity = 0; k.piv.scale.setScalar(1); }
function rettung(dt, ctx){
  S.next -= dt; const lvl = Math.min(1, S.score/45);
  if(S.next <= 0){ const free = S.balls.filter(k => k.state === 'hang'); const busy = S.balls.length - free.length;
    if(free.length && busy < 1 + Math.floor(lvl*3.2)){ const k = free[Math.floor(Math.random()*free.length)]; k.state = 'wobble'; k.t = 0; k.dur = 1.9 - lvl*.9; k.spr.visible = k.platz.visible = true; S.pawT = 0; ctx.sfx.meow(1 + Math.random()*.2); }
    S.next = 1.6 - lvl*.9 + Math.random()*.6; }
  for(const k of S.balls){ k.t += dt;
    if(k.state === 'wobble'){ const a = Math.min(1, k.t/k.dur); k.piv.rotation.z = Math.sin(k.t*(9 + a*7))*(.12 + a*.4); k.glow.material.opacity = .3 + .5*a*Math.abs(Math.sin(k.t*10));
      if(k.t > k.dur){ k.state = 'fall'; k.t = 0; S.combo = 0; const w = new T.Vector3(); k.spr.getWorldPosition(w); const loc = k.spr.position.clone().applyAxisAngle(new T.Vector3(0, 0, 1), k.piv.rotation.z).add(k.piv.position);
        k.piv.rotation.z = 0; k.piv.position.copy(loc); k.spr.position.set(0, 0, 0); k.glow.position.set(0, 0, 0); k.v.set((Math.random() - .5)*.25, .35, .55 + Math.random()*.35); k.spin = (Math.random() - .5)*8; ctx.sfx.tone(300, .25, 'sine', .08, 0, 120); } }
    else if(k.state === 'fall'){ k.v.y -= 2.1*dt; k.piv.position.addScaledVector(k.v, dt); k.spr.rotation.z += k.spin*dt; k.glow.material.opacity = .25;
      if(k.piv.position.y < -ctx.ASP/2 + .06){ smash(k, ctx); } }
    else if(k.state === 'home'){ const a = Math.min(1, k.t/.55), e = a*a*(3 - 2*a); k.piv.position.lerpVectors(k.from, k.hook, e); k.piv.position.z += Math.sin(a*Math.PI)*.12; k.spr.position.lerpVectors(k.fromOff, k.off, e); k.spr.rotation.z *= .85; k.piv.rotation.z = Math.sin(k.t*14)*(1 - a)*.2; k.glow.material.opacity = (1 - a)*.8;
      if(a >= 1){ reset(k); } }
    else if(k.state === 'broken'){ if(k.t > 2.2){ reset(k); } }
  }
}
function goHome(k){ k.from = k.piv.position.clone(); k.fromOff = k.spr.position.clone(); if(k.state === 'wobble'){ k.from.copy(k.piv.position); } k.state = 'home'; k.t = 0; }
function smash(k, ctx){ k.state = 'broken'; k.t = 0; k.spr.visible = false; k.glow.material.opacity = 0; S.lives--; S.combo = 0; ctx.sfx.glass(); ctx.toast('Klirr! 💔', 700); hud();
  const col = COL[k.b.c] || 0xc8202a;
  for(let i = 0; i < 16; i++){ const m = new T.Mesh(S.shardGeo, new T.MeshStandardMaterial({ color: col, metalness: .6, roughness: .2, emissive: col, emissiveIntensity: .25, side: T.DoubleSide, transparent: true }));
    m.position.copy(k.piv.position); m.scale.setScalar(.6 + Math.random()*1.4); ctx.root.add(m); S.fx.push({ m, v: new T.Vector3((Math.random() - .5)*.9, Math.random()*.8, Math.random()*.6), r: new T.Vector3(Math.random()*9, Math.random()*9, Math.random()*9), life: 1.4, g: 2.4 }); }
  if(S.lives <= 0){ const b = ctx.best('rettung', S.score); setTimeout(() => ctx.end('🎄', S.score + ' Kugeln gerettet', `Bestleistung: <b>${b}</b><br>Danke, dass du immer auf alles aufpasst, Schwesterherz! Frohe Weihnachten 💕`), 300); } }
function sparkle(k){ const w = k.piv.position.clone(); for(let i = 0; i < 10; i++){ const s = new T.Sprite(new T.SpriteMaterial({ map: ctx0.glowTex, color: 0xfff0b0, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  s.position.copy(w); s.position.z += .02; s.scale.setScalar(.04); ctx0.root.add(s); S.fx.push({ m: s, v: new T.Vector3((Math.random() - .5)*.6, (Math.random() - .5)*.6, Math.random()*.2), life: .6, g: 0, fade: true }); } }
function heart(x, y, big){ const s = new T.Sprite(new T.SpriteMaterial({ map: S.heartTex, transparent: true, depthWrite: false })); s.position.set(x, y, .03); s.scale.setScalar(big ? .06 + Math.random()*.05 : .035 + Math.random()*.02); ctx0.root.add(s);
  S.fx.push({ m: s, v: new T.Vector3((Math.random() - .5)*.12, .18 + Math.random()*.15, .1 + Math.random()*.2), life: 1.6 + Math.random(), g: -.05, fade: true }); }
function fx(dt){ S.fx = S.fx.filter(f => { f.life -= dt; f.v.y -= f.g*dt; f.m.position.addScaledVector(f.v, dt); if(f.r){ f.m.rotation.x += f.r.x*dt; f.m.rotation.y += f.r.y*dt; }
  if(f.m.material){ f.m.material.opacity = Math.min(1, f.life*1.5); } if(f.life <= 0){ f.m.parent && f.m.parent.remove(f.m); return false; } return true; }); }
function twinkle(t){ for(const s of S.tw){ const v = Math.max(0, Math.sin(t*2.2 + s.userData.ph*3)); s.material.opacity = v*v*.9; s.scale.setScalar(.02 + v*.03); } }
function blink(dt){ S.blinkT -= dt; let c = 0; if(S.mode === 'streicheln') c = Math.min(.95, S.purr*1.3 + (S.stroke > 0 ? .3 : 0));
  if(S.blinkT < 0){ if(S.blinkT < -.16) S.blinkT = 2 + Math.random()*4; else c = Math.max(c, 1 - Math.abs(S.blinkT + .08)/.08); }
  for(const l of S.lids) l.scale.y = Math.max(.001, c); }
function verstecken(dt, ctx){ S.next -= dt; const lvl = Math.min(1, S.score/12);
  if(!S.peek && S.next <= 0){ if(S.peeks >= 15){ const b = ctx.best('verstecken', S.score); ctx.end('🐾', S.score + ' von 15 gefunden', `Bestleistung: <b>${b}</b><br>Vor dir kann sich niemand verstecken, Schwesterherz! Frohe Weihnachten 💕`); return; }
    const sp = S.spots[Math.floor(Math.random()*S.spots.length)]; const e = ctx.px(sp[0], sp[1]); S.peek = { e, st: 0, t: 0, stay: 1.1 - lvl*.55 }; S.peeks++; S.kitten.visible = true; S.kitten.position.set(e.x, e.y, .004); S.showKit(0); S.kitten.rotation.z = (Math.random() - .5)*.3; hud(); }
  if(S.peek){ const k = S.peek; k.t += dt;
    if(k.st === 0){ const a = Math.min(1, k.t/.3); S.showKit(a*.62); S.kitten.position.z = .004; if(a >= 1 && k.t > .3 + k.stay){ k.st = 1; k.t = 0; } }
    else if(k.st === 1){ const a = Math.min(1, k.t/.25); S.showKit((1 - a)*.62); if(a >= 1) done(); }
    else { const a = Math.min(1, k.t/.45); S.showKit(.62 + a*.38); S.kitten.position.y = k.e.y + a*.06; S.kitten.position.z = .004 + a*.06; S.kitten.material.opacity = 1 - a; if(a >= 1) done(); }
  }
  function done(){ S.peek = null; S.kitten.visible = false; S.kitten.material.opacity = 1; S.next = .5 + Math.random()*1.1 - lvl*.3; }
}
const NEU = !new URLSearchParams(location.search).has('alt');   // seit 07.12. Standard: v4 (echtes Maul, neue Bewegungen); alte Fassung nur mit ?alt   // Testfassung v4 (echtes Maul, neue Bewegungen) – nur mit ?neu
addTierlauf(game, { glb: NEU ? '../tiere/katze_v4.glb?v=1' : '../tiere/katze.glb?v=3', gait: NEU ? { w: .357, t: 1.17, g: 3.12 } : { w: .30, t: .96, g: 2.46 }, accent: '#f3d08b', button: '#a3263a', faceIcon: '😺', furLen: .016, furRep: 620, loadText: 'Die Katze streckt sich und wacht auf …',
  hint: 'Joystick: laufen (weiter drücken = schneller) · 👁 rechts: umschauen · ⤴ springen · 😺 Mimik. Spring durch alle 8 Ringe und fang 5× das Wollknäuel!', realLen: .45,
  winEmoji: '🐈💕', winTitle: 'Miau-gnifique!', winText: 'Schneller als jede Katze im Treppenhaus – frohe Weihnachten, Schwesterherz! 🎄' });
const ctx = startFamily({ id: 'elli', title: 'Für mein Schwesterherz', sub: 'Frohe Weihnachten! Deine Katze hat unterm Christbaum ein bisschen Chaos vor …', emoji: '🐈🎄💕', accent: '#f3d08b', button: '#a3263a', bg: '#0e1424', melody: MEL, tempo: .4, v: 2, karte: 'karte.jpg?v=2',
  modes: [ { id: 'rettung', icon: '🎄', name: 'Kugeln retten', desc: 'Die Katze stupst die Kugeln an – halt sie fest oder fang sie auf!' },
           { id: 'streicheln', icon: '💕', name: 'Katze streicheln', desc: 'Streicheln, bis das Schnurr-o-Meter voll ist.' },
           { id: 'verstecken', icon: '🐾', name: 'Kätzchen suchen', desc: 'Wo lugt das Kätzchen gerade hervor? Schnell antippen!' },
           { id: 'tierlauf', icon: '🐈', name: 'Katzen-Parcours', desc: 'Die Katze springt aus der Karte: durch 8 Ringe und dem Wollknäuel hinterher!' } ],
  game, freeAnchor: true });   // freier Anker: verschwindet die Karte aus dem Bild, läuft der Parcours per Lagesensor weiter
addRaumModus(ctx, '🏠 Raum-Modus: Katze läuft durchs Zimmer');
