

// import {Request, Response, NextFunction , RequestHandler}  from 'express';   
// import ErrorHandler from './errorHandler.js';


// export const TryCatch   = (controller:(req:Request, res: Response, next: NextFunction)=> 
// Promise<any>): RequestHandler => async (req,res,next) =>{
//                try {
//                         await controller(req,res,next);
//                }
//                   catch (error: any) {
//                           if(error instanceof ErrorHandler) {
//                                  return res.status(error.statusCode).json({
//                                           message: error.message,
//                                  })
//                           }
//                           res.status(500).json({
//                                 message: error.message,  
//                           });
//                   }
// }







// import { Request, Response, NextFunction, RequestHandler } from "express";
// import ErrorHandler from "./errorHandler.js";

// export const TryCatch = (
//   controller: (req: Request, res: Response, next: NextFunction) => Promise<any>
// ): RequestHandler => async (req, res, next) => {
//   try {
//     console.log("➡️ Entering controller:", controller.name || "anonymous");
//     console.log("📥 Request body:", req.body);
//     console.log("📥 Request params:", req.params);
//     console.log("📥 Request query:", req.query);

//     await controller(req, res, next);

//     console.log("✅ Controller executed successfully:", controller.name || "anonymous");
//   } catch (error: any) {
//     console.error("❌ Error caught in TryCatch wrapper:", error);

//     if (error instanceof ErrorHandler) {
//       console.log("⚠️ Custom ErrorHandler triggered");
//       return res.status(error.statusCode).json({
//         success: false,
//         message: error.message,
//       });
//     }

//     // fallback safe handling
//     const message = error?.message || "Internal Server Error";
//     console.log("⚠️ Sending fallback 500 response with message:", message);

//     res.status(500).json({
//       success: false,
//       message,
//     });
//   }
// };






import type {
    Request,
    Response,
    NextFunction,
    RequestHandler
} from "express";

import ErrorHandler from "./errorHandler.js";

export const TryCatch = (
    controller: (
        req: Request,
        res: Response,
        next: NextFunction
    ) => Promise<any>
): RequestHandler => {

    return async (req, res, next) => {

        try {

            console.log(
                "➡️ Entering controller:",
                controller.name || "anonymous"
            );

            console.log("📥 Request body:", req.body);
            console.log("📥 Request params:", req.params);
            console.log("📥 Request query:", req.query);

            await controller(req, res, next);

            console.log(
                "✅ Controller completed:",
                controller.name || "anonymous"
            );

        } catch (error: unknown) {

            console.error(
                "❌ Controller Error:",
                error
            );

            if (error instanceof ErrorHandler) {
                return next(error);
            }

            return next(
                new ErrorHandler(
                    500,
                    error instanceof Error
                        ? error.message
                        : "Internal Server Error"
                )
            );
        }
    };
};
