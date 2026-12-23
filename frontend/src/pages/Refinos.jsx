import { useEffect, useState } from 'react';
import api from '../api.js';
// Fase 5: busca global + atribuicao de permissoes granulares.
export default function Refinos(){
  const [q,setQ]=useState(''); const [resultados,setResultados]=useState([]);
  const [catalogo,setCatalogo]=useState([]); const [usuarios,setUsuarios]=useState([]);
  const [sel,setSel]=useState(null); const [msg,setMsg]=useState('');
  useEffect(()=>{ api.get('/refinos/permissoes/catalogo').then(r=>setCatalogo(r.data.permissoes)).catch(()=>{});
    api.get('/usuarios').then(r=>setUsuarios(Array.isArray(r.data)?r.data:[])).catch(()=>{}); },[]);
  const buscar=async()=>{ const r=await api.get('/refinos/busca',{params:{q}}); setResultados(r.data.resultados||[]); };
  const salvar=async()=>{ if(!sel) return; await api.put(`/refinos/permissoes/${sel._id}`,{permissoes:sel.permissoes||[]}); setMsg('Permissoes salvas.'); };
  const toggle=(p)=>setSel(s=>({...s,permissoes:(s.permissoes||[]).includes(p)?s.permissoes.filter(x=>x!==p):[...(s.permissoes||[]),p]}));
  return (<div style={{padding:20}}><h1>Busca e Permissoes</h1>
    <div><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar documento, RDO..." /> <button onClick={buscar}>Buscar</button></div>
    <ul>{resultados.map((r,i)=><li key={i}>{r.tipo}: {r.titulo} {r.categoria||r.status||''}</li>)}</ul>
    <h2>Permissoes por usuario</h2>
    <select onChange={e=>setSel(usuarios.find(u=>u._id===e.target.value)||null)} defaultValue=""><option value="">Selecione</option>
      {usuarios.map(u=><option key={u._id} value={u._id}>{u.nome} ({u.email})</option>)}</select>
    {sel && <div>{catalogo.map(p=><label key={p} style={{display:'block'}}><input type="checkbox" checked={(sel.permissoes||[]).includes(p)} onChange={()=>toggle(p)} /> {p}</label>)}
      <button onClick={salvar}>Salvar permissoes</button></div>}
    {msg && <p>{msg}</p>}</div>);
}
