import winston from "winston";

// Log to stdout so Render/containers can collect logs without local disk state.
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: "shieldforce-api" },
    transports: [new winston.transports.Console()]
});

export default logger;
