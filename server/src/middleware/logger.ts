import type { Request, Response } from 'express';
import pino, { type DestinationStream, type Logger } from 'pino';
import { pinoHttp, type HttpLogger } from 'pino-http';

const REDACT_PATHS = [
  'authorization',
  'cookie',
  'email',
  'phone',
  'password',
  'token',
  'captchaToken',
  'turnstileToken',
  'secret',
  'whatsappNumber',
  'recipientNumber',
  'n8nWebhookSecret',
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  '*.authorization',
  '*.cookie',
  '*.email',
  '*.phone',
  '*.password',
  '*.token',
  '*.captchaToken',
  '*.turnstileToken',
  '*.secret',
  '*.whatsappNumber',
  '*.recipientNumber',
  'req.body.email',
  'req.body.phone',
  'req.body.password',
  'req.body.token',
  'req.body.captchaToken',
  'err.config',
];

export function createLogger(
  nodeEnv: string,
  destination?: DestinationStream
): Logger {
  return pino(
    {
      level: nodeEnv === 'test' ? 'info' : nodeEnv === 'production' ? 'info' : 'debug',
      redact: {
        paths: REDACT_PATHS,
        censor: '[REDACTED]',
      },
      formatters: {
        level(label) {
          return { level: label };
        },
      },
    },
    destination
  );
}

export function createHttpLoggerMiddleware(logger: Logger): HttpLogger<Request, Response> {
  return pinoHttp<Request, Response>({
    logger,
    genReqId(req: Request) {
      return req.requestId;
    },
    customProps(req: Request) {
      return { requestId: req.requestId };
    },
    serializers: {
      req(req) {
        return {
          method: req.method,
          url: req.url,
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  });
}
