"""
REGENERAR LOS ICONOS DE PRETTY ROOM
===================================
Úsalo cuando agregues un ícono nuevo (una clase "ti-algo") y en la página
aparezca un cuadrito vacío en su lugar.

Qué hace:
  1. Busca en todos los .html y Js/*.js las clases "ti-..." que se usan.
  2. Recorta la fuente completa de Tabler (tabler-icons.woff2, en esta
     carpeta) dejando SOLO esos íconos.
  3. Reescribe Fonts/tabler-icons-subset.woff2 y Css/iconos.css.

Requisito (una sola vez):
    py -m pip install fonttools brotli

Cómo correrlo, desde la carpeta del proyecto (Pretty Web):
    py _herramientas/iconos/regenerar_iconos.py

Después: sube el número ?v= de iconos.css en los HTML y haz firebase deploy.

Para ver los nombres de íconos disponibles: https://tabler.io/icons
(esta fuente es la versión 2.47.0 de Tabler).
"""
import os
import re
import glob
import hashlib

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))

# 1) iconos usados en el sitio
usados = set()
for ruta in glob.glob(os.path.join(RAIZ, "*.html")) + glob.glob(os.path.join(RAIZ, "Js", "*.js")):
    texto = open(ruta, encoding="utf-8", errors="ignore").read()
    usados.update(re.findall(r"\bti-[a-z0-9]+(?:-[a-z0-9]+)*", texto))

# 2) codigos de cada icono en la fuente completa
css = open(os.path.join(AQUI, "tabler-icons.min.css"), encoding="utf-8").read()
mapa = {}
for m in re.finditer(r'([^{}]+)\{content:\s*"\\([0-9a-fA-F]+)"\s*\}', css):
    for s in m.group(1).split(","):
        n = re.match(r"\s*\.(ti-[a-z0-9-]+):before", s)
        if n:
            mapa[n.group(1)] = m.group(2).lower()
base = re.search(r"\.ti\{[^}]*\}", css).group(0)

validos = sorted(u for u in usados if u in mapa)
faltan = sorted(u for u in usados if u not in mapa)

print(f"Íconos usados en el sitio: {len(usados)}")
if faltan:
    print("\nATENCIÓN: estos íconos NO existen en Tabler 2.47.0 y se verán vacíos.")
    print("Revisa el nombre en https://tabler.io/icons o cámbialo por otro:")
    for f in faltan:
        print(f"   - {f}")

# 3) recortar la fuente
from fontTools import subset

opts = subset.Options()
opts.flavor = "woff2"
opts.layout_features = []
opts.name_IDs = ["*"]
opts.notdef_outline = True
fuente = subset.load_font(os.path.join(AQUI, "tabler-icons.woff2"), opts)
sub = subset.Subsetter(opts)
sub.populate(unicodes=sorted({int(mapa[u], 16) for u in validos}))
sub.subset(fuente)

salida_font = os.path.join(RAIZ, "Fonts", "tabler-icons-subset.woff2")
os.makedirs(os.path.dirname(salida_font), exist_ok=True)
subset.save_font(fuente, salida_font, opts)

# Huella del contenido: la fuente se guarda en cache por un año, asi que si
# cambia (icono nuevo) su URL tambien tiene que cambiar, o los visitantes
# que ya la tenian seguirian viendo la vieja.
huella = hashlib.sha1(open(salida_font, "rb").read()).hexdigest()[:8]

reglas = "\n".join(f'.{u}:before{{content:"\\{mapa[u]}"}}' for u in validos)
css_out = f"""/* ===========================
   PRETTY ROOM - ICONOS.CSS  (archivo GENERADO, no editar a mano)
   Subconjunto de Tabler Icons v2.47.0 con SOLO los {len(validos)} íconos que usa
   el sitio (la fuente completa trae más de 5.000 y pesa 760 KB).
   Para agregar íconos: _herramientas/iconos/regenerar_iconos.py
   =========================== */
@font-face {{
  font-family: "tabler-icons";
  font-style: normal;
  font-weight: 400;
  font-display: block;
  src: url("../Fonts/tabler-icons-subset.woff2?v={huella}") format("woff2");
}}
{base}
{reglas}
"""
open(os.path.join(RAIZ, "Css", "iconos.css"), "w", encoding="utf-8").write(css_out)

print(f"\nListo: {len(validos)} íconos (huella de la fuente: {huella})")
print(f"  Fonts/tabler-icons-subset.woff2  ({os.path.getsize(salida_font) // 1024} KB)")
print(f"  Css/iconos.css")
print("\nAhora sube el ?v= de iconos.css en los HTML y haz firebase deploy.")
