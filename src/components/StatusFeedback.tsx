import React from "react";
import { MaterialIcon } from "./MaterialIcon";

interface StatusFeedbackProps {
  message: string;
  variant?: "success" | "secondary" | "warning" | "error";
  icon?: string;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<StatusFeedbackProps["variant"]>, string> = {
  success: "bg-success-container text-on-success-container",
  secondary: "bg-light-secondary-container text-light-on-secondary-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-light-error-container text-light-on-error-container",
};

const DEFAULT_ICONS: Record<NonNullable<StatusFeedbackProps["variant"]>, string> = {
  success: "check_circle",
  secondary: "info",
  warning: "warning",
  error: "error",
};

export function StatusFeedback({
  message,
  variant = "success",
  icon,
  className = "",
}: StatusFeedbackProps) {
  return (
    <div
      className={`rounded px-gutter-md py-gutter-sm text-body-sm flex items-center gap-gutter-sm ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      role="status"
    >
      <MaterialIcon name={icon ?? DEFAULT_ICONS[variant]} className="text-title-md shrink-0" />
      <span className="font-body text-body-sm">{message}</span>
    </div>
  );
}
