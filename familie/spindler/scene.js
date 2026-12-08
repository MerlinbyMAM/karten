// Spindler-Weihnachtsfeier – „Weihnachts-Spindlerei“
// Spiel 1: Bagger-Profi – du sitzt im Führerhaus eines 5-t-Baggers, gräbst am Sandberg und belädst die langsam vorbeifahrenden Lkw.
// Spiel 2: Teleskoplader – ferngesteuert wie ein RC-Modell von außen: Geschenk-Paletten aufnehmen und zum Weihnachtsturm stapeln.
// AR: Bagger – das Führerhaus sitzt genau dort, wo das Handy ist; Tisch (oder Boden) = Baustellenboden, Sandberg und Lkw stehen im Raum.
//     Teleskoplader – der Hof liegt vor dir auf Tischhöhe, Lader in RC-Größe (gut 50 cm lang). Verliert die Kamera die Karte, führt der Lagesensor weiter.
import { startFamily } from '../core3d.js?v=8';
import { setupSpiele } from './spiele.js?v=6';
let SP = null;   // weitere Spiele (Theke, Werkstatt, Mähroboter, Mietpark, Fallkerb, Winterdienst)
let T, C, S = { game: null };
const GREEN = 0x237435, GOLD = 0xf3d08b, WHITE = 0xf1f3f1, YELLOW = 0xf2b40a;
let LOGO = null;   // Spindler-Logo (Sonnenblume mit Zahnrädern) als Bild, für Schild, Maschinen und Lkw
const logoReady = new Promise(r => { const im = new Image(); im.onload = () => { LOGO = im; r(); }; im.onerror = () => r(); im.src = 'logo.png?v=1'; });
function logoTex(w, h, text, bg, fg){ return canvasTex(w, h, (x) => { if(bg){ x.fillStyle = bg; x.fillRect(0, 0, w, h); } const d = h*.86, m = (h - d)/2; if(LOGO){ x.save(); x.beginPath(); x.arc(m + d/2, h/2, d/2, 0, 7); x.fillStyle = '#fff'; x.fill(); x.clip(); x.drawImage(LOGO, m, m, d, d); x.restore(); }
  if(text){ x.fillStyle = fg || '#1b1e20'; x.font = `bold ${Math.round(h*.42)}px Arial`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(text, d + m*2.2, h*.52); } }); }
// ---------- Knüppel ----------
const css = `.stk{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom));width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#ffffff1a,#ffffff08 70%);border:2px solid #ffffff55;z-index:7;display:none;touch-action:none}
.stk.l{left:14px}.stk.r{right:14px}.stk i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#cfe3d3 60%,#5f8a6a);box-shadow:0 3px 10px #0008}
.stk b{position:absolute;left:-20px;right:-20px;top:-24px;text-align:center;font:600 12px system-ui;opacity:.85;text-shadow:0 1px 3px #000;white-space:nowrap}
.sbtn{position:fixed;z-index:7;display:none;padding:8px 14px;border-radius:22px;border:1px solid #fff6;background:#0009;color:#fff;font:600 15px system-ui}
.sbtn.on{background:#237435;border-color:#9dffb4}
#camBtn{left:50%;top:calc(54px + env(safe-area-inset-top));transform:translateX(-50%)}
#steerBtn,#modeBtn{left:12px;top:calc(96px + env(safe-area-inset-top))}
#mapBtn{right:12px;top:calc(96px + env(safe-area-inset-top))}
#forkUI{position:fixed;right:12px;bottom:calc(190px + env(safe-area-inset-bottom));z-index:7;display:none;grid-template-columns:repeat(2,58px);gap:6px;touch-action:none}
#forkUI button{height:46px;border-radius:14px;border:1px solid #fff6;background:#0009;color:#fff;font:600 13px system-ui;line-height:1.05;touch-action:none;user-select:none;-webkit-user-select:none}
#forkUI button.on{background:#237435;border-color:#9dffb4}#forkUI span{grid-column:1/3;text-align:center;font:600 11px system-ui;color:#fff;opacity:.85;text-shadow:0 1px 3px #000}
#mapP{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:#000a}
#mapP>div{background:#13261c;border:1px solid #9dffb455;border-radius:18px;padding:16px 16px 12px;width:min(92vw,420px);color:#fff;font:15px system-ui;box-shadow:0 10px 40px #000c}
#mapP h3{margin:0 0 4px;font-size:18px}#mapP p{margin:0 0 10px;opacity:.75;font-size:13px}
#mapP .row{display:flex;align-items:center;gap:8px;margin:7px 0}#mapP .row span{flex:1;font-weight:600}
#mapP select{flex:1.4;font:15px system-ui;padding:7px;border-radius:10px;background:#0b1a14;color:#fff;border:1px solid #fff5}
#mapP .bt{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#mapP button{flex:1;padding:9px 10px;border-radius:12px;border:1px solid #fff6;background:#0009;color:#fff;font:600 14px system-ui}#mapP button.ok{background:#237435;border-color:#9dffb4}
#fillBar{position:fixed;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);width:120px;height:12px;border-radius:6px;background:#0007;border:1px solid #fff6;z-index:7;display:none;overflow:hidden}
#fillBar div{height:100%;width:0;background:linear-gradient(90deg,#d9b36a,#f3d08b)}
#fillBar span{position:absolute;left:0;right:0;top:-18px;text-align:center;font:600 11px system-ui;text-shadow:0 1px 3px #000}`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend', `<div class="stk l" id="stL"><b></b><i></i></div><div class="stk r" id="stR"><b></b><i></i></div>
<button class="sbtn" id="camBtn">🎥 Außenansicht</button><button class="sbtn" id="steerBtn">🛞 Allrad</button><button class="sbtn" id="modeBtn">⛏️ Arbeiten</button><button class="sbtn" id="mapBtn">🎮 Hebel</button><div id="forkUI"><span>Gabel</span><button data-k="shift" data-v="-1">◀<br>schieben</button><button data-k="shift" data-v="1">▶<br>schieben</button><button data-k="spread" data-v="-1">▶◀<br>enger</button><button data-k="spread" data-v="1">◀▶<br>weiter</button></div><div id="mapP"><div></div></div><div id="fillBar"><span>Löffel</span><div></div></div>`);
const K = { lx: 0, ly: 0, rx: 0, ry: 0 }, RAW = { lx: 0, ly: 0, rx: 0, ry: 0 };
// ---------- Hebelbelegung frei wählbar (je Spiel gespeichert) ----------
// Logische Achsen lx/ly/rx/ry (so lesen die Spiele) ← physische Hebelachse, optional umgekehrt ('-ry')
const AX = ['ly', 'lx', 'ry', 'rx'], AXN = { ly: 'Linker Hebel ↕', lx: 'Linker Hebel ↔', ry: 'Rechter Hebel ↕', rx: 'Rechter Hebel ↔' };
const MAPDEF = { lx: 'lx', ly: 'ly', rx: 'rx', ry: 'ry' }; let MAP = { ...MAPDEF }, NAMES = {};
function mapKey(){ return 'spindler_hebel_' + (S.game || ''); }
function loadMap(){ MAP = { ...MAPDEF }; try{ const v = JSON.parse(localStorage.getItem(mapKey()) || 'null'); if(v && AX.every(a => typeof v[a] === 'string')) MAP = v; }catch(e){} remap(); }
function saveMap(){ try{ localStorage.setItem(mapKey(), JSON.stringify(MAP)); }catch(e){} }
function remap(){ for(const a of AX){ const m = MAP[a] || a, neg = m[0] === '-', src = neg ? m.slice(1) : m; K[a] = (neg ? -1 : 1)*(RAW[src] || 0); } }
function srcOf(a){ const m = MAP[a] || a; return m[0] === '-' ? m.slice(1) : m; }
function stick(el, side){
  const knob = el.querySelector('i'); let id = null, r = 0, cx = 0, cy = 0;
  const set = (x, y) => { knob.style.transform = `translate(${x*46}px,${y*46}px)`; RAW[side + 'x'] = x; RAW[side + 'y'] = y; remap(); };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); const b = el.getBoundingClientRect(); cx = b.left + b.width/2; cy = b.top + b.height/2; r = b.width/2 - 18; mv(e); e.stopPropagation(); });
  const mv = e => { if(e.pointerId !== id) return; let x = (e.clientX - cx)/r, y = (e.clientY - cy)/r; const l = Math.hypot(x, y); if(l > 1){ x /= l; y /= l; } set(x, y); };
  el.addEventListener('pointermove', mv);
  const up = e => { if(e.pointerId !== id) return; id = null; set(0, 0); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); set(0, 0);
}
stick(document.getElementById('stL'), 'l'); stick(document.getElementById('stR'), 'r');
const ex = v => Math.sign(v)*Math.min(1, Math.abs(v)*1.05)**1.8;   // feinfühlig um die Mitte
function ui(on){ const g = S.game, sp = SP && SP.has(g), st = sp ? SP.sticks(g) : 'both', set = (id, v) => document.getElementById(id).style.display = v ? 'block' : 'none';
  const us = usedSides(), any = st === 'both' || st === 'left'; set('stL', on && any && us.has('l')); set('stR', on && any && us.has('r')); set('mapBtn', on && any); if(!on){ const P = document.getElementById('mapP'); if(P) P.style.display = 'none'; } set('camBtn', on && !sp && !(C && C.ar && g === 'lader'));
  set('steerBtn', on && g === 'lader'); document.getElementById('forkUI').style.display = on && g === 'lader' ? 'grid' : 'none'; set('modeBtn', on && g === 'bagger'); set('fillBar', on && g === 'bagger'); if(!on && SP) SP.hide(); }
function labels(l, r){ const pv = (str, sym) => { const m = (str || '').match(new RegExp(sym + '\\s*([^·]+)')); return m ? m[1].trim() : ''; };
  const g = S.game; if(NAMES._g !== g){ NAMES = { _g: g }; loadMap(); } Object.assign(NAMES, { ly: pv(l, '↕'), lx: pv(l, '↔'), ry: pv(r, '↕'), rx: pv(r, '↔') }); drawLabels(); }
function drawLabels(){ const side = sd => { const parts = []; for(const [ph, sym] of [[sd + 'y', '↕'], [sd + 'x', '↔']]){ const a = AX.find(q => srcOf(q) === ph && NAMES[q]); if(a) parts.push(sym + ' ' + NAMES[a] + ((MAP[a] || '')[0] === '-' ? ' ⇄' : '')); } return parts.join(' · '); };
  document.querySelector('#stL b').textContent = side('l'); document.querySelector('#stR b').textContent = side('r'); if(S.game && C && C.running) ui(true); }
function usedSides(){ const u = new Set(); for(const a of AX) if(NAMES[a]) u.add(srcOf(a)[0]); return u; }
function mapPanel(){ const P = document.getElementById('mapP'), box = P.firstElementChild, act = AX.filter(a => NAMES[a]);
  const opts = AX.flatMap(p => [[p, AXN[p]], ['-' + p, AXN[p] + ' umgekehrt']]);
  box.innerHTML = `<h3>🎮 Hebelbelegung</h3><p>Wähle für jede Funktion den Hebel. Wird ein Hebel doppelt gewählt, tauschen die beiden automatisch. Gespeichert für dieses Spiel.</p>` +
    act.map(a => `<div class="row"><span>${NAMES[a]}</span><select data-a="${a}">${opts.map(([v, t]) => `<option value="${v}"${MAP[a] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`).join('') +
    `<div class="bt">${S.game === 'bagger' ? '<button data-p="iso">ISO (Standard)</button><button data-p="sae">SAE (Stiel ↔ Ausleger)</button>' : ''}<button data-p="swap">Links ⇄ Rechts</button><button data-p="def">Zurücksetzen</button><button class="ok" data-p="ok">Fertig</button></div>`;
  box.querySelectorAll('select').forEach(sel => sel.addEventListener('change', () => { const a = sel.dataset.a, v = sel.value, src = v.replace('-', '');
    const other = AX.find(q => q !== a && srcOf(q) === src); if(other){ const mine = srcOf(a), neg = (MAP[other] || '')[0] === '-'; MAP[other] = (neg ? '-' : '') + mine; }
    MAP[a] = v; saveMap(); remap(); drawLabels(); mapPanel(); }));
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const p = b.dataset.p;
    if(p === 'ok'){ P.style.display = 'none'; return; }
    if(p === 'def' || p === 'iso') MAP = { ...MAPDEF };
    if(p === 'sae') MAP = { lx: 'lx', ly: 'ry', rx: 'rx', ry: 'ly' };
    if(p === 'swap') for(const a of AX){ const m = MAP[a], neg = m[0] === '-', src = neg ? m.slice(1) : m; MAP[a] = (neg ? '-' : '') + (src[0] === 'l' ? 'r' : 'l') + src[1]; }
    saveMap(); remap(); drawLabels(); mapPanel(); }));
  P.style.display = 'flex'; }
