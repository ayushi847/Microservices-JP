


// import { sql } from "../utils/db.js";
// import { TryCatch } from "../utils/TryCatch.js";
// import ErrorHandler from "../utils/errorHandler.js";
// import bcrypt from "bcrypt";
// import getBuffer from "../utils/buffer.js";
// import axios from "axios";
// import jwt from "jsonwebtoken";
// import { forgotPasswordTemplate } from "../template.js";
// import { publishToTopic } from "../producer.js";
// import { redisClient } from "../index.js";

// // ==========================================
// // REGISTER USER
// // ==========================================

// export const registerUser = TryCatch(async (req, res, next) => {

//   try {

//     const { name, email, password, phoneNumber, role, bio } = req.body;

//     console.log("========== REGISTER CONTROLLER ==========");
//     console.log("BODY =>", req.body);
//     console.log("FILE =>", req.file);
//     console.log("EMAIL RECEIVED =>", email);
//     console.log("ROLE =>", role);

//     // Check required fields
//     if (!name || !email || !password || !phoneNumber || !role) {
//       throw new ErrorHandler(400, "Please fill all details");
//     }

//     console.log("All required fields received");

//     // Check role
//     if (!["recruiter", "jobseeker"].includes(role)) {
//       throw new ErrorHandler(400, "Invalid user role");
//     }

//     // Check existing user
//     console.log("Checking existing user...");

//     const existingUser = await sql`
//       SELECT user_id
//       FROM users
//       WHERE email = ${email}
//     `;

//     console.log("EXISTING USER =>", existingUser);
//     console.log("EXISTING USER LENGTH =>", existingUser.length);

//     if (existingUser.length > 0) {
//       throw new ErrorHandler(409, "User with this email already exists");
//     }

//     console.log("Email is available");

//     // Hash password
//     console.log("Hashing password...");

//     const hashPassword = await bcrypt.hash(password, 10);

//     console.log("Password hashed successfully");

//     let registeredUser;

//     // Recruiter registration
//     if (role === "recruiter") {

//       console.log("Registering recruiter...");

//       const [user] = await sql`
//         INSERT INTO users
//         (name, email, password, phone_number, role, bio)
//         VALUES
//         (${name}, ${email}, ${hashPassword}, ${phoneNumber}, ${role}, ${bio})
//         RETURNING
//         user_id,
//         name,
//         email,
//         phone_number,
//         role,
//         bio,
//         created_at
//       `;

//       registeredUser = user;

//       console.log("Recruiter registered:", registeredUser);
//     }

//     // Jobseeker registration
//     else if (role === "jobseeker") {

//       console.log("Registering jobseeker...");

//       const file = req.file;

//       if (!file) {
//         throw new ErrorHandler(
//           400,
//           "Resume file is required for jobseeker"
//         );
//       }

//       console.log("Resume received:", file.originalname);

//       const fileBuffer = getBuffer(file);

//       if (!fileBuffer || !fileBuffer.content) {
//         throw new ErrorHandler(500, "Failed to generate buffer");
//       }

//       console.log("Buffer generated successfully");
//       console.log("Uploading resume...");

//       if (!process.env.UPLOAD_SERVICE) {
//         throw new ErrorHandler(500, "UPLOAD_SERVICE is missing");
//       }

//       const { data } = await axios.post(
//         `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
//         {
//           buffer: fileBuffer.content,
//           mimetype: file.mimetype,
//         }
//       );

//       console.log("UPLOAD RESPONSE =>", data);

//       const [user] = await sql`
//         INSERT INTO users
//         (
//           name,
//           email,
//           password,
//           phone_number,
//           role,
//           bio,
//           resume,
//           resume_public_id
//         )
//         VALUES
//         (
//           ${name},
//           ${email},
//           ${hashPassword},
//           ${phoneNumber},
//           ${role},
//           ${bio},
//           ${data.url},
//           ${data.public_id}
//         )
//         RETURNING
//         user_id,
//         name,
//         email,
//         phone_number,
//         role,
//         bio,
//         resume,
//         resume_public_id,
//         created_at
//       `;

