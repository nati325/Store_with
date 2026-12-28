import { HANDLED } from "./cardcom";

/** הזמנות "לטיפול": שולמו, ממתינות לתשלום, או מסומנות בדגל שלא טופל. */
export const TODO_WHERE = {
  OR: [
    { status: { in: ["PAID", "PENDING_PAYMENT"] } },
    { AND: [{ flag: { not: "" } }, { NOT: { flag: { startsWith: HANDLED } } }] },
  ],
};
const rank = (status: string) => (status === "PAID" ? 0 : status === "PENDING_PAYMENT" ? 2 : 1);
/** שולמו קודם, כדי שהזמנות נטושות לא יקברו משלוחים. בתוך כל קבוצה הסדר נשמר. */
export const todoSort = <T extends { status: string }>(list: T[]) => [...list].sort((a, b) => rank(a.status) - rank(b.status));
