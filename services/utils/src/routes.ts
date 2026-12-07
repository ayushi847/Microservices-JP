 
 
//  import express from 'express' 
// import cloudinary from 'cloudinary' 
 
//  const router = express.Router(); 
 
 
//  router.post("/upload", async(req,res)=>{ 
//          try { 
//                const {buffer, public_id} = req.body; 
 
//               if(public_id) { 
//                       await cloudinary.v2.uploader.destroy(public_id) 
//                } 
 
//        //   console.log(buffer?.substring(0, 50));
 
//           const cloud = await cloudinary.v2.uploader.upload(buffer); 

           
//                res.json({ 
//                      url: cloud.secure_url, 
//                     public_id: cloud.public_id, 
//             }); 
 
 
 
//          }  catch (error: any) { 
//                 res.status(500).json({ 
//                           message: error.message 
//                   }) 
//          } 
//  }) 
 
//  export default router; 
 




// import express, { Request, Response } from "express";
// import { v2 as cloudinary } from "cloudinary";

// const router = express.Router();

// router.post("/upload", async (req: Request, res: Response) => {
//   try {
//     const { buffer, public_id, mimetype } = req.body;

//     console.log("\n========== UPLOAD REQUEST ==========");
//     console.log("public_id:", public_id);
//     console.log("buffer exists:", !!buffer);
//     console.log("buffer length:", buffer?.length);

//     if (!buffer) {
//       return res.status(400).json({
//         success: false,
//         message: "Buffer not received",
//       });
//     }

 

//     // Delete old file if exists
//     if (public_id) {
//       try {
//         console.log("Deleting old file:", public_id);
//         const destroyResult = await cloudinary.uploader.destroy(public_id);
//         console.log("Destroy Result:", destroyResult);
//       } catch (destroyError) {
//         console.log("===== DESTROY ERROR =====");
//         console.error(destroyError);
//       }
//     }

//     console.log("Uploading to Cloudinary...");

//     // Convert buffer to proper data URI
//     const dataUri = `data:${mimetype || "application/pdf"};base64,${buffer}`;

//     // const cloud = await cloudinary.uploader.upload(dataUri, {
//     //   resource_type: "raw", // PDF ke liye correct
//     //   upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET, // unsigned preset use karo
//     // });

//     const cloud = await cloudinary.uploader.upload(buffer, {
//   resource_type: "raw",
//   upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET,
// });


//     console.log("===== UPLOAD SUCCESS =====");
//     console.log("URL:", cloud.secure_url);
//     console.log("PUBLIC_ID:", cloud.public_id);

//     return res.status(200).json({
//       success: true,
//       url: cloud.secure_url,
//       public_id: cloud.public_id,
//     });
//   } catch (error: any) {
//     console.log("===== FULL ERROR =====");
//     console.error(error);
//     return res.status(500).json({
//       success: false,
//       message: error?.message || "Unknown Error",
//       http_code: error?.http_code || 500,
//     });
//   }
// });

// export default router;


import express, { Request, Response } from "express";
import { v2 as cloudinary } from "cloudinary";

const router = express.Router();

