import { AuthService } from '@/services/auth/auth.service';
import { ApiResponse } from '@/shared/utils/api-response';
import { asyncHandler } from '@/shared/utils/async-handler';
import { IRequest, IResponse } from '@/interfaces';

export class AuthController {
    static signup = asyncHandler(async (req: IRequest, res: IResponse) => {
        const result = await AuthService.signup(req.body);
        return ApiResponse.fromResult(res, result, 201);
    });

    static login = asyncHandler(async (req: IRequest, res: IResponse) => {
        const { email, password } = req.body;
        const result = await AuthService.login(email, password);
        return ApiResponse.fromResult(res, result);
    });

    static refreshToken = asyncHandler(async (req: IRequest, res: IResponse) => {
        const { refreshToken } = req.body;
        const result = await AuthService.rotateRefreshToken(refreshToken);
        return ApiResponse.fromResult(res, result);
    });
}
