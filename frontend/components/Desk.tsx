"use client";
import { TermsEditor } from "./TermsEditor";
import PolicyPanel from "./PolicyPanel";
import {usePathname} from "next/navigation";
import {workspacePath} from "../lib/api";
import { useState, useEffect, useRef } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import {
  LayoutDashboard,
  Database,
  Inbox,
  GitCompareArrows,
  History,
  Users,
  LogOut,
  RefreshCw,
  PanelLeftClose,
  ClipboardCheck,
  ChartNoAxesCombined,
} from "lucide-react";
import Link from "next/link";
import Brand from "./Brand";
import { LoadingIndicator, WorkspaceSkeleton } from "./DeskLoading";
import ThemeToggle from "./ui/sun-moon-theme-toggle";
import { auth, api, roles } from "../lib/api";
import Workbench, { Fields, label } from "./Workbench";
type Row = Record<string, any>;
function Table({
  data,
  cols,
  open,
  prepare,
}: {
  data: Row[];
  cols: string[];
  open?: (r: Row) => void;
  prepare?: (r: Row) => void;
}) {
  const columns: ColumnDef<Row>[] = cols.map((k) => ({
    accessorKey: k,
    header: label(k),
    cell: ({ getValue }) => {
      const v = getValue();
      return k === "created_at"
        ? new Date(String(v)).toLocaleString()
        : String(v ?? "—");
    },
  }));
  const t = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });
  return !data.length ? (
    <p>No records in this view.</p>
  ) : (
    <div className="wrap">
      <table className="datatable">
        <thead>
          {t.getHeaderGroups().map((g) => (
            <tr key={g.id}>
              {g.headers.map((h) => (
                <th key={h.id}>{String(h.column.columnDef.header)}</th>
              ))}
              {open && <th>Review</th>}
            </tr>
          ))}
        </thead>
        <tbody>
          {t.getRowModel().rows.map((r) => (
            <tr key={r.id}>
              {r.getVisibleCells().map((c) => (
                <td key={c.id}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
              {open && (
                <td>
                  <button onFocus={() => prepare?.(r.original)} onMouseEnter={() => prepare?.(r.original)} onClick={() => open(r.original)}>Inspect</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const icons = {
  Overview: LayoutDashboard,
  "Trade blotter": Database,
  "Confirmation inbox": Inbox,
  "Matching workbench": GitCompareArrows,
  Approvals: ClipboardCheck,
  Reports: ChartNoAxesCombined,
  Integrations: Database,
  Policies: ClipboardCheck,
  Learning: History,
  Users,
  Activity: History,
};
type Page = keyof typeof icons;
function Desk() {
  const pathname = usePathname();
  const client = useQueryClient();
  const detailRequest = useRef(0);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [page, setPage] = useState<Page>("Overview"),
    [item, setItem] = useState<Row | null>(null),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState(""),
    [err, setErr] = useState(""),
    [query, setQuery] = useState(""),
    [collapsed, setCollapsed] = useState(false),
    [offset, setOffset] = useState(0),
    [paste, setPaste] = useState(""),
    [reason, setReason] = useState(""),
    [role, setRole] = useState("analyst");
  const [entry, setEntry] = useState<Record<string, string>>({
    instrument: "FX Forward",
  });
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const profile = await api("/me?with_overview=true");
      if (profile.overview) client.setQueryData(["data", "/overview"], profile.overview);
      return profile;
    },
    retry: false,
  });
  const u = me.data;
  const allowed = u?.status === "APPROVED",
    admin = u?.role === "administrator",
    mgr = u?.role === "operations_manager";
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 200);
    return () => clearTimeout(timer);
  }, [query]);
  const casesPath = search ? "/cases" : "/cases?summary=true";
  const path: Record<Page, string> = {
    Integrations: "/integrations",
    Policies: "/policies",
    Learning: "/learning",
    Overview: "/overview",
    "Trade blotter":
      "/trades?limit=50&offset=" + offset + "&q=" + encodeURIComponent(search),
    "Confirmation inbox": "/documents",
    "Matching workbench": casesPath,
    Approvals: casesPath,
    Reports: "/overview",
    Users: "/users",
    Activity: "/audit",
  };
  const list = useQuery({
    queryKey: ["data", path[page]],
    staleTime: 15_000,
    placeholderData: (previous, old) => {
      const before = String(old?.queryKey[1] || "").split("?")[0];
      return before === path[page].split("?")[0] ? previous : undefined;
    },
    queryFn: () => api(path[page]),
    enabled: allowed,
    refetchInterval: (q) => page === "Confirmation inbox"
      ? (q.state.data?.some((row: Row) => row.state === "QUEUED") ? 3000 : 30000) : false,
    retry: false,
  });
  const items = list.data;
  const navigation: Page[] = admin
    ? ["Overview", "Users", "Policies", "Integrations", "Learning", "Activity"]
    : [
        "Overview",
        "Trade blotter",
        "Confirmation inbox",
        "Matching workbench",
        ...(mgr ? (["Approvals", "Policies", "Reports"] as Page[]) : []),
        "Activity",
      ];
  async function act(fn: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await fn();
      await client.invalidateQueries({ queryKey: ["data"] });
      if (message) setMsg(message);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Operation failed.");
    } finally {
      setBusy(false);
    }
  }
  function go(p: Page) {
    detailRequest.current++;
    setLoadingDetail(false);
    setPage(p);
    setItem(null);
    setMsg("");
    setErr("");
    setQuery("");
    setSearch("");
    setOffset(0);
  }
  function detailQuery(row: Row) {
    return {
      queryKey: ["data", "case", row.id, row.updated_at],
      queryFn: () => api("/cases/" + row.id + "?compact=true"),
      staleTime: 15_000,
    };
  }
  function preparePage(target: Page) {
    void client.prefetchQuery({queryKey: ["data", path[target]], queryFn: () => api(path[target]), staleTime: 15_000});
  }
  async function pick(r: Row) {
    if (page === "Matching workbench" || page === "Approvals") {
      const request = ++detailRequest.current;
      setLoadingDetail(true);
      setErr("");
      try {
        const detail = await client.fetchQuery(detailQuery(r));
        if (request === detailRequest.current) setItem(detail);
      } catch (error) {
        if (request === detailRequest.current) setErr(error instanceof Error ? error.message : "Could not load this case.");
      } finally {
        if (request === detailRequest.current) setLoadingDetail(false);
      }
    } else {
      setItem(r);
      setReason("");
      setRole(r.role || r.requested_role || "analyst");
    }
  }
  async function upload(files: FileList | File[] | null, internal = false) {
    if (!files?.length) return;
    await act(async () => {
      const feedback = [];
      for (const file of Array.from(files)) {
        const data = new FormData();
        data.append("file", file);
        const res = await api(
          internal ? "/trades/import" : "/documents",
          "POST",
          data,
        );
        feedback.push(
          file.name + ": " + (res.state ?? res.added + " imported"),
        );
      }
      setPaste("");
      if (feedback.length) setMsg(feedback.join(" · "));
    }, "");
  }
  useEffect(() => {
    let identity: string | undefined;
    const {data} = auth().auth.onAuthStateChange((event, session) => {
      if (!session && (event === "INITIAL_SESSION" || event === "SIGNED_OUT")) {
        client.clear();
        location.replace("/login");
      } else if (session) {
        if (identity && identity !== session.user.id) {
          client.clear();
          location.reload();
        }
        identity = session.user.id;
      }
    });
    return () => data.subscription.unsubscribe();
  }, [client]);
  async function logout() {
    const {error} = await auth().auth.signOut({scope:"local"});
    if (error) {
      setErr("Sign-out failed. Check your connection and retry.");
      return;
    }
    client.clear();
    location.replace("/login");
  }
  const destination = u ? workspacePath(u) : null;
  useEffect(() => {
    if (destination && destination !== pathname) window.history.replaceState(null, "", destination);
  }, [destination, pathname]);
  if (me.isPending || (destination && destination !== pathname))
    return <WorkspaceSkeleton />;
  if (!u || !allowed)
    return (
      <main className="account">
        <header className="account-nav"><Brand /><ThemeToggle /></header>
        <section>
          <h1>{u ? label(u.status) + " access" : "Workspace unavailable"}</h1>
          <p>
            {u?.status === "PENDING"
              ? "Your registration is awaiting administrator approval."
              : String(
                  me.error?.message ||
                    "Contact your administrator to review your access.",
                )}
          </p>
          <button className="button outline" onClick={() => me.refetch()}>
            Check status
          </button>
          <button
            className="textbtn"
            onClick={logout}
          >
            Return to login
          </button>
          {err && <p role="alert">{err}</p>}
        </section>
      </main>
    );
  const arr = Array.isArray(items) ? items : [];
  const matches = arr.filter(
    (r) =>
      (page !== "Approvals" || r.state === "PENDING_APPROVAL") &&
      (!query || JSON.stringify(r).toLowerCase().includes(query.toLowerCase())),
  );
  return (
    <div
      className="desk"
      style={collapsed ? { gridTemplateColumns: "70px 1fr" } : undefined}
    >
      <aside className="sidebar">
        {collapsed ? (
          <button
            aria-label="Expand sidebar"
            onClick={() => setCollapsed(false)}
          >
            <PanelLeftClose />
          </button>
        ) : (
          <Brand />
        )}
        <nav>
          {navigation.map((p) => {
            const Icon = icons[p];
            return (
              <button
                title={p}
                aria-label={p}
                className={page === p ? "active" : ""}
                key={p}
                onMouseEnter={() => preparePage(p)}
                onFocus={() => preparePage(p)}
                onClick={() => go(p)}
              >
                <Icon size={16} />
                {!collapsed && p}
              </button>
            );
          })}
        </nav>
        <button onClick={() => setCollapsed(!collapsed)}>
          <PanelLeftClose size={16} />
          {!collapsed && "Collapse"}
        </button>
        <button
          onClick={logout}
        >
          <LogOut size={16} />
          {!collapsed && "Log out"}
        </button>
      </aside>
      <main className="workspace">
        <header>
          <span>Workspace / {page}</span>
          <div className="workspace-account">
          <span>
            {u.full_name} · {roles[u.role as keyof typeof roles]}
          </span>
          <ThemeToggle />
          </div>
        </header>
        <h1>{admin && page === "Overview" ? "Administrator dashboard" : page}</h1>
        <div aria-live="polite">
          {busy && <LoadingIndicator label="Working" inline />}
          {msg && <p className="success">{msg}</p>}
          {(err || list.error) && (
            <p className="notice" role="alert">
              {err || list.error?.message}
            </p>
          )}
        </div>
        <fieldset
          disabled={busy}
          style={{ border: 0, padding: 0, minWidth: 0 }}
        >
          {item ? (
            <>
              <button className="textbtn" onClick={() => setItem(null)}>
                Back to {page.toLowerCase()}
              </button>
              {page === "Users" ? (
                <section className="panel stack">
                  <h2>{item.full_name}</h2>
                  <Fields
                    data={{
                      email: item.email,
                      department: item.department,
                      employee_id: item.employee_id,
                      status: item.status,
                      requested_role: item.requested_role,
                    }}
                  />
                  <label>
                    Authorized role
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    >
                      {Object.entries(roles).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Decision reason
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <div className="toolbar">
                    {["APPROVED", "REJECTED", "SUSPENDED"].map((status) => (
                      <button
                        disabled={reason.length < 3}
                        className="button outline"
                        key={status}
                        onClick={() =>
                          act(async () => {
                            await api("/users/" + item.id, "PATCH", {
                              role,
                              status,
                              reason,
                            });
                            setItem(null);
                          }, "Account updated.")
                        }
                      >
                        {label(status)}
                      </button>
                    ))}
                  </div>
                </section>
              ) : page === "Trade blotter" ? (
                <section className="panel">
                  <h2>{item.reference}</h2>
                  <Fields
                    data={{
                      ...item.terms,
                      source: item.source,
                      version: item.version,
                      id: item.id,
                      confirmation_status: item.confirmation_status,
                    }}
                  />
                </section>
              ) : (
                <Workbench
                  key={item.id + "-" + item.revision + "-" + item.state}
                  c={item}
                  role={u.role}
                  refresh={async () => setItem(await api("/cases/" + item.id + "?compact=true"))}
                  act={act}
                />
              )}
            </>
          ) : (
            <>
              {list.isPending || loadingDetail ? (
                <LoadingIndicator label={loadingDetail ? "Loading case details" : "Loading " + page.toLowerCase()} />
              ) : page === "Policies" && items ? (
                <PolicyPanel key={items.active.version} active={items.active} changes={items.changes} admin={admin} act={act}/>
              ) : page === "Integrations" ? (
                <section className="panel">
                  <Table data={arr} cols={["service", "status"]} />
                </section>
              ) : page === "Learning" ? (
                <section className="panel stack">
                  <h2>Active model</h2>
                  <p>{items?.model}</p>
                  {items?.evaluation?.status && <>
                    <h2>Approved history evaluation</h2>
                    <p>{items.evaluation.approved_trades} distinct approved trades. {items.evaluation.status}.</p>
                    {items.evaluation.held_out_trades > 0 && <p>
                      On {items.evaluation.held_out_trades} held-out trades, the retrained model identified {items.evaluation.matching_correct} correctly and {items.evaluation.matching_wrong} incorrectly.
                      The baseline identified {items.evaluation.baseline_correct} correctly.
                      Extracted values agreed with reviewed terms on {items.evaluation.fields_agreeing} of {items.evaluation.reviewed_fields} fields.
                    </p>}
                  </>}
                  <h2>Approved counterparty mappings</h2>
                  <Table
                    data={items?.aliases || []}
                    cols={["alias", "canonical", "active"]}
                  />
                </section>
              ) : page === "Overview" || page === "Reports" ? (
                <>
                  <div className="metrics">
                    {Object.entries(items || {}).map(([k, v]) => (
                      <div key={k}>
                        {label(k)}
                        <strong>{String(v)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="panel">
                    <h2>
                      {page === "Reports" ? "Desk reports" : "Desk actions"}
                    </h2>
                    <div className="toolbar">
                      {(admin
                        ? ["Users", "Activity"]
                        : mgr
                          ? ["Approvals", "Matching workbench"]
                          : ["Trade blotter", "Confirmation inbox"]
                      ).map((p) => (
                        <button
                          className="button outline"
                          key={p}
                          onClick={() => go(p as Page)}
                        >
                          {p}
                        </button>
                      ))}
                      {page === "Reports" &&
                        ["csv", "pdf"].map((kind) => (
                          <button
                            className="button outline"
                            key={kind}
                            onClick={() =>
                              act(async () => {
                                const { data } = await auth().auth.getSession();
                                const res = await fetch(
                                  process.env.NEXT_PUBLIC_API_BASE_URL +
                                    "/reports/" +
                                    kind,
                                  {
                                    headers: {
                                      Authorization:
                                        "Bearer " + data.session?.access_token,
                                    },
                                  },
                                );
                                if (!res.ok) throw Error("Report unavailable.");
                                const url = URL.createObjectURL(
                                  await res.blob(),
                                );
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = "desk-report." + kind;
                                a.click();
                                setTimeout(
                                  () => URL.revokeObjectURL(url),
                                  1000,
                                );
                              }, "Report downloaded.")
                            }
                          >
                            Export {kind.toUpperCase()}
                          </button>
                        ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="toolbar">
                    <input
                      aria-label="Search records"
                      placeholder="Search records…"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setOffset(0);
                      }}
                    />
                    <button
                      title="Refresh records"
                      className="button outline"
                      onClick={() => list.refetch()}
                    >
                      <RefreshCw size={15} />
                    </button>
                  </div>
                  {page === "Trade blotter" && !mgr && (
                    <div className="panel">
                      <div className="toolbar">
                        <button
                          className="button blue"
                          onClick={() =>
                            act(
                              () => api("/trades/sync", "POST"),
                              "Trade source synchronized.",
                            )
                          }
                        >
                          Sync trade source
                        </button>
                        <label>
                          Import CSV or Excel
                          <input
                            type="file"
                            accept=".csv,.xlsx"
                            onChange={(e) => upload(e.target.files, true)}
                          />
                        </label>
                      </div>
                      <details>
                        <summary>Enter a demonstration trade</summary>
                        <div className="stack">
                          <TermsEditor value={entry} onChange={setEntry} />
                          <button
                            className="button outline"
                            onClick={() =>
                              act(
                                () => api("/trades", "POST", entry),
                                "Trade saved.",
                              )
                            }
                          >
                            Save trade
                          </button>
                        </div>
                      </details>
                    </div>
                  )}
                  {page === "Confirmation inbox" && !mgr && (
                    <section
                      className="panel stack"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        upload(e.dataTransfer.files);
                      }}
                    >
                      <label>
                        Upload confirmations or drop files here
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.png,.jpg,.jpeg,.eml,.msg,.mt,.swift,.xml,.xlsx,.csv,.txt,.json"
                          onChange={(e) => upload(e.target.files)}
                        />
                      </label>
                      <details>
                        <summary>Paste confirmation text</summary>
                        <label>
                          Source text
                          <textarea
                            value={paste}
                            onChange={(e) => setPaste(e.target.value)}
                          />
                        </label>
                        <button
                          disabled={!paste.trim()}
                          className="button outline"
                          onClick={() =>
                            upload([
                              new File([paste], "confirmation.txt", {
                                type: "text/plain",
                              }),
                            ])
                          }
                        >
                          Queue text
                        </button>
                      </details>
                      <div className="toolbar">
                        <span>Uploaded documents are processed automatically.</span>
                        <a
                          className="textbtn"
                          href="/samples/forward-confirmation.pdf"
                          download
                        >
                          Download sample PDF
                        </a>
                      </div>
                    </section>
                  )}
                  <section className="panel">
                    <Table
                      data={
                        page === "Trade blotter"
                          ? arr
                          : matches.map((r) => ({
                              ...r,
                              priority: r.priority ?? r.result?.risk.priority,
                              reference: r.terms?.reference ?? r.reference,
                            }))
                      }
                      cols={
                        page === "Users"
                          ? [
                              "full_name",
                              "requested_role",
                              "status",
                              "department",
                            ]
                          : page === "Trade blotter"
                            ? [
                                "reference",
                                "instrument",
                                "counterparty",
                                "confirmation_status",
                              ]
                            : page === "Activity"
                              ? ["event", "role", "created_at"]
                              : page === "Confirmation inbox"
                                ? [
                                    "name",
                                    "state",
                                    "provider",
                                    "attempts",
                                    "error",
                                  ]
                                : [
                                    "reference",
                                    "name",
                                    "outcome",
                                    "priority",
                                    "state",
                                  ]
                      }
                      prepare={page === "Matching workbench" || page === "Approvals" ? r => { void client.prefetchQuery(detailQuery(r)); } : undefined}
                      open={
                        [
                          "Users",
                          "Trade blotter",
                          "Matching workbench",
                          "Approvals",
                        ].includes(page)
                          ? pick
                          : undefined
                      }
                    />
                    {page === "Trade blotter" && (
                      <div className="toolbar">
                        <button
                          className="button outline"
                          disabled={offset === 0}
                          onClick={() => setOffset(Math.max(0, offset - 50))}
                        >
                          Previous
                        </button>
                        <button
                          className="button outline"
                          disabled={arr.length < 50}
                          onClick={() => setOffset(offset + 50)}
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </section>
                </>
              )}
            </>
          )}
        </fieldset>
      </main>
    </div>
  );
}
export default function Workspace() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Desk />
    </QueryClientProvider>
  );
}
