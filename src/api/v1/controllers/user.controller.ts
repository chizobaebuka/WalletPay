import { IRequest, IResponse } from '@/interfaces';
import { UserService } from '@/services/user/user.service';
import { ApiResponse } from '@/shared/utils/api-response';

export class UserController {
    static async getProfile(req: IRequest, res: IResponse) {
        try {
            const result = await UserService.getProfile(req.user.id);
            if (result.success) {
                return ApiResponse.success(res, result.message, result.data);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }

    static async updateKYC(req: IRequest, res: IResponse) {
        try {
            const result = await UserService.updateKYC(req.user.id, req.body);
            if (result.success) {
                return ApiResponse.success(res, result.message, result.data);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }
}
