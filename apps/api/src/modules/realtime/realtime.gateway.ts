import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { DriverTelemetryEvent, RideStatusUpdateEvent } from '@yatri/types';
import type { AuthenticatedUser, JwtAccessPayload } from '../auth/auth.types';
import { getAccessSecret } from '../auth/jwt.strategy';
import { MessagesService } from '../messages/messages.service';
import { RealtimeService } from './realtime.service';

type AuthedSocket = Socket & { data: { user?: AuthenticatedUser } };

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server?: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly realtimeService: RealtimeService,
    private readonly messagesService: MessagesService,
  ) {}

  async handleConnection(client: AuthedSocket): Promise<void> {
    const rawAuth = client.handshake?.auth?.token as string | undefined;
    const rawHeader = client.handshake?.headers?.authorization as string | undefined;
    const token =
      rawAuth ??
      (rawHeader?.startsWith('Bearer ') ? rawHeader.slice('Bearer '.length).trim() : undefined);

    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: getAccessSecret(),
      });
      if (payload.type !== 'access') {
        client.disconnect(true);
        return;
      }
      client.data.user = {
        userId: payload.sub,
        email: payload.email,
        role: payload.role,
        sessionId: payload.sessionId,
      };
      await client.join(`user:${payload.sub}`);
    } catch (err) {
      this.logger.warn(`Rejected Socket.IO client ${client.id}: ${(err as Error).message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthedSocket): void {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('ride:join')
  async handleJoinRide(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: { rideId: string },
  ) {
    const user = client.data.user;
    if (!user || !payload?.rideId) {
      return { ok: false, error: 'Unauthorized or missing rideId' };
    }
    const snapshot = this.realtimeService.buildSyncSnapshot(payload.rideId, user.userId, user.role);
    await client.join(`ride:${payload.rideId}`);
    return { ok: true, snapshot };
  }

  @SubscribeMessage('driver:location:update')
  handleDriverLocationUpdate(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody()
    payload: {
      rideId?: string;
      lat: number;
      lng: number;
      headingDeg?: number;
      speedKmh?: number;
      accuracyMeters?: number;
      isSimulated?: boolean;
    },
  ) {
    const user = client.data.user;
    if (!user) {
      return { accepted: false, error: 'Unauthorized' };
    }
    const result = this.realtimeService.ingestLocationUpdate({
      driverId: user.userId,
      ...payload,
    });
    if (result.accepted && payload.rideId) {
      this.broadcastTelemetry(payload.rideId, result.telemetry);
    }
    return result;
  }

  @SubscribeMessage('chat:send')
  async handleChatSend(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: { rideId: string; content: string },
  ) {
    const user = client.data.user;
    if (!user || !payload?.rideId || !payload?.content) {
      return { ok: false, error: 'Invalid chat message payload' };
    }
    const message = await this.messagesService.sendMessage(
      payload.rideId,
      user.userId,
      user.role,
      payload.content,
    );
    this.server?.to(`ride:${payload.rideId}`).emit('chat:message', message);
    return { ok: true, message };
  }

  broadcastTelemetry(rideId: string, telemetry: DriverTelemetryEvent): void {
    this.server?.to(`ride:${rideId}`).emit('driver:location', telemetry);
  }

  broadcastRideStatus(rideId: string, update: RideStatusUpdateEvent): void {
    this.server?.to(`ride:${rideId}`).emit('ride:status', update);
  }
}
