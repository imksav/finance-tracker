import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { authMessage } from "../src/lib/authMessages.mjs";

test("signup recognizes duplicate emails without guessing the original provider", () => {
  for (const code of ["user_already_exists", "email_exists"]) {
    assert.match(authMessage("sign_up", { error: { code } }).text, /already exists/);
  }
  const hidden = { data: { user: { identities: [] }, session: null } };
  assert.match(authMessage("sign_up", hidden).text, /already exists.*Google/);
  const pending = { data: { user: { identities: [{ provider: "email" }] }, session: null } };
  assert.match(authMessage("sign_up", pending).text, /confirmation link/);
  assert.equal(authMessage("sign_up", { data: { session: {} } }), null);
  assert.match(authMessage("sign_in", { error: { code: "invalid_credentials" } }).text, /Google/);
});

test("a rejected refresh clears the expired session and leaves the user signed out", async t => {
  const storage = new Map([["session", JSON.stringify({
    access_token: "synthetic", refresh_token: "synthetic", expires_at: 1, user: { id: "sample" },
  })]]);
  const client = createClient("https://example.invalid", "synthetic", {
    auth: {
      storageKey: "session",
      storage: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key),
      },
    },
    global: {
      fetch: async () => Response.json({
        code: "refresh_token_not_found", message: "Invalid Refresh Token: Refresh Token Not Found",
      }, { status: 400 }),
    },
  });
  const events = [];
  const { data: { subscription } } = client.auth.onAuthStateChange(event => events.push(event));
  t.after(async () => {
    subscription.unsubscribe();
    await client.auth.stopAutoRefresh();
  });
  const { data } = await client.auth.getSession();
  assert.equal(data.session, null);
  assert.equal(storage.has("session"), false);
  assert.ok(events.includes("SIGNED_OUT"));
});
