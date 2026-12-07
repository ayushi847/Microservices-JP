// import { NextFunction , Request , Response } from "express";
// import jwt , {JwtPayload} from "jsonwebtoken";

// import { sql } from "../utils/db.js";




// interface User {


//        user_id: number;
//        name: string;  
//        email: string;
//        phone_number: string;
//        role: "jobseeker"  | "recruiter";
//        bio: string | null;
//        resume: string | null;
//        resume_public_id: string | null;
//        profile_pic: string | null;
//        profile_pic_public_id: string | null;
//        skills: string[];
//        subscription: string | null;






        
// }

// export interface AuthenticatedRequest extends Request {
//        user?:User
// }



// export const isAuth = async(req: Request, res: Response, next: NextFunction): 
// Promise<void> => {
//            try {
//                   const authHeader = req.headers.authorization;

//                   if(!authHeader || !authHeader.startsWith("Bearer  ")) {
//                            res.status(401).json({
//                                   message: "Authorization header is missing or invalid",
//                            });

//                            return;
//                   }

//                   const token = authHeader.split(" ")[1]

//                   const decodedPayload = jwt.verify(token, process.env.JWT_SEC as string  ) as JwtPayload;


//                   if(!decodedPayload  ||  !decodedPayload.id) {
//                             res.status(401).json({
//                                   message: "Invalid Token",
//                            });
//                       return;
//                   }

//                  const users = await sql `
//                     SELECT u.user_id , u.name , u.email , u.phone_number , u.role , u.bio , u.resume ,
//                      u.resume_public_id , u.profile_pic  ,
//                       u.profile_pic_public_id , 
//                       u.subscription,

//                       ARRAY_AGG(s.name) FILTER (WHERE s.name is NOT NULL) as skills
//                       FROM user u LEFT JOIN user_skills us ON u.user_id = us.user_id 
//                       LEFT JOIN skills s ON us.skill_id = s.skill_id
//                       WHERE u.user_id = ${decodedPayload.id} 
//                       GROUP BY u.user_id;
                 
//                  `;

//                  if(users.length === 0) {
//                       res.status(401).json({
//                           message: "User associated with this token no longer exists.",
//                       });
//                       return;
//                  }

//                  const user = users[0] as User;

//                  user.skills = user.skills || []

//                  req.user = user 

//                  next();
//            } 

//            catch (error) {
//                   console.log(error);

//                   res.status(401).json({
//                          message: "Authentication Failed. Please login again",
//                   })
//            }

// };















import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { sql } from "../utils/db.js";

// ==========================================
// 1. USER INTERFACE
// ==========================================

interface User {
    user_id: number;
    name: string;
    email: string;
    phone_number: string;
    role: "jobseeker" | "recruiter";
    bio: string | null;
    resume: string | null;
    resume_public_id: string | null;
    profile_pic: string | null;
    profile_pic_public_id: string | null;
    skills: string[];
    subscription: string | null;
}

// ==========================================
// 2. EXTEND EXPRESS REQUEST
// ==========================================

export interface AuthenticatedRequest extends Request {
    user?: User;
}

// ==========================================
// 3. AUTHENTICATION MIDDLEWARE
// ==========================================

export const isAuth = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {

    try {

        // STEP 1: Get authorization header

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer")) {
            res.status(401).json({
                success: false,
                message: "Authorization header is missing"
            });
            return;
        }

        // STEP 2: Extract Bearer token

        const match = authHeader.match(/^Bearer\s+(\S+)$/i);

        if (!match) {
            res.status(401).json({
                success: false,
                message: "Invalid authorization format"
            });
            return;
        }

        const token = match[1];

        // STEP 3: Check JWT secret

        const secret = process.env.JWT_SEC;

        if (!secret) {
            console.error("JWT_SEC is missing");

            res.status(500).json({
                success: false,
                message: "Server configuration error"
            });
            return;
        }

        // STEP 4: Verify JWT token

        let decodedPayload: string | jwt.JwtPayload;

        try {
            decodedPayload = jwt.verify(token, secret);

        } catch (error) {

            console.error("JWT VERIFICATION ERROR:", error);

            res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please login again."
            });
            return;
        }

        // STEP 5: Validate decoded payload

        if (
            typeof decodedPayload !== "object" ||
            decodedPayload === null ||
            decodedPayload.id === undefined ||
            decodedPayload.id === null ||
            (
                typeof decodedPayload.id !== "number" &&
                (
                    typeof decodedPayload.id !== "string" ||
                    decodedPayload.id.trim() === ""
                )
            )
        ) {
            res.status(401).json({
                success: false,
                message: "Invalid token payload"
            });
            return;
        }

        const userId = decodedPayload.id;

        // STEP 6: Fetch user from Neon PostgreSQL

        const users = await sql`

            SELECT

                u.user_id,
                u.name,
                u.email,
                u.phone_number,
                u.role,
                u.bio,
                u.resume,
                u.resume_public_id,
                u.profile_pic,
                u.profile_pic_public_id,
                u.subscription,

                COALESCE(
                    ARRAY_AGG(DISTINCT s.name)
                    FILTER (WHERE s.name IS NOT NULL),
                    ARRAY[]::text[]
                ) AS skills

            FROM public.users AS u

            LEFT JOIN public.user_skills AS us
                ON u.user_id = us.user_id

            LEFT JOIN public.skills AS s
                ON us.skill_id = s.skill_id

            WHERE u.user_id = ${userId}

            GROUP BY u.user_id;

        `;

        // STEP 7: Check user existence

        if (users.length === 0) {

            res.status(401).json({
                success: false,
                message: "User associated with this token no longer exists."
            });

            return;
        }

        // STEP 8: Get user data

        const user = users[0] as User;

        // Ensure skills is always an array

        user.skills = user.skills || [];

        // STEP 9: Attach user to request

        req.user = user;

        console.log(
            "AUTHENTICATION SUCCESS:",
            user.email
        );

        // STEP 10: Continue to next middleware

        next();

    } catch (error) {

        console.error("AUTH MIDDLEWARE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Internal server error during authentication"
        });

    }

};
