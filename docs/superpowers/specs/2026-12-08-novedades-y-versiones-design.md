# Novedades y versiones

Fecha: 2026-12-08. Petición de Mario Encinar: «deberíamos tener una pestaña de novedades visible
para cada versión que liberamos y versionarla/taggearla a su vez». Diseño aprobado en la conversación.

## Objetivo

Que quien visita el curso vea qué versión está usando y qué ha cambiado en cada una, y que cada
versión publicada corresponda a una etiqueta de git y a una publicación en GitHub.

No-objetivos: generar las novedades a partir de los commits; añadir Novedades al mapa de la portada
(tiene cinco posiciones fijas); un paso de compilación.

## Enfoques considerados

1. **Página Markdown del curso + número en un módulo, atados por un test** (elegido). Sigue el
   patrón de las demás páginas (`docs/<lang>/curso/*.md` + `PAGES`), no añade compilación y el test
   impide publicar con números desparejados.
2. `CHANGELOG.md` en la raíz, enlazado desde el sitio. Descartado: no es bilingüe y saca al lector
   del curso.
3. Leer las publicaciones de GitHub desde el navegador. Descartado: depende de una API externa y
   de su límite de peticiones, y no funciona sirviendo la carpeta en local.

## Diseño

- `docs/es/curso/novedades.md` y `docs/en/curso/novedades.md`: una sección `## X.Y.Z · AAAA-MM-DD`
  por versión, la más reciente arriba. Entrada `novedades` en `PAGES` (aparece en la barra lateral).
- `lib/version.js` exporta `VERSION`; `lib/shell.js` lo pinta como `vX.Y.Z` en el enlace
  `#site-version` de la cabecera, que lleva a `#/novedades`.
- `tests/version.test.js`: `package.json`, `VERSION` y la primera sección de las dos páginas
  coinciden; las dos páginas listan las mismas versiones y fechas, en orden descendente.
- Numeración: `X` cambia con la estructura del curso, `Y` con experimentos o funciones nuevas, `Z`
  con arreglos.
- Publicar una versión: pasos en el README (sección, número, fusionar, etiqueta, publicación en
  GitHub con el texto de la sección).

## Versiones hacia atrás

| Versión | Commit | Fecha |
| - | - | - |
| 1.0.0 | `c97c292` (curso completo y arreglos de móvil) | 2026-11-10 |
| 1.1.0 | `5c8be35` (predice primero, CSV, tres experimentos nuevos, estadísticas) | 2026-11-26 |

La 1.2.0 es la primera con este procedimiento: esta página y la licencia MIT. Las etiquetas
`v1.0.0` y `v1.1.0` se crean al fusionar; la fecha de la 1.2.0 se ajusta al día en que se publique.
