import type { Metadata } from "next";
import { ArticleLayout, Callout, KeyPoints } from "../../../components/landing/article";

export const metadata: Metadata = {
  title: "Where AI helps in post-trade | Concordat AI",
  description:
    "The difference between a grounded explanation and an autonomous decision in post-trade operations, and why the boundary is a control rather than a limitation.",
};

const toc = [
  { id: "the-useful-part", label: "The useful part of intelligence" },
  { id: "facts-and-causes", label: "Facts and possible causes" },
  { id: "the-boundary", label: "Where the boundary sits" },
  { id: "human-control", label: "Human control by design" },
  { id: "honest-limits", label: "Honest limits" },
];

export default function AiInPostTradePage() {
  return (
    <ArticleLayout
      category="Intelligence"
      title="Where AI helps in post-trade"
      standfirst="Post-trade work is full of judgement. Intelligence is useful when it makes the evidence easier to understand — and dangerous when it quietly replaces the judgement itself."
      toc={toc}
    >
      <KeyPoints
        points={[
          "Concordat Intelligence explains discrepancies and suggests verification steps.",
          "It receives a controlled list of discrepant field names, not open-ended access to the trade.",
          "It has no financial write tool and cannot approve a correction.",
          "Calculations, evidence and approvals remain deterministic application workflows.",
        ]}
      />

      <h2 id="the-useful-part">The useful part of intelligence</h2>
      <p>
        An exception queue is a reading problem before it is a decision problem. Someone has to open the
        document, find the disputed field, understand what the internal record says, check the
        calculation and work out what to verify next. That is repetitive work, and it competes with the
        judgement that actually needs a person.
      </p>
      <p>
        Concordat Intelligence is aimed at that reading layer. When a case is investigated, it can
        produce a concise explanation of the discrepancy and a suggested verification step. A
        deterministic template handles the same job when the model is unavailable. The analyst still
        sees the original document, the field-level values and the calculated amount.
      </p>

      <h2 id="facts-and-causes">Facts and possible causes</h2>
      <p>
        The most important design choice is visual and structural: facts are separated from possible
        causes. A calculated difference is presented as a fact. A hypothesis about why the difference
        exists is presented as unverified.
      </p>
      <p>
        In the FX-1001 example, the facts are unambiguous. The internal rate is 85.20, the external rate
        is 85.45, and the disputed amount is ₹2,50,000 on a USD 1,000,000 notional. The intelligence
        layer may suggest that a stale quote or a different quote convention could explain the gap. It
        does not know that, and it says so.
      </p>
      <Callout title="A sentence to keep in mind">
        <p>
          &ldquo;The records show a difference&rdquo; and &ldquo;the difference was probably caused
          by&rdquo; are different kinds of statement. A system that blurs them is harder to audit, not
          smarter.
        </p>
      </Callout>

      <h2 id="the-boundary">Where the boundary sits</h2>
      <p>
        The intelligence layer is deliberately bounded. It receives a controlled list of discrepant
        schema field names and returns a structured response with a possible cause and a verification
        step. It does not receive an open-ended instruction to fix the trade, and it has no financial
        write tool.
      </p>
      <p>
        The surrounding workflow is ordinary, deterministic application logic. Intake, normalization,
        identification, term comparison, disputed-amount calculation, risk scoring, routing, approval
        and rematching are not delegated to a model. That separation is what allows the system to
        explain its own output later.
      </p>
      <table className="lp-article-table">
        <thead>
          <tr>
            <th>Question</th>
            <th>Answered by</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Which trade is this?</td>
            <td>Retrieval and ranking, with a configurable score floor and margin</td>
          </tr>
          <tr>
            <td>Do the terms agree?</td>
            <td>Deterministic field comparison</td>
          </tr>
          <tr>
            <td>How large is the difference?</td>
            <td>Deterministic calculation, where quantifiable</td>
          </tr>
          <tr>
            <td>Why might it have happened?</td>
            <td>Bounded intelligence, labelled as a possible cause</td>
          </tr>
          <tr>
            <td>Should the correction be applied?</td>
            <td>A person, through maker-checker approval</td>
          </tr>
        </tbody>
      </table>

      <h2 id="human-control">Human control by design</h2>
      <p>
        Every financial correction is a proposal until an independent person approves it. The analyst
        records the proposed terms, the reason and the evidence. The case is locked and the current
        revision saved. A manager reviews it, and the system verifies that the checker is independent
        and that the revision is current before rematching every mandatory term.
      </p>
      <p>
        Role-based access, private document storage, versioned trade records and traceable audit history
        support that boundary. Administrators approve registrations and assign roles; they do not
        inherit a shortcut around financial approval. Managers cannot approve their own proposals.
        Intelligence can explain a case, but it cannot move it through the control.
      </p>

      <h2 id="honest-limits">Honest limits</h2>
      <p>
        Concordat is a product preview with synthetic demonstration data. It is not a production
        deployment, a regulatory certification or a substitute for a desk's own policies. A public
        proof of concept would need an independent security review, tenant lifecycle design, malware
        scanning, policy administration, observability, backups and recovery testing before it handled
        real financial information.
      </p>
      <p>
        Those limits are not fine print. They are the same reason the intelligence layer is constrained:
        in post-trade operations, the value of an explanation depends on being able to verify it. A
        system that can show its evidence, name its uncertainty and leave the decision with a person is
        more useful than one that sounds certain and cannot be checked.
      </p>
    </ArticleLayout>
  );
}
