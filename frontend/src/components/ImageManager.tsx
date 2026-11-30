"use client";
import { useCallback, useEffect, useState } from "react";
import { api, imageSrc } from "@/lib/api";
import { CATEGORY_LABEL, ORDER } from "@/lib/format";
import { Notice } from "@/components/ui";
import { ComponentImage } from "@/components/ComponentImage";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 5;
const MAX_IMAGES = 10;

/** Admin section: add, reorder and remove the photos of each component. */
export function ImageManager({ token, onChange }: { token: string; onChange: () => void }) {
  const [cat, setCat] = useState("cpu");
  const [items, setItems] = useState<any[]>([]);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const load = useCallback(async () => {
    const r = await api(`/api/components?category=${cat}&page_size=100`);
    setItems(r.items);
  }, [cat]);
  useEffect(() => { setItems([]); load().catch((e) => setErr(e.message)); }, [load]);

  const current = items.find((c) => String(c.id) === id) ?? items[0];
  const images: { id: number; url: string }[] = current?.images ?? [];

  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setErr(""); setOk("");
    try { setOk(await fn()); } catch (e: any) { setErr(e.message); }
    try { await load(); onChange(); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  const upload = (files: File[]) => run(async () => {
    const problems: string[] = [];
    let added = 0;
    for (const f of files) {
      if (!TYPES.includes(f.type)) problems.push(`${f.name}: only JPEG, PNG or WebP`);
      else if (f.size > MAX_MB * 1024 * 1024) problems.push(`${f.name}: larger than ${MAX_MB} MB`);
      else try {
        await api(`/api/admin/components/${current.id}/images`, { method: "POST", body: f, headers: { "Content-Type": f.type } }, token);
        added++;
      } catch (e: any) { problems.push(`${f.name}: ${e.message}`); }
    }
    const done = `${added} image${added === 1 ? "" : "s"} added to ${current.name}.`;
    if (problems.length) throw new Error(`${done} Not added: ${problems.join("; ")}`);
    return done;
  });

  const makeMain = (iid: number) => run(async () => { await api(`/api/admin/images/${iid}/primary`, { method: "POST" }, token); return "Main image changed."; });
  const remove = (iid: number) => {
    if (!window.confirm("Remove this image? The file will be deleted.")) return;
    run(async () => { await api(`/api/admin/images/${iid}`, { method: "DELETE" }, token); return "Image removed."; });
  };

  return (
    <section className="card" id="images">
      <h2 className="text-xl font-semibold">Component images</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <select className="input" aria-label="Image category" value={cat} disabled={busy} onChange={(e) => { setCat(e.target.value); setId(""); setErr(""); setOk(""); }}>
          {ORDER.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
        <select className="input sm:col-span-2" aria-label="Component" value={current ? String(current.id) : ""} disabled={busy || !items.length} onChange={(e) => { setId(e.target.value); setErr(""); setOk(""); }}>
          {items.map((c) => <option key={c.id} value={c.id}>#{c.id} {c.name} ({c.images.length} uploaded)</option>)}
        </select>
      </div>
      {err && <div className="mt-3"><Notice kind="error">{err}</Notice></div>}
      {ok && <div className="mt-3"><Notice>{ok}</Notice></div>}
      {current && <>
        {images.length > 0 ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((img, i) => (
              <li key={img.id} className="rounded-xl border border-line p-2">
                <img src={imageSrc(img.url, 640, true)} loading="lazy" alt={`${current.name}, image ${i + 1}`} className="h-28 w-full rounded-lg bg-surface object-contain" />
                <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                  {i === 0 ? <span className="font-medium text-ok">Main</span> : <button type="button" className="text-accent disabled:opacity-50" disabled={busy} onClick={() => makeMain(img.id)}>Make main</button>}
                  <button type="button" className="text-bad disabled:opacity-50" disabled={busy} onClick={() => remove(img.id)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 max-w-xs">
            <p className="meta mb-2">No uploaded images yet. This is what visitors see now:</p>
            <ComponentImage key={current.id} category={current.category} brand={current.brand} name={current.name} url={current.image_url} />
          </div>
        )}
        <label className="mt-4 block text-sm font-medium">
          Add images
          <input type="file" multiple accept={TYPES.join(",")} className="input mt-1" disabled={busy || images.length >= MAX_IMAGES}
            onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) upload(files); }} />
        </label>
        <p className="meta mt-2">{busy ? "Working…" : `JPEG, PNG or WebP, up to ${MAX_MB} MB each and ${MAX_IMAGES} per component. The main image appears on the component card. Only upload photos you are allowed to use.`}</p>
      </>}
    </section>
  );
}
