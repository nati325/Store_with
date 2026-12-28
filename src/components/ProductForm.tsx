import SpecInputs from "./SpecInputs";
import type { SpecValues } from "@/lib/spec";
import ImagesInput from "./ImagesInput";
import { CATEGORIES } from "@/lib/catalog";
import { SIZE_KINDS, parseSizes } from "@/lib/sizes";

type P = Partial<{ name: string; slug: string; category: string; description: string; price: number; compareAtPrice: number; material: string; care: string; sizeKind: string; sizes: string; tags: string; imageUrl: string; images: { id: number }[]; inStock: boolean; featured: boolean; active: boolean }> & SpecValues;

export default function ProductFields({ p = {}, collections = [] }: { p?: P & { soldOutSizes?: string }; collections?: { title: string; tag: string }[] }) {
  // תיבה אחת לכל תגית: קולקציות עם אותה תגית מסומנות יחד
  const byTag = new Map<string, string[]>();
  for (const c of collections) byTag.set(c.tag, [...(byTag.get(c.tag) ?? []), c.title]);
  const tags = parseSizes(p.tags ?? "");
  const sold = parseSizes(p.soldOutSizes ?? "");
  return (
    <>
      <label htmlFor="name">שם *</label><input id="name" name="name" defaultValue={p.name} required />
      <div className="row">
        <div><label htmlFor="slug">מזהה בכתובת (ריק = אוטומטי)</label><input id="slug" name="slug" defaultValue={p.slug} pattern="[a-zA-Z0-9\-]+" dir="ltr" /></div>
        <div><label htmlFor="category">קטגוריה</label><select id="category" name="category" defaultValue={p.category ?? CATEGORIES[0].name}>{CATEGORIES.map((c) => (<option key={c.slug} value={c.name}>{c.name}</option>))}</select></div>
      </div>
      <div className="row">
        <div><label htmlFor="price">מחיר (₪, כולל מע״מ) *</label><input id="price" name="price" type="number" step="0.01" min="0.01" defaultValue={p.price != null ? p.price / 100 : undefined} required /></div>
        <div><label htmlFor="compareAtPrice">מחיר לפני הנחה (אופציונלי)</label><input id="compareAtPrice" name="compareAtPrice" type="number" step="0.01" min="0" defaultValue={p.compareAtPrice ? p.compareAtPrice / 100 : undefined} /></div>
      </div>
      <label htmlFor="description">תיאור</label><textarea id="description" name="description" rows={3} defaultValue={p.description} />
      <div className="row">
        <div><label htmlFor="material">חומרים</label><input id="material" name="material" defaultValue={p.material} placeholder="אבן לבה, חוט אלסטי" /></div>
        <div><label htmlFor="care">הוראות טיפול</label><input id="care" name="care" defaultValue={p.care} placeholder="להוריד לפני מקלחת" /></div>
      </div>
      <div className="row">
        <div><label htmlFor="sizeKind">סוג מידה</label><select id="sizeKind" name="sizeKind" defaultValue={p.sizeKind ?? ""}><option value="">ללא מידה</option>{Object.entries(SIZE_KINDS).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}</select></div>
        <div><label htmlFor="sizes">מידות זמינות (מופרדות בפסיק)</label><input id="sizes" name="sizes" defaultValue={p.sizes} placeholder="S,M,L" dir="ltr" /></div>
      </div>
      {parseSizes(p.sizes ?? "").length > 0 && (
        <fieldset className="checks-box">
          <legend>מידות שאזלו</legend>
          {parseSizes(p.sizes ?? "").map((x) => (<label key={x} className="check-row"><input type="checkbox" name="soldOut" value={x} defaultChecked={sold.includes(x)} /> {x} אזל</label>))}
        </fieldset>
      )}
      <SpecInputs values={p} />
      {byTag.size > 0 && (
        <fieldset className="checks-box">
          <legend>קולקציות</legend>
          {[...byTag].map(([tag, titles]) => (<label key={tag} className="check-row"><input type="checkbox" name="col" value={tag} defaultChecked={tags.includes(tag)} /> {titles.join(", ")}</label>))}
        </fieldset>
      )}
      <label htmlFor="tags">תגיות נוספות (באנגלית, מופרדות בפסיק)</label><input id="tags" name="tags" defaultValue={tags.filter((t) => !byTag.has(t)).join(",")} dir="ltr" />
      {(p.imageUrl || !!p.images?.length) && (
        <fieldset className="img-list">
          <legend>תמונות (בוחרים ראשית, או מסמנים להסרה)</legend>
          {[...new Set([p.imageUrl, ...(p.images ?? []).map((i) => `/api/img/${i.id}`)].filter(Boolean) as string[])].map((u, n) => (
            <div key={u}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`תמונה ${n + 1}`} width={96} height={96} />
              <label className="check-row"><input type="radio" name="main" value={u} defaultChecked={u === p.imageUrl} /> ראשית</label>
              <label className="check-row"><input type="checkbox" name="remove" value={u} /> הסרה</label>
            </div>
          ))}
        </fieldset>
      )}
      <ImagesInput />
      <div className="checks">
        <label className="check-row"><input type="checkbox" name="inStock" defaultChecked={p.inStock ?? true} /> במלאי</label>
        <label className="check-row"><input type="checkbox" name="featured" defaultChecked={p.featured ?? false} /> מוצג ב"נבחרים" בדף הבית</label>
        <label className="check-row"><input type="checkbox" name="active" defaultChecked={p.active ?? true} /> פעיל (מוצג בחנות)</label>
      </div>
    </>
  );
}