const FK = { spread: 0, shift: 0 };
document.querySelectorAll('#forkUI button').forEach(b => { const on = e => { e.preventDefault(); e.stopPropagation(); FK[b.dataset.k] = +b.dataset.v; b.classList.add('on'); try{ b.setPointerCapture(e.pointerId); }catch(_){} }, off = e => { e.stopPropagation(); FK[b.dataset.k] = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', e => e.preventDefault()); });
document.getElementById('forkUI').addEventListener('pointerdown', e => e.stopPropagation());
document.getElementById('mapBtn').addEventListener('pointerdown', e => { e.stopPropagation(); mapPanel(); });
document.getElementById('mapP').addEventListener('pointerdown', e => e.stopPropagation());
function camLabel(){ const b = document.getElementById('camBtn'); if(S.game === 'bagger') b.textContent = S.outside ? '🪟 Einsteigen' : '🎥 Außenansicht'; else b.textContent = '🎥 Ansicht: ' + LCAMS[S.lcam || 0]; }
function steerLabel(){ document.getElementById('steerBtn').textContent = '🛞 Lenkung: ' + STEER[S.steer || 0].name; }
function driveLabel(){ const b = document.getElementById('modeBtn'); b.textContent = S.drive ? '🚜 Fahren' : '⛏️ Arbeiten'; b.classList.toggle('on', !!S.drive);
  labels(S.drive ? '↕ Fahren · ↔ Drehen auf der Stelle' : '↕ Stiel · ↔ Schwenken', '↕ Ausleger · ↔ Löffel'); }
document.getElementById('camBtn').addEventListener('pointerdown', e => { e.stopPropagation();
  if(S.game === 'bagger'){ S.outside = !S.outside; if(C.ar && !S.outside) baggerCabAR(true); if(C.ar && S.outside) C.hint('Außenansicht: Der Bagger bleibt stehen, wo er ist – geh ein paar Schritte zurück und schau ihm zu.', 3500); }
  else { S.lcam = ((S.lcam || 0) + 1) % LCAMS.length; S.chase = null; S.lk = null; }
  camLabel(); });
document.getElementById('steerBtn').addEventListener('pointerdown', e => { e.stopPropagation(); S.steer = ((S.steer || 0) + 1) % STEER.length; steerLabel(); C.toast('Lenkung: ' + STEER[S.steer].name, 900); });
document.getElementById('modeBtn').addEventListener('pointerdown', e => { e.stopPropagation(); S.drive = !S.drive; driveLabel(); });
// ---------- kleine Bau-Helfer ----------
const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .55, metalness: .15, ...o });
function box(w, d, h, m, x = 0, y = 0, z = 0, p){ const b = new T.Mesh(new T.BoxGeometry(w, d, h), m); b.position.set(x, y, z); b.castShadow = true; if(p) p.add(b); return b; }
function cyl(r, h, m, x = 0, y = 0, z = 0, p, axis = 'z', seg = 20){ const c = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m); if(axis === 'z') c.rotation.x = Math.PI/2; else if(axis === 'x') c.rotation.z = Math.PI/2; c.position.set(x, y, z); if(p) p.add(c); return c; }
function rod(m, r = .045){ const g = new T.CylinderGeometry(r, r, 1, 12); g.translate(0, .5, 0); return new T.Mesh(g, m); }
let UPV;
function link(mesh, a, b){ UPV = UPV || new T.Vector3(0, 1, 0); const d = b.clone().sub(a), l = d.length(); mesh.position.copy(a); mesh.scale.set(1, Math.max(.001, l), 1); mesh.quaternion.setFromUnitVectors(UPV, d.normalize()); }
function glow(col, s, p){ const g = new T.Sprite(new T.SpriteMaterial({ map: C.glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); g.scale.setScalar(s); if(p) p.add(g); return g; }
function canvasTex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function lightChain(p, pts, n, s = .09){ const cols = [0xff4040, 0xffd060, 0x50ff70, 0x60a0ff]; const out = [];
  for(let i = 0; i < pts.length - 1; i++) for(let j = 0; j < n; j++){ const a = pts[i], b = pts[i + 1], f = j/n; const g = glow(cols[(i*n + j) % 4], s, p); g.position.set(a[0] + (b[0] - a[0])*f, a[1] + (b[1] - a[1])*f, a[2] + (b[2] - a[2])*f); g.userData.k = Math.random()*6; out.push(g); } return out; }
function blobShadow(w, l, p){ const t = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.7, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const m = new T.Mesh(new T.PlaneGeometry(w, l), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.z = .02; m.renderOrder = -1; if(p) p.add(m); return m; }
// Halle, Tanne, Lampen – nur ohne Kamera (in AR ist das echte Zimmer die Umgebung)
function scenery(p, hallY){
  const ground = new T.Mesh(new T.CircleGeometry(90, 64), new T.MeshStandardMaterial({ color: 0xe8eef6, roughness: 1 })); ground.position.z = -.01; ground.receiveShadow = true; p.add(ground);
  // Werkstatthalle mit Spindler-Schild, warmen Fenstern und Lichterkette
  const H = new T.Group(); H.position.set(0, hallY, 0); p.add(H);
  box(22, 10, 6, M(0xdfe5e2, { roughness: .9 }), 0, 0, 3, H); box(22.6, 10.6, .5, M(0x2c3b33), 0, 0, 6.2, H);
  const roof = new T.Mesh(new T.CylinderGeometry(.01, 7.6, 2.2, 4, 1), M(0xf4f8ff, { roughness: 1 })); roof.rotation.set(Math.PI/2, Math.PI/4, 0); roof.scale.set(1.47, 1, .7); roof.position.set(0, 0, 7.4); H.add(roof);
  const win = M(0xffc66b, { emissive: 0xffa53a, emissiveIntensity: 1.3 });
  for(let i = -4; i <= 4; i++) if(i !== 0) box(1.5, .1, 1.3, win, i*2.3, -5.03, 4.1, H);
  box(4.6, .1, 4.2, M(0x55606a, { metalness: .5 }), 0, -5.03, 2.1, H); for(let i = 1; i < 8; i++) box(4.6, .12, .04, M(0x3d464f), 0, -5.06, i*.52, H);
  const sign = canvasTex(1024, 220, (x, w, h) => { x.fillStyle = '#237435'; x.fillRect(0, 0, w, h); if(LOGO){ x.save(); x.beginPath(); x.arc(112, 110, 96, 0, 7); x.fillStyle = '#fff'; x.fill(); x.clip(); x.drawImage(LOGO, 16, 14, 192, 192); x.restore(); }
    x.fillStyle = '#fff'; x.font = 'bold 120px Arial'; x.textAlign = 'center'; x.fillText('SPINDLER', w/2 + 90, 128); x.font = '42px Arial'; x.fillText('Land- & Gartentechnik', w/2 + 90, 190); });
  const sg = new T.Mesh(new T.PlaneGeometry(9, 1.95), new T.MeshBasicMaterial({ map: sign })); sg.rotation.x = Math.PI/2; sg.position.set(0, -5.08, 5.1); H.add(sg);
  S.chains.push(...lightChain(H, [[-11, -5.35, 6.05], [11, -5.35, 6.05]], 44, .22));
  // große Tanne mit Lichtern
  const tr = new T.Group(); tr.position.set(-13, hallY - 9, 0); p.add(tr); const tm = M(0x1d4a33, { roughness: .9 });
  for(let i = 0; i < 4; i++){ const c = new T.Mesh(new T.ConeGeometry(3 - i*.62, 2.6, 10), tm); c.rotation.x = Math.PI/2; c.position.z = 1.6 + i*1.6; tr.add(c); }
  cyl(.3, 1, M(0x5a3a22), 0, 0, .5, tr); const star = glow(0xffe28a, 1.6, tr); star.position.z = 8.2;
  for(let i = 0; i < 70; i++){ const a = i*2.4, z = 1 + i*.095, r = 2.9*(1 - (z - .6)/7.6) + .05; const g = glow([0xff5050, 0xffd060, 0xffffff][i % 3], .38, tr); g.position.set(Math.cos(a)*r, Math.sin(a)*r, z); g.userData.k = i; S.chains.push(g); }
  // Wald, Hügel, Laternen
  const ft = new T.ConeGeometry(1, 3.2, 7), fm = M(0x1c3a2e, { roughness: .95 }), sm = M(0xffffff, { roughness: 1 });
  for(let i = 0; i < 110; i++){ const a = Math.random()*Math.PI*2, r = 34 + Math.random()*40, s = .9 + Math.random()*1.6; const m = new T.Mesh(ft, fm); m.rotation.x = Math.PI/2; m.position.set(Math.cos(a)*r, Math.sin(a)*r, 1.6*s); m.scale.setScalar(s); p.add(m);
    const cap = new T.Mesh(new T.ConeGeometry(.45, 1.1, 7), sm); cap.rotation.x = Math.PI/2; cap.position.set(m.position.x, m.position.y, 2.75*s); cap.scale.setScalar(s); p.add(cap); }
  for(const [x, y] of [[-9, -2], [9, -2], [-9, 8], [9, 8]]){ cyl(.07, 4, M(0x2a2f33), x, y, 2, p); const l = glow(0xffd9a0, 1.4, p); l.position.set(x, y, 4.1); }
  C.scene.fog = new T.Fog(0x10213a, 3.4, 12);
}
// =====================================================================
//                               BAGGER
// =====================================================================
const B = { sw: 0, a1: .55, a2: -2.0, a3: -1.7, fill: 0, LB: 2.65, LS: 1.6, x: 0, y: 0, hd: 0, v: 0, w: 0, trk: [0, 0] };
const PILE = { x: -4.3, y: .7, R: 2.5, H: 1.9, N: 56, size: 6.6 };
const ROAD_Y = 4.4, BED = { L: 3.8, W: 2.1, z: 1.35, wall: .55, cap: .85 };
const CAP = .34;   // Löffelinhalt m³
function buildExcavator(){
  const g = new T.Group(), yel = M(WHITE, { roughness: .32, metalness: .08 }), blk = M(0x1d2124, { roughness: .7 }), steel = M(0x9aa3a8, { metalness: .8, roughness: .3 }), chrome = M(0xe8eef2, { metalness: 1, roughness: .15 });
  // Unterwagen mit Ketten und Planierschild
  const U = new T.Group(); g.add(U);
  for(const sx of [-1, 1]){ box(.42, 2.35, .5, blk, sx*.86, 0, .28, U); cyl(.25, .42, blk, sx*.86, 1.17, .28, U, 'x'); cyl(.25, .42, blk, sx*.86, -1.17, .28, U, 'x');
    for(let i = -5; i <= 5; i++){ const pl = box(.44, .07, .05, M(0x33383c), sx*.86, i*.22, .55, U); (B.plates = B.plates || []).push({ m: pl, s: sx > 0 ? 1 : 0, b: i*.22 }); } cyl(.12, .44, steel, sx*.86, 1.17, .28, U, 'x'); cyl(.12, .44, steel, sx*.86, -1.17, .28, U, 'x'); }
  box(1.3, 1.6, .3, blk, 0, 0, .45, U); box(1.9, .12, .42, yel, 0, 1.45, .25, U); box(1.9, .3, .05, steel, 0, 1.52, .05, U);
  // Oberwagen (dreht sich)
  const UP = new T.Group(); UP.position.z = .62; g.add(UP); B.UP = UP;
  cyl(.55, .1, blk, 0, 0, .02, UP);
  box(1.85, 1.6, .7, yel, .05, -.25, .4, UP);   // Motorhaube/Rumpf
  const cw = new T.Mesh(new T.CylinderGeometry(.95, .95, .75, 24, 1, false, Math.PI*.6, Math.PI*.8), blk); cw.rotation.x = Math.PI/2; cw.position.set(.05, -.5, .45); UP.add(cw);   // Kontergewicht
  box(.12, .12, .5, blk, .55, -.7, 1, UP);   // Auspuff
  const logoT = logoTex(512, 128, 'SPINDLER', null, '#1d6b33');
  for(const sx of [1, -1]){ const lg = new T.Mesh(new T.PlaneGeometry(1.2, .3), new T.MeshBasicMaterial({ map: logoT, transparent: true })); lg.rotation.set(Math.PI/2, sx*Math.PI/2, 0); lg.position.set(sx*.985, -.35, .5); UP.add(lg); }
  box(1.87, 1.62, .06, M(GREEN, { roughness: .4 }), .05, -.25, .08, UP);   // grüne Zierlinie unten
  // Führerhaus links: Rahmen, Dach, Sitz, Armaturen, Joysticks
  const cab = new T.Group(); cab.position.set(-.48, .1, .75); UP.add(cab); B.cab = cab;
  const fr = M(0x15191b, { roughness: .5 }), w = .92, d = 1.25, h = 1.5;
  for(const [x, y] of [[-w/2, d/2], [w/2, d/2], [-w/2, -d/2], [w/2, -d/2]]) box(.06, .06, h, fr, x, y, h/2, cab);
  box(w + .08, d + .08, .08, yel, 0, 0, h, cab); box(w, .05, .06, fr, 0, d/2, .5, cab);   // Querstreben vorne
  box(.06, d, .06, fr, w/2, 0, .55, cab);
  const glass = new T.MeshStandardMaterial({ color: 0x9ccbe0, transparent: true, opacity: .1, roughness: .05, metalness: .3, depthWrite: false, side: T.DoubleSide });
  for(const [px, py, rw, rh] of [[0, d/2, w, 0], [-w/2, 0, d, 1], [w/2, 0, d, 1], [0, -d/2, w, 0]]){ const gm = new T.Mesh(new T.PlaneGeometry(rw, h - .1), glass); gm.position.set(px, py, h/2); gm.rotation.set(Math.PI/2, rh ? Math.PI/2 : 0, 0); cab.add(gm); }
  box(w, d*.62, .3, M(0x24292c), 0, -.15, .15, cab); box(.5, .5, .1, M(0x2f3437), 0, -.22, .45, cab); box(.5, .1, .55, M(0x2f3437), 0, -.45, .72, cab);   // Sitz
  box(w*.8, .12, .05, M(0x1f2426), 0, d/2 - .08, .5, cab);   // Armaturenbrett
  const scr = canvasTex(256, 128, (x) => { x.fillStyle = '#07160c'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#5cff7a'; x.font = 'bold 26px Arial'; x.fillText('SPINDLER', 20, 46); x.font = '20px Arial'; x.fillText('Frohe Weihnachten', 20, 90); });
  const sc = new T.Mesh(new T.PlaneGeometry(.22, .11), new T.MeshBasicMaterial({ map: scr })); sc.position.set(.32, d/2 - .25, .62); sc.rotation.x = Math.PI/2 - .7; cab.add(sc);
  B.eye = new T.Object3D(); B.eye.position.set(0, .05, 1.18); cab.add(B.eye);
  B.levers = [];
  for(const sx of [-1, 1]){ box(.14, .5, .2, M(0x2a2f32), sx*.36, -.2, .55, cab); const lv = new T.Group(); lv.position.set(sx*.36, -.05, .66); cab.add(lv);
    const st = rod(M(0x111111), .014); st.scale.y = .2; lv.add(st); const kn = new T.Mesh(new T.SphereGeometry(.035, 12, 8), M(0x111111)); kn.position.y = .2; kn.scale.set(1, 1.4, 1); lv.add(kn); lv.rotation.x = Math.PI/2; B.levers.push(lv); }
  // Weihnachtsdeko auf dem Dach
  S.chains.push(...lightChain(cab, [[-w/2, d/2 + .03, h + .06], [w/2, d/2 + .03, h + .06], [w/2, -d/2, h + .06]], 7, .1));
  const wreath = new T.Mesh(new T.TorusGeometry(.2, .06, 8, 20), M(0x1f6b34)); wreath.position.set(0, 1.53, .3); wreath.rotation.x = Math.PI/2; U.add(wreath); box(.12, .04, .1, M(0xc0182a), 0, 1.56, .12, U);
  // Ausleger (Knick), Stiel, Löffel – mit Hydraulikzylindern
  const BP = new T.Group(); BP.position.set(.28, .82, .55); UP.add(BP); B.boom = BP;
  const k1 = new T.Vector3(0, 1.25, .5), end = new T.Vector3(0, B.LB, 0);
  const seg = (a, b, wd, hh, m, p) => { const v = b.clone().sub(a), mesh = new T.Mesh(new T.BoxGeometry(wd, v.length(), hh), m); mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.rotation.x = Math.atan2(v.z, v.y); p.add(mesh); return mesh; };
  seg(new T.Vector3(0, -.05, 0), k1, .3, .34, yel, BP); seg(k1, end, .28, .3, yel, BP); cyl(.12, .36, steel, 0, 0, 0, BP, 'x'); cyl(.11, .34, steel, 0, end.y, 0, BP, 'x');
  const STg = new T.Group(); STg.position.copy(end); BP.add(STg); B.stick = STg;
  seg(new T.Vector3(0, -.35, .05), new T.Vector3(0, B.LS, 0), .22, .26, yel, STg); cyl(.09, .3, steel, 0, B.LS, 0, STg, 'x');
  const BK = new T.Group(); BK.position.set(0, B.LS, 0); STg.add(BK); B.bucket = BK;
  // Löffelprofil (y entlang Stiel, z quer) – Schale aus Platten, Seitenwände, Zähne
  const prof = [[0, .12], [.16, .3], [.4, .34], [.6, .22], [.7, 0], [.66, -.24]];
  for(let i = 0; i < prof.length - 1; i++) seg(new T.Vector3(0, prof[i][0], prof[i][1]), new T.Vector3(0, prof[i + 1][0], prof[i + 1][1]), .62, .035, i > 3 ? blk : yel, BK);
  const sh = new T.Shape(); sh.moveTo(prof[0][0], prof[0][1]); for(const [a, b] of prof.slice(1)) sh.lineTo(a, b); sh.lineTo(.3, -.05); sh.lineTo(0, 0); sh.closePath();
  const sgeo = new T.ShapeGeometry(sh); { const pa = sgeo.attributes.position; for(let i = 0; i < pa.count; i++){ const u = pa.getX(i), v = pa.getY(i); pa.setXYZ(i, 0, u, v); } sgeo.computeVertexNormals(); }
  for(const sx of [-.31, .31]){ const sd = new T.Mesh(sgeo, M(WHITE, { side: T.DoubleSide, roughness: .35 })); sd.position.x = sx; BK.add(sd); }
  for(let i = 0; i < 5; i++){ const tt = new T.Mesh(new T.ConeGeometry(.035, .14, 6), steel); tt.position.set(-.24 + i*.12, .655, -.3); tt.rotation.x = Math.PI + .2; BK.add(tt); }
  B.tip = new T.Object3D(); B.tip.position.set(0, .66, -.3); BK.add(B.tip);
  B.mouthC = new T.Object3D(); B.mouthC.position.set(0, .36, .02); BK.add(B.mouthC);
  B.sand = new T.Mesh(new T.SphereGeometry(.3, 16, 10), M(0xc9a066, { roughness: 1 })); B.sand.scale.set(1, .9, .35); B.sand.position.set(0, .38, .05); B.sand.visible = false; BK.add(B.sand);
  // Hydraulik: Ausleger-, Stiel- und Löffelzylinder (Rohr + Chromkolben)
  const mkCyl = () => { const a = rod(M(0x2b2f31), .06), b = rod(chrome, .035); return { a, b }; };
  B.hyd = [mkCyl(), mkCyl(), mkCyl()]; B.hyd.forEach(h => { g.add(h.a); g.add(h.b); });
  B.hydPts = [ [UP, new T.Vector3(.28, 1.25, .25), BP, new T.Vector3(0, 1.0, .05)], [BP, new T.Vector3(0, 1.3, .62), STg, new T.Vector3(0, -.32, .18)], [STg, new T.Vector3(0, .25, .2), BK, new T.Vector3(0, .02, .25)] ];
  return g;
}
function hydraulics(){ const root = B.g; root.updateMatrixWorld(true);
  B.hyd.forEach((h, i) => { const [pa, va, pb, vb] = B.hydPts[i]; const A0 = root.worldToLocal(pa.localToWorld(va.clone())), B0 = root.worldToLocal(pb.localToWorld(vb.clone()));
    const mid = A0.clone().lerp(B0, .55); link(h.a, A0, mid); link(h.b, A0.clone().lerp(B0, .3), B0); }); }
function buildTruck(i){
  const g = new T.Group(), cabM = M([GREEN, 0xb3202a, 0x2a5ea8, GREEN][i % 4], { roughness: .35, metalness: .3 }), wh = M(0xf3f6f8, { roughness: .4 }), blk = M(0x1b1e20, { roughness: .8 }), steel = M(0xa9b2b8, { metalness: .7, roughness: .35 });
  // Fahrerhaus vorne (+x = Fahrtrichtung)
  box(1.7, 2.3, 1.9, cabM, 2.75, 0, 1.75, g); box(.08, 2.0, .9, M(0x9cc6e0, { metalness: .6, roughness: .1 }), 3.61, 0, 2.15, g); box(1.75, 2.35, .12, wh, 2.75, 0, 2.72, g);
  box(.06, 1.4, .35, M(0x22272a), 3.62, 0, 1.25, g); for(const sy of [-.85, .85]){ const l = glow(0xfff2c8, .55, g); l.position.set(3.65, sy, 1.15); }
  const door = logoTex(512, 160, 'SPINDLER', null, '#fff');
  for(const sy of [-1.16, 1.16]){ const dm = new T.Mesh(new T.PlaneGeometry(1.4, .44), new T.MeshBasicMaterial({ map: door, transparent: true })); dm.position.set(2.7, sy, 1.55); dm.rotation.set(Math.PI/2, sy > 0 ? Math.PI : 0, 0); g.add(dm); }
  const wr = new T.Mesh(new T.TorusGeometry(.32, .08, 8, 22), M(0x1f6b34)); wr.position.set(3.66, 0, 1.75); wr.rotation.y = Math.PI/2; g.add(wr); box(.05, .25, .15, M(0xc0182a), 3.7, 0, 1.45, g);
  S.chains.push(...lightChain(g, [[3.62, -1.15, 2.8], [3.62, 1.15, 2.8]], 9, .14));
  box(5.6, 1.1, .3, blk, .1, 0, .75, g);   // Rahmen
  // Mulde: Boden + Wände (oben offen)
  const bed = new T.Group(); bed.position.set(-.35, 0, BED.z); g.add(bed); const bm = M(0x8a9298, { metalness: .5, roughness: .45 });
  box(BED.L, BED.W, .08, bm, 0, 0, 0, bed); box(BED.L, .07, BED.wall, bm, 0, BED.W/2, BED.wall/2, bed); box(BED.L, .07, BED.wall, bm, 0, -BED.W/2, BED.wall/2, bed);
  box(.07, BED.W, BED.wall, bm, -BED.L/2, 0, BED.wall/2, bed); box(.07, BED.W, BED.wall + .25, bm, BED.L/2, 0, (BED.wall + .25)/2, bed);
  for(let k = -1; k <= 1; k++) box(.06, .1, BED.wall, M(0x6c747a), k*1.2, BED.W/2 + .04, BED.wall/2, bed);
  const load = new T.Mesh(new T.SphereGeometry(1, 24, 12, 0, Math.PI*2, 0, Math.PI/2), M(0xc9a066, { roughness: 1 })); load.rotation.x = Math.PI/2; load.position.z = .04; load.scale.set(.001, .001, .001); bed.add(load);
  // Räder
  g.userData.wheels = []; for(const x of [2.6, -.9, -2.1]) for(const sy of [-1, 1]){ const w = cyl(.55, .42, blk, x, sy*1.0, .55, g, 'y', 22); const hub = cyl(.26, .44, steel, 0, 0, 0, null, 'y'); w.add(hub); hub.rotation.set(0, 0, 0); hub.position.set(0, 0, 0); for(let k = 0; k < 5; k++){ const a = k*Math.PI/2.5; box(.09, .46, .09, steel, Math.cos(a)*.3, 0, Math.sin(a)*.3, w); } g.userData.wheels.push(w); }
  blobShadow(7.5, 3.2, g);
  g.userData.bed = bed; g.userData.load = load; return g;
}
const PH = { n: 0 };
function pileH(x, y){ const P = PILE, s = P.size, N = P.N; const u = (x - P.x + s/2)/s*N, v = (y - P.y + s/2)/s*N; if(u < 0 || v < 0 || u >= N || v >= N) return 0;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, H = PH.h, W = N + 1; const h00 = H[j*W + i], h10 = H[j*W + i + 1], h01 = H[(j + 1)*W + i], h11 = H[(j + 1)*W + i + 1];
  return h00*(1 - fu)*(1 - fv) + h10*fu*(1 - fv) + h01*(1 - fu)*fv + h11*fu*fv; }
function pileAdd(x, y, vol, sig = .38){ const P = PILE, s = P.size, N = P.N, W = N + 1, c = s/N; const ci = Math.round((x - P.x + s/2)/c), cj = Math.round((y - P.y + s/2)/c), r = Math.ceil(sig*2.5/c);
  let wsum = 0; const idx = []; for(let j = cj - r; j <= cj + r; j++) for(let i = ci - r; i <= ci + r; i++){ if(i < 1 || j < 1 || i >= N || j >= N) continue; const dx = (i - ci)*c, dy = (j - cj)*c, w = Math.exp(-(dx*dx + dy*dy)/(2*sig*sig)); idx.push([j*W + i, w]); wsum += w; }
  if(!wsum) return 0; const k = vol/(wsum*c*c); let moved = 0; for(const [n, w] of idx){ const before = PH.h[n]; PH.h[n] = Math.max(0, Math.min(P.H*1.25, before + k*w)); moved += (PH.h[n] - before)*c*c; } PH.dirty = true; return moved; }
function buildPile(p){ const P = PILE, N = P.N, W = N + 1; PH.h = new Float32Array(W*W); PH.top = new Float32Array(W*W);
  for(let j = 0; j <= N; j++) for(let i = 0; i <= N; i++){ const x = (i/N - .5)*P.size, y = (j/N - .5)*P.size, a = Math.atan2(y, x), r = Math.hypot(x, y)/(P.R*(1 + .12*Math.sin(a*3 + 1) + .07*Math.sin(a*5)));
    const h = r < 1 ? P.H*Math.pow(1 - r*r, 1.25)*(1 + .05*Math.sin(x*3.1)*Math.cos(y*2.7)) : 0; PH.h[j*W + i] = h; PH.top[j*W + i] = h; }
  const geo = new T.PlaneGeometry(P.size, P.size, N, N); const col = new Float32Array((N + 1)*(N + 1)*3); geo.setAttribute('color', new T.BufferAttribute(col, 3));
  PH.mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); PH.mesh.position.set(P.x, P.y, 0); PH.mesh.receiveShadow = true; p.add(PH.mesh); PH.dirty = true; pileMesh(); }
function pileMesh(){ if(!PH.dirty) return; PH.dirty = false; const g = PH.mesh.geometry, pa = g.attributes.position, co = g.attributes.color, N = PILE.N, W = N + 1;
  for(let j = 0; j <= N; j++) for(let i = 0; i <= N; i++){ const n = j*W + i, vi = (N - j)*W + i;   // PlaneGeometry läuft von oben nach unten
    const h = PH.h[n]; pa.setZ(vi, h > .001 ? h : -.02); const nz = .5 + .5*Math.sin(i*1.7 + j*.9)*Math.cos(i*.6 - j*1.3), snow = h > .25 && Math.abs(h - PH.top[n]) < .03 ? Math.min(.75, (h - .25)*1.2)*(.35 + .65*nz) : 0; const dk = .82 + .18*Math.min(1, h);
    co.setXYZ(vi, (0.79*(1 - snow) + .96*snow)*dk, (0.62*(1 - snow) + .97*snow)*dk, (0.4*(1 - snow) + 1*snow)*dk); }
  pa.needsUpdate = true; co.needsUpdate = true; g.computeVertexNormals(); }
// Sandkörner (Points)
const SAND = { n: 900 };
function buildSand(p){ const g = new T.BufferGeometry(), a = new Float32Array(SAND.n*3).fill(-999); g.setAttribute('position', new T.BufferAttribute(a, 3));
  SAND.pts = new T.Points(g, new T.PointsMaterial({ color: 0xd9b276, size: .09, sizeAttenuation: true })); SAND.pts.frustumCulled = false; p.add(SAND.pts); SAND.p = []; SAND.free = []; for(let i = 0; i < SAND.n; i++) SAND.free.push(i); }
function sandEmit(pos, vel, amt){ const i = SAND.free.pop(); if(i === undefined) return false; SAND.p.push({ i, pos: pos.clone(), vel: vel.clone(), amt }); return true; }
function sandStep(dt){ const a = SAND.pts.geometry.attributes.position.array; SAND.p = SAND.p.filter(s => { s.vel.z -= 9.8*dt; s.pos.addScaledVector(s.vel, dt); let done = false;
    for(const tk of S.trucks){ const L = tk.g.worldToLocal(B.W.localToWorld(s.pos.clone())); if(Math.abs(L.x + .35) < BED.L/2 - .04 && Math.abs(L.y) < BED.W/2 - .04){ const fl = BED.z + .05 + tk.loadH(L.x + .35, L.y); if(L.z <= fl && L.z > BED.z - .3){ tk.load += s.amt; tk.got += s.amt; done = true; break; } }
      else if(Math.abs(L.x + .35) < BED.L/2 + .04 && Math.abs(L.y) < BED.W/2 + .04 && L.z < BED.z + BED.wall && L.z > BED.z){ s.vel.multiplyScalar(-.25); } }
    if(!done){ const gh = pileH(s.pos.x, s.pos.y); if(s.pos.z <= gh){ if(gh > 0.001 || Math.hypot(s.pos.x - PILE.x, s.pos.y - PILE.y) < PILE.size/2 - .3) pileAdd(s.pos.x, s.pos.y, s.amt, .3); else { S.spill += s.amt; spot(s.pos); } done = true; } }
    if(done){ a[s.i*3 + 2] = -999; SAND.free.push(s.i); return false; } a[s.i*3] = s.pos.x; a[s.i*3 + 1] = s.pos.y; a[s.i*3 + 2] = s.pos.z; return true; });
  SAND.pts.geometry.attributes.position.needsUpdate = true; }
function spot(p){ if(S.spots.length > 60){ const o = S.spots.shift(); o.parent && o.parent.remove(o); } const m = new T.Mesh(new T.CircleGeometry(.18 + Math.random()*.12, 10), new T.MeshStandardMaterial({ color: 0xc19a62, roughness: 1 })); m.position.set(p.x, p.y, .012 + Math.random()*.004); B.W.add(m); S.spots.push(m); }
function baggerInit(ctx){
  const W = new T.Group(); B.W = W; S.LV.add(W); W.visible = false;
  if(!ctx.ar) scenery(W, 17);
  // Straße für die Lkw (auch in AR – sie zeigt, wo die Lkw fahren)
  const road = canvasTex(2048, 128, (x, w, h) => { x.fillStyle = '#4a525a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9eef2'; for(let i = 0; i < w; i += 64) x.fillRect(i, 60, 34, 7); x.fillRect(0, 4, w, 5); x.fillRect(0, h - 9, w, 5); });
  road.wrapS = T.RepeatWrapping; road.repeat.x = 4; const rm = new T.Mesh(new T.PlaneGeometry(80, 3.4), new T.MeshStandardMaterial({ map: road, roughness: .9, transparent: !!ctx.ar, opacity: ctx.ar ? .82 : 1 })); rm.position.set(0, ROAD_Y, .006); rm.receiveShadow = true; W.add(rm); B.road = rm;
  buildPile(W); buildSand(W);
  B.g = buildExcavator(); W.add(B.g); blobShadow(3.4, 3.6, B.g);
  S.trucks = []; S.spots = [];
}
function truckSpawn(i){ const g = buildTruck(i); B.W.add(g); const tk = { g, x: -34, load: 0, got: 0, i, done: false, honk: false,
    loadH(x, y){ const r = Math.hypot(x/(BED.L*.46), y/(BED.W*.46)); return Math.max(0, (this.load/BED.cap)*.95*(1 - r*r)); } };
  g.position.set(tk.x, ROAD_Y, 0); S.trucks.push(tk); return tk; }
function baggerStart(ctx){
  B.sw = 0; B.a1 = .55; B.a2 = -2.0; B.a3 = -1.7; B.fill = 0; B.x = 0; B.y = 0; B.hd = 0; B.v = 0; B.w = 0; S.drive = false; S.cabA = null; S.arK = 0; S.spill = 0; S.kg = 0; S.full = 0; S.bumps = 0; S.nTr = 6; S.spawned = 0; S.t = 0; S.next = 0; S.score = 0;
  for(const tk of S.trucks) tk.g.parent && tk.g.parent.remove(tk.g); S.trucks = []; for(const s of S.spots) s.parent && s.parent.remove(s); S.spots = [];
  const W = PILE.N + 1; for(let n = 0; n < W*W; n++) PH.h[n] = PH.top[n]; PH.dirty = true; pileMesh();
  for(const s of SAND.p){ SAND.pts.geometry.attributes.position.array[s.i*3 + 2] = -999; SAND.free.push(s.i); } SAND.p = [];
  S.outside = false; driveLabel(); camLabel();
  baggerPose(); if(ctx.ar) baggerCabAR(true);
  ctx.hint('Du sitzt im Bagger! Linker Knüppel: Stiel vor/zurück und Schwenken. Rechter Knüppel: zurückziehen = Ausleger hoch, nach vorn = runter; seitlich Löffel ankippen. Unter „🎮 Hebel“ kannst du alles umbelegen. Mit „Fahren“ (oben links) fährst du auf den Ketten. Links liegt der Sandberg – gleich rollen die Lkw ganz langsam von links vorbei. Löffel füllen, rüberschwenken und in die Mulde kippen – Mulde randvoll gibt Bonus!', 10000);
}
function baggerPose(){ B.g.position.set(B.x, B.y, 0); B.g.rotation.z = B.hd; B.UP.rotation.z = B.sw; B.boom.rotation.x = B.a1; B.stick.rotation.x = B.a2; B.bucket.rotation.x = B.a3; B.levers[0].rotation.set(Math.PI/2 - K.ly*.35, K.lx*.35, 0); B.levers[1].rotation.set(Math.PI/2 - K.ry*.35, K.rx*.35, 0); B.g.updateMatrixWorld(true); hydraulics(); }
const wpos = (o) => B.W.worldToLocal(o.getWorldPosition(new T.Vector3()));
function tipBlocked(){ const tp = wpos(B.tip), bp = wpos(B.bucket), mc = wpos(B.mouthC);
  for(const q of [tp, bp, mc]) if(q.z < -.04) return 'boden';
  // Nicht in den eigenen Unterwagen/Führerhaus
  const own = B.g.worldToLocal(B.W.localToWorld(tp.clone())); if(Math.abs(own.x) < 1.25 && Math.abs(own.y) < 1.5 && own.z < 1.0) return 'self';
  for(const tk of S.trucks){ for(const q of [tp, mc]){ const L = tk.g.worldToLocal(B.W.localToWorld(q.clone())); const bx = L.x + .35;
      if(Math.abs(L.x - 2.75) < 1.0 && Math.abs(L.y) < 1.25 && L.z < 2.8) return tk;   // Fahrerhaus
      if(Math.abs(bx) < BED.L/2 + .05 && Math.abs(L.y) < BED.W/2 + .05 && L.z < BED.z + BED.wall - .05){ const inside = Math.abs(bx) < BED.L/2 - .04 && Math.abs(L.y) < BED.W/2 - .04; if(!inside || L.z < BED.z + .06 + tk.loadH(bx, L.y)*.5) return tk; } } }
  return null; }
function baggerUpdate(dt){
  const prev = [B.sw, B.a1, B.a2, B.a3], tip0 = wpos(B.tip), hit0 = tipBlocked();
  const inSand = tip0.z < pileH(tip0.x, tip0.y) - .05, rs = inSand ? .55 : 1;   // im Sand geht's schwerer
  if(S.drive) baggerDrive(dt); else { B.v *= Math.pow(.02, dt); B.w *= Math.pow(.02, dt); B.sw += -ex(K.lx)*.75*dt*(inSand ? .35 : 1); B.a2 = Math.max(-2.65, Math.min(-.5, B.a2 - ex(K.ly)*.8*dt*rs)); } B.a1 = Math.max(-.55, Math.min(1.08, B.a1 + ex(K.ry)*.55*dt*rs));   // wie im echten Bagger: Hebel nach hinten = Ausleger hoch
  B.a3 = Math.max(-2.45, Math.min(.85, B.a3 + ex(K.rx)*1.3*dt*rs));
  baggerPose();
  // Boden drückt zurück: Löffel gleitet am Boden entlang statt hängen zu bleiben (Ausleger hebt sich von selbst ein wenig)
  const lowZ = () => Math.min(wpos(B.tip).z, wpos(B.bucket).z, wpos(B.mouthC).z); for(let i = 0; i < 16 && lowZ() < -.01 && B.a1 < 1.08; i++){ B.a1 += .01; baggerPose(); }
  const hit = tipBlocked();
  if(hit && hit !== hit0){ [B.sw, B.a1, B.a2, B.a3] = prev; baggerPose(); if(hit !== 'boden' && hit !== 'self' && S.t - (S.bumpT || -9) > .8){ S.bumpT = S.t; S.bumps++; C.sfx.noise(.25, .4, 200); C.sfx.tone(90, .2, 'square', .12); C.toast('Klonk! Vorsicht, Lkw!', 900); hit.g.userData.shake = .4; } }
  const tip = wpos(B.tip), mv = tip.distanceTo(tip0)/Math.max(dt, 1e-4);
  // Mundrichtung des Löffels: nach oben = hält, nach unten = schüttet
  const mz = new T.Vector3(0, -.3, -.95).applyQuaternion(B.bucket.getWorldQuaternion(new T.Quaternion())).applyQuaternion(B.W.getWorldQuaternion(new T.Quaternion()).invert()).normalize().z;
  // Graben: Zähne im Sandberg und Bewegung
  const gh = pileH(tip.x, tip.y), mh = pileH(...(() => { const m = wpos(B.mouthC); return [m.x, m.y]; })());
  if(B.fill < 1 && tip.z < gh - .02 && mz > -.8){ const take = Math.min(.6, gh - tip.z)*Math.min(2, mv)*.7*dt, got = -pileAdd(tip.x, tip.y, -Math.min(take, (1 - B.fill)*CAP), .3);
    if(got > 0){ B.fill = Math.min(1, B.fill + got/CAP); if(S.t - (S.digT || 0) > .18){ S.digT = S.t; C.sfx.noise(.18, .12, 600); } } }
  // Ausschütten
  if(B.fill > 0 && mz < .15){ const rate = (.15 - mz)*1.5*dt, out = Math.min(B.fill, rate); B.fill -= out; const mc = wpos(B.mouthC), vel = tip.clone().sub(tip0).divideScalar(Math.max(dt, 1e-4)).multiplyScalar(.6);
    const n = Math.max(1, Math.round(out*CAP/.0006)); for(let i = 0; i < n; i++) sandEmit(mc.clone().add(new T.Vector3((Math.random() - .5)*.5, (Math.random() - .5)*.3, (Math.random() - .5)*.2)), vel.clone().add(new T.Vector3((Math.random() - .5)*.4, (Math.random() - .5)*.4, -Math.random()*.5)), out*CAP/n);
    if(S.t - (S.pourT || 0) > .12){ S.pourT = S.t; C.sfx.noise(.2, .07*Math.min(1, out*40 + .3), 1200); } }
  B.sand.visible = B.fill > .03; B.sand.scale.set(.4 + .6*B.fill, .4 + .55*B.fill, .1 + .35*B.fill); B.sand.position.z = .05 + .08*B.fill;
  document.querySelector('#fillBar div').style.width = (B.fill*100) + '%';
  sandStep(dt); pileMesh();
  // Lkw-Kolonne: schnell heran, langsam am Bagger vorbei, dann wieder schneller
  S.next -= dt; if(S.spawned < S.nTr && S.next <= 0){ truckSpawn(S.spawned); S.spawned++; S.next = 38 - S.spawned*1.5; }
  const obs = [wpos(B.tip), wpos(B.mouthC), wpos(B.bucket), ...[[-1.1, 1.6], [1.1, 1.6], [-1.1, -1.5], [1.1, -1.5]].map(([x, y]) => B.W.worldToLocal(B.g.localToWorld(new T.Vector3(x, y, .5))))];
  for(const tk of S.trucks){ if(tk.done) continue; const slow = .2 + tk.i*.02; let v = tk.x < -9 ? 3.2 : tk.x < -6.5 ? 3.2 - (tk.x + 9)/2.5*(3.2 - slow) : tk.x < 6 ? slow : Math.min(4, slow + (tk.x - 6)*.6);
    // Löffel steht vor dem Lkw → Fahrer bremst und hupt
    const stop = obs.some(q => { const L = tk.g.worldToLocal(B.W.localToWorld(q.clone())); return L.x > 3.5 && L.x < 3.5 + Math.max(1.2, v*1.2) && Math.abs(L.y) < 1.35 && L.z < 3.0; });
    const ahead = S.trucks.find(o => o !== tk && !o.done && o.x > tk.x && o.x - tk.x < 9.5); if(ahead) v = Math.min(v, Math.max(0, (ahead.vv || 0) - (9.5 - (ahead.x - tk.x))*.5));
    tk.vv = tk.vv == null ? v : tk.vv; tk.vv += ((stop ? 0 : v) - tk.vv)*(1 - Math.exp(-dt*(stop ? 6 : 1.5))); v = tk.vv; if(stop && !tk.stopT){ tk.stopT = 1; horn(); C.toast('Lkw muss bremsen!', 900); } if(!stop) tk.stopT = 0;
    tk.x += v*dt; tk.g.position.x = tk.x; const sh = tk.g.userData.shake || 0; tk.g.userData.shake = Math.max(0, sh - dt); tk.g.position.y = ROAD_Y + Math.sin(S.t*60)*sh*.05;
    tk.g.userData.wheels.forEach(w => w.rotation.y += v*dt/.55);
    const ld = tk.g.userData.load, f = Math.min(1.25, tk.load/BED.cap); ld.scale.set(BED.L*.46*Math.max(.001, Math.sqrt(f)), BED.W*.46*Math.max(.001, Math.sqrt(f)), Math.max(.001, f*.95));
    if(!tk.honk && tk.x > -10){ tk.honk = true; horn(); }
    if(tk.x > -2.5 && tk.x < 4 && !tk.said){ tk.said = true; C.toast(`🚚 Lkw ${tk.i + 1} ist da!`, 900); }
    if(tk.x > 7 && !tk.scored){ tk.scored = true; const kg = Math.round(Math.min(tk.load, BED.cap*1.15)*1600/10)*10; S.kg += kg; let bonus = 0; if(tk.load >= BED.cap*.9){ bonus = 800; S.full++; C.sfx.win(); C.toast('Voll beladen! +800', 1300); } else if(kg > 0) { C.sfx.catch(); C.toast(`+${kg} kg`, 900); } else C.toast('Leer weitergefahren …', 900);
      S.score += kg + bonus; hud(); }
    if(tk.x > 34){ tk.done = true; tk.g.visible = false; } }
  hud();
  if(S.spawned >= S.nTr && S.trucks.every(t => t.done)) finish();
}
function horn(){ const s = C.sfx; s.tone(330, .45, 'square', .05); s.tone(415, .45, 'square', .04); s.tone(330, .3, 'square', .05, .55); s.tone(415, .3, 'square', .04, .55); }
// Kamera: im Führerhaus (Augenpunkt, schwenkt mit dem Oberwagen) – Blick mit Wischen umsehen; oder Außenansicht
function baggerCam(dt){ const cam = C.camera, W = B.W; if(!cam) return; const L = S.look || (S.look = { yaw: 0, pitch: 0 });
  if(!S.drag){ L.yaw *= Math.pow(.25, dt); L.pitch *= Math.pow(.25, dt); }
  let E, D;
  if(!S.outside){ E = B.UP.localToWorld(new T.Vector3(-.6, .15, .75 + 1.18)); E = W.worldToLocal(E); const yaw = B.hd + B.sw - .1 + L.yaw, pt = -.32 + L.pitch; D = new T.Vector3(-Math.sin(yaw)*Math.cos(pt), Math.cos(yaw)*Math.cos(pt), Math.sin(pt)); cam.fov = 78; }
  else { const yaw = B.hd + B.sw + 1.9 + L.yaw; E = new T.Vector3(B.x + Math.sin(yaw)*8, B.y - Math.cos(yaw)*8, 4.2 + L.pitch*4); const tg = wpos(B.stick).lerp(new T.Vector3(B.x, B.y, 1), .45); D = tg.sub(E).normalize(); cam.fov = 60; }
  cam.position.copy(W.localToWorld(E.clone())); cam.up.set(0, 1, 0); cam.lookAt(W.localToWorld(E.clone().add(D))); cam.near = .004; cam.updateProjectionMatrix(); }
// AR: Führerhaus genau dort, wo das Handy ist; Tisch = Boden; Maßstab aus der Augenhöhe des Handys über dem Tisch (Kartengröße egal).
// Im Führerhaus bleibt die Kabine am Handy: fährt der Bagger, zieht die Baustelle an dir vorbei; schwenkt er, drehst du dich mit.
// „Außenansicht“ lässt die Baustelle stehen – dann fährt der Bagger sichtbar durch den Raum.
function baggerCabAR(enter){ const W = B.W, Z = new T.Vector3(0, 0, 1);
  if(enter || !S.cabA){ if(C.level) C.level(S.LV); C.root.updateMatrixWorld(true); const cam = S.LV.worldToLocal(C.camera.getWorldPosition(new T.Vector3()));
    const f = new T.Vector3(0, 0, -1).applyQuaternion(C.camera.getWorldQuaternion(new T.Quaternion())).applyQuaternion(S.LV.getWorldQuaternion(new T.Quaternion()).invert());
    let hx = f.x, hy = f.y; const l = Math.hypot(hx, hy); if(l < .2){ hx = 0; hy = 1; } else { hx /= l; hy /= l; }
    if(!S.arK) S.arK = Math.max(.3, cam.z || 3)/2.55;
    S.cabA = { x: cam.x, y: cam.y, phi: Math.atan2(hy, hx) - Math.PI/2 - (B.hd + B.sw), hd0: B.hd }; }
  const k = S.arK, phi = S.cabA.phi - (B.hd - S.cabA.hd0); B.g.updateMatrixWorld(true); const E = wpos(B.eye); E.z = 0;
  W.scale.setScalar(k); W.rotation.set(0, 0, phi); W.position.set(S.cabA.x, S.cabA.y, 0).sub(E.multiplyScalar(k).applyAxisAngle(Z, phi)); W.updateMatrixWorld(true); }
// Fahren auf Ketten: linker Knüppel vor/zurück = fahren, links/rechts = auf der Stelle drehen. Lkw, Sandberg und Hofrand halten auf.
function baggerDrive(dt){ const tv = -ex(K.ly)*1.4, tw = -ex(K.lx)*.7; B.v += (tv - B.v)*(1 - Math.exp(-dt*2.5)); B.w += (tw - B.w)*(1 - Math.exp(-dt*3));
  const o = { x: B.x, y: B.y, hd: B.hd }; B.hd += B.w*dt; B.x += -Math.sin(B.hd)*B.v*dt; B.y += Math.cos(B.hd)*B.v*dt;
  const R = rect(B.x - Math.sin(B.hd)*.05, B.y + Math.cos(B.hd)*.05, 1.1, 1.6, B.hd); let hit = Math.hypot(B.x, B.y) > 26 ? 'rand' : null;
  if(!hit) for(const tk of S.trucks){ if(!tk.done && overlap(R, rect(tk.x + .3, ROAD_Y, 3.95, 1.3, 0))){ hit = tk; break; } }
  if(!hit){ for(const [u, v] of [[0, 0], [-.9, 1.3], [.9, 1.3], [-.9, -1.3], [.9, -1.3], [0, 1.4], [0, -1.4]]){ const c = Math.cos(B.hd), sn = Math.sin(B.hd); if(pileH(B.x + c*u - sn*v, B.y + sn*u + c*v) > .45){ hit = 'sand'; break; } } }
  if(hit){ Object.assign(B, o); B.v *= -.2; if(S.t - (S.bumpT || -9) > .8){ S.bumpT = S.t; C.sfx.noise(.2, .25, 220); C.toast(hit === 'sand' ? 'Zu steil – erst abgraben!' : hit === 'rand' ? 'Baustelle zu Ende' : 'Vorsicht, Lkw!', 900); } }
  // Kettenglieder laufen mit (Drehen: Ketten gegenläufig)
  const vl = B.v - B.w*.86, vr = B.v + B.w*.86; B.trk[0] += vl*dt; B.trk[1] += vr*dt;
  for(const p of B.plates || []){ const off = ((p.b - B.trk[p.s]) % 2.42 + 2.42 + 1.21) % 2.42 - 1.21; p.m.position.y = off; } }
// =====================================================================
//                          TELESKOPLADER (RC)
// =====================================================================
const TL = { x: 0, y: -3, h: 0, v: 0, steer: 0, boom: -.1, ext: 0 };
const PAL = { L: 3.36, W: 2.24, base: .31, H: 1.55, sx: 2.8, sz: 2.05 };   // groß (Spielmaßstab), Gabel passt zwischen die Klötze, Geschenke obendrauf
const GOAL = { x: 8, y: 10, W: 4.4, L: 4.4 };
const YARD = { x: 17, y0: -13, y1: 19 }, FORK = { L: 2.7, lat: .462 };   // Gabeln mittig in den beiden Palettenöffnungen (.165*sx)
const STEER = [ { id: 'allrad', name: 'Allrad' }, { id: 'hund', name: 'Hundegang' }, { id: 'vorne', name: 'Vorderrad' }, { id: 'hinten', name: 'Hinterrad' } ];
function buildLoader(){
  const g = new T.Group(), body = M(YELLOW, { roughness: .35, metalness: .15 }), blk = M(0x1b1e20, { roughness: .8 }), steel = M(0xa6aeb4, { metalness: .8, roughness: .3 }), boomM = M(0xe7ecef, { roughness: .4, metalness: .2 });
  box(1.3, 2.9, .36, body, 0, -.75, .74, g); box(1.1, 1.5, .26, body, 0, 1.45, .5, g);   // Rahmen vorne abgesenkt: freie Sicht auf die Gabel
  box(.95, 2.0, .55, body, .62, -1.1, 1.25, g); box(.85, .05, .3, M(0x2b2f31), .62, -2.12, 1.28, g); box(1.5, .25, .26, blk, 0, 2.2, .45, g); box(1.5, .3, .35, blk, 0, -2.2, .78, g);
  for(const sx of [-1, 1]) for(const y of [1.45, -1.45]){ const fe = new T.Mesh(new T.CylinderGeometry(.72, .72, .56, 20, 1, true, -Math.PI/2, Math.PI), M(YELLOW, { side: T.DoubleSide })); fe.rotation.z = Math.PI/2; fe.position.set(sx*1.02, y, .62); g.add(fe); } S.chains.push(...lightChain(g, [[-.95, 2.3, 1.0], [.95, 2.3, 1.0]], 8, .12));
  // Kabine links
  const cab = new T.Group(); cab.position.set(-.52, -.15, 1.05); g.add(cab); const fr = M(0x15191b);
  for(const [x, y] of [[-.42, .85], [.42, .85], [-.42, -.8], [.42, -.8]]) box(.06, .06, 1.55, fr, x, y, .78, cab);
  box(.96, 1.78, .08, body, 0, .02, 1.58, cab); const gl = new T.MeshStandardMaterial({ color: 0x9ccbe0, transparent: true, opacity: .25, roughness: .05, metalness: .4, side: T.DoubleSide, depthWrite: false });
  for(const [px, py, rw, rot] of [[0, .86, .84, 0], [-.43, 0, 1.6, 1], [.43, 0, 1.6, 1], [0, -.81, .84, 0]]){ const m = new T.Mesh(new T.PlaneGeometry(rw, 1.4), gl); m.position.set(px, py, .8); m.rotation.set(Math.PI/2, rot ? Math.PI/2 : 0, 0); cab.add(m); }
  box(.4, .4, .5, M(0x2f3437), 0, -.3, .3, cab); const dr = new T.Group(); cab.add(dr); dr.position.set(0, -.2, .55);
  const head = new T.Mesh(new T.SphereGeometry(.13, 12, 10), M(0xf0c9a0)); head.position.z = .5; dr.add(head); const hat = new T.Mesh(new T.ConeGeometry(.14, .3, 12), M(0xc0182a)); hat.rotation.x = Math.PI/2; hat.position.z = .7; dr.add(hat);
  const pom = new T.Mesh(new T.SphereGeometry(.05, 8, 6), M(0xffffff)); pom.position.set(0, -.05, .85); dr.add(pom); box(.36, .25, .45, M(GREEN), 0, 0, .2, dr);   // Fahrer mit Nikolausmütze
  const bc = glow(0xffa020, .35, cab); bc.position.set(0, 0, 1.7); TL.beacon = bc;   // Rundumleuchte
  // Räder (allradgelenkt)
  TL.wheels = []; for(const y of [1.45, -1.45]) for(const sx of [-1, 1]){ const piv = new T.Group(); piv.position.set(sx*1.02, y, .62); g.add(piv); const w = cyl(.62, .5, blk, 0, 0, 0, piv, 'x', 24);
    for(let i = 0; i < 10; i++){ const a = i*Math.PI/5, lug = box(.12, .54, .1, M(0x2a2d30), Math.cos(a)*.6, 0, Math.sin(a)*.6, w); lug.rotation.y = -a; }
    cyl(.3, .52, steel, 0, 0, 0, w, 'y'); TL.wheels.push({ piv, w, front: y > 0 }); }
  // Teleskoparm: Drehpunkt hinten oben, Außenrohr + ausfahrbares Innenrohr, Gabelträger mit Niveauausgleich
  const BP = new T.Group(); BP.position.set(.12, -1.75, 1.75); g.add(BP); TL.boomG = BP;
  const outer = box(.42, 3.4, .42, body, 0, 1.6, 0, BP); box(.44, 3.0, .06, boomM, 0, 1.75, .23, BP);
  const inner = new T.Group(); BP.add(inner); TL.inner = inner; box(.32, 4.6, .32, boomM, 0, 1.85, 0, inner);
  const head2 = new T.Group(); head2.position.set(0, 4.15, 0); inner.add(head2); TL.head = head2;
  const car = new T.Group(); head2.add(car); TL.carr = car;
  const cm = M(0x2b2f31); box(2.3, .1, .12, cm, -.3, .25, -.1, car); box(2.3, .1, .1, cm, -.3, .25, -.62, car); box(.08, .1, .62, cm, -1.43, .25, -.36, car); box(.08, .1, .62, cm, .83, .25, -.36, car); box(.5, .1, .14, cm, -.3, .2, .02, car);
  for(let i = -4; i <= 4; i++) box(.05, .06, .55, cm, -.3 + i*.27, .26, -.36, car);   // Gitter am Gabelträger
  TL.forks = new T.Group(); TL.forks.position.set(-.3, .3, -.98); car.add(TL.forks); TL.forkM = M(0x24282b, { metalness: .4, roughness: .45, emissive: 0x000000 });
  TL.tines = []; for(const sd of [-1, 1]){ const tg = new T.Group(); tg.position.x = sd*FORK.lat; TL.forks.add(tg); TL.tines.push(tg); box(.24, FORK.L, .1, TL.forkM, 0, FORK.L/2, 0, tg); box(.24, .1, .55, TL.forkM, 0, 0, .27, tg);
    const tip = new T.Mesh(new T.ConeGeometry(.08, .16, 4), TL.forkM); tip.rotation.x = -Math.PI/2; tip.position.set(0, FORK.L + .05, 0); tg.add(tip); }
  // Hubzylinder
  TL.cyl = { a: rod(M(0x2b2f31), .09), b: rod(M(0xe8eef2, { metalness: 1, roughness: .15 }), .05) }; g.add(TL.cyl.a); g.add(TL.cyl.b);
  const lt = logoTex(512, 128, 'SPINDLER', null, '#1b1e20'); for(const sx of [1, -1]){ const lg = new T.Mesh(new T.PlaneGeometry(1.5, .38), new T.MeshBasicMaterial({ map: lt, transparent: true })); lg.rotation.set(Math.PI/2, sx*Math.PI/2, 0); lg.position.set(sx*.66, .3, .85); g.add(lg); }
  blobShadow(3.4, 6.2, g);
  return g;
}
function buildPallet(i){ const G = new T.Group(), g = new T.Group(); g.scale.set(PAL.sx, PAL.sx, PAL.sz); G.add(g); const wood = M(0xc8a06a, { roughness: .9 }), dk = M(0x9b7646, { roughness: .9 });
  for(let k = -2; k <= 2; k++) box(.14, 1.2, .022, wood, k*.165, 0, .14 - .011, g); for(const y of [-.53, 0, .53]) for(const x of [-.33, 0, .33]) box(.14, .14, .08, dk, x, y, .06, g);
  for(const x of [-.33, 0, .33]) box(.14, 1.2, .022, wood, x, 0, .011, g);   // Bodenbretter längs unter den Klotzreihen – Gabeln laufen dazwischen
  const cols = [0xc0182a, 0x237435, 0xd4a23a, 0x2a5ea8, 0xf4f4f4, 0x8a2be2], rib = M(0xf3d08b, { metalness: .5, roughness: .3 });
  const parts = [[0, -.3, .78, .55, .42], [0, .3, .7, .5, .5], [-.15, 0, .4, .35, .2]];
  parts.forEach(([x, y, w, d, h], n) => { const c = cols[(i*3 + n) % cols.length]; const b = box(w, d, h, M(c, { roughness: .6 }), x, y, .14 + h/2 + (n === 2 ? .42 : 0), g); if(n === 2 && i % 2) b.visible = false;
    box(w + .01, .06, h + .01, rib, x, y, b.position.z, g).visible = b.visible; box(.06, d + .01, h + .01, rib, x, y, b.position.z, g).visible = b.visible; });
  return G; }
function loaderInit(ctx){
  const W = new T.Group(); TL.W = W; S.LV.add(W); W.visible = false;
  if(!ctx.ar) scenery(W, 27);
  // Hofmarkierungen + Ziel „Weihnachtsturm“
  const gz = canvasTex(256, 200, (x, w, h) => { x.strokeStyle = '#ffd34d'; x.lineWidth = 14; x.setLineDash([26, 14]); x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = 'rgba(255,211,77,.18)'; x.fillRect(10, 10, w - 20, h - 20); });
  const z = new T.Mesh(new T.PlaneGeometry(GOAL.W, GOAL.L), new T.MeshBasicMaterial({ map: gz, transparent: true, depthWrite: false })); z.position.set(GOAL.x, GOAL.y, .015); W.add(z); TL.goalM = z;
  TL.goalStar = glow(0xffe28a, 1.8, W); TL.goalStar.position.set(GOAL.x, GOAL.y, 2.4);
  const lab = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#ffd34d'; x.font = 'bold 64px Georgia'; x.textAlign = 'center'; x.fillText('Weihnachtsturm', w/2, 84); });
  const lm = new T.Mesh(new T.PlaneGeometry(3.6, .9), new T.MeshBasicMaterial({ map: lab, transparent: true, depthWrite: false })); lm.position.set(GOAL.x, GOAL.y + 1.8, .02); W.add(lm);
  if(ctx.ar){ const yard = canvasTex(256, 256, (x, w, h) => { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 6; x.setLineDash([18, 12]); x.strokeRect(6, 6, w - 12, h - 12); });
    const ym = new T.Mesh(new T.PlaneGeometry(YARD.x*2, YARD.y1 - YARD.y0), new T.MeshBasicMaterial({ map: yard, transparent: true, depthWrite: false })); ym.position.set(0, (YARD.y0 + YARD.y1)/2, .008); W.add(ym); }
  TL.g = buildLoader(); W.add(TL.g); TL.pals = [];
  for(let i = 0; i < 6; i++){ const g = buildPallet(i); W.add(g); TL.pals.push({ g, x: 0, y: 0, z: 0, h: 0, i }); }
}
const PAL_START = [[-10, -3, .2], [-9, 7, 1.4], [-1.5, 14, .1], [9, -8, 1.57], [13, 1, .5], [-12, -10, -.3]];
function loaderStart(ctx){
  Object.assign(TL, { x: 0, y: -4, h: 0, v: 0, steer: 0, boom: -.05, ext: 0, carry: null, spread: FORK.lat, shift: 0 }); tinePose();
  TL.pals.forEach((p, i) => { const [x, y, h] = PAL_START[i]; Object.assign(p, { x, y, z: 0, h, fall: 0, onGoal: false }); p.g.visible = true; p.g.rotation.set(0, 0, h); p.g.position.set(x, y, 0); });
  S.t = 0; S.limit = 300; S.score = 0; S.drops = 0; S.best = 0; S.towerN = 0;
  labels('↕ Fahren · ↔ Lenken', '↕ Arm heben · ↔ Teleskop'); FK.spread = FK.shift = 0; S.lcam = 0; S.chase = null; S.lk = null; camLabel(); steerLabel();
  if(ctx.ar) loaderPlace(); loaderPose();
  ctx.hint('Teleskoplader: Gabel runter, bis sie grün leuchtet, gerade in die Palette fahren, anheben – und aufs goldene Feld „Weihnachtsturm“ stapeln. Oben links wechselst du die Lenkung (Allrad, Hundegang, vorne, hinten), oben in der Mitte die Ansicht.', 11000);
}
function forkFrame(){ TL.g.updateMatrixWorld(true); const a = TL.W.worldToLocal(TL.tines[0].getWorldPosition(new T.Vector3())), b = TL.W.worldToLocal(TL.tines[1].getWorldPosition(new T.Vector3()));
  const F = a.clone().add(b).multiplyScalar(.5), d = new T.Vector3(-Math.sin(TL.h), Math.cos(TL.h), 0), e = b.clone().sub(a).setZ(0), lat = e.length()/2; e.normalize(); return { F, d, e, lat }; }
function tinePose(){ TL.tines[0].position.x = TL.shift - TL.spread; TL.tines[1].position.x = TL.shift + TL.spread; }
function loaderPose(){ const g = TL.g; g.position.set(TL.x, TL.y, 0); g.rotation.z = TL.h; TL.boomG.rotation.x = TL.boom; TL.inner.position.y = TL.ext; TL.carr.rotation.x = -TL.boom;
  TL.wheels.forEach(w => { w.piv.rotation.z = w.front ? (TL.df || 0) : (TL.dr || 0); });
  g.updateMatrixWorld(true); const A0 = g.worldToLocal(TL.boomG.localToWorld(new T.Vector3(0, 0, 0))).add(new T.Vector3(0, 1.3, -.95)), B0 = g.worldToLocal(TL.boomG.localToWorld(new T.Vector3(0, 1.4, -.2)));
  const m = A0.clone().lerp(B0, .55); link(TL.cyl.a, A0, m); link(TL.cyl.b, A0.clone().lerp(B0, .35), B0);
  if(TL.carry){ const { F, d } = forkFrame(); const p = TL.carry; p.x = F.x + d.x*(.6 + p.off); p.y = F.y + d.y*(.6 + p.off); p.z = F.z + p.dz; p.h = TL.h + p.dh; } }
// 2D-Rechtecke (Mittelpunkt, Halbmaße, Winkel) – Überlappung (SAT) und Flächenanteil (Raster)
function rect(x, y, hw, hl, a){ return { x, y, hw, hl, a }; }
function corners(r){ const c = Math.cos(r.a), s = Math.sin(r.a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [r.x + c*u*r.hw - s*v*r.hl, r.y + s*u*r.hw + c*v*r.hl]); }
function overlap(A, Bq){ const ca = corners(A), cb = corners(Bq); for(const r of [A, Bq]){ const c = Math.cos(r.a), s = Math.sin(r.a); for(const ax of [[c, s], [-s, c]]){ const pa = ca.map(p => p[0]*ax[0] + p[1]*ax[1]), pb = cb.map(p => p[0]*ax[0] + p[1]*ax[1]); if(Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false; } } return true; }
function inRect(r, x, y){ const c = Math.cos(-r.a), s = Math.sin(-r.a), dx = x - r.x, dy = y - r.y; return Math.abs(c*dx - s*dy) <= r.hw && Math.abs(s*dx + c*dy) <= r.hl; }
function frac(A, Bq){ let n = 0, k = 0; for(let i = 0; i < 7; i++) for(let j = 0; j < 7; j++){ const u = (i/6*2 - 1)*A.hw*.95, v = (j/6*2 - 1)*A.hl*.95, c = Math.cos(A.a), s = Math.sin(A.a); n++; if(inRect(Bq, A.x + c*u - s*v, A.y + s*u + c*v)) k++; } return k/n; }
const palRect = p => rect(p.x, p.y, PAL.W/2, PAL.L/2, p.h);
const SLOT = [-.04, .3], OPEN = [.2, .72];   // Zinkenmitte quer zur Palettenmitte: zwischen Mittelklotz und Außenklotz   // Einfahröffnung über Palettenunterkante
function loaderBodyRect(x, y, h){ const c = -Math.sin(h), s = Math.cos(h); return rect(x + c*.05, y + s*.05, 1.3, 2.35, h); }
function supportUnder(p, skip){ let top = 0, sup = null; const R = palRect(p); for(const q of TL.pals){ if(q === p || q === skip || q.fall || q === TL.carry) continue; if(overlap(R, palRect(q)) && q.z + PAL.H > top){ top = q.z + PAL.H; sup = q; } } return { top, sup }; }
// Berührungen: Strafwert (0 = frei) + Art; Gabel in der Einfahrtöffnung = „engage“ (erlaubt)
function contacts(){ let pen = 0, kind = null, engage = null, ready = null; const hits = [];
  if(Math.abs(TL.x) > YARD.x || TL.y < YARD.y0 || TL.y > YARD.y1){ pen += 20; kind = 'rand'; }
  const BR = loaderBodyRect(TL.x, TL.y, TL.h); for(const p of TL.pals){ if(p === TL.carry || p.fall) continue; if(overlap(BR, palRect(p))){ pen += 10; kind = kind || 'pal'; hits.push(p); } }
  const { F, d, e, lat: fl } = forkFrame(), fz = F.z;
  for(const p of TL.pals){ if(p === TL.carry || p.fall) continue; const R = palRect(p); let n = 0; for(let k = 0; k <= 8; k++){ const s = k/8*FORK.L; for(const sd of [-1, 1]){ if(inRect(R, F.x + d.x*s + e.x*sd*fl, F.y + d.y*s + e.y*sd*fl)) n++; } }
    const ax = Math.abs(Math.cos(TL.h - p.h)), inSlot = fz > p.z + SLOT[0] && fz < p.z + SLOT[1], ok = sd => { const q = Math.abs((F.x + e.x*sd*fl - p.x)*e.x + (F.y + e.y*sd*fl - p.y)*e.y); return q > OPEN[0] && q < OPEN[1]; }, offs = [-1, 1].map(sd => (F.x + e.x*sd*fl - p.x)*e.x + (F.y + e.y*sd*fl - p.y)*e.y), aligned = ax > .955 && offs[0]*offs[1] < 0 && ok(-1) && ok(1);
    if(!n){ const dist = (p.x - F.x)*d.x + (p.y - F.y)*d.y; if(aligned && inSlot && dist > 0 && dist < 4.5) ready = p; continue; }
    if(fz > p.z + PAL.H + .02 || fz < p.z - .1) continue;
    if(aligned && inSlot){ engage = p; continue; }
    pen += n; kind = kind || (inSlot && ax > .955 ? 'klotz' : 'gabel'); hits.push(p); }
  if(TL.carry){ const R = palRect(TL.carry); for(const q of TL.pals){ if(q === TL.carry || q.fall) continue; if(overlap(R, palRect(q)) && TL.carry.z < q.z + PAL.H - .08 && TL.carry.z + PAL.H > q.z + .05){ pen += 10; kind = kind || 'stapel'; } } }
  return { pen, kind, engage, ready, F, d, hits }; }
function loaderUpdate(dt){
  const old = { x: TL.x, y: TL.y, h: TL.h, boom: TL.boom, ext: TL.ext }, c0 = contacts();
  // Fahren: Gas auf linkem Knüppel, Allradlenkung (enger Wendekreis)
  const tv = -ex(K.ly)*3.2; TL.v += (tv - TL.v)*(1 - Math.exp(-dt*(Math.abs(tv) > Math.abs(TL.v) ? 1.8 : 3.5)));
  TL.steer += (ex(K.lx) - TL.steer)*(1 - Math.exp(-dt*5)); const wb = 2.9, dl = -TL.steer*.55, mode = STEER[S.steer || 0].id;
  // Radwinkel je Lenkart (positiv = nach links): Allrad = vorne/hinten gegenläufig, Hundegang = gleichläufig (schräg fahren), vorne bzw. hinten allein
  TL.df = mode === 'hinten' ? 0 : dl; TL.dr = mode === 'allrad' ? -dl : mode === 'hund' ? dl : mode === 'hinten' ? -dl : 0;
  // Stufe 1: Fahren (Einspurmodell: Schwimmwinkel b, Gierrate w)
  const tf = Math.tan(TL.df), tr = Math.tan(TL.dr), bta = Math.atan((tf + tr)/2), w = TL.v*Math.cos(bta)*(tf - tr)/wb;
  TL.h += w*dt; TL.x += -Math.sin(TL.h + bta)*TL.v*dt; TL.y += Math.cos(TL.h + bta)*TL.v*dt;
  TL.wheels.forEach(w => w.w.rotation.x += TL.v*dt/.62);
  loaderPose(); let c1 = contacts(), hitKind = null;
  if(c1.pen > 0 && c1.pen >= c0.pen && !c1.kind?.startsWith('rand') && pushPals(c1.hits, TL.x - old.x, TL.y - old.y)){ TL.v *= Math.pow(.25, dt); loaderPose(); c1 = contacts(); if(S.t - (S.pushT || -9) > .35){ S.pushT = S.t; C.sfx.noise(.25, .08, 260); } }
  if(c1.pen > 0 && c1.pen >= c0.pen){ TL.x = old.x; TL.y = old.y; TL.h = old.h; TL.v *= -.15; loaderPose(); if(!c0.pen) hitKind = c1.kind; c1 = contacts(); }
  // Stufe 2: Arm heben/senken, Teleskop
  TL.boom = Math.max(-.3, Math.min(1.15, TL.boom + ex(K.ry)*.42*dt)); TL.ext = Math.max(0, Math.min(3.6, TL.ext + ex(K.rx)*.9*dt));
  loaderPose();
  if(forkFrame().F.z < .015){ TL.boom = Math.max(TL.boom, old.boom); TL.ext = old.ext; loaderPose(); if(forkFrame().F.z < .015){ TL.boom = old.boom; loaderPose(); } }
  const c2 = contacts(); if(c2.pen > c1.pen){ TL.boom = old.boom; TL.ext = old.ext; loaderPose(); if(!c1.pen) hitKind = hitKind || c2.kind; }
  // Gabel: Zinkenabstand (nicht mit Last) und Seitenschub
  if(FK.spread || FK.shift){ const os = TL.spread, oh = TL.shift, cA = contacts();
    if(!TL.carry) TL.spread = Math.max(.3, Math.min(1.0, TL.spread + FK.spread*.35*dt)); TL.shift = Math.max(-.35, Math.min(.35, TL.shift + FK.shift*.35*dt)); tinePose(); loaderPose();
    const cB = contacts(); if(cB.pen > cA.pen){ TL.spread = os; TL.shift = oh; tinePose(); loaderPose(); } else if(S.t - (S.fkT || -9) > .12){ S.fkT = S.t; C.sfx.tone(320, .06, 'sine', .03); } }
  if(hitKind && S.t - (S.bumpT || -9) > .7){ S.bumpT = S.t; C.sfx.noise(.2, .3, 250); C.sfx.tone(80, .18, 'square', .1);
    C.toast(hitKind === 'klotz' ? 'Zinken treffen die Klötze – Gabelabstand/Seitenschub anpassen!' : hitKind === 'gabel' ? 'Gabel auf Höhe der Palette!' : hitKind === 'rand' ? 'Hof zu Ende' : hitKind === 'stapel' ? 'Vorsicht, Stapel!' : 'Rums!', 900); }
  const { F, d, engage, ready } = contacts(); const fz = F.z;
  // Gabel leuchtet grün, wenn sie auf Höhe einer Palette steht und gerade darauf zeigt; rot bei falscher Höhe
  TL.forkM.emissive.setHex(engage || ready ? 0x1fa53a : hitKind === 'gabel' ? 0x8a1010 : TL.carry ? 0x6a5a10 : 0x000000);
  // Aufnehmen: Gabel tief genug drin und anheben
  if(!TL.carry && engage){ const dist = (engage.x - F.x)*d.x + (engage.y - F.y)*d.y; if(dist > PAL.L/2 - .15 && dist < FORK.L + .05 && K.ry > .05){ TL.carry = engage; engage.off = dist - .6; engage.dh = engage.h - TL.h; engage.dz = engage.z - fz; engage.lifted = false; C.sfx.tone(180, .15, 'triangle', .12); C.sfx.noise(.15, .12, 500); C.toast('Palette drauf!', 700); } }
  // Absetzen: getragene Palette sitzt auf Boden/Stapel auf
  if(TL.carry){ const p = TL.carry, sup = supportUnder(p); if(p.z > sup.top + .04) p.lifted = true; if(p.lifted && p.z <= sup.top + .003){ p.z = sup.top; TL.carry = null; p.base = sup.sup; settle(p, sup); } }
  // Paletten zeichnen + umfallende
  for(const p of TL.pals){ if(p.fall){ p.fall += dt; const k = Math.min(1, p.fall/1.1); p.g.rotation.set(0, 0, 0); p.g.rotateZ(p.h); p.g.rotateY(p.fs*k*k*1.55); p.g.position.set(p.x + p.fx*k, p.y + p.fy*k, Math.max(0, p.z*(1 - k*k)) + Math.sin(k*1.55)*.4);
      if(p.fall > 1.1){ p.fall = 0; p.x += p.fx; p.y += p.fy; p.z = 0; p.g.rotation.set(0, 0, p.h); C.sfx.noise(.35, .35, 200); } continue; }
    p.g.rotation.set(0, 0, p.h); p.g.position.set(p.x, p.y, p.z); }
  tower(); TL.beacon.material.opacity = .4 + .6*Math.max(0, Math.sin(S.t*9)); TL.goalStar.scale.setScalar(1 + .15*Math.sin(S.t*4));
  // Rückfahrwarner
  if(TL.v < -.15 && (S.t % .7) < dt) C.sfx.tone(1150, .22, 'sine', .05);
  hudL();
  if(S.t >= S.limit || S.towerN >= 6) finish();
}
// Paletten schieben: Bodenpalette (samt allem, was darauf steht) in Fahrtrichtung wegdrücken, solange nichts im Weg ist
function stackOf(p){ const out = [p]; for(let i = 0; i < out.length; i++){ const b = out[i]; for(const q of TL.pals){ if(out.includes(q) || q.fall || q === TL.carry) continue; if(q.z > b.z + .1 && Math.abs(q.z - (b.z + PAL.H)) < .05 && overlap(palRect(q), palRect(b))) out.push(q); } } return out; }
function pushPals(hits, dx, dy){ const l = Math.hypot(dx, dy); if(!hits.length || l < 1e-5) return false; const ux = dx/l, uy = dy/l;
  const base = [...new Set(hits)]; if(base.some(p => p.z > .01)) return false;
  const mv = [...new Set(base.flatMap(stackOf))], save = mv.map(p => [p.x, p.y]);
  const undo = () => mv.forEach((p, i) => { p.x = save[i][0]; p.y = save[i][1]; });
  const blocked = () => { const BR = loaderBodyRect(TL.x, TL.y, TL.h); return base.some(p => overlap(BR, palRect(p))) || forkIn(base); };
  for(const p of mv){ p.x += dx; p.y += dy; }
  for(let k = 0; k < 14 && blocked(); k++) for(const p of mv){ p.x += ux*.04; p.y += uy*.04; }
  if(blocked()) { undo(); return false; }
  for(const p of mv){ const R = palRect(p); if(Math.abs(p.x) > YARD.x + 1 || p.y < YARD.y0 - 1 || p.y > YARD.y1 + 1) { undo(); return false; }
    for(const q of TL.pals){ if(mv.includes(q) || q.fall || q === TL.carry) continue; if(overlap(R, palRect(q)) && q.z < p.z + PAL.H - .05 && q.z + PAL.H > p.z + .05){ undo(); return false; } } }
  return true; }
function forkIn(ps){ const { F, d, e, lat: fl } = forkFrame(); for(const p of ps){ if(F.z > p.z + PAL.H + .02 || F.z < p.z - .1) continue; const R = palRect(p); for(let k = 0; k <= 8; k++){ const s = k/8*FORK.L; for(const sd of [-1, 1]) if(inRect(R, F.x + d.x*s + e.x*sd*fl, F.y + d.y*s + e.y*sd*fl)) return true; } } return false; }
function settle(p, sup){ C.sfx.tone(120, .12, 'triangle', .14); C.sfx.noise(.12, .15, 400);
  if(sup.sup){ const f = frac(palRect(p), palRect(sup.sup)); if(f < .55){ // kippt herunter
      const dx = p.x - sup.sup.x, dy = p.y - sup.sup.y, l = Math.hypot(dx, dy) || 1; p.fx = dx/l*1.8; p.fy = dy/l*1.8; p.fs = Math.sign(dx*Math.cos(p.h) + dy*Math.sin(p.h)) || 1; p.fall = .001; S.drops++; C.toast('Umgekippt! 💥', 1100); return; } } }
function tower(){ // Turm = Kette von Paletten ab dem Zielfeld
  const G = rect(GOAL.x, GOAL.y, GOAL.W/2, GOAL.L/2, 0); let n = 0, cur = null;
  const ground = TL.pals.filter(p => !p.fall && p !== TL.carry && p.z < .01 && frac(palRect(p), G) > .5);
  if(ground.length){ cur = ground[0]; n = 1; let go = true; while(go){ go = false; for(const q of TL.pals){ if(q.fall || q === TL.carry || q === cur) continue; if(Math.abs(q.z - (cur.z + PAL.H)) < .02 && frac(palRect(q), palRect(cur)) >= .55){ cur = q; n++; go = true; break; } } } }
  if(n > (S.towerN || 0) && S.t > .5){ C.sfx.catch(); if(n >= 2) C.toast(`Turm: ${n} Paletten! 🎄`, 1100); }
  S.towerN = n; S.best = Math.max(S.best, n); }
function hudL(){ const left = Math.max(0, S.limit - S.t); C.hud(`🎁 Turm <b>${S.towerN || 0}</b>/6`, `⏱ <b>${Math.floor(left/60)}:${String(Math.floor(left % 60)).padStart(2, '0')}</b>`); }
const LCAMS = ['Mitfahren', 'Führerhaus', 'Pilot'];
function loaderCam(dt){ const cam = C.camera, W = TL.W; if(!cam) return; let E, tgt; const { F, d } = forkFrame();
  const fk = new T.Vector3(F.x + d.x*FORK.L*.7, F.y + d.y*FORK.L*.7, F.z), m = S.lcam || 0, f = 1 - Math.pow(.02, dt);
  if(m === 0){ const hh = TL.h - .4 + (S.camYaw || 0), back = new T.Vector3(Math.sin(hh)*5.5, -Math.cos(hh)*5.5, 8.5 + F.z*.5); E = new T.Vector3(TL.x, TL.y, 0).add(back); S.chase = S.chase ? S.chase.lerp(E, f) : E.clone(); E = S.chase; tgt = fk.clone().lerp(new T.Vector3(TL.x, TL.y, 1), .1); cam.fov = 62; }
  else if(m === 1){ TL.g.updateMatrixWorld(true); E = W.worldToLocal(TL.g.localToWorld(new T.Vector3(-.55, .62, 2.25))); tgt = fk; cam.fov = 76; }
  else { E = new T.Vector3(0, YARD.y0 - 4, 4.5); const P = fk.clone().lerp(new T.Vector3(TL.x, TL.y, 1.2), .4); S.lk = S.lk ? S.lk.lerp(P, 1 - Math.pow(.01, dt)) : P.clone(); tgt = S.lk; const dd = E.distanceTo(tgt); cam.fov = Math.max(26, Math.min(58, 70 - dd*2.2)); }
  cam.position.copy(W.localToWorld(E.clone())); cam.up.set(0, 1, 0); cam.lookAt(W.localToWorld(tgt.clone())); cam.near = .004; cam.updateProjectionMatrix(); }
// AR: Hof vor dir auf Tischhöhe, Lader in RC-Größe (~1:8, gut 50 cm), du stehst am Hofrand
function loaderPlace(){ if(C.level) C.level(S.LV); C.root.updateMatrixWorld(true); const W = TL.W, cam = S.LV.worldToLocal(C.camera.getWorldPosition(new T.Vector3()));
  let vx = -cam.x, vy = -cam.y; const l = Math.hypot(vx, vy); if(l < .4){ const f = new T.Vector3(0, 0, -1).applyQuaternion(C.camera.getWorldQuaternion(new T.Quaternion())).applyQuaternion(S.LV.getWorldQuaternion(new T.Quaternion()).invert()); vx = f.x; vy = f.y; const m = Math.hypot(vx, vy) || 1; vx /= m; vy /= m; if(Math.hypot(f.x, f.y) < .2){ vx = 0; vy = 1; } } else { vx /= l; vy /= l; }
  const k = .115*C.upm(S.LV), th = Math.atan2(vy, vx) - Math.PI/2, PIL = new T.Vector3(0, YARD.y0 - 2.5, 0);   // RC-Maßstab ≈ 1:8,7 – Lader gut 50 cm, unabhängig von der Kartengröße
  W.scale.setScalar(k); W.rotation.set(0, 0, th); W.position.set(cam.x, cam.y, 0).sub(PIL.multiplyScalar(k).applyAxisAngle(new T.Vector3(0, 0, 1), th)); W.updateMatrixWorld(true); S.arK = k; }
// =====================================================================
//                            Gemeinsames
// =====================================================================
let eng = null;
function engine(){ const AC = C.sfx.audio(); if(!eng){ const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), hy = AC.createOscillator(), hg = AC.createGain(), hf = AC.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination);
    hy.type = 'sawtooth'; hf.type = 'bandpass'; hf.Q.value = 6; hf.frequency.value = 900; hg.gain.value = 0; hy.connect(hf); hf.connect(hg); hg.connect(AC.destination); o.start(); o2.start(); hy.start(); eng = { o, o2, g, hy, hg }; }
  const on = C.running && ['bagger', 'lader', 'winter'].includes(S.game), a = Math.min(1, Math.abs(K.lx) + Math.abs(K.ly) + Math.abs(K.rx) + Math.abs(K.ry)), t = AC.currentTime;
  eng.o.frequency.setTargetAtTime(38 + a*22 + (S.game === 'lader' ? Math.abs(TL.v)*8 : S.game === 'winter' ? Math.abs(SP && window.__SP ? window.__SP.WD.v || 0 : 0)*8 : Math.abs(B.v)*14 + Math.abs(B.w)*8), t, .2); eng.o2.frequency.setTargetAtTime(19 + a*11, t, .2); eng.g.gain.setTargetAtTime(on ? .05 + a*.035 : 0, t, .2);
  eng.hy.frequency.setTargetAtTime(180 + a*120, t, .1); eng.hg.gain.setTargetAtTime(on ? Math.max(0, Math.abs(K.rx) + Math.abs(K.ry) + (S.game === 'bagger' ? Math.abs(K.lx) + Math.abs(K.ly) : 0) - .1)*.012 : 0, t, .15); }
function blink(t){ for(const g of S.chains){ const k = g.userData.k || 0; g.material.opacity = .45 + .55*Math.max(0, Math.sin(t*3 + k*1.7)); } }
function hud(){ C.hud(`🚚 <b>${Math.min(S.spawned, S.nTr)}</b>/${S.nTr}`, `<b>${S.kg.toLocaleString('de-DE')}</b> kg`); }
function finish(){ if(!C.running) return; ui(false); C.sfx.win();
  if(S.game === 'bagger'){ const pts = S.score - S.bumps*150; const b = C.best('bagger', Math.max(0, pts));
    C.end('🚜🎄', 'Feierabend, Baggerprofi!', `<b>${S.kg.toLocaleString('de-DE')} kg</b> Sand verladen · ${S.full} Lkw randvoll${S.bumps ? ` · ${S.bumps}× Lkw touchiert` : ''}<br>Punkte: <b>${Math.max(0, pts)}</b> · Bestleistung: <b>${b}</b><br><br>Danke für ein starkes Jahr – frohe Weihnachten vom ganzen Spindler-Team! 🌻`); }
  else { const pts = (S.best || 0)*1000 + (S.towerN >= 6 ? Math.round(Math.max(0, S.limit - S.t)*10) : 0) - S.drops*200; const b = C.best('lader', Math.max(0, pts));
    C.end('🏗️🎁', S.towerN >= 6 ? 'Turm fertig!' : 'Zeit um!', `Weihnachtsturm: <b>${S.best || 0}</b> Paletten hoch${S.drops ? ` · ${S.drops}× umgekippt` : ''}<br>Punkte: <b>${Math.max(0, pts)}</b> · Bestleistung: <b>${b}</b><br><br>Stapeln können wir – feiern auch! Frohe Weihnachten vom Spindler-Team! 🌻`); } }
const game = {
  async init(ctx){ C = ctx; T = ctx.THREE; await logoReady; window.__S = S; window.__K = K; window.__RAW = RAW; window.__FK = FK; window.__ff = forkFrame; window.__remap = remap; window.__B = B; window.__TL = TL; window.__PH = PH; window.__pileH = pileH; window.__contacts = contacts; S.chains = [];
    const LV = new T.Group(); S.LV = LV; ctx.root.add(LV);
    baggerInit(ctx); loaderInit(ctx); S.fogOut = ctx.scene.fog;
    SP = setupSpiele({ T, C, S, K, M, box, cyl, rod, glow, canvasTex, logoTex, lightChain, blobShadow, scenery, ex, labels, ui, B, TL }); SP.init(ctx);
    try{ const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'); const pm = new T.PMREMGenerator(ctx.renderer); ctx.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; if('environmentIntensity' in ctx.scene) ctx.scene.environmentIntensity = .55; }catch(e){ console.warn(e); }
    if(!ctx.ar){ ctx.scene.background = new T.Color(0x0e1d36); ctx.camera.far = 400; ctx.camera.updateProjectionMatrix(); const sun = new T.DirectionalLight(0xbfd6ff, .7); sun.position.set(-3, 4, 6); ctx.root.add(sun); }
    // Vorschau im Menü: Bagger von außen
    S.game = 'bagger'; B.W.visible = true; S.outside = true; S.LV.scale.setScalar(ctx.ar ? 1 : .12); B.W.scale.setScalar(ctx.ar ? .09 : 1); baggerPose();
    if(!ctx.ar) ctx.root.children.forEach(c => { if(c.isMesh && c.material && c.material.map && Math.abs(c.position.z + .001) < 1e-6) c.visible = false; }); },
  idle(dt, t){ blink(t); if(!C.ar && S.game){ S.look = { yaw: Math.sin(t*.15)*.6, pitch: 0 }; S.outside = true; S.drag = true; if(S.game === 'bagger') baggerCam(dt); else loaderCam(dt); S.drag = false; } engine(); },
  start(mode, ctx){ S.game = mode; B.W.visible = mode === 'bagger'; TL.W.visible = mode === 'lader'; S.look = { yaw: 0, pitch: 0 };
    if(SP.has(mode)){ for(const W of SP.all()) W.visible = false; if(!ctx.ar) S.LV.scale.setScalar(.12); S.t = 0; for(const a of AX) RAW[a] = 0; remap(); SP.start(mode, ctx); ui(true); return; }
    for(const W of SP.all()) W.visible = false; ctx.scene.fog = S.fogOut; ctx.root.children.forEach(o => { if(o.isPoints) o.visible = true; });
    if(!ctx.ar){ S.LV.scale.setScalar(.12); B.W.scale.setScalar(1); TL.W.scale.setScalar(1); B.W.position.set(0, 0, 0); TL.W.position.set(0, 0, 0); B.W.rotation.set(0, 0, 0); TL.W.rotation.set(0, 0, 0); }
    if(mode === 'bagger') baggerStart(ctx); else loaderStart(ctx); ui(true); },
  update(dt, t, ctx){ S.t += dt; blink(t);
    if(SP.has(S.game)){ SP.update(S.game, dt, t, ctx); if(ctx.ar && ctx.level) ctx.level(S.LV, dt); engine(); return; }
    if(S.game === 'bagger'){ baggerUpdate(dt); if(!ctx.ar) baggerCam(dt); else if(!S.outside) baggerCabAR(false); }
    else { loaderUpdate(dt); if(!ctx.ar) loaderCam(dt); }
    if(ctx.ar && ctx.level) ctx.level(S.LV, dt); engine(); },
  // Umsehen im Führerhaus: mit dem Finger wischen (ohne Kamera)
  down(p){ if(SP.has(S.game)) return SP.down(S.game, p); S.drag = { x: p.cx, y: p.cy, yaw: (S.look || {}).yaw || 0, pitch: (S.look || {}).pitch || 0 }; },
  move(p){ if(SP.has(S.game)) return SP.move(S.game, p); if(!S.drag || !S.drag.x && S.drag.x !== 0) return; S.look = { yaw: S.drag.yaw - (p.cx - S.drag.x)*.006, pitch: Math.max(-.7, Math.min(.6, S.drag.pitch + (p.cy - S.drag.y)*.004)) }; },
  up(p){ if(SP.has(S.game)) return SP.up(S.game, p); S.drag = null; },
  lost(ctx){ if(!ctx.running) return false; if(ctx.gyroHold && ctx.gyroHold()){ ctx.hint(S.game === 'bagger' ? '🚜 Dreh dich mit dem Handy – du sitzt mitten im Bagger' : S.game === 'lader' ? '🏗️ Raum-Modus: der Hof bleibt, wo er ist' : '🎄 Raum-Modus: alles bleibt, wo es ist', 2500); return true; } return false; },
  pose(m, ctx){ return ctx.gyroPose ? ctx.gyroPose(m) : false; },
  found(ctx){ ctx.gyroM0 = null; }
};
window.__G = game;
const cfg = { id: 'spindler', title: 'Weihnachts-Spindlerei', sub: 'Frohe Weihnachten vom Spindler-Team! Neun Spiele rund um unseren Alltag: Theke, Werkstatt, Mietpark, Bagger, Lader, Mähroboter, Winterdienst und Christbaum fällen.', emoji: '🚜🎄🌻',
  accent: '#f3d08b', button: '#237435', bg: '#0b1a14', sky: '#0e1d36', ovA: 'rgba(20,70,40,.93)', ovB: 'rgba(5,14,10,.97)', v: 1, karte: 'karte.jpg?v=2', lay: true, freeAnchor: true, snow: true,
  melody: [[392, 1], [523, .75], [523, .25], [523, 1.5], [587, .5], [659, .75], [659, .25], [659, 1.5], [659, .5], [587, .5], [659, .5], [698, 1], [494, 1], [587, 1], [523, 1], [0, 2]],
  modes: [ { id: 'bagger', icon: '🚜', name: 'Bagger-Profi', desc: 'Du sitzt im Führerhaus: Sand vom Berg graben und die vorbeifahrenden Lkw beladen – 6 Lkw, jeder will voll werden.' },
           { id: 'lader', icon: '🏗️', name: 'Teleskoplader – Weihnachtsturm', desc: 'Ferngesteuert wie ein RC-Modell: Geschenk-Paletten aufnehmen und auf dem goldenen Feld so hoch wie möglich stapeln.' },
           { id: 'laden', icon: '🕛', name: 'Samstag, 11:55 Uhr', desc: 'Theke und Werkstatt gleichzeitig: nervige Kunden bedienen, ihre Geräte reparieren und bis 12 Uhr zurückgeben.' },
           { id: 'theke', icon: '🧾', name: 'Nervige Kunden', desc: '„Natürlich habe ich getankt!“ – antworte freundlich, kompetent … oder frech. Kostet aber Sterne.' },
           { id: 'werk', icon: '🔧', name: 'Meisterwerkstatt', desc: 'Fehler finden, Teile tauschen, Kette richtig herum drauf – und Probestart!' },
           { id: 'miet', icon: '🔍', name: 'Mietpark-Rückgabe', desc: '„Der war schon so!“ – finde alle Schäden an Bagger, Lader und Mäher.' },
           { id: 'maeh', icon: '🤖', name: 'Mähroboter-Chaos', desc: 'Rasen mähen, Igel und Blumen verschonen, rechtzeitig zur Ladestation.' },
           { id: 'fall', icon: '🌲', name: 'Fallkerb', desc: 'Christbäume fällen – die Spitze muss genau auf dem Anhänger landen.' },
           { id: 'winter', icon: '❄️', name: 'Winterdienst', desc: 'Den Hof räumen, bevor um 7 Uhr die ersten Kunden kommen.' } ],
  game };
const ctx = startFamily(cfg);
new MutationObserver(() => { const open = ['menu', 'res'].some(id => document.getElementById(id).style.display === 'flex'); if(open) ui(false); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style'] });
