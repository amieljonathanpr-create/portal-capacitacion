import { redirect } from 'next/navigation';
import { usuarioActual } from '@/lib/session';
import LoginForm from './LoginForm';

export default async function Inicio() {
  const u = await usuarioActual();
  if (u) redirect('/menu');
  return (
    <div className="card">
      <h1>Ingresar</h1>
      <LoginForm />
    </div>
  );
}
