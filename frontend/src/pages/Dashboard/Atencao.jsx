import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api.js';
import { mensagemErroApi } from '../../utils/formulario.js';

const statusCores = { atencao: '#eab308', critico: '#ef4444' };

// Dashboard de atenção com dados reais:
// - Lembretes pendentes (GET /lembretes?status=pendente), agrupados por categoria.
// - Certidões vencidas ou vencendo em até 30 dias (GET /certidoes).
// Sem dado no banco, cada cartão mostra o estado vazio honesto.
export default function Atencao() {
  const [lembretes, setLembretes] = useState([]);
  const [certidoes, setCertidoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    Promise.all([
      api.get('/lembretes', { params: { status: 'pendente' } }),
      api.get('/certidoes'),
    ])
      .then(([rLembretes, rCertidoes]) => {
        if (!ativo) return;
        setLembretes(Array.isArray(rLembretes.data) ? rLembretes.data : []);
        setCertidoes(Array.isArray(rCertidoes.data) ? rCertidoes.data : []);
      })
      .catch((err) => {
        if (ativo) setErro(mensagemErroApi(err, 'Nao foi possivel carregar os itens de atencao.'));
      })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  const porCategoria = (categoria, prioridade) => lembretes.filter(
    (l) => l.categoria === categoria && (!prioridade || l.prioridade === prioridade)
  );
  // Lembretes financeiros gerados pelo backend trazem "Conta a pagar..." /
  // "Conta a receber..." no titulo; a separacao usa esse texto real.
  const financeiro = (trecho) => lembretes.filter(
    (l) => l.categoria === 'financeiro'
      && l.prioridade === 'critico'
      && String(l.titulo || '').toLowerCase().includes(trecho)
  );

  const limite30Dias = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const certidoesAtencao = certidoes
    .filter((c) => c.dataVencimento && new Date(c.dataVencimento).getTime() <= limite30Dias)
    .map((c) => ({
      _id: c._id,
      titulo: `Certidão ${c.tipo}: ${c.nome}`,
      data: c.dataVencimento,
      prioridade: new Date(c.dataVencimento).getTime() < Date.now() || c.status === 'vencida'
        ? 'critico'
        : 'atencao',
    }));

  const widgets = [
    {
      titulo: 'Contratos públicos — etapas críticas',
      criticidade: 'critico',
      itens: porCategoria('contratos'),
      link: '/contratos',
    },
    {
      titulo: 'Contas a pagar — vencem/vencidas',
      criticidade: 'critico',
      itens: financeiro('pagar'),
      link: '/financeiro',
    },
    {
      titulo: 'Contas a receber — inadimplência',
      criticidade: 'critico',
      itens: financeiro('receber'),
      link: '/financeiro',
    },
    {
      titulo: 'Obras — atrasadas ou físico < financeiro',
      criticidade: 'critico',
      itens: porCategoria('obras', 'critico'),
      link: '/obras',
    },
    {
      titulo: 'Certidões — vencem em ≤ 30 dias',
      criticidade: 'atencao',
      itens: certidoesAtencao,
      link: '/obras',
    },
    {
      titulo: 'RH — ASO, EPI, documentos pendentes',
      criticidade: 'atencao',
      itens: porCategoria('rh'),
      link: '/rh',
    },
  ].sort((a, b) => {
    if (a.criticidade === 'critico' && b.criticidade !== 'critico') return -1;
    if (a.criticidade !== 'critico' && b.criticidade === 'critico') return 1;
    return a.itens.length - b.itens.length;
  });

  const totalCriticos = lembretes.filter((l) => l.prioridade === 'critico').length
    + certidoesAtencao.filter((c) => c.prioridade === 'critico').length;
  const totalAtencao = lembretes.filter((l) => l.prioridade === 'atencao').length
    + certidoesAtencao.filter((c) => c.prioridade === 'atencao').length;

  return (
    <div>
      <div className="topbar">
        <h1>Dashboard</h1>
        <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>
          {carregando
            ? 'Carregando itens de atenção...'
            : `${totalCriticos} item(s) crítico(s) • ${totalAtencao} item(s) de atenção`}
        </p>
      </div>

      {erro && <div className="erro">{erro}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {widgets.map((w) => (
          <div key={w.titulo} className="card" style={{ padding: 16, borderTop: `3px solid ${w.criticidade === 'critico' ? '#ef4444' : '#eab308'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0, color: 'var(--primaria-escura)' }}>{w.titulo}</h3>
              <Link to={w.link} className="btn btn-linha btn-mini">Ver detalhes</Link>
            </div>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>{w.itens.length} item(s) precisam de atenção</p>
            {carregando ? (
              <div className="vazio">Carregando...</div>
            ) : w.itens.length === 0 ? (
              <div className="vazio">Nenhum item</div>
            ) : (
              <table>
                <thead>
                  <tr><th>Prioridade</th><th>Descrição</th><th>Vencimento</th></tr>
                </thead>
                <tbody>
                  {w.itens.slice(0, 5).map((item) => (
                    <tr key={item._id}>
                      <td><span style={{ background: statusCores[item.prioridade] || '#64748b', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 11 }}>{item.prioridade}</span></td>
                      <td>{item.titulo}</td>
                      <td>{item.data ? new Date(item.data).toLocaleDateString('pt-BR') : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
