import { configureStore } from "@reduxjs/toolkit";
import creditReducer from "./creditSlice.js";

export const store = configureStore({
  reducer: {
    credit: creditReducer,
  },
});
