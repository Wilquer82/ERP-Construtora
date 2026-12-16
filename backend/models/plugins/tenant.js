import mongoose from 'mongoose';
import { currentTenant } from '../../middleware/tenantContext.js';

const scopedOperations = [
  'countDocuments',
  'deleteMany',
  'deleteOne',
  'distinct',
  'find',
  'findOne',
  'findOneAndDelete',
  'findOneAndReplace',
  'findOneAndUpdate',
  'replaceOne',
  'updateMany',
  'updateOne'
];

function referencedPaths(schema, prefix = '') {
  const references = [];
  schema.eachPath((path, pathType) => {
    const fullPath = prefix ? `${prefix}.${path}` : path;
    if (pathType.options?.ref) {
      if (!['empresa', 'criadoPor', 'alteradoPor'].includes(fullPath)) {
        references.push({ path: fullPath, ref: pathType.options.ref });
      }
      return;
    }
    if (pathType.schema) references.push(...referencedPaths(pathType.schema, fullPath));
  });
  return references;
}

function valuesAtPath(value, parts) {
  if (value == null) return [];
  if (!parts.length) return Array.isArray(value) ? value.flatMap((item) => valuesAtPath(item, [])) : [value];
  if (Array.isArray(value)) return value.flatMap((item) => valuesAtPath(item, parts));
  const [part, ...remaining] = parts;
  const nextValue = typeof value?.get === 'function' ? value.get(part) : value?.[part];
  return valuesAtPath(nextValue, remaining);
}

function updateValues(update, path) {
  const candidates = [];
  if (Array.isArray(update)) {
    for (const stage of update) {
      if (stage.$set && Object.hasOwn(stage.$set, path.split('.')[0])) candidates.push(stage.$set);
    }
  } else {
    for (const [operator, value] of Object.entries(update || {})) {
      if (operator.startsWith('$') && value && Object.hasOwn(value, path.split('.')[0])) {
        candidates.push(value);
      }
    }
    if (!Object.keys(update || {}).some((key) => key.startsWith('$'))) candidates.push(update);
  }
  return candidates.flatMap((candidate) => valuesAtPath(candidate, path.split('.')));
}

// Contexto das operacoes escopadas: null quando nao ha contexto ou ha bypass
// (sem escopo); sem empresaId e erro, nunca consulta aberta.
function contextoEscopado() {
  const context = currentTenant();
  if (!context || context.bypass) return null;
  if (!context.empresaId) {
    throw new Error('Contexto de empresa ausente');
  }
  return context;
}

async function referenciaExiste(ref, id, empresaId, session) {
  const referenceQuery = mongoose.model(ref).exists({ _id: id, empresa: empresaId });
  if (session) referenceQuery.session(session);
  return referenceQuery;
}

async function validarReferenciasDocumento(schema, doc, context) {
  if (context.bypass) return;
  for (const { path, ref } of referencedPaths(schema)) {
    const values = valuesAtPath(doc, path.split('.'));
    const ids = values
      .filter((value) => value && value !== '')
      .map((value) => String(value?._id || value));
    for (const id of new Set(ids)) {
      if (!mongoose.isValidObjectId(id)) {
        doc.invalidate(path, 'Referencia invalida');
        continue;
      }
      const exists = await referenciaExiste(ref, id, context.empresaId, doc.$session?.());
      if (!exists) doc.invalidate(path, 'Referencia inexistente para esta empresa');
    }
  }
}

async function validarReferenciasUpdate(schema, query, update, context) {
  for (const { path, ref } of referencedPaths(schema)) {
    for (const value of updateValues(update, path)) {
      const id = String(value?._id || value);
      if (!mongoose.isValidObjectId(id)) {
        const error = new Error('Referencia invalida');
        error.status = 400;
        throw error;
      }
      const exists = await referenciaExiste(ref, id, context.empresaId, query.getOptions().session);
      if (!exists) {
        const error = new Error('Referencia inexistente para esta empresa');
        error.status = 400;
        throw error;
      }
    }
  }
}

function forcarEmpresaNoUpdate(query, operation, update, context) {
  if (Array.isArray(update)) {
    query.setUpdate([
      ...update,
      { $set: { empresa: context.empresaId, ...(context.userId ? { alteradoPor: context.userId } : {}) } }
    ]);
  } else if (operation === 'replaceOne' || operation === 'findOneAndReplace') {
    query.setUpdate({
      ...update,
      empresa: context.empresaId,
      ...(context.userId ? { alteradoPor: context.userId } : {})
    });
  } else {
    const set = { ...(update.$set || {}), empresa: context.empresaId };
    if (context.userId) set.alteradoPor = context.userId;
    const setOnInsert = { ...(update.$setOnInsert || {}) };
    if (context.userId) setOnInsert.criadoPor = context.userId;
    query.setUpdate({
      ...update,
      $set: set,
      ...(Object.keys(setOnInsert).length ? { $setOnInsert: setOnInsert } : {})
    });
  }
}

export default function tenantPlugin(schema) {
  schema.add({
    empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Empresa',
      required: true,
      index: true
    },
    criadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    alteradoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  });

  schema.pre('validate', async function () {
    const context = currentTenant();
    if (!context?.empresaId) return;

    if (!context.bypass && this.empresa && String(this.empresa) !== String(context.empresaId)) {
      this.invalidate('empresa', 'Empresa do documento nao corresponde ao contexto autenticado');
    }
    this.empresa = context.empresaId;
    if (!this.criadoPor && context.userId) this.criadoPor = context.userId;
    if (context.userId) this.alteradoPor = context.userId;

    await validarReferenciasDocumento(schema, this, context);
  });

  for (const operation of scopedOperations) {
    schema.pre(operation, async function () {
      const context = contextoEscopado();
      if (!context) return;

      this.where({ empresa: context.empresaId });
      if (['findOneAndUpdate', 'findOneAndReplace', 'updateMany', 'updateOne', 'replaceOne'].includes(operation)) {
        const update = this.getUpdate() || {};
        await validarReferenciasUpdate(schema, this, update, context);
        forcarEmpresaNoUpdate(this, operation, update, context);
      }
    });
  }

  schema.pre('aggregate', function () {
    const context = contextoEscopado();
    if (!context) return;
    this.pipeline().unshift({ $match: { empresa: context.empresaId } });
  });
}
