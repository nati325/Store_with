"use client";
import { SPEC_ERROR, SPEC_FIELDS, parseSpec, type SpecValues } from "@/lib/spec";

/** שדות המפרט. קלט לא תקין נעצר בדפדפן, כך ששאר הטופס לא נמחק. */
export default function SpecInputs({ values }: { values: SpecValues }) {
  const check = (el: HTMLInputElement) => el.setCustomValidity(parseSpec(el.value) === undefined ? SPEC_ERROR : "");
  return (
    <fieldset className="spec-fields">
      <legend>מפרט במ״מ</legend>
      <p className="muted small" style={{ gridColumn: "1 / -1", margin: 0 }}>אופציונלי. מוצג בדף המוצר רק אם מולא.</p>
      {SPEC_FIELDS.map((f) => (
        <div key={f.key}>
          <label htmlFor={f.key}>{f.label}</label>
          <input id={f.key} name={f.key} inputMode="decimal" dir="ltr" defaultValue={values[f.key] ?? ""} onInput={(e) => check(e.currentTarget)} />
        </div>
      ))}
    </fieldset>
  );
}
