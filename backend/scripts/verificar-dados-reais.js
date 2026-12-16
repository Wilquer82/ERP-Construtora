// Verificacao SOMENTE LEITURA dos dados reais no banco (16/12/2026).
//
// Uso: MONGO_URI=<uri> node scripts/verificar-dados-reais.js
// (ou com MONGO_URI no backend/.env)
//
// Lista as empresas e conta os documentos de cada uma em todas as colecoes
// que guardam o campo `empresa`, destacando a antiga empresa slug 'demo'.
// Nao cria, altera nem apaga nada. Nunca imprime a MONGO_URI.
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

if (!process.env.MONGO_URI) {
  console.error('Erro: MONGO_URI nao configurada no ambiente. Nada foi verificado.');
  process.exit(1);
}

const COLECOES_PRINCIPAIS = [
  'obras', 'lancamentos', 'clientes', 'colaboradores', 'contratos',
  'medicoes', 'certidoes', 'lembretes', 'folhas', 'fornecedores', 'materiais'
];

function formatarData(data) {
  if (!data) return '-';
  const d = new Date(data);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('pt-BR');
}

await mongoose.connect(process.env.MONGO_URI);
try {
  const db = mongoose.connection.db;
  console.log(`Banco conectado: ${db.databaseName} (somente leitura)\n`);

  const empresas = await db.collection('empresas')
    .find({})
    .sort({ createdAt: 1 })
    .toArray();

  if (empresas.length === 0) {
    console.log('Nenhuma empresa cadastrada no banco.');
  }

  const colecoes = (await db.listCollections().toArray())
    .map((c) => c.name)
    .filter((nome) => nome !== 'empresas' && !nome.startsWith('system.'))
    .sort();

  for (const empresa of empresas) {
    const ehDemo = empresa.slug === 'demo';
    console.log(`${ehDemo ? '>>> EMPRESA DEMO (antiga demonstracao) <<<' : 'Empresa'}: ${empresa.nome}`);
    console.log(`    slug: ${empresa.slug} | ativa: ${empresa.ativo ? 'sim' : 'nao'} | plano: ${empresa.plano || '-'} | criada em: ${formatarData(empresa.createdAt)}`);

    let total = 0;
    const linhas = [];
    for (const nome of colecoes) {
      const quantidade = await db.collection(nome).countDocuments({ empresa: empresa._id });
      if (quantidade > 0) {
        linhas.push(`    ${nome}: ${quantidade}`);
        total += quantidade;
      }
    }
    // Colecoes principais sem nenhum documento tambem aparecem, para deixar
    // claro o que esta vazio de verdade.
    for (const nome of COLECOES_PRINCIPAIS) {
      if (!linhas.some((l) => l.trim().startsWith(`${nome}:`))) {
        linhas.push(`    ${nome}: 0`);
      }
    }
    linhas.sort();
    console.log(linhas.join('\n'));
    console.log(`    TOTAL de documentos da empresa: ${total}\n`);
  }

  const demo = empresas.find((e) => e.slug === 'demo');
  if (demo) {
    console.log('Atencao: a empresa slug "demo" ainda existe no banco.');
    console.log('Para ver o que seria removido (dry-run, nao apaga nada):');
    console.log('  node scripts/remover-dados-demo.js');
  } else if (empresas.length > 0) {
    console.log('Nenhuma empresa slug "demo" no banco: so existem empresas reais.');
  }
} finally {
  await mongoose.disconnect();
}