//       registeredUser = user;

//       console.log("Jobseeker registered:", registeredUser);
//     }

//     // Check registered user
//     if (!registeredUser) {
//       throw new ErrorHandler(500, "User registration failed");
//     }

//     // Generate JWT
//     console.log("Generating JWT token...");

//     const jwtSecret = process.env.JWT_SEC;

//     if (!jwtSecret) {
//       throw new ErrorHandler(500, "JWT secret is missing");
//     }

//     const token = jwt.sign(
//       { id: registeredUser.user_id },
//       jwtSecret,
//       {
//         expiresIn: "15d",
//       }
//     );

//     console.log("JWT generated successfully");
//     console.log("Registration completed successfully");

//     return res.status(201).json({
//       success: true,
//       message: "User registered successfully",
//       registeredUser,
//       token,
//     });

//   } catch (error: any) {

//     console.log("REGISTER ERROR =>", error);

//     if (error instanceof ErrorHandler) {
//       throw error;
//     }

//     if (error.code === "23505") {
//       throw new ErrorHandler(409, "User already exists");
//     }

//     throw error;
//   }

// });


// // ==========================================
// // LOGIN USER
// // ==========================================

// export const loginUser = TryCatch(async (req, res, next) => {

//   try {

//     const { email, password } = req.body;

//     console.log("========== LOGIN CONTROLLER ==========");
//     console.log("EMAIL RECEIVED =>", email);

//     // Check required fields
//     if (!email || !password) {
//       throw new ErrorHandler(400, "Please fill all details");
//     }

//     // Find user
//     console.log("Checking user in database...");

//     const user = await sql`
//       SELECT
//         u.user_id,
//         u.name,
//         u.email,
//         u.password,
//         u.phone_number,
//         u.role,
//         u.bio,
//         u.resume,
//         u.profile_pic,
//         u.subscription,
//         ARRAY_AGG(s.name) FILTER (
//           WHERE s.name IS NOT NULL
//         ) AS skills
//       FROM users u
//       LEFT JOIN user_skills us
//         ON u.user_id = us.user_id
//       LEFT JOIN skills s
//         ON us.skill_id = s.skill_id
//       WHERE u.email = ${email}
//       GROUP BY u.user_id;
//     `;

//     console.log("USER RESULT =>", user);
//     console.log("USER LENGTH =>", user.length);

//     // Check user exists
//     if (user.length === 0) {
//       throw new ErrorHandler(400, "Invalid credentials");
//     }

//     const userObject = user[0];

//     console.log("User found:", userObject.email);

//     // Compare password
//     console.log("Checking password...");

//     const matchPassword = await bcrypt.compare(
//       password,
//       userObject.password
//     );

//     if (!matchPassword) {
//       throw new ErrorHandler(400, "Invalid credentials");
//     }

//     console.log("Password matched successfully");

//     // Set skills
//     userObject.skills = userObject.skills || [];

//     // Remove password from response
//     delete userObject.password;

//     // Check JWT secret
//     const jwtSecret = process.env.JWT_SEC;

//     if (!jwtSecret) {
//       throw new ErrorHandler(500, "JWT secret is missing");
//     }

//     // Generate JWT
//     console.log("Generating JWT token...");

//     const token = jwt.sign(
//       { id: userObject.user_id },
//       jwtSecret,
//       {
//         expiresIn: "15d",
//       }
//     );

//     console.log("JWT generated successfully");
//     console.log("Login completed successfully");

//     // Send response
//     return res.status(200).json({
//       success: true,
//       message: "User logged in successfully",
//       userObject,
//       token,
//     });

//   } catch (error: any) {

//     console.log("LOGIN ERROR =>", error);

//     if (error instanceof ErrorHandler) {
//       throw error;
//     }

//     throw error;
//   }

// });



// export const forgotPassword = TryCatch(async(req , res , next) => {
//         const {email} = req.body;

