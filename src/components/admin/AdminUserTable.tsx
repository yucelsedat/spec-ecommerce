"use client";

import { useState } from "react";
import type { AdminUserDTO } from "@/services/user.service";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/context/ToastContext";

interface AdminUserTableProps {
  users: AdminUserDTO[];
  currentUserId: string;
}

export function AdminUserTable({ users: initialUsers, currentUserId }: AdminUserTableProps) {
  const [users, setUsers] = useState(initialUsers);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const { showToast } = useToast();

  async function handleRoleToggle(user: AdminUserDTO) {
    const newRole = user.role === "ADMIN" ? "CUSTOMER" : "ADMIN";
    setLoadingId(user.id);

    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });

    setLoadingId(null);

    if (!res.ok) {
      showToast({ message: "Failed to update user role.", variant: "error" });
      return;
    }

    const updated: AdminUserDTO = await res.json();
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast({ message: "User role updated!", variant: "success" });
  }

  if (users.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 py-16 text-center text-neutral-500">
        <p>No users found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-neutral-200">
        <thead className="bg-neutral-50">
          <tr>
            {["Email", "Role", "Orders", "Joined", "Actions"].map((h) => (
              <th
                key={h}
                className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-neutral-500"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 bg-white">
          {users.map((user) => {
            const isSelf = user.id === currentUserId;
            return (
              <tr key={user.id} className="hover:bg-neutral-50">
                <td className="px-6 py-4 text-sm text-neutral-900">{user.email}</td>
                <td className="px-6 py-4">
                  <Badge
                    label={user.role}
                    variant={user.role === "ADMIN" ? "success" : "neutral"}
                  />
                </td>
                <td className="px-6 py-4 text-sm text-neutral-700">{user.orderCount}</td>
                <td className="px-6 py-4 text-sm text-neutral-500">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                  {isSelf ? (
                    <span className="text-xs text-neutral-400" title="Cannot change own role">
                      —
                    </span>
                  ) : (
                    <Button
                      onClick={() => handleRoleToggle(user)}
                      disabled={loadingId === user.id}
                    >
                      {loadingId === user.id
                        ? "Saving…"
                        : user.role === "ADMIN"
                        ? "Remove Admin"
                        : "Make Admin"}
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
