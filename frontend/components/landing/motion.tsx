"use client";

import * as React from "react";
import { MotionConfig } from "motion/react";

/**
 * Keeps SSR and hydration output identical while still honouring the user's
 * reduced-motion preference: motion primitives always render their `initial`
 * styles, and MotionConfig strips transform/layout animation on the client
 * when the media query asks for it.
 */
export function LandingMotion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
