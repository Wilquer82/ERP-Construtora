import { useEffect, useState } from 'react';
import api from '../../api.js';
import TabelaFolha from './folha/TabelaFolha.jsx';
import { mensagemErroApi } from '../../utils/formulario.js';

const meses = ['Janeiro', 'Feverdeiro', 'Marco', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const linhaCsvFolha = (f) => [
  f.colaborador?.nome || '',
  f.colaborador?.cpf || '',
  f.colaborador?.funcao || '',
  f.colaborador?.tipo || '',
  (f.valorDiaria || 0).toFixed(2),
  f.diasTrabalhados || 0,
  (f.totalBruto || 0).toFixed(2),
  (f.adiantamentos || 0).toFixed(2),
  (f.totalLiquido || 0).toFixed(2),
  f.obra?.nome || '',
  f.status
].join(';');

export default function Folha() {
  const mesAtual = new Date().getMonth() + 1;
  const anoAtual = new Date().getFullYear();
  const [folhas, setFolhas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mês, setMes] = useState(mesAtual);
  const [ano, setAno] = useState(anoAtual);

  // Dados reais: GET /folhas?mes=&ano= (colaborador e obra populados).
  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    api.get('/folhas', { params: { mes: mês, ano } })
      .then((r) => { if (ativo) { setFolhas(Array.isArray(r.data) ? r.data : []); setErro(''); } })
      .catch((err) => {
        if (ativo) {
          setFolhas([]);
          setErro(mensagemErroApi(err, 'Nao foi possivel carregar a folha.'));
        }
      })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [mês, ano]);

  const handleExportCSV = () => {
    const header = 'Nome,CPF,Funcao,Tipo,Diaria,Dias Trabalhados,Bruto,Adiantamentos,Liquido,Obra,Status';
    const rows = folhas.map(linhaCsvFolha);

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `folha-${mês}-${ano}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="topbar">
        <h1>Folha de Pagamento</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'end' }}>
          <div className="campo"><label>Mês</label>
            <select value={mês} onChange={(e) => setMes(Number(e.target.value))}>
              {meses.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="campo"><label>Ano</label><input type="number" value={ano} onChange={(e) => setAno(Number(e.target.value))} style={{ width: 80 }} /></div>
          <button className="btn btn-linha" onClick={handleExportCSV}>Exportar CSV</button>
        </div>
      </div>

      <div className="card">
        {erro && <div className="erro">{erro}</div>}
        {carregando ? (
          <div className="vazio">Carregando folha...</div>
        ) : folhas.length === 0 ? (
          <div className="vazio">Nenhuma folha para este período.</div>
        ) : (
          <TabelaFolha folhas={folhas} />
        )}
      </div>
    </div>
  );
}
