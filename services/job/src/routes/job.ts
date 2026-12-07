

import express from 'express'
import { isAuth } from '../middlewares/auth.js';
import uploadFile from '../middlewares/multer.js';
import { createCompany, createJob, deleteCompany, getAllActiveJobs, getAllapplicationForJob, getAllCompany, getCompanyDetails, getSingleJob, updateapplication, updateJob } from '../controllers/job.js';

const router = express.Router();

router.post("/company/new", isAuth, uploadFile, createCompany);
router.delete("/company/:companyId" , isAuth , deleteCompany);

router.post("/new", isAuth, createJob);

router.put("/:jobId", isAuth, updateJob);
router.get("/company/all", isAuth , getAllCompany);

router.get("/company/:id", getCompanyDetails);
router.get("/all", getAllActiveJobs);

router.get("/:jobId" , getSingleJob);

router.get("/application/:jobId", isAuth ,getAllapplicationForJob);  

router.put("/application/update/:id" , isAuth, updateapplication);



export default router;


