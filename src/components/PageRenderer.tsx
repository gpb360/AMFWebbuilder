import { Render, type Data } from "@measured/puck";
import { puckConfig } from "@/lib/puck-config";

export function PageRenderer({ data }: { data: Data }) {
  return <Render config={puckConfig} data={data} />;
}
