import Link from 'next/link';
import { db } from '@/lib/db';
import { requerirAdmin } from '@/lib/session';
import { agregarUsuario, alternarUsuario, cargaMasiva } from '../../actions';

export default async function Personal() {
  await requerirAdmin();
  const { data } = await db
    .from('cap_usuarios')
    .select('id,carnet,nombre,rol,activo')
    .order('nombre');

  return (
    <>
      <Link href="/admin" className="volver">← Panel</Link>
      <h1>Personal</h1>

      <form action={agregarUsuario} className="card">
        <strong>Agregar o actualizar una persona</strong>
        <label>Carnet</label>
        <input name="carnet" />
        <label>Nombre</label>
        <input name="nombre" />
        <label>Rol</label>
        <select name="rol">
          <option value="usuario">Usuario</option>
          <option value="admin">Administrador</option>
        </select>
        <button className="btn">Guardar</button>
      </form>

      <form action={cargaMasiva} className="card">
        <strong>Carga masiva</strong>
        <p style={{ margin: '6px 0' }}>
          Pega desde Excel dos columnas: carnet y nombre (una persona por línea).
        </p>
        <textarea name="lista" placeholder={'1234567\tCarlos Pérez\n7654321\tMaría López'} />
        <button className="btn">Cargar lista</button>
      </form>

      <h2>Lista ({data?.length || 0})</h2>
      {data?.map((u) => (
        <div className="card fila" key={u.id}>
          <div>
            <strong>{u.nombre}</strong>
            <br />
            <small>
              {u.carnet} · {u.rol === 'admin' ? 'Administrador' : 'Usuario'}
              {!u.activo && ' · INACTIVO'}
            </small>
          </div>
          <form action={alternarUsuario.bind(null, u.id, !u.activo)}>
            <button className={'btn mini ' + (u.activo ? 'sec' : '')}>
              {u.activo ? 'Desactivar' : 'Activar'}
            </button>
          </form>
        </div>
      ))}
    </>
  );
}
