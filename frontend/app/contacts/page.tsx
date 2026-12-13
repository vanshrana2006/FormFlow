"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  FolderPlus,
  Loader2,
  Mail,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/components/common/ToastProvider";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { downloadAuthenticatedFile, extractErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/formatters";
import { platformService } from "@/services/platformService";
import type { Contact, ContactList } from "@/types/form";

export default function ContactsPage() {
  const { showToast } = useToast();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [lists, setLists] = useState<ContactList[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedListId, setSelectedListId] = useState<string>("");
  const [consentFilter, setConsentFilter] = useState<string>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [consent, setConsent] = useState(false);
  const [assignedLists, setAssignedLists] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [newListName, setNewListName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [cData, lData] = await Promise.all([
        platformService.listContacts({
          search: search.trim() || undefined,
          list_id: selectedListId || undefined,
          consent:
            consentFilter === "yes"
              ? true
              : consentFilter === "no"
              ? false
              : undefined,
        }),
        platformService.listContactLists(),
      ]);
      setContacts(cData);
      setLists(lData);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load contacts"), "error");
    } finally {
      setLoading(false);
    }
  }, [consentFilter, search, selectedListId, showToast]);

  useEffect(() => {
    const t = setTimeout(() => void loadData(), 150);
    return () => clearTimeout(t);
  }, [loadData]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const openCreateModal = () => {
    setEditing(null);
    setEmail("");
    setFirstName("");
    setLastName("");
    setPhone("");
    setCompany("");
    setConsent(false);
    setAssignedLists(selectedListId ? [selectedListId] : []);
    setModalOpen(true);
  };

  const openEditModal = (c: Contact) => {
    setEditing(c);
    setEmail(c.email);
    setFirstName(c.first_name || "");
    setLastName(c.last_name || "");
    setPhone(c.phone || "");
    setCompany(c.company || "");
    setConsent(c.marketing_consent);
    setAssignedLists(c.list_ids || []);
    setModalOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        email: email.trim(),
        first_name: firstName.trim() || null,
        last_name: lastName.trim() || null,
        phone: phone.trim() || null,
        company: company.trim() || null,
        marketing_consent: consent,
        list_ids: assignedLists,
      };
      if (editing) {
        await platformService.updateContact(editing.id, payload);
        showToast("Contact updated", "success");
      } else {
        await platformService.createContact(payload);
        showToast("Contact added", "success");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not save contact"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      await platformService.createContactList({ name: newListName.trim() });
      setNewListName("");
      showToast("Contact list created", "success");
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not create list"), "error");
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await platformService.importContactsCsv(file);
      showToast(
        `Imported ${res.imported} contact(s) (${res.skipped_duplicates} duplicate(s) skipped)`,
        "success"
      );
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "CSV import failed"), "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleDeleteContact = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await platformService.deleteContact(deleteTarget.id);
      setDeleteTarget(null);
      showToast("Contact deleted", "success");
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete contact"), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <WorkspaceShell
      title="Contacts"
      subtitle="Manage leads, segments, CSV imports, and submission opt-ins"
      badge={
        <span className="tabular-nums rounded-full bg-white/[0.07] px-2.5 py-0.5 text-xs font-medium text-[#CBD5E1]">
          {contacts.length}
        </span>
      }
      headerActions={
        <>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0D1020] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] shadow-2xs transition hover:bg-white/[0.06]">
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Import CSV</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleImportCsv}
              className="hidden"
            />
          </label>
          <a
            href={platformService.getContactsExportUrl()}
            download
            onClick={(e) => {
              e.preventDefault();
              void downloadAuthenticatedFile(
                platformService.getContactsExportUrl(),
                "formflow-contacts.csv"
              ).catch((err) =>
                showToast(
                  extractErrorMessage(err, "Could not export contacts"),
                  "error"
                )
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0D1020] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] shadow-2xs transition hover:bg-white/[0.06]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </a>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C3AED] px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:brightness-110"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add contact</span>
          </button>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Lists sub-panel */}
          <aside className="hidden w-60 shrink-0 flex-col border-r border-white/[0.1] bg-[#0D1020] p-4 lg:flex">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Contact Lists
            </h2>
            <div className="mt-3 flex-1 space-y-1 overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedListId("")}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                  selectedListId === ""
                    ? "bg-white/[0.08] text-[#F8FAFC]"
                    : "text-[#CBD5E1] hover:bg-[#080A16]"
                }`}
              >
                <span>All Contacts</span>
              </button>
              {lists.map((lst) => (
                <button
                  key={lst.id}
                  type="button"
                  onClick={() => setSelectedListId(lst.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                    selectedListId === lst.id
                      ? "bg-white/[0.08] text-[#F8FAFC]"
                      : "text-[#CBD5E1] hover:bg-[#080A16]"
                  }`}
                >
                  <span className="truncate">{lst.name}</span>
                  <span className="rounded-full bg-[#080A16] px-1.5 py-0.5 text-[10px]">
                    {lst.member_count}
                  </span>
                </button>
              ))}
            </div>

            <form
              onSubmit={handleCreateList}
              className="mt-4 flex gap-1.5 border-t border-white/[0.1] pt-3"
            >
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="New list name..."
                className="min-w-0 flex-1 rounded-lg border border-white/[0.1] px-2.5 py-1.5 text-xs outline-none focus:border-[#8B5CF6]"
              />
              <button
                type="submit"
                aria-label="Create contact list"
                className="rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-white hover:brightness-110"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </form>
          </aside>

          {/* Contacts Table */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search contacts..."
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <select
                value={consentFilter}
                onChange={(e) => setConsentFilter(e.target.value)}
                aria-label="Filter by consent"
                className="rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-xs font-medium"
              >
                <option value="all">All consent statuses</option>
                <option value="yes">Marketing opted in</option>
                <option value="no">No marketing consent</option>
              </select>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 py-12 text-sm text-[#CBD5E1]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading contacts...</span>
              </div>
            ) : contacts.length === 0 ? (
              <EmptyState
                icon={<Mail className="h-6 w-6" />}
                title="No contacts found"
                description="Add contacts manually, import a CSV, or collect respondent emails automatically from your forms."
                primaryAction={
                  <Button
                    onClick={openCreateModal}
                    icon={<Plus className="h-4 w-4" />}
                  >
                    Add first contact
                  </Button>
                }
              />
            ) : (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.1] bg-[#0A0D1C] text-xs font-semibold text-[#CBD5E1]">
                        <th className="px-4 py-3">Contact</th>
                        <th className="px-4 py-3">Company</th>
                        <th className="px-4 py-3">Consent</th>
                        <th className="px-4 py-3">Updated</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {contacts.map((c) => (
                        <tr
                          key={c.id}
                          onClick={() => openEditModal(c)}
                          className="cursor-pointer transition hover:bg-[#0A0D1C]"
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#F8FAFC]">
                              {[c.first_name, c.last_name]
                                .filter(Boolean)
                                .join(" ") || c.email}
                            </p>
                            <p className="text-xs text-[#94A3B8]">{c.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#CBD5E1]">
                            {c.company || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              tone={c.marketing_consent ? "success" : "neutral"}
                              dot
                            >
                              {c.marketing_consent ? "Opted in" : "Unconfirmed"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#94A3B8]">
                            {formatRelativeTime(c.updated_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(c);
                              }}
                              aria-label={`Delete ${c.email}`}
                              className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        </div>

      {/* Contact Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
          />
          <form
            onSubmit={handleSaveContact}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/[0.1] bg-[#0D1020] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                {editing ? "Edit contact" : "Add contact"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[#94A3B8] hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  First name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Last name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Company
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                />
              </div>
            </div>

            {lists.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Lists
                </label>
                <div className="flex flex-wrap gap-2">
                  {lists.map((lst) => {
                    const checked = assignedLists.includes(lst.id);
                    return (
                      <button
                        key={lst.id}
                        type="button"
                        onClick={() =>
                          setAssignedLists((prev) =>
                            checked
                              ? prev.filter((id) => id !== lst.id)
                              : [...prev, lst.id]
                          )
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                          checked
                            ? "border-[#191919] bg-[#7C3AED] text-white"
                            : "border-white/[0.1] bg-[#0D1020] text-[#CBD5E1]"
                        }`}
                      >
                        {lst.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#F8FAFC]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="h-4 w-4 accent-[#191919]"
              />
              <span>Marketing &amp; follow-up consent granted</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-white/[0.1] px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save contact"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete contact?"
        description={`Remove ${deleteTarget?.email ?? ""} from your workspace?`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDeleteContact}
        onCancel={() => setDeleteTarget(null)}
      />
    </WorkspaceShell>
  );
}
