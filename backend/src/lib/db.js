import mongoose from "mongoose";
import { ENV } from "./env.js";

export async function connectDB() {
    if (!ENV.DB_URL) throw new Error("DB_URL is required");
    await mongoose.connect(ENV.DB_URL);
}
