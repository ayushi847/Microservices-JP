// import {Request, Response, NextFunction , RequestHandler}  from 'express';   
// import ErrorHandler from './errorHandler.js';
import ErrorHandler from "./errorHandler.js";
export const TryCatch = (controller) => async (req, res, next) => {
    try {
        console.log("➡️ Entering controller:", controller.name || "anonymous");
        console.log("📥 Request body:", req.body);
        console.log("📥 Request params:", req.params);
        console.log("📥 Request query:", req.query);
        await controller(req, res, next);
        console.log("✅ Controller executed successfully:", controller.name || "anonymous");
    }
    catch (error) {
        console.error("❌ Error caught in TryCatch wrapper:", error);
        if (error instanceof ErrorHandler) {
            console.log("⚠️ Custom ErrorHandler triggered");
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }
        // fallback safe handling
        const message = error?.message || "Internal Server Error";
        console.log("⚠️ Sending fallback 500 response with message:", message);
        res.status(500).json({
            success: false,
            message,
        });
    }
};
