import { useEffect, useState } from 'react';
import api from '../../api.js';
import { idDe, mensagemErroApi } from '../../utils/formulario.js';
import { alertasPorColaborador } from './documentacao/statusDocumento.js';
import DetalhesDocumentosColaborador from './documentacao/DetalhesDocumentosColaborador.jsx';
import AlertasDocumentacao from './documentacao/AlertasDocumentacao.jsx';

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

  const alertas = alertasPorColaborador(colaboradores);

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

        <DetalhesDocumentosColaborador colaboradorSelecionado={colaboradorSelecionado} docs={docs} />
      </div>

      <AlertasDocumentacao alertas={alertas} />
    </div>
  );
}
