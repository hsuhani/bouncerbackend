import morgan from "morgan";
import logger from "../utils/logger.js";

// Do not log request bodies, cookies, authorization headers, or query strings.
const requestLogger = morgan(":method :status :response-time ms", {
    stream: { write: message => logger.info(message.trim()) }
});
export default requestLogger;
