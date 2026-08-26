"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { authToken } from "@/lib/api";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const hasToken = Boolean(authToken.get());
    if (!hasToken && pathname !== "/login") {
      router.replace("/login");
    } else {
      setChecked(true);
    }
  }, [pathname, router]);

  // On the login page itself, never gate — always render it
  if (pathname === "/login") return <>{children}</>;

  // Avoid flashing real financial data for a frame before the redirect fires
  if (!checked) return null;

  return <>{children}</>;
}
