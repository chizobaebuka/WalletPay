import { IRequest, IResponse } from '@/interfaces';
import { OrderService } from '@/services/order/order.service';
import { ApiResponse } from '@/shared/utils/api-response';

export class OrderController {
    static async createOrder(req: IRequest, res: IResponse) {
        try {
            const idempotencyKey = req.headers['idempotency-key'] as string;
            if (!idempotencyKey) {
                return ApiResponse.error(res, 'Idempotency-Key header is required', null, 400);
            }

            const { items } = req.body;
            const result = await OrderService.createOrder(req.user.id, items, idempotencyKey);

            if (result.success) {
                return ApiResponse.success(res, result.message, result.data, 201);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }
}