//         if(!email) {
//               throw new ErrorHandler(400, "email is required");
//         }

//         const users=  await sql `SELECT user_id , email FROM users WHERE email = ${email}`;
        
//          if(users.length === 0) {
//               return res.json({
//                    message: "If that email exists , we have sent a reset link ",
//               });
//          }   

//       const user = users[0];


//       const resetToken = jwt.sign(
//         {
//           email: user.email, 
//           type: "reset",

//       },
      
//       process.env.JWT_SEC as string, 
//       {  expiresIn: "15m" }
    
//     );


//    const resetLink = `${process.env.Frontend_Url}/reset/${resetToken}`;

//    await redisClient.set(`forgot:${email}`,   resetToken , {
//             EX: 900,


//    });
   

//     const message = {
//          to: email,
//          subject: "RESET Your Password - hireheaven",
//          html:  forgotPasswordTemplate(resetLink),
//     };

//     publishToTopic("send-mail" , message).catch((error)=>{
//             console.error("failed to send message", error);
//     });


//       res.json({
//            message: "If that  email exists , we have sent a reset link",
//       });

// });


// export const resetPassword =  TryCatch(async(req,res,next)=>{
//                 const {token} = req.params;
//                 const {password} = req.body;

//                 let decoded: any;

//                 try {
//                     decoded = jwt.verify(token, process.env.JWT_SEC as string) 
//                 } 

//                 catch (error) {
//                        throw new ErrorHandler(400, "Expired token ");
//                 }

//                 if(decoded.type != "reset") {
//                       throw new ErrorHandler(400, "Invalid token type")
//                 }

//                 const email = decoded.email

//                  const stroredToken = await redisClient.get(`forgot:${email}`)

//                  if(!stroredToken || stroredToken != token) {
//                             throw new ErrorHandler(400, "token has been expired");
//                  }

                   
//                  const users = await sql`SELECT user_id FROM users WHERE email  =   ${email}`
                 
//                  if(users.length === 0) {
//                          throw new ErrorHandler(404, "User not found  ");
//                  }

//                  const user = users[0]

//                  const hashPassword = await bcrypt.hash(password , 10)

//                  await sql`UPDATE users SET password = ${hashPassword} WHERE user_id = ${user.user_id}`;

//                  await redisClient.del(`forgot:${email}`);

//                  res.json({message: "Password change succesfully "})

// });




// import { sql } from "../utils/db.js";
// import { TryCatch } from "../utils/TryCatch.js";
// import ErrorHandler from "../utils/errorHandler.js";
// import bcrypt from "bcrypt";
// import getBuffer from "../utils/buffer.js";
// import axios from "axios";
// import jwt from "jsonwebtoken";
// import { forgotPasswordTemplate } from "../template.js";
// import { publishToTopic } from "../producer.js";
// import { redisClient } from "../index.js";

// // ==========================================
// // HELPER: GET JWT SECRET
// // ==========================================

// const getJwtSecret = (): string => {
//     const secret = process.env.JWT_SEC;

//     if (!secret) {
//         throw new ErrorHandler(500, "JWT secret is missing");
//     }

//     return secret;
// };


// // ==========================================
// // REGISTER USER
// // ==========================================

// export const registerUser = TryCatch(async (req, res, next) => {

//     try {

//         const { name, email, password, phoneNumber, role, bio } = req.body;

//         // Check required fields
//         if (!name || !email || !password || !phoneNumber || !role) {
//             throw new ErrorHandler(400, "Please fill all details");
//         }

//         // Check role
//         if (!["recruiter", "jobseeker"].includes(role)) {
//             throw new ErrorHandler(400, "Invalid user role");
//         }

//         // Check existing user
//         const existingUser = await sql`
//             SELECT user_id
//             FROM users
//             WHERE email = ${email}
//         `;

//         if (existingUser.length > 0) {
//             throw new ErrorHandler(409, "User with this email already exists");
//         }

//         // Hash password
//         const hashPassword = await bcrypt.hash(password, 10);

//         let registeredUser;

