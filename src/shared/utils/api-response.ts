import { Response } from 'express';
import { IServiceResponse } from '@/interfaces';

export class ApiResponse {
    static success(res: Response, message: string, data: any = null, code: number = 200) {
        return res.status(code).json({
            success: true,
            message,
            data,
        });
    }

    static error(res: Response, message: string, error: any = null, code: number = 400) {
        return res.status(code).json({
            success: false,
            message,
            error: error || message,
        });
    }

    // Every controller action ends by translating a service-layer IServiceResponse
    // into an HTTP response with the same `if (result.success) success else error`
    // shape. Centralizing that here means each controller method is just
    // "call the service, hand the result to ApiResponse" instead of repeating the
    // branch (and each service's `statusCode` on failure is honored consistently).
    static fromResult(res: Response, result: IServiceResponse, successCode: number = 200) {
        if (result.success) return this.success(res, result.message, result.data, successCode);
        return this.error(res, result.message, result.error, result.statusCode);
    }
}
