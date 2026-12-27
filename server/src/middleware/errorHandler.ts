import type { NextFunction, Request, Response } from 'express';
import type { Logger } from 'pino';
import { DuplicateLeadError } from '../services/leads.service.js';
import { CorsOriginError } from './security.js';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'Not found.',
    requestId: req.requestId,
  });
}

export function createErrorHandler(logger: Logger) {
  return (
    err: unknown,
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const requestId = req.requestId;

    if (res.headersSent) {
      next(err);
      return;
    }

    if (err instanceof CorsOriginError) {
      logger.warn({ requestId, event: 'cors_rejected' }, 'CORS origin denied');
      res.status(403).json({
        error: 'Origin not allowed.',
        requestId,
      });
      return;
    }

    if (err instanceof DuplicateLeadError) {
      res.status(409).json({
        error: 'You already submitted this enquiry recently. Please wait a few minutes before sending again.',
        requestId,
      });
      return;
    }

    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: unknown }).status === 400
    ) {
      res.status(400).json({
        error: 'Invalid JSON request body.',
        requestId,
      });
      return;
    }

    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: unknown }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        error: 'Request payload too large.',
        requestId,
      });
      return;
    }

    logger.error(
      {
        requestId,
        errName: err instanceof Error ? err.name : 'UnknownError',
        errMessage: err instanceof Error ? err.message : 'Unexpected failure',
      },
      'Unhandled request error'
    );

    res.status(500).json({
      error: 'An internal server error occurred.',
      requestId,
    });
  };
}
