// src/store/slices/authSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { authApi, tokenStorage } from "../../services/api";
import { User } from "../../types";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,
};

// ── Thunks ────────────────────────────────────────────────────────────────

export const loginUser = createAsyncThunk(
  "auth/login",
  async (
    credentials: { login: string; password: string },
    { rejectWithValue },
  ) => {
    try {
      const res = await authApi.login(credentials);
      const token = res.data?.token;

      if (!token) {
        throw new Error("Token not found in response");
      }

      await tokenStorage.save(token);

      return res.data;
    } catch (err: any) {
      console.log("FULL ERROR:", err.message);
      console.log("LOGIN ERROR:", JSON.stringify(err.response?.data));
      console.log("LOGIN STATUS:", err.response?.status);

      return rejectWithValue(err.response?.data?.message ?? "Login failed");
    }
  },
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (
    data: {
      name: string;
      email: string;
      phone: string;
      password: string;
      password_confirmation: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const res = await authApi.register(data);
      await tokenStorage.save(res.data.token);
      return res.data;
    } catch (err: any) {
      const errors = err.response?.data?.errors;
      const first = errors ? (Object.values(errors)[0] as string[]) : null;
      return rejectWithValue(
        first?.[0] ?? err.response?.data?.message ?? "Registration failed",
      );
    }
  },
);

export const loadCurrentUser = createAsyncThunk(
  "auth/me",
  async (_, { rejectWithValue }) => {
    try {
      const token = await tokenStorage.get();
      if (!token) return rejectWithValue("No token");
      const res = await authApi.me();
      return { user: res.data.user, token };
    } catch {
      await tokenStorage.clear();
      return rejectWithValue("Session expired");
    }
  },
);

export const logoutUser = createAsyncThunk("auth/logout", async () => {
  try {
    await authApi.logout();
  } catch {}
  await tokenStorage.clear();
});

export const updateFcmToken = createAsyncThunk(
  "auth/updateFcm",
  async (fcm_token: string) => {
    const res = await authApi.updateProfile({ fcm_token });
    return res.data.user;
  },
);

// ── Slice ─────────────────────────────────────────────────────────────────

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder.addCase(loginUser.pending, (s) => {
      s.isLoading = true;
      s.error = null;
    });
    builder.addCase(loginUser.fulfilled, (s, a) => {
      s.isLoading = false;
      s.isAuthenticated = true;
      s.user = a.payload.user;
      s.token = a.payload.token;
    });
    builder.addCase(loginUser.rejected, (s, a) => {
      s.isLoading = false;
      s.error = a.payload as string;
    });

    // Register
    builder.addCase(registerUser.pending, (s) => {
      s.isLoading = true;
      s.error = null;
    });
    builder.addCase(registerUser.fulfilled, (s, a) => {
      s.isLoading = false;
      s.isAuthenticated = true;
      s.user = a.payload.user;
      s.token = a.payload.token;
    });
    builder.addCase(registerUser.rejected, (s, a) => {
      s.isLoading = false;
      s.error = a.payload as string;
    });

    // Load current user
    builder.addCase(loadCurrentUser.fulfilled, (s, a) => {
      s.user = a.payload.user;
      s.token = a.payload.token;
      s.isAuthenticated = true;
    });
    builder.addCase(loadCurrentUser.rejected, (s) => {
      s.isAuthenticated = false;
      s.user = null;
      s.token = null;
    });

    // Logout
    builder.addCase(logoutUser.fulfilled, (s) => {
      s.user = null;
      s.token = null;
      s.isAuthenticated = false;
    });

    // FCM
    builder.addCase(updateFcmToken.fulfilled, (s, a) => {
      s.user = a.payload;
    });
  },
});

export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
