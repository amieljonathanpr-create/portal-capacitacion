'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { crearEvaluacion, subirFoto } from '../../actions';

const vacia = () => ({
  texto: '',
  foto_url: '',
  opc: ['', '', '', ''],
  correcta: 0,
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
    const opc = [...b.opciones, '', '', '', ''].slice(0, 4);
    setPreguntas((ps) => [
      ...ps,
      { texto: b.texto, foto_url: b.foto_url || '', opc, correcta: b.correcta, explicacion: b.explicacion, subiendo: false },
    ]);
    setVerBanco(false);
  }

  async function guardar(publicar) {
    setError('');
    const lista = [];
    for (const [i, p] of preguntas.entries()) {
      if (!p.texto.trim() && p.opc.every((o) => !o.trim())) continue; // pregunta vacía: se omite
      const llenas = p.opc.map((o, k) => ({ o: o.trim(), k })).filter((x) => x.o);
      const idx = llenas.findIndex((x) => x.k === p.correcta);
      if (idx < 0) return setError(`Pregunta ${i + 1}: la respuesta correcta debe tener texto.`);
      lista.push({
        texto: p.texto,
        foto_url: p.foto_url || null,
        opciones: llenas.map((x) => x.o),
        correcta: idx,
        explicacion: p.explicacion,
      });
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
          <label>Opciones (marca la correcta)</label>
          {p.opc.map((o, k) => (
            <div className="fila" key={k} style={{ marginBottom: 8 }}>
              <input
                type="radio"
                name={`c${i}`}
                checked={p.correcta === k}
                onChange={() => cambiar(i, { correcta: k })}
                style={{ width: 28, height: 28 }}
              />
              <input
                value={o}
                placeholder={`Opción ${String.fromCharCode(65 + k)}${k > 1 ? ' (opcional)' : ''}`}
                onChange={(e) => cambiar(i, { opc: p.opc.map((x, j) => (j === k ? e.target.value : x)) })}
              />
            </div>
          ))}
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
