// import { AuthenticatedRequest } from "../middlewares/auth.js";
// import { TryCatch } from "../utils/TryCatch.js";
// import { sql } from "../utils/db.js";
// import ErrorHandler from "../utils/errorHandler.js";


// export const myProfile = TryCatch(async(req: AuthenticatedRequest, res , next ) => {
//                const user = req.user;

//                res.json(user);


// });

// export const getUserProfile = TryCatch(async(req , res , next)=> {
//                 const {userId} = req.params;

//                   const users = await sql`
                
//                             SELECT
                
//                                 u.user_id,
//                                 u.name,
//                                 u.email,
//                                 u.phone_number,
//                                 u.role,
//                                 u.bio,
//                                 u.resume,
//                                 u.resume_public_id,
//                                 u.profile_pic,
//                                 u.profile_pic_public_id,
//                                 u.subscription,
                
//                                 COALESCE(
//                                     ARRAY_AGG(DISTINCT s.name)
//                                     FILTER (WHERE s.name IS NOT NULL),
//                                     ARRAY[]::text[]
//                                 ) AS skills
                
//                             FROM public.users AS u
                
//                             LEFT JOIN public.user_skills AS us
//                                 ON u.user_id = us.user_id
                
//                             LEFT JOIN public.skills AS s
//                                 ON us.skill_id = s.skill_id
                
//                             WHERE u.user_id = ${userId}
                
//                             GROUP BY u.user_id;
                
//                         `;



//              if (users.length === 0) {

//                  throw new ErrorHandler(404, "User not found"); 

//              }

//              const user = users[0];

//              user.skills = user.skills || [];

//              res.json(user);


           


// });





// export const updateUserProfile = TryCatch(async(req:AuthenticatedRequest, res) => {
//                   const user = req.user;

//                   if(!user) {
//                        throw new ErrorHandler(401, "Authentication required");
//                   }

//                  const  {name , phoneNumber , bio } = req.body;

//                  const newName = name || user.name;
//                  const newPhoneNumber = phoneNumber || user.phone_number;
//                  const newBio = bio || user.bio;



//                  const [updatedUser] = await sql`
//                     UPDATE users SET name = ${newName} , phone_number = ${newPhoneNumber} , bio = ${newBio} 
//                     WHERE user_id = ${user.user_id}
//                     RETURNING user_id , name , email , phone_number, bio  
//                  `;

//                  res.json({
//                        message: "profile updated successfully",
//                        updatedUser, 
//                  });




// })














// import type {
//     Response,
//     NextFunction
// } from "express";

// import type {
//     AuthenticatedRequest
// } from "../middlewares/auth.js";

// import { TryCatch } from "../utils/TryCatch.js";
// import { sql } from "../utils/db.js";
// import ErrorHandler from "../utils/errorHandler.js";

// import axios from "axios";
// import getBuffer from "../utils/buffer.js";


// export const myProfile = TryCatch(
//     async (req: AuthenticatedRequest, res: Response) => {

//         const user = req.user;

//         if (!user) {
//             throw new ErrorHandler(401, "Authentication required");
//         }

//         const [profile] = await sql`
//             SELECT
//                 user_id,
//                 name,
//                 email,
//                 phone_number,
//                 bio,
//                 resume,
//                 profile_pic,
//                 profile_pic_public_id,
//                 role,
//                 subscription,
//                 created_at
//             FROM public.users
//             WHERE user_id = ${user.user_id}
//         `;

//         if (!profile) {
//             throw new ErrorHandler(404, "User not found");
//         }

//         res.json({
//             success: true,
//             user: profile
//         });
//     }
// );


// export const getUserProfile = TryCatch(
//     async (req: AuthenticatedRequest, res: Response, next) => {

//          const userId = req.params.userId;
       

//         const [user] = await sql`
//             SELECT
//                 user_id,
//                 name,
//                 bio,
//                 profile_pic,
//                 resume
//             FROM public.users
//             WHERE user_id = ${userId}
//         `;

//         if (!user) {
//             throw new ErrorHandler(404, "User not found");
//         }


//         res.json({
//             success: true,
//             user
//         });
//     }
// );


