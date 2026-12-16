export default function TabelaFolha({ folhas }) {
  return (
    <>
            <table>
              <thead>
                <tr>
                  <th>Colaborador</th>
                  <th>Função</th>
                  <th>Tipo</th>
                  <th>Diária (R$)</th>
                  <th>Dias trabalhados</th>
                  <th>Bruto (R$)</th>
                  <th>Adiantamentos (R$)</th>
                  <th>Líquido (R$)</th>
                  <th>Obra</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {folhas.map((f) => (
                  <tr key={f._id}>
                    <td>{f.colaborador?.nome || '-'}</td>
                    <td>{f.colaborador?.funcao || '-'}</td>
                    <td>{f.colaborador?.tipo || '-'}</td>
                    <td>{f.valorDiaria?.toFixed(2) || '0.00'}</td>
                    <td>{f.diasTrabalhados || 0}</td>
                    <td>{(f.totalBruto || 0).toFixed(2)}</td>
                    <td>{(f.adiantamentos || 0).toFixed(2)}</td>
                    <td><strong>{(f.totalLiquido || 0).toFixed(2)}</strong></td>
                    <td>{f.obra?.nome || '-'}</td>
                    <td>{f.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <strong>Total geral: R$ {folhas.reduce((s, f) => s + (f.totalLiquido || 0), 0).toFixed(2)}</strong>
            </div>
    </>
  );
}
