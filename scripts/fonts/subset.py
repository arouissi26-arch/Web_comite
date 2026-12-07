"""
scripts/fonts/subset.py — recorta los ejes de las fuentes autoalojadas.

POR QUÉ: Archivo y Newsreader son variables completos (wght 100–900,
wdth 62–125). La web sólo usa wght 600–900 y wdth 62–100 en Archivo, y
wght 400–600 en Newsreader. Conservar ejes que no se usan cuesta ~90 KB por
archivo. Recortarlos deja los mismos glifos y las mismas métricas con la
mitad de bytes (medido: 88 KB → 44,6 KB y 56,7 KB → 38,5 KB).

CÓMO: requiere fonttools + brotli. No es dependencia del build: las fuentes
recortadas ESTÁN en el repositorio (/public/fonts), así que quien clone el
proyecto no necesita Python. Este script está para poder regenerarlas.

    python3 -m venv .venv && .venv/bin/pip install fonttools brotli
    npm i            # para tener los paquetes @fontsource en node_modules
    .venv/bin/python scripts/fonts/subset.py

Salida verificada tras el recorte (los tests de § 5 de DESIGN.md):
 · tnum sigue dando 440 uds a wdth 62 / wght 900
 · la anchura media de UI a wdth 100 / wght 600 no cambia (0,46 em)
 · la cobertura catalana del subset latin no cambia
"""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'node_modules', '@fontsource-variable')
DST = os.path.join(ROOT, 'public', 'fonts')

JOBS = [
    ('archivo/files/archivo-latin-wdth-normal.woff2',
     'archivo-variable-wdth-latin.woff2', {'wght': (600, 900), 'wdth': (62, 100)}),
    ('archivo/files/archivo-latin-ext-wdth-normal.woff2',
     'archivo-variable-wdth-latin-ext.woff2', {'wght': (600, 900), 'wdth': (62, 100)}),
    ('newsreader/files/newsreader-latin-wght-normal.woff2',
     'newsreader-variable-latin.woff2', {'wght': (400, 600)}),
    ('newsreader/files/newsreader-latin-ext-wght-normal.woff2',
     'newsreader-variable-latin-ext.woff2', {'wght': (400, 600)}),
]


def main() -> int:
    os.makedirs(DST, exist_ok=True)
    for rel_src, rel_dst, axes in JOBS:
        src = os.path.join(SRC, rel_src)
        dst = os.path.join(DST, rel_dst)
        if not os.path.exists(src):
            print(f'  falta {src}: ejecuta `npm i` primero', file=sys.stderr)
            return 1
        font = TTFont(src)
        inst = instantiateVariableFont(font, axes, inplace=False)
        inst.flavor = 'woff2'
        inst.save(dst)
        print(f'  {rel_dst:46} {os.path.getsize(src) // 1024:3} KB -> {os.path.getsize(dst) // 1024:3} KB')
    print('  hecho. Verifica con: npx astro build')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
