import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { dashboardApi } from "../../services/api";
import { DashboardData } from "../../types";

interface DashboardState {
  data: DashboardData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  lastFetched: number | null;
  error: string | null;
}

const initialState: DashboardState = {
  data: null,
  isLoading: false,
  isRefreshing: false,
  lastFetched: null,
  error: null,
};

export const fetchDashboard = createAsyncThunk(
  "dashboard",
  async (_, { rejectWithValue }) => {
   try {
     console.log("[Dashboard] Fetching dashboard...");
     const res = await dashboardApi.get();
     return res.data?.data ?? res.data;
   } catch (err: any) {
     console.log("[Dashboard] ERROR status:", err.response?.status);
     console.log("[Dashboard] ERROR data:", JSON.stringify(err.response?.data));
     console.log("[Dashboard] ERROR message:", err.message);
     return rejectWithValue(
       err.response?.data?.message ?? "Failed to load dashboard",
     );
   }
  },
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setRefreshing: (state, action: PayloadAction<boolean>) => {
      state.isRefreshing = action.payload;
    },
    updateUnits: (
      state,
      action: PayloadAction<{ units: number; days_remaining: number }>,
    ) => {
      if (state.data) {
        state.data.units.current = action.payload.units;
        state.data.units.days_remaining = action.payload.days_remaining;
      }
    },
    decrementUnreadCount: (state) => {
      if (state.data) {
        state.data.unread_alert_count = Math.max(
          0,
          state.data.unread_alert_count - 1,
        );
      }
    },
    clearUnreadCount: (state) => {
      if (state.data) {
        state.data.unread_alert_count = 0;
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchDashboard.pending, (s) => {
      s.isLoading = !s.data;
      s.error = null;
    });
    builder.addCase(fetchDashboard.fulfilled, (s, a) => {
      s.isLoading = false;
      s.isRefreshing = false;
      s.data = a.payload;
      s.lastFetched = Date.now();
    });
    builder.addCase(fetchDashboard.rejected, (s, a) => {
      s.isLoading = false;
      s.isRefreshing = false;
      s.error = a.payload as string;
    });
  },
});

export const {
  setRefreshing,
  updateUnits,
  decrementUnreadCount,
  clearUnreadCount,
} = dashboardSlice.actions;
export default dashboardSlice.reducer;
