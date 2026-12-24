import { useRef, useState } from "react";
import { Button } from "../../components/ui/button";
import { safeExternalUrl } from "../jobs/store";
import { errorMessage } from "../../services/errors";

const readValues = (fields, form) => {
  const data = new FormData(form);
  const values = {};
  for (const { name, type } of fields) {
    const raw = data.get(name);
    if (type === "file") {
      if (raw?.size) values[name] = raw;
      continue;
    }
    if (type === "checkbox") {
      values[name] = data.has(name);
      continue;
    }
    const text = raw.trim();
    if (type === "list") {
      values[name] = text.split("\n").map((line) => line.trim()).filter(Boolean);
      continue;
    }
    values[name] = text === "" ? null : type === "number" ? Number(text) : text;
  }
  return values;
};

const check = (fields, values) => {
  const missing = fields.find((f) => f.required && values[f.name] === null);
  if (missing) return `Renseigne le champ « ${missing.label} ».`;
  const short = fields.find((f) => f.minLength && (values[f.name]?.length ?? 0) < f.minLength);
  if (short) return `« ${short.label} » doit contenir au moins ${short.minLength} caractères.`;
  const badUrl = fields.find(
    (f) => f.type === "url" && values[f.name] && !safeExternalUrl(values[f.name]),
  );
  if (badUrl) return `« ${badUrl.label} » doit commencer par http:// ou https://.`;
  if (values.start_date && values.end_date && values.end_date < values.start_date)
    return "La date de fin doit être après la date de début.";
  return "";
};

const Field = ({ field, id, value }) => {
  const { name, label, type = "text", options, empty, rows = 4, hint, initial, ...rest } = field;
  const common = {
    ...rest,
    id,
    name,
    className: "field",
    "aria-describedby": hint ? `${id}-hint` : undefined,
  };
  const start = value ?? initial ?? "";
  if (type === "checkbox")
    return (
      <label className="flex items-center gap-2 self-center text-sm">
        <input id={id} name={name} type="checkbox" className="size-4 accent-primary" defaultChecked={!!start} />
        {label}
      </label>
    );
  return (
    <div className={["textarea", "list"].includes(type) ? "sm:col-span-2" : undefined}>
      <label className="form-label" htmlFor={id}>
        {label}
        {rest.required && " *"}
      </label>
      {options ? (
        <select {...common} defaultValue={start}>
          {empty && <option value="">{empty}</option>}
          {/* Ancienne valeur absente de la liste : conservée plutôt que perdue. */}
          {start && !(start in options) && <option value={start}>{start}</option>}
          {Object.entries(options).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...common} rows={rows} defaultValue={start} />
      ) : type === "list" ? (
        <textarea {...common} rows={rows} defaultValue={start ? start.join("\n") : ""} />
      ) : type === "file" ? (
        <input {...common} type="file" />
      ) : (
        <input {...common} type={type} defaultValue={start} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
};

const saveOnly = [{ value: "save", label: "Enregistrer" }];

/**
 * Formulaire généré à partir d'une liste de champs (voir fields.js).
 * onSubmit(valeurs, action) et validate(valeurs, action) reçoivent le bouton utilisé.
 */
export const EntityForm = ({
  id,
  fields,
  initial,
  onSubmit,
  onCancel,
  validate,
  actions = saveOnly,
  cancelLabel = "Annuler",
  children,
}) => {
  const action = useRef(actions[0].value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const values = readValues(fields, event.currentTarget);
    const problem = check(fields, values) || validate?.(values, action.current) || "";
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await onSubmit(values, action.current);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="form-grid">
        {fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            id={`${id}-${field.name}`}
            value={initial?.[field.name]}
          />
        ))}
      </div>
      {children}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {actions.map(({ value, label }, i) => (
          <Button
            key={value}
            type="submit"
            variant={i === 0 ? "default" : "secondary"}
            disabled={busy}
            onClick={() => (action.current = value)}
          >
            {busy && action.current === value ? "Enregistrement…" : label}
          </Button>
        ))}
        {onCancel && (
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
      </div>
    </form>
  );
};
