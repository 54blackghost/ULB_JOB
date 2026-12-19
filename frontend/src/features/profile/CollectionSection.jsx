import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { ConfirmModal } from "../../components/admin/confirm-modal";
import { profileError } from "../../services/profile";
import { EntityForm } from "./EntityForm";

export const Section = ({ id, title, hint, action, children }) => (
  <section id={id} className="scroll-mt-6 border-t border-border py-8">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

/** Liste modifiable : ajout, modification et suppression avec confirmation. */
export const CollectionSection = ({
  id,
  title,
  hint,
  empty,
  items,
  itemKey,
  itemLabel,
  fields,
  onSave,
  onDelete,
  children,
}) => {
  // null = fermé, "new" = ajout, sinon la clé de l'élément modifié.
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const form = (item) => (
    <EntityForm
      key={editing}
      id={id}
      fields={fields}
      initial={item}
      onCancel={() => setEditing(null)}
      onSubmit={async (values) => {
        await onSave(values, item);
        setEditing(null);
        toast.success("Enregistré.");
      }}
    />
  );

  const remove = async (item) => {
    try {
      await onDelete(item);
      toast.success("Élément supprimé.");
    } catch (e) {
      toast.error(profileError(e));
    }
  };

  return (
    <Section
      id={id}
      title={title}
      hint={hint}
      action={
        editing !== "new" && (
          <Button variant="outline" onClick={() => setEditing("new")}>
            <Plus />
            Ajouter
          </Button>
        )
      }
    >
      {editing === "new" && <div className="mb-6 rounded-lg bg-muted p-5">{form()}</div>}
      {items.length === 0 && editing !== "new" && (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
      <ul className="grid gap-3">
        {items.map((item) => {
          const key = item[itemKey];
          if (editing === key)
            return (
              <li key={key} className="rounded-lg bg-muted p-5">
                {form(item)}
              </li>
            );
          return (
            <li
              key={key}
              className="flex items-start justify-between gap-3 rounded-lg border border-border p-4"
            >
              <div className="min-w-0 flex-1 text-sm break-words">{children(item)}</div>
              <div className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Modifier ${item[itemLabel]}`}
                  onClick={() => setEditing(key)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Supprimer ${item[itemLabel]}`}
                  onClick={() =>
                    setConfirm({
                      title: `Supprimer « ${item[itemLabel]} » ?`,
                      text: "Cet élément sera retiré de ton profil. Cette action est définitive.",
                      action: () => void remove(item),
                    })
                  }
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </Section>
  );
};
