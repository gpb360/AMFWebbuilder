import { getPayload } from "payload";
import config from "@/payload.config";

const g = globalThis as unknown as {
  payloadClient?: Awaited<ReturnType<typeof getPayload>>;
};

export async function getPayloadClient() {
  if (g.payloadClient) return g.payloadClient;
  g.payloadClient = await getPayload({ config });
  return g.payloadClient;
}
