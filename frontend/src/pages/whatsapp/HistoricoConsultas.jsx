export default function HistoricoConsultas({ historico }) {
  return (
      <details style={{marginBottom: 16}}>
        <summary>Histórico de consultas ({historico.length})</summary>
        {historico.length === 0 ? <p>Nenhuma consulta anterior.</p> : historico.map(item => (
          <div className="card" key={item._id} style={{marginTop: 8}}>
            <small>{new Date(item.createdAt).toLocaleString('pt-BR')}</small>
            <p><strong>{item.pergunta}</strong></p>
            <p style={{whiteSpace: 'pre-wrap'}}>{item.resposta}</p>
          </div>
        ))}
      </details>
  );
}
