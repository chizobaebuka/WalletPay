import Joi from 'joi';
import { emailSchema, passwordSchema, stringSchema, uuidSchema, positiveNumberSchema } from './base';

export const AuthSchemas = {
    signup: Joi.object({
        email: emailSchema(Joi, "email"),
        password: passwordSchema(Joi, "password"),
        phone: stringSchema(Joi, "phone").optional(),
        first_name: stringSchema(Joi, "first_name").required(),
        last_name: stringSchema(Joi, "last_name").required(),
    }),
    login: Joi.object({
        email: emailSchema(Joi, "email"),
        password: passwordSchema(Joi, "password"),
    }),
    refreshToken: Joi.object({
        refreshToken: stringSchema(Joi, "refreshToken").required(),
    }),
};

export const WalletSchemas = {
    fund: Joi.object({
        amount: positiveNumberSchema(Joi, "amount"),
    }),
    verifyFund: Joi.object({
        reference: stringSchema(Joi, "reference").required(),
    }),
    transfer: Joi.object({
        toUserId: uuidSchema(Joi, "toUserId"),
        amount: positiveNumberSchema(Joi, "amount"),
        reference: stringSchema(Joi, "reference").required(),
    }),
};

export const OrderSchemas = {
    create: Joi.object({
        items: Joi.array().items(
            Joi.object({
                productId: uuidSchema(Joi, "productId"),
                quantity: Joi.number().integer().positive().required().label("quantity"),
            })
        ).min(1).required(),
    }),
};

