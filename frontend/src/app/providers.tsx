
"use client";

import { AuthProvider } from "@/context/auth-context";
import Header from "@/components/Header";

export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <Header />
      {children}
    </AuthProvider>
  );
}
