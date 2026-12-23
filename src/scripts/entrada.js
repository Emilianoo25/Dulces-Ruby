// El gato del logo: cae la dona, se asoma, salta con voltereta, cae adentro y el logo vuela al encabezado.
const raiz = document.documentElement, $ = id => document.getElementById(id);
export function entrada() {
  let sigue = null;
  const terminar = () => { if (!raiz.classList.contains('entra')) return; raiz.classList.remove('entra'); try { sessionStorage.rubyEntro = 1; } catch {} document.getAnimations().filter(a => $('entrada').contains(a.effect?.target)).forEach(a => a.cancel()); dispatchEvent(new Event('entrada-fin')); };
  async function correr() {
    const mia = (sigue = {}), va = () => sigue === mia && raiz.classList.contains('entra');
    const an = (id, cuadros, duration, o = {}) => (typeof id === 'string' ? $(id) : id).animate(cuadros, { duration: duration * .8, fill: 'forwards', easing: 'cubic-bezier(.3,0,.2,1)', ...o }).finished.catch(() => {});
    const y = (n, x = '') => ({ transform: `translateY(${n}px) ${x}` }), cae = 'cubic-bezier(.55,0,.9,.5)', sube = 'cubic-bezier(.12,.7,.35,1)';
    const aplasta = (k, ms = 420) => an('e-dona', [{ transform: 'none' }, { transform: `scale(${1 + k * .7},${1 - k})`, offset: .25 }, { transform: `scale(${1 - k * .3},${1 + k * .4})`, offset: .6 }, { transform: 'none' }], ms);
    await an('e-dona', [y(-620), y(0)], 380, { easing: cae }); if (!va()) return; await aplasta(.2);
    an('e-gato', [y(150), y(34), y(42)], 300, { easing: sube }); await an('e-pupilas', [{ transform: 'none' }, { transform: 'translate(-5px,0)', offset: .35 }, { transform: 'translate(-5px,0)', offset: .55 }, { transform: 'translate(5px,-1px)', offset: .75 }, { transform: 'translate(5px,-1px)' }], 760); if (!va()) return;
    an('e-pupilas', [{ transform: 'translate(5px,-1px)' }, { transform: 'translate(0,-5px)' }], 160); an('e-dona', [{ transform: 'none' }, { transform: 'scale(1.08,.86)' }], 220); await an('e-gato', [y(42), y(128)], 220); if (!va()) return;
    // salto
    an('e-cuerpo', [{ opacity: 1 }, { opacity: 1 }], 1); aplasta(-.14, 460);
    [...$('e-chispas').children].forEach((c, i) => { const a = -Math.PI * (.08 + .84 * i / 13), l = 170 + 70 * ((i * 7) % 5) / 4; an(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * l}px,${Math.sin(a) * l * 1.2}px) rotate(${i * 80}deg)`, opacity: 1, offset: .5, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * l * 1.5}px,${120 + i * 9}px) rotate(${i * 190}deg)`, opacity: 0 }], 1100, { easing: sube }); c.style.transformOrigin = '287px 318px'; }); $('e-chispas').style.opacity = 1;
    await an('e-gato', [y(128), y(-60, 'scale(.93,1.12)')], 260, { easing: sube }); if (!va()) return;
    await an('e-gato', [y(-60, 'rotate(0deg) scale(.93,1.12)'), y(-150, 'rotate(-190deg)'), y(-70, 'rotate(-360deg)')], 620, { easing: 'cubic-bezier(.35,.2,.6,.9)' }); if (!va()) return;
    await an('e-gato', [y(-70), y(0)], 170, { easing: cae }); if (!va()) return;
    // cae adentro y se agarra del borde
    an('e-cuerpo', [{ opacity: 0 }, { opacity: 0 }], 1); aplasta(.18); an('e-patas', [{ opacity: 1, transform: 'translateY(-14px) scale(.7)' }, { opacity: 1, transform: 'none' }], 200);
    an('e-gato', [y(0), y(16, 'scale(1.06,.92)'), y(-4, 'scale(.98,1.03)'), y(0)], 420); an('e-pupilas', [{ transform: 'none' }, { transform: 'none' }], 1);
    await an('e-corazon', [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.07)', offset: .65 }, { opacity: 1, transform: 'none' }], 460); if (!va()) return;
    an('e-guino', [{ opacity: 1 }, { opacity: 1 }], 320, { fill: 'none' }); an($('e-ojos').firstElementChild.lastElementChild, [{ opacity: 0 }, { opacity: 0 }], 320, { fill: 'none' }); $('e-pupilas').style.clipPath = 'inset(0 50% 0 0)'; await an('e-patas', [{ transform: 'none' }, { transform: 'none' }], 340); $('e-pupilas').style.clipPath = ''; if (!va()) return;
    await an('e-logo', [{ opacity: 0 }, { opacity: 1 }], 200); await new Promise(ok => setTimeout(ok, 320)); if (!va()) return;
    const de = $('e-logo').getBoundingClientRect(), a = document.querySelector('.barra__logo img').getBoundingClientRect(), svg = document.querySelector('.entrada svg');
    svg.style.visibility = 'hidden'; $('e-saltar').hidden = true; an('entrada', [{ backgroundColor: '#f5bcc7' }, { backgroundColor: '#f5bcc700' }], 420, { delay: 120 });
    await an('e-logo', [{ opacity: 1, transform: 'none', transformOrigin: '0 0' }, { opacity: 1, transform: `translate(${a.x - de.x}px,${a.y - de.y}px) scale(${a.width / de.width},${a.height / de.height})`, transformOrigin: '0 0' }], 560, { easing: 'cubic-bezier(.5,0,.15,1)' });
    if (va()) terminar(); svg.style.visibility = ''; $('e-saltar').hidden = false;
  }
  const saltar = () => { sigue = null; terminar(); document.querySelector('.entrada svg').style.visibility = ''; $('e-saltar').hidden = false; $('e-pupilas').style.clipPath = ''; };
  $('entrada').onclick = saltar; addEventListener('keydown', e => e.key === 'Escape' && saltar());
  document.querySelector('.barra__logo').onclick = e => { e.preventDefault(); scrollTo(0, 0); raiz.classList.add('entra'); correr(); };   // tocar el logo la repite
  if (raiz.classList.contains('entra')) correr();
}
