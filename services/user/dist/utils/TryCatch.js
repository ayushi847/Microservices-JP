// import {Request, Response, NextFunction , RequestHandler}  from 'express';   
// import ErrorHandler from './errorHandler.js';
import ErrorHandler from "./errorHandler.js";
export const TryCatch = (controller) => {
    return async (req, res, next) => {
        try {
            console.log("➡️ Entering controller:", controller.name || "anonymous");
            console.log("📥 Request body:", req.body);
            console.log("📥 Request params:", req.params);
            console.log("📥 Request query:", req.query);
            await controller(req, res, next);
            console.log("✅ Controller completed:", controller.name || "anonymous");
        }
        catch (error) {
            console.error("❌ Controller Error:", error);
            if (error instanceof ErrorHandler) {
                return next(error);
            }
            return next(new ErrorHandler(500, error instanceof Error
                ? error.message
                : "Internal Server Error"));
        }
    };
};
