import React, { useState, useEffect } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { EnvelopeSimple, CheckCircle, WarningCircle, Eye, EyeSlash } from "@phosphor-icons/react";
import { API } from "../utils/theme";
import Button from "../components/ui/Button";
import FormField, { inputBaseClass } from "../components/ui/FormField";

export default function AuthPage({ setPage, setUser }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [showOTP, setShowOTP] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpMsg, setOtpMsg] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const completeAuth = (data) => {
    const userData = {
      ...data.user,
      phone: data.user?.phone || "",
      address: data.user?.address || "",
      token: data.token,
      isAdmin: data.user.role === "ADMIN",
    };
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    setPage(userData.isAdmin ? "admin" : "home");
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/google-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: credentialResponse.credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Google login failed");
      completeAuth(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/signup";
      const payload = isLogin ? { email, password } : { name, email, password };

      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.needsVerification) {
        setVerifyEmail(data.email || email);
        setShowOTP(true);
        setResendTimer(60);
        setLoading(false);
        return;
      }

      if (!res.ok) throw new Error(data.error || "Authentication failed");
      completeAuth(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleVerifyOTP = async () => {
    setOtpMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyEmail, code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      completeAuth(data);
    } catch (err) {
      setOtpMsg(err.message);
    }
    setLoading(false);
  };

  const handleResend = async () => {
    setOtpMsg("");
    try {
      const res = await fetch(`${API}/api/auth/resend-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resend");
      setOtpMsg("SUCCESS: New verification code sent to your email");
      setResendTimer(60);
      setOtpCode("");
    } catch (err) {
      setOtpMsg(err.message);
    }
  };

  if (showOTP) {
    const isOtpSuccess = otpMsg.startsWith("SUCCESS:");
    const displayOtpMsg = isOtpSuccess ? otpMsg.replace("SUCCESS: ", "") : otpMsg;

    return (
      <div className="min-h-[calc(100vh-65px)] flex items-center justify-center px-4 py-10 bg-slate-50">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-5">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-green-700">
              <EnvelopeSimple size={28} weight="duotone" aria-hidden="true" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-slate-900">Verify Your Email</h1>
            <p className="text-sm text-slate-600">Enter the 6-digit verification code sent to</p>
            <p className="font-mono text-sm font-bold text-sky-700 break-all">{verifyEmail}</p>
          </div>

          {displayOtpMsg && (
            <div
              role="alert"
              className={[
                "flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold",
                isOtpSuccess
                  ? "border-emerald-200 bg-emerald-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-700",
              ].join(" ")}
            >
              {isOtpSuccess ? (
                <CheckCircle size={16} weight="fill" className="shrink-0" aria-hidden="true" />
              ) : (
                <WarningCircle size={16} weight="fill" className="shrink-0" aria-hidden="true" />
              )}
              <span>{displayOtpMsg}</span>
            </div>
          )}

          <FormField id="otp-input" label="Verification Code">
            <input
              id="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              autoFocus
              className={`${inputBaseClass} text-center font-mono text-2xl font-bold tracking-[0.45em]`}
            />
          </FormField>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            disabled={otpCode.length !== 6}
            onClick={handleVerifyOTP}
          >
            {loading ? "Verifying..." : "Verify & Continue"}
          </Button>

          <div className="text-center text-sm space-y-2 pt-1">
            <div>
              {resendTimer > 0 ? (
                <span className="text-slate-600">
                  Resend code in <strong className="font-mono text-slate-900">{resendTimer}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  className="font-semibold text-sky-700 hover:text-sky-900"
                >
                  Resend Code
                </button>
              )}
            </div>
            <div>
              <span className="text-slate-600">Wrong email? </span>
              <button
                type="button"
                onClick={() => {
                  setShowOTP(false);
                  setOtpCode("");
                  setOtpMsg("");
                }}
                className="font-semibold text-green-700 hover:text-green-900"
              >
                Go back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-65px)] flex items-center justify-center px-4 py-10 bg-slate-50">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            {isLogin ? "Sign In to MediStore" : "Create Your Account"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isLogin
              ? "Access your prescriptions, orders, and saved formulations"
              : "Register for verified medicine delivery and prescription tracking"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <WarningCircle size={16} weight="fill" className="shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {!isLogin && (
            <FormField id="auth-name" label="Full Name" required>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                placeholder="Ananya Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className={inputBaseClass}
              />
            </FormField>
          )}

          <FormField id="auth-email" label="Email Address" required>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            id="auth-password"
            label="Password"
            required
            hint={
              !isLogin
                ? "Minimum 8 characters"
                : "Trouble signing in? Sign in with Google below or email support@medistore.in."
            }
          >
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={`${inputBaseClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100"
              >
                {showPassword ? (
                  <EyeSlash size={17} weight="regular" aria-hidden="true" />
                ) : (
                  <Eye size={17} weight="regular" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
          </Button>
        </form>

        <div className="relative flex items-center">
          <div className="flex-1 border-t border-slate-200" />
          <span className="px-3 font-mono text-[11px] font-bold text-slate-500">OR</span>
          <div className="flex-1 border-t border-slate-200" />
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              setError("Google Login Failed");
            }}
            useOneTap
            shape="rectangular"
            theme="outline"
            text={isLogin ? "signin_with" : "signup_with"}
          />
        </div>

        <div className="text-center text-sm text-slate-600">
          {isLogin ? "New to MediStore? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
            className="font-semibold text-green-700 hover:text-green-900"
          >
            {isLogin ? "Create an account" : "Sign in here"}
          </button>
        </div>
      </div>
    </div>
  );
}
