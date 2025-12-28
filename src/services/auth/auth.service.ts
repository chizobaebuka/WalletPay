import { User, UserStatus } from '@/database/models/User';
import { RefreshToken } from '@/database/models/RefreshToken';
import { Wallet } from '@/database/models/Wallet';
import config from '@/config/env';
import typeorm from '@/config/database';
import { Helper } from '@/shared/utils';
import { IAuthResponse, IServiceResponse } from '@/interfaces';

export class AuthService {
    static async signup(userData: any): Promise<IServiceResponse> {
        try {
            return await typeorm.transaction(async (manager) => {
                const { email, password, phone, first_name, last_name } = userData;

                const existingUser = await manager.findOne(User, { where: { email } });
                if (existingUser) return { success: false, message: 'User already exists', statusCode: 400 };

                const password_hash = await Helper.hashPassword(password);

                const user = manager.create(User, {
                    email,
                    phone,
                    password_hash,
                    first_name,
                    last_name,
                    status: UserStatus.ACTIVE,
                });

                const savedUser = await manager.save(user);

                const wallet = manager.create(Wallet, {
                    user: savedUser,
                    user_id: savedUser.id,
                    balance: 0,
                    ledger_balance: 0,
                });
                await manager.save(wallet);

                return { success: true, message: 'User registered successfully', data: savedUser, statusCode: 201 };
            });
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 500 };
        }
    }

    static async login(email: string, pass: string): Promise<IServiceResponse<IAuthResponse>> {
        try {
            const user = await User.findOne({ where: { email }, relations: ['roles'] });
            if (!user) return { success: false, message: 'Invalid credentials', statusCode: 401 };

            const isValid = await Helper.comparePassword(pass, user.password_hash);
            if (!isValid) return { success: false, message: 'Invalid credentials', statusCode: 401 };

            const accessToken = Helper.generateAccessToken(user);
            const refreshTokenValue = Helper.generateRefreshToken(user);

            const expiry = new Date();
            expiry.setDate(expiry.getDate() + 7);

            const refreshToken = RefreshToken.create({
                token: refreshTokenValue,
                user_id: user.id,
                expired_at: expiry,
            });
            await refreshToken.save();

            return {
                success: true,
                message: 'Login successful',
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        phone: user.phone,
                        first_name: user.first_name,
                        last_name: user.last_name,
                        roles: user.roles?.map(r => r.name) || [],
                    },
                    accessToken,
                    refreshToken: refreshTokenValue,
                }
            };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 500 };
        }
    }

    static async rotateRefreshToken(oldToken: string): Promise<IServiceResponse> {
        try {
            const tokenRecord = await RefreshToken.findOne({ where: { token: oldToken }, relations: ['user', 'user.roles'] });
            if (!tokenRecord || tokenRecord.expired_at < new Date()) {
                return { success: false, message: 'Invalid or expired refresh token', statusCode: 401 };
            }

            const user = tokenRecord.user;
            await tokenRecord.remove();

            const newAccessToken = Helper.generateAccessToken(user);
            const newRefreshTokenValue = Helper.generateRefreshToken(user);

            const expiry = new Date();
            expiry.setDate(expiry.getDate() + 7);

            const newRefreshToken = RefreshToken.create({
                token: newRefreshTokenValue,
                user_id: user.id,
                expired_at: expiry,
            });
            await newRefreshToken.save();

            return {
                success: true,
                message: 'Token refreshed',
                data: { accessToken: newAccessToken, refreshToken: newRefreshTokenValue }
            };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 500 };
        }
    }
}
