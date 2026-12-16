import { useEffect, useState } from 'react';
import api from '../api.js';
import { exportarRelatorioObraPdf } from '../utils/exporters.js';
import { isOnline, saveMedicaoOffline, getUnsyncedMedicoes, syncMedicoesOffline, onOnlineChange } from '../utils/offlineDB.js';
import TabelaObras from './obras/TabelaObras.jsx';
import ModalEtapasObra from './obras/ModalEtapasObra.jsx';
import ModalObra from './obras/ModalObra.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazio = { codigo: '', nome: '', descricao: '', endereco: '', cidade: '', uf: '', cliente: '', status: 'planejamento', valorOrcamento: 0, dataInicio: '', dataPrevisaoFim: '', responsavel: '' };

export default function Obras() {
  const [lista, setLista] = useState([]);
  const [erro, setErro] = useState('');
  const [clientes, setClientes] = useState([]);
  const [filtroStatus, setFiltroStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);
  const [obraEtapas, setObraEtapas] = useState(null);
  const [etapas, setEtapas] = useState([]);
  const [medicoes, setMedicoes] = useState([]);
  const [etapaForm, setEtapaForm] = useState({ descricao: '', unidade: 'un', quantidadeTotal: '', precoUnitario: '' });
  const [medicaoForm, setMedicaoForm] = useState({ etapa: '', quantidade: '', data: dataParaInput(new Date().toISOString()), observacao: '' });
  const [medicaoAtual, setMedicaoAtual] = useState(null);
  const [sugestoesEstoque, setSugestoesEstoque] = useState([]);
  const [baixasConcluidas, setBaixasConcluidas] = useState([]);
  const [erroEtapas, setErroEtapas] = useState('');
  const [online, setOnline] = useState(isOnline());
  const [medicoesOffline, setMedicoesOffline] = useState(0);
  const [periodoRelatorio, setPeriodoRelatorio] = useState(() => {
    const hoje = new Date();
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    return {
      inicio: `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}-${String(inicio.getDate()).padStart(2, '0')}`,
      fim: `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
    };
  });

  const carregar = () => {
    api.get('/obras').then((r) => setLista(r.data));
    api.get('/clientes').then((r) => setClientes(r.data));
  };
  useEffect(() => { carregar(); }, []);
  useEffect(() => {
    const updateOnline = (status) => {
      setOnline(status);
      if (status) {
        carregarMedicoesOffline();
        sincronizar();
      }
    };
    onOnlineChange(updateOnline);
    carregarMedicoesOffline();
  }, []);

  const carregarMedicoesOffline = async () => {
    const pendentes = await getUnsyncedMedicoes();
    setMedicoesOffline(pendentes.length);
  };

  const sincronizar = async () => {
    if (medicoesOffline === 0) return;
    const result = await syncMedicoesOffline(api);
    if (result.synced > 0) {
      carregarMedicoesOffline();
      carregar();
    }
  };

  const abrirNovo = () => { setEditando(null); setForm(vazio); setModal(true); };
  const abrirEdicao = (o) => {
    const dadosObra = { ...o };
    delete dadosObra.percentualConclusao;
    delete dadosObra.percentualFinanceiro;
    delete dadosObra.valorOrcamentoComparativo;
    delete dadosObra.valorConsumido;
    setEditando(o._id);
    setForm({ ...vazio, ...dadosObra, cliente: idDe(o.cliente), dataInicio: dataParaInput(o.dataInicio), dataPrevisaoFim: dataParaInput(o.dataPrevisaoFim) });
    setModal(true);
  };

  const abrirEtapas = async (obra) => {
    setObraEtapas(obra);
    setEtapaForm({ descricao: '', unidade: 'un', quantidadeTotal: '', precoUnitario: '' });
    setMedicaoForm({ etapa: '', quantidade: '', data: dataParaInput(new Date().toISOString()), observacao: '' });
    setMedicaoAtual(null);
     setSugestoesEstoque([]);
     setBaixasConcluidas([]);
     setErroEtapas('');
     try {
       const [resEtapas, resMedicoes] = await Promise.all([
         api.get(`/obras/${obra._id}/etapas`),
         api.get('/medicoes', { params: { obra: obra._id } })
       ]);
       setEtapas(resEtapas.data);
       setMedicoes(resMedicoes.data);
     } catch (error) {
       const offlineMedicoes = await getUnsyncedMedicoes().catch(() => []);
       const offlineFiltradas = offlineMedicoes.filter((m) => String(m.obra) === String(obra._id));
       if (offlineFiltradas.length > 0) {
         setMedicoes(offlineFiltradas);
       }
       setErroEtapas(mensagemErroApi(error, 'Nao foi possivel carregar etapas e medicoes.'));
     }
   };

  const salvarEtapa = async (e) => {
    e.preventDefault();
    setErroEtapas('');
    try {
      const resposta = await api.post(`/obras/${obraEtapas._id}/etapas`, {
        ...etapaForm,
        quantidadeTotal: Number(etapaForm.quantidadeTotal),
        precoUnitario: Number(etapaForm.precoUnitario)
      });
      setEtapas((atuais) => [...atuais, resposta.data]);
      setEtapaForm({ descricao: '', unidade: 'un', quantidadeTotal: '', precoUnitario: '' });
    } catch (error) {
      setErroEtapas(mensagemErroApi(error, 'Não foi possível salvar a etapa.'));
    }
  };

  const salvarMedicao = async (e) => {
    e.preventDefault();
    setErroEtapas('');

    if (!online) {
      try {
        await saveMedicaoOffline({
          obra: String(obraEtapas._id),
          etapa: String(medicaoForm.etapa),
          quantidade: Number(medicaoForm.quantidade),
          data: medicaoForm.data,
          responsavel: '',
          observacao: medicaoForm.observacao
        });
        setMedicaoForm((atual) => ({ ...atual, quantidade: '', observacao: '' }));
        setMedicoesOffline((prev) => prev + 1);
        setSugestoesEstoque([]);
        setBaixasConcluidas([]);
      } catch (error) {
        setErroEtapas('Nao foi possivel salvar a medição offline.');
      }
      return;
    }

    try {
      const resposta = await api.post('/medicoes', {
        obra: obraEtapas._id,
        etapa: medicaoForm.etapa,
        quantidade: Number(medicaoForm.quantidade),
        data: medicaoForm.data,
        observacao: medicaoForm.observacao
      });
      setEtapas((atuais) => atuais.map((etapa) => etapa._id === resposta.data.etapa._id ? resposta.data.etapa : etapa));
      setMedicoes((atuais) => [resposta.data.medicao, ...atuais]);
      setMedicaoAtual(resposta.data.medicao);
      setSugestoesEstoque(resposta.data.sugestoesEstoque || []);
      setBaixasConcluidas([]);
      setMedicaoForm((atual) => ({ ...atual, quantidade: '', observacao: '' }));
      carregar();
    } catch (error) {
      setErroEtapas(mensagemErroApi(error, 'Não foi possível registrar a medição.'));
    }
  };

  const baixarEstoqueSugerido = async (sugestao) => {
    if (!medicaoAtual) return;
    setErroEtapas('');
    try {
      await api.post(`/medicoes/${medicaoAtual._id}/baixa-estoque`, { material: sugestao.material });
      setBaixasConcluidas((atuais) => [...atuais, String(sugestao.material)]);
    } catch (error) {
      setErroEtapas(mensagemErroApi(error, 'Não foi possível dar baixa no estoque.'));
    }
  };

  const exportarRelatorioObra = async (obra) => {
    try {
      const resposta = await api.get(`/obras/${obra._id}/relatorio`, { params: periodoRelatorio });
      exportarRelatorioObraPdf(resposta.data);
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível gerar o relatório da obra.'));
    }
  };

  const salvar = async (e) => {
    e.preventDefault();
    const payload = { ...form, valorOrcamento: Number(form.valorOrcamento) };
    if (editando) await api.put(`/obras/${editando}`, payload);
    else await api.post('/obras', payload);
    setModal(false); carregar();
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir esta obra?')) return;
    try { await api.delete(`/obras/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  const filtradas = filtroStatus ? lista.filter((o) => o.status === filtroStatus) : lista;

  return (
    <div>
      <div className="topbar">
        <h1>Obras</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
          <label className="campo"><span>Relatório desde</span><input type="date" value={periodoRelatorio.inicio} onChange={(e) => setPeriodoRelatorio({ ...periodoRelatorio, inicio: e.target.value })} /></label>
          <label className="campo"><span>Até</span><input type="date" value={periodoRelatorio.fim} onChange={(e) => setPeriodoRelatorio({ ...periodoRelatorio, fim: e.target.value })} /></label>
          <button className="btn btn-destaque" onClick={abrirNovo}>+ Nova obra</button>
        </div>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}


      <div className="card">
        <TabelaObras filtradas={filtradas} filtroStatus={filtroStatus} setFiltroStatus={setFiltroStatus}
          abrirEdicao={abrirEdicao} abrirEtapas={abrirEtapas} exportarRelatorioObra={exportarRelatorioObra} excluir={excluir} />

        {obraEtapas && (
          <ModalEtapasObra obraEtapas={obraEtapas} online={online} medicoesOffline={medicoesOffline}
            sincronizar={sincronizar} erroEtapas={erroEtapas} etapas={etapas} etapaForm={etapaForm}
            setEtapaForm={setEtapaForm} salvarEtapa={salvarEtapa} medicaoForm={medicaoForm}
            setMedicaoForm={setMedicaoForm} salvarMedicao={salvarMedicao} sugestoesEstoque={sugestoesEstoque}
            baixasConcluidas={baixasConcluidas} baixarEstoqueSugerido={baixarEstoqueSugerido}
            medicoes={medicoes} onFechar={() => setObraEtapas(null)} />
        )}
      </div>

      {modal && <ModalObra editando={editando} form={form} setForm={setForm} clientes={clientes} onFechar={() => setModal(false)} salvar={salvar} />}
    </div>
  );
}
