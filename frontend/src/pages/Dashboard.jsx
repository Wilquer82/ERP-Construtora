import { useEffect, useState } from 'react';
import api, { fmtMoeda } from '../api.js';
import AlertasOperacionais from './Dashboard/AlertasOperacionais.jsx';
import GraficosDashboard from './Dashboard/GraficosDashboard.jsx';
import MateriaisAbaixoMinimo from './Dashboard/MateriaisAbaixoMinimo.jsx';
import ObrasRecentes from './Dashboard/ObrasRecentes.jsx';
import { montarCardsDashboard, montarPieObrasPorStatus, montarBarAvancoObras } from './Dashboard/dadosDashboard.js';

export default function Dashboard() {
  const [dados, setDados] = useState(null);
  const [fluxo, setFluxo] = useState([]);
  const [alertas, setAlertas] = useState({ estoqueBaixo: [], contasVencendo: [], obrasAtrasadas: [] });
  const [erroAlertas, setErroAlertas] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/resumo'),
      api.get('/dashboard/fluxo-caixa')
    ]).then(([resumo, fluxoCaixa]) => {
      setDados(resumo.data);
      setFluxo(fluxoCaixa.data || []);
    }).catch(() => {
      setDados(null);
      setFluxo([]);
    });
    api.get('/dashboard/alertas').then((alertasResponse) => {
      setAlertas(alertasResponse.data);
      setErroAlertas('');
    }).catch(() => {
      setAlertas({ estoqueBaixo: [], contasVencendo: [], obrasAtrasadas: [] });
      setErroAlertas('Não foi possível carregar os alertas operacionais.');
    });
  }, []);

  if (!dados) return <div className="vazio">Carregando indicadores...</div>;

  const cards = montarCardsDashboard(dados, fmtMoeda);
  const pieData = montarPieObrasPorStatus(dados);
  const barData = montarBarAvancoObras(dados);

  return (
    <div>
      <div className="topbar"><h1>Dashboard</h1></div>
      {erroAlertas && <div className="erro" role="alert">{erroAlertas}</div>}
      <AlertasOperacionais alertas={alertas} />
      <div className="grid-cards">
        {cards.map((c) => (
          <div key={c.rotulo} className={`kpi ${c.cls}`}>
            <div className="rotulo">{c.rotulo}</div>
            <div className="valor">{c.valor}</div>
          </div>
        ))}
      </div>

      <GraficosDashboard fluxo={fluxo} pieData={pieData} barData={barData} />

      <MateriaisAbaixoMinimo dados={dados} />

      <ObrasRecentes dados={dados} />
    </div>
  );
}
