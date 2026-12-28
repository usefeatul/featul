"use client";

import { createContext } from "react";

/** The desktop sidebar draws its rows as chips; the mobile drawer keeps full-width rows. */
export const SidebarChipContext = createContext(false);
