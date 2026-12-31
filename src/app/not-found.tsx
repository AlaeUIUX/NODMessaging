import Link from "next/link";
import Logo from "@/components/chat/Logo";
import s from "./oops.module.css";

export const metadata = { title: "Page not found · nod" };

export default function NotFound() {
  return (
    <main className={s.page}>
      <Logo size={44} />
      <h1>This page isn’t here</h1>
      <p>The link may be old, or typed wrong.</p>
      <div className={s.actions}><Link href="/">Go to nod</Link></div>
    </main>
  );
}
