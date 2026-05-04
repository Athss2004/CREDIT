import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/micro_credit";

const app = createApp();

app.listen(PORT, () => {
  console.log(`Micro-credit API listening on http://localhost:${PORT}`);
});

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.warn("MongoDB connection failed — evaluate/EMI still work; save/portfolio need a running DB.");
    console.warn(err.message);
  });