//         // ======================================
//         // RECRUITER REGISTRATION
//         // ======================================

//         if (role === "recruiter") {

//             const [user] = await sql`
//                 INSERT INTO users
//                 (
//                     name,
//                     email,
//                     password,
//                     phone_number,
//                     role,
//                     bio
//                 )
//                 VALUES
//                 (
//                     ${name},
//                     ${email},
//                     ${hashPassword},
//                     ${phoneNumber},
//                     ${role},
//                     ${bio}
//                 )
//                 RETURNING
//                     user_id,
//                     name,
//                     email,
//                     phone_number,
//                     role,
//                     bio,
//                     created_at
//             `;

//             registeredUser = user;
//         }

//         // ======================================
//         // JOBSEEKER REGISTRATION
//         // ======================================

//         else if (role === "jobseeker") {

//             const file = req.file;

//             if (!file) {
//                 throw new ErrorHandler(
//                     400,
//                     "Resume file is required for jobseeker"
//                 );
//             }

//             const fileBuffer = getBuffer(file);

//             if (!fileBuffer || !fileBuffer.content) {
//                 throw new ErrorHandler(500, "Failed to generate buffer");
//             }

//             if (!process.env.UPLOAD_SERVICE) {
//                 throw new ErrorHandler(500, "UPLOAD_SERVICE is missing");
//             }

//             // Upload resume
//             const { data } = await axios.post(
//                 `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
//                 {
//                     buffer: fileBuffer.content,
//                     mimetype: file.mimetype
//                 }
//             );

//             if (!data?.url || !data?.public_id) {
//                 throw new ErrorHandler(500, "Resume upload failed");
//             }

//             // Save jobseeker
//             const [user] = await sql`
//                 INSERT INTO users
//                 (
//                     name,
//                     email,
//                     password,
//                     phone_number,
//                     role,
//                     bio,
//                     resume,
//                     resume_public_id
//                 )
//                 VALUES
//                 (
//                     ${name},
//                     ${email},
//                     ${hashPassword},
//                     ${phoneNumber},
//                     ${role},
//                     ${bio},
//                     ${data.url},
//                     ${data.public_id}
//                 )
//                 RETURNING
//                     user_id,
//                     name,
//                     email,
//                     phone_number,
//                     role,
//                     bio,
//                     resume,
//                     resume_public_id,
//                     created_at
//             `;

//             registeredUser = user;
//         }

//         if (!registeredUser) {
//             throw new ErrorHandler(500, "User registration failed");
//         }

//         // ======================================
//         // GENERATE JWT
//         // ======================================

//         const token = jwt.sign(
//             { id: registeredUser.user_id },
//             getJwtSecret(),
//             { expiresIn: "15d" }
//         );

//         return res.status(201).json({
//             success: true,
//             message: "User registered successfully",
//             registeredUser,
//             token
//         });

//     } catch (error: any) {

//         console.error("REGISTER ERROR:", error);

//         if (error instanceof ErrorHandler) {
//             throw error;
//         }

//         if (error?.code === "23505") {
//             throw new ErrorHandler(409, "User already exists");
//         }

//         throw error;
//     }

// });


// // ==========================================
// // LOGIN USER
// // ==========================================

// export const loginUser = TryCatch(async (req, res, next) => {

//     try {

//         const { email, password } = req.body;

//         // Check required fields
//         if (!email || !password) {
//             throw new ErrorHandler(400, "Please fill all details");
//         }

//         // Find user
//         const user = await sql`
//             SELECT
//                 u.user_id,
//                 u.name,
//                 u.email,
//                 u.password,
//                 u.phone_number,
//                 u.role,
//                 u.bio,
//                 u.resume,
//                 u.profile_pic,
//                 u.subscription,

//                 ARRAY_AGG(s.name) FILTER (
//                     WHERE s.name IS NOT NULL
//                 ) AS skills

//             FROM users u

//             LEFT JOIN user_skills us
//                 ON u.user_id = us.user_id

//             LEFT JOIN skills s
//                 ON us.skill_id = s.skill_id

