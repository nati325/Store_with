import Link from "next/link";
import WristFinder from "@/components/WristFinder";
export const metadata = { title: "מדריך מידות", description: "איך בוחרים מידת צמיד, אורך שרשרת ומידת טבעת." };

export default function SizeGuide() {
  return (
    <div className="wrap narrow page">
      <h1>מדריך מידות</h1>
      <h2>צמידים</h2>
      <p>מודדים את היקף פרק כף היד, ממש מתחת לעצם, בסרט מדידה רך (או עם חוט ואז בסרגל). מוסיפים 1 ס״מ לצמיד צמוד ו-2 ס״מ לצמיד רפוי יותר.</p>
      <table className="plain size-table">
        <caption className="sr-only">טבלת מידות צמידים</caption>
        <thead><tr><th scope="col">מידה</th><th scope="col">היקף פרק היד</th><th scope="col">אורך הצמיד</th></tr></thead>
        <tbody><tr><td>S</td><td>15-16 ס״מ</td><td>17 ס״מ</td></tr><tr><td>M</td><td>17-18 ס״מ</td><td>19 ס״מ</td></tr><tr><td>L</td><td>19-20 ס״מ</td><td>21 ס״מ</td></tr></tbody>
      </table>
      <WristFinder />
      <h2>שרשראות</h2>
      <table className="plain size-table">
        <caption className="sr-only">אורכי שרשראות</caption>
        <thead><tr><th scope="col">אורך</th><th scope="col">איפה יושבת</th></tr></thead>
        <tbody><tr><td>45 ס״מ</td><td>קרוב לבסיס הצוואר</td></tr><tr><td>50 ס״מ</td><td>מעט מתחת לעצם הבריח (הכי נפוץ)</td></tr><tr><td>55 ס״מ</td><td>נמוך יותר על החזה</td></tr></tbody>
      </table>
      <h2>טבעות</h2>
      <p>מידה אירופאית = היקף האצבע במילימטרים. כורכים פס נייר סביב האצבע, מסמנים, ומודדים בסרגל. אם בין שתי מידות, בוחרים את הגדולה.</p>
      <table className="plain size-table">
        <caption className="sr-only">מידות טבעת וקוטר פנימי</caption>
        <thead><tr><th scope="col">מידה</th><th scope="col">היקף אצבע</th><th scope="col">קוטר פנימי</th></tr></thead>
        <tbody>{[58, 60, 62, 64, 66].map((n) => (<tr key={n}><td>{n}</td><td>{n} מ״מ</td><td>{(n / Math.PI).toFixed(1)} מ״מ</td></tr>))}</tbody>
      </table>
      <p>יש לכם טבעת שיושבת טוב? מודדים את הקוטר הפנימי שלה בסרגל ומשווים לטבלה.</p>
      <p className="notice">לא בטוחים? <Link href="/contact" className="ul">כתבו לנו</Link>, ואם המידה לא התאימה אפשר להחליף.</p>
    </div>
  );
}
