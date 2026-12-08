import React from "react";

interface AppShellProps {
  children: React.ReactNode;
  className?: string;
  withBottomNav?: boolean;
}

export function AppShell({
  children,
  className = "",
  withBottomNav = false,
}: AppShellProps) {
  return (
    <div
      className={`min-h-screen max-w-md mx-auto bg-light-surface flex flex-col ${
        withBottomNav ? "pb-24" : ""
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}
