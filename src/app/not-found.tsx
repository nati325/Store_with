import Link from "next/link";
export const metadata = { title: "הדף לא נמצא" };
export default function NotFound() {
  return (
    <div className="wrap narrow page" style={{ textAlign: "center" }}>
      <h1>הדף לא נמצא</h1>
      <p className="muted">ייתכן שהקישור ישן או שהמוצר כבר לא זמין.</p>
      <p><Link href="/shop" className="btn">לכל התכשיטים</Link></p>
    </div>
  );
}
