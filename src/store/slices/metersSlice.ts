import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { metersApi } from "../../services/api";
import { Meter } from "../../types";

interface MetersState {
  list: Meter[];
  activeMeter: Meter | null;
  isLoading: boolean;
}

const initialState: MetersState = {
  list: [],
  activeMeter: null,
  isLoading: false,
};

export const fetchMeters = createAsyncThunk("meters/fetch", async () => {
  const res = await metersApi.list();
  return res.data.meters;
});

const metersSlice = createSlice({
  name: "meters",
  initialState,
  reducers: {
    setActiveMeter: (state, action: PayloadAction<Meter>) => {
      state.activeMeter = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchMeters.pending, (s) => {
      s.isLoading = true;
    });
    builder.addCase(fetchMeters.fulfilled, (s, a) => {
      s.isLoading = false;
      s.list = a.payload;
      s.activeMeter =
        a.payload.find((m: Meter) => m.is_primary) ?? a.payload[0] ?? null;
    });
    builder.addCase(fetchMeters.rejected, (s) => {
      s.isLoading = false;
    });
  },
});

export const { setActiveMeter } = metersSlice.actions;
export default metersSlice.reducer;
