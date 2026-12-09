"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { PageContainer } from "@/components/PageContainer";
import { loginAdmin, resetAdminPassword } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset">("login");

  // Sign In state
  const [userIdOrEmail, setUserIdOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reset Password state
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [verifyMethod, setVerifyMethod] = useState<"current" | "recovery">(
    "current"
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await loginAdmin(userIdOrEmail, password);
      sessionStorage.setItem("matrimonial_admin_token", response.accessToken);
      sessionStorage.setItem("matrimonial_admin_user_id", response.userId);
      sessionStorage.setItem("matrimonial_admin_email", response.email);
      window.dispatchEvent(new Event("matrimonial-auth-changed"));
      router.push("/admin/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign in failed. Verify API, PostgreSQL, and admin credentials."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (newPassword !== confirmPassword) {
      setError("New Password and Confirm Password do not match.");
      return;
    }

    setResetting(true);
    try {
      const result = await resetAdminPassword({
        userIdOrEmail: resetIdentifier,
        currentPassword:
          verifyMethod === "current" ? currentPassword : undefined,
        recoveryKey: verifyMethod === "recovery" ? recoveryKey : undefined,
        newPassword,
      });

      setSuccessMessage(result.message);
      setCurrentPassword("");
      setRecoveryKey("");
      setNewPassword("");
      setConfirmPassword("");
      setUserIdOrEmail(resetIdentifier);
      setMode("login");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reset password."
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-md rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm sm:p-8">
        {/* Mode Switcher */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-[#fde68a] bg-[#fef9c3] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              mode === "login"
                ? "border border-[#facc15] bg-[#fef08a] text-[#1f2937] shadow-sm"
                : "text-[#4b5563] hover:text-[#1f2937]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("reset");
              setError(null);
              setSuccessMessage(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              mode === "reset"
                ? "border border-[#facc15] bg-[#fef08a] text-[#1f2937] shadow-sm"
                : "text-[#4b5563] hover:text-[#1f2937]"
            }`}
          >
            Reset Password
          </button>
        </div>

        {successMessage && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
          >
            {successMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
          >
            {error}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-user-id"
                className="block text-sm font-medium text-[#1f2937]"
              >
                User ID or Email
              </label>
              <input
                id="admin-user-id"
                type="text"
                required
                value={userIdOrEmail}
                onChange={(e) => setUserIdOrEmail(e.target.value)}
                placeholder="Enter User ID or admin@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#1f2937]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-2.5 text-sm font-semibold text-[#1f2937] transition hover:bg-[#fde047] disabled:opacity-60"
            >
              {submitting ? "Signing In..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reset-user-id"
                className="block text-sm font-medium text-[#1f2937]"
              >
                User ID or Email
              </label>
              <input
                id="reset-user-id"
                type="text"
                required
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                placeholder="Enter User ID or admin@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-[#1f2937]">
                Verify Using
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVerifyMethod("current")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    verifyMethod === "current"
                      ? "border-[#facc15] bg-[#fef9c3] text-[#1f2937]"
                      : "border-[#fde68a] bg-white text-[#4b5563]"
                  }`}
                >
                  Current Password
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyMethod("recovery")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    verifyMethod === "recovery"
                      ? "border-[#facc15] bg-[#fef9c3] text-[#1f2937]"
                      : "border-[#fde68a] bg-white text-[#4b5563]"
                  }`}
                >
                  Recovery Key
                </button>
              </div>
            </div>

            {verifyMethod === "current" ? (
              <div>
                <label
                  htmlFor="current-password"
                  className="block text-sm font-medium text-[#1f2937]"
                >
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="recovery-key"
                  className="block text-sm font-medium text-[#1f2937]"
                >
                  Recovery Key (from .env ADMIN_RECOVERY_KEY)
                </label>
                <input
                  id="recovery-key"
                  type="password"
                  required
                  value={recoveryKey}
                  onChange={(e) => setRecoveryKey(e.target.value)}
                  placeholder="Enter recovery key"
                  className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-[#1f2937]"
              >
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 10 chars (upper, lower, digit, symbol)"
                className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-[#1f2937]"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3.5 py-2.5 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={resetting}
              className="w-full rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-2.5 text-sm font-semibold text-[#1f2937] transition hover:bg-[#fde047] disabled:opacity-60"
            >
              {resetting ? "Resetting Password..." : "Reset Password"}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-[#fde68a] pt-4 text-center text-sm">
          <Link
            href="/admin/dashboard"
            className="font-semibold text-[#1f2937] underline decoration-[#facc15] underline-offset-4 hover:bg-[#fef9c3]"
          >
            Go to Admin Dashboard &rarr;
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}
