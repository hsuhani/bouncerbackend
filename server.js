import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import app from "./src/app.js";
import connectDB from "./src/config/database.js";
import { validateEnv } from "./src/config/env.js";
import logger from "./src/utils/logger.js";

const PORT = Number(process.env.PORT );
let server;

const startServer = async () => {
    validateEnv();
    await connectDB();
    server = http.createServer(app);
    server.listen(PORT, () => logger.info("ShieldForce API listening", { port: PORT }));
};

const shutdown = signal => {
    logger.info("Shutdown signal received", { signal });
    if (!server) {
        mongoose.disconnect().finally(() => process.exit(0));
        return;
    }
    server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", error => {
    logger.error("Unhandled promise rejection", { message: error?.message });
    shutdown("unhandledRejection");
});
process.on("uncaughtException", error => {
    logger.error("Uncaught exception", { message: error.message });
    shutdown("uncaughtException");
});

startServer().catch(error => {
    logger.error("Server startup failed", { message: error.message });
    process.exit(1);
});
