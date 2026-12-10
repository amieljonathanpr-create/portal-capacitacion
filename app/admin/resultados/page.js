import Link from 'next/link';
import { db } from '@/lib/db';
import { requerirAdmin } from '@/lib/session';

export default async function Resultados({ searchParams }) {
  await requerirAdmin();
  const { data: evs } = await db
    .from('cap_evaluaciones')
    .select('id,titulo,fecha,estado')
    .order('fecha', { ascending: false })
    .order('creada', { ascending: false });

  if (!evs?.length) {
    return (
      <>
        <Link href="/admin" className="volver">← Panel</Link>
        <div className="card">Aún no hay evaluaciones.</div>
      </>
    );
  }
  const ev = evs.find((e) => e.id === searchParams?.eval) || evs[0];

  const [{ data: usuarios }, { data: res }, { data: preguntas }, { data: resp }] = await Promise.all([
    db.from('cap_usuarios').select('id,carnet,nombre').eq('activo', true).eq('rol', 'usuario').order('nombre'),
    db.from('cap_resultados').select('usuario_id,aciertos,total').eq('evaluacion_id', ev.id),
    db.from('cap_preguntas').select('id,orden,texto').eq('evaluacion_id', ev.id).order('orden'),
    db.from('cap_respuestas').select('pregunta_id,es_correcta').eq('evaluacion_id', ev.id),
  ]);

  const porUsuario = new Map((res || []).map((r) => [r.usuario_id, r]));
  const pendientes = (usuarios || []).filter((u) => !porUsuario.has(u.id)).length;

  return (
    <>
      <Link href="/admin" className="volver">← Panel</Link>
      <h1>Resultados</h1>

      <form method="get" className="card">
        <label>Evaluación</label>
        <select name="eval" defaultValue={ev.id}>
          {evs.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fecha} · {e.titulo}
            </option>
          ))}
        </select>
        <button className="btn">Ver</button>
      </form>

      <a className="btn sec" href={`/api/export?eval=${ev.id}`}>Exportar a Excel (CSV)</a>

      <h2>Por persona</h2>
      <p>
        Respondieron {porUsuario.size} · Pendientes <span className={pendientes ? 'rojo' : ''}>{pendientes}</span>
      </p>
      <div className="card">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Carnet</th><th>Puntaje</th></tr>
          </thead>
          <tbody>
            {(usuarios || []).map((u) => {
              const r = porUsuario.get(u.id);
              return (
                <tr key={u.id}>
                  <td><Link href={`/admin/persona/${u.id}`}>{u.nombre}</Link></td>
                  <td>{u.carnet}</td>
                  <td>{r ? `${r.aciertos}/${r.total}` : <span className="rojo">Sin responder</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2>Por pregunta</h2>
      <div className="card">
        <table>
          <thead>
            <tr><th>Pregunta</th><th>Acierto</th></tr>
          </thead>
          <tbody>
            {(preguntas || []).map((p) => {
              const rs = (resp || []).filter((r) => r.pregunta_id === p.id);
              const pct = rs.length ? Math.round((100 * rs.filter((r) => r.es_correcta).length) / rs.length) : null;
              return (
                <tr key={p.id}>
                  <td>{p.orden}. {p.texto}</td>
                  <td>{pct === null ? '—' : pct + '%'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
