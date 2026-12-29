{
  /* Datos de Raúl: completar cuando los tengamos */
  const CONFIG = {
    whatsapp: '526244084738',    // +52 624 408 4738 (México)
    instagram: 'bajasunshots'   // usuario sin @
  };
  const EVENTS = ['Bodas', 'Pre-boda', 'Post boda', 'Pedidas de mano', 'Podcast', 'Otros eventos'];

  document.documentElement.classList.add('js');

  const chips = document.getElementById('chips');
  const current = document.getElementById('current');
  const go = document.getElementById('go');
  const wa = document.getElementById('wa');
  const ig = document.getElementById('ig');
  const number = CONFIG.whatsapp.replace(/\D/g, '');
  let picked = EVENTS[0];

  const waLink = text => number ? 'https://wa.me/' + number + '?text=' + encodeURIComponent(text) : '#contacto';

  function render() {
    chips.innerHTML = EVENTS.map(e =>
      '<button type="button" aria-pressed="' + (e === picked) + '">' + e + '</button>').join('');
    current.value = picked;
    actualizarGo();
  }
  // La barra se puede escribir: el mensaje usa lo que la persona escribió.
  function actualizarGo() {
    const txt = current.value.trim();
    go.href = waLink(txt ? 'Hola Raúl, quiero fotos para: ' + txt + '.' : 'Hola Raúl, quiero consultar por un evento.');
    go.target = number ? '_blank' : '';
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === txt)));
  }
  current.addEventListener('input', actualizarGo);
  current.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); go.click(); } });
  chips.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    picked = b.textContent;
    render();
  });
  render();

  if (number) { wa.href = waLink('Hola Raúl, quiero consultar por un evento.'); wa.target = '_blank'; wa.textContent = 'WhatsApp +52 624 408 4738'; }
  if (CONFIG.instagram) { ig.href = 'https://instagram.com/' + CONFIG.instagram; ig.target = '_blank'; ig.textContent = 'Instagram @' + CONFIG.instagram; }

  /* Hora local en la barra, como en tu referencia */
  const clock = document.getElementById('clock');
  const tick = () => {
    try { clock.textContent = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date()); }
    catch (e) { clock.textContent = ''; }
  };
  tick(); setInterval(tick, 30000);

  /* Menú */
  const menuBtn = document.getElementById('menuBtn');
  const menu = document.getElementById('menu');
  const setMenu = open => { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', ev => { if (ev.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* Mosaico: al bajar, las fotos avanzan de costado */
  const mosaic = document.getElementById('mosaico');
  const track = document.getElementById('track');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ticking = false;
  const moveTrack = () => {
    ticking = false;
    if (still.matches) { track.style.transform = ''; return; }
    const r = mosaic.getBoundingClientRect();
    const total = mosaic.offsetHeight - window.innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / (total || 1)));
    const dist = track.scrollWidth - window.innerWidth;
    track.style.transform = 'translateX(' + (-p * Math.max(0, dist)) + 'px)';
    track.dataset.x = p * Math.max(0, dist);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(moveTrack); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  still.addEventListener?.('change', moveTrack);
  moveTrack();

  /* Animación: los bloques aparecen al bajar */
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.15 });
    items.forEach(el => io.observe(el));
  } else {
    items.forEach(el => el.classList.add('in'));
  }
}

/* Galería en bucle
   - Cada cuadro se agranda, reproduce su video completo y le pasa el turno al siguiente.
   - Cuando termina el último, vuelve al primero.
   - Si el cursor o el dedo se posa de lleno sobre otro cuadro, salta a ese cuadro.
     No reacciona a roces: hay que entrar a la zona central del cuadro (no el borde)
     y quedarse ahí un instante.
   - Si el cursor queda quieto encima de un cuadro y su video termina, igual sigue al siguiente. */
