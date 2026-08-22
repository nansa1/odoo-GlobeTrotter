import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Input from "../../components/Input";
import Modal from "../../components/Modal";
import Badge from "../../components/Badge";
import Alert from "../../components/Alert";
import { listRoles, listPermissions, createRole, updateRole, deleteRole } from "../../api/roles";
import type { Permission, Role } from "../../types";
import { extractErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function RolesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("roles:manage");

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [editRole, setEditRole] = useState<Role | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [r, p] = await Promise.all([listRoles(), listPermissions()]);
      setRoles(r);
      setPermissions(p);
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't load roles"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onDelete = async (r: Role) => {
    if (!confirm(`Delete role "${r.name}"?`)) return;
    try {
      await deleteRole(r.id);
      load();
    } catch (err) {
      alert(extractErrorMessage(err, "Couldn't delete role"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Roles &amp; permissions</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Roles are just named bundles of permissions -- create as many as your app needs.
          </p>
        </div>
        {canManage && <Button onClick={() => setShowCreate(true)}>+ New role</Button>}
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading && <p className="text-sm text-ink-faint">Loading...</p>}
        {roles.map((r) => (
          <div key={r.id} className="rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display font-semibold text-ink">{r.name}</p>
                {r.description && <p className="text-xs text-ink-muted">{r.description}</p>}
              </div>
              {r.is_system && <Badge>Built-in</Badge>}
            </div>

            <div className="mt-3 flex flex-wrap gap-1">
              {r.permissions.map((p) => (
                <Badge key={p.id} tone="primary">
                  {p.code}
                </Badge>
              ))}
              {r.permissions.length === 0 && <span className="text-xs text-ink-faint">No permissions</span>}
            </div>

            {canManage && !r.is_system && (
              <div className="mt-4 flex gap-3 text-xs font-medium">
                <button className="text-primary hover:underline" onClick={() => setEditRole(r)}>
                  Edit
                </button>
                <button className="text-danger hover:underline" onClick={() => onDelete(r)}>
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {showCreate && (
        <RoleModal
          title="New role"
          permissions={permissions}
          onClose={() => setShowCreate(false)}
          onSave={async (data) => {
            await createRole(data);
            setShowCreate(false);
            load();
          }}
        />
      )}
      {editRole && (
        <RoleModal
          title={`Edit ${editRole.name}`}
          permissions={permissions}
          initial={editRole}
          onClose={() => setEditRole(null)}
          onSave={async (data) => {
            await updateRole(editRole.id, data);
            setEditRole(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function RoleModal({
  title,
  permissions,
  initial,
  onClose,
  onSave,
}: {
  title: string;
  permissions: Permission[];
  initial?: Role;
  onClose: () => void;
  onSave: (data: { name: string; description?: string; permission_codes: string[] }) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [codes, setCodes] = useState<string[]>(initial?.permissions.map((p) => p.code) ?? []);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggle = (code: string) => {
    setCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await onSave({ name: name.trim(), description: description.trim(), permission_codes: codes });
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't save role"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input label="Role name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        <Input label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />

        <div className="space-y-1.5">
          <p className="text-sm font-medium text-ink">Permissions</p>
          <div className="flex flex-wrap gap-2">
            {permissions.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => toggle(p.code)}
                title={p.description ?? undefined}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  codes.includes(p.code)
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-surface text-ink-muted hover:bg-bg"
                }`}
              >
                {p.code}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading} disabled={!name}>
            Save role
          </Button>
        </div>
      </div>
    </Modal>
  );
}