router.post("/upload", async (req: Request, res: Response) => {
    try {
        const { buffer, public_id, mimetype, originalname } = req.body;

        console.log("\n========== UPLOAD REQUEST ==========");
        console.log("public_id:", public_id);
        console.log("mimetype:", mimetype);
        console.log("originalname:", originalname);
        console.log("buffer exists:", !!buffer);

        if (!buffer || typeof buffer !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid buffer not received",
            });
        }

        // 1. Support both Data URI and plain Base64
        let finalMimeType = mimetype;
        let base64Data = buffer;

        if (buffer.startsWith("data:")) {
            const match = buffer.match(
                /^data:([^;]+);base64,([\s\S]+)$/
            );

            if (!match) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Data URI format",
                });
            }

            finalMimeType = finalMimeType || match[1];
            base64Data = match[2];
        }

        if (!finalMimeType) {
            return res.status(400).json({
                success: false,
                message: "Mimetype is required",
            });
        }

        // 2. Clean Base64
        base64Data = base64Data.replace(/\s/g, "");

        // 3. Validate Base64
        const fileBuffer = Buffer.from(base64Data, "base64");

        if (!fileBuffer.length) {
            return res.status(400).json({
                success: false,
                message: "Uploaded file is empty",
            });
        }

        // 4. Validate PDF signature
        if (finalMimeType === "application/pdf") {
            const pdfSignature = fileBuffer
                .subarray(0, 5)
                .toString();

            if (pdfSignature !== "%PDF-") {
                console.log("Invalid PDF signature:", pdfSignature);

                return res.status(400).json({
                    success: false,
                    message: "Invalid PDF file. Base64 data is corrupted.",
                });
            }
        }

        // 5. Determine Cloudinary resource type
        let resourceType: "image" | "video" | "raw" = "raw";

        if (finalMimeType.startsWith("image/")) {
            resourceType = "image";
        } else if (finalMimeType.startsWith("video/")) {
            resourceType = "video";
        }

        console.log("Final MIME Type:", finalMimeType);
        console.log("Resource Type:", resourceType);
        console.log("File Size:", fileBuffer.length, "bytes");
        console.log("PDF Signature:", fileBuffer.subarray(0, 5).toString());

        // 6. Delete old asset if public_id exists
        if (public_id) {
            try {
                const destroyResult = await cloudinary.uploader.destroy(
                    public_id,
                    {
                        resource_type: resourceType,
                    }
                );

                console.log("Destroy Result:", destroyResult);
            } catch (destroyError) {
                console.error("Destroy Error:", destroyError);
            }
        }

        // 7. Reconstruct valid Data URI
        const dataUri = `data:${finalMimeType};base64,${base64Data}`;

        console.log("Data URI Prefix:", dataUri.substring(0, 40));
        console.log("Uploading to Cloudinary...");

        // 8. Upload to Cloudinary
        const cloud = await cloudinary.uploader.upload(dataUri, {
            resource_type: resourceType,
            upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET,

            // Preserve PDF extension for raw uploads
            ...(resourceType === "raw" && originalname
                ? {
                    public_id: originalname.replace(/\.[^/.]+$/, ""),
                    format: finalMimeType === "application/pdf" ? "pdf" : undefined,
                }
                : {}),
        });

        console.log("\n========== UPLOAD SUCCESS ==========");
        console.log("URL:", cloud.secure_url);
        console.log("PUBLIC ID:", cloud.public_id);
        console.log("Resource Type:", cloud.resource_type);
        console.log("Format:", cloud.format);

        return res.status(200).json({
            success: true,
            url: cloud.secure_url,
            public_id: cloud.public_id,
            resource_type: cloud.resource_type,
            format: cloud.format,
        });

    } catch (error: any) {
        console.error("\n========== CLOUDINARY UPLOAD ERROR ==========");
        console.error("Message:", error?.message);
        console.error("HTTP Code:", error?.http_code);
        console.error("Full Error:", error);

        return res.status(500).json({
            success: false,
            message: error?.message || "Cloudinary upload failed",
            http_code: error?.http_code || 500,
        });
    }
});


// import {GoogleGenAI} from "@google/genai" 
// import dotenv from 'dotenv'

// dotenv.config();



// const ai = new GoogleGenAI({ apiKey: process.env.API_KEY_GEMINI });  


// router.post("/career", async(req , res)=>{
//        try {
//             const { skills } = req.body;   

//             if(!skills) {
//                   return res.status(400).json({
//                         message: "Skills Required",
//                   });
//             }



//   const prompt = `
// Based on the following skills: ${skills}.
// Please act as a career advisor and generate a career path suggestion.
// Your entire response must be in a valid JSON format. Do not include any text or markdown
// formatting outside of the JSON structure.
// The JSON object should have the following structure:
// {
// "summary": "A brief, encouraging summary of the user's skill set and their general job
// title.",
// "jobOptions": [
// {
// "title": "The name of the job role.",
// "responsibilities": "A description of what the user would do in this role.",
// "why": "An explanation of why this role is a good fit for their skills."
// }
// ],
// "skillsToLearn": [
// {
// "category": "A general category for skill improvement (e.g., 'Deepen Your Existing Stack
// Mastery', 'DevOps & Cloud').",
// "skills": [
// {
// "title": "The name of the skill to learn.",
// "why": "Why learning this skill is important.",
// "how": "Specific examples of how to learn or apply this skill."
// }
// ]
// }
// ],
// "learningApproach": {
// "title": "How to Approach Learning",
// "points": ["A bullet point list of actionable advice for learning."]
// }
// }
// `;


// const response = await ai.models.generateContent({
//         model:"gemini-3.7-flash",
//         contents: prompt,
// });

