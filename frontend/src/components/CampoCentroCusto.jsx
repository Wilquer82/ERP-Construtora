// Campo Obra/Centro de Custo repetido nos modais de acordo, cheque e
// reembolso. Label padrão é o dos sites; o débito de acordo usa "Obra".
export default function CampoCentroCusto({ form, setForm, obras, label = 'Obra/Centro de Custo' }) {
  return (
    <div className="campo"><label>{label}</label>
      <select value={form.centroCusto} onChange={e => setForm({...form, centroCusto: e.target.value})}>
        <option value="">—</option>
        {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
      </select>
    </div>
  );
}
