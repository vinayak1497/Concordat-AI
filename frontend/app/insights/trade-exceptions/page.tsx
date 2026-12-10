import type { Metadata } from "next";
import { ArticleLayout, Callout, KeyPoints } from "../../../components/landing/article";

export const metadata: Metadata = {
  title: "Anatomy of a trade exception | Concordat AI",
  description:
    "Where trade breaks come from, how disputed amounts are calculated, how risk priority is assigned, and what a resolution needs before it can close.",
};

const toc = [
  { id: "where-breaks-come-from", label: "Where breaks come from" },
  { id: "anatomy", label: "The anatomy of a break" },
  { id: "fx-1001", label: "A worked example: FX-1001" },
  { id: "risk", label: "Risk priority is not severity theatre" },
  { id: "resolution", label: "What resolution requires" },
];

export default function TradeExceptionsPage() {
  return (
    <ArticleLayout
      category="Operations"
      title="Anatomy of a trade exception"
      standfirst="A trade exception is not just a red status. It is a document, a candidate trade, a set of field-level differences and a decision that has to survive review."
      toc={toc}
    >
      <KeyPoints
        points={[
          "Breaks arise from extraction review, identification ambiguity, term mismatches and unsupported fields.",
          "FX and equity disputed amounts are calculated deterministically; some outcomes are deliberately unquantified.",
          "Risk priority combines impact and urgency with counterparty and severity signals.",
          "A resolution closes only after independent review and a full rematch of every mandatory term.",
        ]}
      />

      <h2 id="where-breaks-come-from">Where breaks come from</h2>
      <p>
        A break is any point where the external confirmation and the internal trade record cannot be
        treated as agreeing. The cause is not always a wrong number. In practice, exceptions enter the
        queue through several distinct routes.
      </p>
      <ul>
        <li>
          <strong>Extraction review.</strong> A scanned page may need OCR. A document may contain a
          field outside the supported vocabulary, a missing mandatory term, or text that is indicative,
          cancelled or unresolved. Those documents are routed to review rather than silently guessed
          at.
        </li>
        <li>
          <strong>Identification ambiguity.</strong> The system may find several plausible internal
          trades, or none that clears the configured score floor and top-two margin. The document is
          then unrecognized or ambiguous, not forcibly attached to the nearest candidate.
        </li>
        <li>
          <strong>Term mismatch.</strong> The trade is identified, but one or more mandatory economics
          disagree — an amount, a rate, a date, a direction, a benchmark or a day count.
        </li>
        <li>
          <strong>Perspective errors.</strong> Source values use the booking institution's perspective.
          Submitting the counterparty's perspective as equivalent terms creates a discrepancy even when
          both parties think they agree.
        </li>
        <li>
          <strong>Unquantified mismatches.</strong> A currency mismatch or an unsupported derivative
          exposure cannot be reduced to a single cash difference. The exception records that fact
          instead of inventing a number.
        </li>
      </ul>

      <h2 id="anatomy">The anatomy of a break</h2>
      <p>
        A useful exception keeps the whole story together. At minimum, it should carry the original
        document, the normalized external record, the identified trade, the field-level discrepancies,
        the applied rule, the evidence and the calculated impact where one exists.
      </p>
      <p>
        That structure changes the conversation. Instead of asking &ldquo;why is this red?&rdquo;, an
        analyst can ask which term broke, what the source document says, which rule was applied, and
        whether the difference is quantified. A manager reviewing a proposed correction can see the
        same facts without reconstructing them from chat messages.
      </p>
      <p>
        Revisions are part of the record too. Proposed terms, the reason for the proposal, the evidence
        attached and the candidate trade are saved before review. The case is locked while a decision is
        pending, so two people cannot quietly overwrite each other's work.
      </p>

      <Callout title="Keep facts and hypotheses apart">
        <p>
          A calculated difference is a fact. A suggested cause is a hypothesis until someone verifies
          it. The workspace labels them differently for that reason.
        </p>
      </Callout>

      <h2 id="fx-1001">A worked example: FX-1001</h2>
      <p>
        FX-1001 is a synthetic USD/INR forward used throughout the Concordat demonstration. The desk's
        internal record carries a forward rate of <strong>85.20</strong>. The external confirmation
        carries <strong>85.45</strong>. The notional is USD 1,000,000.
      </p>
      <p>
        The disputed amount is not an estimate. It is the rate difference multiplied by the notional:
        0.25 × 1,000,000 = <strong>₹2,50,000</strong>. That calculation is deterministic, and it stays
        attached to the exception. The case also carries the settlement deadline, the source document
        and the field-level evidence for both rates.
      </p>
      <p>
        What the system does not do is declare why the rates differ. A stale quote, a mis-keyed rate or
        a different quote convention are possibilities, not conclusions. Concordat Intelligence can
        suggest a possible cause and a verification step using the discrepant field names, but the
        suggestion is presented as unverified and cannot change the trade.
      </p>

      <h2 id="risk">Risk priority is not severity theatre</h2>
      <p>
        Not every break deserves the same attention. The demonstration risk policy weights impact and
        urgency at 35% each, with counterparty and severity at 15% each. INR differences reach 100
        impact points at ₹2,50,000. Other currency and unknown impacts use a neutral 50. A missing
        counterparty defaults to 50.
      </p>
      <p>
        Urgency is based on time to settlement: within one day scores 100, within three days scores 70,
        otherwise 25. A settlement-instruction break forces at least critical priority.
      </p>
      <p>
        This policy is illustrative, not a regulatory standard. Its value is that it is explicit. A
        desk can see why a case rose to the top of the queue instead of treating priority as an opaque
        label. Real deployment would require the desk to define and approve its own policy.
      </p>

      <h2 id="resolution">What resolution requires</h2>
      <p>
        Resolution is a controlled sequence, not a button that clears a flag.
      </p>
      <ol>
        <li>The analyst investigates, records the evidence and proposes the corrected terms.</li>
        <li>The case is locked and the current revision is saved.</li>
        <li>An independent checker reviews the evidence and decides. A manager cannot approve their
          own proposal.</li>
        <li>The system verifies the checker, the revision and the permissions before applying anything.</li>
        <li>Every mandatory term is rematched. The case resolves only if the trade is approved and the
          terms agree.</li>
        <li>If a break remains, the case returns to investigation. A resolved case can be reopened by a
          manager, with the history preserved.</li>
      </ol>
      <p>
        The financial correction is never written by the AI layer, and no approval is inferred from a
        document. The audit trail records the document, the decision, the reviewer and the resulting
        revision. That is what makes an exception genuinely closed rather than merely hidden.
      </p>
    </ArticleLayout>
  );
}
