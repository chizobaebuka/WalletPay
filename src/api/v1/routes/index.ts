import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { WalletController } from '../controllers/wallet.controller';
import { OrderController } from '../controllers/order.controller';
import { UserController } from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import { ValidationMiddleware } from '../middlewares/validation.middleware';
import { AuthSchemas, WalletSchemas, OrderSchemas } from '@/shared/validators';

const router = Router();

// Auth Routes
router.post(
    '/auth/signup',
    ValidationMiddleware.validateBody(AuthSchemas.signup),
    AuthController.signup
);

router.post(
    '/auth/login',
    ValidationMiddleware.validateBody(AuthSchemas.login),
    AuthController.login
);

router.post(
    '/auth/refresh-token',
    ValidationMiddleware.validateBody(AuthSchemas.refreshToken),
    AuthController.refreshToken
);

// User Routes
router.get('/user/profile', authMiddleware, UserController.getProfile);
router.put('/user/kyc', authMiddleware, UserController.updateKYC);

// Wallet Routes
router.post(
    '/wallet/fund/initialize',
    authMiddleware,
    ValidationMiddleware.validateBody(WalletSchemas.fund),
    WalletController.initializeFunding
);

router.get(
    '/wallet/fund/verify',
    authMiddleware,
    WalletController.verifyFunding
);

router.post(
    '/wallet/transfer',
    authMiddleware,
    ValidationMiddleware.validateBody(WalletSchemas.transfer),
    WalletController.transfer
);

// Order Routes
router.post(
    '/orders',
    authMiddleware,
    ValidationMiddleware.validateBody(OrderSchemas.create),
    OrderController.createOrder
);

// Admin Only Example
router.get(
    '/admin/stats',
    authMiddleware,
    authorize(['admin']),
    (req, res) => res.json({ message: 'Admin data' })
);

export default router;
