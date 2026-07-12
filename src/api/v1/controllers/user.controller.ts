import { UserService } from '@/services/user/user.service';
import { ApiResponse } from '@/shared/utils/api-response';
import { asyncHandler } from '@/shared/utils/async-handler';
import { IRequest, IResponse } from '@/interfaces';

export class UserController {
    static getProfile = asyncHandler(async (req: IRequest, res: IResponse) => {
        const result = await UserService.getProfile(req.user.id);
        return ApiResponse.fromResult(res, result);
    });

    static updateKYC = asyncHandler(async (req: IRequest, res: IResponse) => {
        const result = await UserService.updateKYC(req.user.id, req.body);
        return ApiResponse.fromResult(res, result);
    });
}
