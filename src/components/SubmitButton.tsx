"use client";
import { useFormStatus } from "react-dom";

/** כפתור שליחה שמושבת בזמן השליחה, כדי שלחיצה כפולה לא תפעל פעמיים. */
export default function SubmitButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return <button {...props} disabled={pending || props.disabled} />;
}
