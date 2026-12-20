const fs = require('node:fs');
const path = require('node:path');

const Database = require('better-sqlite3');

const { institutionalMatcher } = require('../vendor/piecemaker-plugin/scripts/lib/institutional-terms.cjs');
const { buildDictionary, EMPTY_DICTIONARY } = require('./dictionary.cjs');

function retiredCodes(nodes) {
  const retired = [];
  for (const node of nodes) {
    let data;
    try {
      data = JSON.parse(node.data_json || '{}');
    } catch {
      continue;
    }
    const survivor = typeof data?.code === 'string' ? data.code : '';
    if (!survivor || !Array.isArray(data.codes_retires)) continue;
    for (const code of data.codes_retires) if (typeof code === 'string' && code && code !== survivor) retired.push([code, survivor, node.project_id]);
  }
  return retired;
}

function buildMappingDocument(rows, retiredNodes = []) {
  const grouped = new Map();
  let updatedAt = null;
  for (const row of rows) {
    const key = `${row.project_id}\u0000${row.node_id}\u0000${row.masked_value}`;
    const group = grouped.get(key) || { localCode: row.masked_value, projectId: row.project_id, label: row.label, variants: [] };
    if (!group.variants.includes(row.real_value)) group.variants.push(row.real_value);
    grouped.set(key, group);
    if (!updatedAt || row.updated_at > updatedAt) updatedAt = row.updated_at;
  }

  const mapping = {};
  const reverse_mapping = {};
  const code_projects = {};
  const sharers = new Map();
  for (const group of grouped.values()) {
    const code = group.localCode;
    const canonical = group.variants.includes(group.label) ? group.label : group.variants[0];
    const variants = [canonical, ...group.variants.filter((value) => value !== canonical)];
    reverse_mapping[code] = variants;
    code_projects[code] = group.projectId;
    for (const variant of variants) {
      if (!mapping[variant]) mapping[variant] = code;
      const folded = variant.trim().toLocaleLowerCase();
      const entry = sharers.get(folded) || { codes: [], variants: new Set() };
      if (!entry.codes.includes(code)) entry.codes.push(code);
      entry.variants.add(variant);
      sharers.set(folded, entry);
    }
  }
  const ambiguous = {};
  for (const { codes, variants } of sharers.values()) {
    if (codes.length > 1) for (const variant of variants) ambiguous[variant] = codes;
  }
  const retired_by_project = {};
  const retiredOwners = new Map();
  for (const [code, survivor, projectId] of retiredCodes(retiredNodes)) {
    if (!reverse_mapping[survivor]) continue;
    if (!reverse_mapping[code]) {
      reverse_mapping[code] = reverse_mapping[survivor];
      retiredOwners.set(code, projectId);
      continue;
    }
    if ((code_projects[code] || retiredOwners.get(code)) !== projectId) {
      retired_by_project[projectId] = { ...retired_by_project[projectId], [code]: survivor };
    }
  }
  return { mapping, reverse_mapping, ambiguous, code_projects, retired_by_project, updated_at: updatedAt };
}

function createSqliteDictionaryLoader({ databasePath }) {
  const file = path.resolve(databasePath);
  let database = null;
  let dataVersion = null;
  let mappingSignature = null;
  let generation = 0;
  let current = EMPTY_DICTIONARY;
  let failure = null;

  function connection() {
    if (!database) {
      database = new Database(file, { readonly: true, fileMustExist: true });
      database.pragma('busy_timeout = 1000');
    }
    return database;
  }

  function hasTable(target) {
    return Boolean(target.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='piecemaker_mappings'").get());
  }

  function load(force = false) {
    try {
      const target = connection();
      const nextDataVersion = target.pragma('data_version', { simple: true });
      if (!force && nextDataVersion === dataVersion) return current;
      if (!hasTable(target)) {
        dataVersion = nextDataVersion;
        mappingSignature = null;
        current = EMPTY_DICTIONARY;
        return current;
      }
      const stamp = target.prepare('SELECT COUNT(*) AS count, MAX(updated_at) AS updated_at, TOTAL(rowid) AS rowids FROM piecemaker_mappings').get();
      const terms = target.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='piecemaker_institutional_terms'").get()
        ? target.prepare('SELECT term FROM piecemaker_institutional_terms ORDER BY term').pluck().all()
        : [];
      const nextSignature = `${stamp.count}:${stamp.updated_at || ''}:${stamp.rowids}:${JSON.stringify(terms)}`;
      if (!force && nextSignature === mappingSignature) {
        dataVersion = nextDataVersion;
        return current;
      }
      const rows = target.prepare('SELECT m.project_id,m.node_id,m.real_value,m.masked_value,m.updated_at,n.label FROM piecemaker_mappings m JOIN piecemaker_nodes n ON n.project_id=m.project_id AND n.id=m.node_id ORDER BY m.project_id,m.masked_value,m.node_id,LENGTH(m.real_value) DESC,m.real_value').all();
      const retiredNodes = target.prepare("SELECT 1 FROM pragma_table_info('piecemaker_nodes') WHERE name='data_json'").get()
        ? target.prepare("SELECT project_id, data_json FROM piecemaker_nodes WHERE data_json LIKE '%codes_retires%' ORDER BY rowid").all()
        : [];
      generation += 1;
      const document = buildMappingDocument(rows, retiredNodes);
      if (terms.length) {
        const excluded = institutionalMatcher(terms);
        for (const [value, code] of Object.entries(document.mapping)) {
          if (excluded(value, code)) delete document.mapping[value];
        }
      }
      current = buildDictionary(document, generation);
      mappingSignature = nextSignature;
      dataVersion = nextDataVersion;
      failure = null;
      return current;
    } catch (error) {
      failure = fs.existsSync(file) ? error : null;
      return current;
    }
  }

  function loadForOutbound() {
    const dictionary = load(false);
    if (failure) throw new Error(`dictionnaire illisible : ${failure.message}`);
    return dictionary;
  }

  return {
    file,
    get: () => load(false),
    getForOutbound: loadForOutbound,
    refresh: () => load(true),
    exists: () => !load(false).empty,
    close: () => {
      if (database) database.close();
      database = null;
    },
  };
}

module.exports = {
  buildMappingDocument,
  createSqliteDictionaryLoader,
};
