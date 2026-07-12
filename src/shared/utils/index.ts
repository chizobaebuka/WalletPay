import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import config from '@/config/env';
import { User } from '@/database/models/User';

export class Helper {
    static async hashPassword(password: string): Promise<string> {
        return await bcrypt.hash(password, 10);
    }

    static async comparePassword(password: string, hash: string): Promise<boolean> {
        return await bcrypt.compare(password, hash);
    }

    static generateAccessToken(user: User): string {
        return jwt.sign(
            {
                id: user.id,
                email: user.email,
                roles: user.roles?.map((r: any) => typeof r === 'string' ? r : r.name) || []
            },
            config.jwt.secret,
            { expiresIn: config.jwt.expiration as any }
        );
    }

    static generateRefreshToken(user: User): string {
        return jwt.sign(
            { id: user.id },
            config.jwt.refreshSecret,
            { expiresIn: config.jwt.refreshExpiration as any }
        );
    }

    static formatJoiValidationErrors(error: Joi.ValidationError) {
        const errors: { [key: string]: string } = {};
        error.details.forEach((detail) => {
            const key = detail.path.join('.');
            errors[key] = detail.message.replace(/"/g, '');
        });
        return errors;
    }

    // Money arithmetic in JS floating point can drift (e.g. 19.99 * 100 !== 1999
    // exactly), which matters when the result is sent to a payment provider as an
    // integer minor-unit amount, or accumulated across several order line items.
    // Round to 2 decimal places (the scale every money column uses) after any
    // arithmetic on a monetary value.
    static roundMoney(amount: number): number {
        return Math.round((amount + Number.EPSILON) * 100) / 100;
    }
}
