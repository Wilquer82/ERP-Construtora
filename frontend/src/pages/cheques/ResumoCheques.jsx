import { fmtMoeda } from '../../api.js';

export default function ResumoCheques({ resumo }) {
  return (
        <div className="grid-cards" style={{marginBottom: 16}}>
          <div className="kpi"><div className="rotulo">Em dia</div><div className="valor">{fmtMoeda(resumo.emDia?.total || 0)} ({resumo.emDia?.count || 0})</div></div>
          <div className="kpi"><div className="rotulo">Pagos</div><div className="valor">{fmtMoeda(resumo.pagos?.total || 0)} ({resumo.pagos?.count || 0})</div></div>
          <div className="kpi"><div className="rotulo">Em atraso</div><div className="valor">{fmtMoeda(resumo.emAtraso?.total || 0)} ({resumo.emAtraso?.count || 0})</div></div>
          <div className="kpi"><div className="rotulo">Devolvidos</div><div className="valor">{fmtMoeda(resumo.devolvidos?.total || 0)} ({resumo.devolvidos?.count || 0})</div></div>
          <div className="kpi"><div className="rotulo">Sustados</div><div className="valor">{fmtMoeda(resumo.sustados?.total || 0)} ({resumo.sustados?.count || 0})</div></div>
        </div>
  );
}
