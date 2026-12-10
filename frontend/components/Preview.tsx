"use client";
import { useState } from "react";
import {
  Layers2,
  CircleCheck,
  CircleAlert,
  FileText,
  Database,
  Check,
  Split,
  SlidersHorizontal,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
export default function Preview() {
  const [correct, setCorrect] = useState(false),
    reduce = useReducedMotion();
  const rows = [
    ["Buy amount", "1,000,000 USD", "1,000,000 USD"],
    ["Forward rate", "85.20", correct ? "85.20" : "85.45"],
    [
      "Sell amount",
      "85,200,000 INR",
      correct ? "85,200,000 INR" : "85,450,000 INR",
    ],
  ];
  return (
    <article
      className="preview"
      aria-label="Interactive synthetic trade comparison"
    >
      <div className="previewbar">
        <span>
          <Layers2 size={17} />
          Matching workbench
        </span>
        <small>Interactive preview</small>
      </div>
      <div className="previewbody">
        <div className="rowbetween">
          <h3>FX Forward</h3>
          <span className={"badge " + (correct ? "green" : "red")}>
            {correct ? <CircleCheck size={13} /> : <CircleAlert size={13} />}{" "}
            {correct ? "Matched" : "Exception"}
          </span>
        </div>
        <p className="micro">
          USD / INR <span>·</span> Synthetic confirmation
        </p>
        <div className="sources">
          <div>
            <Database size={17} />
            <small>Internal record</small>
            <strong>CITI-FX-1001</strong>
          </div>
          <Split className="split" size={18} />
          <div>
            <FileText size={17} />
            <small>External confirmation</small>
            <strong>HSBC-FX-8902</strong>
          </div>
        </div>
        <table className="previewtable">
          <thead>
            <tr>
              <th>Term</th>
              <th>Internal</th>
              <th>External</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, a, b]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{a}</td>
                <td className={a !== b ? "errorink" : ""}>
                  {b}{" "}
                  {a === b ? <Check size={12} /> : <CircleAlert size={12} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <motion.div
          key={String(correct)}
          initial={{ opacity: reduce ? 1 : 0 }}
          animate={{ opacity: 1 }}
          className={"variance " + (correct ? "clear" : "")}
        >
          <span>{correct ? "Terms verified" : "Disputed amount"}</span>
          <strong>{correct ? "All fields match" : "INR 250,000"}</strong>
        </motion.div>
        <button className="previewtoggle" onClick={() => setCorrect(!correct)}>
          <SlidersHorizontal size={14} />
          {correct
            ? "View original confirmation"
            : "Compare corrected confirmation"}
        </button>
      </div>
    </article>
  );
}
