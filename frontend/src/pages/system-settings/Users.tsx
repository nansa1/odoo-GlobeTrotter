import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Input from "../../components/Input";
import Modal from "../../components/Modal";
import Badge from "../../components/Badge";
import Alert from "../../components/Alert";
import { listUsers, createUser, updateUser, deleteUser, adminResetPassword } from "../../api/users";
import { listRoles } from "../../api/roles";
import type { Role, User } from "../../types";
import { extractErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function UsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const canManage = hasPermission("users:manage");

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [u, r] = await Promise.all([listUsers(), listRoles()]);
      setUsers(u);
      setRoles(r);
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't load users"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onDelete = async (u: User) => {
    if (!confirm(`Delete ${u.username}? This can't be undone.`)) return;
    try {
      await deleteUser(u.id);
      load();
    } catch (err) {
      alert(extractErrorMessage(err, "Couldn't delete user"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Users</h1>
          <p className="mt-1 text-sm text-ink-muted">Manage who can sign in and what they can do.</p>
        </div>
        {canManage && <Button onClick={() => setShowCreate(true)}>+ New user</Button>}
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-bg text-xs uppercase tracking-wide text-ink-faint">
              <th className="px-5 py-3 font-medium">User</th>
              <th className="px-5 py-3 font-medium">Roles</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {canManage && <th className="px-5 py-3 font-medium text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={4} className="px-5 py-6 text-center text-ink-faint">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-6 text-center text-ink-faint">
                  No users yet.
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  <p className="font-medium text-ink">{u.username}</p>
                  <p className="text-xs text-ink-faint">{u.email}</p>
                </td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <Badge key={r.id} tone="primary">
                        {r.name}
                      </Badge>
                    ))}
                    {u.roles.length === 0 && <span className="text-xs text-ink-faint">No roles</span>}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={u.is_active ? "success" : "danger"}>{u.is_active ? "Active" : "Disabled"}</Badge>
                    {u.must_reset_password && <Badge tone="neutral">Must reset password</Badge>}
                  </div>
                </td>
                {canManage && (
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-3 text-xs font-medium">
                      <button className="text-primary hover:underline" onClick={() => setEditUser(u)}>
                        Edit
                      </button>
                      <button className="text-ink-muted hover:underline" onClick={() => setResetUser(u)}>
                        Reset password
                      </button>
                      {u.id !== currentUser?.id && (
                        <button className="text-danger hover:underline" onClick={() => onDelete(u)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <CreateUserModal roles={roles} onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />
      )}
      {editUser && (
        <EditUserModal user={editUser} roles={roles} onClose={() => setEditUser(null)} onSaved={() => { setEditUser(null); load(); }} />
      )}
      {resetUser && (
        <ResetPasswordModal user={resetUser} onClose={() => setResetUser(null)} onDone={() => setResetUser(null)} />
      )}
    </div>
  );
}

function RoleCheckboxes({
  roles,
  selected,
  onChange,
}: {
  roles: Role[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const toggle = (id: number) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-ink">Roles</p>
      <div className="flex flex-wrap gap-2">
        {roles.map((r) => (
          <button
            type="button"
            key={r.id}
            onClick={() => toggle(r.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              selected.includes(r.id)
                ? "border-primary bg-primary-soft text-primary"
                : "border-border bg-surface text-ink-muted hover:bg-bg"
            }`}
          >
            {r.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function CreateUserModal({ roles, onClose, onCreated }: { roles: Role[]; onClose: () => void; onCreated: () => void }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleIds, setRoleIds] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await createUser({ username: username.trim(), email: email.trim(), password, role_ids: roleIds });
      onCreated();
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't create user"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="New user" onClose={onClose}>
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          label="Temporary password"
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
        />
        <p className="-mt-2 text-xs text-ink-faint">
          They'll be forced to set their own password the first time they sign in.
        </p>
        <RoleCheckboxes roles={roles} selected={roleIds} onChange={setRoleIds} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading} disabled={!username || !email || password.length < 8}>
            Create user
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function EditUserModal({
  user,
  roles,
  onClose,
  onSaved,
}: {
  user: User;
  roles: Role[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(user.email);
  const [isActive, setIsActive] = useState(user.is_active);
  const [roleIds, setRoleIds] = useState<number[]>(user.roles.map((r) => r.id));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await updateUser(user.id, { email: email.trim(), is_active: isActive, role_ids: roleIds });
      onSaved();
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't update user"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={`Edit ${user.username}`} onClose={onClose}>
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
          Account active
        </label>
        <RoleCheckboxes roles={roles} selected={roleIds} onChange={setRoleIds} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            Save changes
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await adminResetPassword(user.id, password);
      setDone(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't reset password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={`Reset password for ${user.username}`} onClose={onClose}>
      {done ? (
        <div className="space-y-4">
          <Alert variant="success">Password reset. They'll be asked to set a new one on next login.</Alert>
          <div className="flex justify-end">
            <Button onClick={onDone}>Done</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <Input
            label="New temporary password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} loading={loading} disabled={password.length < 8}>
              Reset password
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