// export const updateUserProfile = TryCatch(
//     async (req: AuthenticatedRequest, res: Response) => {

//         const user = req.user;

//         if (!user) {
//             throw new ErrorHandler(401, "Authentication required");
//         }

//         const { name, bio, phone_number } = req.body;

//         const [updatedUser] = await sql`
//             UPDATE public.users
//             SET
//                 name = COALESCE(${name ?? null}, name),
//                 bio = COALESCE(${bio ?? null}, bio),
//                 phone_number = COALESCE(${phone_number ?? null}, phone_number)
//             WHERE user_id = ${user.user_id}
//             RETURNING
//                 user_id,
//                 name,
//                 email,
//                 phone_number,
//                 bio,
//                 profile_pic;
//         `;

//         if (!updatedUser) {
//             throw new ErrorHandler(404, "User not found");
//         }

//         res.json({
//             success: true,
//             message: "Profile updated successfully",
//             user: updatedUser
//         });
//     }
// );


// export const updateProfilePic = TryCatch(
//     async (req: AuthenticatedRequest, res: Response) => {

//         const user = req.user;

//         if (!user) {
//             throw new ErrorHandler(401, "Authentication required");
//         }

//         const file = req.file;

//         if (!file) {
//             throw new ErrorHandler(400, "No image file provided");
//         }

//         // Incoming authorization header
//         const authHeader = req.headers.authorization;

//         if (!authHeader) {
//             throw new ErrorHandler(401, "Authorization header missing");
//         }

//         // Old image public ID
//         const oldPublicId = user.profile_pic_public_id;

//         // Generate file buffer
//         const fileBuffer = getBuffer(file);

//         if (!fileBuffer || !fileBuffer.content) {
//             throw new ErrorHandler(500, "Failed to generate buffer");
//         }

//         // Send image to Upload Service
//         const { data: uploadResult } = await axios.post(
//             `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
//             {
//                 buffer: fileBuffer.content,
//                 public_id: oldPublicId
//             },
//             {
//                 headers: {
//                     Authorization: authHeader
//                 }
//             }
//         );

//         // Validate Upload Service response
//         if (!uploadResult?.url || !uploadResult?.public_id) {
//             throw new ErrorHandler(
//                 500,
//                 "Invalid response from Upload Service"
//             );
//         }

//         // Update profile picture in Neon DB
//         const [updatedUser] = await sql`
//             UPDATE public.users
//             SET
//                 profile_pic = ${uploadResult.url},
//                 profile_pic_public_id = ${uploadResult.public_id}
//             WHERE user_id = ${user.user_id}
//             RETURNING
//                 user_id,
//                 name,
//                 profile_pic,
//                 profile_pic_public_id;
//         `;

//         if (!updatedUser) {
//             throw new ErrorHandler(404, "User not found");
//         }

//         res.json({
//             success: true,
//             message: "Profile picture updated successfully",
//             user: updatedUser
//         });
//     }
// );



























