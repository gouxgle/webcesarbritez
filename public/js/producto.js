// Ficha de producto estilo marketplace: galería, datos, caja de consulta, ficha técnica
// y productos relacionados. Sin precios (decisión de negocio del catálogo web).
import { api, el, badge, tarjeta, urlProducto, imagenProducto, imagenSegura } from './catalogo-comun.js';
import { waLink } from './config.js';

const raiz = document.getElementById('ficha');
const id = new URLSearchParams(location.search).get('id');

function noEncontrado(titulo, texto) {
  document.title = `${titulo} — César Brítez Aberturas`;
  document.querySelector('.barra')?.remove();
  document.body.classList.remove('con-barra');
  raiz.replaceChildren(el('div.ficha-error', { role: 'alert' }, [
    el('span.ficha-error__ico', {}, [icono('alerta')]),
    el('h1', { text: titulo }),
    el('p', { text: texto }),
    el('a.btn.btn--red', { href: '/catalogo.html', text: 'Ver el catálogo' }),
  ]));
}

/** Solo YouTube / Vimeo (con id válido) → URL de embed; cualquier otra cosa → null. */
function embedVideo(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.replace(/^www\.|^m\./, '');
    const ultimo = u.pathname.split('/').filter(Boolean).pop() ?? '';
    let v = null;
    if (host === 'youtu.be') { v = ultimo; return /^[\w-]{6,20}$/.test(v) ? `https://www.youtube-nocookie.com/embed/${v}` : null; }
    if (host === 'youtube.com') {
      v = u.searchParams.get('v') ?? ultimo;
      return /^[\w-]{6,20}$/.test(v) ? `https://www.youtube-nocookie.com/embed/${v}` : null;
    }
    if (host === 'vimeo.com') return /^\d{4,12}$/.test(ultimo) ? `https://player.vimeo.com/video/${ultimo}` : null;
  } catch { /* URL inválida */ }
  return null;
}

