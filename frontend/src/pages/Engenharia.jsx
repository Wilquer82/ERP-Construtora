import { useEffect, useState } from 'react';
import api from '../api.js';
export default function Engenharia() {
  const [obras, setObras] = useState([]);
  const [ultima, setUltima] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { api.get('/obras').then((r) => setObras(r.data.obras || r.data || [])).catch(() => setErro('Erro ao carregar obras.')); }, []);
  const consultar = (id) => api.get(`/engenharia/obras/${id}/ultima-medicao`).then((r) => setUltima(r.data)).catch(() => setErro('Sem acesso à Engenharia.'));
  return (<div><h1>Engenharia</h1>{erro && <p>{erro}</p>}
    <p>Projetos, planilhas, medições contratuais, fotos confirmadas e RDO com prévia.</p>
    <ul>{obras.map((o) => <li key={o._id}>{o.nome} <button onClick={() => consultar(o._id)}>Última medição</button></li>)}</ul>
    {ultima && <p>{ultima.medicao ? `Medição ${ultima.medicao.numero}: R$ ${ultima.medicao.valorMedido} (${ultima.medicao.status}) — fonte: ${ultima.fonte}` : ultima.mensagem}</p>}
  </div>);
}
