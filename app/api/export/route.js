import { db } from '@/lib/db';
import { usuarioActual } from '@/lib/session';

export const dynamic = 'force-dynamic';

const celda = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';

export async function GET(request) {
  const u = await usuarioActual();
  if (!u || u.rol !== 'admin') return new Response('No autorizado', { status: 403 });

  const id = new URL(request.url).searchParams.get('eval');
  if (!id) return new Response('Falta la evaluación', { status: 400 });

  const [{ data: ev }, { data: usuarios }, { data: res }] = await Promise.all([
    db.from('cap_evaluaciones').select('titulo,fecha').eq('id', id).maybeSingle(),
    db.from('cap_usuarios').select('id,carnet,nombre').eq('activo', true).eq('rol', 'usuario').order('nombre'),
    db.from('cap_resultados').select('usuario_id,aciertos,total,fecha').eq('evaluacion_id', id),
  ]);
  if (!ev) return new Response('No existe', { status: 404 });

  const mapa = new Map((res || []).map((r) => [r.usuario_id, r]));
  const filas = [['Carnet', 'Nombre', 'Estado', 'Aciertos', 'Total', 'Porcentaje', 'Fecha y hora']];
  for (const p of usuarios || []) {
    const r = mapa.get(p.id);
    filas.push([
      p.carnet,
      p.nombre,
      r ? 'Respondió' : 'Sin responder',
      r ? r.aciertos : '',
      r ? r.total : '',
      r ? Math.round((100 * r.aciertos) / r.total) + '%' : '',
      r ? new Date(r.fecha).toLocaleString('es-BO', { timeZone: 'America/La_Paz' }) : '',
    ]);
  }
  // BOM para que Excel respete las tildes.
  const csv = '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
  const nombre = `resultados-${ev.fecha}.csv`;
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nombre}"`,
    },
  });
}