/** Visor a pantalla completa (lightbox): flechas, teclado, swipe; Esc o fondo cierran. */
function abrirVisor(imagenes, inicio, titulo) {
  let i = inicio;
  const foco = document.activeElement;
  const img = el('img.visor__img', { alt: titulo });
  const contador = el('p.visor__contador');
  const varias = imagenes.length > 1;

  // Escala la imagen hasta ocupar el espacio disponible (también las chicas: el objetivo
  // es verla más grande que en la ficha), manteniendo la proporción.
  const ajustar = () => {
    if (!img.naturalWidth) return;
    const cs = getComputedStyle(marco);
    const w = marco.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = marco.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    img.style.width = `${Math.floor(img.naturalWidth * k)}px`;
    img.style.height = `${Math.floor(img.naturalHeight * k)}px`;
  };
  img.addEventListener('load', ajustar);

  const ir = (n) => {
    i = (n + imagenes.length) % imagenes.length;
    img.src = imagenes[i];
    contador.textContent = `${i + 1} / ${imagenes.length}`;
  };
  const cerrar = () => {
    visor.remove();
    document.body.classList.remove('sin-scroll');
    document.removeEventListener('keydown', teclas);
    window.removeEventListener('resize', ajustar);
    foco?.focus?.();
  };
  const teclas = (e) => {
    if (e.key === 'Escape') cerrar();
    else if (varias && e.key === 'ArrowRight') ir(i + 1);
    else if (varias && e.key === 'ArrowLeft') ir(i - 1);
  };

  const marco = el('div.visor__marco', {}, [img]);
  const btnCerrar = el('button.visor__btn.visor__cerrar', { type: 'button', 'aria-label': 'Cerrar', text: '✕', onclick: cerrar });
  const visor = el('div.visor', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Imágenes: ${titulo}` }, [
    btnCerrar,
    varias && el('button.visor__btn.visor__prev', { type: 'button', 'aria-label': 'Imagen anterior', text: '‹', onclick: () => ir(i - 1) }),
    marco,
    varias && el('button.visor__btn.visor__next', { type: 'button', 'aria-label': 'Imagen siguiente', text: '›', onclick: () => ir(i + 1) }),
    varias && contador,
  ]);
  // Click en el fondo (no en la imagen ni en los botones) cierra
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__marco')) cerrar(); });

  // Swipe en pantallas táctiles
  let x0 = null;
  visor.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', (e) => {
    if (x0 === null || !varias) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) ir(dx < 0 ? i + 1 : i - 1);
    x0 = null;
  });

  document.addEventListener('keydown', teclas);
  window.addEventListener('resize', ajustar);
  document.body.classList.add('sin-scroll');
  document.body.append(visor);
  ir(i);
  btnCerrar.focus();
}

/* ── Íconos (SVG inline, trazos estáticos del código; nunca datos de la API) ── */
const NS = 'http://www.w3.org/2000/svg';
const ICONOS = {
  inicio: ['M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  check: ['M20 6 9 17l-5-5'],
  medidas: ['M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0L2.7 16.7a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z', 'm7.5 10.5 2 2', 'm10.5 7.5 2 2', 'm13.5 4.5 2 2', 'm4.5 13.5 2 2'],
  material: ['m12 2 10 5-10 5L2 7z', 'm2 12 10 5 10-5', 'm2 17 10 5 10-5'],
  color: ['M12 22a10 10 0 1 1 10-10c0 3-2 4-4 4h-2a2 2 0 0 0-1.5 3.3c.6.7.3 2.7-2.5 2.7z'],
  vidrio: ['M3 3h18v18H3z', 'M12 3v18', 'M3 12h18'],
  sistema: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
  apertura: ['M13 4h3a2 2 0 0 1 2 2v14', 'M2 20h3', 'M13 20h9', 'M10 12v.01', 'M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561z'],
  compartir: ['M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8', 'm16 6-4-4-4 4', 'M12 2v13'],
  enlace: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
  instalacion: ['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z'],
  asesoramiento: ['M7.9 20A9 9 0 1 0 4 16.1L2 22z'],
  izq: ['m15 18-6-6 6-6'],
  der: ['m9 18 6-6-6-6'],
  alerta: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
};
const WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';

function icono(nombre, clase = 'ico') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', clase);
  svg.setAttribute('aria-hidden', 'true');
  if (nombre === 'wa') {
    svg.setAttribute('fill', 'currentColor');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', WA_PATH);
    svg.append(p);
    return svg;
  }
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  for (const d of ICONOS[nombre]) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

/* ── Utilidades de datos ── */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const fichaValor = (p, label) => p.ficha.find((f) => norm(f.label) === norm(label))?.valor || null;
const num = (v) => Number(v).toLocaleString('es-AR', { maximumFractionDigits: 2 });

function medidasTexto(p) {
  if (p.ancho && p.alto) return `${num(p.ancho)} × ${num(p.alto)} cm`;
  if (p.alto) return `Alto ${num(p.alto)} cm`;
  if (p.ancho) return `Ancho ${num(p.ancho)} cm`;
  return null;
}

/** Color de muestra para el círculo: solo nombres conocidos; si no, sin círculo. */
function colorMuestra(nombre) {
  const c = norm(nombre);
  if (!c) return null;
  if (c.includes('blanc')) return '#ffffff';
  if (c.includes('negr')) return '#1a1a1a';
  if (c.includes('gris') || c.includes('plomo')) return '#9ca3af';
  if (c.includes('bronce')) return '#8c6a3a';
  if (/madera|simil|roble|nogal|cedro|algarrobo|petiribi/.test(c)) return '#a0724a';
  return null;
}
const muestra = (nombre) => {
  const bg = colorMuestra(nombre);
  if (!bg) return null;
  const s = el('span.muestra', { 'aria-hidden': 'true' });
  s.style.background = bg;
  return s;
};

/* ── Toast ── */
let toastTimer;
function toast(texto) {
  document.querySelector('.toast')?.remove();
  const t = el('div.toast', { role: 'status', text: texto });
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 2400);
}

/* Promedia el color del borde de la imagen en un canvas chico y compartido.
   Si el canvas queda "sucio" (otro origen) no hace nada y queda el fondo del CSS. */
let canvasMuestra;
function muestrearBorde(img, aplicar) {
  const tarea = () => {
    try {
      const w0 = img.naturalWidth, h0 = img.naturalHeight;
      if (!w0 || !h0) return;
      const k = 48 / Math.max(w0, h0);
      const w = Math.max(2, Math.round(w0 * k)), h = Math.max(2, Math.round(h0 * k));
      canvasMuestra ||= document.createElement('canvas');
      canvasMuestra.width = w; canvasMuestra.height = h;
      const ctx = canvasMuestra.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      let r = 0, g = 0, b = 0, c = 0;
      const sumar = (x, y) => {
        const o = (y * w + x) * 4;
        if (d[o + 3] < 128) return;
        r += d[o]; g += d[o + 1]; b += d[o + 2]; c++;
      };
      for (let x = 0; x < w; x++) { sumar(x, 0); sumar(x, h - 1); }
      for (let y = 1; y < h - 1; y++) { sumar(0, y); sumar(w - 1, y); }
      if (c) aplicar(`rgb(${Math.round(r / c)},${Math.round(g / c)},${Math.round(b / c)})`);
    } catch { /* canvas contaminado: queda el fondo por defecto */ }
  };
  if (window.requestIdleCallback) requestIdleCallback(tarea, { timeout: 500 }); else setTimeout(tarea, 0);
}

/* ── Galería: pista con scroll-snap (swipe en móvil), miniaturas en escritorio ── */
function galeria(p, etiqueta) {
  const imgs = p.imagenes;
  const n = imgs.length;
  const pista = el('div.gal__pista');
  const cont = n > 1 ? el('span.gal__cont', { 'aria-hidden': 'true', text: `1 / ${n}` }) : null;
  const puntos = n > 1 ? el('div.gal__puntos', { 'aria-hidden': 'true' }, imgs.map(() => el('span'))) : null;
  const thumbs = n > 1 ? el('div.gal__thumbs', { role: 'group', 'aria-label': 'Miniaturas' }) : null;
  let actual = 0;

  const marcar = (i) => {
    actual = i;
    if (cont) cont.textContent = `${i + 1} / ${n}`;
    puntos?.childNodes.forEach((d, j) => d.classList.toggle('on', j === i));
    thumbs?.querySelectorAll('.gal__thumb').forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
  };

  if (!n) {
    pista.append(el('div.gal__slide', {}, [imagenProducto(null, '', 'gal__img')]));
  }
  imgs.forEach((src, i) => {
    const img = el('img.gal__img', { src, alt: n > 1 ? `${p.titulo} (imagen ${i + 1} de ${n})` : p.titulo, decoding: 'async', draggable: 'false' });
    if (i > 0) img.setAttribute('loading', 'lazy');
    const slide = el('button.gal__slide', { type: 'button', 'aria-label': `Ampliar imagen${n > 1 ? ` ${i + 1} de ${n}` : ''}`, onclick: () => abrirVisor(imgs, i, p.titulo) }, [img]);
    // Zoom con mouse: la imagen sigue al puntero (el CSS lo activa solo con hover real)
    slide.addEventListener('mousemove', (e) => {
      const r = slide.getBoundingClientRect();
      img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    });
    slide.addEventListener('mouseleave', () => { img.style.transformOrigin = ''; });
    pista.append(slide);
    const thumb = thumbs ? el('button.gal__thumb', {
      type: 'button', 'aria-label': `Ver imagen ${i + 1}`,
      onclick: () => pista.scrollTo({ left: i * pista.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }),
    }, [el('img', { src, alt: '', loading: 'lazy' })]) : null;
    if (thumb) thumbs.append(thumb);
    // Fondo del slide (y miniatura) = color promedio del borde de la foto
    const pintar = () => muestrearBorde(img, (c) => { slide.style.backgroundColor = c; if (thumb) thumb.style.backgroundColor = c; });
    if (img.complete && img.naturalWidth) pintar(); else img.addEventListener('load', pintar, { once: true });
  });

  let raf;
  pista.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const i = Math.round(pista.scrollLeft / (pista.clientWidth || 1));
      if (i !== actual && i >= 0 && i < n) marcar(i);
    });
  }, { passive: true });
  marcar(0);

  return el('div.gal', {}, [
    thumbs,
    el('div.gal__escenario', {}, [pista, etiqueta, cont, puntos]),
  ]);
}

/* ── Piezas de la columna derecha ── */
function tiles(p) {
  const apertura = fichaValor(p, 'Apertura');
  const sistema = p.sistema || fichaValor(p, 'Sistema');
  const lista = [
    ['medidas', 'Medidas', medidasTexto(p)],
    ['material', 'Material', p.material],
    ['color', 'Color', p.color, true],
    ['vidrio', 'Vidrio', p.vidrio || fichaValor(p, 'Tipo de vidrio')],
    ['sistema', p.linea && sistema && p.linea !== sistema ? 'Línea / Sistema' : p.linea ? 'Línea' : 'Sistema', [...new Set([p.linea, sistema].filter(Boolean))].join(' · ')],
    ['apertura', 'Apertura', apertura],
  ].filter(([, , v]) => v).slice(0, 6);
  if (!lista.length) return null;
  return el('section.destacado', { 'aria-labelledby': 'h-dest' }, [
    el('h2.destacado__titulo', { id: 'h-dest', text: 'Lo destacado' }),
    el('ul.tiles', {}, lista.map(([ico, label, valor, conMuestra]) => el('li.tile', {}, [
      el('span.tile__ico', {}, [icono(ico)]),
      el('span.tile__txt', {}, [
        el('span.tile__label', { text: label }),
        el('span.tile__valor', {}, [conMuestra ? muestra(valor) : null, valor]),
      ]),
    ]))),
  ]);
}

function variantes(p) {
  if (p.variantes.length < 2) return null;
  const actual = p.variantes.find((v) => v.id === p.id);
  return el('div.vars', { role: 'group', 'aria-label': 'Variantes del producto' }, [
    el('p.vars__label', {}, ['Color: ', el('strong', { text: actual?.color ?? p.color ?? '—' })]),
    el('div.vars__lista', {}, p.variantes.map((v, i) => el('a.pill', {
      href: urlProducto(v.id), 'aria-current': v.id === p.id ? 'true' : null,
    }, [muestra(v.color), v.color ?? `Opción ${i + 1}`]))),
  ]);
}

function textos(p) {
  const link = `${location.origin}${urlProducto(p.id)}`;
  return {
    consulta: `Hola César Brítez, quisiera consultar precio y disponibilidad de: ${p.titulo}${p.color ? ` (${p.color})` : ''}.\n${link}`,
    link,
  };
}

function cajaCompra(p) {
  const { consulta } = textos(p);
  const ok = (ico, titulo, sub) => el('li', {}, [
    el('span.confianza__ico', {}, [icono(ico)]),
    el('span', {}, [el('strong', { text: titulo }), el('span', { text: sub })]),
  ]);
  return el('aside.compra', { 'aria-label': 'Consultar por este producto' }, [
    el('p.compra__titulo', { text: 'Consultá precio y disponibilidad' }),
    el('p.compra__sub', { text: 'Te respondemos por WhatsApp con el presupuesto para tu obra.' }),
    el('a.btn.btn--wa.btn--full', { href: waLink(consulta), target: '_blank', rel: 'noopener' }, [icono('wa', 'ico ico--btn'), 'Consultar por WhatsApp']),
    el('a.btn.btn--outline.btn--full', { href: '/#contacto', text: 'Pedir presupuesto' }),
    el('ul.confianza', {}, [
      ok('instalacion', 'Instalación con equipo propio', 'Sin terceros, de principio a fin'),
      ok('medidas', 'Medida exacta', 'Fabricamos a medida para cada obra'),
      ok('asesoramiento', 'Asesoramiento sin cargo', 'Te guiamos en la elección'),
    ]),
  ]);
}

function compartir(p) {
  const { link } = textos(p);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(link); }
    catch {
      const t = el('textarea', { readonly: '', 'aria-hidden': 'true', style: 'position:fixed;opacity:0' });
      t.value = link; document.body.append(t); t.select();
      try { document.execCommand('copy'); } catch { /* sin portapapeles */ }
      t.remove();
    }
    toast('Enlace copiado');
  };
  const nativo = () => navigator.share({ title: p.titulo, url: link }).catch(() => { /* cancelado */ });
  return el('div.compartir', {}, [
    el('span.compartir__label', { text: 'Compartir' }),
    typeof navigator.share === 'function' && el('button.compartir__btn', { type: 'button', 'aria-label': 'Compartir este producto', onclick: nativo }, [icono('compartir'), 'Compartir']),
    el('button.compartir__btn', { type: 'button', 'aria-label': 'Copiar enlace del producto', onclick: copiar }, [icono('enlace'), 'Copiar enlace']),
  ]);
}

/* ── Secciones inferiores ── */
const seccion = (titulo, hijos, clase = '') => el(`section.sec${clase}`, {}, [el('h2.sec__titulo', { text: titulo }), ...[].concat(hijos)]);

function checklist(p) {
  if (!p.caracteristicas.length) return null;
  return seccion('Lo que tenés que saber de este producto', el('ul.checks', {}, p.caracteristicas.map((c) =>
    el('li', {}, [el('span.checks__ico', {}, [icono('check')]), el('span', { text: c })]))));
}

function tablaTecnica(p) {
  const sistema = p.sistema || fichaValor(p, 'Sistema');
  const vidrio = p.vidrio || fichaValor(p, 'Tipo de vidrio');
  const grupos = [
    ['Generales', [['Tipo', p.tipo_abertura], ['Línea', p.linea], ['Sistema', sistema], ['Material', p.material], ['Color', p.color]]],
    ['Medidas', [['Ancho', p.ancho ? `${num(p.ancho)} cm` : null], ['Alto', p.alto ? `${num(p.alto)} cm` : null]]],
    ['Vidrio y accesorios', [['Vidrio', vidrio], ['Premarco', p.premarco ? 'Incluido' : null], ['Accesorios', p.accesorios?.length ? p.accesorios.join(', ') : null]]],
  ].map(([t, filas]) => [t, filas.filter(([, v]) => v)]);
  // "Más detalles": lo de la ficha que no repite lo ya mostrado
  const usados = new Set(grupos.flatMap(([, f]) => f.map(([k]) => norm(k))));
  if (vidrio) usados.add('tipo de vidrio');
  const mas = p.ficha.filter((f) => f.valor && !usados.has(norm(f.label))).map((f) => [f.label, f.valor]);
  grupos.push(['Más detalles', mas]);
  const visibles = grupos.filter(([, f]) => f.length);
  if (!visibles.length) return null;
  return seccion('Características técnicas', visibles.map(([t, filas]) => el('div.tec', {}, [
    el('h3.tec__grupo', { text: t }),
    el('table.tabla', {}, [el('tbody', {}, filas.map(([k, v]) =>
      el('tr', {}, [el('th', { scope: 'row', text: k }), el('td', { text: v })])))]),
  ])));
}

function descripcion(p) {
  return seccion('Descripción', el('p.sec__desc', { text: p.descripcion || 'Consultanos por los detalles de este producto: te asesoramos sin cargo.' }));
}

function video(p) {
  const emb = p.video_url ? embedVideo(p.video_url) : null;
  if (!emb) return null;
  return seccion('Video', el('div.video', {}, [
    el('iframe', { src: emb, title: `Video: ${p.titulo}`, allow: 'fullscreen; picture-in-picture', loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin' })]));
}

function franja() {
  const texto = 'Hola César Brítez, necesito una abertura a medida para mi obra.';
  return el('div.franja', {}, [el('div.container.franja__in', {}, [
    el('div.franja__txt', {}, [
      el('h2.franja__titulo', { text: '¿Necesitás otra medida?' }),
      el('p', { text: 'Fabricamos a medida para tu obra. Contanos qué necesitás y te asesoramos sin cargo.' }),
    ]),
    el('a.btn.btn--red', { href: waLink(texto), target: '_blank', rel: 'noopener' }, [icono('wa', 'ico ico--btn'), 'Escribinos por WhatsApp']),
  ])]);
}

/* ── Relacionados: carrusel horizontal ── */
async function relacionados(p) {
  const cont = document.getElementById('relacionados');
  try {
    const qs = new URLSearchParams({ excluir: p.id, limite: '8' });
    if (p.tipo_abertura) qs.set('tipo', p.tipo_abertura);
    const lista = await api(`/catalogo?${qs}`);
    if (!lista.length) return;
    const pista = el('div.carr__pista', { tabindex: '-1' }, lista.map(tarjeta));
    const paso = (dir) => pista.scrollBy({ left: dir * pista.clientWidth * 0.85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const prev = el('button.carr__flecha.carr__flecha--prev', { type: 'button', 'aria-label': 'Anterior', onclick: () => paso(-1) }, [icono('izq')]);
    const next = el('button.carr__flecha.carr__flecha--next', { type: 'button', 'aria-label': 'Siguiente', onclick: () => paso(1) }, [icono('der')]);
    const estado = () => {
      prev.disabled = pista.scrollLeft < 4;
      next.disabled = pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4;
    };
    pista.addEventListener('scroll', estado, { passive: true });
    window.addEventListener('resize', estado);
    cont.replaceChildren(el('div.container', {}, [
      el('h2.carr__titulo', { text: 'También te puede interesar' }),
      el('div.carr', {}, [prev, pista, next]),
    ]));
    cont.hidden = false;
    estado();
  } catch { /* opcional: sin relacionados no pasa nada */ }
}

/* ── SEO ── */
function seo(p) {
  const desc = (p.descripcion ?? `${p.titulo}. Consultá precio y disponibilidad por WhatsApp.`).replace(/\s+/g, ' ').trim().slice(0, 160);
  const titulo = `${p.titulo} — César Brítez Aberturas`;
  document.title = titulo;
  const set = (sel, v) => document.querySelector(sel)?.setAttribute('content', v);
  set('meta[name="description"]', desc);
  set('meta[property="og:title"]', titulo);
  set('meta[property="og:description"]', desc);
  const img = p.imagenes[0];
  const imgAbs = img ? new URL(img, location.origin).href : null;
  if (imgAbs) set('meta[property="og:image"]', imgAbs);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.titulo,
    description: desc, brand: { '@type': 'Brand', name: 'César Brítez Aberturas' },
  };
  if (imgAbs) ld.image = [imgAbs];
  if (p.categoria || p.tipo_abertura) ld.category = p.categoria || p.tipo_abertura;
  document.getElementById('ld-producto')?.remove();
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.id = 'ld-producto';
  s.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
  document.head.append(s);
}

function render(p) {
  // Normaliza datos de la API: solo imágenes de rutas/orígenes permitidos
  p.imagenes = (Array.isArray(p.imagenes) ? p.imagenes : []).filter(imagenSegura);
  p.caracteristicas ??= []; p.ficha ??= []; p.variantes ??= []; p.accesorios ??= [];
  seo(p);

  const tipoUrl = p.tipo_abertura ? `/catalogo.html?tipo=${encodeURIComponent(p.tipo_abertura)}` : null;
  const sub = [p.linea && `Línea ${p.linea}`, p.material].filter(Boolean).join(' · ');
  const sep = () => el('span.migas__sep', { 'aria-hidden': 'true', text: '›' });
  const etiqueta = badge(p.etiqueta);
  etiqueta?.classList.add('gal__badge');

  raiz.replaceChildren(
    el('nav.migas', { 'aria-label': 'Ruta de navegación' }, [
      el('a.migas__inicio', { href: '/', 'aria-label': 'Inicio' }, [icono('inicio'), el('span', { text: 'Inicio' })]),
      sep(), el('a', { href: '/catalogo.html', text: 'Catálogo' }),
      tipoUrl && sep(), tipoUrl && el('a', { href: tipoUrl, 'aria-current': 'page', text: p.tipo_abertura }),
    ]),
    el('article.ficha', {}, [
      el('div.ficha__info', {}, [
        el('header.ficha__cab', {}, [
          p.tipo_abertura && el('span.chip-tipo', { text: p.tipo_abertura }),
          el('h1.ficha__titulo', { text: p.titulo }),
          sub && el('p.ficha__sub', { text: sub }),
        ]),
        el('div.ficha__resto', {}, [tiles(p), variantes(p), cajaCompra(p), compartir(p)]),
      ]),
      galeria(p, etiqueta),
    ]),
    el('div.secciones', {}, [checklist(p), tablaTecnica(p), descripcion(p), video(p)]),
  );
  document.getElementById('franja').replaceChildren(franja());

  // Barra fija inferior (móvil)
  document.querySelector('.barra')?.remove();
  const { consulta } = textos(p);
  document.body.append(el('div.barra', { role: 'region', 'aria-label': 'Consultar por este producto' }, [
    el('a.btn.btn--wa', { href: waLink(consulta), target: '_blank', rel: 'noopener' }, [icono('wa', 'ico ico--btn'), 'Consultar por WhatsApp']),
    el('a.btn.btn--outline', { href: '/#contacto', text: 'Presupuesto' }),
  ]));
  document.body.classList.add('con-barra');
  relacionados(p);
}

if (!id) {
  noEncontrado('Producto no encontrado', 'El enlace no es válido.');
} else {
  api(`/catalogo/${encodeURIComponent(id)}`)
    .then(render)
    .catch((e) => e.status === 404
      ? noEncontrado('Producto no encontrado', 'Puede que ya no esté publicado en el catálogo.')
      : noEncontrado('No pudimos cargar el producto', 'Probá de nuevo en unos minutos.'));
}