//             WHERE u.email = ${email}

//             GROUP BY u.user_id;
//         `;

//         // Check user exists
//         if (user.length === 0) {
//             throw new ErrorHandler(400, "Invalid credentials");
//         }

//         const userObject = user[0];

//         // Compare password
//         const matchPassword = await bcrypt.compare(
//             password,
//             userObject.password
//         );

//         if (!matchPassword) {
//             throw new ErrorHandler(400, "Invalid credentials");
//         }

//         // Set skills
//         userObject.skills = userObject.skills || [];

//         // Remove password
//         delete userObject.password;

//         // Generate JWT
//         const token = jwt.sign(
//             { id: userObject.user_id },
//             getJwtSecret(),
//             { expiresIn: "15d" }
//         );

//         return res.status(200).json({
//             success: true,
//             message: "User logged in successfully",
//             userObject,
//             token
//         });

//     } catch (error: any) {

//         console.error("LOGIN ERROR:", error);

//         if (error instanceof ErrorHandler) {
//             throw error;
//         }

//         throw error;
//     }

// });


// // ==========================================
// // FORGOT PASSWORD
// // ==========================================

// export const forgotPassword = TryCatch(async (req, res, next) => {

//     const { email } = req.body;

//     if (!email) {
//         throw new ErrorHandler(400, "Email is required");
//     }

//     const jwtSecret = getJwtSecret();

//     // Find user
//     const users = await sql`
//         SELECT user_id, email
//         FROM users
//         WHERE email = ${email}
//     `;

//     // Same response whether user exists or not
//     if (users.length === 0) {
//         return res.status(200).json({
//             message: "If that email exists, we have sent a reset link"
//         });
//     }

//     const user = users[0];

//     // Generate reset token
//     const resetToken = jwt.sign(
//         {
//             email: user.email,
//             type: "reset"
//         },
//         jwtSecret,
//         {
//             expiresIn: "15m"
//         }
//     );

//     // Generate reset link
//     const frontendUrl = process.env.Frontend_Url;

//     if (!frontendUrl) {
//         throw new ErrorHandler(500, "Frontend URL is missing");
//     }

//     const resetLink = `${frontendUrl}/reset/${resetToken}`;

//     // Store token in Redis for 15 minutes
//     await redisClient.set(
//         `forgot:${email}`,
//         resetToken,
//         {
//             EX: 900
//         }
//     );

//     // Prepare email
//     const message = {
//         to: email,
//         subject: "RESET Your Password - hireheaven",
//         html: forgotPasswordTemplate(resetLink)
//     };

//     // Publish email message to Kafka
//     publishToTopic("send-mail", message).catch((error) => {
//         console.error("Failed to send reset email:", error);
//     });

//     return res.status(200).json({
//         message: "If that email exists, we have sent a reset link"
//     });

// });


// // ==========================================
// // RESET PASSWORD
// // ==========================================

// export const resetPassword = TryCatch(async (req, res, next) => {

//     // Get token and new password
//     const token = req.params.token;
//     const { password } = req.body;

//     // ======================================
//     // STEP 1: VALIDATE INPUT
//     // ======================================

//     if (typeof token !== "string" || !token) {
//         throw new ErrorHandler(400, "Invalid token");
//     }

//     if (
//         typeof password !== "string" ||
//         password.length < 8
//     ) {
//         throw new ErrorHandler(
//             400,
//             "Password must be at least 8 characters long"
//         );
//     }

//     // ======================================
//     // STEP 2: VERIFY JWT
//     // ======================================

//     const jwtSecret = getJwtSecret();

//     let decoded: any;

//     try {

//         decoded = jwt.verify(token, jwtSecret);

//     } catch (error) {

//         throw new ErrorHandler(400, "Invalid or expired token");

//     }

//     // Check decoded payload
//     if (
//         typeof decoded === "string" ||
//         decoded.type !== "reset" ||
//         typeof decoded.email !== "string"
//     ) {
//         throw new ErrorHandler(400, "Invalid token type");
//     }

