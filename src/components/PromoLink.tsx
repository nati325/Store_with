"use client";

export default function PromoLink({ percent }: { percent: number }) {
  return <button type="button" className="linkbtn" onClick={() => dispatchEvent(new Event("open-promo"))}>הרשמה ל-{percent}% הנחה</button>;
}
