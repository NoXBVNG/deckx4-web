// Mesa de prueba: dos platos que suenan de verdad y el REMIX. La mesa es un dibujo propio, con los mandos donde están en una FLX4.
(() => {
const $ = s => document.querySelector(s), caja = $('#demo'); if (!caja) return;
const en = () => document.documentElement.lang === 'en', lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const BT = 60 / 126, N = 64, D = N * BT, CUES = [0, 16, 32, 48], TINTES = ['#4DA3FF', '#3DDC84', '#FFC23D', '#FF3B4E'];
const NA = '#FD7504', HU = '#F3E9D8', quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- sonido ----------
const bajados = []; let espera = false;
const baja = i => bajados[i] ??= fetch(`demo${i}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { bajados[i] = null; throw e; });
if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(() => [1, 2].forEach(i => baja(i).catch(() => {})), 800));
let ac, sal, paso, agudo, ruido, eco, listo;
const P = [0, 1].map(() => ({ on: false, p0: 0, t0: 0, buf: null, src: null, vol: 1, empuje: 0, gira: 0 })); let xf = .5, rx = 0, hecho = new Set();
const ahora = d => { const k = P[d]; return ((k.on ? k.p0 + (ac.currentTime - k.t0) : k.p0) % D + D) % D; };
function abre() {
  if (listo) { ac.resume(); return listo; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); sal = ac.createGain(); sal.gain.value = .85;
  paso = ac.createBiquadFilter(); paso.type = 'highpass'; paso.frequency.value = 10; paso.Q.value = .9;
  const comp = ac.createDynamicsCompressor(); paso.connect(sal); sal.connect(comp); comp.connect(ac.destination);
  eco = ac.createGain(); eco.gain.value = 0; const del = ac.createDelay(1), fb = ac.createGain(); del.delayTime.value = BT * .75; fb.gain.value = .55; paso.connect(eco); eco.connect(del); del.connect(fb); fb.connect(del); del.connect(sal);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; agudo = ac.createBiquadFilter(); agudo.type = 'bandpass'; agudo.Q.value = 1.2; agudo.frequency.value = 400; ruido = ac.createGain(); ruido.gain.value = 0; ns.connect(agudo); agudo.connect(ruido); ruido.connect(sal); ns.start();
  for (const k of P) { k.g = ac.createGain(); k.an = ac.createAnalyser(); k.an.fftSize = 1024; k.g.connect(k.an); k.an.connect(paso); }
  mezcla(); ac.resume();
  espera = true; pinta();
  return listo = Promise.all([1, 2].map(async i => { P[i - 1].buf = await ac.decodeAudioData((await baja(i)).slice(0)); })).then(() => { espera = false; fallo = false; pinta(); });
}
const mezcla = () => { if (ac) P.forEach((k, d) => k.g.gain.setTargetAtTime(k.vol * Math.min(1, 2 * (d ? xf : 1 - xf)) * .8, ac.currentTime, .012)); };
function para(d) { const k = P[d]; if (!k.on) return; k.p0 = ahora(d); k.on = false; k.src.onended = null; k.src.stop(); }
function suena(d, pos) {
  const k = P[d]; if (k.on) { k.src.stop(); } const s = ac.createBufferSource(); s.buffer = k.buf; s.loop = true; s.loopStart = 4 * BT; s.loopEnd = 4 * BT + D; s.connect(k.g);
  k.p0 = (pos % D + D) % D; k.t0 = ac.currentTime; s.start(0, 4 * BT + k.p0); k.src = s; k.on = true;
}
const fase = d => { const o = P[1 - d]; return o.on ? ahora(1 - d) % BT : 0; };                         // entra siempre a ritmo con el otro
async function play(d) { await abre(); if (P[d].on) para(d); else { const p = P[d].p0; suena(d, Math.floor(p / BT + 1e-3) * BT + (P[1 - d].on ? fase(d) : p % BT)); } logro('play' + d); }
async function cue(d) { await abre(); para(d); P[d].p0 = 0; }
async function salta(d, i) { await abre(); const f = P[1 - d].on ? fase(d) : P[d].on ? ahora(d) % BT : 0; suena(d, CUES[i] * BT + f); logro('pad'); }
function remix(v, suelta) {
  rx = v; if (!ac) return; const t = ac.currentTime;
  if (suelta) { const antes = suelta > .45; paso.frequency.cancelScheduledValues(t); paso.frequency.setTargetAtTime(10, t, .008); ruido.gain.setTargetAtTime(0, t, .03); eco.gain.setTargetAtTime(0, t, .05);
    if (antes) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(32, t + .9); g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(g); g.connect(sal); o.start(); o.stop(t + 1.2); fogonazo = 1; if (P[0].on || P[1].on) logro('remix'); } return; }
  paso.frequency.setTargetAtTime(20 * 130 ** v, t, .02); agudo.frequency.setTargetAtTime(400 * 18 ** v, t, .02); ruido.gain.setTargetAtTime(.16 * v ** 1.6, t, .02); eco.gain.setTargetAtTime(.5 * v, t, .02);
}

// ---------- mesa ----------
const plato = (d, x) => `<g transform="translate(${x} 0)" class="plato p${d}">
 <g class="jog" data-m="jog" data-d="${d}" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><circle cx="200" cy="178" r="146" fill="#0d0c0a"/><circle cx="200" cy="178" r="134" fill="#2b2420" stroke="#57493e" stroke-width="3"/><g class="gira"><circle cx="200" cy="178" r="104" fill="none" stroke="#3b322b" stroke-width="2"/><circle cx="200" cy="178" r="78" fill="none" stroke="#3b322b" stroke-width="2"/><path d="M200 50v52" stroke="${NA}" stroke-width="9" stroke-linecap="round"/></g><circle cx="200" cy="178" r="42" fill="#15110e"/></g>
 <g fill="#4a3d34"><circle cx="34" cy="44" r="15"/><circle cx="34" cy="90" r="15"/><rect x="18" y="300" width="50" height="24" rx="6"/>${[0, 1, 2, 3].map(i => `<rect x="${118 + i * 79}" y="352" width="70" height="20" rx="6"/>`).join('')}</g>
 <path d="M398 62v220" stroke="#0d0c0a" stroke-width="14" stroke-linecap="round"/><rect x="378" y="160" width="40" height="24" rx="5" fill="#8a7a6b"/>
 <g class="b" data-m="cue" data-d="${d}" tabindex="0" role="button"><circle cx="58" cy="428" r="42" fill="#15110e"/><circle class="luz" cx="58" cy="428" r="37" fill="none" stroke-width="6"/><text x="58" y="436">CUE</text></g>
 <g class="b" data-m="play" data-d="${d}" tabindex="0" role="button"><circle cx="58" cy="536" r="42" fill="#15110e"/><circle class="luz" cx="58" cy="536" r="37" fill="none" stroke-width="6"/><path d="M42 522v28l18 -14zM66 522v28M76 522v28" fill="${HU}" stroke="${HU}" stroke-width="5" stroke-linejoin="round"/></g>
 ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<g ${i < 4 ? `class="b pad" data-m="pad" data-i="${i}" data-d="${d}" tabindex="0" role="button"` : 'class="apagado"'}><rect x="${118 + i % 4 * 79}" y="${388 + (i >> 2) * 98}" width="70" height="88" rx="9" fill="${i < 4 ? TINTES[i] : '#4a3d34'}"/></g>`).join('')}</g>`;
const mando = (x, y, a = 0) => `<g transform="rotate(${a} ${x} ${y})"><circle cx="${x}" cy="${y}" r="21" fill="#0d0c0a" stroke="#6b5a4c" stroke-width="2"/><path d="M${x} ${y}v-15" stroke="${HU}" stroke-width="5" stroke-linecap="round"/></g>`;
const centro = `<g><rect x="444" y="18" width="232" height="584" rx="16" fill="#1a1512"/>${[500, 620].map(x => [58, 112, 166, 220, 276].map(y => mando(x, y)).join('')).join('')}${mando(560, 74)}<g fill="#4a3d34"><circle cx="560" cy="142" r="13"/><circle cx="560" cy="188" r="13"/><rect x="486" y="308" width="28" height="18" rx="5"/><rect x="606" y="308" width="28" height="18" rx="5"/></g>
 ${[0, 1].map(d => `<path d="M${500 + d * 120} 352v134" stroke="#0d0c0a" stroke-width="12" stroke-linecap="round"/><g class="vu" data-d="${d}">${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${d ? 578 : 532}" y="${470 - i * 20}" width="10" height="14" rx="2"/>`).join('')}</g><g class="b fader" data-m="vol" data-d="${d}" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100"><rect x="${466 + d * 120}" y="336" width="68" height="166" fill="transparent"/><g class="cap"><rect x="${476 + d * 120}" y="339" width="48" height="26" rx="6" fill="${HU}"/><path d="M${480 + d * 120} 352h40" stroke="#1e1712" stroke-width="3"/></g></g>`).join('')}
 <path d="M486 556h148" stroke="#0d0c0a" stroke-width="12" stroke-linecap="round"/><g class="b fader" id="xf" data-m="xf" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100"><rect x="452" y="522" width="216" height="70" fill="transparent"/><g class="cap"><rect x="547" y="532" width="26" height="48" rx="6" fill="${HU}"/><path d="M560 536v40" stroke="#1e1712" stroke-width="3"/></g></g></g>`;
caja.innerHTML = `<p class="guia" role="status" aria-live="polite"></p><div class="tableta"><canvas width="1200" height="560" role="img"></canvas><button type="button" class="rmx">REMIX</button><div class="rueda" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" hidden></div></div>
<div class="lado"><button type="button" data-l="0" aria-pressed="true"></button><button type="button" data-l="1" aria-pressed="false"></button></div>
<svg class="mesa" viewBox="0 0 1120 620" role="group"><defs><linearGradient id="gm" x2="0" y2="1"><stop stop-color="#38302a"/><stop offset="1" stop-color="#1b1613"/></linearGradient></defs><rect width="1120" height="620" rx="26" fill="url(#gm)"/><path d="M26 2h1068" stroke="#6b5a4c" stroke-width="3"/>${plato(0, 0)}${centro}${plato(1, 680)}</svg>
<label class="xm"><span></span><input type="range" min="0" max="100" value="50"></label>`;
const mesa = caja.querySelector('.mesa'), cv = caja.querySelector('canvas'), c = cv.getContext('2d'), rmx = caja.querySelector('.rmx'), rueda = caja.querySelector('.rueda'), guia = caja.querySelector('.guia'), xm = caja.querySelector('.xm input');
const foto = new Image(); let vista = 'mezcla', fogonazo = 0, lado = 0;

// ---------- guía: un paso cada vez ----------
const PASOS = [['play0', 'Pulsa PLAY en el plato 1.', 'Press PLAY on deck 1.', '.p0 [data-m=play]'], ['play1', 'Ahora PLAY en el plato 2. Entra a ritmo solo.', 'Now PLAY on deck 2. It drops in on beat.', '.p1 [data-m=play]'], ['xf', 'Mueve el crossfader para pasar a la otra canción.', 'Move the crossfader over to the other track.', '#xf'], ['pad', 'Toca un pad de color y salta a otra parte.', 'Hit a coloured pad to jump to another part.', '.pad'], ['remix', 'Abre REMIX, gira la rueda y suelta.', 'Open REMIX, turn the wheel and let go.', null]];
function logro(x) { if (hecho.has(x)) return; hecho.add(x); pinta(); }
let fallo = false;
function pinta() {
  const p = PASOS.find(x => !hecho.has(x[0])), i = en() ? 2 : 1; mesa.querySelectorAll('.toca').forEach(e => e.classList.remove('toca')); rmx.classList.toggle('toca', p?.[0] === 'remix' && vista === 'mezcla'); rueda.classList.toggle('toca', p?.[0] === 'remix');
  if (p?.[3]) mesa.querySelector(p[3]).classList.add('toca');
  caja.querySelectorAll('.lado button').forEach((b, d) => { b.textContent = (en() ? 'Deck ' : 'Plato ') + (d + 1); b.classList.toggle('toca', !!p && p[0] === 'play' + d && lado !== d); });
  guia.textContent = fallo ? (en() ? 'The sound could not load. Reload the page.' : 'No se ha podido cargar el sonido. Recarga la página.') : espera ? (en() ? 'Loading the music…' : 'Cargando la música…') : p ? p[i] : en() ? 'You’re mixing. Now imagine it with your own music.' : 'Ya estás mezclando. Ahora imagínalo con tu música.';
  caja.querySelector('.xm span').textContent = 'Crossfader'; rmx.textContent = vista === 'mezcla' ? 'REMIX' : en() ? 'BACK' : 'VOLVER';
  const n = { play: ['Play, plato ', 'Play, deck '], cue: ['Volver al principio, plato ', 'Back to start, deck '], pad: ['Saltar, plato ', 'Jump, deck '], jog: ['Rueda del plato ', 'Jog wheel, deck '], vol: ['Volumen del plato ', 'Volume, deck '], xf: ['Crossfader', 'Crossfader'] };
  mesa.querySelectorAll('[data-m]').forEach(e => e.setAttribute('aria-label', n[e.dataset.m][i - 1] + (e.dataset.d ? +e.dataset.d + 1 : '') + (e.dataset.i ? `, pad ${+e.dataset.i + 1}` : '')));
  rueda.setAttribute('aria-label', en() ? 'REMIX wheel' : 'Rueda del REMIX'); cv.setAttribute('aria-label', en() ? 'Deck X4 screen: two waveforms moving with the music' : 'Pantalla de Deck X4: dos ondas que se mueven con la música');
}
new MutationObserver(pinta).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
const intenta = f => Promise.resolve(f).catch(() => { fallo = true; espera = false; listo = null; pinta(); });

// ---------- dedos, ratón y teclado ----------
const enSvg = e => { const p = mesa.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(mesa.getScreenCTM().inverse()); };
function ponVol(d, v) { P[d].vol = lim(v); const f = mesa.querySelector(`[data-m=vol][data-d="${d}"]`); f.querySelector('.cap').setAttribute('transform', `translate(0 ${(1 - P[d].vol) * 134})`); f.setAttribute('aria-valuenow', Math.round(P[d].vol * 100)); mezcla(); }
function ponXf(v, toca) { xf = lim(v); mesa.querySelector('#xf .cap').setAttribute('transform', `translate(${(xf - .5) * 148} 0)`); mesa.querySelector('#xf').setAttribute('aria-valuenow', Math.round(xf * 100)); xm.value = xf * 100; mezcla(); if (toca && (P[0].on || P[1].on) && (xf > .85 || xf < .15)) logro('xf'); }
const cogido = new Map();
mesa.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-m]'); if (!b) return; const { m, d, i } = b.dataset; e.preventDefault(); b.focus({ preventScroll: true });
  if (m === 'play') intenta(play(+d)); if (m === 'cue') intenta(cue(+d)); if (m === 'pad') intenta(salta(+d, +i));
  if ('vol,xf,jog'.includes(m)) { mesa.setPointerCapture(e.pointerId); cogido.set(e.pointerId, { m, d: +d, a: null }); mueve(e); } else { b.classList.add('pulsa'); setTimeout(() => b.classList.remove('pulsa'), 140); }
});
function mueve(e) {
  const g = cogido.get(e.pointerId); if (!g) return; const p = enSvg(e);
  if (g.m === 'xf') ponXf((p.x - 486) / 148, true); if (g.m === 'vol') ponVol(g.d, 1 - (p.y - 352) / 134);
  if (g.m === 'jog') { const a = Math.atan2(p.y - 178, p.x - 200 - g.d * 680); if (g.a != null) { let x = a - g.a; if (x > Math.PI) x -= 2 * Math.PI; if (x < -Math.PI) x += 2 * Math.PI; frota(g.d, x); } g.a = a; }
}
function frota(d, x) { const k = P[d]; if (!k.on) { k.p0 = ((k.p0 + x * .28) % D + D) % D; return; } const s = k.src; s.playbackRate.cancelScheduledValues(0); const r = lim(1 + x * 2.2, .75, 1.3); s.playbackRate.setValueAtTime(r, ac.currentTime); s.playbackRate.setValueAtTime(1, ac.currentTime + .05); k.t0 -= (r - 1) * .05; }
mesa.addEventListener('pointermove', mueve); for (const x of ['pointerup', 'pointercancel']) mesa.addEventListener(x, e => cogido.delete(e.pointerId));
mesa.addEventListener('keydown', e => {
  const b = e.target.closest('[data-m]'); if (!b) return; const { m, d, i } = b.dataset, mas = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { if (m === 'play') intenta(play(+d)); else if (m === 'cue') intenta(cue(+d)); else if (m === 'pad') intenta(salta(+d, +i)); else return; e.preventDefault(); }
  if (mas) { if (m === 'xf') ponXf(xf + mas * .1, true); else if (m === 'vol') ponVol(+d, P[d].vol + mas * .1); else if (m === 'jog') frota(+d, mas * .3); else return; e.preventDefault(); }
});
xm.oninput = () => ponXf(xm.value / 100, true);
caja.querySelectorAll('.lado button').forEach(b => b.onclick = () => { lado = +b.dataset.l; caja.querySelectorAll('.lado button').forEach(x => x.setAttribute('aria-pressed', x === b)); encaja(); pinta(); });
const chico = matchMedia('(max-width:700px)'), encaja = () => mesa.setAttribute('viewBox', chico.matches ? `${lado * 680} 0 440 620` : '0 0 1120 620'); chico.onchange = encaja;
rmx.onclick = () => { vista = vista === 'mezcla' ? 'remix' : 'mezcla'; rueda.hidden = vista === 'mezcla'; if (vista === 'remix' && !foto.src) foto.src = 'remix0.webp'; if (rx) remix(0, rx); pinta(); };
let ag = null; const ang = e => { const q = rueda.getBoundingClientRect(); return Math.atan2(e.clientY - q.top - q.height / 2, e.clientX - q.left - q.width / 2); };
const gira = v => { remix(lim(v)); rueda.setAttribute('aria-valuenow', Math.round(rx * 100)); }, deja = () => { if (ag == null) return; ag = null; const v = rx; remix(0, v || .01); rueda.setAttribute('aria-valuenow', 0); };
rueda.onpointerdown = e => { e.preventDefault(); rueda.setPointerCapture(e.pointerId); ag = ang(e); intenta(abre()?.then(async () => { if (!P[0].on && !P[1].on) await play(xf > .5 ? 1 : 0); })); };
rueda.onpointermove = e => { if (ag == null) return; const a = ang(e); let x = a - ag; if (x > Math.PI) x -= 2 * Math.PI; if (x < -Math.PI) x += 2 * Math.PI; ag = a; gira(rx + x / 4.7); };
rueda.onpointerup = rueda.onpointercancel = deja;
rueda.onkeydown = e => { const m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (m) { e.preventDefault(); intenta(abre()); gira(rx + m * .1); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ag = 0; deja(); } };

// ---------- pantalla ----------
const V = window.ONDAS.map(o => o.map(s => Float32Array.from(s, x => parseInt(x, 36) / 35))), M = V[0][0].length;
const caj = (x, y, w, h, f, r = 6) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, letra = (t, x, y, s, f, a = 'left') => { c.font = `700 ${s}px RC`; c.fillStyle = f; c.textAlign = a; c.fillText(t, x, y); };
const TIT = [['Subida de luz', 'Rising Lights'], ['Medianoche', 'Midnight']], PARTES = [['ENTRADA', 'CUERPO', 'SUBIDA', 'DROP'], ['INTRO', 'VERSE', 'BUILD', 'DROP']], nivel = [0, 0], tmp = new Float32Array(1024);
function onda(d, pos, x0, y, w, h, seg) {
  c.save(); c.beginPath(); c.rect(x0, y, w, h); c.clip(); const [bajo, alto] = V[d], m = y + h / 2, px = 4, porPx = seg / w;
  for (let x = 0; x < w; x += px) { const t = pos + (x - w / 2) * porPx, i = Math.floor(((t / D) % 1 + 1) % 1 * M), b = bajo[i] * h * .48, a = alto[i] * h * .4; c.fillStyle = d ? '#B94F00' : NA; c.fillRect(x0 + x, m - b, px - 1, b * 2); c.fillStyle = HU; c.fillRect(x0 + x, m - a * .55, px - 1, a * 1.1); }
  for (let q = Math.ceil((pos - seg / 2) / BT); q * BT < pos + seg / 2; q++) { const x = x0 + w / 2 + (q * BT - pos) / porPx, n = ((q % N) + N) % N; c.fillStyle = n % 4 ? 'rgba(243,233,216,.28)' : '#fff'; c.fillRect(x, y, n % 4 ? 1.5 : 2.5, n % 4 ? 12 : h); const k = CUES.indexOf(n); if (k >= 0) { caj(x, y, 26, 24, TINTES[k], 3); letra(k + 1, x + 13, y + 19, 19, '#0d0c0a', 'center'); } }
  c.fillStyle = '#fff'; c.fillRect(x0 + w / 2 - 2, y, 4, h); c.restore();
}
function cuadro() {
  c.fillStyle = '#0B0C0F'; c.fillRect(0, 0, 1200, 560); const e = en() ? 1 : 0, pos = P.map((_, d) => ac ? ahora(d) : P[d].p0);
  P.forEach((k, d) => { let v = 0; if (k.an) { k.an.getFloatTimeDomainData(tmp); for (const x of tmp) v = Math.max(v, Math.abs(x)); } nivel[d] = Math.max(v, nivel[d] * .88); });
  if (vista === 'mezcla') {
    letra('Deck X4', 22, 38, 26, HU);
    P.forEach((k, d) => { onda(d, pos[d], 0, 60 + d * 112, 1200, 104, 7.6);
      const x = 12 + d * 594; caj(x, 296, 582, 252, '#191512', 10); letra(TIT[d][e], x + 20, 338, 30, HU); letra(k.on ? '▶' : '❚❚', x + 562, 338, 26, k.on ? NA : '#8a7a6b', 'right');
      const r = D - pos[d]; letra(`-${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, 0)}.${Math.floor(r * 10 % 10)}`, x + 20, 408, 54, HU); letra('126.00', x + 562, 408, 54, NA, 'right');
      for (let i = 0; i < 180; i++) { const j = Math.floor(i / 180 * M), h = Math.max(V[d][0][j], V[d][1][j]) * 38; c.fillStyle = i / 180 * D < pos[d] ? '#5a4a3e' : d ? '#B94F00' : NA; c.fillRect(x + 20 + i * 3.01, 462 - h / 2, 2, h); } c.fillStyle = '#fff'; c.fillRect(x + 20 + pos[d] / D * 542, 436, 3, 52);
      const pa = Math.floor(pos[d] / D * 4); PARTES[e].forEach((t, i) => { caj(x + 20 + i * 137, 500, 130, 34, i === pa ? TINTES[i] : '#2b2420', 5); letra(t, x + 85 + i * 137, 524, 20, i === pa ? '#0d0c0a' : '#b9ad9c', 'center'); }); });
  } else {
    c.save(); c.translate(0, -42); if (foto.complete && foto.naturalWidth) c.drawImage(foto, 0, 0, 1200, 587); const X = 892, Y = 321, a0 = -225 * Math.PI / 180, a = a0 + rx * 270 * Math.PI / 180;
    c.lineCap = 'round'; c.lineWidth = 16; c.strokeStyle = NA; if (rx > .01) { c.beginPath(); c.arc(X, Y, 112, a0, a); c.stroke(); } c.beginPath(); c.arc(X + 112 * Math.cos(a), Y + 112 * Math.sin(a), 24, 0, 7); c.fillStyle = HU; c.fill(); c.lineWidth = 4; c.strokeStyle = '#0d0c0a'; c.stroke(); c.restore();
  }
  if (fogonazo > .02) { c.fillStyle = `rgba(253,117,4,${fogonazo * .6})`; c.fillRect(0, 0, 1200, 560); fogonazo *= .86; }
  P.forEach((k, d) => { const g = mesa.querySelector(`.p${d}`); g.querySelector('.gira').setAttribute('transform', `rotate(${pos[d] * 200 % 360} 200 178)`); g.classList.toggle('suena', k.on);
    mesa.querySelectorAll(`.vu[data-d="${d}"] rect`).forEach((r, i) => r.setAttribute('fill', nivel[d] * 7.5 > i + .4 ? i > 5 ? '#FF3B4E' : NA : '#3a2f27')); });
}
let visto = true, ult = 0; const bucle = t => { requestAnimationFrame(bucle); if (!visto || quieto && !P[0].on && !P[1].on && t - ult < 200) return; ult = t; cuadro(); };
new IntersectionObserver(l => visto = l[0].isIntersecting).observe(caja);
addEventListener('visibilitychange', () => { if (document.hidden && ac) { para(0); para(1); } });
ponVol(0, 1); ponVol(1, 1); ponXf(.5); encaja(); pinta(); (document.fonts?.load('700 30px RC') ?? Promise.resolve()).then(() => requestAnimationFrame(bucle));
window.__demo = { P, get xf() { return xf; }, get rx() { return rx; }, get hecho() { return [...hecho]; }, ahora, nivel, get ac() { return ac; } };
})();
