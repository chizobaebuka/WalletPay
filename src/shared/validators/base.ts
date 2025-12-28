import Joi from "joi";

export const stringSchema = (joi: typeof Joi, label: string) =>
    joi.string().trim().label(label);

export const emailSchema = (joi: typeof Joi, label: string) =>
    joi.string().email().trim().lowercase().required().label(label);

export const passwordSchema = (joi: typeof Joi, label: string) =>
    joi.string().min(8).max(30).required()
        .pattern(new RegExp('^[a-zA-Z0-9]{3,30}$'))
        .label(label)
        .messages({
            'string.pattern.base': '{#label} must be alphanumeric and between 3-30 characters',
            'string.min': '{#label} must be at least 8 characters long'
        });

export const uuidSchema = (joi: typeof Joi, label: string) =>
    joi.string().uuid().required().label(label);

export const numberSchema = (joi: typeof Joi, label: string) =>
    joi.number().label(label);

export const positiveNumberSchema = (joi: typeof Joi, label: string) =>
    joi.number().positive().required().label(label);