//     const email = decoded.email;

//     // ======================================
//     // STEP 3: VERIFY REDIS TOKEN
//     // ======================================

//     const storedToken = await redisClient.get(`forgot:${email}`);

//     if (!storedToken || storedToken !== token) {
//         throw new ErrorHandler(400, "Token has expired or is invalid");
//     }

//     // ======================================
//     // STEP 4: FIND USER
//     // ======================================

//     const users = await sql`
//         SELECT user_id
//         FROM users
//         WHERE email = ${email}
//     `;

//     if (users.length === 0) {
//         throw new ErrorHandler(404, "User not found");
//     }

//     const user = users[0];

//     // ======================================
//     // STEP 5: HASH NEW PASSWORD
//     // ======================================

//     const hashPassword = await bcrypt.hash(password, 10);

//     // ======================================
//     // STEP 6: UPDATE PASSWORD
//     // ======================================

//     await sql`
//         UPDATE users
//         SET password = ${hashPassword}
//         WHERE user_id = ${user.user_id}
//     `;

//     // ======================================
//     // STEP 7: DELETE RESET TOKEN FROM REDIS
//     // ======================================

//     await redisClient.del(`forgot:${email}`);

//     return res.status(200).json({
//         success: true,
//         message: "Password changed successfully"
//     });

// });











import { sql } from "../utils/db.js";
import { TryCatch } from "../utils/TryCatch.js";
import ErrorHandler from "../utils/errorHandler.js";
import bcrypt from "bcrypt";
import getBuffer from "../utils/buffer.js";
import axios from "axios";
import jwt from "jsonwebtoken";
import { forgotPasswordTemplate } from "../template.js";
import { publishToTopic } from "../producer.js";
import { redisClient } from "../index.js";

// ==========================================
// HELPER: GET JWT SECRET
// ==========================================

const getJwtSecret = (): string => {
    const secret = process.env.JWT_SEC;

    if (!secret) {
        throw new ErrorHandler(500, "JWT secret is missing");
    }

    return secret;
};


// ==========================================
// REGISTER USER
// ==========================================

