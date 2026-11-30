import type { Metadata } from "next";
import Changelog from "@/components/changelog/Changelog";

export const metadata: Metadata = {
  title: "Changelog · nod",
  description: "What changed in the nod prototype, a week at a time, with recordings.",
};

export default function Page() {
  return <Changelog />;
}
