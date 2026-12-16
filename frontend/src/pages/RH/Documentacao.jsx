import { useEffect, useState } from 'react';
import api from '../../api.js';
import { idDe, mensagemErroApi } from '../../utils/formulario.js';

const ROTULO_RECIBO = { true: 'Assinado', false: 'Não assinado' };

// Status calculado da validade real do documento (o model nao guarda status).
function statusDoDocumento(doc) {
  if (!doc.validade) return 'valido';
  const validade = new Date(doc.validade).getTime();
  if (validade < Date.now()) return 'vencido';
  if (validade < Date.now() + 15 * 24 * 60 * 60 * 1000) return 'vence_em_breve';
  return 'valido';
}

function documentoEmAlerta(doc) {
  return statusDoDocumento(doc) !== 'valido' || doc.reciboAssinado === false;
}

const statusCores = {
  valido: '#22c55e',
  vencido: '#ef4444',
  vence_em_breve: '#f59e0b',
  renovando: '#3b82f6'
};

const statusLabels = {
  valido: 'Válido',
  vencido: 'Vencido',
  vence_em_breve: 'Vence em breve',
  renovando: 'Renovando'
};

export default function Documentacao() {
  const [colaboradorSelecionado, setColaboradorSelecionado] = useState(null);
  const [colaboradores, setColaboradores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const docs = colaboradorSelecionado?.documentos || [];

  // Dados reais: GET /colaboradores (documentos vem embutidos no colaborador).
  useEffect(() => {
    let ativo = true;
    api.get('/colaboradores')
      .then((r) => { if (ativo) setColaboradores(Array.isArray(r.data) ? r.data : []); })
      .catch((err) => {
        if (ativo) setErro(mensagemErroApi(err, 'Nao foi possivel carregar os colaboradores.'));
      })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  const alertas = colaboradores
    .map((colab) => ({ colab, doc: (colab.documentos || []).find(documentoEmAlerta) }))
    .filter(({ doc }) => doc);

  return (
    <div>
      <div className="topbar">
        <h1>Documentação de colaboradores</h1>
      </div>

      <div className="card">
        {erro && <div className="erro">{erro}</div>}
        {carregando && <div className="vazio">Carregando colaboradores...</div>}
        {!carregando && !erro && colaboradores.length === 0 && (
          <div className="vazio">Nenhum colaborador cadastrado.</div>
        )}
        <div className="campo">
          <label>Selecionar colaborador</label>
          <select value={idDe(colaboradorSelecionado)} onChange={(e) => {
            const col = colaboradores.find((c) => c._id === e.target.value);
            setColaboradorSelecionado(col || null);
          }}>
            <option value="">— Selecione —</option>
            {colaboradores.map((c) => (
              <option key={c._id} value={c._id}>{c.nome}</option>
            ))}
          </select>
        </div>

        {colaboradorSelecionado && (
          <div style={{ marginTop: 12 }}>
            <h3>{colaboradorSelecionado.nome} — {colaboradorSelecionado.funcao}</h3>
            <p style={{ color: '#64748b' }}>CPF: {colaboradorSelecionado.cpf}</p>

            {docs.length === 0 ? (
              <div className="vazio">Nenhum documento cadastrado.</div>
            ) : (
              <table>
                <thead>
                  <tr><th>Tipo</th><th>Nome</th><th>Emissão</th><th>Validade</th><th>Recibo</th><th>Status</th><th>Ação</th></tr>
                </thead>
                <tbody>
                  {docs.map((doc, i) => {
                    const status = statusDoDocumento(doc);
                    return (
                      <tr key={i}>
                        <td>{doc.tipo?.replace('_', ' ') || '-'}</td>
                        <td>{doc.nome}</td>
                        <td>{doc.dataEmissao ? new Date(doc.dataEmissao).toLocaleDateString('pt-BR') : '-'}</td>
                        <td>{doc.validade ? new Date(doc.validade).toLocaleDateString('pt-BR') : '—'}</td>
                        <td>{ROTULO_RECIBO[doc.reciboAssinado] || '—'}</td>
                        <td><span style={{ background: statusCores[status] || '#64748b', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 11 }}>{statusLabels[status] || status}</span></td>
                        <td>
                          <button className="btn btn-linha btn-mini" disabled title="Upload de documento do colaborador ainda nao disponivel">Upload</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Alertas por colaborador</h3>
        {alertas.length === 0 ? (
          <div className="vazio">Nenhum alerta de documentacao.</div>
        ) : (
        <table>
          <thead><tr><th>Colaborador</th><th>Documento</th><th>Status</th><th>Vencimento</th></tr></thead>
          <tbody>
            {alertas.map(({ colab, doc }) => (
              <tr key={colab._id}>
                <td>{colab.nome}</td>
                <td>{doc.nome}</td>
                <td>{statusLabels[statusDoDocumento(doc)] || statusDoDocumento(doc)}</td>
                <td>{doc.validade ? new Date(doc.validade).toLocaleDateString('pt-BR') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>
    </div>
  );
}
