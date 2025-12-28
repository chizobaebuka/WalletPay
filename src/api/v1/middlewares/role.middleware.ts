import { Response, NextFunction } from 'express';
import { IRequest, IResponse } from '@/interfaces';
import { ApiResponse } from '@/shared/utils/api-response';

export const authorize = (roles: string[]) => {
    return (req: IRequest, res: IResponse, next: NextFunction) => {
        const userRoles: string[] = req.user?.roles || [];

        const hasPermission = roles.some(role => userRoles.includes(role));

        if (!hasPermission) {
            return ApiResponse.error(res, 'Access denied: Insufficient permissions', null, 403);
        }

        next();
    };
};
