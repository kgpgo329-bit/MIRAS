import React from "react";
import Link from "next/link";
import { MaterialIcon } from "./MaterialIcon";

interface BackHeaderProps {
  backHref: string;
  backAriaLabel: string;
  center?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}

export function BackHeader({
  backHref,
  backAriaLabel,
  center,
  right,
  className = "",
}: BackHeaderProps) {
  return (
    <header className={`flex items-center justify-between pt-gutter-sm ${className}`.trim()}>
      <Link
        href={backHref}
        aria-label={backAriaLabel}
        className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition duration-state-change ease-state-change"
      >
        <MaterialIcon name="arrow_forward" className="text-title-lg" />
      </Link>
      {center}
      {right ?? <span className="w-10" aria-hidden="true" />}
    </header>
  );
}
