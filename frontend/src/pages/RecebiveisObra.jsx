import { useEffect, useState } from 'react';
import api from '../api.js';
import TabelaRecebiveis from './recebiveis/TabelaRecebiveis.jsx';
import { ModalRecebivel, ModalReceber, ModalResumoObra } from './recebiveis/ModaisRecebivel.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazioRec = { 
  obra: '', contrato: '', medicao: '', dataMedicao: '', numeroNF: '',
  valorMedicao: 0, dataRecebimento: '', valorRecebido: 0,
  arquivoMedicao: '', arquivoNF: '', comprovanteRecebimento: '',
  status: 'pendente', observacoes: ''
};

export default function RecebiveisObra() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [modal, setModal] = useState(false);
  const [modalReceber, setModalReceber] = useState(false);
  const [modalResumo, setModalResumo] = useState(false);
  const [editando, setEditando] = useState(null);
  const [receberItem, setReceberItem] = useState(null);
  const [resumoObra, setResumoObra] = useState(null);
  const [form, setForm] = useState(vazioRec);
  const [receberForm, setReceberForm] = useState({ dataRecebimento: '', valorRecebido: 0, contaBancaria: '', comprovante: '' });
  const [contasBancarias, setContasBancarias] = useState([]);
  const [erro, setErro] = useState('');
  const [filtroObra, setFiltroObra] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');

  const carregar = async () => {
    try {
      const params = new URLSearchParams();
      if (filtroObra) params.append('obra', filtroObra);
      if (filtroStatus) params.append('status', filtroStatus);
      const [recebiveis, obrs, contrs, contas] = await Promise.all([
        api.get(`/recebiveis-obra?${params}`),
        api.get('/obras'),
        api.get('/contratos'),
        api.get('/contas-bancarias')
      ]);
      setLista(recebiveis.data);
      setObras(obrs.data);
      setContratos(contrs.data);
      setContasBancarias(contas.data.contas || []);
    } catch (error) {
      setErro('Não foi possível carregar recebíveis.');
    }
  };
  useEffect(() => { carregar(); }, [filtroObra, filtroStatus]);

  const carregarContratos = async (obraId) => {
    try {
      const resp = await api.get(`/contratos?obra=${obraId}`);
      setContratos(resp.data);
    } catch {
      setErro('Não foi possível carregar os contratos da obra.');
    }
  };

  const abrirNovo = () => { 
    setEditando(null); 
    setForm({ ...vazioRec, dataMedicao: dataParaInput(new Date().toISOString()) });
    setModal(true); 
  };
  
  const abrirEdicao = (r) => { 
    setEditando(r._id); 
    setForm({ 
      ...vazioRec, 
      ...r, 
      obra: idDe(r.obra, r.obra),
      contrato: idDe(r.contrato, r.contrato),
      dataMedicao: dataParaInput(r.dataMedicao),
      dataRecebimento: dataParaInput(r.dataRecebimento)
    }); 
    if (r.obra) carregarContratos(r.obra);
    setModal(true); 
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { 
        ...form, 
        valorMedicao: Number(form.valorMedicao), 
        valorRecebido: Number(form.valorRecebido) 
      };
      if (editando) await api.put(`/recebiveis-obra/${editando}`, payload);
      else await api.post('/recebiveis-obra', payload);
      setModal(false); carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este recebível?')) return;
    try { await api.delete(`/recebiveis-obra/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  const abrirReceber = (r) => {
    setReceberItem(r);
    setReceberForm({ 
      dataRecebimento: dataParaInput(new Date().toISOString()), 
      valorRecebido: Number(r.valorMedicao) - Number(r.valorRecebido), 
      contaBancaria: idDe(contasBancarias.find(c => c.ativa)), 
      comprovante: '' 
    });
    setModalReceber(true);
  };

  const confirmarReceber = async (ev) => {
    ev.preventDefault();
    try {
      await api.post(`/recebiveis-obra/${receberItem._id}/receber`, receberForm);
      setModalReceber(false);
      carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao registrar recebimento.'));
    }
  };

  const verResumoObra = async (obraId) => {
    try {
      const resp = await api.get(`/recebiveis-obra/obra/${obraId}/resumo`);
      setResumoObra(resp.data);
      setModalResumo(true);
    } catch { setErro('Erro ao carregar resumo.'); }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Recebíveis de Obras</h1>
        <button className="btn btn-primario" onClick={abrirNovo}>+ Novo recebível</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}


      <TabelaRecebiveis lista={lista} obras={obras} filtroObra={filtroObra} setFiltroObra={setFiltroObra}
        filtroStatus={filtroStatus} setFiltroStatus={setFiltroStatus} abrirReceber={abrirReceber}
        abrirEdicao={abrirEdicao} excluir={excluir} />

      {modal && <ModalRecebivel editando={editando} form={form} setForm={setForm} obras={obras} contratos={contratos} carregarContratos={carregarContratos} onFechar={() => setModal(false)} salvar={salvar} />}

      {modalReceber && <ModalReceber receberItem={receberItem} receberForm={receberForm} setReceberForm={setReceberForm} contasBancarias={contasBancarias} onFechar={() => setModalReceber(false)} confirmarReceber={confirmarReceber} />}

      {modalResumo && resumoObra && <ModalResumoObra resumoObra={resumoObra} onFechar={() => setModalResumo(false)} />}
    </div>
  );
}
