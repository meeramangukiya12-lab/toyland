import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog, ErrorNote, PageHeader, Thumb } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api, assetUrl, errorMessage } from "../lib/api";
import { AGE_GROUPS, centsToInput, formatPrice, toCents } from "../lib/format";
import type { Category, Product } from "../lib/types";
import { useApi } from "../lib/useApi";

const COLOR_PRESETS = ["#FFD6E0", "#FFE8B3", "#C9E9FF", "#E8DCFF", "#D4F5E9", "#FFE0CC", "#D9F7C7", "#CFF4FF", "#F3D9FF", "#FFF3B8"];
const EMOJI_PRESETS = ["🧸", "🦄", "🚀", "🚗", "🧩", "🎨", "🤖", "🏰", "🦖", "🚂", "⚽", "🔬", "🎲", "🪁", "👑", "🐰"];

interface FormState {
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAt: string;
  stock: string;
  categoryId: string;
  ageGroup: string;
  brand: string;
  emoji: string;
  color: string;
  images: string[];
  featured: boolean;
  isActive: boolean;
}

const EMPTY: FormState = {
  name: "",
  slug: "",
  description: "",
  price: "",
  compareAt: "",
  stock: "10",
  categoryId: "",
  ageGroup: "3-5",
  brand: "",
  emoji: "🧸",
  color: "#FFD6E0",
  images: [],
  featured: false,
  isActive: true,
};

function fromProduct(p: Product): FormState {
  return {
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: centsToInput(p.priceCents),
    compareAt: centsToInput(p.compareAtCents),
    stock: String(p.stock),
    categoryId: p.categoryId,
    ageGroup: p.ageGroup,
    brand: p.brand,
    emoji: p.emoji,
    color: p.color.toUpperCase(),
    images: p.images,
    featured: p.featured,
    isActive: p.isActive,
  };
}

