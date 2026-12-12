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
    .select('id,texto,foto_url,opciones,correcta,multiple,correctas,explicacion')
    .eq('evaluacion_id', params.id)
    .order('orden');
  const { data: respuestas } = await db
    .from('cap_respuestas')
    .select('pregunta_id,elegida,elegidas,es_correcta')
    .eq('usuario_id', u.id)
    .eq('evaluacion_id', params.id);
  const porPregunta = new Map((respuestas || []).map((r) => [r.pregunta_id, r]));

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
        const r = porPregunta.get(p.id);
        const elegidas = r?.elegidas ?? (r ? [r.elegida] : []);
        const correctas = p.multiple ? p.correctas || [] : [p.correcta];
        const acierto = !!r?.es_correcta;
        return (
          <div className="card" key={p.id}>
            <div className="progreso">
              Pregunta {n + 1} · {acierto ? <span style={{ color: 'var(--verde)' }}>✔ Correcta</span> : <span className="rojo">✘ Incorrecta</span>}
            </div>
            {p.foto_url && <img className="foto" src={p.foto_url} alt="Imagen de la pregunta" />}
            <strong>{p.texto}</strong>
            {p.multiple && (
              <p className="indicacion">
                Varias respuestas correctas: se acierta marcando todas, y solo esas.
              </p>
            )}
            {p.opciones.map((o, k) => {
              const esCorrecta = correctas.includes(k);
              const laElegiste = elegidas.includes(k);
              let clase = 'opcion';
              if (esCorrecta) clase += ' ok';
              else if (laElegiste) clase += ' mal';
              return (
                <div key={k} className={clase} style={{ cursor: 'default' }}>
                  <b>{String.fromCharCode(65 + k)}.</b> {o}
                  {laElegiste && <em> (tu respuesta)</em>}
                  {esCorrecta && <em> ✔ correcta</em>}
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
