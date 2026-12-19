import { useState } from "react";
import { Button } from "../../components/ui/button";
import { safeExternalUrl } from "../jobs/store";
import { profileError } from "../../services/profile";

const readValues = (fields, form) => {
  const data = new FormData(form);
  const values = {};
  for (const { name, type } of fields) {
    const raw = data.get(name);
    if (type === "file") {
      if (raw?.size) values[name] = raw;
      continue;
    }
    const text = raw.trim();
    values[name] = text === "" ? null : type === "number" ? Number(text) : text;
  }
  return values;
};

const check = (fields, values) => {
  const missing = fields.find((f) => f.required && values[f.name] === null);
  if (missing) return `Renseigne le champ « ${missing.label} ».`;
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
  return (
    <div className={type === "textarea" ? "sm:col-span-2" : undefined}>
      <label className="form-label" htmlFor={id}>
        {label}
        {rest.required && " *"}
      </label>
      {options ? (
        <select {...common} defaultValue={start}>
          {empty && <option value="">{empty}</option>}
          {Object.entries(options).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...common} rows={rows} defaultValue={start} />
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

/** Formulaire généré à partir d'une liste de champs (voir fields.js). */
export const EntityForm = ({ id, fields, initial, onSubmit, onCancel, children }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const values = readValues(fields, event.currentTarget);
    const problem = check(fields, values);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (e) {
      setError(profileError(e));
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
        <Button type="submit" disabled={busy}>
          {busy ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  );
};
