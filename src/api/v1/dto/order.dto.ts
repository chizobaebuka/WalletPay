/**
 * @swagger
 * components:
 *   schemas:
 *     OrderItemDto:
 *       type: object
 *       required:
 *         - productId
 *         - quantity
 *       properties:
 *         productId:
 *           type: string
 *           format: uuid
 *         quantity:
 *           type: integer
 *           minimum: 1
 * 
 *     CreateOrderDto:
 *       type: object
 *       required:
 *         - items
 *       properties:
 *         items:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/OrderItemDto'
 */
export interface OrderItemDto {
    productId: string;
    quantity: number;
}

export interface CreateOrderDto {
    items: OrderItemDto[];
}
