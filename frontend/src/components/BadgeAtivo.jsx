export default function BadgeAtivo({ ativo }) {
  return <span className={`badge ${ativo ? 'sucesso' : 'perigo'}`}>{ativo ? 'Ativo' : 'Inativo'}</span>;
}
