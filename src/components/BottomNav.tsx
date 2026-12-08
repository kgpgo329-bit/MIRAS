import React from "react";
import Link from "next/link";
import { MaterialIcon } from "./MaterialIcon";

export type BottomNavTab = "home" | "attendance" | "tasks";

interface BottomNavProps {
  activeTab: BottomNavTab;
}

const NAV_ITEMS: { key: BottomNavTab; href: string; label: string; icon: string }[] = [
  { key: "home", href: "/home", label: "الرئيسية", icon: "calendar_today" },
  { key: "attendance", href: "/attendance", label: "الحضور", icon: "schedule" },
  { key: "tasks", href: "/tasks", label: "المهام", icon: "task_alt" },
];

export function BottomNav({ activeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 inset-x-0 z-40 max-w-md mx-auto bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-lg py-gutter-sm"
    >
      <div className="grid grid-cols-3 gap-gutter-sm">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === activeTab;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center gap-gutter-xs py-gutter-xs rounded transition duration-state-change ease-state-change ${
                isActive
                  ? "text-light-primary"
                  : "text-light-on-surface-variant hover:text-light-primary"
              }`}
            >
              <MaterialIcon name={item.icon} className="text-title-lg" filled={isActive} />
              <span className="font-label text-label-sm">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
