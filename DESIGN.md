# Nexus · Sistema de diseño

Consultoría de ventas para logística. El tono es cálido y vendedor, sobre una base de confianza (navy). Las escenas son logísticas: camiones, cajas, agendas.

## Dirección (v3, 30 nov 2026)
Consultoría B2B limpia. Fondo blanco y gris claro, texto azul marino y un solo acento naranja reservado para acciones. La fotografía real es la protagonista. Sin texturas, sin degradados llamativos, sin ilustraciones.

## Color
| Token | Claro | Uso |
|---|---|---|
| `--ink` / `--navy` | #0F1B2D | Texto, garantía y contacto (bloques oscuros) |
| `--accent` | #E8611A | Botones principales, números de paso, detalle del titular |
| `--accent-text` | #C24E0F | Texto naranja pequeño (eyebrows) con contraste AA |
| `--ok` | #12936F | Checks y "califica" |
| `--bg` / `--surface` | #FFFFFF / #F6F7F9 | Fondo y bandas alternas |
| `--line` | #E4E7EC | Bordes |
| `--muted` | #5A6474 | Texto secundario |

El modo oscuro se define con `prefers-color-scheme` y con `[data-theme]`.

## Tipografía
- **Manrope** 700–800: titulares y precios, con tracking −0.025em.
- **Inter** 400–600: texto, botones y etiquetas.

## Componentes
- **Botón:** radio de 10px. El naranja sólido es el principal y el borde gris el secundario. Un solo botón naranja por vista.
- **Tarjeta:** radio de 16px, borde `--line` y sombra suave `--sh-1`. El elemento destacado lleva `--sh-2`.
- **Diagrama de proceso:** 6 nodos sobre una línea (vertical en celular), cada uno con su tiempo. Debajo va el filtro de calificación con las dos salidas: califica o no califica.
- **Tabla del plan:** muestra qué incluye cada plan, seguida de "Cómo arrancamos" en 4 hitos.

## Fotos (carpeta `img/`)
Fotos reales de Unsplash que eligió Aleksei. Van integradas como fondo de las secciones, con una capa azul marino encima para que el texto se lea; nunca en un bloque aparte.
- `hero.jpg`: carretera con tráileres. Logo del remolque difuminado.
- `online.jpg`: sala de juntas con laptops y pantalla.
- `presencial.jpg`: equipo en una mesa tomando notas.
- `almacen.jpg`: racks con tarimas; es el fondo de la garantía.
- `contacto.jpg`: tráiler al atardecer, recortado sin el logo del guardafango.

No se usa la foto del repartidor porque tiene texto en coreano. Las fotos se exportan en JPG progresivo de 1600 a 2000px y pesan menos de 270 KB.

## Voz
- Se habla de tú y se enfoca en el resultado del cliente (agenda llena), no en nosotros.
- La garantía y el precio se dicen con cifras concretas.
- No se publican cifras sin respaldo: los datos faltantes no se muestran.
