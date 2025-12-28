import { Response } from 'express';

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
}
