{
const $ = s => document.querySelector(s);
// ---------- dibujo de las ondas ----------
for (const o of document.querySelectorAll('.onda')) {
  const n = +o.dataset.n;
  o.innerHTML = Array.from({ length: 64 }, (_, i) => `<i style="height:${Math.round(14 + 86 * Math.exp(-(i % (n * 4 + 4)) / (n + 1.5)) * (.75 + .25 * Math.sin(i * n)))}%"></i>`).join('');
}
// ---------- idioma ----------
const textos = [...document.querySelectorAll('[data-en]')].map(e => [e, e.innerHTML, e.dataset.en]);
let en = false;
const di = (es, ing) => en ? ing : es;
function idioma(v) {
  en = v;
  document.documentElement.lang = di('es', 'en');
  document.title = di('Deck X4: pincha sin portátil', 'Deck X4: DJ without the laptop');
  for (const [e, a, b] of textos) e.innerHTML = en ? b : a;      // textos fijos de esta página, nunca de fuera
  $('#idioma').textContent = di('English', 'Español');
  $('#idioma').lang = di('en', 'es');
  $('#aviso').textContent = ''; $('#siguenos').hidden = true;
}
$('#idioma').onclick = () => idioma(!en);
const pedido = new URLSearchParams(location.search).get('lang');
if (pedido ? pedido === 'en' : !/^(es|ca|gl|eu)/.test(navigator.language)) idioma(true);
// ---------- lista de espera ----------
const LISTA = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'lista.php' : 'https://deckx4.compaystudios.com/lista.php';
const f = $('#lista'), aviso = $('#aviso');
f.onsubmit = async e => {
  e.preventDefault();
  if (!f.correo.validity.valid) { aviso.textContent = di('Revisa el correo: parece que le falta algo.', 'Check your email: something seems to be missing.'); f.correo.focus(); return; }
  if (!f.acepto.checked) { aviso.textContent = di('Marca la casilla para que podamos escribirte.', 'Tick the box so we can email you.'); f.acepto.focus(); return; }
  const b = f.querySelector('button');
  b.disabled = true;
  try {
    const r = await fetch(LISTA, { method: 'POST', headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ correo: f.correo.value, aparato: f.aparato.value, mesa: f.mesa.checked, acepto: true, web: f.web.value, idioma: di('es', 'en'), zona: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
    if (r.status === 429) { aviso.textContent = di('Demasiados intentos desde esta conexión. Prueba dentro de una hora.', 'Too many tries from this connection. Try again in an hour.'); b.disabled = false; return; }
    if (!r.ok) throw 0;
    f.reset();
    aviso.textContent = di('Ya estás dentro. Te escribimos cuando salga.', "You're in. We'll email you when it's out.");
    $('#siguenos').hidden = false;
  } catch { aviso.textContent = di('No se ha podido guardar. Prueba otra vez en un momento.', "We couldn't save it. Try again in a moment."); }
  b.disabled = false;
};
}