(() => {
  const loop = document.getElementById('loop');
  if (!loop) return;
  const tiles = [...loop.querySelectorAll('.tile')];
  const BORDE = 0.15;     // 15% de cada lado del cuadro no cuenta como toque (evita roces en el borde)
  const ESPERA_MOUSE = 60;  // ms en la zona central: casi instantáneo, pero ignora el cursor que pasa de largo
  const ESPERA_DEDO = 0;    // el dedo responde al instante
  let actual = -1, raf = 0, visible = true;
  let bloqueado = -1;     // cuadro que no se puede volver a activar hasta que el puntero salga de él
  let candidato = -1, timer = 0, reserva = 0, vigia = 0;
  const DURACION_FOTO = 4000;      // ms que se queda un cuadro que tiene foto en vez de video
  const DURACION_SIN_VIDEO = 4000; // ms por cuadro cuando el video no se puede reproducir

  function activar(i) {
    clearTimeout(timer); candidato = -1;
    if (actual >= 0 && actual !== i) {
      const prev = tiles[actual], pv = prev.querySelector('video');
      prev.classList.remove('on'); prev.parentElement.classList.remove('on');
      if (pv) { pv.pause(); pv.onended = null;
        setTimeout(() => { if (!prev.classList.contains('on')) pv.currentTime = 0; }, 900); }
    }
    actual = i;
    const t = tiles[i], v = t.querySelector('video');
    t.classList.add('on'); t.parentElement.classList.add('on');
    clearTimeout(reserva);
    if (!v) { // cuadro con foto: se queda el mismo tiempo que un video y pasa al siguiente
      reserva = setTimeout(() => { if (actual !== i) return; bloqueado = i; activar((i + 1) % tiles.length); }, DURACION_FOTO);
      return;
    }
    v.preload = 'auto';
    try { v.currentTime = 0; } catch (e) {}
    clearTimeout(reserva);
    const siguiente = () => { clearTimeout(reserva); if (actual !== i) return; bloqueado = i; activar((i + 1) % tiles.length); };
    // Plan B: si el navegador no deja reproducir (ahorro de batería, formato), el bucle avanza igual con un reloj.
    let inicio = performance.now(), sinVideo = false;
    const usarReloj = () => {
      if (sinVideo || actual !== i) return;
      sinVideo = true; inicio = performance.now();
      clearTimeout(reserva); reserva = setTimeout(siguiente, DURACION_SIN_VIDEO);
    };
    if (visible) {
      const pr = v.play();
      if (pr && pr.catch) pr.catch(usarReloj);
      clearTimeout(vigia); vigia = setTimeout(() => { if (actual === i && (v.paused || v.currentTime === 0)) usarReloj(); }, 1500);
    }
    v.onerror = usarReloj;
    v.onended = siguiente; // si el cursor sigue encima, no lo reactivamos: el bucle avanza
  }

  // Devuelve el cuadro si el punto está en su zona central; -1 si está en el borde o afuera.
  function cuadroCentral(x, y) {
    for (let i = 0; i < tiles.length; i++) {
      const r = tiles[i].getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const mx = r.width * BORDE, my = r.height * BORDE;
      const dentro = x > r.left + mx && x < r.right - mx && y > r.top + my && y < r.bottom - my;
      return { i, dentro };
    }
    return { i: -1, dentro: false };
  }

  function puntero(x, y, espera) {
    const { i, dentro } = cuadroCentral(x, y);
    if (i !== bloqueado) bloqueado = -1;             // salió del cuadro bloqueado
    if (i < 0 || !dentro || i === actual || i === bloqueado) { if (i !== candidato) { clearTimeout(timer); candidato = -1; } return; }
    if (i === candidato) return;                     // ya está esperando para este cuadro
    clearTimeout(timer); candidato = i;
    timer = setTimeout(() => { if (candidato === i) activar(i); }, espera);
  }

  // Cursor (computadora o trackpad/mouse del iPad): basta con pasarlo por encima, sin presionar.
  // Un movimiento sin botones apretados siempre es un cursor flotando: un dedo no puede moverse sin tocar.
  const flotando = e => e.pointerType === 'mouse' || e.pointerType === 'pen' || e.buttons === 0;
  loop.addEventListener('pointermove', e => { if (flotando(e)) puntero(e.clientX, e.clientY, ESPERA_MOUSE); });
  loop.addEventListener('mousemove', e => { if (e.buttons === 0) puntero(e.clientX, e.clientY, ESPERA_MOUSE); }); // respaldo para Safari del iPad
  loop.addEventListener('pointerleave', () => { clearTimeout(timer); candidato = -1; bloqueado = -1; });
  let toqueEn = 0, actualAntes = -1;
  loop.addEventListener('touchstart', e => { toqueEn = Date.now(); actualAntes = actual; const t = e.touches[0]; if (t) puntero(t.clientX, t.clientY, ESPERA_DEDO); }, { passive: true });
  loop.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) puntero(t.clientX, t.clientY, ESPERA_DEDO); }, { passive: true });
  loop.addEventListener('touchend', () => { clearTimeout(timer); candidato = -1; bloqueado = -1; });
  loop.addEventListener('click', e => {
    const { i, dentro } = cuadroCentral(e.clientX, e.clientY);
    if (i < 0) return;
    if (Date.now() - toqueEn < 800 && actualAntes !== i) { if (i !== actual && dentro) activar(i); return; } // dedo: este toque solo agranda; el siguiente entra
    if (i === actual) { const url = tiles[i].dataset.href; if (url) location.href = url; } // cuadro activo: entra a sus proyectos
    else if (dentro) activar(i);                                                         // otro cuadro: primero se agranda
  });

  // Solo reproduce mientras la galería se ve en pantalla (ahorra batería y datos).
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      const v = actual >= 0 && tiles[actual].querySelector('video');
      if (v) visible ? v.play().catch(() => {}) : v.pause();
    }, { threshold: 0.2 }).observe(loop);
  }
  activar(0);
})();