import type { Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.js";

import { TryCatch } from "../utils/TryCatch.js";
import { sql } from "../utils/db.js";
import ErrorHandler from "../utils/errorHandler.js";

import axios from "axios";
import getBuffer from "../utils/buffer.js";


// Get logged-in user's profile
export const myProfile = TryCatch(
    async (req: AuthenticatedRequest, res: Response) => {

        const user = req.user;

        if (!user) {
            throw new ErrorHandler(401, "Authentication required");
        }

        const [profile] = await sql`
            SELECT
                u.user_id,
                u.name,
                u.email,
                u.phone_number,
                u.bio,
                u.resume,
                u.resume_public_id,
                u.profile_pic,
                u.profile_pic_public_id,
                u.role,
                u.subscription,
                u.created_at,
                COALESCE(
                    (
                        SELECT json_agg(s.name ORDER BY s.name)
                        FROM public.user_skills us
                        JOIN public.skills s
                            ON s.skill_id = us.skill_id
                        WHERE us.user_id = u.user_id
                    ),
                    '[]'::json
                ) AS skills
            FROM public.users u
            WHERE u.user_id = ${user.user_id}
        `;

        if (!profile) {
            throw new ErrorHandler(404, "User not found");
        }

        res.json({
            success: true,
            user: profile
        });
    }
);


// Get profile by user ID
export const getUserProfile = TryCatch(
    async (req: AuthenticatedRequest, res: Response) => {

        const userId = req.params.userId;

        const [user] = await sql`
            SELECT
                u.user_id,
                u.name,
                u.email,
                u.phone_number,
                u.bio,
                u.resume,
                u.resume_public_id,
                u.profile_pic,
                u.profile_pic_public_id,
                u.role,
                u.subscription,
                u.created_at,
                COALESCE(
                    (
                        SELECT json_agg(s.name ORDER BY s.name)
                        FROM public.user_skills us
                        JOIN public.skills s
                            ON s.skill_id = us.skill_id
                        WHERE us.user_id = u.user_id
                    ),
                    '[]'::json
                ) AS skills
            FROM public.users u
            WHERE u.user_id = ${userId}
        `;

        if (!user) {
            throw new ErrorHandler(404, "User not found");
        }

        res.json({
            success: true,
            user
        });
    }
);


// // Update logged-in user's profile
// export const updateUserProfile = TryCatch(
//     async (req: AuthenticatedRequest, res: Response) => {

//         const user = req.user;

//         if (!user) {
//             throw new ErrorHandler(401, "Authentication required");
//         }

//         const { name, bio, phone_number } = req.body;

//         const [updatedUser] = await sql`
//             UPDATE public.users
//             SET
//                 name = COALESCE(${name ?? null}, name),
//                 bio = COALESCE(${bio ?? null}, bio),
//                 phone_number = COALESCE(${phone_number ?? null}, phone_number)
//             WHERE user_id = ${user.user_id}
//             RETURNING
//                 user_id,
//                 name,
//                 email,
//                 phone_number,
//                 bio,
//                 profile_pic;
//         `;

//         if (!updatedUser) {
//             throw new ErrorHandler(404, "User not found");
//         }

//         res.json({
//             success: true,
//             message: "Profile updated successfully",
//             user: updatedUser
//         });
//     }
// );




export const updateUserProfile = TryCatch(
    async (req: AuthenticatedRequest, res: Response) => {

        const user = req.user;

        if (!user) {
            throw new ErrorHandler(401, "Authentication required");
        }

        console.log("Update Profile Body:", req.body);

        const { name, bio, phone_number, phoneNumber } = req.body;

        const finalPhoneNumber = phone_number ?? phoneNumber ?? null;

        const [updatedUser] = await sql`
            UPDATE public.users
            SET
                name = COALESCE(${name ?? null}, name),
                bio = COALESCE(${bio ?? null}, bio),
                phone_number = COALESCE(${finalPhoneNumber}, phone_number)
            WHERE user_id = ${user.user_id}
            RETURNING
                user_id,
                name,
                email,
                phone_number,
                bio,
                profile_pic;
        `;

        if (!updatedUser) {
            throw new ErrorHandler(404, "User not found");
        }

        res.json({
            success: true,
            message: "Profile updated successfully",
            user: updatedUser
        });
    }
);





// // Update profile picture
// export const updateProfilePic = TryCatch(
//     async (req: AuthenticatedRequest, res: Response) => {

//         const user = req.user;

//         if (!user) {
//             throw new ErrorHandler(401, "Authentication required");
//         }

//         const file = req.file;

//         if (!file) {
//             throw new ErrorHandler(400, "No image file provided");
//         }

//         const authHeader = req.headers.authorization;

//         if (!authHeader) {
//             throw new ErrorHandler(401, "Authorization header missing");
//         }

//         const oldPublicId = user.profile_pic_public_id;

//         const fileBuffer = getBuffer(file);

//         if (!fileBuffer || !fileBuffer.content) {
//             throw new ErrorHandler(500, "Failed to generate buffer");
//         }

//         const { data: uploadResult } = await axios.post(
//             `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
//             {
//                 buffer: fileBuffer.content,
//                 public_id: oldPublicId
//             },
//             {
//                 headers: {
//                     Authorization: authHeader
//                 }
//             }
//         );

//         if (!uploadResult?.url || !uploadResult?.public_id) {
//             throw new ErrorHandler(
//                 500,
//                 "Invalid response from Upload Service"
//             );
//         }

//         const [updatedUser] = await sql`
//             UPDATE public.users
//             SET
//                 profile_pic = ${uploadResult.url},
//                 profile_pic_public_id = ${uploadResult.public_id}
//             WHERE user_id = ${user.user_id}
//             RETURNING
//                 user_id,
//                 name,
//                 profile_pic,
//                 profile_pic_public_id;
//         `;

//         if (!updatedUser) {
//             throw new ErrorHandler(404, "User not found");
//         }

//         res.json({
//             success: true,
//             message: "Profile picture updated successfully",
//             user: updatedUser
//         });
//     }
// );




export const updateProfilePic = TryCatch(
    async (req: AuthenticatedRequest, res: Response) => {

        const user = req.user;

        if (!user) {
            throw new ErrorHandler(401, "Authentication required");
        }

        const file = req.file;

        if (!file) {
            throw new ErrorHandler(400, "No image file provided");
        }

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            throw new ErrorHandler(401, "Authorization header missing");
        }

        const oldPublicId = user.profile_pic_public_id;

        const fileBuffer = getBuffer(file);

        if (!fileBuffer || !fileBuffer.content) {
            throw new ErrorHandler(500, "Failed to generate buffer");
        }

        const { data: uploadResult } = await axios.post(
            `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
            {
                buffer: fileBuffer.content.split(",")[1],
                public_id: oldPublicId,
                mimetype: file.mimetype
            },
            {
                headers: {
                    Authorization: authHeader
                }
            }
        );

        if (!uploadResult?.url || !uploadResult?.public_id) {
            throw new ErrorHandler(
                500,
                "Invalid response from Upload Service"
            );
        }

        const [updatedUser] = await sql`
            UPDATE public.users
            SET
                profile_pic = ${uploadResult.url},
                profile_pic_public_id = ${uploadResult.public_id}
            WHERE user_id = ${user.user_id}
            RETURNING
                user_id,
                name,
                profile_pic,
                profile_pic_public_id;
        `;

        if (!updatedUser) {
            throw new ErrorHandler(404, "User not found");
        }

        res.json({
            success: true,
            message: "Profile picture updated successfully",
            user: updatedUser
        });
    }
);



export const updateResume = TryCatch(
    async (req: AuthenticatedRequest, res: Response) => {

        const user = req.user;

        if (!user) {
            throw new ErrorHandler(401, "Authentication required");
        }

        const file = req.file;

        if (!file) {
            throw new ErrorHandler(400, "No pdf file provided");
        }

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            throw new ErrorHandler(401, "Authorization header missing");
        }

        const oldPublicId = user.resume_public_id;

        const fileBuffer = getBuffer(file);

        if (!fileBuffer || !fileBuffer.content) {
            throw new ErrorHandler(500, "Failed to generate buffer");
        }

        // Send complete Data URI, same as register controller
        const { data: uploadResult } = await axios.post(
            `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
            {
                buffer: fileBuffer.content,
                public_id: oldPublicId,
                mimetype: file.mimetype,
                originalname: file.originalname
            },
            {
                headers: {
                    Authorization: authHeader,
                    "Content-Type": "application/json"
                },
                maxBodyLength: Infinity,
                maxContentLength: Infinity
            }
        );

        if (
            !uploadResult?.success ||
            !uploadResult?.url ||
            !uploadResult?.public_id
        ) {
            throw new ErrorHandler(
                500,
                "Resume upload failed"
            );
        }

        const [updatedUser] = await sql`
            UPDATE public.users
            SET
                resume = ${uploadResult.url},
                resume_public_id = ${uploadResult.public_id}
            WHERE user_id = ${user.user_id}
            RETURNING
                user_id,
                name,
                resume
        `;

        if (!updatedUser) {
            throw new ErrorHandler(404, "User not found");
        }

        res.json({
            success: true,
            message: "Resume updated successfully",
            user: updatedUser
        });
    }
);




