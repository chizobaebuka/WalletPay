import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import jwt from 'jsonwebtoken';
import { LoggerService } from '../logger';
import config from '../../config/env';

interface AuthenticatedSocket extends Socket {
    userId?: string;
}

export class WebSocketService {
    private static io: Server;

    static init(server: any) {
        this.io = new Server(server, {
            cors: {
                origin: config.cors.origin === '*' ? '*' : config.cors.origin.split(',').map(o => o.trim()),
            },
        });

        // A bare Socket.IO server only broadcasts to sockets connected to *this*
        // process. The moment the app runs as more than one instance behind a load
        // balancer, emitToUser(userId, ...) would silently miss any user whose socket
        // landed on a different instance. The Redis adapter fans events out across
        // instances via pub/sub, so behavior is identical at 1 instance or N.
        const pubClient = new Redis({ host: config.redis.host, port: config.redis.port, maxRetriesPerRequest: null });
        const subClient = pubClient.duplicate();
        this.io.adapter(createAdapter(pubClient, subClient));

        // Authenticate the socket itself with the same access token used for the REST
        // API, and auto-join the caller's own room from the verified token — rather
        // than trusting a client-supplied `join-room` userId. The previous version let
        // *any* connected socket join *any* user's room just by naming it, which meant
        // an unauthenticated stranger could listen in on another user's wallet-updated
        // balance events.
        this.io.use((socket: AuthenticatedSocket, next) => {
            const token = socket.handshake.auth?.token;
            if (!token || typeof token !== 'string') {
                return next(new Error('Authentication required'));
            }
            try {
                const decoded = jwt.verify(token, config.jwt.secret) as { id: string };
                socket.userId = decoded.id;
                next();
            } catch {
                next(new Error('Invalid or expired token'));
            }
        });

        this.io.on('connection', (socket: AuthenticatedSocket) => {
            socket.join(socket.userId!);
            LoggerService.debug(`User ${socket.userId} connected: ${socket.id}`);

            socket.on('disconnect', () => {
                LoggerService.debug(`User ${socket.userId} disconnected: ${socket.id}`);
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
