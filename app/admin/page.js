import Link from 'next/link';
import { db } from '@/lib/db';
import { requerirAdmin } from '@/lib/session';
import { cambiarEstado } from '../actions';

export default async function Admin() {
  await requerirAdmin();
  const { data: evs } = await db
    .from('cap_evaluaciones')
    .select('id,titulo,fecha,estado')
    .order('fecha', { ascending: false })
    .order('creada', { ascending: false });

  return (
    <>
      <Link href="/menu" className="volver">← Menú</Link>
      <h1>Panel de administración</h1>
      <Link href="/admin/nueva" className="btn">+ Crear evaluación</Link>
      <Link href="/admin/resultados" className="btn sec">Resultados</Link>
      <Link href="/admin/personal" className="btn sec">Personal</Link>

      <h2>Evaluaciones</h2>
      {!evs?.length && <div className="card">Aún no hay evaluaciones.</div>}
      {evs?.map((e) => (
        <div className="card" key={e.id}>
          <strong>{e.titulo}</strong>
          <div>
            <small>{e.fecha}</small> <span className={'badge ' + e.estado}>{e.estado}</span>
          </div>
          <div className="fila" style={{ marginTop: 10, justifyContent: 'flex-start' }}>
            {e.estado !== 'publicada' && (
              <form action={cambiarEstado.bind(null, e.id, 'publicada')}>
                <button className="btn mini">Publicar</button>
              </form>
            )}
            {e.estado === 'publicada' && (
              <form action={cambiarEstado.bind(null, e.id, 'cerrada')}>
                <button className="btn mini peligro">Cerrar</button>
              </form>
            )}
            <Link className="btn mini sec" href={`/admin/resultados?eval=${e.id}`}>Ver resultados</Link>
          </div>
        </div>
      ))}
    </>
  );
}
