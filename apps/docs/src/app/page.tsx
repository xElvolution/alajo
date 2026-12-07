import { DocPage } from "@/components/DocPage";
import { findPage } from "@/content/registry";
import { BODIES } from "@/content/bodies";

export default function Home() {
  const Body = BODIES[""];
  return <DocPage page={findPage("")!}><Body /></DocPage>;
}
