'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { enviarEvaluacion } from '../actions';

export default function Quiz({ evaluacionId, preguntas }) {
  const router = useRouter();
  const [empezo, setEmpezo] = useState(false);
  const [i, setI] = useState(0);
  const [resp, setResp] = useState({}); // { preguntaId: [posiciones elegidas] }
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(false);
  const [pendiente, iniciar] = useTransition();

  if (!preguntas.length) return <div className="card">La evaluación no tiene preguntas.</div>;
  if (!empezo) {
    return (
      <button className="btn" onClick={() => setEmpezo(true)}>
        Comenzar evaluación
      </button>
    );
  }

  const p = preguntas[i];
  const ultima = i === preguntas.length - 1;
  const elegidas = resp[p.id] || [];

  function marcar(k) {
    if (p.multiple) {
      const nuevas = elegidas.includes(k) ? elegidas.filter((x) => x !== k) : [...elegidas, k];
      setResp({ ...resp, [p.id]: nuevas });
    } else {
      setResp({ ...resp, [p.id]: [k] });
    }
  }

  function enviar() {
    setError('');
    iniciar(async () => {
      const r = await enviarEvaluacion(
        evaluacionId,
        preguntas.map((q) => ({ preguntaId: q.id, elegidas: resp[q.id] || [] }))
      );
      if (r?.ok || r?.yaRespondida) {
        router.push(`/historial/${evaluacionId}`);
        router.refresh();
      } else {
        setError(r?.error || 'Ocurrió un error.');
      }
    });
  }

  return (
    <div className="card">
      <div className="progreso">
        Pregunta {i + 1} de {preguntas.length}
      </div>
      {p.foto_url && (
        <img className="foto" src={p.foto_url} alt="Imagen de la pregunta" onClick={() => setZoom(true)} />
      )}
      <strong>{p.texto}</strong>
      {p.multiple && <p className="indicacion">Marca todas las respuestas correctas.</p>}
      {p.opciones.map((o, k) => {
        const marcada = elegidas.includes(k);
        return (
          <button
            key={k}
            className={'opcion' + (marcada ? ' sel' : '')}
            onClick={() => marcar(k)}
          >
            {p.multiple && <span className="casilla">{marcada ? '☑' : '☐'} </span>}
            <b>{String.fromCharCode(65 + k)}.</b> {o}
          </button>
        );
      })}
      {error && <p className="error">{error}</p>}
      {ultima ? (
        <button className="btn" disabled={!elegidas.length || pendiente} onClick={enviar}>
          {pendiente ? 'Enviando…' : 'Finalizar evaluación'}
        </button>
      ) : (
        <button className="btn" disabled={!elegidas.length} onClick={() => setI(i + 1)}>
          Siguiente
        </button>
      )}
      {i > 0 && !pendiente && (
        <button className="btn sec" onClick={() => setI(i - 1)}>
          Anterior
        </button>
      )}
      {zoom && (
        <div className="ampliada" onClick={() => setZoom(false)}>
          <img src={p.foto_url} alt="Imagen ampliada" />
        </div>
      )}
    </div>
  );
}
