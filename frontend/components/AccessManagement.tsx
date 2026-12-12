"use client";
import { useState } from "react";
import { api, roles } from "../lib/api";
type Role = keyof typeof roles;
type Employee = {
  id: string;
  employee_id: string;
  full_name: string;
  corporate_email: string;
  employment_status: string;
  department: string;
  designation: string;
  eligible_roles: Role[];
  role: Role | null;
  status: string | null;
};
type Request = {
  id: string;
  employee: string;
  employee_id: string;
  full_name: string;
  maker: string;
  maker_number: string;
  checker_number: string | null;
  action: string;
  requested_role: Role;
  decision: string;
  reason: string;
  execution: string | null;
  error_code: string | null;
  expires_at: string;
  review_note: string | null;
};
type Data = {
  employees: Employee[];
  requests: Request[];
  exceptions: {
    id: string;
    employee_id: string;
    issue: string;
    updated_at: string;
  }[];
  quarantine: { employee_id: string; status_reason: string }[];
};
type Props = {
  data: Data;
  user: { id: string; employee_directory_id: string };
  act: (fn: () => Promise<unknown>, message: string) => Promise<void>;
};
const names: Record<string, string> = {
  provision: "Grant access",
  role_change: "Change role",
  reactivate: "Reactivate",
  sensitive_recovery: "Reset authenticator",
  suspend: "Suspend immediately",
};
export default function AccessManagement({ data, user, act }: Props) {
  const [selected, setSelected] = useState(""),
    [action, setAction] = useState("provision"),
    [role, setRole] = useState<Role | "">(""),
    [reason, setReason] = useState(""),
    [tab, setTab] = useState("Directory");
  const employee = data.employees.find((e) => e.id === selected);
  function actionsFor(e: Employee) {
    if (!e.role) return ["provision"];
    const actions: string[] = [];
    if (e.status === "APPROVED" || e.status === "PENDING_ACTIVATION")
      actions.push("suspend");
    if (e.employment_status !== "active") return actions;
    if (
      (e.status === "SUSPENDED" || e.status === "REVOKED") &&
      e.eligible_roles.includes(e.role)
    )
      actions.push("reactivate");
    if (e.status === "APPROVED" || e.status === "SUSPENDED") {
      if (e.eligible_roles.some((r) => r !== e.role))
        actions.push("role_change");
      if (e.eligible_roles.includes(e.role)) actions.push("sensitive_recovery");
    }
    return actions;
  }
  function choose(e: Employee, next: string) {
    setAction(next);
    setRole(
      next === "role_change"
        ? e.eligible_roles.find((r) => r !== e.role) || ""
        : e.role || e.eligible_roles[0] || "",
    );
    setReason("");
  }
  function select(e: Employee) {
    setSelected(e.id);
    choose(e, actionsFor(e)[0] || "");
  }
  function send(path: string, body: object, question: string) {
    if (!window.confirm(question)) return;
    void act(async () => {
      await api(path, "POST", body);
      setReason("");
    }, "Access decision recorded.");
  }
  const queue = data.requests.filter((r) =>
    tab === "My requests"
      ? r.maker === user.id
      : tab === "Pending approvals"
        ? r.decision === "pending" &&
          r.maker !== user.id &&
          r.employee !== user.employee_directory_id
        : true,
  );
  return (
    <section className="stack">
      <div className="toolbar">
        {[
          "Directory",
          "My requests",
          "Pending approvals",
          "Request history",
          "Exceptions",
        ].map((t) => (
          <button
            className="button outline"
            aria-pressed={tab === t}
            key={t}
            onClick={() => {
              setTab(t);
              setReason("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Exceptions" ? (
        <div className="panel stack">
          <h2>Access exceptions</h2>
          {!data.exceptions.length && !data.quarantine.length && (
            <p>No access exceptions.</p>
          )}
          <label>
            Retry reason
            <textarea
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          {data.exceptions.map((e) => (
            <article key={e.id}>
              <h3>{e.employee_id}</h3>
              <p>
                {e.issue.replaceAll("_", " ")} ·{" "}
                {new Date(e.updated_at).toLocaleString()}
              </p>
              {[
                "delivery_requires_review",
                "resend_requires_review",
                "factor_reset_unavailable",
              ].includes(e.issue) && (
                <button
                  className="button outline"
                  disabled={reason.trim().length < 5}
                  onClick={() =>
                    send(
                      "/iam/jobs/" + e.id + "/retry",
                      { reason },
                      "Retry this approved operation?",
                    )
                  }
                >
                  Retry operation
                </button>
              )}
            </article>
          ))}
          {data.quarantine.map((e, i) => (
            <p key={i}>
              {e.employee_id} · {e.status_reason}
            </p>
          ))}
        </div>
      ) : tab === "Directory" ? (
        <>
          <div className="panel stack">
            <label>
              Employee
              <select
                value={selected}
                onChange={(e) => {
                  const person = data.employees.find(
                    (p) => p.id === e.target.value,
                  );
                  if (person) select(person);
                  else setSelected("");
                }}
              >
                <option value="">Select an employee</option>
                {data.employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employee_id} · {e.full_name}
                  </option>
                ))}
              </select>
            </label>
            {!data.employees.length && <p>No employees match your search.</p>}
            {employee && (
              <>
                <p>
                  {employee.corporate_email} · {employee.department} ·{" "}
                  {employee.designation}
                </p>
                <p>
                  Employment {employee.employment_status} · Workspace{" "}
                  {employee.status || "No account"}
                </p>
                <p>
                  Current role{" "}
                  {employee.role ? roles[employee.role] : "Unassigned"} ·
                  Eligible for{" "}
                  {employee.eligible_roles.map((r) => roles[r]).join(", ") ||
                    "no application roles"}
                </p>
                {employee.id !== user.employee_directory_id &&
                  actionsFor(employee).length > 0 && (
                    <>
                      <label>
                        Action
                        <select
                          value={action}
                          onChange={(e) => choose(employee, e.target.value)}
                        >
                          {Object.entries(names)
                            .filter(([k]) => actionsFor(employee).includes(k))
                            .map(([k, v]) => (
                              <option value={k} key={k}>
                                {v}
                              </option>
                            ))}
                        </select>
                      </label>
                      {action !== "suspend" && (
                        <label>
                          Eligible role
                          <select
                            value={role}
                            onChange={(e) => setRole(e.target.value as Role)}
                          >
                            {employee.eligible_roles
                              .filter(
                                (r) =>
                                  action === "provision" ||
                                  (action === "role_change"
                                    ? r !== employee.role
                                    : r === employee.role),
                              )
                              .map((r) => (
                                <option key={r} value={r}>
                                  {roles[r]}
                                </option>
                              ))}
                          </select>
                        </label>
                      )}
                      <label>
                        Reason
                        <textarea
                          maxLength={500}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </label>
                      <button
                        className="button blue"
                        disabled={
                          reason.trim().length < 5 ||
                          (action !== "suspend" &&
                            (!role || employee.employment_status !== "active"))
                        }
                        onClick={() =>
                          send(
                            action === "suspend"
                              ? "/iam/employees/" + employee.id + "/suspend"
                              : "/iam/requests",
                            action === "suspend"
                              ? { reason }
                              : { employee: employee.id, action, role, reason },
                            names[action] +
                              " for " +
                              employee.employee_id +
                              "?",
                          )
                        }
                      >
                        {action === "suspend"
                          ? "Suspend access"
                          : "Submit for independent approval"}
                      </button>
                      {employee.status === "PENDING_ACTIVATION" && (
                        <button
                          className="button outline"
                          disabled={reason.trim().length < 5}
                          onClick={() =>
                            send(
                              "/iam/employees/" + employee.id + "/resend",
                              { reason },
                              "Send a replacement invitation?",
                            )
                          }
                        >
                          Resend invitation
                        </button>
                      )}
                    </>
                  )}
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <label>
            Review reason
            <textarea
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          {!queue.length && <p>No requests in this view.</p>}
          {queue.map((r) => (
            <article className="panel stack" key={r.id}>
              <h3>
                {names[r.action]} · {r.employee_id} · {r.full_name}
              </h3>
              <p>
                {roles[r.requested_role]} · Requested by {r.maker_number}
                {r.checker_number &&
                  " · Reviewed by " + r.checker_number} · {r.decision}
                {r.execution && " · " + r.execution}
              </p>
              <p>{r.reason}</p>
              <p>Expires {new Date(r.expires_at).toLocaleString()}</p>
              {r.review_note && <p>{r.review_note}</p>}
              {r.error_code && (
                <p className="notice">{r.error_code.replaceAll("_", " ")}</p>
              )}
              {tab === "Pending approvals" && (
                <div className="toolbar">
                  {[true, false].map((accept) => (
                    <button
                      key={String(accept)}
                      className="button outline"
                      disabled={reason.trim().length < 5}
                      onClick={() =>
                        send(
                          "/iam/requests/" + r.id + "/review",
                          { accept, reason },
                          (accept ? "Approve" : "Reject") +
                            " this request for " +
                            r.employee_id +
                            "?",
                        )
                      }
                    >
                      {accept ? "Approve" : "Reject"}
                    </button>
                  ))}
                </div>
              )}
              {tab === "My requests" && r.decision === "pending" && (
                <button
                  className="button outline"
                  disabled={reason.trim().length < 5}
                  onClick={() =>
                    send(
                      "/iam/requests/" + r.id + "/cancel",
                      { reason },
                      "Cancel this request?",
                    )
                  }
                >
                  Cancel request
                </button>
              )}
            </article>
          ))}
        </>
      )}
    </section>
  );
}
