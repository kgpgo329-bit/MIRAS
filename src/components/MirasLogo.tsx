import React from "react";

interface MirasLogoMarkProps {
  size?: "sm" | "md";
}

export function MirasLogoMark({ size = "md" }: MirasLogoMarkProps) {
  const isSm = size === "sm";
  const boxClass = isSm ? "w-8 h-8" : "w-10 h-10";
  const svgSize = isSm ? 18 : 22;

  return (
    <div
      className={`${boxClass} rounded bg-light-primary flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="4" y="4" width="12" height="16" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M8 9H12" stroke="#70D7D2" strokeWidth="2" strokeLinecap="round" />
        {!isSm && <path d="M8 13H11" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />}
        <path
          d="M15 15L17.5 17.5L21 12"
          stroke="#70D7D2"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
