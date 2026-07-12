import { NextFunction } from 'express';
import { IRequest, IResponse } from '@/interfaces';

// Wraps an async Express handler so a thrown/rejected error is forwarded to
// `next()` instead of needing an identical try/catch in every controller method.
// Errors then flow through the single global error handler
// (api/v1/middlewares/error.middleware.ts), which is also the one place that
// decides the status code for a truly unexpected failure (e.g. a downstream API
// outage) — previously each controller's catch block guessed independently and
// inconsistently (the auth controller, for example, hardcoded 401 for *any*
// error at all, including something unrelated like a database connectivity
// failure).
type Handler = (req: IRequest, res: IResponse, next: NextFunction) => Promise<any>;

export const asyncHandler = (fn: Handler) => (req: IRequest, res: IResponse, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};
