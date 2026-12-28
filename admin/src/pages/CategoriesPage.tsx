import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog, ErrorNote, Modal, PageHeader } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api, errorMessage } from "../lib/api";
import type { Category } from "../lib/types";
import { useApi } from "../lib/useApi";

interface Draft {
  id?: string;
  name: string;
  description: string;
  emoji: string;
  color: string;
  sortOrder: string;
}

const NEW_DRAFT: Draft = { name: "", description: "", emoji: "🎁", color: "#FFE8B3", sortOrder: "0" };

export function CategoriesPage() {
  const { notify } = useToast();
  const { data, error, loading, reload } = useApi<{ items: Category[] }>("/api/categories");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);

  function openEditor(category?: Category) {
    setFormError("");
    setDraft(
      category
        ? {
            id: category.id,
            name: category.name,
            description: category.description,
            emoji: category.emoji,
            color: category.color.toUpperCase(),
            sortOrder: String(category.sortOrder),
          }
        : { ...NEW_DRAFT, sortOrder: String(data?.items.length ?? 0) },
    );
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFormError("");
    const body = {
      name: draft.name,
      description: draft.description,
      emoji: draft.emoji,
      color: draft.color,
      sortOrder: Number.parseInt(draft.sortOrder || "0", 10),
    };
    try {
      await api(draft.id ? `/api/categories/${draft.id}` : "/api/categories", {
        method: draft.id ? "PUT" : "POST",
        body,
      });
      notify(draft.id ? "Category updated" : `${draft.name} created`);
      setDraft(null);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    try {
      await api(`/api/categories/${deleting.id}`, { method: "DELETE" });
      notify(`${deleting.name} deleted`);
      reload();
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Organise the store's aisles. They appear in the navigation, filters and home page."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => openEditor()}>
            + Add category
          </button>
        }
      />
      <ErrorNote message={error} />

      <div className={`category-cards${loading ? " refreshing" : ""}`}>
        {data?.items.map((c) => (
          <article key={c.id} className="category-card">
            <span className="category-emoji" style={{ background: c.color }}>
              {c.emoji}
            </span>
            <div className="category-body">
              <h3>{c.name}</h3>
              <p className="muted small">{c.description || "No description"}</p>
              <Link to={`/products?category=${c.slug}`} className="small strong-link">
                {c.productCount} active product{c.productCount === 1 ? "" : "s"} →
              </Link>
            </div>
            <div className="category-actions">
              <button type="button" className="icon-btn" onClick={() => openEditor(c)} title="Edit">
                ✏️
              </button>
              <button type="button" className="icon-btn danger" onClick={() => setDeleting(c)} title="Delete">
                🗑️
              </button>
            </div>
          </article>
        ))}
        {data && data.items.length === 0 && <p className="muted">No categories yet. Add your first one!</p>}
      </div>

      {draft && (
        <Modal
          title={draft.id ? "Edit category" : "New category"}
          onClose={() => setDraft(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button type="submit" form="category-form" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
            </>
          }
        >
          <form id="category-form" className="stack" onSubmit={save}>
            <ErrorNote message={formError} />
            <label className="field">
              <span>Name</span>
              <input
                className="input"
                required
                minLength={2}
                maxLength={60}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                className="input"
                rows={3}
                maxLength={300}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Emoji</span>
                <input
                  className="input emoji-input"
                  required
                  maxLength={16}
                  value={draft.emoji}
                  onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Color</span>
                <input
                  className="input color-input"
                  type="color"
                  value={draft.color}
                  onChange={(e) => setDraft({ ...draft, color: e.target.value.toUpperCase() })}
                />
              </label>
              <label className="field">
                <span>Sort order</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={draft.sortOrder}
                  onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })}
                />
              </label>
            </div>
            <div className="category-preview" style={{ background: draft.color }}>
              <span>{draft.emoji}</span>
              <strong>{draft.name || "Category name"}</strong>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete category?"
          message={
            deleting.productCount > 0 ? (
              <>
                <strong>{deleting.name}</strong> still has products. Categories with products can&apos;t be deleted; move
                them to another category first.
              </>
            ) : (
              <>
                <strong>{deleting.name}</strong> will be removed from the store.
              </>
            )
          }
          onConfirm={remove}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
