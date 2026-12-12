'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db, normCarnet } from '@/lib/db';
import {
  crearSesion,
  cerrarSesion,
  requerirUsuario,
  requerirAdmin,
} from '@/lib/session';

/* ---------- Sesión ---------- */

export async function login(prev, formData) {
  const carnet = normCarnet(formData.get('carnet'));
  if (!carnet) return { error: 'Escribe tu número de carnet.' };
  const { data } = await db
    .from('cap_usuarios')
    .select('id,activo')
    .eq('carnet', carnet)
    .maybeSingle();
  if (!data || !data.activo) {
    return { error: 'Carnet no registrado. Consulta con tu supervisor.' };
  }
  crearSesion(data);
  redirect('/menu');
}

export async function logout() {
  cerrarSesion();
  redirect('/');
}

/* ---------- Evaluación (usuario) ---------- */

export async function enviarEvaluacion(evaluacionId, respuestas) {
  const u = await requerirUsuario();

  const { data: ev } = await db
    .from('cap_evaluaciones')
    .select('id,estado')
    .eq('id', evaluacionId)
    .maybeSingle();
  if (!ev || ev.estado !== 'publicada') {
    return { error: 'Esta evaluación ya no está disponible.' };
  }

  const { data: previo } = await db
    .from('cap_resultados')
    .select('id')
    .eq('usuario_id', u.id)
    .eq('evaluacion_id', evaluacionId)
    .maybeSingle();
  if (previo) return { error: 'Ya respondiste esta evaluación.', yaRespondida: true };

  const { data: preguntas } = await db
    .from('cap_preguntas')
    .select('id,correcta,multiple,correctas,opciones')
    .eq('evaluacion_id', evaluacionId);
  if (!preguntas?.length) return { error: 'La evaluación no tiene preguntas.' };

  const mapa = new Map((respuestas || []).map((r) => [r.preguntaId, r.elegidas]));
  const limpias = new Map();
  for (const p of preguntas) {
    const e = mapa.get(p.id);
    if (!Array.isArray(e) || !e.length) return { error: 'Faltan preguntas por responder.' };
    const unicas = [...new Set(e)].sort((a, b) => a - b);
    if (unicas.some((x) => !Number.isInteger(x) || x < 0 || x >= p.opciones.length))
      return { error: 'Hay una respuesta no válida.' };
    if (!p.multiple && unicas.length !== 1) return { error: 'Hay una respuesta no válida.' };
    limpias.set(p.id, unicas);
  }

  // Una pregunta de varias respuestas se acierta solo si se marcan todas las correctas y ninguna más.
  const correctasDe = (p) =>
    (p.multiple ? p.correctas || [] : [p.correcta]).slice().sort((a, b) => a - b);
  const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  const filas = preguntas.map((p) => {
    const el = limpias.get(p.id);
    return {
      usuario_id: u.id,
      evaluacion_id: evaluacionId,
      pregunta_id: p.id,
      elegida: el[0],
      elegidas: el,
      es_correcta: iguales(el, correctasDe(p)),
    };
  });
  const aciertos = filas.filter((f) => f.es_correcta).length;

  // El resultado se guarda primero: su restricción única garantiza un solo intento.
  const { error: e1 } = await db.from('cap_resultados').insert({
    usuario_id: u.id,
    evaluacion_id: evaluacionId,
    aciertos,
    total: preguntas.length,
  });
  if (e1) return { error: 'Ya respondiste esta evaluación.', yaRespondida: true };

  const { error: e2 } = await db.from('cap_respuestas').insert(filas);
  if (e2) return { error: 'No se pudieron guardar las respuestas. Avisa a tu supervisor.' };

  return { ok: true };
}

/* ---------- Administración ---------- */

export async function subirFoto(formData) {
  await requerirAdmin();
  const archivo = formData.get('foto');
  if (!archivo || typeof archivo === 'string' || !archivo.size) {
    return { error: 'No se recibió la foto.' };
  }
  const nombre = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const buffer = Buffer.from(await archivo.arrayBuffer());
  const { error } = await db.storage
    .from('cap-fotos')
    .upload(nombre, buffer, { contentType: 'image/jpeg' });
  if (error) return { error: 'No se pudo subir la foto: ' + error.message };
  const { data } = db.storage.from('cap-fotos').getPublicUrl(nombre);
  return { url: data.publicUrl };
}

