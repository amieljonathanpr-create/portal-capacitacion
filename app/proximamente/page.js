import Link from 'next/link';
import { requerirUsuario } from '@/lib/session';

export default async function Proximamente({ searchParams }) {
  await requerirUsuario();
  return (
    <>
      <Link href="/menu" className="volver">← Menú</Link>
      <div className="card">
        <h1>{searchParams?.t || 'Sección'}</h1>
        <p>Próximamente.</p>
      </div>
    </>
  );
}
