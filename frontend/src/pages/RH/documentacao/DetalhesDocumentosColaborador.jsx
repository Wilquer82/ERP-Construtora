import { statusDoDocumento, ROTULO_RECIBO, statusCores, statusLabels } from './statusDocumento.js';

export default function DetalhesDocumentosColaborador({ colaboradorSelecionado, docs }) {
  return (
    <>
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
    </>
  );
}
