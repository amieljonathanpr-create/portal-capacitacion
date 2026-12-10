'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { enviarEvaluacion } from '../actions';

export default function Quiz({ evaluacionId, preguntas }) {
  const router = useRouter();
  const [empezo, setEmpezo] = useState(false);
  const [i, setI] = useState(0);
  const [resp, setResp] = useState({});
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
  const elegida = resp[p.id];

  function enviar() {
    setError('');
    iniciar(async () => {
      const r = await enviarEvaluacion(
        evaluacionId,
        preguntas.map((q) => ({ preguntaId: q.id, elegida: resp[q.id] }))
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
      {p.opciones.map((o, k) => (
        <button
          key={k}
          className={'opcion' + (elegida === k ? ' sel' : '')}
          onClick={() => setResp({ ...resp, [p.id]: k })}
        >
          <b>{String.fromCharCode(65 + k)}.</b> {o}
        </button>
      ))}
      {error && <p className="error">{error}</p>}
      {ultima ? (
        <button className="btn" disabled={elegida === undefined || pendiente} onClick={enviar}>
          {pendiente ? 'Enviando…' : 'Finalizar evaluación'}
        </button>
      ) : (
        <button className="btn" disabled={elegida === undefined} onClick={() => setI(i + 1)}>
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
