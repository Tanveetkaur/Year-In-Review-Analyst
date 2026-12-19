"use client";

import { useContext } from "react";
import { I18nContext } from "./I18nProvider";

export function useT() {
  return useContext(I18nContext);
}
