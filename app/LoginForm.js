'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { login } from './actions';

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn" disabled={pending}>
      {pending ? 'Ingresando…' : 'Ingresar'}
    </button>
  );
}

export default function LoginForm() {
  const [estado, accion] = useFormState(login, null);
  return (
    <form action={accion}>
      <label htmlFor="carnet">Número de carnet</label>
      <input id="carnet" name="carnet" inputMode="text" autoComplete="off" autoFocus />
      <Boton />
      {estado?.error && <p className="error">{estado.error}</p>}
    </form>
  );
}