// let jsonResponse ;

// try {
//        const rawText = response.text?.replace(/```json/g, "").replace(/```/g, "").trim(); 

//        if(!rawText) {
//            throw new Error("Ai did not return a valid text response.");
//        }

//        jsonResponse = JSON.parse(rawText);
// }

// catch (error) {
//        return res.status(500).json({
//               message:"Ai returned response that was not valid JSON ",
//               rawResponse: response.text,
//        });
// }

// res.json(jsonResponse);

//        }
//        catch (error: any) {
//               res.status(500).json({
//                     message: error.message, 
//               }); 
//        }

      


// })

// export default router;





// import Groq from "groq-sdk"
// import dotenv from 'dotenv'

// dotenv.config();


// const ai = new Groq({
//        apiKey: process.env.GROQ_API_KEY
// });


// router.post("/career", async(req , res)=>{
//        try {
//             const { skills } = req.body;

//             if(!skills) {
//                   return res.status(400).json({
//                         message: "Skills Required",
//                   });
//             }



//   const prompt = `
// Based on the following skills: ${skills}.
// Please act as a career advisor and generate a career path suggestion.
// Your entire response must be in a valid JSON format. Do not include any text or markdown
// formatting outside of the JSON structure.
// The JSON object should have the following structure:
// {
// "summary": "A brief, encouraging summary of the user's skill set and their general job
// title.",
// "jobOptions": [
// {
// "title": "The name of the job role.",
// "responsibilities": "A description of what the user would do in this role.",
// "why": "An explanation of why this role is a good fit for their skills."
// }
// ],
// "skillsToLearn": [
// {
// "category": "A general category for skill improvement (e.g., 'Deepen Your Existing Stack
// Mastery', 'DevOps & Cloud').",
// "skills": [
// {
// "title": "The name of the skill to learn.",
// "why": "Why learning this skill is important.",
// "how": "Specific examples of how to learn or apply this skill."
// }
// ]
// }
// ],
// "learningApproach": {
// "title": "How to Approach Learning",
// "points": ["A bullet point list of actionable advice for learning."]
// }
// }
// `;



// const response = await ai.chat.completions.create({
//         model: "openai/gpt-oss-20b",
//         messages: [
//               {
//                     role: "user",
//                     content: prompt,
//               }
//         ],
//         response_format: {
//               type: "json_object",
//         },
// });



// let jsonResponse ;

// try {
//        const rawText = response.choices[0]?.message?.content?.replace(/```json/g, "").replace(/```/g, "").trim();

//        if(!rawText) {
//            throw new Error("Ai did not return a valid text response.");
//        }

//        jsonResponse = JSON.parse(rawText);
// }

// catch (error) {
//        console.error("JSON Parsing Error:", error);

//        return res.status(500).json({
//               message:"Ai returned response that was not valid JSON ",
//               rawResponse: response.choices[0]?.message?.content,
//        });
// }

// return res.json(jsonResponse);

//        }
//        catch (error: any) {
//               console.error("Groq API Error:", error);

//               res.status(error.status || 500).json({
//                     message: error.message,
//               });
//        }

// })


// import { PDFParse } from "pdf-parse";

// dotenv.config();

// const ai = new Groq({
//        apiKey: process.env.GROQ_API_KEY
// });


// router.post("/resume-analyser", async(req , res)=>{
//        try {
//              const {pdfBase64} = req.body;


//              if(!pdfBase64){
//                       return res.status(400).json({message: "PDF data is required"});
//              }


//              // Convert Base64 data into PDF Buffer

//              const base64Data = pdfBase64
//                     .replace(/^data:application\/pdf;base64,/i, "")
//                     .replace(/\s/g, "");

//              const pdfBuffer = Buffer.from(base64Data, "base64");


//              // Check whether uploaded file is a valid PDF

//              if(pdfBuffer.subarray(0, 4).toString() !== "%PDF"){
//                     return res.status(400).json({
//                            message: "Invalid PDF file"
//                     });
//              }


//              // Extract text from PDF

//              const parser = new PDFParse({
//                     data: pdfBuffer
//              });

//              let resumeText = "";

//              try {
//                     const pdfData = await parser.getText();
//                     resumeText = pdfData.text;
//              }

//              finally {
//                     await parser.destroy();
//              }


//              if(!resumeText || !resumeText.trim()){
//                     return res.status(400).json({
//                            message: "No readable text found in PDF. Please upload a text-based PDF."
//                     });
//              }


