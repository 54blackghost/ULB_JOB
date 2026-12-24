// Faux Supabase partagé : aucun test ne touche la vraie base.
// Il renvoie les lignes de « tables » et enregistre les lectures et les écritures.
export const uid = "00000000-0000-4000-8000-000000000001";
export const tables = {};
export const calls = [];
export const reads = [];
/** session.user = null pour un visiteur ; errors[table] fait échouer les écritures. */
export const session = { user: { id: uid, email: "a@x.co" } };
export const errors = {};
/** Réponses des fonctions SQL : results[nom] = { data } ou { error }. */
export const results = {};

const from = (table) => {
  let single = false;
  const op = { table, filters: {} };
  const run = async () => {
    (op.kind ? calls : reads).push(op);
    if (op.kind && errors[table]) return { data: null, error: errors[table] };
    const rows = op.kind ? [{ id: "new", slug: "new", ...op.values }] : (tables[table] ?? []);
    return { data: single ? (rows[0] ?? null) : rows, error: null, count: rows.length };
  };
  const query = {};
  for (const name of ["select", "order", "limit"]) query[name] = () => query;
  for (const name of ["eq", "ilike", "in", "gte", "lt", "is"])
    query[name] = (column, value) => ((op.filters[column] = value), query);
  return Object.assign(query, {
    or: (filter) => ((op.or = [...(op.or ?? []), filter]), query),
    filter: (column, operator, value) => ((op.filters[column] = `${operator}.${value}`), query),
    not: (column, operator, value) => ((op.filters[column] = `not.${operator}.${value}`), query),
    range: (start, end) => ((op.range = [start, end]), query),
    insert: (values) => (Object.assign(op, { kind: "insert", values }), query),
    update: (values) => (Object.assign(op, { kind: "update", values }), query),
    delete: () => ((op.kind = "delete"), query),
    single: () => ((single = true), query),
    maybeSingle: () => ((single = true), query),
    then: (ok, ko) => run().then(ok, ko),
  });
};

const storage = {
  from: (bucket) => ({
    upload: async (path, file) => {
      calls.push({ kind: "upload", bucket, path, type: file.type });
      return { data: { path }, error: null };
    },
    remove: async (paths) => {
      calls.push({ kind: "remove", bucket, paths });
      return { data: [], error: null };
    },
    getPublicUrl: (path) => ({
      data: { publicUrl: `https://x.co/storage/v1/object/public/${bucket}/${path}` },
    }),
  }),
};

// Un membre sans abonnement, sauf indication contraire dans le test.
const defaults = {
  get_my_billing: {
    data: {
      plan: "free",
      ends_at: null,
      sector: null,
      cv_credits: 0,
      coaching_total: 0,
      coaching_used: 0,
      coaching_renews_at: null,
    },
  },
};
const rpc = async (name, args) => {
  calls.push({ kind: "rpc", name, args });
  return { data: null, error: null, ...(results[name] ?? defaults[name]) };
};

const auth = {
  onAuthStateChange: (callback) => {
    queueMicrotask(() =>
      callback("INITIAL_SESSION", session.user ? { user: session.user } : null),
    );
    return { data: { subscription: { unsubscribe: () => {} } } };
  },
};

/** Canaux temps réel ouverts ; emit() simule l'arrivée d'une ligne. */
export const channels = new Set();
export const emit = (row) => channels.forEach((c) => c.callback({ new: row }));
const channel = () => {
  const self = {
    on: (_type, options, callback) => Object.assign(self, { options, callback }),
    subscribe: (onStatus) => {
      channels.add(self);
      queueMicrotask(() => onStatus("SUBSCRIBED"));
      return self;
    },
  };
  return self;
};
const removeChannel = async (c) => channels.delete(c);

/** Edge Functions : mêmes réponses que les fonctions SQL, via results[nom]. */
const functions = { invoke: rpc };

export const supabase = { auth, from, rpc, functions, storage, channel, removeChannel };
export const openedFromInvalidLink = false;
