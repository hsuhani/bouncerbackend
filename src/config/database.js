import mongoose from "mongoose";
import logger from "../utils/logger.js";

const connectDB = async () => {
    mongoose.set("strictQuery", true);
    await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE || 20),
        minPoolSize: Number(process.env.MONGO_MIN_POOL_SIZE || 2),
        autoIndex: process.env.NODE_ENV !== "production"
    });
    logger.info("MongoDB connected");
    return mongoose.connection;
};

export default connectDB;
