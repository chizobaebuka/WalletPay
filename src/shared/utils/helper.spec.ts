import jwt from 'jsonwebtoken';
import { Helper } from './index';
import config from '@/config/env';
import { User } from '@/database/models/User';

describe('Helper.hashPassword / comparePassword', () => {
    it('hashes a password and verifies the original against it', async () => {
        const hash = await Helper.hashPassword('mySecret123');
        expect(hash).not.toBe('mySecret123');
        await expect(Helper.comparePassword('mySecret123', hash)).resolves.toBe(true);
    });

    it('rejects an incorrect password against an existing hash', async () => {
        const hash = await Helper.hashPassword('mySecret123');
        await expect(Helper.comparePassword('wrongPassword', hash)).resolves.toBe(false);
    });
});

describe('Helper.generateAccessToken / generateRefreshToken', () => {
    const user = {
        id: 'user-123',
        email: 'jane@example.com',
        roles: [{ id: 'role-1', name: 'admin' }],
    } as unknown as User;

    it('embeds id, email and role names in the access token', () => {
        const token = Helper.generateAccessToken(user);
        const decoded = jwt.verify(token, config.jwt.secret) as jwt.JwtPayload;

        expect(decoded.id).toBe('user-123');
        expect(decoded.email).toBe('jane@example.com');
        expect(decoded.roles).toEqual(['admin']);
    });

    it('embeds only the user id in the refresh token', () => {
        const token = Helper.generateRefreshToken(user);
        const decoded = jwt.verify(token, config.jwt.refreshSecret) as jwt.JwtPayload;

        expect(decoded.id).toBe('user-123');
        expect(decoded.email).toBeUndefined();
    });

    it('defaults to an empty roles array when the user has no roles', () => {
        const roleless = { id: 'user-456', email: 'no-roles@example.com' } as unknown as User;
        const token = Helper.generateAccessToken(roleless);
        const decoded = jwt.verify(token, config.jwt.secret) as jwt.JwtPayload;

        expect(decoded.roles).toEqual([]);
    });
});

describe('Helper.formatJoiValidationErrors', () => {
    it('maps each Joi error detail to its field path, stripping quotes', async () => {
        const Joi = require('joi');
        const schema = Joi.object({
            email: Joi.string().email().required(),
            amount: Joi.number().positive().required(),
        });

        const { error } = schema.validate({ email: 'not-an-email', amount: -5 }, { abortEarly: false });
        const formatted = Helper.formatJoiValidationErrors(error);

        expect(Object.keys(formatted)).toEqual(['email', 'amount']);
        expect(formatted.email).not.toMatch(/"/);
        expect(formatted.amount).not.toMatch(/"/);
    });
});

describe('Helper.roundMoney', () => {
    it('corrects classic floating-point drift from multiplying a decimal by 100', () => {
        // 19.99 * 100 is 1998.9999999999998 in raw JS float math — the kind of
        // value that gets rejected outright by a payment provider expecting an
        // integer minor-unit amount.
        expect(Math.round(Helper.roundMoney(19.99) * 100)).toBe(1999);
    });

    it('rounds to 2 decimal places', () => {
        expect(Helper.roundMoney(10.005)).toBeCloseTo(10.01, 2);
        expect(Helper.roundMoney(10.004)).toBe(10);
        expect(Helper.roundMoney(0.1 + 0.2)).toBe(0.3);
    });

    it('is a no-op for already-clean values', () => {
        expect(Helper.roundMoney(100)).toBe(100);
        expect(Helper.roundMoney(0)).toBe(0);
    });
});
