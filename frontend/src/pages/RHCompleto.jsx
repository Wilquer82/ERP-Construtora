import { useEffect, useState } from 'react';
import api from '../api.js';
export default function RHCompleto() {
  const [d, setD] = useState(null); const [erro, setErro] = useState('');
  useEffect(() => { api.get('/rh/dashboard').then((r) => setD(r.data)).catch(() => setErro('Sem acesso ao RH completo.')); }, []);
  return (<div><h1>RH completo</h1>{erro && <p>{erro}</p>}
    <p>Ativos/inativos, férias, cursos/NR, veículos e calendário com prévia e confirmação.</p>
    {d && <ul><li>Ativos: {d.ativos}</li><li>Inativos: {d.inativos}</li>
    <li>Trabalhando hoje: {d.trabalhandoHoje}</li><li>Férias próximas: {d.feriasProximas}</li>
    <li>Cursos vencendo: {d.cursosVencendo} · vencidos: {d.cursosVencidos}</li></ul>}
  </div>);
}
