


import { Request, Response, NextFunction } from "express";
import ErrorHandler from "../utils/errorHandler.js";

const errorMiddleware = (
    err: ErrorHandler,
    req: Request,
    res: Response,
    next: NextFunction
) => {

    const statusCode = err.statusCode || 500;

    console.error("GLOBAL ERROR HANDLER:", err);

    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error"
    });

};

export default errorMiddleware;
