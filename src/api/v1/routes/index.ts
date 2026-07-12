import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { WalletController } from '../controllers/wallet.controller';
import { OrderController } from '../controllers/order.controller';
import { UserController } from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import { ValidationMiddleware } from '../middlewares/validation.middleware';
import { authLimiter } from '../middlewares/rate-limit.middleware';
import { AuthSchemas, WalletSchemas, OrderSchemas } from '@/shared/validators';

const router = Router();

// Auth Routes — rate-limited tighter than general API traffic since login in
// particular is the most common brute-force target.

/**
 * @swagger
 * /auth/signup:
 *   post:
 *     summary: Register a new user and provision their wallet
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SignupDto'
 *     responses:
 *       201:
 *         description: User created
 *       400:
 *         description: Email already in use
 *       422:
 *         description: Validation error
 */
router.post(
    '/auth/signup',
    authLimiter,
    ValidationMiddleware.validateBody(AuthSchemas.signup),
    AuthController.signup
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Authenticate and receive an access/refresh token pair
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginDto'
 *     responses:
 *       200:
 *         description: Authenticated successfully
 *       401:
 *         description: Invalid credentials
 */
router.post(
    '/auth/login',
    authLimiter,
    ValidationMiddleware.validateBody(AuthSchemas.login),
    AuthController.login
);

/**
 * @swagger
 * /auth/refresh-token:
 *   post:
 *     summary: Exchange a valid refresh token for a new access/refresh token pair
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RefreshTokenDto'
 *     responses:
 *       200:
 *         description: Token refreshed
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post(
    '/auth/refresh-token',
    authLimiter,
    ValidationMiddleware.validateBody(AuthSchemas.refreshToken),
    AuthController.refreshToken
);

// User Routes

/**
 * @swagger
 * /user/profile:
 *   get:
 *     summary: Fetch the authenticated user's profile
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile fetched
 *       404:
 *         description: User not found
 */
router.get('/user/profile', authMiddleware, UserController.getProfile);

/**
 * @swagger
 * /user/kyc:
 *   put:
 *     summary: Update the authenticated user's KYC details
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: KYC updated
 */
router.put('/user/kyc', authMiddleware, UserController.updateKYC);

// Wallet Routes

/**
 * @swagger
 * /wallet/fund/initialize:
 *   post:
 *     summary: Start a Paystack transaction to fund the authenticated user's wallet
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FundWalletDto'
 *     responses:
 *       200:
 *         description: Paystack transaction initialized (returns an authorization_url to redirect the user to)
 */
router.post(
    '/wallet/fund/initialize',
    authMiddleware,
    ValidationMiddleware.validateBody(WalletSchemas.fund),
    WalletController.initializeFunding
);

/**
 * @swagger
 * /wallet/fund/verify:
 *   get:
 *     summary: Verify a Paystack transaction and credit the caller's wallet on success
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: reference
 *         required: true
 *         schema:
 *           type: string
 *         description: The Paystack transaction reference returned by /wallet/fund/initialize
 *     responses:
 *       200:
 *         description: Wallet funded successfully
 *       403:
 *         description: The reference does not belong to the authenticated user
 *       422:
 *         description: Validation error
 */
router.get(
    '/wallet/fund/verify',
    authMiddleware,
    ValidationMiddleware.validateQuery(WalletSchemas.verifyFund),
    WalletController.verifyFunding
);

/**
 * @swagger
 * /wallet/transfer:
 *   post:
 *     summary: Transfer funds from the caller's wallet to another user's wallet
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TransferDto'
 *     responses:
 *       200:
 *         description: Transfer successful
 *       400:
 *         description: Insufficient balance, wallet not found, or invalid recipient
 */
router.post(
    '/wallet/transfer',
    authMiddleware,
    ValidationMiddleware.validateBody(WalletSchemas.transfer),
    WalletController.transfer
);

// Order Routes

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Create an order and pay for it from the caller's wallet
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique per checkout attempt — retried requests with the same key return the original order instead of creating a duplicate
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateOrderDto'
 *     responses:
 *       201:
 *         description: Order created and paid
 *       400:
 *         description: Product unavailable, out of stock, or insufficient wallet balance
 */
router.post(
    '/orders',
    authMiddleware,
    ValidationMiddleware.validateBody(OrderSchemas.create),
    OrderController.createOrder
);

/**
 * @swagger
 * /admin/stats:
 *   get:
 *     summary: Example admin-only route
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin data
 *       403:
 *         description: Caller does not have the admin role
 */
router.get(
    '/admin/stats',
    authMiddleware,
    authorize(['admin']),
    (req, res) => res.json({ message: 'Admin data' })
);

export default router;
