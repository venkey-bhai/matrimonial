"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { Loading } from "@/components/Loading";
import { PageContainer } from "@/components/PageContainer";
import {
  changeAdminPassword,
  DEFAULT_APP_SETTINGS,
  fetchAppSettings,
  resetAdminPassword,
  updateAdminSettings,
  type AboutSectionItem,
  type AppSettings,
} from "@/lib/api";

const inputClass =
  "mt-1 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none";
const labelClass = "block text-xs font-semibold text-[#1f2937]";

export default function AdminSettingsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminUserId, setAdminUserId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  // About page content add / edit state
  const [newAboutTitle, setNewAboutTitle] = useState("");
  const [newAboutContent, setNewAboutContent] = useState("");
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editSectionTitle, setEditSectionTitle] = useState("");
  const [editSectionContent, setEditSectionContent] = useState("");

  // Reset / Change Password state (moved from Admin Dashboard)
  const [passwordMode, setPasswordMode] = useState<"change" | "reset">(
    "change"
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  useEffect(() => {
    const syncAuthAndSettings = async () => {
      const savedToken = sessionStorage.getItem("matrimonial_admin_token");
      const savedUserId =
        sessionStorage.getItem("matrimonial_admin_user_id") ?? "";
      setToken(savedToken);
      setAdminUserId(savedUserId);
      setResetIdentifier(savedUserId);

      try {
        const latest = await fetchAppSettings();
        setForm(latest);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load settings."
        );
      } finally {
        setLoading(false);
      }
    };

    void syncAuthAndSettings();

    const onAuthChange = () => {
      setToken(sessionStorage.getItem("matrimonial_admin_token"));
    };
    window.addEventListener("matrimonial-auth-changed", onAuthChange);
    return () =>
      window.removeEventListener("matrimonial-auth-changed", onAuthChange);
  }, []);

  async function persistSettings(
    nextForm: AppSettings,
    successText: string
  ) {
    if (!token) return;
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await updateAdminSettings(token, {
        matrimonialName: nextForm.matrimonialName,
        supportEmail: nextForm.supportEmail,
        contactPhone: nextForm.contactPhone,
        officeHours: nextForm.officeHours,
        addressLine1: nextForm.addressLine1,
        addressLine2: nextForm.addressLine2,
        city: nextForm.city,
        state: nextForm.state,
        postalCode: nextForm.postalCode,
        country: nextForm.country,
        supportNotice: nextForm.supportNotice,
        aboutSections: nextForm.aboutSections,
        enableDeleteButtons: nextForm.enableDeleteButtons,
      });
      setForm(updated);
      setSuccess(successText);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update settings."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleDeleteButtons(checked: boolean) {
    const nextForm: AppSettings = {
      ...form,
      enableDeleteButtons: checked,
    };
    setForm(nextForm);
    await persistSettings(
      nextForm,
      checked
        ? "All Delete buttons across the app are now ENABLED."
        : "All Delete buttons across the app are now DISABLED."
    );
  }

  async function handleSaveAddressAndContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await persistSettings(
      form,
      "Matrimonial address and contact details saved."
    );
  }

  async function handleAddAboutSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newAboutTitle.trim() || !newAboutContent.trim()) {
      setError("Both title and content are required to add an About section.");
      return;
    }

    const newItem: AboutSectionItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: newAboutTitle.trim(),
      content: newAboutContent.trim(),
    };

    const nextForm: AppSettings = {
      ...form,
      aboutSections: [...form.aboutSections, newItem],
    };

    await persistSettings(nextForm, `Added About section "${newItem.title}".`);
    setNewAboutTitle("");
    setNewAboutContent("");
  }

  function startEditingSection(section: AboutSectionItem) {
    setEditingSectionId(section.id);
    setEditSectionTitle(section.title);
    setEditSectionContent(section.content);
  }

  async function handleSaveEditedSection(sectionId: string) {
    if (!editSectionTitle.trim() || !editSectionContent.trim()) {
      setError("Title and content cannot be empty.");
      return;
    }

    const nextSections = form.aboutSections.map((section) =>
      section.id === sectionId
        ? {
            ...section,
            title: editSectionTitle.trim(),
            content: editSectionContent.trim(),
          }
        : section
    );

    await persistSettings(
      { ...form, aboutSections: nextSections },
      "About page section updated."
    );
    setEditingSectionId(null);
  }

  async function handleDeleteAboutSection(section: AboutSectionItem) {
    if (!form.enableDeleteButtons) return;
    const nextSections = form.aboutSections.filter((s) => s.id !== section.id);
    await persistSettings(
      { ...form, aboutSections: nextSections },
      `Deleted About section "${section.title}".`
    );
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setPasswordError(null);
    setPasswordMessage(null);

    if (newPassword !== confirmNewPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const res =
        passwordMode === "change"
          ? await changeAdminPassword(token, {
              currentPassword,
              newPassword,
            })
          : await resetAdminPassword({
              userIdOrEmail: resetIdentifier || adminUserId || "admin",
              recoveryKey,
              newPassword,
            });

      setPasswordMessage(res.message);
      setCurrentPassword("");
      setRecoveryKey("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <PageContainer>
      {loading ? (
        <Loading message="Loading settings..." />
      ) : !token ? (
        <div className="rounded-2xl border border-[#fde68a] bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#1f2937]">
            Administrator Settings
          </h1>
          <p className="mt-2 text-sm text-[#4b5563]">
            Sign in with your administrator credentials to manage address,
            contact details, About page content, delete controls, and password
            settings.
          </p>
          <Link
            href="/admin/login"
            className="mt-5 inline-block rounded-xl border border-[#facc15] bg-[#fef08a] px-6 py-2.5 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047]"
          >
            Go to Admin Login
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#1f2937]">Settings</h1>
              <p className="text-xs text-[#4b5563]">
                Manage global delete protection, matrimonial address &amp;
                contact details, About page content, and administrator password.
              </p>
            </div>
            <Link
              href="/admin/dashboard"
              className="rounded-xl border border-[#facc15] bg-[#fef9c3] px-4 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
            >
              Back to Admin Dashboard
            </Link>
          </div>

          {error && <ErrorDisplay title="Settings Error" message={error} />}

          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              {success}
            </div>
          )}

          {/* 1. Global Delete Buttons Control */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-[#1f2937]">
              Delete Button Control
            </h2>
            <p className="mt-1 text-xs text-[#4b5563]">
              Control whether Delete buttons across the entire application
              (Profiles, Admin Dashboard, and About content) are enabled or
              disabled.
            </p>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[#fde68a] bg-[#fef9c3]/60 p-4">
              <input
                type="checkbox"
                checked={form.enableDeleteButtons}
                disabled={saving}
                onChange={(e) =>
                  void handleToggleDeleteButtons(e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-[#facc15] accent-[#eab308]"
              />
              <div>
                <span className="block text-sm font-semibold text-[#1f2937]">
                  Enable all Delete buttons in this app
                </span>
                <span className="mt-0.5 block text-xs text-[#4b5563]">
                  {form.enableDeleteButtons
                    ? "Checked: Delete buttons are currently ENABLED."
                    : "Unchecked: All Delete buttons across the app are in DISABLED mode."}
                </span>
              </div>
            </label>
          </section>

          {/* 2. Matrimonial Address & Contact Details */}
          <form
            onSubmit={handleSaveAddressAndContact}
            className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-[#1f2937]">
              Matrimonial Address &amp; Contact Details
            </h2>
            <p className="mt-1 text-xs text-[#4b5563]">
              Changes saved here update the public Contact page immediately.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settingsName" className={labelClass}>
                  Matrimonial Name
                </label>
                <input
                  id="settingsName"
                  type="text"
                  required
                  value={form.matrimonialName}
                  onChange={(e) =>
                    setForm({ ...form, matrimonialName: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsEmail" className={labelClass}>
                  Support Email
                </label>
                <input
                  id="settingsEmail"
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) =>
                    setForm({ ...form, supportEmail: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsPhone" className={labelClass}>
                  Contact Phone
                </label>
                <input
                  id="settingsPhone"
                  type="text"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm({ ...form, contactPhone: e.target.value })
                  }
                  placeholder="+91 98765 43210"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsHours" className={labelClass}>
                  Office Hours
                </label>
                <input
                  id="settingsHours"
                  type="text"
                  value={form.officeHours}
                  onChange={(e) =>
                    setForm({ ...form, officeHours: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="settingsAddr1" className={labelClass}>
                  Address Line 1
                </label>
                <input
                  id="settingsAddr1"
                  type="text"
                  value={form.addressLine1}
                  onChange={(e) =>
                    setForm({ ...form, addressLine1: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="settingsAddr2" className={labelClass}>
                  Address Line 2 (Optional)
                </label>
                <input
                  id="settingsAddr2"
                  type="text"
                  value={form.addressLine2}
                  onChange={(e) =>
                    setForm({ ...form, addressLine2: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsCity" className={labelClass}>
                  City
                </label>
                <input
                  id="settingsCity"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsState" className={labelClass}>
                  State
                </label>
                <input
                  id="settingsState"
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsPostal" className={labelClass}>
                  Postal Code
                </label>
                <input
                  id="settingsPostal"
                  type="text"
                  value={form.postalCode}
                  onChange={(e) =>
                    setForm({ ...form, postalCode: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsCountry" className={labelClass}>
                  Country
                </label>
                <input
                  id="settingsCountry"
                  type="text"
                  value={form.country}
                  onChange={(e) =>
                    setForm({ ...form, country: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="settingsNotice" className={labelClass}>
                  Support Notice
                </label>
                <textarea
                  id="settingsNotice"
                  rows={2}
                  value={form.supportNotice}
                  onChange={(e) =>
                    setForm({ ...form, supportNotice: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-4 rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2.5 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Address & Contact Details"}
            </button>
          </form>

          {/* 3. About Page Content (Add, Edit & Delete) */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-[#1f2937]">
              About Page Content
            </h2>
            <p className="mt-1 text-xs text-[#4b5563]">
              Add, edit, or delete sections displayed on the public About page.
            </p>

            <div className="mt-4 space-y-3">
              {form.aboutSections.length === 0 ? (
                <p className="rounded-xl border border-[#fde68a] bg-[#fffdf2] p-4 text-xs text-[#4b5563]">
                  No About sections configured. Add one below.
                </p>
              ) : (
                form.aboutSections.map((section) => {
                  const isEditing = editingSectionId === section.id;
                  return (
                    <div
                      key={section.id}
                      className="rounded-xl border border-[#fde68a] bg-[#fffdf2] p-4"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div>
                            <label className={labelClass}>Section Title</label>
                            <input
                              type="text"
                              value={editSectionTitle}
                              onChange={(e) =>
                                setEditSectionTitle(e.target.value)
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Content</label>
                            <textarea
                              rows={3}
                              value={editSectionContent}
                              onChange={(e) =>
                                setEditSectionContent(e.target.value)
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                void handleSaveEditedSection(section.id)
                              }
                              className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3.5 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => setEditingSectionId(null)}
                              className="rounded-lg border border-[#fde68a] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4b5563] hover:bg-[#fef9c3]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-[#1f2937]">
                              {section.title}
                            </h3>
                            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#4b5563]">
                              {section.content}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditingSection(section)}
                              className="rounded-lg border border-[#facc15] bg-[#fef9c3] px-3 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={!form.enableDeleteButtons || saving}
                              title={
                                form.enableDeleteButtons
                                  ? `Delete ${section.title}`
                                  : "Delete buttons are disabled in Settings"
                              }
                              onClick={() =>
                                void handleDeleteAboutSection(section)
                              }
                              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleAddAboutSection}
              className="mt-5 rounded-xl border border-[#fde68a] bg-[#fef9c3]/40 p-4"
            >
              <h3 className="text-sm font-semibold text-[#1f2937]">
                Add About Content Section
              </h3>
              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="newAboutTitle" className={labelClass}>
                    Title
                  </label>
                  <input
                    id="newAboutTitle"
                    type="text"
                    required
                    value={newAboutTitle}
                    onChange={(e) => setNewAboutTitle(e.target.value)}
                    placeholder="e.g., Community Values"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="newAboutContent" className={labelClass}>
                    Content
                  </label>
                  <textarea
                    id="newAboutContent"
                    rows={3}
                    required
                    value={newAboutContent}
                    onChange={(e) => setNewAboutContent(e.target.value)}
                    placeholder="Enter content to display on the About page..."
                    className={inputClass}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="mt-3 rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
              >
                {saving ? "Adding..." : "Add Section"}
              </button>
            </form>
          </section>

          {/* 4. Reset & Change Administrator Password (moved from Admin Dashboard) */}
          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[#1f2937]">
                Reset &amp; Change Administrator Password
              </h2>
              <div className="inline-flex rounded-xl border border-[#fde68a] bg-[#fef9c3] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordMode("change");
                    setPasswordError(null);
                    setPasswordMessage(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    passwordMode === "change"
                      ? "border border-[#facc15] bg-[#fef08a] text-[#1f2937]"
                      : "text-[#4b5563] hover:text-[#1f2937]"
                  }`}
                >
                  Change Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordMode("reset");
                    setPasswordError(null);
                    setPasswordMessage(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    passwordMode === "reset"
                      ? "border border-[#facc15] bg-[#fef08a] text-[#1f2937]"
                      : "text-[#4b5563] hover:text-[#1f2937]"
                  }`}
                >
                  Reset with Recovery Key
                </button>
              </div>
            </div>

            {passwordError && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {passwordError}
              </p>
            )}

            {passwordMessage && (
              <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {passwordMessage}
              </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {passwordMode === "change" ? (
                <div>
                  <label htmlFor="settingsCurrentPass" className={labelClass}>
                    Current Password
                  </label>
                  <input
                    id="settingsCurrentPass"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className={inputClass}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="settingsResetId" className={labelClass}>
                      Admin User ID or Email
                    </label>
                    <input
                      id="settingsResetId"
                      type="text"
                      required
                      value={resetIdentifier}
                      onChange={(e) => setResetIdentifier(e.target.value)}
                      placeholder="admin or admin@gmail.com"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="settingsRecoveryKey" className={labelClass}>
                      Recovery Key
                    </label>
                    <input
                      id="settingsRecoveryKey"
                      type="password"
                      required
                      value={recoveryKey}
                      onChange={(e) => setRecoveryKey(e.target.value)}
                      placeholder="Enter ADMIN_RECOVERY_KEY"
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="settingsNewPass" className={labelClass}>
                  New Password
                </label>
                <input
                  id="settingsNewPass"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="10+ chars with upper/digit/symbol"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settingsConfirmPass" className={labelClass}>
                  Confirm New Password
                </label>
                <input
                  id="settingsConfirmPass"
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="mt-4 rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2.5 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
            >
              {changingPassword
                ? "Updating..."
                : passwordMode === "change"
                  ? "Update Password"
                  : "Reset Password"}
            </button>
          </form>
        </div>
      )}
    </PageContainer>
  );
}
