import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { educationFields, experienceFields, languageFields } from "../profile/fields";

const identity = [
  { name: "full_name", label: "Nom affiché", maxLength: 160 },
  { name: "headline", label: "Titre professionnel", maxLength: 160 },
  { name: "email", label: "Email", type: "email", maxLength: 254 },
  { name: "phone", label: "Téléphone", type: "tel", maxLength: 30 },
  { name: "location", label: "Ville, pays", maxLength: 160 },
  { name: "link", label: "Lien (LinkedIn, site…)", maxLength: 300 },
  { name: "summary", label: "Présentation", type: "textarea", rows: 5, maxLength: 3000 },
];
const skills = [
  { name: "skills", label: "Une compétence par ligne", type: "textarea", rows: 5, maxLength: 2000 },
];
const groups = [
  ["experiences", "Expériences", "une expérience", experienceFields],
  ["education", "Formation", "une formation", educationFields],
  ["languages", "Langues", "une langue", languageFields],
];

const Field = ({ field, value, onChange }) => {
  const id = useId();
  const { label, type = "text", options, rows = 4, maxLength } = field;
  const props = {
    id,
    className: "field",
    value: value ?? "",
    onChange: (e) => onChange(e.target.value),
  };
  return (
    <div className={type === "textarea" ? "sm:col-span-2" : undefined}>
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      {options ? (
        <select {...props}>
          <option value="">Non précisé</option>
          {Object.entries(options).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...props} rows={rows} maxLength={maxLength} />
      ) : (
        <input {...props} type={type} maxLength={maxLength} />
      )}
    </div>
  );
};

const Fields = ({ fields, values, onChange }) => (
  <div className="form-grid">
    {fields.map((field) => (
      <Field
        key={field.name}
        field={field}
        value={values[field.name]}
        onChange={(value) => onChange({ ...values, [field.name]: value })}
      />
    ))}
  </div>
);

const Group = ({ title, addLabel, fields, items = [], onChange }) => (
  <section className="border-t border-border pt-6">
    <h2 className="mb-4 font-extrabold">{title}</h2>
    {items.map((item, i) => (
      <div key={i} className="mb-5 rounded-lg border border-border p-4">
        <Fields
          fields={fields}
          values={item}
          onChange={(next) => onChange(items.map((old, j) => (j === i ? next : old)))}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-3"
          aria-label={`Retirer : ${title} ${i + 1}`}
          onClick={() => onChange(items.filter((_, j) => j !== i))}
        >
          <Trash2 className="text-destructive" />
          Retirer
        </Button>
      </div>
    ))}
    <Button type="button" variant="outline" onClick={() => onChange([...items, {}])}>
      <Plus />
      Ajouter {addLabel}
    </Button>
  </section>
);

/** Champs du CV. Chaque frappe met l'aperçu à jour. */
export const CvFields = ({ cv, onChange }) => (
  <div className="grid gap-8">
    <section>
      <h2 className="mb-4 font-extrabold">Identité</h2>
      <Fields fields={identity} values={cv} onChange={onChange} />
    </section>
    {groups.map(([key, title, addLabel, fields]) => (
      <Group
        key={key}
        title={title}
        addLabel={addLabel}
        fields={fields}
        items={cv[key]}
        onChange={(items) => onChange({ ...cv, [key]: items })}
      />
    ))}
    <section className="border-t border-border pt-6">
      <h2 className="mb-4 font-extrabold">Compétences</h2>
      <Fields fields={skills} values={cv} onChange={onChange} />
    </section>
  </div>
);
