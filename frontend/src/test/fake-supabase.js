// Faux Supabase partagé : aucun test ne touche la vraie base.
// Il renvoie les lignes de « tables » et enregistre les lectures et les écritures.
export const uid = "00000000-0000-4000-8000-000000000001";
export const tables = {};
export const calls = [];
export const reads = [];
/** session.user = null pour un visiteur ; errors[table] fait échouer les écritures. */
export const session = { user: { id: uid, email: "a@x.co" } };
export const errors = {};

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
  for (const name of ["eq", "ilike", "in", "gte", "lt"])
    query[name] = (column, value) => ((op.filters[column] = value), query);
  return Object.assign(query, {
    or: (filter) => ((op.or = [...(op.or ?? []), filter]), query),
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

const rpc = async (name, args) => {
  calls.push({ kind: "rpc", name, args });
  return { data: null, error: null };
};

const auth = {
  onAuthStateChange: (callback) => {
    queueMicrotask(() =>
      callback("INITIAL_SESSION", session.user ? { user: session.user } : null),
    );
    return { data: { subscription: { unsubscribe: () => {} } } };
  },
};

export const supabase = { auth, from, rpc, storage };
export const openedFromInvalidLink = false;
