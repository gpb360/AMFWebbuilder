"use client";

import { PuckConfigProvider } from "@delmaredigital/payload-puck/client";
import type { ReactNode } from "react";
import { puckConfig } from "@/lib/puck-config";

export default function VisualEditorProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <PuckConfigProvider config={puckConfig}>{children}</PuckConfigProvider>;
}
