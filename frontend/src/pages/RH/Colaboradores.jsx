import { useCallback, useEffect, useState } from 'react';
import api from '../../api.js';
import TabelaColaboradores from './colaboradores/TabelaColaboradores.jsx';
import ModalAlocarColaborador from './colaboradores/ModalAlocarColaborador.jsx';
import { dataParaInput, mensagemErroApi } from '../../utils/formulario.js';

export default function Colaboradores() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [filtroObra, setFiltroObra] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [modalAlocar, setModalAlocar] = useState(false);
  const [colaboradorAlocando, setColaboradorAlocando] = useState(null);
  const [obraDestino, setObraDestino] = useState('');
  const [dataInicio, setDataInicio] = useState(dataParaInput(new Date().toISOString()));
  const [salvando, setSalvando] = useState(false);

  // Dados reais: GET /colaboradores e GET /obras.
  const carregar = useCallback(() => {
    setCarregando(true);
    return Promise.all([api.get('/colaboradores'), api.get('/obras')])
      .then(([rColaboradores, rObras]) => {
        setLista(Array.isArray(rColaboradores.data) ? rColaboradores.data : []);
        setObras(Array.isArray(rObras.data) ? rObras.data : []);
        setErro('');
      })
      .catch((err) => setErro(mensagemErroApi(err, 'Nao foi possivel carregar os colaboradores.')))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const filtered = lista.filter((c) => {
    if (filtroObra && String(c.obraAtual || '') !== filtroObra) return false;
    if (filtroStatus && c.status !== filtroStatus) return false;
    return true;
  });

  const abrirAlocar = (colab) => {
    setColaboradorAlocando(colab);
    setObraDestino(colab.obraAtual ? String(colab.obraAtual) : '');
    setDataInicio(dataParaInput(new Date().toISOString()));
    setModalAlocar(true);
  };

  const salvarAlocacao = async (e) => {
    e.preventDefault();
    if (!colaboradorAlocando || !obraDestino) return;
    setSalvando(true);
    try {
      await api.post(`/colaboradores/${colaboradorAlocando._id}/alocar`, {
        obra: obraDestino,
        dataInicio
      });
      setModalAlocar(false);
      await carregar();
    } catch (err) {
      setErro(mensagemErroApi(err, 'Nao foi possivel salvar a alocacao.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Colaboradores</h1>
      </div>

      <TabelaColaboradores
        obras={obras}
        filtroObra={filtroObra}
        setFiltroObra={setFiltroObra}
        filtroStatus={filtroStatus}
        setFiltroStatus={setFiltroStatus}
        erro={erro}
        carregando={carregando}
        filtered={filtered}
        abrirAlocar={abrirAlocar}
      />

      {modalAlocar && colaboradorAlocando && (
        <ModalAlocarColaborador
          colaboradorAlocando={colaboradorAlocando}
          obras={obras}
          obraDestino={obraDestino}
          setObraDestino={setObraDestino}
          dataInicio={dataInicio}
          setDataInicio={setDataInicio}
          salvando={salvando}
          onFechar={() => setModalAlocar(false)}
          salvarAlocacao={salvarAlocacao}
        />
      )}
    </div>
  );
}
