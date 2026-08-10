import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";
import type { Role } from "../../api/types";

interface AuthState {
  user: string | null;
  role: Role | null;
}

const initialState: AuthState = {
  user: null,
  role: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login(state, action: PayloadAction<{ user: string; role: Role }>) {
      state.user = action.payload.user;
      state.role = action.payload.role;
    },
    logout(state) {
      state.user = null;
      state.role = null;
    },
  },
});

export const { login, logout } = authSlice.actions;

export const selectRole = (state: RootState): Role | null => state.auth.role;
export const selectIsAdmin = (state: RootState): boolean =>
  state.auth.role === "Admin";
export const selectCurrentUser = (state: RootState): string | null =>
  state.auth.user;

export default authSlice.reducer;
