export function authMessage(view, { data, error }) {
  const duplicate = ["user_already_exists", "email_exists"].includes(error?.code) ||
    error?.message === "User already registered" ||
    (!error && !data?.session && data?.user?.identities?.length === 0);
  if (view === "sign_up" && duplicate) {
    return { severity: "info", text: "An account already exists for this email. Sign in with Google if you used it before, or sign in with your password." };
  }
  if (error?.code === "invalid_credentials") {
    return { severity: "error", text: "The email or password is incorrect. If you registered with Google, choose Sign in with Google. You can also reset your password." };
  }
  if (error?.code === "email_not_confirmed") {
    return { severity: "info", text: "Confirm your email using the link in your inbox, then sign in." };
  }
  if (error) return { severity: "error", text: error.message };
  if (view === "sign_up" && !data?.session) {
    return { severity: "info", text: "Check your inbox for a confirmation link. If you already have an account, sign in with your original method, including Google." };
  }
  return null;
}
