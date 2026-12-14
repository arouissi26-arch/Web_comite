/**
 * intro.ts — oferta de la presentación en vídeo (solo portada, una vez).
 *
 * Flujo: diálogo → «Veure»: el vídeo sube a pantalla completa y suena (hay
 * gesto) → al acabar (o «Saltar»), sobre negro, la placa CEFA crece hasta
 * ocupar la pantalla y, a medida que se BAJA (rueda, dedo, teclas o el botón),
 * se encoge y vuelve a su sitio en la cabecera mientras aparece la portada.
 * «Ara no»: la marca aterriza sola, sin vídeo. Se ofrece cada vez que se entra en la portada desde fuera; no se guarda nada. «Veure només el final» empieza el vídeo a 4 s del final para ver solo la transición. No vuelve a salir.
 * El vídeo no se pide hasta pulsar «Veure». Ver DESIGN.md § 10.
 */
export function iniciarIntro(): void {
  /* «Tornar a veure»: borra la marca y vuelve a la portada, como si fuera la
     primera visita. Existe en el pie de todas las páginas. */
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-intro-replay]')) {
    b.hidden = false;
    b.addEventListener('click', () => {
      const home = b.dataset.home ?? '/';
      location.assign(`${home}#intro`);
      if (location.pathname.replace(/\/$/, '') === home.replace(/\/$/, '')) location.reload();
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
  const salirPantallaCompleta = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };
  const cerrar = (tras: 'video' | 'oferta' = 'oferta'): void => {
    if (cerrado) return;
    cerrado = true;
    if (location.hash === '#intro') history.replaceState(null, '', location.pathname);
    video.pause();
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
    const salida = tras === 'video' ? logoGigante : aterrizarLogo;
    /* Medir DESPUÉS de dejar la pantalla completa: si no, las medidas son las
       de otra ventana. El vídeo está en pausa, así que su fotograma no cambia. */
    const seguir = (): void => {
      requestAnimationFrame(() => salida(fin));
    };
    if (document.fullscreenElement) {
      document.addEventListener('fullscreenchange', seguir, { once: true });
      salirPantallaCompleta();
    } else seguir();
  };

  /* SALIDA DEL VÍDEO: la placa CEFA (la del final del vídeo) crece hasta
     ocupar la pantalla; después, cada gesto de bajar la encoge y la lleva a
     su sitio en la cabecera. Se construye ya gigante (texto nítido) y se
     reduce con `scale`, nunca al revés. Subir deshace; al llegar, la web es
     la de siempre y el scroll vuelve a ser el normal. */
  const logoGigante = (fin: () => void): void => {
    const real = document.querySelector<HTMLElement>('.site-header .brand__mark');
    const r = real?.getBoundingClientRect();
    if (!real || !r || r.width === 0) return aterrizarLogo(fin);
    const css = getComputedStyle(html);
    const salida = css.getPropertyValue('--ease-out').trim() || 'ease-out';
    const W = innerWidth;
    const H = innerHeight;
    const g = Math.min((W * 0.92) / r.width, (H * 0.62) / r.height);
    const gw = r.width * g;
    const gh = r.height * g;
    const x0 = (W - gw) / 2;
    const y0 = (H - gh) / 2;

    const logo = real.cloneNode(true) as HTMLElement;
    logo.setAttribute('aria-hidden', 'true');
    logo.classList.add('intro__logo');
    Object.assign(logo.style, {
      left: `${x0}px`,
      top: `${y0}px`,
      fontSize: `${parseFloat(getComputedStyle(real).fontSize) * g}px`,
      transformOrigin: '0 0',
    });
    document.body.append(logo);
    real.style.visibility = 'hidden';

    const pista = document.createElement('button');
    pista.type = 'button';
    pista.className = 'intro__hint';
    pista.textContent = raiz.dataset.hint ?? '↓';
    raiz.append(pista);

    /* 1 · NACE DE LA PLACA DEL VÍDEO: el último plano (pausado antes de su
       fundido a negro) tiene la placa en x 7,8–55,7 %, y 15–54,6 % del
       fotograma. La copia se coloca encima, exacta, y en el mismo fotograma
       se quita el vídeo: no hay corte ni fundido, solo crece. */
    const vr = video.getBoundingClientRect();
    const fs =
      video.videoWidth && !escena.hidden
        ? Math.min(vr.width / video.videoWidth, vr.height / video.videoHeight)
        : 0;
    let desde = `translate(${(gw - gw * 0.45) / 2}px, ${(gh - gh * 0.45) / 2}px) scale(0.45)`;
    if (fs > 0) {
      const cw = video.videoWidth * fs;
      const ch = video.videoHeight * fs;
      const ox = vr.left + (vr.width - cw) / 2;
      const oy = vr.top + (vr.height - ch) / 2;
      const pw = cw * (0.5573 - 0.0776);
      const ks = pw / gw;
      const cy = oy + ch * ((0.15 + 0.5463) / 2);
      desde = `translate(${ox + cw * 0.0776 - x0}px, ${cy - (gh * ks) / 2 - y0}px) scale(${ks})`;
    }
    raiz.classList.add('intro--fin');
    const crece = logo.animate(
      [{ transform: desde }, { transform: 'none' }],
      /* sin `fill` al final: al acabar manda el `transform` en línea del scroll */
      { duration: 900, easing: salida, fill: 'backwards' },
    );
    /* durante la animación manda ella; al acabar, el estado gigante en línea */
    logo.style.transform = 'none';

    const pagina = [...document.querySelectorAll<HTMLElement>('body > *')].filter(
      (e) =>
        e !== raiz &&
        e !== logo &&
        !e.matches('.site-header, script, .curtain, .skip-link, .scroll-progress'),
    );
    const dx = r.left - x0;
    const dy = r.top - y0;
    const suave = (t: number): number => 1 - (1 - t) ** 2;
    let p = 0;
    let listo = false;
    const pintar = (): void => {
      const e = suave(p);
      const sc = 1 + (1 / g - 1) * e;
      logo.style.transform = `translate(${dx * e}px, ${dy * e}px) scale(${sc})`;
      /* Sin transparencias (nada de «niebla»): el negro es una cortina opaca
         que se recoge hacia arriba al bajar y deja la web nítida debajo. */
      raiz.style.clipPath = `inset(0 0 ${e * 100}% 0)`;
      pista.style.opacity = String(Math.max(0, 1 - p * 4));
      for (const el of pagina) {
        el.style.transform = e < 1 ? `translateY(${(1 - e) * 14}vh)` : '';
      }
      if (p >= 1) terminar();
    };
    const mover = (d: number): void => {
      if (!listo) return;
      p = Math.min(1, Math.max(0, p + d));
      requestAnimationFrame(pintar);
    };
    const rueda = (ev: WheelEvent): void => {
      ev.preventDefault();
      mover(ev.deltaY / (H * 1.6));
    };
    let yt = 0;
    const toque = (ev: TouchEvent): void => {
      yt = ev.touches[0]?.clientY ?? 0;
    };
    const arrastre = (ev: TouchEvent): void => {
      ev.preventDefault();
      const y = ev.touches[0]?.clientY ?? yt;
      mover((yt - y) / (H * 0.9));
      yt = y;
    };
    const teclas = (ev: KeyboardEvent): void => {
      const paso: Record<string, number> = {
        ArrowDown: 0.12,
        PageDown: 0.3,
        ' ': 0.3,
        End: 1,
        ArrowUp: -0.12,
        PageUp: -0.3,
        Home: -1,
      };
      if (ev.key in paso) {
        ev.preventDefault();
        mover(paso[ev.key] ?? 0);
      }
    };
    const auto = (): void => {
      const de = p;
      const t0 = performance.now();
      const paso = (t: number): void => {
        const u = Math.min(1, (t - t0) / 1300);
        p = de + (1 - de) * u;
        pintar();
        if (u < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    let hecho = false;
    function terminar(): void {
      if (hecho) return;
      hecho = true;
      removeEventListener('wheel', rueda);
      removeEventListener('touchstart', toque);
      removeEventListener('touchmove', arrastre);
      removeEventListener('keydown', teclas);
      for (const el of pagina) {
        el.style.transform = '';
      }
      real!.style.visibility = '';
      logo.remove();
      fin();
    }

    addEventListener('wheel', rueda, { passive: false });
    addEventListener('touchstart', toque, { passive: true });
    addEventListener('touchmove', arrastre, { passive: false });
    addEventListener('keydown', teclas);
    pista.addEventListener('click', auto);
    void crece.finished.then(() => {
      listo = true;
      pista.focus({ preventScroll: true });
    });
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

  const reproducir = async (soloFinal = false): Promise<void> => {
    raiz.classList.add('intro--entra');
    escena.hidden = false;
    /* `#t=` (fragmento de medio): el navegador pide el vídeo desde ese segundo. */
    video.src = `${raiz.dataset.src ?? ''}${soloFinal ? '#t=83.9' : ''}`;
    try {
      await raiz.requestFullscreen?.();
    } catch {
      /* iOS u otros: se queda a pantalla del diálogo, que ya es completa */
    }
    video.addEventListener('ended', () => cerrar('video'), { once: true });
    /* El vídeo acaba con ~1,3 s de fundido a negro: la salida empieza antes,
       con la placa todavía en pantalla. */
    video.addEventListener('timeupdate', () => {
      if (video.duration && video.currentTime >= video.duration - 1.8) cerrar('video');
    });
    video.addEventListener('error', () => cerrar('oferta'), { once: true });
    try {
      await video.play();
      panel.hidden = true;
      q('[data-intro-skipvideo]').focus();
    } catch {
      cerrar('oferta');
    }
  };

  q('[data-intro-play]').addEventListener('click', () => void reproducir());
  q('[data-intro-end]').addEventListener('click', () => void reproducir(true));
  q('[data-intro-skip]').addEventListener('click', () => cerrar('oferta'));
  q('[data-intro-skipvideo]').addEventListener('click', () => cerrar('video'));
  raiz.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrar(raiz.classList.contains('intro--entra') ? 'video' : 'oferta');
  });
  /* Salir de pantalla completa con Esc a mitad = quiere salir. */
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && raiz.classList.contains('intro--entra')) cerrar('video');
  });
}
