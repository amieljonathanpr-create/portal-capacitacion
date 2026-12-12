import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requerirUsuario } from '@/lib/session';
import Quiz from './Quiz';

export default async function Evaluacion() {
  const u = await requerirUsuario();

  const { data: ev } = await db
    .from('cap_evaluaciones')
    .select('id,titulo,fecha')
    .eq('estado', 'publicada')
    .order('fecha', { ascending: false })
    .order('creada', { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <>
      <Link href="/menu" className="volver">← Menú</Link>
      <h1>Capacitación y evaluación</h1>
      {!ev ? (
        <div className="card">No hay una evaluación publicada por ahora.</div>
      ) : (
        <Contenido usuarioId={u.id} ev={ev} />
      )}
      <Link href="/historial" className="btn sec">Mi historial</Link>
    </>
  );
}

async function Contenido({ usuarioId, ev }) {
  const { data: hecho } = await db
    .from('cap_resultados')
    .select('id')
    .eq('usuario_id', usuarioId)
    .eq('evaluacion_id', ev.id)
    .maybeSingle();
  if (hecho) redirect(`/historial/${ev.id}`);

  // Importante: NO se envía la respuesta correcta al navegador.
  const { data: preguntas } = await db
    .from('cap_preguntas')
    .select('id,orden,texto,foto_url,opciones,multiple')
    .eq('evaluacion_id', ev.id)
    .order('orden');

  return (
    <>
      <div className="card">
        <strong>{ev.titulo}</strong>
        <br />
        <small>{ev.fecha}</small>
        <p style={{ marginBottom: 0 }}>
          Tienes un solo intento. Los resultados se muestran al finalizar.
        </p>
      </div>
      <Quiz evaluacionId={ev.id} preguntas={preguntas || []} />
    </>
  );
}
