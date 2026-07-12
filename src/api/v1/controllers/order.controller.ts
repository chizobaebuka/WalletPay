import { IRequest, IResponse } from '@/interfaces';
import { OrderService } from '@/services/order/order.service';
import { ApiResponse } from '@/shared/utils/api-response';
import { asyncHandler } from '@/shared/utils/async-handler';

export class OrderController {
    static createOrder = asyncHandler(async (req: IRequest, res: IResponse) => {
        const idempotencyKey = req.headers['idempotency-key'] as string;
        if (!idempotencyKey) {
            return ApiResponse.error(res, 'Idempotency-Key header is required', null, 400);
        }

        const { items } = req.body;
        const result = await OrderService.createOrder(req.user.id, items, idempotencyKey);
        return ApiResponse.fromResult(res, result, 201);
    });
}
