import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-svh bg-paper" />}>
      <AuthShell mode="register" />
    </Suspense>
  );
}
