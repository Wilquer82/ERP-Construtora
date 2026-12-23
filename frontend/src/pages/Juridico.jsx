import { useEffect, useState } from 'react';
import api from '../api.js';

const rotulos = { juridica: 'Jurídica', tecnica: 'Técnica', fiscal_trabalhista: 'Fiscal e trabalhista', economico_financeira: 'Econômico-financeira', obra_geral: 'Documentos da obra', outra: 'Outra' };

export default function Juridico() {
  const [painel, setPainel] = useState({ categorias: {}, documentos: [] });
  const [notificacoes, setNotificacoes] = useState([]);
  const [erro, setErro] = useState('');
  useEffect(() => {
    api.get('/juridico/painel').then((r) => setPainel(r.data)).catch(() => setErro('Sem acesso ao Jurídico ou erro ao carregar.'));
    api.get('/juridico/notificacoes').then((r) => setNotificacoes(r.data)).catch(() => {});
  }, []);
  return (
    <div>
      <h1>Jurídico</h1>
      {erro && <p>{erro}</p>}
      <section>
        {Object.entries(painel.categorias).map(([cat, v]) => (
          <p key={cat}><strong>{rotulos[cat] || cat}:</strong> {v.validos} de {v.total} válidos{v.vencendo ? `, ${v.vencendo} vencendo` : ''}{v.vencidos ? `, ${v.vencidos} vencidos` : ''}</p>
        ))}
        {!Object.keys(painel.categorias).length && !erro && <p>Nenhum documento no acervo ainda.</p>}
      </section>
      <h2>Documentos</h2>
      <ul>{painel.documentos.map((d) => <li key={d._id}>{d.titulo} — {rotulos[d.categoria] || d.categoria} — {d.statusValidade}</li>)}</ul>
      <h2>Notificações e ofícios</h2>
      <ul>{notificacoes.map((n) => <li key={n._id}>{n.assunto} — {n.status}{n.prazoResposta ? ` — prazo ${new Date(n.prazoResposta).toLocaleDateString('pt-BR')}` : ''}</li>)}</ul>
    </div>
  );
}