export const addSkillToUser = TryCatch(
    async(req:AuthenticatedRequest , res)=>{
           const userId = req.user?.user_id;
           const {skillName} = req.body;

           if(! skillName || skillName.trim() == "") {
              throw new ErrorHandler(400, "Please provide a skill name");
           }

           let wasSkillAdded = false



           try {
                 await sql `BEGIN`;

                 const users = await sql`SELECT user_id FROM users WHERE user_id = ${userId} `;

                 if(users.length === 0) {
                      throw new ErrorHandler(404, "User not found. ");
                 }

                 const [skill] = await sql`INSERT INTO skills  (name) VALUES  (${skillName.trim()})  ON CONFLICT (name)  DO 
                 UPDATE SET name = EXCLUDED.name RETURNING skill_id `;


                 const skillId = skill.skill_id;

                 const insertionResult = await sql`
                     INSERT INTO user_skills (user_id, skill_id ) VALUES (${userId}, ${skillId}) ON CONFLICT (user_id , skill_id)  DO 
                 NOTHING RETURNING user_id
                 `;

                 if(insertionResult.length>0) {
                       wasSkillAdded = true 
                 }

                 await sql `COMMIT `;


           }  catch (error) {
                  await sql`ROLLBACK`;
                  throw error;
           }

           if(!wasSkillAdded) {
                return res.status(200).json({
                       message: "User already possesses this skill ",
                });
           }

           res.json({
                message: `Skill ${skillName.trim()} is added successfully `,
           });


});



