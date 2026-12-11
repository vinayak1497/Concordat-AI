"use client";
import { TermsEditor } from "./TermsEditor";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../lib/api";
type Data = Record<string, any>;
export function label(v: string) {
  return v
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^./, (s) => s.toUpperCase());
}
export function Fields({ data }: { data: Data }) {
  return (
    <dl>
      {Object.entries(data).map(([k, v]) => (
        <div key={k} style={{ display: "contents" }}>
          <dt>{label(k)}</dt>
          <dd>{String(v ?? "—")}</dd>
        </div>
      ))}
    </dl>
  );
}
export default function Workbench({
  c,
  role,
  refresh,
  act,
}: {
  c: Data;
  role: string;
  refresh: () => Promise<void>;
  act: (fn: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  const [sourceOpen, setSourceOpen] = useState(false);
  const source = useQuery({
    queryKey: ["source", c.id, c.revision],
    queryFn: () => api("/cases/" + c.id + "/source"),
    enabled: sourceOpen,
    retry: false,
    gcTime: 0,
  });
  const [reason, setReason] = useState(""),
    [trade, setTrade] = useState(c.trade_id || c.result.ranked[0]?.id || ""),
    [terms, setTerms] = useState<Record<string, string>>(c.terms),
    [alias, setAlias] = useState(false);
  const [assignment, setAssignment] = useState(""),
    [analysts, setAnalysts] = useState<Data[]>([]);
  const m = role === "operations_manager",
    r = c.result,
    proposal = c.approvals.find((a: Data) => a.decision === "PENDING");
  const submit = (name: string, body: Data, msg: string) =>
    act(async () => {
      await api("/cases/" + c.id + "/" + name, "POST", body);
      await refresh();
    }, msg);
  async function action(kind: string, recordedExternally = false) {
    await submit(
      "actions",
      {
        action: kind,
        recorded_externally: recordedExternally,
        note: reason,
        assignee: kind === "ASSIGN" ? assignment : null,
      },
      "Case updated.",
    );
  }
  return (
    <>
      <div className="rowbetween">
        <h2>{c.terms.reference || c.document.name}</h2>
        <span
          className={"badge " + (c.outcome === "MATCHED" ? "green" : "red")}
        >
          {label(c.outcome)}
        </span>
      </div>
      <p>
        {label(c.state)} · Revision {c.revision} · {c.document.provider}
      </p>
      <div className="detailgrid">
        <section className="panel">
          <h2>Financial comparison</h2>
          <div className="wrap">
            <table className="datatable">
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Internal</th>
                  <th>External</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row: Data) => (
                  <tr key={row.field}>
                    <td>{label(row.field)}</td>
                    <td>{row.internal ?? "—"}</td>
                    <td>{row.external ?? "—"}</td>
                    <td>{label(row.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {r.issues.map((i: string) => (
            <p className="notice" key={i}>
              {i}
            </p>
          ))}
          <p>
            <small>Financial comparison · Rule v{r.rules?.version??1}</small>
          </p>
        </section>
        <section className="panel stack">
          <h2>Investigation</h2>
          <p>{r.advice.facts}</p>
          <div>
            <strong>Possible cause</strong>
            <p>{r.advice.hypothesis}</p>
          </div>
          <div>
            <strong>Next step</strong>
            <p>{r.advice.next_step}</p>
          </div>
          <small>
            {r.advice.provider} · Evidence fields{" "}
            {r.advice.evidence.join(", ") || "none"}
          </small>
          <h2>{r.risk.priority} priority</h2>
          <Fields
            data={{
              score: r.risk.score,
              ...r.risk.factors,
              disputed_amount:
                r.risk.disputed_amount === null
                  ? "Unquantified"
                  : r.risk.currency + " " + r.risk.disputed_amount,
            }}
          />
        </section>
      </div>
      <section className="panel">
        <details onToggle={e => setSourceOpen(e.currentTarget.open)}>
          <summary>Original document and extraction evidence</summary>
          <div className="detailgrid">
            <div>
              {sourceOpen && (source.data ? <><a
                className="textbtn"
                href={source.data.url}
                target="_blank"
                rel="noreferrer"
              >
                Open original file
              </a>
              {c.document.name.toLowerCase().endsWith(".pdf") && (
                <iframe title="Source confirmation" src={source.data.url} />
              )}</> : source.isError ? <button onClick={() => source.refetch()}>Retry opening original</button> : <span role="status">Opening original file…</span>)}
            </div>
            <div>
              <Fields data={c.document.original || {}} />
              {Object.entries(c.document.evidence || {}).map(([k, v]) => (
                <p key={k}>
                  <small>
                    {label(k)} ·{" "}
                    {(v as Data).page ? "Page " + (v as Data).page + " · " : ""}
                    {(v as Data).text}
                  </small>
                </p>
              ))}
            </div>
          </div>
        </details>
      </section>
      <section className="panel">
        <details>
          <summary>Candidate identification</summary>
          <p>{r.identification_method==="reviewed_reference" ? "Linked using a previously approved confirmation reference." : r.identification_method==="analyst_review" ? "Internal trade selected through independent review." : "Candidates ranked by the linkage model."}</p>
          {r.ranked.length ? (
            r.ranked.map((v: Data) => (
              <p key={v.id}>
                {v.reference} · {(v.score * 100).toFixed(2)}% similarity
              </p>
            ))
          ) : (
            <p>
              No candidates found. Synchronize the relevant internal trade and
              provide its identifier in your proposal.
            </p>
          )}
        </details>
      </section>
      {proposal && (
        <section className="panel">
          <h2>Pending proposal</h2>
          <p>{proposal.reason}</p>
          <Fields data={proposal.terms} />
        </section>
      )}
      {c.state === "RESOLVED" ? (
        <section className="panel">
          <button
            className="button blue"
            onClick={() =>
              act(async () => {
                const res = await api(
                  "/cases/" + c.id + "/confirmation",
                  "POST",
                );
                const a = document.createElement("a");
                a.href = res.url;
                a.target = "_blank";
                a.rel = "noreferrer";
                a.click();
              }, "Confirmation generated.")
            }
          >
            Generate confirmation PDF
          </button>
          {m && (
            <label>
              Reason to reopen
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <button
                className="button outline"
                disabled={reason.length < 3}
                onClick={() => action("REOPEN")}
              >
                Reopen investigation
              </button>
            </label>
          )}
        </section>
      ) : (
        <section className="panel stack">
          <h2>{proposal ? "Approval review" : "Resolve exception"}</h2>
          <label>
            Investigation note or decision reason
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the supporting evidence"
            />
          </label>
          {proposal && m ? (
            <>
              <label>
                <span>
                  <input
                    type="checkbox"
                    style={{ width: "auto" }}
                    checked={alias}
                    onChange={(e) => setAlias(e.target.checked)}
                  />{" "}
                  Approve the proposed counterparty alias for future extraction
                </span>
              </label>
              <div className="toolbar">
                {["APPROVED", "REJECTED", "INVESTIGATE"].map((k) => (
                  <button
                    key={k}
                    disabled={reason.length < 3}
                    className="button outline"
                    onClick={() =>
                      submit(
                        "decision",
                        { decision: k, reason, learn_alias: alias },
                        "Review recorded.",
                      )
                    }
                  >
                    {k === "APPROVED"
                      ? "Approve and rematch"
                      : k === "REJECTED"
                        ? "Reject"
                        : "Request investigation"}
                  </button>
                ))}
              </div>
            </>
          ) : (
            !proposal && (
              <>
                <div className="toolbar">
                  <button className="button outline" onClick={()=>setReason(
                    ("Please verify confirmation "+(c.terms.reference||c.document.name)+". "+
                    (r.rows.filter((row:Data)=>row.status!=="MATCHED").map((row:Data)=>label(row.field)+" is recorded as "+(row.internal??"missing")+" internally and "+(row.external??"missing")+" externally.").join(" ")||
                    "Please confirm the execution reference and settlement terms.")+" Please provide a corrected confirmation or supporting evidence.").slice(0,2000)
                  )}>Draft clarification</button>
                  <button
                    disabled={reason.length < 3}
                    className="button outline"
                    onClick={() => action("OUTREACH", !c.automated_outreach)}
                  >
                    {c.automated_outreach ? "Queue clarification request" : "Record a request sent externally"}
                  </button>
                  {c.state === "AWAITING_COUNTERPARTY" && (
                    <button
                      disabled={reason.length < 3}
                      className="button outline"
                      onClick={() => action("RESPONSE", true)}
                    >
                      Record counterparty reply
                    </button>
                  )}
                  {m && (
                    <button
                      disabled={reason.length < 3}
                      className="button outline"
                      onClick={() => action("ESCALATE")}
                    >
                      Escalate case
                    </button>
                  )}
                </div>
                {m ? (
                  <div className="toolbar">
                    <button
                      className="button outline"
                      onClick={() =>
                        act(
                          async () => setAnalysts(await api("/team")),
                          "Desk analysts loaded.",
                        )
                      }
                    >
                      Choose analyst
                    </button>
                    {analysts.length > 0 && (
                      <>
                        <select
                          aria-label="Assignee"
                          value={assignment}
                          onChange={(e) => setAssignment(e.target.value)}
                        >
                          <option value="">Select analyst</option>
                          {analysts.map((a) => (
                            <option value={a.id} key={a.id}>
                              {a.full_name}
                            </option>
                          ))}
                        </select>
                        <button
                          className="button outline"
                          disabled={!assignment || reason.length < 3}
                          onClick={() => action("ASSIGN")}
                        >
                          Assign
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <details>
                    <summary>Propose reviewed terms</summary>
                    <div className="stack">
                      <label>
                        Internal trade identifier
                        <input
                          list="candidates"
                          value={trade}
                          onChange={(e) => setTrade(e.target.value)}
                        />
                        <datalist id="candidates">
                          {r.ranked.map((v: Data) => (
                            <option key={v.id} value={v.id}>
                              {v.reference}
                            </option>
                          ))}
                        </datalist>
                      </label>
                      <TermsEditor value={terms} onChange={setTerms} />
                      <button
                        className="button blue"
                        disabled={reason.length < 5 || !trade}
                        onClick={() =>
                          act(async () => {
                            await api("/cases/" + c.id + "/propose", "POST", {
                              terms,
                              trade_id: trade,
                              reason,
                            });
                            await refresh();
                          }, "Proposal submitted for independent review.")
                        }
                      >
                        Submit for approval
                      </button>
                    </div>
                  </details>
                )}
              </>
            )
          )}
        </section>
      )}
      <section className="panel">
        <h2>Case history</h2>
        {c.history.map((e: Data, i: number) => (
          <p key={i}>
            {e.event} · {e.role} · {new Date(e.created_at).toLocaleString()}{" "}
            {e.detail.note || e.detail.reason}
          </p>
        ))}
      </section>
    </>
  );
}
