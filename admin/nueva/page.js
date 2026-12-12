import Link from 'next/link';
import { db } from '@/lib/db';
import { requerirAdmin } from '@/lib/session';
import Formulario from './Formulario';

export default async function Nueva() {
  await requerirAdmin();
  // Banco de preguntas: las de evaluaciones anteriores, para reutilizarlas.
  const { data } = await db
    .from('cap_preguntas')
    .select('texto,foto_url,opciones,correcta,multiple,correctas,explicacion,cap_evaluaciones(titulo)')
    .order('id', { ascending: false })
    .limit(200);
  const banco = (data || []).map((p) => ({
    texto: p.texto,
    foto_url: p.foto_url,
    opciones: p.opciones,
    correcta: p.correcta,
    multiple: !!p.multiple,
    correctas: p.correctas || [],
    explicacion: p.explicacion || '',
    origen: p.cap_evaluaciones?.titulo || '',
  }));

  return (
    <>
      <Link href="/admin" className="volver">← Panel</Link>
      <h1>Crear evaluación</h1>
      <Formulario banco={banco} />
    </>
  );
}
