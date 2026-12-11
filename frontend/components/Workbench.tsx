"use client";
import { TermsEditor } from "./TermsEditor";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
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
function SourcePreview({ data }: { data: Data }) {
  if (data.kind === "pdf")
    return <iframe className="source-frame" title="Source confirmation" src={data.url} />;
  if (data.kind === "image")
    return <img className="source-image" src={data.url} alt={data.name || "Source confirmation"} />;
  if (data.kind === "table")
    return (
      <div className="source-document">
        <div className="wrap source-table">
          <table className="datatable">
            <thead>
              <tr>
                {(data.columns || []).map((column: string, index: number) => (
                  <th key={index}>{column || "—"}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data.rows || []).map((row: string[], rowIndex: number) => (
                <tr key={rowIndex}>
                  {row.map((value, columnIndex) => (
                    <td key={columnIndex}>{value || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.truncated && (
          <small>Showing the first {data.rows?.length ?? 0} rows of the source file.</small>
        )}
      </div>
    );
  if (data.kind === "email")
    return (
      <div className="source-document">
        <dl className="source-headers">
          {Object.entries(data.email || {}).map(([key, value]) => (
            <div key={key} style={{ display: "contents" }}>
              <dt>{key}</dt>
              <dd>{String(value || "—")}</dd>
            </div>
          ))}
        </dl>
        {!!data.attachments?.length && (
          <p>
            <small>Attachments: {data.attachments.join(", ")}</small>
          </p>
        )}
        <pre className="source-text">{data.text || "No plain-text body in this email."}</pre>
      </div>
    );
  if (data.kind === "text")
    return <pre className="source-text">{data.text || "The source file is empty."}</pre>;
  return (
    <p className="notice">
      {data.note || "Inline preview is unavailable for this file. Open the original file."}
    </p>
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
  const m = role === "operations_manager",
    r = c.result,
    proposal = c.approvals.find((a: Data) => a.decision === "PENDING");
  const [sourceOpen, setSourceOpen] = useState(false);
  const source = useQuery({
    queryKey: ["preview", c.id, c.revision],
    queryFn: () => api("/cases/" + c.id + "/preview"),
    enabled: sourceOpen,
    retry: false,
    gcTime: 0,
  });
  const [reason, setReason] = useState(""),
    [trade, setTrade] = useState(c.trade_id || proposal?.trade_id || ""),
    [terms, setTerms] = useState<Record<string, string>>(c.terms),
    [alias, setAlias] = useState(false);
  const [assignment, setAssignment] = useState(""),
    [analysts, setAnalysts] = useState<Data[]>([]);
  const [tradeSearch, setTradeSearch] = useState(c.terms.reference || "");
  const [tradeSearchTerm, setTradeSearchTerm] = useState(
    (c.terms.reference || "").trim(),
  );
  useEffect(() => {
    const timer = setTimeout(() => setTradeSearchTerm(tradeSearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [tradeSearch]);
  const tradeResults = useQuery({
    queryKey: ["trade-search", tradeSearchTerm],
    queryFn: () =>
      api("/trades?limit=20&q=" + encodeURIComponent(tradeSearchTerm)),
    enabled:
      role === "analyst" &&
      !proposal &&
      c.state !== "RESOLVED" &&
      tradeSearchTerm.length > 0,
    retry: false,
    staleTime: 10_000,
  });
  const comparison = useQuery({
    queryKey: ["compare", c.id, trade, c.revision],
    queryFn: () => api("/cases/" + c.id + "/compare?trade_id=" + trade),
    enabled: Boolean(trade),
    retry: false,
  });
  const rows = comparison.data?.rows ?? r.rows;
  const issues = comparison.data?.issues ?? r.issues;
  const selectedReference =
    comparison.data?.trade?.reference ||
    (tradeResults.data as Data[] | undefined)?.find((item) => item.id === trade)
      ?.reference ||
    trade;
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
                {rows.map((row: Data) => (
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
          {!rows.length && !trade && (
            <p>
              <small>
                {m
                  ? "No internal trade is linked to this exception."
                  : "Search for and select the internal trade below to compare it with the extracted external terms."}
              </small>
            </p>
          )}
          {comparison.data?.trade && (
            <p>
              <small>
                Compared with {selectedReference} · Rule v
                {comparison.data.rule_version}
              </small>
            </p>
          )}
          {issues.map((i: string) => (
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
          {sourceOpen && (source.data ? (
            <>
              <div className="source-head">
                <a
                  className="textbtn"
                  href={source.data.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open original file
                </a>
                <small>
                  {source.data.name} · {source.data.media_type}
                </small>
              </div>
              <SourcePreview data={source.data} />
              {source.data.context && (
                <section className="source-context">
                  <h3>Covering email</h3>
                  <SourcePreview data={source.data.context} />
                </section>
              )}
            </>
          ) : source.isError ? (
            <button onClick={() => source.refetch()}>Retry opening original</button>
          ) : (
            <span role="status">Opening original file…</span>
          ))}
          <div className="detailgrid source-evidence">
            <div>
              <Fields data={c.document.original || {}} />
            </div>
            <div>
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
              <div className="rowbetween" key={v.id}>
                <span>
                  {v.reference} · {(v.score * 100).toFixed(2)}% similarity
                </span>
                {!m && !proposal && c.state !== "RESOLVED" && (
                  <button
                    type="button"
                    className="textbtn"
                    onClick={() => setTrade(v.id)}
                  >
                    Use candidate
                  </button>
                )}
              </div>
            ))
          ) : (
            <p>
              {m
                ? "No candidates found. Review the source evidence and request an investigation if needed."
                : "No candidates found. Search for the internal trade in the resolve panel, or synchronize it from the Trade blotter first."}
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
                    (rows.filter((row:Data)=>row.status!=="MATCHED").map((row:Data)=>label(row.field)+" is recorded as "+(row.internal??"missing")+" internally and "+(row.external??"missing")+" externally.").join(" ")||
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
                        Find the internal trade
                        <input
                          value={tradeSearch}
                          onChange={(e) => setTradeSearch(e.target.value)}
                          placeholder="Reference, counterparty or instrument"
                        />
                      </label>
                      <p>
                        <small>
                          Search across the desk&rsquo;s synchronized trades and
                          select the booking that corresponds to this confirmation.
                        </small>
                      </p>
                      {tradeResults.isFetching && (
                        <span role="status">Searching internal trades…</span>
                      )}
                      {tradeResults.isError && (
                        <p className="notice" role="alert">
                          Internal trades could not be searched. Check your
                          connection and retry.
                        </p>
                      )}
                      {!!tradeResults.data?.length && (
                        <div className="trade-results">
                          {(tradeResults.data as Data[]).map((result) => (
                            <button
                              type="button"
                              key={result.id}
                              className={
                                "trade-result" +
                                (result.id === trade ? " selected" : "")
                              }
                              onClick={() => setTrade(result.id)}
                            >
                              <span>
                                <strong>{result.reference}</strong>
                                <small>
                                  {result.instrument} · {result.counterparty}
                                </small>
                              </span>
                              <small>{result.trade_date}</small>
                            </button>
                          ))}
                        </div>
                      )}
                      {tradeSearchTerm &&
                        !tradeResults.isFetching &&
                        !tradeResults.data?.length && (
                          <p>
                            <small>
                              No internal trades match that search. Synchronize
                              the trade source or add the booking in the Trade
                              blotter first.
                            </small>
                          </p>
                        )}
                      {trade && (
                        <div className="selected-trade">
                          <span>
                            Selected internal trade{" "}
                            <strong>{selectedReference}</strong>
                          </span>
                          <button
                            type="button"
                            className="textbtn"
                            onClick={() => setTrade("")}
                          >
                            Clear
                          </button>
                        </div>
                      )}
                      {trade && comparison.isPending && (
                        <span role="status">Comparing selected trade…</span>
                      )}
                      {trade && comparison.isError && (
                        <p className="notice" role="alert">
                          The selected trade could not be compared. Choose
                          another trade and retry.
                        </p>
                      )}
                      {!!comparison.data && (
                        <div className="compare-panel">
                          <div className="rowbetween">
                            <strong>Comparison</strong>
                            <span
                              className={
                                "badge " +
                                (comparison.data.outcome === "MATCHED"
                                  ? "green"
                                  : "red")
                              }
                            >
                              {label(comparison.data.outcome)}
                            </span>
                          </div>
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
                                {(comparison.data.rows as Data[]).map((row) => (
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
                          {(comparison.data.issues as string[]).map((issue) => (
                            <p className="notice" key={issue}>
                              {issue}
                            </p>
                          ))}
                        </div>
                      )}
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