export const deleteSkillFromUser = TryCatch(
    async(req:AuthenticatedRequest , res)=> {

        const user = req.user;

        if(!user) {
            throw new ErrorHandler(401 , "Authentication Required");
        }


        const {skillName} = req.body;


           if(! skillName || skillName.trim() == "") {
              throw new ErrorHandler(400, "Please provide a skill name");
           }

           const result = await sql`
           DELETE FROM user_skills WHERE user_id = ${user.user_id} 
           AND  skill_id  = (SELECT skill_id FROM skills WHERE  name = ${skillName.trim()})
           
           RETURNING user_id;
           
           
           `;

           if(result.length === 0) {
               throw new ErrorHandler(404, `Skill ${skillName.trim() }  was not found `);
           }

           res.json({
                 message: `Skill ${skillName.trim()} was deleted successfully `,
           })

       
});


export const applyForJob = TryCatch(async(req: AuthenticatedRequest, res) => {
       const user = req.user;

       if(!user) {
         throw new ErrorHandler(401, "Authentication required");
       }
      
       if(user.role !== "jobseeker") {
            throw new ErrorHandler(403 , "Forbidden you are not allowed for  this api ");
       }

       const applicant_id = user.user_id;

       const resume = user.resume;

       if(!resume) {
           throw new ErrorHandler(400, "you need to add resume in your profile to apply for this job") 
       }

        const {job_id} = req.body;

        if(!job_id) {
              throw new ErrorHandler(400 , "job id is required  ");
        }

        const [job] = await sql`SELECT  is_active FROM jobs WHERE job_id = ${job_id} `;

        if(!job) {
            throw new ErrorHandler(404, "No jobs with this id");
        }

        if(!job.is_active) {
               throw new ErrorHandler(400, "Job is not active ");
        }

        // not payment
      
        // const now = Date.now()

        // const subTime = req.user?.subscription ? new  Date(req.user.subscription).getTime() : 0;

        //  const isSubscribed = subTime > now;

         //not payment 

         let newApplication;

         try {
             [newApplication] = await sql`INSERT INTO applications (job_id , applicant_id ,
             applicant_email , resume , subscribed ) VALUES (${job_id}, ${applicant_id} , ${user?.email} ,
               ${resume}, false) `;

                //  ${resume}, ${isSubscribed}) `
         } 
         
         catch (error:any) {
                 if(error.code == "23505")  {
                       throw new ErrorHandler(409, "You have already applied to this job.");
                 }
                 throw error;
         }

         res.json({
            message: "Applied  for job successfully ",
            application: newApplication,
         })



});


export const getAllaplications = TryCatch(async(req:AuthenticatedRequest, res) => {
          const applications  = await sql`
            SELECT a.* , j.title  AS job_title , j.salary AS job_salary , j.location AS job_location 
            FROM applications a JOIN jobs j ON a.job_id  = j.job_id WHERE a.applicant_id = ${req.user?.user_id} 

          `;

          res.json(applications);
});