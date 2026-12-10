import type { Metadata } from "next";
import { ArticleLayout, Callout, KeyPoints } from "../../../components/landing/article";

export const metadata: Metadata = {
  title: "How confirmation and matching fit together | Concordat AI",
  description:
    "What a trade confirmation records, how matching identifies the right trade and compares its economics, and why post-trade operations needs both steps.",
};

const toc = [
  { id: "two-records", label: "Two records, one trade" },
  { id: "identification", label: "Identification comes first" },
  { id: "compared", label: "What gets compared" },
  { id: "not-a-match", label: "When the answer is not a match" },
  { id: "closing-the-loop", label: "Closing the loop" },
];

export default function ConfirmationAndMatchingPage() {
  return (
    <ArticleLayout
      category="Lifecycle"
      title="How confirmation and matching fit together"
      standfirst="A confirmation records what two parties agreed. Matching checks whether their records say the same thing. The two steps answer different questions — and post-trade needs both."
      toc={toc}
    >
      <KeyPoints
        points={[
          "A confirmation is a counterparty's record of the economic terms of a trade.",
          "Matching must identify the correct internal trade before it can compare any terms.",
          "Identification and financial validation are separate decisions with separate evidence.",
          "A matched trade is not the same as a settled trade; settlement instructions are a further control.",
        ]}
      />

      <h2 id="two-records">Two records, one trade</h2>
      <p>
        After a trade is executed, two records exist. The desk holds its internal trade record. The
        counterparty sends its own record — the confirmation. Both describe the same economic
        agreement, but they are produced by different systems, from different perspectives, and in
        different formats.
      </p>
      <p>
        A confirmation may arrive as a digital PDF, a scanned page, an email body, a SWIFT MT300
        message, a spreadsheet row or a plain narrative. Concordat normalizes each format into a
        canonical record while keeping the original document, the extracted values and the field-level
        evidence available independently. Nothing is discarded simply because it has been read.
      </p>
      <p>
        The comparison itself is deliberately narrow. It asks whether the two records agree on the
        mandatory economics of the trade. It is not a valuation of the trade, a check of settlement
        instructions, or a substitute for the counterparty relationship. Those are separate controls
        with separate owners.
      </p>

      <h2 id="identification">Identification comes first</h2>
      <p>
        Before any field can be compared, the system has to decide which internal trade the external
        document refers to. That is not always obvious. Counterparties may use their own reference, a
        slightly different trade date, or a description that only partly matches the desk's record.
      </p>
      <p>
        Concordat retrieves a bounded set of candidates — at most 64 — using reference, execution date,
        counterparty and instrument. A ranking model then compares the candidates on reference
        agreement, counterparty and instrument similarity, asset, date proximity, economic size and rate
        proximity. A different external reference is permitted, because counterparties frequently use
        their own identifiers.
      </p>
      <p>
        The desk configures a score floor and a minimum top-two margin. If the best candidate does not
        clear both, the document is treated as unrecognized or ambiguous rather than forced onto a
        trade. The workbench exposes the alternatives, the identification similarity and the evidence
        behind the choice, so a person can review the decision instead of guessing at it.
      </p>

      <Callout title="Why this matters">
        <p>
          A confident-looking field comparison is worthless if the document was attached to the wrong
          trade. Separating identification from validation makes that risk visible.
        </p>
      </Callout>

      <h2 id="compared">What gets compared</h2>
      <p>
        Once a trade is identified, every mandatory term is checked independently against its canonical
        value. In the current matching rule, financial tolerance is zero: a value either agrees or it
        does not. The required terms depend on the instrument.
      </p>
      <table className="lp-article-table">
        <thead>
          <tr>
            <th>Instrument</th>
            <th>Mandatory economics</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>FX Spot</td>
            <td>Buy and sell currencies and amounts, spot rate</td>
          </tr>
          <tr>
            <td>FX Forward</td>
            <td>Buy and sell currencies and amounts, forward rate</td>
          </tr>
          <tr>
            <td>FX Swap</td>
            <td>Separate near and far currencies, amounts, rates and dates</td>
          </tr>
          <tr>
            <td>Interest Rate Swap</td>
            <td>
              Currency, notional, effective and maturity dates, fixed rate, floating benchmark, payer
              direction, frequency and day count
            </td>
          </tr>
          <tr>
            <td>Cash Equities</td>
            <td>Security ID, side, quantity, price and currency</td>
          </tr>
        </tbody>
      </table>
      <p>
        Additional structural checks apply. Each FX leg must use different currencies, and the buy
        amount multiplied by the rate must equal the sell amount under the supported quote convention.
        A swap's near date must precede its far date. IRS records support pay-fixed and receive-fixed
        directions. These are deterministic checks, not model judgments.
      </p>
      <p>
        Source values use the booking institution's perspective. Submitting the other party's
        perspective as if it were equivalent financial terms creates a discrepancy — even when both
        sides believe they are describing the same trade.
      </p>

      <h2 id="not-a-match">When the answer is not a match</h2>
      <p>
        A break is not a single event. It is a set of facts that must be kept together: the document,
        the identified trade, the field-level differences, the calculated disputed amount, the applied
        rule, the evidence and the risk priority. Some outcomes are deliberately left unquantified. A
        currency mismatch, for example, cannot be reduced to a cash difference. An unsupported
        derivative exposure is not given a number just to make a dashboard look complete.
      </p>
      <p>
        That distinction matters for the next person. An analyst investigating a break needs to know
        what is known, what is calculated, and what still requires judgment. The exception carries all
        three rather than collapsing them into a single status.
      </p>

      <h2 id="closing-the-loop">Closing the loop</h2>
      <p>
        Matching does not end with a red or green status. When a correction is proposed, the case is
        locked, the current revision is saved, and an independent checker reviews the evidence. The
        checker verifies the revision and the system rematches every mandatory term. The case resolves
        only when the trade is approved and the terms match. If a break remains, it returns to
        investigation. A manager can reopen a resolved case, and the history stays traceable.
      </p>
      <p>
        The sequence is intentionally conservative: identify, compare, explain, propose, verify,
        rematch. Each step leaves evidence. That is what makes a match defensible later, when the
        original email is buried and the only useful record is the one that shows how the conclusion was
        reached.
      </p>
    </ArticleLayout>
  );
}
