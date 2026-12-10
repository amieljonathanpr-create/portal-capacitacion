import Link from 'next/link';
import { requerirUsuario } from '@/lib/session';
import { logout } from '../actions';

export default async function Menu() {
  const u = await requerirUsuario();
  const primerNombre = (u.nombre || '').split(' ')[0];
  return (
    <>
      <h1>¡Bienvenido, {primerNombre}!</h1>
      <Link href="/proximamente?t=Mis%20licencias" className="card">
        Mis licencias
        <small>Próximamente</small>
      </Link>
      <Link href="/proximamente?t=Mi%20avance" className="card">
        Mi avance
        <small>Próximamente</small>
      </Link>
      <Link href="/evaluacion" className="card">
        Capacitación y evaluación
        <small>Evaluación de la semana e historial</small>
      </Link>
      {u.rol === 'admin' && (
        <Link href="/admin" className="card">
          Panel de administración
          <small>Preguntas, resultados y personal</small>
        </Link>
      )}
      <form action={logout}>
        <button className="btn sec">Cerrar sesión</button>
      </form>
    </>
  );
}