//              const prompt = `
// You are an expert ATS (Applicant Tracking System) analyzer. Analyze the following resume
// and provide:
// 1. An ATS compatibility score (0-100)
// 2. Detailed suggestions to improve the resume for better ATS performance
// Your entire response must be in valid JSON format. Do not include any text or markdown
// formatting outside of the JSON structure.
// The JSON object should have the following structure:

// {
// "atsScore": 85,
// "scoreBreakdown": {
// "formatting": {
// "score": 90,
// "feedback": "Brief feedback on formatting"
// },
// "keywords": {
// "score": 80,
// "feedback": "Brief feedback on keyword usage"
// },
// "structure": {
// "score": 85,
// "feedback": "Brief feedback on resume structure"
// },
// "readability": {
// "score": 88,
// "feedback": "Brief feedback on readability"
// }
// },
// "suggestions": [
// {
// "category": "Category name (e.g., 'Formatting', 'Content', 'Keywords',
// 'Structure')",
// "issue": "Description of the issue found",
// "recommendation": "Specific actionable recommendation to fix it",
// "priority": "high/medium/low"
// }
// ],
// "strengths": [
// "List of things the resume does well for ATS"
// ],
// "summary": "A brief 2-3 sentence summary of the overall ATS performance"
// }
// Focus on:
// - File format and structure compatibility
// - Proper use of standard section headings
// - Keyword optimization
// - Formatting issues (tables, columns, graphics, special characters)
// - Contact information placement
// - Date formatting
// - Use of action verbs and quantifiable achievements
// - Section organization and flow
// `;


//              // Add extracted resume text to the original prompt

//              const fullPrompt = `
// ${prompt}

// RESUME CONTENT:

// ${resumeText}
// `;


//              // Send extracted resume text to Groq

//              const response = await ai.chat.completions.create({
//                     model: "openai/gpt-oss-20b",

//                     messages: [
//                            {
//                                   role: "user",
//                                   content: fullPrompt,
//                            }
//                     ],

//                     response_format: {
//                            type: "json_object",
//                     },
//              });


//              let jsonResponse;

//              try {
//                     const rawText = response.choices[0]?.message?.content?.trim();

//                     if(!rawText) {
//                            throw new Error("AI did not return a valid text response.");
//                     }

//                     jsonResponse = JSON.parse(rawText);
//              }


//              catch (error: any) {
//                     return res.status(500).json({
//                            message: "AI returned response that was not valid JSON",
//                            error: error.message,
//                     });
//              }


//              return res.json(jsonResponse);


//        }

//        catch (error: any) {
//               console.error("Resume Analyser Error:", error);

//               return res.status(500).json({
//                     message: error.message,
//               });
//        }
// })

// export default router;








import Groq from "groq-sdk";
import dotenv from "dotenv";
import { PDFParse } from "pdf-parse";

dotenv.config();


const ai = new Groq({
       apiKey: process.env.GROQ_API_KEY
});


// ================= CAREER ROUTE =================


router.post("/career", async(req , res)=>{
       try {
            const { skills } = req.body;

            if(!skills) {
                  return res.status(400).json({
                        message: "Skills Required",
                  });
            }



  const prompt = `
Based on the following skills: ${skills}.
Please act as a career advisor and generate a career path suggestion.
Your entire response must be in a valid JSON format. Do not include any text or markdown
formatting outside of the JSON structure.
The JSON object should have the following structure:
{
"summary": "A brief, encouraging summary of the user's skill set and their general job
title.",
"jobOptions": [
{
"title": "The name of the job role.",
"responsibilities": "A description of what the user would do in this role.",
"why": "An explanation of why this role is a good fit for their skills."
}
],
"skillsToLearn": [
{
"category": "A general category for skill improvement (e.g., 'Deepen Your Existing Stack
Mastery', 'DevOps & Cloud').",
"skills": [
{
"title": "The name of the skill to learn.",
"why": "Why learning this skill is important.",
"how": "Specific examples of how to learn or apply this skill."
}
]
}
],
"learningApproach": {
"title": "How to Approach Learning",
"points": ["A bullet point list of actionable advice for learning."]
}
}
`;



const response = await ai.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
              {
                    role: "user",
                    content: prompt,
              }
        ],
        response_format: {
              type: "json_object",
        },
});



let jsonResponse ;

