import { fmtData } from '../../api.js';
import BadgeAtivo from '../../components/BadgeAtivo.jsx';

export const perfilLabels = {
  consulta: 'Apenas Consulta',
  financeiro: 'Financeiro (pode lançar)',
  administrador: 'Administrador (pode confirmar)'
};

export default function TabelaUsuariosWhatsApp({ lista, abrirEdicao, excluir }) {
  return (
    <>
{lista.length === 0 ? (
  <div className="vazio">Nenhum usuário WhatsApp cadastrado.</div>
) : (
  <table>
    <thead><tr><th>Nome</th><th>Número</th><th>Perfil</th><th>Permissões</th><th>Status</th><th>Último Acesso</th><th>Ações</th></tr></thead>
    <tbody>
      {lista.map(u => (
        <tr key={u._id}>
          <td>{u.nome}</td>
          <td>{u.numero}</td>
          <td><span className="badge">{perfilLabels[u.perfil] || u.perfil}</span></td>
          <td>
            {u.permissoes.consultar && '👁️ '}
            {u.permissoes.lancar && '✏️ '}
            {u.permissoes.confirmar && '✅ '}
            {u.permissoes.verDocumentos && '📄 '}
          </td>
          <td><BadgeAtivo ativo={u.ativo} /></td>
          <td>{fmtData(u.ultimoAcesso)}</td>
          <td>
            <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(u)}>Editar</button>
            <button className="btn btn-perigo btn-mini" onClick={() => excluir(u._id)}>✕</button>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
)}
    </>
  );
}
