"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState, useSyncExternalStore, Fragment } from "react";
import { subscribeI18n, getI18nLang, i18nReady } from "@/lib/i18n/translate";
import { Toaster } from "@/components/ui/sonner";
import { AccessGuard } from "@/components/auth/access-guard";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  // لما اللغة أو قاموس الإنجليزي يتغيروا، الشاشة كلها بتتعمل من الأول باللغة الجديدة
  const i18nKey = useSyncExternalStore(
    subscribeI18n,
    () => `${getI18nLang()}-${i18nReady() ? 1 : 0}`,
    () => "ar-1"
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AccessGuard />
      <Fragment key={i18nKey}>{children}</Fragment>
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}