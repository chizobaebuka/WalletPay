import 'reflect-metadata';
import http from 'http';
import app from './app';
import config from './config/env';
import typeorm from './config/database'; // This triggers connection logic
import { LoggerService } from './services/logger';
import { WebSocketService } from './services/websocket/websocket.service';
import { startWorkers } from './jobs/workers';

const PORT = config.port;

const server = http.createServer(app);

// Initialize WebSockets
WebSocketService.init(server);

// Start Background Workers
startWorkers();

server.listen(PORT, () => {
    LoggerService.info(`Server is running on port ${PORT}`);
});

process.on('unhandledRejection', (reason, promise) => {
    LoggerService.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    LoggerService.error('Uncaught Exception:', error);
    process.exit(1);
});
