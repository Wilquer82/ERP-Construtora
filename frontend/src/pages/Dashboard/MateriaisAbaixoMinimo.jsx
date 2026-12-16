export default function MateriaisAbaixoMinimo({ dados }) {
  return (
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 12, color: 'var(--primaria-escura)' }}>Materiais abaixo do estoque mínimo</h3>
        {dados.materiaisAbaixoLista.length === 0 ? (
          <div className="vazio">Todos os materiais atendem o nível mínimo.</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {dados.materiaisAbaixoLista.map((material) => (
              <li key={material.nome} style={{ marginBottom: 8 }}>
                <strong>{material.nome}</strong> — faltam {material.falta} {material.falta === 1 ? 'unidade' : 'unidades'} (estoque {material.estoqueAtual} / mínimo {material.estoqueMinimo}).
              </li>
            ))}
          </ul>
        )}
      </div>
  );
}
