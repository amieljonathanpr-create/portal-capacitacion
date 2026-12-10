import crypto from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';

const secret = () => process.env.SESSION_SECRET || 'cambia-esta-clave';

function firmar(p) {
  return crypto.createHmac('sha256', secret()).update(p).digest('base64url');
}

export function crearSesion(usuario) {
  const dias = 30;
  const p = Buffer.from(
    JSON.stringify({ id: usuario.id, exp: Date.now() + dias * 86400000 })
  ).toString('base64url');
  cookies().set('sid', p + '.' + firmar(p), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: dias * 86400,
  });
}

export function cerrarSesion() {
  cookies().delete('sid');
}

// Devuelve el usuario de la sesión (verificado contra la base de datos) o null.
export async function usuarioActual() {
  const c = cookies().get('sid')?.value;
  if (!c) return null;
  const [p, s] = c.split('.');
  if (!p || !s) return null;
  const esperado = firmar(p);
  if (s.length !== esperado.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(s), Buffer.from(esperado))) return null;
  let d;
  try {
    d = JSON.parse(Buffer.from(p, 'base64url').toString());
  } catch {
    return null;
  }
  if (!d.exp || d.exp < Date.now()) return null;
  const { data } = await db
    .from('cap_usuarios')
    .select('id,carnet,nombre,rol,activo')
    .eq('id', d.id)
    .maybeSingle();
  if (!data || !data.activo) return null;
  return data;
}

export async function requerirUsuario() {
  const u = await usuarioActual();
  if (!u) redirect('/');
  return u;
}

export async function requerirAdmin() {
  const u = await requerirUsuario();
  if (u.rol !== 'admin') redirect('/menu');
  return u;
}
