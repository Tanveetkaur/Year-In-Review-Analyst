"use client";

import React from "react";
import { useReview } from "@/lib/state/ReviewProvider";

export function LiveRegion() {
  const { liveMessage } = useReview();
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {liveMessage}
    </div>
  );
}
