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
            config.jwtSecret,
            { expiresIn: config.jwtExpiration as any }
        );
    }

    static generateRefreshToken(user: User): string {
        return jwt.sign(
            { id: user.id },
            config.jwtRefreshSecret,
            { expiresIn: config.jwtRefreshExpiration as any }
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
}