try {
       const rawText = response.choices[0]?.message?.content?.replace(/```json/g, "").replace(/```/g, "").trim();

       if(!rawText) {
           throw new Error("Ai did not return a valid text response.");
       }

       jsonResponse = JSON.parse(rawText);
}

catch (error) {
       console.error("JSON Parsing Error:", error);

       return res.status(500).json({
              message:"Ai returned response that was not valid JSON ",
              rawResponse: response.choices[0]?.message?.content,
       });
}

return res.json(jsonResponse);

       }
       catch (error: any) {
              console.error("Groq API Error:", error);

              res.status(error.status || 500).json({
                    message: error.message,
              });
       }

});



// ================= RESUME ANALYSER ROUTE =================


router.post("/resume-analyser", async(req , res)=>{
       try {
             const {pdfBase64} = req.body;


             if(!pdfBase64){
                      return res.status(400).json({message: "PDF data is required"});
             }


             // Convert Base64 data into PDF Buffer

             const base64Data = pdfBase64
                    .replace(/^data:application\/pdf;base64,/i, "")
                    .replace(/\s/g, "");

             const pdfBuffer = Buffer.from(base64Data, "base64");


             // Check whether uploaded file is a valid PDF

             if(pdfBuffer.subarray(0, 4).toString() !== "%PDF"){
                    return res.status(400).json({
                           message: "Invalid PDF file"
                    });
             }


             // Extract text from PDF

             const parser = new PDFParse({
                    data: pdfBuffer
             });

             let resumeText = "";

             try {
                    const pdfData = await parser.getText();
                    resumeText = pdfData.text;
             }

             finally {
                    await parser.destroy();
             }


             if(!resumeText || !resumeText.trim()){
                    return res.status(400).json({
                           message: "No readable text found in PDF. Please upload a text-based PDF."
                    });
             }


             const prompt = `
You are an expert ATS (Applicant Tracking System) analyzer. Analyze the following resume
and provide:
1. An ATS compatibility score (0-100)
2. Detailed suggestions to improve the resume for better ATS performance
Your entire response must be in valid JSON format. Do not include any text or markdown
formatting outside of the JSON structure.
The JSON object should have the following structure:

{
"atsScore": 85,
"scoreBreakdown": {
"formatting": {
"score": 90,
"feedback": "Brief feedback on formatting"
},
"keywords": {
"score": 80,
"feedback": "Brief feedback on keyword usage"
},
"structure": {
"score": 85,
"feedback": "Brief feedback on resume structure"
},
"readability": {
"score": 88,
"feedback": "Brief feedback on readability"
}
},
"suggestions": [
{
"category": "Category name (e.g., 'Formatting', 'Content', 'Keywords',
'Structure')",
"issue": "Description of the issue found",
"recommendation": "Specific actionable recommendation to fix it",
"priority": "high/medium/low"
}
],
"strengths": [
"List of things the resume does well for ATS"
],
"summary": "A brief 2-3 sentence summary of the overall ATS performance"
}
Focus on:
- File format and structure compatibility
- Proper use of standard section headings
- Keyword optimization
- Formatting issues (tables, columns, graphics, special characters)
- Contact information placement
- Date formatting
- Use of action verbs and quantifiable achievements
- Section organization and flow
`;


             // Add extracted resume text to the original prompt

             const fullPrompt = `
${prompt}

RESUME CONTENT:

${resumeText}
`;


             // Send extracted resume text to Groq

             const response = await ai.chat.completions.create({
                    model: "openai/gpt-oss-20b",

                    messages: [
                           {
                                  role: "user",
                                  content: fullPrompt,
                           }
                    ],

                    response_format: {
                           type: "json_object",
                    },
             });


             let jsonResponse;

             try {
                    const rawText = response.choices[0]?.message?.content?.trim();

                    if(!rawText) {
                           throw new Error("AI did not return a valid text response.");
                    }

                    jsonResponse = JSON.parse(rawText);
             }


             catch (error: any) {
                    console.error("JSON Parsing Error:", error);

                    return res.status(500).json({
                           message: "AI returned response that was not valid JSON",
                           rawResponse: response.choices[0]?.message?.content,
                    });
             }


             return res.json(jsonResponse);


       }

       catch (error: any) {
              console.error("Resume Analyser Error:", error);

              return res.status(error.status || 500).json({
                    message: error.message,
              });
       }
});


export default router;
