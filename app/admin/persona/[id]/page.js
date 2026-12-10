import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requerirAdmin } from '@/lib/session';

export default async function Persona({ params }) {
  await requerirAdmin();
  const { data: u } = await db
    .from('cap_usuarios')
    .select('nombre,carnet')
    .eq('id', params.id)
    .maybeSingle();
  if (!u) notFound();

  const { data } = await db
    .from('cap_resultados')
    .select('aciertos,total,fecha,cap_evaluaciones(titulo,fecha)')
    .eq('usuario_id', params.id)
    .order('fecha', { ascending: false });

  const suma = (data || []).reduce((a, r) => a + r.aciertos, 0);
  const tot = (data || []).reduce((a, r) => a + r.total, 0);

  return (
    <>
      <Link href="/admin/resultados" className="volver">← Resultados</Link>
      <h1>{u.nombre}</h1>
      <p>Carnet {u.carnet}</p>
      <div className="card">
        <div className="puntaje">{tot ? Math.round((100 * suma) / tot) + '%' : '—'}</div>
        <div style={{ textAlign: 'center' }}>promedio de aciertos en {data?.length || 0} evaluaciones</div>
      </div>
      <div className="card">
        <table>
          <thead>
            <tr><th>Evaluación</th><th>Fecha</th><th>Puntaje</th></tr>
          </thead>
          <tbody>
            {(data || []).map((r, i) => (
              <tr key={i}>
                <td>{r.cap_evaluaciones?.titulo}</td>
                <td>{r.cap_evaluaciones?.fecha}</td>
                <td>{r.aciertos}/{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
