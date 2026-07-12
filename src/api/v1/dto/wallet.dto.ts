/**
 * @swagger
 * components:
 *   schemas:
 *     FundWalletDto:
 *       type: object
 *       required:
 *         - amount
 *       properties:
 *         amount:
 *           type: number
 *           minimum: 1
 *           description: Amount to fund the wallet with
 */
export interface FundWalletDto {
    amount: number;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     VerifyFundQueryDto:
 *       type: object
 *       required:
 *         - reference
 *       properties:
 *         reference:
 *           type: string
 *           description: The Paystack transaction reference returned by /wallet/fund/initialize
 */
export interface VerifyFundQueryDto {
    reference: string;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     TransferDto:
 *       type: object
 *       required:
 *         - toUserId
 *         - amount
 *         - reference
 *       properties:
 *         toUserId:
 *           type: string
 *           format: uuid
 *           description: Recipient's user ID
 *         amount:
 *           type: number
 *           format: float
 *           minimum: 1
 *           description: Amount to transfer
 *         reference:
 *           type: string
 *           description: Unique transaction reference
 */
export interface TransferDto {
    toUserId: string;
    amount: number;
    reference: string;
}
