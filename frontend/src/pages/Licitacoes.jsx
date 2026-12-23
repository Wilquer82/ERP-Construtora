import { useEffect, useState } from 'react';
import api from '../api.js';
export default function Licitacoes() {
  const [lista, setLista] = useState([]);
  const [relatorio, setRelatorio] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { api.get('/licitacoes').then((r) => setLista(r.data || [])).catch(() => setErro('Sem acesso a Licitações.')); }, []);
  const ver = (id) => api.get(`/licitacoes/${id}/relatorio`).then((r) => setRelatorio(r.data)).catch(() => setErro('Erro ao gerar relatório.'));
  return (<div><h1>Licitações</h1>{erro && <p>{erro}</p>}
    <p>Município → objeto, matriz edital × Jurídico, garantia como ação obrigatória e separação só após confirmação.</p>
    <ul>{lista.map((l) => <li key={l._id}>{l.municipio?.nome || ''} — {l.objeto} ({l.status}) <button onClick={() => ver(l._id)}>Viabilidade</button></li>)}</ul>
    {relatorio && <div><h2>{relatorio.resultado}</h2><p>{relatorio.localizados}/{relatorio.total} documentos localizados · críticas: {relatorio.pendenciasCriticas} · atenções: {relatorio.atencoes}</p>
    <ul>{relatorio.motivos.map((m) => <li key={m}>{m}</li>)}</ul></div>}
  </div>);
}
