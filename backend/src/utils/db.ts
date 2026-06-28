import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    console.log(process.env.MONGO_DB_URL as string)
    await mongoose.connect(process.env.MONGO_DB_URL as string);
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  }
};