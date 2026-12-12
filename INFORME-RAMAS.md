# Informe: ¿es mejor lo de las otras ramas?

**Fecha:** 2026-12-12 · **Pregunta:** ¿el trabajo de las otras ramas es mejor o peor que el de `main`?
**Qué he hecho:** mirar las cuatro ramas abiertas, contar y comparar. **Sin borrar ni cambiar nada.**

---

## Antes de nada: no hay ninguna rama que empiece por «modelo»

Las ramas que hay abiertas son estas:

| PR  | Rama                        | Fecha | Título                                          |
| --- | --------------------------- | ----- | ----------------------------------------------- |
| #1  | `arena/b42cfd2a-web-comite` | 6 dic | Create trilingual strike information website    |
| #2  | `arena/01e8e0fa-web-comite` | 6 dic | Build multilingual committee website foundation |
| #3  | `arena/9d339998-web-comite` | 7 dic | CCV: sistema visual y prototipo bilingüe        |
| #7  | `arena/382e78bf-web-comite` | 8 dic | Publish CCV Astro site on GitHub Pages          |

Todas son de la **primera fase**. La más reciente es del 8 de diciembre; el
trabajo de `main` va del 11–12 de diciembre. **Es decir: `main` ya es la
continuación de aquello.** Las cuatro son intentos anteriores y paralelos.

> Hay también una rama local llamada `copia-parasita`. Es una copia de `main`
> en un punto anterior (el mismo commit base), no una propuesta distinta.

---

## Respuesta directa

**No, no son mejores. Ni de lejos.**

Pero tienen **una cosa que sí vale la pena** (el punto 4) y otra que conviene
leer (el punto 5). No son basura: son un borrador bueno que se quedó a mitad.

---

## 1. Los números

|                                     | `main` (lo que hay) | PR #7 (la mejor de las cuatro) |
| ----------------------------------- | ------------------- | ------------------------------ |
| Archivos                            | **373**             | 100                            |
| Archivos de código                  | **189**             | 61                             |
| Backend (base de datos, API, panel) | **94**              | **0**                          |
| Pruebas automáticas                 | **45**              | 2                              |
| Idiomas                             | 2 (CA/ES)           | 2 (CA/ES)                      |
| Funciona sin ti                     | **Sí**              | No                             |

**La diferencia no es de tamaño, es de tipo.** Las cuatro PRs son un **escaparate**:
páginas que se ven muy bien y no hacen nada. `main` es una **aplicación**: guarda
suscripciones, manda correos, tiene panel con contraseña, aprueba comunicados
entre tres personas y publica solo.

Ninguna de las cuatro tiene una sola línea de servidor:

```
PR #1 → 0 archivos de API/servidor
PR #2 → 0
PR #3 → 0
PR #7 → 0
main  → 94
```

---

## 2. Qué hace `main` que ellas no pueden hacer

- Que alguien **se apunte** y reciba un correo de confirmación.
- Que alguien **entre al panel** con contraseña o con enlace.
- Que un comunicado necesite **tres «sí»** de personas distintas antes de salir.
- Que se genere el **PDF A4** de cada comunicado, igual para todos.
- Que el **chat** conteste con IA (o con respuestas preparadas si no hay clave).
- Que la web **avise** de lo que le falta, en su propia página.
- Que un fallo de configuración **se explique** en vez de dejar una pantalla en blanco.

Todo eso, en las cuatro PRs, está **simulado o no existe**.

---

## 3. Lo que ellas tienen y nosotros no (y por qué no lo tenemos)

| Cosa                          | Dónde | ¿Merece la pena?                                                                                                                                           |
| ----------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Inglés** (10 páginas)       | PR #2 | **Discutible.** Tú pediste catalán y castellano. Añadir inglés son 10 páginas más que mantener y traducir a mano. Si algún día hace falta, se añade.       |
| **RSS / Atom** de comunicados | PR #2 | **Poco.** Sirve para que un lector de noticias avise. Con el correo de suscripción ya cubierto, es un extra.                                               |
| **`security.txt`**            | PR #2 | **Casi nada.** Es un archivo que dice a dónde avisar de un fallo de seguridad. El suyo **está vacío**: no hay correo. Nosotros tampoco tenemos correo aún. |
| **CSS de impresión**          | PR #2 | **No hace falta.** Nosotros generamos **PDF de verdad** con Chromium, que es mejor que imprimir la página.                                                 |
| **`validate-content.mjs`**    | PR #7 | **No hace falta.** Nuestro `[content-guard]` ya valida el contenido, y más estricto.                                                                       |
| **`check-launch.mjs`**        | PR #2 | **Poco.** Comprueba que las rutas existan antes de publicar. Nuestro `enlaces.test.ts` ya recorre el `dist/` real y busca enlaces rotos.                   |

Resumen de esa tabla: **no hay nada urgente que copiar**. Lo que tienen de más
o no lo necesitas, o `main` ya lo hace mejor por otra vía.

---

## 4. Lo único que SÍ vale la pena: `PENDENTS.md`

La PR #2 trae un documento con **26 decisiones pendientes** ordenadas, cada una
con quién tiene que resolverla y dónde impacta. Ejemplos reales que están ahí y
que **no están en `main` de forma tan clara**:

- **P-05**: autorización de las familias para apellidos y fotos. _«No publicar
  apellidos completos ni fotos hasta tener permiso escrito por persona.»_
- **P-16**: **quién es el responsable del tratamiento de datos**. La comisión no
  es una persona jurídica. Esto hay que resolverlo **antes** de recoger datos.
- **P-17**: revisión del aviso legal y de privacidad **por el centro**.
- **P-04**: quién es el **adulto titular** de las cuentas, dominios y
  recuperación. Sin esa persona, no hay continuidad cuando cambie el curso.
- **P-23**: apuntar la **fecha de renovación** del dominio, para que no caduque.

**Esto no es código: es la lista de lo que hay que decidir tú y el centro.** Y es
el tipo de cosa que se olvida y luego duele. Yo la aprovecharía.

---

## 5. Y una advertencia honesta sobre el diseño

La PR #3 se llama «sistema visual y prototipo» y la #7 tiene una estructura de
componentes muy ordenada (`Button`, `Field`, `Grid`, `Rule`, `Text`…).

**Tú me dijiste que el diseño no te convence.** Y me dijiste que se arregla
después. Pues bien: **esas ramas son precisamente el sitio donde hay más
variedad visual que mirar** cuando llegue ese momento. No para copiar el código
(es incompatible con el nuestro), sino para **ver opciones**.

No las cerraría todavía por eso.

---

## 6. Lo que yo haría

1. **Dejar `main` como está.** Es el bueno, y funciona.
2. **Copiar `PENDENTS.md`** (adaptado): la lista de decisiones que dependen de ti
   y del centro. Es lo único con valor inmediato.
3. **No cerrar las PRs #2 y #7** hasta decidir el diseño: son un catálogo de
   ideas visuales.
4. **Cerrar #1 y #3** cuando quieras: la #1 usa `[locale]` (una sola plantilla
   para los tres idiomas) y la #3 es un prototipo de una sola página. No aportan
   nada que no esté ya.

---

## 7. La frase corta

> Las otras ramas son **un buen borrador de escaparate**. `main` es **la tienda
> abierta**. No hay comparación posible: una se mira, la otra se usa.

Lo único que me llevaría de ellas es **la lista de decisiones pendientes**, y
porque esa lista no la tiene nadie más.
