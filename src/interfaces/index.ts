import { Request, Response } from 'express';

export interface IRequest extends Request {
    user?: any;
    [key: string]: any;
}

export interface IResponse extends Response { }

export interface IServiceResponse<T = any> {
    success: boolean;
    message: string;
    data?: T;
    error?: any;
    statusCode?: number;
}

export interface IUser {
    id: string;
    email: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    roles?: string[];
}

export interface IAuthResponse {
    user: IUser;
    accessToken: string;
    refreshToken: string;
}

export interface IWalletResponse {
    id: string;
    balance: number;
    ledger_balance: number;
}
