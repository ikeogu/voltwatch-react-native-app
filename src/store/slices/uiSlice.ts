import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UIState {
  toastMessage: string | null;
  toastType: "success" | "error" | "info" | null;
}

const initialState: UIState = {
  toastMessage: null,
  toastType: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    showToast: (
      state,
      action: PayloadAction<{
        message: string;
        type?: "success" | "error" | "info";
      }>,
    ) => {
      state.toastMessage = action.payload.message;
      state.toastType = action.payload.type ?? "info";
    },
    clearToast: (state) => {
      state.toastMessage = null;
      state.toastType = null;
    },
  },
});

export const { showToast, clearToast } = uiSlice.actions;
export default uiSlice.reducer;
