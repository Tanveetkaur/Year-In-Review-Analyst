import React from "react";

/**
 * Custom 12-segment ring mark representing the 12 months of a year.
 */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      <rect width="32" height="32" rx="9" className="fill-accent-soft stroke-accent/35" strokeWidth="1" />
      <circle
        cx="16"
        cy="16"
        r="9.5"
        className="stroke-accent"
        strokeWidth="2.4"
        strokeDasharray="3.35 1.62"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3" className="fill-accent" />
    </svg>
  );
}
