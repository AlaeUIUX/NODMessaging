import { Readex_Pro } from "next/font/google";
import DocsFrame from "@/components/design/DocsFrame";

// Arabic samples in the docs (Voice, Typography) are set in Readex Pro, the brand's Arabic face.
const readex = Readex_Pro({
  subsets: ["arabic"],
  variable: "--font-readex",
  display: "swap",
});

export default function DesignLayout({ children }: { children: React.ReactNode }) {
  return <DocsFrame fontClass={readex.variable}>{children}</DocsFrame>;
}
