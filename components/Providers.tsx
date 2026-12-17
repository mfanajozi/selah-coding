"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "./AuthProvider";
import { ProgressProvider } from "./ProgressProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ProgressProvider>{children}</ProgressProvider>
    </AuthProvider>
  );
}
