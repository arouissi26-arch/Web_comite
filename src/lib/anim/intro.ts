/**
 * intro.ts — oferta de la presentación en vídeo (solo portada, una vez).
 *
 * Flujo: diálogo → «Veure»: bandas que se abren, el vídeo sube a pantalla
 * completa y suena (hay gesto) → al acabar (o «Saltar»), sale de pantalla
 * completa y las dos mitades se abren dejando ver la portada. «Ara no» solo
 * cierra. Cualquiera de las dos salidas guarda `cefa_intro` y no vuelve a salir.
 * El vídeo no se pide hasta pulsar «Veure». Ver DESIGN.md § 10.
 */
export function iniciarIntro(): void {
  /* «Tornar a veure»: borra la marca y vuelve a la portada, como si fuera la
     primera visita. Existe en el pie de todas las páginas. */
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-intro-replay]')) {
    b.hidden = false;
    b.addEventListener('click', () => {
      try {
        localStorage.removeItem('cefa_intro');
      } catch {
        /* sin almacenamiento: se ofrece igualmente al llegar */
      }
      const home = b.dataset.home ?? '/';
      if (location.pathname.replace(/\/$/, '') === home.replace(/\/$/, '')) location.reload();
      else location.assign(home);
    });
  }
  const raiz = document.querySelector<HTMLElement>('[data-intro]');
  if (!raiz || !document.documentElement.classList.contains('intro-pend')) return;
  const q = <T extends HTMLElement>(s: string): T => raiz.querySelector<T>(s) as T;
  const video = q<HTMLVideoElement>('[data-intro-video]');
  const escena = q<HTMLElement>('[data-intro-stage]');
  const panel = q<HTMLElement>('[data-intro-panel]');
  const html = document.documentElement;
  const antes = document.activeElement as HTMLElement | null;

  /* El diálogo cuelga de <body> para poder inertizar al resto. */
  document.body.append(raiz);
  const resto = [...document.body.children].filter((e) => e !== raiz) as HTMLElement[];
  for (const e of resto) e.inert = true;
  raiz.dataset.listo = '';
  q<HTMLButtonElement>('[data-intro-play]').focus();

  let cerrado = false;
  const recordar = (): void => {
    try {
      localStorage.setItem('cefa_intro', '1');
    } catch {
      /* sin almacenamiento: volverá a ofrecerse */
    }
  };
  const salirPantallaCompleta = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };
  const cerrar = (): void => {
    if (cerrado) return;
    cerrado = true;
    recordar();
    video.pause();
    salirPantallaCompleta();
    const fin = (): void => {
      for (const e of resto) e.inert = false;
      html.classList.remove('intro-pend');
      raiz.remove();
      antes?.focus?.({ preventScroll: true });
    };
    const dur = getComputedStyle(raiz).getPropertyValue('--intro-abre').trim();
    if (!dur || parseFloat(dur) === 0) return fin();
    /* Esperar a que la ventana deje la pantalla completa: si no, las medidas
       del logo de la cabecera son las de otra ventana. */
    setTimeout(() => aterrizarLogo(fin), document.fullscreenElement ? 260 : 0);
  };

  /* SALIDA: la marca aparece grande en el centro, sobre crema, y baja hasta
     su sitio en la cabecera mientras la portada sube a su lugar y el crema se
     disuelve. Al acabar, la web queda exactamente como es. */
  const aterrizarLogo = (fin: () => void): void => {
    const real = document.querySelector<HTMLElement>('.site-header .brand');
    const r = real?.getBoundingClientRect();
    if (!real || !r || r.width === 0 || typeof raiz.animate !== 'function') {
      raiz.classList.add('intro--abre');
      setTimeout(fin, 1600);
      return;
    }
    const css = getComputedStyle(html);
    const curva = css.getPropertyValue('--ease-inout').trim() || 'ease-in-out';
    const salida = css.getPropertyValue('--ease-out').trim() || 'ease-out';
    raiz.classList.add('intro--logo');

    const logo = real.cloneNode(true) as HTMLElement;
    logo.removeAttribute('href');
    logo.setAttribute('aria-hidden', 'true');
    logo.classList.add('intro__logo');
    Object.assign(logo.style, {
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
    document.body.append(logo);
    real.style.visibility = 'hidden';

    const s = Math.min((innerWidth * 0.78) / r.width, (innerHeight * 0.5) / r.height, 4);
    const dx = innerWidth / 2 - (r.left + r.width / 2);
    const dy = innerHeight / 2 - (r.top + r.height / 2);
    const centro = `translate(${dx}px, ${dy}px) scale(${s})`;

    /* 1 · aparece en el centro */
    const entra = logo.animate(
      [
        { transform: `translate(${dx}px, ${dy + 24}px) scale(${s * 0.92})`, opacity: 0 },
        { transform: centro, opacity: 1 },
      ],
      { duration: 650, delay: 350, easing: salida, fill: 'both' },
    );
    entra.finished
      .then(() => {
        const pausa = 700;
        const viaje = 1100;
        /* 2 · baja a su sitio en la cabecera */
        const baja = logo.animate([{ transform: centro }, { transform: 'none' }], {
          duration: viaje,
          delay: pausa,
          easing: curva,
          fill: 'both',
        });
        /* el crema se disuelve y la portada sube a su sitio («vas bajando») */
        raiz.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: viaje * 0.8,
          delay: pausa + viaje * 0.2,
          easing: curva,
          fill: 'both',
        });
        const pagina = [...document.querySelectorAll<HTMLElement>('body > *')].filter(
          (e) =>
            e !== raiz &&
            e !== logo &&
            !e.matches('.site-header, script, .curtain, .skip-link, .scroll-progress'),
        );
        for (const e of pagina) {
          e.animate(
            [
              { transform: 'translateY(12vh)', opacity: 0 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: viaje, delay: pausa + viaje * 0.15, easing: salida, fill: 'backwards' },
          );
        }
        return baja.finished;
      })
      .catch(() => {})
      .finally(() => {
        real.style.visibility = '';
        logo.remove();
        fin();
      });
  };

  const reproducir = async (): Promise<void> => {
    raiz.classList.add('intro--entra');
    escena.hidden = false;
    video.src = raiz.dataset.src ?? '';
    try {
      await raiz.requestFullscreen?.();
    } catch {
      /* iOS u otros: se queda a pantalla del diálogo, que ya es completa */
    }
    video.addEventListener('ended', cerrar, { once: true });
    video.addEventListener('error', cerrar, { once: true });
    try {
      await video.play();
      panel.hidden = true;
      q('[data-intro-skipvideo]').focus();
    } catch {
      cerrar();
    }
  };

  q('[data-intro-play]').addEventListener('click', () => void reproducir());
  q('[data-intro-skip]').addEventListener('click', cerrar);
  q('[data-intro-skipvideo]').addEventListener('click', cerrar);
  raiz.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrar();
  });
  /* Salir de pantalla completa con Esc a mitad = quiere salir. */
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && raiz.classList.contains('intro--entra')) cerrar();
  });
}
