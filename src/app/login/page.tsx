import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-svh bg-paper" />}>
      <AuthShell mode="login" />
    </Suspense>
  );
}
