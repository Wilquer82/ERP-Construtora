// Remocao da antiga empresa de demonstracao (slug 'demo') — 16/12/2026.
//
// Uso:
//   node scripts/remover-dados-demo.js              -> dry-run (padrao):
//                                                       so mostra o que apagaria
//   node scripts/remover-dados-demo.js --confirmar  -> apaga de verdade
//
// Regras de seguranca:
// - So apaga a empresa com slug exatamente 'demo' e os documentos dela
//   (campo `empresa` igual ao _id dela) em todas as colecoes.
// - NUNCA apaga outra empresa nem documento de outra empresa.
// - Usuarios superAdmin vinculados a empresa demo NAO sao apagados (para nao
//   trancar o acesso administrativo); eles sao listados no relatorio e
//   precisam ser revinculados a empresa real depois.
// - Nunca imprime a MONGO_URI.
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

if (!process.env.MONGO_URI) {
  console.error('Erro: MONGO_URI nao configurada no ambiente. Nada foi feito.');
  process.exit(1);
}

const confirmar = process.argv.includes('--confirmar');

await mongoose.connect(process.env.MONGO_URI);
try {
  const db = mongoose.connection.db;
  console.log(`Banco conectado: ${db.databaseName}`);
  console.log(confirmar
    ? 'MODO REAL (--confirmar): os documentos listados SERAO apagados.\n'
    : 'DRY-RUN (padrao): nada sera apagado. Use --confirmar para apagar.\n');

  const demo = await db.collection('empresas').findOne({ slug: 'demo' });
  if (!demo) {
    console.log('Nenhuma empresa slug "demo" encontrada. Nada a remover.');
  } else {
    console.log(`Empresa demo encontrada: ${demo.nome} (slug: ${demo.slug}, ativa: ${demo.ativo ? 'sim' : 'nao'})`);

    const colecoes = (await db.listCollections().toArray())
      .map((c) => c.name)
      .filter((nome) => nome !== 'empresas' && !nome.startsWith('system.'))
      .sort();

    let totalDocumentos = 0;
    for (const nome of colecoes) {
      const colecao = db.collection(nome);
      // Super-admin nunca e apagado, mesmo vinculado a empresa demo.
      const filtro = nome === 'users'
        ? { empresa: demo._id, superAdmin: { $ne: true } }
        : { empresa: demo._id };
      const quantidade = await colecao.countDocuments(filtro);
      if (quantidade === 0) continue;
      totalDocumentos += quantidade;
      if (confirmar) {
        const resultado = await colecao.deleteMany(filtro);
        console.log(`  ${nome}: ${resultado.deletedCount} documento(s) apagado(s)`);
      } else {
        console.log(`  ${nome}: ${quantidade} documento(s) seriam apagados`);
      }
    }

    const superAdmins = await db.collection('users')
      .find({ empresa: demo._id, superAdmin: true })
      .project({ email: 1 })
      .toArray();
    if (superAdmins.length > 0) {
      console.log(`\nAtencao: ${superAdmins.length} usuario(s) superAdmin vinculado(s) a empresa demo NAO ${confirmar ? 'foram apagados' : 'seriam apagados'}:`);
      for (const u of superAdmins) console.log(`  - ${u.email}`);
      console.log('Revincule esse(s) usuario(s) a empresa real (campo `empresa`) apos a remocao.');
    }

    if (confirmar) {
      await db.collection('empresas').deleteOne({ _id: demo._id, slug: 'demo' });
      console.log(`\nEmpresa demo removida. Total: ${totalDocumentos} documento(s) apagado(s) + a empresa.`);
    } else {
      console.log(`\nDry-run: ${totalDocumentos} documento(s) + a empresa demo seriam apagados.`);
      console.log('Para apagar de verdade: node scripts/remover-dados-demo.js --confirmar');
    }
  }
} finally {
  await mongoose.disconnect();
}
