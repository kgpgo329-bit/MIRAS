import React from "react";
import { AppShell } from "@/components/AppShell";

export default function Loading() {
  return (
    <AppShell className="px-page-margin py-gutter-xl justify-center items-center gap-gutter-md">
      <div className="w-10 h-10 rounded-full border-2 border-light-outline-variant border-t-light-primary animate-spin" />
      <p className="font-label text-label-md text-light-on-surface-variant">
        جارٍ تحميل الصفحة...
      </p>
    </AppShell>
  );
}
