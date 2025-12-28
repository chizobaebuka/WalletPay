import { User } from '@/database/models/User';
import { Role } from '@/database/models/Role';
import { IServiceResponse } from '@/interfaces';

export class UserService {
    static async getProfile(userId: string): Promise<IServiceResponse> {
        try {
            const user = await User.findOne({
                where: { id: userId },
                relations: ['roles', 'wallet']
            });
            if (!user) return { success: false, message: 'User not found', statusCode: 404 };
            return { success: true, message: 'Profile fetched', data: user };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 500 };
        }
    }

    static async updateKYC(userId: string, kycData: any): Promise<IServiceResponse> {
        try {
            const user = await User.findOne({ where: { id: userId } });
            if (!user) return { success: false, message: 'User not found', statusCode: 404 };

            Object.assign(user, kycData);
            user.kyc_status = 'verified';
            await user.save();
            return { success: true, message: 'KYC updated', data: user };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 500 };
        }
    }

    static async assignRole(userId: string, roleName: string): Promise<IServiceResponse> {
        try {
            const user = await User.findOne({ where: { id: userId }, relations: ['roles'] });
            const role = await Role.findOne({ where: { name: roleName } });

            if (!user || !role) return { success: false, message: 'User or Role not found', statusCode: 404 };

            if (!user.roles.find(r => r.id === role.id)) {
                user.roles.push(role);
                await user.save();
            }
            return { success: true, message: 'Role assigned', data: user };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 500 };
        }
    }
}
