import { Render, type Data } from "@puckeditor/core";
import { puckConfig } from "@/lib/puck-config";

export function PageRenderer({ data }: { data: Data }) {
  return <Render config={puckConfig} data={data} />;
}
