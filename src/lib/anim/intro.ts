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
    raiz.classList.add('intro--abre');
    const fin = (): void => {
      for (const e of resto) e.inert = false;
      html.classList.remove('intro-pend');
      raiz.remove();
      antes?.focus?.({ preventScroll: true });
    };
    const dur = getComputedStyle(raiz).getPropertyValue('--intro-abre').trim();
    if (!dur || parseFloat(dur) === 0) return fin();
    raiz.querySelector('.intro__half')?.addEventListener('transitionend', fin, { once: true });
    setTimeout(fin, 1600);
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
