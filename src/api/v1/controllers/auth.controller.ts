import { Request, Response } from 'express';
import { AuthService } from '@/services/auth/auth.service';
import { ApiResponse } from '@/shared/utils/api-response';
import { IRequest, IResponse } from '@/interfaces';

export class AuthController {
    static async signup(req: IRequest, res: IResponse) {
        try {
            const result = await AuthService.signup(req.body);
            if (result.success) {
                return ApiResponse.success(res, result.message, result.data, 201);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }

    static async login(req: IRequest, res: IResponse) {
        try {
            const { email, password } = req.body;
            const result = await AuthService.login(email, password);
            if (result.success) {
                return ApiResponse.success(res, result.message, result.data);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message, null, 401);
        }
    }

    static async refreshToken(req: IRequest, res: IResponse) {
        try {
            const { refreshToken } = req.body;
            const result = await AuthService.rotateRefreshToken(refreshToken);
            if (result.success) {
                return ApiResponse.success(res, result.message, result.data);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message, null, 401);
        }
    }
}
