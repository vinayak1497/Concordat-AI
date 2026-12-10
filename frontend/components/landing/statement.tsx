"use client";

import * as React from "react";
import { motion } from "motion/react";
import { FileText, GitCompareArrows, ShieldCheck } from "lucide-react";
import { AppIcon } from "./primitives";

const ease = [0.22, 1, 0.36, 1] as const;

const tokens: Array<
  | { kind: "word"; value: string }
  | { kind: "icon"; icon: typeof FileText; color: string; foreground?: string }
> = [
  { kind: "word", value: "Concordat" },
  { kind: "word", value: "brings" },
  { kind: "word", value: "every" },
  { kind: "word", value: "trade," },
  { kind: "icon", icon: FileText, color: "#0066ff" },
  { kind: "word", value: "confirmation" },
  { kind: "icon", icon: GitCompareArrows, color: "#635bff" },
  { kind: "word", value: "and" },
  { kind: "word", value: "exception" },
  { kind: "icon", icon: ShieldCheck, color: "#ccff00", foreground: "#141414" },
  { kind: "word", value: "into" },
  { kind: "word", value: "one" },
  { kind: "word", value: "intelligent" },
  { kind: "word", value: "workspace." },
];

export default function Statement() {
  return (
    <section className="lp-section !py-[180px] sm:!py-[200px] lg:!py-[220px]" aria-labelledby="statement">
      <div className="lp-container flex justify-center">
        <h2 id="statement" className="sr-only">
          Concordat brings every trade, confirmation and exception into one intelligent workspace.
        </h2>
        <p className="lp-statement" aria-hidden="true">
          {tokens.map((token, index) =>
            token.kind === "word" ? (
              <motion.span
                key={`${token.value}-${index}`}
                className="lp-statement-word"
                initial={{ opacity: 0, y: 22, filter: "blur(7px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-12% 0px" }}
                transition={{ duration: 0.7, delay: index * 0.045, ease }}
              >
                {token.value}
              </motion.span>
            ) : (
              <motion.span
                key={`icon-${index}`}
                className="lp-statement-icon"
                initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
                whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                viewport={{ once: true, margin: "-12% 0px" }}
                transition={{ duration: 0.55, delay: index * 0.045 + 0.1, ease }}
              >
                <AppIcon
                  icon={token.icon}
                  color={token.color}
                  foreground={token.foreground}
                  size={46}
                  radius={14}
                />
              </motion.span>
            ),
          )}
        </p>
      </div>
    </section>
  );
}
