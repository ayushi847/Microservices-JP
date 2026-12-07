

// import express from 'express'
// import { isAuth } from '../middlewares/auth.js';
// import { getUserProfile, myProfile, updateUserProfile } from '../controllers/user.js';


// const router = express.Router();

// router.get("/me", isAuth , myProfile);
// router.get("/:userId" , isAuth , getUserProfile);
// router.put("/update/profile", isAuth , updateUserProfile);






// export default router;




import express from "express";

import { isAuth } from "../middlewares/auth.js";

import {
    addSkillToUser,
    applyForJob,
    deleteSkillFromUser,
    getAllaplications,
    getUserProfile,
    myProfile,
    updateProfilePic,
    updateResume,
    updateUserProfile
} from "../controllers/user.js";
import uploadFile from "../middlewares/multer.js";

const router = express.Router();

// Get logged-in user's profile
router.get("/me", isAuth, myProfile);

// Update logged-in user's profile
router.put("/update/profile", isAuth, updateUserProfile);

router.put("/update/pic", isAuth, uploadFile, updateProfilePic);


router.put("/update/resume", isAuth, uploadFile, updateResume);

// Get profile by user ID
router.get("/:userId", isAuth, getUserProfile);

router.post("/skill/add", isAuth, addSkillToUser);

router.put("/skill/delete" , isAuth , deleteSkillFromUser);

router.post("/apply/job", isAuth , applyForJob);

router.get("/application/all" , isAuth , getAllaplications );


export default router;


