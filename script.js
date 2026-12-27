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
