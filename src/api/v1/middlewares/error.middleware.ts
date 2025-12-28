import { LoggerService } from '@/services/logger';
import { ApiResponse } from '@/shared/utils/api-response';
import { Request, Response, NextFunction } from 'express';


export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    LoggerService.error(`Unhandled Error: ${err.message}`, { stack: err.stack });

    const statusCode = err.status || 500;
    const message = err.message || 'Internal Server Error';

    return ApiResponse.error(res, message, null, statusCode);
};
