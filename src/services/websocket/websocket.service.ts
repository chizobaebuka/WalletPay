import { Server } from 'socket.io';
import { LoggerService } from '../logger';

export class WebSocketService {
    private static io: Server;

    static init(server: any) {
        this.io = new Server(server, {
            cors: {
                origin: '*',
            },
        });

        this.io.on('connection', (socket) => {
            LoggerService.debug(`User connected: ${socket.id}`);

            socket.on('join-room', (userId: string) => {
                socket.join(userId);
                LoggerService.debug(`User ${userId} joined room`);
            });

            socket.on('disconnect', () => {
                LoggerService.debug(`User disconnected: ${socket.id}`);
            });
        });

        return this.io;
    }

    static emitToUser(userId: string, event: string, data: any) {
        if (this.io) {
            this.io.to(userId).emit(event, data);
        }
    }

    static emitToAll(event: string, data: any) {
        if (this.io) {
            this.io.emit(event, data);
        }
    }
}
