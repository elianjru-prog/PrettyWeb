// Pruebas de las reglas de Firestore de Pretty Room (en el EMULADOR, nunca en la base real).
// Cómo correrlas: ver README.md en esta carpeta.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import {
  doc, setDoc, getDoc, getDocs, collection, writeBatch, serverTimestamp, deleteDoc, Timestamp
} from 'firebase/firestore';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const reglas = readFileSync(process.env.REGLAS || path.join(aqui, '..', 'firestore.rules'), 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-pretty-room', firestore: { rules: reglas } });

let ok = 0, mal = 0;
async function caso(nombre, esperado, fn) {
  try {
    await (esperado ? assertSucceeds(fn()) : assertFails(fn()));
    ok++; console.log(`  ✔ ${esperado ? 'PERMITE' : 'BLOQUEA'}  ${nombre}`);
  } catch (e) {
    mal++; console.log(`  ✘ ${esperado ? 'debía PERMITIR' : 'debía BLOQUEAR'}  ${nombre}\n      ${String(e.message || e).split('\n')[0]}`);
  }
}

// --- Usuarios de prueba ---
const ctx = (uid, email, verificado = true) => env.authenticatedContext(uid, { email, email_verified: verificado }).firestore();
const ana   = ctx('ana', 'ana@ejemplo.com');
const bea   = ctx('bea', 'bea@ejemplo.com');
const nueva = ctx('nueva', 'Nueva@Ejemplo.com');
const goo   = ctx('goo', 'goo@gmail.com');
const admin = ctx('adm', 'prettyroomrd@gmail.com');
const adminSinVerificar = ctx('adm2', 'prettyroomrd@gmail.com', false);
const anon  = env.unauthenticatedContext().firestore();

// --- Datos iniciales (sin reglas) ---
const hace = ms => Timestamp.fromMillis(Date.now() - ms);
await env.withSecurityRulesDisabled(async c => {
  const db = c.firestore();
  await setDoc(doc(db, 'usuarios/ana'), { uid: 'ana', nombre: 'Ana', email: 'ana@ejemplo.com', rol: 'cliente', puntos: 100 });
  await setDoc(doc(db, 'usuarios/bea'), { uid: 'bea', nombre: 'Bea', email: 'bea@ejemplo.com', rol: 'cliente', puntos: 50, ultimoPedido: hace(120000), ultimoCanje: hace(60000) });
  await setDoc(doc(db, 'ventas/v1'), { total: 1500 });
  await setDoc(doc(db, 'suscriptores/ya_existe_com'), { email: 'ya@existe.com', origen: 'newsletter' });
});

// --- Lo que hace la página (igual que Js/firebase.js) ---
const productosDemo = [{ id: 'eucerin-x', nombre: 'Crema', marca: 'Eucerin', precio: 1500, cantidad: 1, imagen: 'Img/productos/x.webp' }];
let sec = 0;
const nuevoId = p => p + Date.now() + (sec++);
function pedidoBatch(db, uid, email, { extra = {}, conMarca = true, uidDoc = uid } = {}) {
  const id = nuevoId('P');
  const data = { id, uid: uidDoc, email, productos: productosDemo, total: 1500, estado: 'pendiente', fecha: new Date().toISOString(), ...extra };
  const b = writeBatch(db);
  b.set(doc(db, 'usuarios', uid, 'pedidos', id), data);
  b.set(doc(db, 'pedidos', id), data);
  if (conMarca) b.set(doc(db, 'usuarios', uid), { ultimoPedido: serverTimestamp() }, { merge: true });
  return { id, commit: () => b.commit() };
}
async function canjeBatch(db, uid, email, costo, { descontar = costo, extra = {}, costoCampo = costo } = {}) {
  const snap = await getDoc(doc(db, 'usuarios', uid));
  const actual = snap.data().puntos;
  const id = nuevoId('CJ'), mov = nuevoId('M');
  const data = { id, uid, email, producto: 'Eucerin - Crema', refId: 'prod:eucerin-x', costoPuntos: costoCampo, estado: 'pendiente', fecha: new Date().toISOString(), ...extra };
  const b = writeBatch(db);
  b.set(doc(db, 'usuarios', uid), { puntos: actual - descontar, ultimoCanje: serverTimestamp() }, { merge: true });
  b.set(doc(db, 'usuarios', uid, 'puntos', mov), { id: mov, cantidad: -costo, motivo: 'Canje: Crema', fecha: new Date().toISOString() });
  b.set(doc(db, 'canjes', id), data);
  b.set(doc(db, 'usuarios', uid, 'canjes', id), data);
  return b.commit();
}

console.log('\n== Flujos normales de la página (deben PERMITIRSE)');
await caso('registro con correo (perfil nuevo, sin puntos)', true, () => setDoc(doc(nueva, 'usuarios/nueva'), {
  uid: 'nueva', nombre: 'Nueva', apellido: 'Clienta', email: 'nueva@ejemplo.com', telefono: '8095551234',
  marketing: true, creadoEn: new Date().toISOString(), rol: 'cliente' }));
await caso('perfil al entrar con Google', true, () => setDoc(doc(goo, 'usuarios/goo'), {
  uid: 'goo', nombre: 'Goo', apellido: '', email: 'goo@gmail.com', telefono: '', marketing: false,
  creadoEn: new Date().toISOString(), rol: 'cliente', proveedor: 'google' }));
await caso('newsletter sin cuenta', true, () => setDoc(doc(anon, 'suscriptores/maria_correo_com'),
  { email: 'maria@correo.com', nombre: '', origen: 'newsletter', fecha: new Date().toISOString() }, { merge: true }));
await caso('newsletter al registrarse (con sesión)', true, () => setDoc(doc(nueva, 'suscriptores/nueva_ejemplo_com'),
  { email: 'nueva@ejemplo.com', nombre: 'Nueva', origen: 'registro', fecha: new Date().toISOString() }, { merge: true }));
await caso('editar perfil (nombre, celular, dirección)', true, () => setDoc(doc(ana, 'usuarios/ana'),
  { nombre: 'Ana María', telefono: '8095550000', direccion: 'Calle 1, La Vega', email: 'ana@ejemplo.com', actualizado: new Date().toISOString() }, { merge: true }));
await caso('perfil → copia en suscriptores/{uid}', true, () => setDoc(doc(ana, 'suscriptores/ana'),
  { email: 'ana@ejemplo.com', nombre: 'Ana María', telefono: '8095550000', origen: 'registro', actualizado: new Date().toISOString() }, { merge: true }));
await caso('clienta recién registrada (sin campo "puntos") edita su perfil', true, () => setDoc(doc(nueva, 'usuarios/nueva'),
  { nombre: 'Nueva C.', telefono: '8095559999', direccion: 'La Vega', email: 'nueva@ejemplo.com', actualizado: new Date().toISOString() }, { merge: true }));
await caso('clienta recién registrada (sin campo "puntos") hace su primer pedido', true, pedidoBatch(nueva, 'nueva', 'Nueva@Ejemplo.com').commit);
await caso('pedido de alguien sin perfil todavía (se crea en el mismo lote)', true, () => {
  const db = ctx('sinperfil', 'sinperfil@ejemplo.com');
  const id = nuevoId('P');
  const data = { id, uid: 'sinperfil', email: 'sinperfil@ejemplo.com', productos: productosDemo, total: 1500, estado: 'pendiente', fecha: new Date().toISOString() };
  const b = writeBatch(db);
  b.set(doc(db, 'usuarios/sinperfil/pedidos', id), data);
  b.set(doc(db, 'pedidos', id), data);
  b.set(doc(db, 'usuarios/sinperfil'), { uid: 'sinperfil', rol: 'cliente', ultimoPedido: serverTimestamp() }, { merge: true });
  return b.commit();
});
const p1 = pedidoBatch(ana, 'ana', 'ana@ejemplo.com');
await caso('hacer un pedido', true, p1.commit);
await caso('cancelar su pedido pendiente', true, async () => {
  await setDoc(doc(ana, 'usuarios/ana/pedidos', p1.id), { estado: 'cancelado', actualizado: new Date().toISOString() }, { merge: true });
  await setDoc(doc(ana, 'pedidos', p1.id), { estado: 'cancelado', actualizado: new Date().toISOString() }, { merge: true });
});
await caso('pedido de alguien cuyo último pedido fue hace 2 min', true, pedidoBatch(bea, 'bea', 'bea@ejemplo.com').commit);
await caso('canjear 30 puntos (descuento en el mismo lote)', true, () => canjeBatch(ana, 'ana', 'ana@ejemplo.com', 30));
await caso('agregar y quitar favorito', true, async () => {
  await setDoc(doc(ana, 'usuarios/ana/favoritos/eucerin-x'), { productoId: 'eucerin-x', fecha: new Date().toISOString() });
  await deleteDoc(doc(ana, 'usuarios/ana/favoritos/eucerin-x'));
});
await caso('ver sus propios pedidos y puntos', true, () => getDocs(collection(ana, 'usuarios/ana/pedidos')));
await caso('ADMIN: leer ventas, suscriptores y pedidos', true, async () => {
  await getDocs(collection(admin, 'ventas')); await getDocs(collection(admin, 'suscriptores')); await getDocs(collection(admin, 'pedidos'));
});
await caso('ADMIN: confirmar pedido y dar puntos', true, async () => {
  await setDoc(doc(admin, 'pedidos', p1.id), { estado: 'confirmado', puntosOtorgados: true }, { merge: true });
  await setDoc(doc(admin, 'usuarios/ana'), { puntos: 200 }, { merge: true });
  await setDoc(doc(admin, 'usuarios/ana/puntos/Madm'), { id: 'Madm', cantidad: 100, motivo: 'Pedido', fecha: 'x' });
});

console.log('\n== Ataques (deben BLOQUEARSE)');
await caso('crear perfil con puntos: 100000', false, () => setDoc(doc(ctx('pirata', 'p@x.com'), 'usuarios/pirata'),
  { uid: 'pirata', nombre: 'P', email: 'p@x.com', rol: 'cliente', puntos: 100000 }));
await caso('crear perfil con rol admin', false, () => setDoc(doc(ctx('p2', 'p2@x.com'), 'usuarios/p2'), { uid: 'p2', rol: 'admin' }));
await caso('subirse los puntos', false, () => setDoc(doc(ana, 'usuarios/ana'), { puntos: 999999 }, { merge: true }));
await caso('cambiarse el rol a admin', false, () => setDoc(doc(ana, 'usuarios/ana'), { rol: 'admin' }, { merge: true }));
await caso('retroceder su último pedido para saltarse el límite', false, () => setDoc(doc(bea, 'usuarios/bea'), { ultimoPedido: hace(999999) }, { merge: true }));
await caso('2.º pedido en menos de 1 minuto', false, pedidoBatch(ana, 'ana', 'ana@ejemplo.com').commit);
await caso('pedido sin la marca de tiempo (sin lote)', false, pedidoBatch(goo, 'goo', 'goo@gmail.com', { conMarca: false }).commit);
await caso('pedido con campo extra (puntosOtorgados)', false, pedidoBatch(goo, 'goo', 'goo@gmail.com', { extra: { puntosOtorgados: true } }).commit);
await caso('pedido ya "confirmado"', false, pedidoBatch(goo, 'goo', 'goo@gmail.com', { extra: { estado: 'confirmado' } }).commit);
await caso('pedido con total de 10 millones', false, pedidoBatch(goo, 'goo', 'goo@gmail.com', { extra: { total: 10000000 } }).commit);
await caso('pedido a nombre de otra persona', false, () => setDoc(doc(goo, 'pedidos/Pfalso'),
  { id: 'Pfalso', uid: 'bea', email: 'goo@gmail.com', productos: productosDemo, total: 1, estado: 'pendiente', fecha: 'x' }));
await caso('pedido con 51 productos', false, pedidoBatch(goo, 'goo', 'goo@gmail.com', { extra: { productos: Array(51).fill(productosDemo[0]) } }).commit);
await caso('canje sin descontar puntos', false, () => canjeBatch(bea, 'bea', 'bea@ejemplo.com', 20, { descontar: 0 }));
await caso('canje descontando menos de lo que cuesta', false, () => canjeBatch(bea, 'bea', 'bea@ejemplo.com', 20, { descontar: 1 }));
await caso('canje con puntos en texto ("<img onerror>")', false, () => canjeBatch(bea, 'bea', 'bea@ejemplo.com', 20, { costoCampo: '<img src=x onerror=alert(1)>' }));
await caso('2.º canje en menos de 10 s', false, () => canjeBatch(ana, 'ana', 'ana@ejemplo.com', 10));
await caso('canje solo (sin tocar el saldo)', false, () => setDoc(doc(bea, 'canjes/CJsolo'),
  { id: 'CJsolo', uid: 'bea', email: 'bea@ejemplo.com', producto: 'X', costoPuntos: 5, estado: 'pendiente', fecha: 'x' }));
await caso('anotarse "+500" en su historial de puntos', false, () => setDoc(doc(ana, 'usuarios/ana/puntos/Mfalso'),
  { id: 'Mfalso', cantidad: 500, motivo: 'Regalo', fecha: 'x' }));
await caso('newsletter con campos extra (uid, puntos)', false, () => setDoc(doc(anon, 'suscriptores/atacante_x_com'),
  { email: 'atacante@x.com', origen: 'newsletter', uid: "x');alert(1);//", puntos: '<img src=x onerror=alert(1)>' }));
await caso('newsletter con correo inválido', false, () => setDoc(doc(anon, 'suscriptores/no_es_correo'), { email: '<script>', origen: 'newsletter' }));
await caso('newsletter con ID raro', false, () => setDoc(doc(anon, "suscriptores/x');alert(1)"), { email: 'a@b.com', origen: 'newsletter' }));
await caso('newsletter: modificar uno que ya existe sin sesión', false, () => setDoc(doc(anon, 'suscriptores/ya_existe_com'),
  { email: 'ya@existe.com', nombre: 'Cambio' }, { merge: true }));
await caso('newsletter con texto gigante', false, () => setDoc(doc(anon, 'suscriptores/grande_x_com'),
  { email: 'grande@x.com', nombre: 'x'.repeat(5000), origen: 'newsletter' }));
await caso('favorito con datos extra', false, () => setDoc(doc(ana, 'usuarios/ana/favoritos/p1'), { productoId: 'p1', truco: '<img>' }));
await caso('admin con correo SIN verificar lee ventas', false, () => getDocs(collection(adminSinVerificar, 'ventas')));
await caso('clienta lee ventas', false, () => getDocs(collection(ana, 'ventas')));
await caso('sin sesión lee ventas', false, () => getDocs(collection(anon, 'ventas')));
await caso('clienta lee el perfil de otra', false, () => getDoc(doc(ana, 'usuarios/bea')));
await caso('clienta lee todos los pedidos', false, () => getDocs(collection(ana, 'pedidos')));
await caso('clienta cambia un producto', false, () => setDoc(doc(ana, 'productos/eucerin-x'), { precio: 1 }, { merge: true }));

console.log(`\nResultado: ${ok} correctas, ${mal} con problema`);
await env.cleanup();
process.exit(mal ? 1 : 0);
