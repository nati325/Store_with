"use client";
import { useEffect, useState } from "react";

/** אזור status קבוע שההודעה נכנסת אליו אחרי הטעינה, כדי שקורא מסך יקריא אותה. */
export default function Flash({ value }: { value?: string }) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!value) return;
    document.cookie = "admin_flash=; path=/admin; max-age=0";
    setText(value.slice(value.indexOf("|") + 1));
  }, [value]);
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => setText(""), 6000);
    return () => clearTimeout(t);
  }, [text, value]);
  return <div role="status" className="flash no-print">{text && <p>{text}</p>}</div>;
}