export const registerUser = TryCatch(async (req, res, next) => {

    try {

        const { name, email, password, phoneNumber, role, bio } = req.body;

        // Check required fields
        if (!name || !email || !password || !phoneNumber || !role) {
            throw new ErrorHandler(400, "Please fill all details");
        }

        // Check role
        if (!["recruiter", "jobseeker"].includes(role)) {
            throw new ErrorHandler(400, "Invalid user role");
        }

        // Check existing user
        const existingUser = await sql`
            SELECT user_id
            FROM users
            WHERE email = ${email}
        `;

        if (existingUser.length > 0) {
            throw new ErrorHandler(409, "User with this email already exists");
        }

        // Hash password
        const hashPassword = await bcrypt.hash(password, 10);

        let registeredUser;

        // ======================================
        // RECRUITER REGISTRATION
        // ======================================

        if (role === "recruiter") {

            const [user] = await sql`
                INSERT INTO users
                (
                    name,
                    email,
                    password,
                    phone_number,
                    role,
                    bio
                )
                VALUES
                (
                    ${name},
                    ${email},
                    ${hashPassword},
                    ${phoneNumber},
                    ${role},
                    ${bio}
                )
                RETURNING
                    user_id,
                    name,
                    email,
                    phone_number,
                    role,
                    bio,
                    created_at
            `;

            registeredUser = user;
        }

        // ======================================
        // JOBSEEKER REGISTRATION
        // ======================================

        else if (role === "jobseeker") {

            const file = req.file;

            if (!file) {
                throw new ErrorHandler(
                    400,
                    "Resume file is required for jobseeker"
                );
            }

            // Generate Data URI
            const fileBuffer = getBuffer(file);

            if (!fileBuffer || !fileBuffer.content) {
                throw new ErrorHandler(500, "Failed to generate buffer");
            }

            if (!process.env.UPLOAD_SERVICE) {
                throw new ErrorHandler(500, "UPLOAD_SERVICE is missing");
            }

            console.log("\n========== RESUME UPLOAD STARTED ==========");
            console.log("Original Name:", file.originalname);
            console.log("Mimetype:", file.mimetype);
            console.log("File Size:", file.size);
            console.log(
                "Data URI Prefix:",
                fileBuffer.content.substring(0, 40)
            );

            // Upload resume to Upload Service
            const { data } = await axios.post(
                `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
                {
                    buffer: fileBuffer.content,
                    mimetype: file.mimetype,
                    originalname: file.originalname
                },
                {
                    headers: {
                        "Content-Type": "application/json"
                    },
                    maxBodyLength: Infinity,
                    maxContentLength: Infinity
                }
            );

            console.log("\n========== RESUME UPLOAD RESPONSE ==========");
            console.log("Upload Success:", data?.success);
            console.log("Resume URL:", data?.url);
            console.log("Public ID:", data?.public_id);
            console.log("Resource Type:", data?.resource_type);
            console.log("Format:", data?.format);

            if (!data?.success || !data?.url || !data?.public_id) {
                throw new ErrorHandler(500, "Resume upload failed");
            }

            // Save jobseeker in database
            const [user] = await sql`
                INSERT INTO users
                (
                    name,
                    email,
                    password,
                    phone_number,
                    role,
                    bio,
                    resume,
                    resume_public_id
                )
                VALUES
                (
                    ${name},
                    ${email},
                    ${hashPassword},
                    ${phoneNumber},
                    ${role},
                    ${bio},
                    ${data.url},
                    ${data.public_id}
                )
                RETURNING
                    user_id,
                    name,
                    email,
                    phone_number,
                    role,
                    bio,
                    resume,
                    resume_public_id,
                    created_at
            `;

            registeredUser = user;
        }

        if (!registeredUser) {
            throw new ErrorHandler(500, "User registration failed");
        }

        // ======================================
        // GENERATE JWT
        // ======================================

        const token = jwt.sign(
            { id: registeredUser.user_id },
            getJwtSecret(),
            { expiresIn: "15d" }
        );

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            registeredUser,
            token
        });

    } catch (error: any) {

        console.error("REGISTER ERROR:", error);

        if (error instanceof ErrorHandler) {
            throw error;
        }

        if (error?.code === "23505") {
            throw new ErrorHandler(409, "User already exists");
        }

        throw error;
    }

});


// ==========================================
// LOGIN USER
// ==========================================

export const loginUser = TryCatch(async (req, res, next) => {

    try {

        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            throw new ErrorHandler(400, "Please fill all details");
        }

        // Find user
        const user = await sql`
            SELECT
                u.user_id,
                u.name,
                u.email,
                u.password,
                u.phone_number,
                u.role,
                u.bio,
                u.resume,
                u.profile_pic,
                u.subscription,

                ARRAY_AGG(s.name) FILTER (
                    WHERE s.name IS NOT NULL
                ) AS skills

            FROM users u

            LEFT JOIN user_skills us
                ON u.user_id = us.user_id

            LEFT JOIN skills s
                ON us.skill_id = s.skill_id

            WHERE u.email = ${email}

            GROUP BY u.user_id;
        `;

        // Check user exists
        if (user.length === 0) {
            throw new ErrorHandler(400, "Invalid credentials");
        }

        const userObject = user[0];

        // Compare password
        const matchPassword = await bcrypt.compare(
            password,
            userObject.password
        );

        if (!matchPassword) {
            throw new ErrorHandler(400, "Invalid credentials");
        }

        // Set skills
        userObject.skills = userObject.skills || [];

        // Remove password
        delete userObject.password;

        // Generate JWT
        const token = jwt.sign(
            { id: userObject.user_id },
            getJwtSecret(),
            { expiresIn: "15d" }
        );

        return res.status(200).json({
            success: true,
            message: "User logged in successfully",
            userObject,
            token
        });

    } catch (error: any) {

        console.error("LOGIN ERROR:", error);

        if (error instanceof ErrorHandler) {
            throw error;
        }

        throw error;
    }

});


// ==========================================
// FORGOT PASSWORD
// ==========================================

export const forgotPassword = TryCatch(async (req, res, next) => {

    const { email } = req.body;

    if (!email) {
        throw new ErrorHandler(400, "Email is required");
    }

    const jwtSecret = getJwtSecret();

    // Find user
    const users = await sql`
        SELECT user_id, email
        FROM users
        WHERE email = ${email}
    `;

    // Same response whether user exists or not
    if (users.length === 0) {
        return res.status(200).json({
            message: "If that email exists, we have sent a reset link"
        });
    }

    const user = users[0];

    // Generate reset token
    const resetToken = jwt.sign(
        {
            email: user.email,
            type: "reset"
        },
        jwtSecret,
        {
            expiresIn: "15m"
        }
    );

    // Generate reset link
    const frontendUrl = process.env.Frontend_Url;

    if (!frontendUrl) {
        throw new ErrorHandler(500, "Frontend URL is missing");
    }

    const resetLink = `${frontendUrl}/reset/${resetToken}`;

    // Store token in Redis for 15 minutes
    await redisClient.set(
        `forgot:${email}`,
        resetToken,
        {
            EX: 900
        }
    );

    // Prepare email
    const message = {
        to: email,
        subject: "RESET Your Password - hireheaven",
        html: forgotPasswordTemplate(resetLink)
    };

    // Publish email message to Kafka
    publishToTopic("send-mail", message).catch((error) => {
        console.error("Failed to send reset email:", error);
    });

    return res.status(200).json({
        message: "If that email exists, we have sent a reset link"
    });

});


// ==========================================
// RESET PASSWORD
// ==========================================

export const resetPassword = TryCatch(async (req, res, next) => {

    // Get token and new password
    const token = req.params.token;
    const { password } = req.body;

    // ======================================
    // STEP 1: VALIDATE INPUT
    // ======================================

    if (typeof token !== "string" || !token) {
        throw new ErrorHandler(400, "Invalid token");
    }

    if (
        typeof password !== "string" ||
        password.length < 8
    ) {
        throw new ErrorHandler(
            400,
            "Password must be at least 8 characters long"
        );
    }

    // ======================================
    // STEP 2: VERIFY JWT
    // ======================================

    const jwtSecret = getJwtSecret();

    let decoded: any;

    try {

        decoded = jwt.verify(token, jwtSecret);

    } catch (error) {

        throw new ErrorHandler(400, "Invalid or expired token");

    }

    // Check decoded payload
    if (
        typeof decoded === "string" ||
        decoded.type !== "reset" ||
        typeof decoded.email !== "string"
    ) {
        throw new ErrorHandler(400, "Invalid token type");
    }

    const email = decoded.email;

    // ======================================
    // STEP 3: VERIFY REDIS TOKEN
    // ======================================

    const storedToken = await redisClient.get(`forgot:${email}`);

    if (!storedToken || storedToken !== token) {
        throw new ErrorHandler(400, "Token has expired or is invalid");
    }

    // ======================================
    // STEP 4: FIND USER
    // ======================================

    const users = await sql`
        SELECT user_id
        FROM users
        WHERE email = ${email}
    `;

    if (users.length === 0) {
        throw new ErrorHandler(404, "User not found");
    }

    const user = users[0];

    // ======================================
    // STEP 5: HASH NEW PASSWORD
    // ======================================

    const hashPassword = await bcrypt.hash(password, 10);

    // ======================================
    // STEP 6: UPDATE PASSWORD
    // ======================================

    await sql`
        UPDATE users
        SET password = ${hashPassword}
        WHERE user_id = ${user.user_id}
    `;

    // ======================================
    // STEP 7: DELETE RESET TOKEN FROM REDIS
    // ======================================

    await redisClient.del(`forgot:${email}`);

    return res.status(200).json({
        success: true,
        message: "Password changed successfully"
    });

});