export async function crearEvaluacion(payload) {
  await requerirAdmin();
  const titulo = String(payload?.titulo || '').trim();
  const preguntas = payload?.preguntas || [];
  if (!titulo) return { error: 'Escribe un título.' };
  if (!preguntas.length) return { error: 'Agrega al menos una pregunta.' };
  for (const [i, p] of preguntas.entries()) {
    if (!String(p.texto || '').trim()) return { error: `La pregunta ${i + 1} no tiene texto.` };
    if (!Array.isArray(p.opciones) || p.opciones.length < 2 || p.opciones.length > 8)
      return { error: `La pregunta ${i + 1} necesita entre 2 y 8 opciones.` };
    if (p.multiple) {
      const c = p.correctas;
      const ok =
        Array.isArray(c) &&
        c.length >= 1 &&
        new Set(c).size === c.length &&
        c.every((x) => Number.isInteger(x) && x >= 0 && x < p.opciones.length);
      if (!ok) return { error: `Marca al menos una respuesta correcta en la pregunta ${i + 1}.` };
    } else if (!Number.isInteger(p.correcta) || p.correcta < 0 || p.correcta >= p.opciones.length) {
      return { error: `Marca la respuesta correcta de la pregunta ${i + 1}.` };
    }
  }

  const { data: ev, error } = await db
    .from('cap_evaluaciones')
    .insert({
      titulo,
      fecha: payload.fecha || new Date().toISOString().slice(0, 10),
      estado: payload.publicar ? 'publicada' : 'borrador',
    })
    .select('id')
    .single();
  if (error) return { error: 'No se pudo crear la evaluación.' };

  const filas = preguntas.map((p, i) => ({
    evaluacion_id: ev.id,
    orden: i + 1,
    texto: String(p.texto).trim(),
    foto_url: p.foto_url || null,
    opciones: p.opciones,
    correcta: p.multiple ? p.correctas[0] : p.correcta,
    multiple: !!p.multiple,
    correctas: p.multiple ? [...p.correctas].sort((a, b) => a - b) : null,
    explicacion: String(p.explicacion || '').trim() || null,
  }));
  const { error: e2 } = await db.from('cap_preguntas').insert(filas);
  if (e2) {
    await db.from('cap_evaluaciones').delete().eq('id', ev.id);
    return { error: 'No se pudieron guardar las preguntas.' };
  }
  revalidatePath('/admin');
  return { ok: true };
}

export async function cambiarEstado(id, estado) {
  await requerirAdmin();
  if (!['borrador', 'publicada', 'cerrada'].includes(estado)) return;
  await db.from('cap_evaluaciones').update({ estado }).eq('id', id);
  revalidatePath('/admin');
}

export async function agregarUsuario(formData) {
  await requerirAdmin();
  const carnet = normCarnet(formData.get('carnet'));
  const nombre = String(formData.get('nombre') || '').trim();
  const rol = formData.get('rol') === 'admin' ? 'admin' : 'usuario';
  if (!carnet || !nombre) return;
  await db
    .from('cap_usuarios')
    .upsert({ carnet, nombre, rol, activo: true }, { onConflict: 'carnet' });
  revalidatePath('/admin/personal');
}

export async function alternarUsuario(id, activo) {
  const yo = await requerirAdmin();
  if (id === yo.id) return; // no puedes desactivarte a ti mismo
  await db.from('cap_usuarios').update({ activo }).eq('id', id);
  revalidatePath('/admin/personal');
}

// Acepta texto pegado desde Excel (columnas separadas por tab) o "carnet,nombre".
export async function cargaMasiva(formData) {
  await requerirAdmin();
  const texto = String(formData.get('lista') || '');
  const filas = [];
  for (const linea of texto.split(/\r?\n/)) {
    const [c, ...resto] = linea.split(/[\t;,]/);
    const carnet = normCarnet(c);
    const nombre = resto.join(' ').trim();
    if (carnet && nombre && !/^carnet$/i.test(carnet)) {
      filas.push({ carnet, nombre, activo: true });
    }
  }
  if (filas.length) {
    await db.from('cap_usuarios').upsert(filas, { onConflict: 'carnet', ignoreDuplicates: false });
  }
  revalidatePath('/admin/personal');
}
