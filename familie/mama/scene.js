// Mama – „Für unsere Königin“: Weihnachtskonzert mit der Tigerkönigin und dem Weihnachtsmäuschen.
// Rhythmusspiel: leuchtende Töne fallen in drei Bahnen auf die Schneebühne – im richtigen Moment antippen,
// dann erklingt die Melodie auf der Gitarre. Tiger nickt im Takt, das Mäuschen hüpft, Applaus am Ende.
import { startFamily } from '../core3d.js?v=8';
import { addTierlauf, addRaumModus } from '../tierlauf.js?v=11';
const A = await (await fetch('assets.json?v=1')).json();
const F = m => 440 * Math.pow(2, (m - 69) / 12);
// Lieder (gemeinfrei): [MIDI-Ton, Schläge]
const SONGS = {
  stille: { name: 'Stille Nacht', bpm: 92, travel: 2.2, notes: [[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],[72,1],[67,1],[64,1],[67,1.5],[65,.5],[62,1],[60,4]] },
  tanne: { name: 'O Tannenbaum', bpm: 104, travel: 1.9, notes: [[60,.75],[65,.5],[65,.25],[65,1.5],[67,.5],[69,.75],[69,.25],[69,1.5],[69,.5],[67,.5],[69,.5],[70,1],[64,1],[67,1],[65,1.5],[0,.5],[72,.5],[72,.5],[69,.5],[74,1.5],[72,.5],[72,.5],[70,.5],[70,1.5],[70,.5],[70,.5],[67,.5],[72,1.5],[70,.5],[70,.5],[69,.5],[69,1],[60,.75],[65,.5],[65,.25],[65,1.5],[67,.5],[69,.75],[69,.25],[69,1.5],[69,.5],[67,.5],[69,.5],[70,1],[64,1],[67,1],[65,2]] },
  jingle: { name: 'Jingle Bells', bpm: 132, travel: 1.6, notes: [[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],[65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[64,1],[62,1],[62,1],[64,1],[62,2],[67,2],[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],[65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[67,1],[67,1],[65,1],[62,1],[60,4]] },
};
const LANE_X = [300, 576, 852], HIT_Y = 1555, TOP_Y = 470, LCOL = [0xff6b8a, 0xffd166, 0x7fd8ff];
let T, S = {}, C;
const game = {
  async init(ctx){
    C = ctx; T = ctx.THREE; window.__S = S; const { px, root } = ctx;
    const at = (o, x, y, z = 0) => { const p = px(x, y); o.position.set(p.x, p.y, z); return o; };
    // Tigerkopf (nickt im Takt) – Drehpunkt am Hals
    const k = A.kopf, pv = A.piv; S.head = new T.Group(); at(S.head, pv[0], pv[1], .002); root.add(S.head);
    const hs = ctx.sprite('kopf.png', (k[2]-k[0])/1152, (k[3]-k[1])/1152); const hc = px((k[0]+k[2])/2, (k[1]+k[3])/2), hp = px(pv[0], pv[1]); hs.position.set(hc.x - hp.x, hc.y - hp.y, 0); S.head.add(hs);
    // Maus (hüpft) – Drehpunkt an den Füßen
    const m = A.maus, mf = A.mfuss; S.mouse = new T.Group(); at(S.mouse, mf[0], mf[1], .003); root.add(S.mouse);
    const ms = ctx.sprite('maus.png', (m[2]-m[0])/1152, (m[3]-m[1])/1152); const mc = px((m[0]+m[2])/2, (m[1]+m[3])/2), mp = px(mf[0], mf[1]); ms.position.set(mc.x - mp.x, mc.y - mp.y, 0); S.mouse.add(ms);
    // Kronen-Funkeln + Gitarren-Leuchten
    const glow = (col, x, y, s, z = .01) => { const g = new T.Sprite(new T.SpriteMaterial({ map: ctx.glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); at(g, x, y, z); g.scale.setScalar(s); root.add(g); return g; };
    S.crown = [[495, 480], [575, 470], [655, 490], [530, 530], [610, 525]].map(c => glow(0xfff2b0, c[0], c[1], .05));
    S.guit = glow(0xffc070, A.loch[0], A.loch[1], .32);
    // Bahnen: zarte Lichtstreifen + Trefferringe auf der Bühne
    S.lanes = LANE_X.map((x, i) => {
      const a = px(x, TOP_Y), b = px(x, HIT_Y);
      const beam = new T.Mesh(new T.PlaneGeometry(.075, a.y - b.y), new T.MeshBasicMaterial({ color: LCOL[i], transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending }));
      beam.position.set(b.x, (a.y + b.y)/2, .004); root.add(beam);
      const ring = new T.Mesh(new T.RingGeometry(.045, .056, 40), new T.MeshBasicMaterial({ color: LCOL[i], transparent: true, opacity: .55, depthWrite: false })); ring.position.set(b.x, b.y, .006); root.add(ring);
      const flash = glow(LCOL[i], x, HIT_Y, .2, .008);
      return { beam, ring, flash, x: b.x, y: b.y, hit: 0 };
    });
    S.lanesVisible = (v) => S.lanes.forEach(l => { l.beam.visible = l.ring.visible = v; });
    S.lanesVisible(false);
    // Notentexturen
    S.noteTex = LCOL.map(c => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const hex = '#' + c.toString(16).padStart(6, '0');
      const r = g.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, hex); r.addColorStop(.6, hex + '88'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
      g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#d9a63a'; g.stroke();
      g.fillStyle = '#7a1424'; g.font = 'bold 54px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 62, 68); return new T.CanvasTexture(cv); });
    S.pool = []; S.fx = [];
    const st = document.createElement('canvas'); st.width = st.height = 64; const sg = st.getContext('2d'); sg.fillStyle = '#ffe38a'; sg.font = '56px serif'; sg.textAlign = 'center'; sg.fillText('★', 32, 52); S.starTex = new T.CanvasTexture(st);
  },
  idle(dt, t){ breathe(dt, t, 0); },
  start(mode, ctx){
    S.song = SONGS[mode]; S.mode = mode; S.score = 0; S.combo = 0; S.maxC = 0; S.perfect = 0; S.good = 0; S.miss = 0; S.t = -2.2; S.beat = 60/S.song.bpm;
    S.pool.forEach(n => n.m.parent && n.m.parent.remove(n.m)); S.pool = [];
    const ns = S.song.notes.filter(n => n[0]); const lo = Math.min(...ns.map(n => n[0])), hi = Math.max(...ns.map(n => n[0]));
    let tt = 0; S.chart = [];
    for(const [m, b] of S.song.notes){ if(m){ const lane = Math.min(2, Math.floor((m - lo)/(hi - lo + 1)*3)); S.chart.push({ t: tt, m, lane, state: 0 }); } tt += b*S.beat; }
    S.end = tt + 1.2; S.lanesVisible(true); ctx.snowAmount = 1;
    ctx.hint('Tippe auf die Bahn, wenn der Ton den Ring auf der Bühne erreicht!', 4200); hud();
  },
  update(dt, t, ctx){
    S.t += dt; const tr = S.song.travel;
    // neue Noten
    for(const n of S.chart){ if(n.state === 0 && n.t - S.t < tr){ n.state = 1; const m = new T.Sprite(new T.SpriteMaterial({ map: S.noteTex[n.lane], transparent: true, depthWrite: false })); m.scale.setScalar(.13); ctx.root.add(m); n.mesh = m; S.pool.push({ n, m }); } }
    const a = S.lanes[0];
    for(const p of S.pool){ const n = p.n; if(n.state !== 1) continue; const k = 1 - (n.t - S.t)/tr; const l = S.lanes[n.lane]; const top = C.px(0, TOP_Y).y;
      p.m.position.set(l.x + Math.sin(k*6 + n.lane)*.01*(1 - k), top + (l.y - top)*k, .012 + Math.sin(k*Math.PI)*.08); p.m.material.opacity = Math.min(1, k*4);
      if(S.t - n.t > .18){ n.state = 3; S.miss++; S.combo = 0; fade(p.m); hud(); } }
    S.pool = S.pool.filter(p => p.n.state === 1 || p.m.parent);
    for(const l of S.lanes){ l.hit = Math.max(0, l.hit - dt*3); l.flash.material.opacity = l.hit*.9; l.ring.scale.setScalar(1 + l.hit*.35); }
    breathe(dt, t, 1); fx(dt);
    if(S.t > S.end){ finish(ctx); }
  },
  down(p, ctx){
    if(!S.song) return; const lane = p.x < C.px(438, 0).x ? 0 : p.x < C.px(714, 0).x ? 1 : 2;
    let best = null, bd = 1;
    for(const n of S.chart){ if(n.state !== 1 || n.lane !== lane) continue; const d = Math.abs(n.t - S.t); if(d < bd){ bd = d; best = n; } }
    S.lanes[lane].hit = .6;
    if(best && bd < .17){ best.state = 2; const perfect = bd < .075; S.combo++; S.maxC = Math.max(S.maxC, S.combo); if(perfect) S.perfect++; else S.good++;
      S.score += (perfect ? 100 : 60) + Math.min(50, S.combo*2); pluck(F(best.m), perfect ? .22 : .16); S.lanes[lane].hit = 1; S.guitT = 1; S.bop = 1;
      burst(S.lanes[lane].x, S.lanes[lane].y, perfect ? 8 : 4); if(best.mesh) fade(best.mesh, true);
      if(S.combo && S.combo % 10 === 0){ ctx.toast(S.combo + 'er Serie! 🎸', 800); ctx.snowAmount = 1 + S.combo/15; } else if(perfect) ctx.toast('Perfekt!', 380);
      hud(); }
    else { ctx.sfx.tone(140, .08, 'triangle', .04); }
  },
};
function hud(){ C.hud(`🎸 <b>${S.score}</b>`, S.combo > 2 ? `Serie <b>${S.combo}</b>` : ''); }
function breathe(dt, t, on){ S.bop = Math.max(0, (S.bop || 0) - dt*3); S.guitT = Math.max(0, (S.guitT || 0) - dt*2.5);
  const beat = S.beat || .6; const ph = on ? (S.t/beat) : t*.8;
  S.head.rotation.z = Math.sin(ph*Math.PI)*.022*(on ? 1 : .5) + S.bop*.015; S.head.position.y = C.px(0, A.piv[1]).y + Math.abs(Math.sin(ph*Math.PI))*.003*on;
  S.mouse.scale.set(1 + S.bop*.03, 1 + S.bop*.08 + Math.abs(Math.sin(ph*Math.PI*2))*.02*on, 1); S.mouse.rotation.z = Math.sin(ph*Math.PI)*.04*on;
  S.crown.forEach((g, i) => { const v = Math.max(0, Math.sin(t*2.6 + i*1.7)); g.material.opacity = v*v*.9; g.scale.setScalar(.03 + v*.03); });
  S.guit.material.opacity = S.guitT*.6; }
const KS = {};
function pluck(f, v){ const AC = C.sfx.audio(), sr = AC.sampleRate; const key = Math.round(f);
  if(!KS[key]){ const len = Math.floor(sr*2.2), N = Math.max(2, Math.round(sr/f)), buf = AC.createBuffer(1, len, sr), d = buf.getChannelData(0), ring = new Float32Array(N);
    let prev = 0; for(let i = 0; i < N; i++){ const r = Math.random()*2 - 1; ring[i] = (r + prev)*.5; prev = r; }   // weicher Anschlag (Daumen statt Plektrum)
    const damp = f > 500 ? .993 : .996; let idx = 0;
    for(let i = 0; i < len; i++){ const nx = (idx + 1) % N; const val = ring[idx]; d[i] = val; ring[idx] = damp*.5*(val + ring[nx]); idx = nx; }
    KS[key] = buf; }
  const t0 = AC.currentTime, src = AC.createBufferSource(); src.buffer = KS[key];
  const body = AC.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 220; body.Q.value = 1.2; body.gain.value = 6;     // Holzkorpus
  const air = AC.createBiquadFilter(); air.type = 'peaking'; air.frequency.value = 110; air.Q.value = 2; air.gain.value = 4;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  const g = AC.createGain(); g.gain.value = v*3.2;
  src.connect(body); body.connect(air); air.connect(lp); lp.connect(g); g.connect(AC.destination); src.start(t0);
  // leiser Basston eine Oktave tiefer (wie Daumen auf der tiefen Saite) bei jedem 4. Treffer
  if((S.combo || 0) % 4 === 1 && f/2 > 70) setTimeout(() => pluck2(f/2, v*.5), 0); }
function pluck2(f, v){ const keep = S.combo; S.combo = 0; pluck(f, v); S.combo = keep; }
function fade(m, up){ S.fx.push({ m, v: new T.Vector3(0, up ? .25 : -.05, up ? .2 : 0), life: .35, g: 0, grow: up ? 2.5 : 0 }); }
function burst(x, y, n){ for(let i = 0; i < n; i++){ const s = new T.Sprite(new T.SpriteMaterial({ map: S.starTex, transparent: true, depthWrite: false })); s.position.set(x, y, .02); s.scale.setScalar(.03 + Math.random()*.02); C.root.add(s);
  const a = Math.random()*Math.PI*2; S.fx.push({ m: s, v: new T.Vector3(Math.cos(a)*.35, Math.sin(a)*.35 + .2, .15 + Math.random()*.2), life: .7 + Math.random()*.3, g: .6 }); } }
function fx(dt){ S.fx = S.fx.filter(f => { f.life -= dt; f.v.y -= f.g*dt; f.m.position.addScaledVector(f.v, dt); if(f.grow) f.m.scale.multiplyScalar(1 + f.grow*dt);
  f.m.material.opacity = Math.max(0, Math.min(1, f.life*3)); if(f.life <= 0){ f.m.parent && f.m.parent.remove(f.m); return false; } return true; }); }
function finish(ctx){ ctx.running = false; S.lanesVisible(false); const tot = S.chart.length, hit = S.perfect + S.good, pct = Math.round(hit/tot*100);
  const stars = pct >= 95 ? 3 : pct >= 75 ? 2 : pct >= 40 ? 1 : 0; const b = ctx.best(S.mode, S.score);
  // Applaus + Sternregen
  for(let i = 0; i < 14; i++) ctx.sfx.noise(.09, .12, 1500, i*.07 + Math.random()*.05); for(let i = 0; i < 40; i++) setTimeout(() => burst((Math.random() - .5)*.9, (Math.random() - .3)*.6, 1), i*40);
  ctx.sfx.win();
  ctx.end('⭐'.repeat(stars) || '🎄', stars === 3 ? 'Standing Ovations!' : 'Applaus für die Königin!',
    `${S.song.name}: <b>${hit}</b> von ${tot} Tönen getroffen (${pct} %)<br>Punkte: <b>${S.score}</b> · Bestleistung: <b>${b}</b><br><br>Danke für all die Lieder und die Liebe, Mama. Frohe Weihnachten! 🎄`); }
window.__G = game;
// Tigerstimme: Brüllen (Sägezahn + Rauschen, tief gefiltert), freundliches Prusten, Fauchen
function tigerVoice(C, k){ const AC = C.sfx.audio(), t = AC.currentTime, out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination);
  const nz = (d) => { const b = AC.createBuffer(1, Math.ceil(AC.sampleRate*d), AC.sampleRate), a = b.getChannelData(0); for(let i = 0; i < a.length; i++) a[i] = Math.random()*2 - 1; const n = AC.createBufferSource(); n.buffer = b; return n; };
  if(k === 'ruf'){ const d = 1.3, o = AC.createOscillator(), o2 = AC.createOscillator(), lp = AC.createBiquadFilter(), g = AC.createGain(), n = nz(d), ng = AC.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(150, t + .25); o.frequency.exponentialRampToValueAtTime(70, t + d); o2.frequency.value = 47;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1300, t + .25); lp.frequency.exponentialRampToValueAtTime(260, t + d); lp.Q.value = 3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32, t + .12); g.gain.exponentialRampToValueAtTime(.001, t + d); ng.gain.value = .25;
    o.connect(lp); o2.connect(lp); n.connect(ng); ng.connect(lp); lp.connect(g); g.connect(out); o.start(t); o2.start(t); n.start(t); o.stop(t + d); o2.stop(t + d); n.stop(t + d); return; }
  if(k === 'freu'){ for(let i = 0; i < 3; i++){ const n = nz(.14), bp = AC.createBiquadFilter(), g = AC.createGain(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.4;
      g.gain.setValueAtTime(0, t + i*.16); g.gain.linearRampToValueAtTime(.5, t + i*.16 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i*.16 + .13); n.connect(bp); bp.connect(g); g.connect(out); n.start(t + i*.16); } return; }
  if(k === 'fauch'){ const n = nz(.9), hp = AC.createBiquadFilter(), g = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = 1400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .9);
    n.connect(hp); hp.connect(g); g.connect(out); n.start(t); } }
const NEU = !new URLSearchParams(location.search).has('alt');   // seit 07.12. Standard: v4 (echtes Maul, neue Bewegungen); alte Fassung nur mit ?alt   // Testfassung v4 (echtes Maul, größerer Tiger) – nur mit ?neu
addTierlauf(game, { glb: NEU ? '../tiere/tiger_v4.glb?v=1' : '../tiere/tiger.glb?v=3', size: NEU ? 2.6 : 1, arSize: 2.6, gait: NEU ? { w: .302, t: 1.02, g: 2.82 } : { w: .254, t: .84, g: 2.22 }, accent: '#f3d08b', button: '#a3263a', faceIcon: '🐯', furLen: .012, furRep: 680, voice: tigerVoice, gestures: ['miau', 'fauchen', 'strecken', 'putzen', 'sitzen'],
  loadText: 'Die Tigerkönigin betritt die Manege …', ballName: 'Ball', ballIcon: '⚽', ballColor: '#e8b020', realLen: .9,
  hint: 'Joystick: laufen (weiter drücken = schneller) · 👁 rechts: umschauen · ⤴ springen · 🐯 brüllen. Spring durch alle 8 Ringe und schnapp dir 5× den Ball!',
  winEmoji: '🐯👑', winTitle: 'Königin der Manege!', winText: 'Kein Ring zu hoch, kein Ball zu schnell – frohe Weihnachten, Mama! 🎄' });
const ctx = startFamily({ id: 'mama', title: 'Für unsere Königin', sub: 'Frohe Weihnachten, Mama! Die Tigerkönigin und das Weihnachtsmäuschen geben ein Konzert – und du spielst die Gitarre.', emoji: '🐯👑🎸',
  accent: '#f3d08b', button: '#a3263a', bg: '#0b1530', ovA: 'rgba(30,45,95,.93)', ovB: 'rgba(6,10,24,.97)', v: 2, karte: 'karte.jpg?v=2',
  modes: [ { id: 'stille', icon: '🕯️', name: 'Stille Nacht', desc: 'Ruhig und feierlich – zum Einspielen.' },
           { id: 'tanne', icon: '🎄', name: 'O Tannenbaum', desc: 'Etwas flotter.' },
           { id: 'jingle', icon: '🔔', name: 'Jingle Bells', desc: 'Schnell und schwungvoll – für Profis!' },
           { id: 'tierlauf', icon: '🐯', name: 'Tiger-Manege', desc: 'Die Tigerin springt aus der Karte: durch 8 goldene Ringe und dem Ball hinterher!' } ],
  game, freeAnchor: true });   // freier Anker: verschwindet die Karte aus dem Bild, läuft der Parcours per Lagesensor weiter
addRaumModus(ctx, '🏠 Raum-Modus: Tigerin läuft durchs Zimmer');
