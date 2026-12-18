import React, { useState, useEffect, useRef } from "react";
import { CheckCircle, WarningCircle, CircleNotch, User, LockKey, IdentificationCard } from "@phosphor-icons/react";
import { API } from "../utils/theme";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import FormField, { inputBaseClass } from "../components/ui/FormField";

const TABS = [
  { id: "profile", label: "Profile", Icon: User },
  { id: "security", label: "Security", Icon: LockKey },
  { id: "account", label: "Account", Icon: IdentificationCard },
];

export default function ProfilePage({ setPage, setUser, showToast }) {
  const [profile, setProfile] = useState({ name: "", email: "", phone: "", address: "" });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [phoneErr, setPhoneErr] = useState("");
  const [activeTab, setActiveTab] = useState("profile");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwMsg, setPwMsg] = useState(null);
  const tabRefs = useRef([]);

  const fetchProfile = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setPage("auth");
      return;
    }
    setLoading(true);
    setLoadError(null);
    fetch(`${API}/api/user/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
          setPage("auth");
          throw new Error("Session expired");
        }
        if (!r.ok) throw new Error("Failed to load profile");
        return r.json();
      })
      .then((data) => {
        setProfile({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          address: data.address || "",
          createdAt: data.createdAt,
          orderCount: data._count?.orders || 0,
          role: data.role,
        });
      })
      .catch((err) => {
        if (err.message !== "Session expired") {
          setLoadError(err.message || "Unable to fetch profile");
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProfile();
  }, [setPage]);

  const handleSave = async () => {
    setMsg(null);
    setPhoneErr("");
    if (profile.phone.trim()) {
      const digits = profile.phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15 || /[a-zA-Z]/.test(profile.phone)) {
        setPhoneErr("Enter a valid numeric phone number (10–15 digits)");
        return;
      }
    }
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/user/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: profile.name, phone: profile.phone, address: profile.address }),
      });
      if (!res.ok) throw new Error("Failed to update profile");
      const updated = await res.json();
      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      const newUser = {
        ...storedUser,
        name: updated.name,
        phone: updated.phone || profile.phone,
        address: updated.address || profile.address,
      };
      localStorage.setItem("user", JSON.stringify(newUser));
      setUser(newUser);
      setMsg({ type: "success", text: "Profile updated successfully!" });
      showToast?.("Profile updated!", "success");
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    }
    setSaving(false);
  };

  const handlePasswordChange = async () => {
    setPwMsg(null);
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPwMsg({ type: "error", text: "New passwords don't match" });
      return;
    }
    if (passwords.newPassword.length < 8) {
      setPwMsg({ type: "error", text: "Password must be at least 8 characters" });
      return;
    }
    setPwSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/api/user/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setPwMsg({ type: "success", text: "Password changed successfully!" });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (e) {
      setPwMsg({ type: "error", text: e.message });
    } finally {
      setPwSaving(false);
    }
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TABS.length) % TABS.length;
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-3">
        <CircleNotch size={34} weight="bold" className="mx-auto animate-spin text-green-700" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">Loading profile...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<WarningCircle size={28} weight="duotone" className="text-red-600" aria-hidden="true" />}
          title="Could not load profile"
          description={loadError}
          actionLabel="Retry"
          onAction={fetchProfile}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-green-700 text-white font-heading text-2xl font-extrabold shadow-xs">
          {profile.name?.charAt(0)?.toUpperCase() || "U"}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-3xl font-bold text-slate-900">{profile.name}</h1>
            {profile.role === "ADMIN" && (
              <Badge tone="info" mono>
                ADMIN
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-600">{profile.email}</p>
        </div>
      </div>

      {/* WAI-ARIA Tabs */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="grid grid-cols-3 gap-1 sm:gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5"
      >
        {TABS.map(({ id, label, Icon }, idx) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`tabpanel-${id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setActiveTab(id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={[
                "inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-2 sm:px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors min-h-[44px]",
                active
                  ? "bg-emerald-50 text-green-800 border border-emerald-200"
                  : "text-slate-600 hover:bg-slate-50 border border-transparent",
              ].join(" ")}
            >
              <Icon size={16} weight={active ? "fill" : "regular"} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {activeTab === "profile" && (
        <div role="tabpanel" id="tabpanel-profile" aria-labelledby="tab-profile" className="space-y-5">
          {msg && (
            <div
              role="alert"
              className={[
                "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold",
                msg.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-700",
              ].join(" ")}
            >
              {msg.type === "success" ? (
                <CheckCircle size={18} weight="fill" aria-hidden="true" />
              ) : (
                <WarningCircle size={18} weight="fill" aria-hidden="true" />
              )}
              {msg.text}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Personal Information</h2>

            <FormField id="profile-name" label="Full Name">
              <input
                id="profile-name"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your full name"
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="profile-email" label="Email Address" hint="Primary account email cannot be changed">
              <input id="profile-email" value={profile.email} disabled className={inputBaseClass} />
            </FormField>

            <FormField id="profile-phone" label="Phone Number" error={phoneErr}>
              <input
                id="profile-phone"
                value={profile.phone}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, phone: e.target.value }));
                  if (phoneErr) setPhoneErr("");
                }}
                placeholder="+91 98765 43210"
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Delivery Address</h2>
            <FormField id="profile-address" label="Full Address">
              <textarea
                id="profile-address"
                rows={3}
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                placeholder="House/Flat No, Street, Landmark, City, State - PIN Code"
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <div className="flex justify-end">
            <Button variant="primary" size="lg" loading={saving} onClick={handleSave}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div role="tabpanel" id="tabpanel-security" aria-labelledby="tab-security" className="space-y-5">
          {pwMsg && (
            <div
              role="alert"
              className={[
                "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold",
                pwMsg.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-700",
              ].join(" ")}
            >
              {pwMsg.type === "success" ? (
                <CheckCircle size={18} weight="fill" aria-hidden="true" />
              ) : (
                <WarningCircle size={18} weight="fill" aria-hidden="true" />
              )}
              {pwMsg.text}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Change Password</h2>

            <FormField id="pw-current" label="Current Password">
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                placeholder="Enter current password"
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="pw-new" label="New Password">
              <input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Enter new password (min 8 chars)"
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="pw-confirm" label="Confirm New Password">
              <input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                placeholder="Re-enter new password"
                className={inputBaseClass}
              />
            </FormField>

            <Button variant="primary" size="md" loading={pwSaving} onClick={handlePasswordChange}>
              {pwSaving ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </div>
      )}

      {activeTab === "account" && (
        <div role="tabpanel" id="tabpanel-account" aria-labelledby="tab-account" className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Account Overview</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="font-heading text-2xl font-bold text-green-700 tabular-nums">
                  {profile.orderCount}
                </div>
                <div className="text-xs font-semibold text-slate-600 mt-1">Total Orders</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="font-heading text-2xl font-bold text-slate-900">
                  {profile.role === "ADMIN" ? "Admin" : "Patient"}
                </div>
                <div className="text-xs font-semibold text-slate-600 mt-1">Account Type</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="font-heading text-2xl font-bold text-slate-900">
                  {profile.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
                    : "-"}
                </div>
                <div className="text-xs font-semibold text-slate-600 mt-1">Member Since</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Quick Actions</h2>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => setPage("my-orders")}>
                View My Orders
              </Button>
              <Button variant="subtle" onClick={() => setPage("listing")}>
                Browse Medicines
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
