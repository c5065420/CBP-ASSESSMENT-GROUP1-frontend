import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";
import type { Role } from "../../api/types";

const SESSION_STORAGE_KEY = "coldline_auth_session";

interface AuthState {
  user: string | null;
  role: Role | null;
  /** DRF auth token, sent as `Authorization: Token <token>`. */
  token: string | null;
}

/** The whole session (not just the token) is persisted — AppShell redirects
 * to /login whenever `role` is null, so a hard refresh needs `user`/`role`
 * back immediately, not just a still-valid token. */
function loadPersistedSession(): AuthState {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return { user: null, role: null, token: null };
  try {
    return JSON.parse(raw) as AuthState;
  } catch {
    return { user: null, role: null, token: null };
  }
}

function persistSession(state: AuthState): void {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
}

const initialState: AuthState = loadPersistedSession();

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login(
      state,
      action: PayloadAction<{ user: string; role: Role; token: string }>,
    ) {
      state.user = action.payload.user;
      state.role = action.payload.role;
      state.token = action.payload.token;
      persistSession(state);
    },
    logout(state) {
      state.user = null;
      state.role = null;
      state.token = null;
      localStorage.removeItem(SESSION_STORAGE_KEY);
    },
    /** Updates just the role, e.g. after the mock Users page changes the
     * signed-in user's own role. Leaves the session token untouched. */
    setRole(state, action: PayloadAction<Role>) {
      state.role = action.payload;
      persistSession(state);
    },
  },
});

export const { login, logout, setRole } = authSlice.actions;

export const selectRole = (state: RootState): Role | null => state.auth.role;
export const selectIsAdmin = (state: RootState): boolean =>
  state.auth.role === "Admin";
export const selectCurrentUser = (state: RootState): string | null =>
  state.auth.user;
export const selectAuthToken = (state: RootState): string | null =>
  state.auth.token;

export default authSlice.reducer;
