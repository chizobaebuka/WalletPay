import { NextFunction } from "express";
import Joi from "joi";
import { IRequest, IResponse } from "@/interfaces";
import { LoggerService } from "@/services/logger";
import { Helper } from "@/shared/utils";

export class ValidationMiddleware {
    private static handleValidationError(
        _req: IRequest,
        res: IResponse,
        error: Joi.ValidationError,
        location: "body" | "query" | "params"
    ) {
        const validationErrors = Helper.formatJoiValidationErrors(error);
        LoggerService.warn(`Validation error in request ${location}`, validationErrors);

        return res.status(422).json({
            success: false,
            statusCode: 422,
            message: "Validation Error",
            error: validationErrors,
        });
    }

    static validateBody(schema: Joi.ObjectSchema) {
        return (req: IRequest, res: IResponse, next: NextFunction) => {
            const { error, value } = schema.validate(req.body, { abortEarly: false, allowUnknown: true });
            if (error) return ValidationMiddleware.handleValidationError(req, res, error, "body");
            req.body = value;
            next();
        };
    }

    static validateQuery(schema: Joi.ObjectSchema) {
        return (req: IRequest, res: IResponse, next: NextFunction) => {
            const { error, value } = schema.validate(req.query, { abortEarly: false, allowUnknown: true, convert: true });
            if (error) return ValidationMiddleware.handleValidationError(req, res, error, "query");
            req.query = value;
            next();
        };
    }

    static validateParams(schema: Joi.ObjectSchema) {
        return (req: IRequest, res: IResponse, next: NextFunction) => {
            const { error, value } = schema.validate(req.params, { abortEarly: false, allowUnknown: true });
            if (error) return ValidationMiddleware.handleValidationError(req, res, error, "params");
            req.params = value;
            next();
        };
    }
}
