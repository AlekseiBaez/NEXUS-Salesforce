# Nexus · Sistema de diseño

Consultoría de ventas para logística. El tono es cálido y vendedor, sobre una base de confianza (navy). Las escenas son logísticas: camiones, cajas, agendas.

## Color
| Token | Claro | Uso |
|---|---|---|
| `--ink` / `--navy` | #13233F | Texto principal, hero, secciones oscuras |
| `--orange` | #FF6A1A | CTA principal, acentos, datos clave. Un solo CTA naranja por vista |
| `--sun` | #FFC23D | Resaltados en fondo oscuro, chips, garantía |
| `--mint` | #13A887 | Confirmación: cita confirmada, checks, WhatsApp |
| `--bg` | #FFF9F4 | Fondo de página |
| `--soft` | #FFE9DA | Bandas alternas |
| `--line` | #EADFD6 | Bordes |
| `--muted` | #5B6880 | Texto secundario |

El modo oscuro se define con `prefers-color-scheme` y con `[data-theme]`.

## Tipografía
- **Bricolage Grotesque** 700–800: titulares y números grandes, con tracking −0.02em.
- **DM Sans** 400–700: texto y botones.
- **JetBrains Mono** 600: kickers en mayúsculas, horas, cifras tabulares.

Escala: h1 `clamp(2.5rem,6vw,4.6rem)`, h2 `clamp(1.9rem,3.8vw,2.9rem)`, h3 1.3rem, cuerpo 17px/1.6.

## Profundidad
- `--sh-1`: tarjetas en reposo.
- `--sh-2`: tarjetas en hover y bloques destacados.
- `--sh-3`: elementos flotantes sobre foto, como las tarjetas de UI del hero.
- Fondos oscuros: degradado navy con brillos radiales naranja y menta, retícula enmascarada y grano (`.grain`).
- Las tarjetas suben 6px en hover. El plan destacado está elevado 10px.

## Componentes
- **Botón:** `.btn-orange` (degradado y sombra de color) o `.btn-line`, siempre en forma de píldora.
- **Tarjeta:** radio de 20–22px, borde `--line` y `--sh-1`.
- **Tarjeta de segmento:** filete superior con degradado de naranja a sol.
- **Kicker:** mono, mayúsculas y naranja (sol cuando va sobre navy).
- **Tarjetas de UI flotantes:** fondo blanco, radio de 18px y `--sh-3`. Representan el producto: agenda, confirmación y contador.
- **Foto:** contenedor con `--img` y degradado inferior para que el texto se lea. Si la imagen no carga, se ve el degradado navy.

## Fotos (carpeta `img/`)
- `hero-almacen.jpg`: centro de distribución al amanecer.
- `ejecutiva.jpg`: ejecutiva de ventas al teléfono.
- `cierre.jpg`: apretón de manos en bodega.

Las fotos van en 16:9, con 1600px de ancho como mínimo y en JPG de calidad 80.

## Voz
- Se habla de tú y se enfoca en el resultado del cliente (agenda llena), no en nosotros.
- La garantía y el precio se dicen con cifras concretas.
- No se publican cifras sin respaldo: los datos faltantes no se muestran.
