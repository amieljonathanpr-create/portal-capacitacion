import Link from 'next/link';
import { db } from '@/lib/db';
import { requerirUsuario } from '@/lib/session';

export default async function Historial() {
  const u = await requerirUsuario();
  const { data } = await db
    .from('cap_resultados')
    .select('evaluacion_id,aciertos,total,fecha,cap_evaluaciones(titulo,fecha)')
    .eq('usuario_id', u.id)
    .order('fecha', { ascending: false });

  return (
    <>
      <Link href="/evaluacion" className="volver">← Evaluación</Link>
      <h1>Mi historial</h1>
      {!data?.length && <div className="card">Aún no has respondido ninguna evaluación.</div>}
      {data?.map((r) => (
        <Link key={r.evaluacion_id} href={`/historial/${r.evaluacion_id}`} className="card">
          {r.cap_evaluaciones?.titulo}
          <small>
            {r.cap_evaluaciones?.fecha} · {r.aciertos} de {r.total} correctas
          </small>
        </Link>
      ))}
    </>
  );
}
