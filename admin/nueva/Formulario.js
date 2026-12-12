'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { crearEvaluacion, subirFoto } from '../../actions';

const MAX_OPCIONES = 8;

const vacia = () => ({
  texto: '',
  foto_url: '',
  opc: ['', '', '', ''],
  multiple: false,
  correcta: 0, // pregunta de una sola respuesta
  correctas: [], // pregunta de varias respuestas
  explicacion: '',
  subiendo: false,
});

// Reduce la foto a máx. 1200 px y la convierte a JPG para que cargue rápido en celular.
function comprimir(archivo) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 1200;
      const escala = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen'))), 'image/jpeg', 0.8);
    };
    img.onerror = () => reject(new Error('Imagen no válida'));
    img.src = URL.createObjectURL(archivo);
  });
}

export default function Formulario({ banco }) {
  const router = useRouter();
  const hoy = new Date().toISOString().slice(0, 10);
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState(hoy);
  const [preguntas, setPreguntas] = useState([vacia(), vacia(), vacia()]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [verBanco, setVerBanco] = useState(false);

  const cambiar = (i, campos) =>
    setPreguntas((ps) => ps.map((p, k) => (k === i ? { ...p, ...campos } : p)));

  function cambiarModo(i, multiple) {
    const p = preguntas[i];
    if (multiple) cambiar(i, { multiple: true, correctas: [p.correcta] });
    else cambiar(i, { multiple: false, correcta: p.correctas[0] ?? 0 });
  }

  function marcarCorrecta(i, k) {
    const p = preguntas[i];
    if (p.multiple) {
      cambiar(i, {
        correctas: p.correctas.includes(k) ? p.correctas.filter((x) => x !== k) : [...p.correctas, k],
      });
    } else {
      cambiar(i, { correcta: k });
    }
  }

  function agregarOpcion(i) {
    const p = preguntas[i];
    if (p.opc.length >= MAX_OPCIONES) return;
    cambiar(i, { opc: [...p.opc, ''] });
  }

  function quitarOpcion(i, k) {
    const p = preguntas[i];
    if (p.opc.length <= 2) return;
    const ajustar = (x) => (x > k ? x - 1 : x);
    cambiar(i, {
      opc: p.opc.filter((_, j) => j !== k),
      correcta: p.correcta === k ? 0 : ajustar(p.correcta),
      correctas: p.correctas.filter((x) => x !== k).map(ajustar),
    });
  }

  async function elegirFoto(i, archivo) {
    if (!archivo) return;
    cambiar(i, { subiendo: true });
    try {
      const blob = await comprimir(archivo);
      const fd = new FormData();
      fd.append('foto', blob, 'foto.jpg');
      const r = await subirFoto(fd);
      if (r.error) setError(r.error);
      else cambiar(i, { foto_url: r.url });
    } catch (e) {
      setError(e.message);
    }
    cambiar(i, { subiendo: false });
  }

  function desdeBanco(b) {
    const opc = b.opciones.length >= 4 ? [...b.opciones] : [...b.opciones, '', '', '', ''].slice(0, 4);
    setPreguntas((ps) => [
      ...ps,
      {
        texto: b.texto,
        foto_url: b.foto_url || '',
        opc,
        multiple: !!b.multiple,
        correcta: b.correcta ?? 0,
        correctas: b.multiple ? b.correctas || [] : [],
        explicacion: b.explicacion,
        subiendo: false,
      },
    ]);
    setVerBanco(false);
  }

  async function guardar(publicar) {
    setError('');
    const lista = [];
    for (const [i, p] of preguntas.entries()) {
      if (!p.texto.trim() && p.opc.every((o) => !o.trim())) continue; // pregunta vacía: se omite
      const llenas = p.opc.map((o, k) => ({ o: o.trim(), k })).filter((x) => x.o);
      if (llenas.length < 2) return setError(`Pregunta ${i + 1}: escribe al menos 2 opciones.`);
      const pos = (k) => llenas.findIndex((x) => x.k === k);
      if (p.multiple) {
        const correctas = p.correctas.map(pos).filter((x) => x >= 0);
        if (!correctas.length)
          return setError(`Pregunta ${i + 1}: marca al menos una respuesta correcta que tenga texto.`);
        lista.push({
          texto: p.texto,
          foto_url: p.foto_url || null,
          opciones: llenas.map((x) => x.o),
          multiple: true,
          correctas,
          explicacion: p.explicacion,
        });
      } else {
        const idx = pos(p.correcta);
        if (idx < 0) return setError(`Pregunta ${i + 1}: la respuesta correcta debe tener texto.`);
        lista.push({
          texto: p.texto,
          foto_url: p.foto_url || null,
          opciones: llenas.map((x) => x.o),
          multiple: false,
          correcta: idx,
          explicacion: p.explicacion,
        });
      }
    }
    setGuardando(true);
    const r = await crearEvaluacion({ titulo, fecha, preguntas: lista, publicar });
    setGuardando(false);
    if (r?.error) return setError(r.error);
    router.push('/admin');
    router.refresh();
  }

  return (
    <>
      <div className="card">
        <label>Título</label>
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej. Evaluación viernes 12/12" />
        <label>Fecha</label>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </div>

      {preguntas.map((p, i) => (
        <div className="card" key={i}>
          <div className="fila">
            <strong>Pregunta {i + 1}</strong>
            {preguntas.length > 1 && (
              <button className="btn mini sec" onClick={() => setPreguntas(preguntas.filter((_, k) => k !== i))}>
                Quitar
              </button>
            )}
          </div>
          <label>Texto</label>
          <textarea value={p.texto} onChange={(e) => cambiar(i, { texto: e.target.value })} />
          <label>Foto (opcional)</label>
          <input type="file" accept="image/*" onChange={(e) => elegirFoto(i, e.target.files?.[0])} />
          {p.subiendo && <p>Subiendo foto…</p>}
          {p.foto_url && (
            <>
              <img className="foto" src={p.foto_url} alt="Vista previa" />
              <button className="btn mini sec" onClick={() => cambiar(i, { foto_url: '' })}>
                Quitar foto
              </button>
            </>
          )}

          <label className="fila" style={{ justifyContent: 'flex-start', marginTop: 16 }}>
            <input
              type="checkbox"
              checked={p.multiple}
              onChange={(e) => cambiarModo(i, e.target.checked)}
              style={{ width: 28, height: 28 }}
            />
            <span>Permitir varias respuestas correctas</span>
          </label>

          <label>
            {p.multiple
              ? 'Opciones (marca todas las correctas)'
              : 'Opciones (marca la correcta)'}
          </label>
          {p.opc.map((o, k) => (
            <div className="fila" key={k} style={{ marginBottom: 8 }}>
              <input
                type={p.multiple ? 'checkbox' : 'radio'}
                name={`c${i}`}
                checked={p.multiple ? p.correctas.includes(k) : p.correcta === k}
                onChange={() => marcarCorrecta(i, k)}
                style={{ width: 28, height: 28, flex: 'none' }}
              />
              <input
                value={o}
                placeholder={`Opción ${String.fromCharCode(65 + k)}${k > 1 ? ' (opcional)' : ''}`}
                onChange={(e) => cambiar(i, { opc: p.opc.map((x, j) => (j === k ? e.target.value : x)) })}
              />
              {p.opc.length > 2 && (
                <button
                  className="btn mini sec"
                  aria-label={`Quitar opción ${String.fromCharCode(65 + k)}`}
                  onClick={() => quitarOpcion(i, k)}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {p.opc.length < MAX_OPCIONES && (
            <button className="btn mini sec" onClick={() => agregarOpcion(i)}>
              + Agregar opción
            </button>
          )}

          <label>Explicación (opcional)</label>
          <textarea value={p.explicacion} onChange={(e) => cambiar(i, { explicacion: e.target.value })} />
        </div>
      ))}

      <button className="btn sec" onClick={() => setPreguntas([...preguntas, vacia()])}>+ Agregar pregunta</button>
      <button className="btn sec" onClick={() => setVerBanco(!verBanco)}>
        {verBanco ? 'Ocultar banco de preguntas' : 'Reutilizar pregunta anterior'}
      </button>

      {verBanco && (
        <div style={{ marginTop: 12 }}>
          {!banco.length && <div className="card">Aún no hay preguntas anteriores.</div>}
          {banco.map((b, k) => (
            <div className="card" key={k}>
              <small>{b.origen}</small>
              <div>{b.texto}</div>
              <button className="btn mini" style={{ marginTop: 8 }} onClick={() => desdeBanco(b)}>
                Usar esta
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={guardando} onClick={() => guardar(true)}>
        {guardando ? 'Guardando…' : 'Guardar y publicar'}
      </button>
      <button className="btn sec" disabled={guardando} onClick={() => guardar(false)}>
        Guardar como borrador
      </button>
    </>
  );
}