export function ProductFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { notify } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const { data: categories } = useApi<{ items: Category[] }>("/api/categories");
  const { data: existing, error: loadError } = useApi<{ product: Product }>(isNew ? null : `/api/products/${id}`);

  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (existing) setForm(fromProduct(existing.product));
  }, [existing]);

  useEffect(() => {
    if (isNew && categories?.items.length && !form.categoryId) {
      setForm((f) => ({ ...f, categoryId: categories.items[0].id }));
    }
  }, [isNew, categories, form.categoryId]);

  const set =
    <K extends keyof FormState>(key: K) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const body = new FormData();
    files.slice(0, 8 - form.images.length).forEach((file) => body.append("images", file));
    setUploading(true);
    try {
      const res = await api<{ urls: string[] }>("/api/uploads", { method: "POST", form: body });
      setForm((f) => ({ ...f, images: [...f.images, ...res.urls].slice(0, 8) }));
      notify(`${res.urls.length} image${res.urls.length === 1 ? "" : "s"} uploaded`);
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function moveImage(index: number, toFront: boolean) {
    setForm((f) => {
      const images = [...f.images];
      const [img] = images.splice(index, 1);
      return { ...f, images: toFront ? [img, ...images] : images };
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const priceCents = toCents(form.price);
    const compareAtCents = form.compareAt ? toCents(form.compareAt) : null;
    if (compareAtCents !== null && compareAtCents <= priceCents) {
      setError("The original (compare-at) price must be higher than the selling price, or left empty.");
      return;
    }
    setSaving(true);
    const body = {
      name: form.name,
      ...(isNew ? {} : { slug: form.slug }),
      description: form.description,
      priceCents,
      compareAtCents,
      stock: Number.parseInt(form.stock || "0", 10),
      categoryId: form.categoryId,
      ageGroup: form.ageGroup,
      brand: form.brand,
      emoji: form.emoji,
      color: form.color,
      images: form.images,
      featured: form.featured,
      isActive: form.isActive,
    };
    try {
      const res = await api<{ product: Product }>(isNew ? "/api/products" : `/api/products/${id}`, {
        method: isNew ? "POST" : "PUT",
        body,
      });
      notify(isNew ? `${res.product.name} created` : "Changes saved");
      navigate(isNew ? `/products/${res.product.id}` : "/products", { replace: isNew });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await api(`/api/products/${id}`, { method: "DELETE" });
      notify(`${form.name} deleted`);
      navigate("/products");
    } catch (err) {
      notify(errorMessage(err), "error");
      setConfirmDelete(false);
    }
  }

  if (!isNew && loadError) {
    return (
      <>
        <PageHeader title="Edit product" />
        <ErrorNote message={loadError} />
        <Link to="/products">← Back to products</Link>
      </>
    );
  }

  if (!isNew && !existing) return <div className="loading">Loading product…</div>;

  const price = toCents(form.price);
  const compareAt = form.compareAt ? toCents(form.compareAt) : 0;

  return (
    <>
      <PageHeader
        title={isNew ? "Add a new toy" : `Edit ${existing?.product.name ?? "product"}`}
        subtitle={isNew ? "Fill in the details and it will appear in the store right away." : `/${form.slug}`}
        actions={
          <>
            <Link to="/products" className="btn btn-ghost">
              Cancel
            </Link>
            {!isNew && (
              <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            )}
          </>
        }
      />

      <form className="form-layout" onSubmit={submit}>
        <div className="stack">
          <ErrorNote message={error} />
          <section className="panel">
            <h2 className="panel-title">Basics</h2>
            <label className="field">
              <span>Name</span>
              <input className="input" required minLength={2} maxLength={120} value={form.name} onChange={set("name")} />
            </label>
            {!isNew && (
              <label className="field">
                <span>URL slug</span>
                <input
                  className="input"
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  title="Lowercase letters, numbers and dashes"
                  value={form.slug}
                  onChange={set("slug")}
                />
              </label>
            )}
            <label className="field">
              <span>Description</span>
              <textarea className="input" required minLength={10} rows={5} value={form.description} onChange={set("description")} />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Category</span>
                <select className="input" required value={form.categoryId} onChange={set("categoryId")}>
                  {categories?.items.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Age group</span>
                <select className="input" value={form.ageGroup} onChange={set("ageGroup")}>
                  {AGE_GROUPS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Brand</span>
                <input className="input" maxLength={60} value={form.brand} onChange={set("brand")} />
              </label>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Pricing & stock</h2>
            <div className="field-row">
              <label className="field">
                <span>Price ($)</span>
                <input className="input" required type="number" min="0" step="0.01" value={form.price} onChange={set("price")} />
              </label>
              <label className="field">
                <span>Original price ($)</span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Optional, shows a sale badge"
                  value={form.compareAt}
                  onChange={set("compareAt")}
                />
              </label>
              <label className="field">
                <span>Stock</span>
                <input className="input" required type="number" min="0" step="1" value={form.stock} onChange={set("stock")} />
              </label>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Photos</h2>
            <p className="muted small">
              Upload up to 8 images (PNG, JPG, WEBP, max 5 MB each). The first image is the main photo. With no photos,
              the store shows the emoji illustration below.
            </p>
            <div className="image-grid">
              {form.images.map((img, i) => (
                <div key={img} className="image-tile">
                  <img src={assetUrl(img)} alt="" />
                  {i === 0 && <span className="image-main">Main</span>}
                  <div className="image-actions">
                    {i > 0 && (
                      <button type="button" onClick={() => moveImage(i, true)} title="Make main photo">
                        ★
                      </button>
                    )}
                    <button type="button" onClick={() => moveImage(i, false)} title="Remove">
                      ✕
                    </button>
                  </div>
                </div>
              ))}
              {form.images.length < 8 && (
                <button type="button" className="image-add" onClick={() => fileInput.current?.click()} disabled={uploading}>
                  <span>{uploading ? "⏳" : "＋"}</span>
                  {uploading ? "Uploading…" : "Add photos"}
                </button>
              )}
            </div>
            <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple hidden onChange={upload} />
          </section>

          <section className="panel">
            <h2 className="panel-title">Illustration</h2>
            <div className="field-row">
              <div className="field">
                <span>Emoji</span>
                <div className="emoji-picker">
                  <input className="input emoji-input" required maxLength={16} value={form.emoji} onChange={set("emoji")} />
                  {EMOJI_PRESETS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      className={`emoji-option${form.emoji === e ? " active" : ""}`}
                      onClick={() => setForm((f) => ({ ...f, emoji: e }))}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="field">
              <span>Background color</span>
              <div className="color-picker">
                <input type="color" value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value.toUpperCase() }))} />
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch${form.color === c ? " active" : ""}`}
                    style={{ background: c }}
                    onClick={() => setForm((f) => ({ ...f, color: c }))}
                    aria-label={`Use color ${c}`}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="stack sticky">
          <section className="panel">
            <h2 className="panel-title">Store preview</h2>
            <div className="preview-card">
              <div className="preview-art" style={{ background: form.color }}>
                {form.images[0] ? <img src={assetUrl(form.images[0])} alt="" /> : <span>{form.emoji || "🧸"}</span>}
                {compareAt > price && price > 0 && (
                  <span className="preview-badge">-{Math.round(((compareAt - price) / compareAt) * 100)}%</span>
                )}
              </div>
              <strong>{form.name || "Toy name"}</strong>
              <div>
                <span className="preview-price">{formatPrice(price)}</span>
                {compareAt > price && <span className="muted strike"> {formatPrice(compareAt)}</span>}
              </div>
            </div>
          </section>
          <section className="panel">
            <h2 className="panel-title">Visibility</h2>
            <label className="check-row">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              <span>
                <strong>Visible in store</strong>
                <small>Hidden products can't be found or bought.</small>
              </span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))} />
              <span>
                <strong>Featured</strong>
                <small>Show in &ldquo;Featured toys&rdquo; on the home page.</small>
              </span>
            </label>
          </section>
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={saving || uploading}>
            {saving ? "Saving…" : isNew ? "Create product" : "Save changes"}
          </button>
          {!isNew && existing && (
            <div className="muted small center">
              <Thumb emoji={form.emoji} color={form.color} size={20} /> ★ {existing.product.rating.toFixed(1)} from{" "}
              {existing.product.reviewCount} reviews
            </div>
          )}
        </aside>
      </form>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete product?"
          message={
            <>
              <strong>{form.name}</strong> will be removed from the store permanently.
            </>
          }
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