/* Mosaico: cada foto o video se descubre como cortina cuando entra en pantalla */
(() => {
  // Se observa la columna (no la foto): la foto recortada mide cero y nunca "entraría" en pantalla.
  const grupos = [...new Set([...document.querySelectorAll('.ph.cort')].map(c => c.parentElement))];
  const abrir = g => g.querySelectorAll('.ph.cort').forEach((c, k) => setTimeout(() => c.classList.add('in'), k * 140));
  if (!('IntersectionObserver' in window)) { grupos.forEach(abrir); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { abrir(e.target); io.unobserve(e.target); } }), { threshold: 0.15 });
  grupos.forEach(g => io.observe(g));
})();

/* ¿Cómo elegimos?: Lugar → Hora → Tiempo, en bucle */
(() => {
  const r = document.getElementById('rota'); if (!r) return;
  const ws = [...r.children]; let k = 0;
  setInterval(() => {
    const a = ws[k]; k = (k + 1) % ws.length; const b = ws[k];
    a.classList.remove('on'); a.classList.add('sale');
    b.classList.remove('sale'); void b.offsetWidth; b.classList.add('on');
    setTimeout(() => a.classList.remove('sale'), 900);
  }, 2200);
})();

/* Títulos que flotan: al bajar se mueven más lento que el resto, como si estuvieran por fuera de la composición.
   data-flota = cuánto se desplaza en vertical; data-flota-x = cuánto se queda atrás en la parte de fotos que corre de costado. */
(() => {
  const els = [...document.querySelectorAll('[data-flota],[data-flota-x]')].map(el => ({ el, k: +el.dataset.flota || 0, kx: +el.dataset.flotaX || 0, max: +el.dataset.flotaMax || 18, y: 0, x: 0 }));
  const tope = (v, m) => Math.max(-m, Math.min(m, v)); // nunca se aleja más de "max" píxeles de su lugar
  const track = document.getElementById('track');
  if (!els.length) return;
  const paso = () => {
    const vh = innerHeight;
    for (const o of els) {
      let ty = 0, tx = 0;
      if (o.k) { const r = o.el.getBoundingClientRect(); const c = r.top - o.y + r.height / 2; ty = (vh / 2 - c) * o.k; }
      if (o.kx && track) tx = (+track.dataset.x || 0) * o.kx;
      ty = tope(ty, o.max); tx = tope(tx, o.max);
      o.y += (ty - o.y) * .085; o.x += (tx - o.x) * .085;   // se acerca de a poco: movimiento suave, sin saltos
      o.el.style.transform = 'translate3d(' + o.x.toFixed(2) + 'px,' + o.y.toFixed(2) + 'px,0)';
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
})();
