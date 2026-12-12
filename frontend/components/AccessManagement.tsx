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
  access_status: string;
  access_granted_at: string | null;
  activated_at: string | null;
  invitation_accepted_at: string | null;
  last_sign_in_at: string | null;
  mfa_enrolled: boolean;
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
type Filters = {
  department: string;
  designation: string;
  employment: string;
  access: string;
};
type Data = {
  employees: Employee[];
  facets: { departments: string[]; designations: string[] };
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
  filters: Filters;
  onFilter: (key: keyof Filters, value: string) => void;
  act: (fn: () => Promise<unknown>, message: string) => Promise<void>;
};
const tabs = [
  "Employee Directory",
  "Application Users",
  "My Requests",
  "Pending Approvals",
  "Request History",
  "Exceptions",
];
const accessStates = [
  "APPROVED",
  "PENDING_ACTIVATION",
  "SUSPENDED",
  "REVOKED",
  "QUARANTINED",
  "NOT_PROVISIONED",
];
function when(value: string | null) {
  return value ? new Date(value).toLocaleString() : "—";
}
const names: Record<string, string> = {
  provision: "Provision access",
  role_change: "Change role",
  reactivate: "Reactivate",
  sensitive_recovery: "Reset authenticator",
  suspend: "Suspend immediately",
};
export default function AccessManagement({
  data,
  user,
  filters,
  onFilter,
  act,
}: Props) {
  const [selected, setSelected] = useState(""),
    [action, setAction] = useState("provision"),
    [role, setRole] = useState<Role | "">(""),
    [reason, setReason] = useState(""),
    [tab, setTab] = useState("Employee Directory");
  const employee = data.employees.find((e) => e.id === selected);
  const accounts = data.employees.filter(
    (e) => e.access_status !== "NOT_PROVISIONED",
  );
  function actionsFor(e: Employee) {
    if (!e.status) return ["provision"];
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
    tab === "My Requests"
      ? r.maker === user.id
      : tab === "Pending Approvals"
        ? r.decision === "pending" &&
          r.maker !== user.id &&
          r.employee !== user.employee_directory_id
        : true,
  );
  return (
    <section className="stack">
      <div className="toolbar">
        {tabs.map((t) => (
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
      ) : tab === "Application Users" ? (
        <div className="panel stack">
          <h2>Application users</h2>
          <p>
            Provisioned identities in this workspace. Access state, authenticator
            enrollment and sign-in activity are recorded per employee.
          </p>
          {!accounts.length ? (
            <p>No application users match the current filters.</p>
          ) : (
            <div className="wrap">
              <table className="datatable">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Name</th>
                    <th>Corporate email</th>
                    <th>Role</th>
                    <th>Access</th>
                    <th>MFA</th>
                    <th>Access granted</th>
                    <th>Last sign-in</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((e) => (
                    <tr key={e.id}>
                      <td>{e.employee_id}</td>
                      <td>{e.full_name}</td>
                      <td>{e.corporate_email}</td>
                      <td>{e.role ? roles[e.role] : "Unassigned"}</td>
                      <td>{e.access_status.replaceAll("_", " ")}</td>
                      <td>{e.mfa_enrolled ? "Enrolled" : "Not enrolled"}</td>
                      <td>{when(e.access_granted_at)}</td>
                      <td>{when(e.last_sign_in_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === "Employee Directory" ? (
        <>
          <div className="toolbar" style={{ alignItems: "end" }}>
            <label>
              Department
              <select
                value={filters.department}
                onChange={(e) => onFilter("department", e.target.value)}
              >
                <option value="">All departments</option>
                {data.facets.departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Designation
              <select
                value={filters.designation}
                onChange={(e) => onFilter("designation", e.target.value)}
              >
                <option value="">All designations</option>
                {data.facets.designations.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Employment
              <select
                value={filters.employment}
                onChange={(e) => onFilter("employment", e.target.value)}
              >
                <option value="">All employment states</option>
                <option value="active">Active</option>
                <option value="on_leave">On leave</option>
                <option value="terminated">Terminated</option>
              </select>
            </label>
            <label>
              Access
              <select
                value={filters.access}
                onChange={(e) => onFilter("access", e.target.value)}
              >
                <option value="">All access states</option>
                {accessStates.map((s) => (
                  <option key={s} value={s}>
                    {s.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
          </div>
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
                  {employee.status || "No account"} · MFA{" "}
                  {employee.status
                    ? employee.mfa_enrolled
                      ? "enrolled"
                      : "not enrolled"
                    : "not applicable"}
                </p>
                <p>
                  Access granted {when(employee.access_granted_at)} · Last
                  sign-in {when(employee.last_sign_in_at)}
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
              {tab === "Pending Approvals" && (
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
              {tab === "My Requests" && r.decision === "pending" && (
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
