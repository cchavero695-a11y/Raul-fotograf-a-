{
  /* Datos de Raúl: completar cuando los tengamos */
  const CONFIG = {
    whatsapp: '',   // número con código de país, sin espacios. Ej: 549351XXXXXXX
    instagram: ''   // usuario sin @
  };
  const EVENTS = ['Bodas', 'Pre-boda', 'Pedidas de mano', '[Evento 4]', 'Otros eventos'];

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
    current.textContent = picked;
    go.href = waLink('Hola Raúl, quiero fotos para: ' + picked + '.');
    go.target = number ? '_blank' : '';
  }
  chips.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    picked = b.textContent;
    render();
  });
  render();

  if (number) { wa.href = waLink('Hola Raúl, quiero consultar por un evento.'); wa.target = '_blank'; wa.textContent = 'WhatsApp'; }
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
