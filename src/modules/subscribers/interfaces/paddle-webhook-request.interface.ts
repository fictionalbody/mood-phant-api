import { EventEntity } from '@paddle/paddle-node-sdk';
import { Request } from 'express';

export interface PaddleRawRequest extends Request {
  rawBody?: Buffer;
  paddleEvent?: EventEntity;
}

export interface PaddleWebhookRequest extends Request {
  paddleEvent: EventEntity;
}
