export const WRIST_KEY = "wrist-cm";

/** לפי הטבלה במדריך המידות */
export function braceletFor(wrist: number) {
  if (wrist <= 16.5) return { size: "S", length: 17 };
  if (wrist <= 18.5) return { size: "M", length: 19 };
  return { size: "L", length: 21 };
}
