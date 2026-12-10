import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requerirUsuario } from '@/lib/session';

export default async function Detalle({ params }) {
  const u = await requerirUsuario();

  // Solo se muestran las respuestas correctas si el usuario YA terminó esta evaluación.
  const { data: res } = await db
    .from('cap_resultados')
    .select('aciertos,total,cap_evaluaciones(titulo,fecha)')
    .eq('usuario_id', u.id)
    .eq('evaluacion_id', params.id)
    .maybeSingle();
  if (!res) notFound();

  const { data: preguntas } = await db
    .from('cap_preguntas')
    .select('id,texto,foto_url,opciones,correcta,explicacion')
    .eq('evaluacion_id', params.id)
    .order('orden');
  const { data: respuestas } = await db
    .from('cap_respuestas')
    .select('pregunta_id,elegida')
    .eq('usuario_id', u.id)
    .eq('evaluacion_id', params.id);
  const elegidas = new Map((respuestas || []).map((r) => [r.pregunta_id, r.elegida]));

  return (
    <>
      <Link href="/historial" className="volver">← Historial</Link>
      <h1>{res.cap_evaluaciones?.titulo}</h1>
      <div className="card">
        <div className="puntaje">
          Acertaste {res.aciertos} de {res.total}
        </div>
      </div>
      {preguntas?.map((p, n) => {
        const e = elegidas.get(p.id);
        const acierto = e === p.correcta;
        return (
          <div className="card" key={p.id}>
            <div className="progreso">
              Pregunta {n + 1} · {acierto ? <span style={{ color: 'var(--verde)' }}>✔ Correcta</span> : <span className="rojo">✘ Incorrecta</span>}
            </div>
            {p.foto_url && <img className="foto" src={p.foto_url} alt="Imagen de la pregunta" />}
            <strong>{p.texto}</strong>
            {p.opciones.map((o, k) => {
              let clase = 'opcion';
              if (k === p.correcta) clase += ' ok';
              else if (k === e) clase += ' mal';
              return (
                <div key={k} className={clase} style={{ cursor: 'default' }}>
                  <b>{String.fromCharCode(65 + k)}.</b> {o}
                  {k === e && <em> (tu respuesta)</em>}
                  {k === p.correcta && <em> ✔ correcta</em>}
                </div>
              );
            })}
            {p.explicacion && <div className="expl">{p.explicacion}</div>}
          </div>
        );
      })}
    </>
  );
}
