# Pruebas de las reglas de Firestore

Corren en el **emulador** de Firebase (en tu computadora). Nunca tocan la base real.

Requisitos: Node.js, Java y `firebase-tools` (ya instalados en la compu de Mateo).

```
cd "_herramientas/pruebas-reglas"
npm install
npm run prueba
```

Al final dice `Resultado: N correctas, 0 con problema`. Si algo sale con ✘, no publiques
las reglas (`firebase deploy`) hasta arreglarlo.

Cada vez que cambies `_herramientas/firestore.rules` o lo que la página escribe en
`Js/firebase.js`, agrega o ajusta un caso en `prueba-reglas.mjs` y vuelve a correrlas.
