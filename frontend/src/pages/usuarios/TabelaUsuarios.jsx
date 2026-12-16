export default function TabelaUsuarios({ lista, obras, abrirEdicao, reenviarConvite, excluir }) {
  return (
      <div className="card">
        {lista.length === 0 ? (
          <div className="vazio">Nenhum usuário cadastrado.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Status</th>
                <th>Senha</th>
                <th>Obras atribuídas</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((u) => (
                <tr key={u._id}>
                  <td>{u.nome}</td>
                  <td>{u.email}</td>
                  <td>{u.role === 'admin' ? 'Administrador' : 'Usuário'}</td>
                  <td>{u.ativo ? 'Ativo' : 'Inativo'}</td>
                  <td>{u.trocarSenha ? 'Troca obrigatória' : 'Atualizada'}</td>
                  <td>
                    {u.role === 'admin'
                      ? '— Todas —'
                      : (u.obras && u.obras.length > 0
                        ? u.obras.map((o) => obras.find((ob) => String(ob._id) === String(o))?.nome || String(o)).join(', ')
                        : <span style={{ color: '#b91c1c' }}>Nenhuma</span>)}
                  </td>
                  <td>
                    <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(u)}>Editar</button>{' '}
                    {u.trocarSenha && <button className="btn btn-linha btn-mini" onClick={() => reenviarConvite(u._id)}>Reenviar convite</button>}{' '}
                    <button className="btn btn-perigo btn-mini" onClick={() => excluir(u._id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
  );
}
