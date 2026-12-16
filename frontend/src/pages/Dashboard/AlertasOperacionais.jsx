import { Link } from 'react-router-dom';
import { fmtMoeda, fmtData } from '../../api.js';

export default function AlertasOperacionais({ alertas }) {
  return (
    <>
      {(alertas.estoqueBaixo.length > 0 || alertas.contasVencendo.length > 0 || alertas.obrasAtrasadas.length > 0) && (
        <div className="card" style={{ marginBottom: 18, borderColor: 'var(--aviso)' }}>
          <h3>Alertas operacionais</h3>
          {alertas.estoqueBaixo.length > 0 && <p><strong>Estoque abaixo do mínimo:</strong> {alertas.estoqueBaixo.map((material) => `${material.nome} (${material.estoqueAtual}/${material.estoqueMinimo})`).join(' • ')} <Link to="/materiais">Ver estoque</Link></p>}
          {alertas.contasVencendo.length > 0 && <p><strong>Contas a pagar vencendo em até 3 dias:</strong> {alertas.contasVencendo.map((conta) => `${conta.descricao} (${fmtData(conta.dataVencimento)} — ${fmtMoeda(conta.valor)})`).join(' • ')} <Link to="/financeiro">Abrir financeiro</Link></p>}
          {alertas.obrasAtrasadas.length > 0 && <p><strong>Obras atrasadas mais de 10 p.p.:</strong> {alertas.obrasAtrasadas.map((obra) => `${obra.nome} (previsto ${obra.percentualPrevisto}%, realizado ${obra.percentualConclusao}%)`).join(' • ')} <Link to="/obras">Ver obras</Link></p>}
        </div>
      )}
    </>
  );
}
