


// import express from 'express';
// import dotenv from 'dotenv';
// import userRoutes from './routes/user.js';

// dotenv.config();

// const app = express();

// app.use("/api/user" , userRoutes);


// app.listen(process.env.PORT, ()=>{
//       console.log(`User service is running on http://localhost:${process.env.PORT}`);


// }) 












// import express from 'express';
// import dotenv from 'dotenv';
// import userRoutes from './routes/user.js';

// dotenv.config();

// const app = express();

// // Middleware to parse incoming JSON data
// app.use(express.json());

// // Middleware to parse form data
// app.use(express.urlencoded({ extended: true }));

// // User routes
// app.use('/api/user', userRoutes);

// app.listen(process.env.PORT, () => {
//     console.log(`User service is running on http://localhost:${process.env.PORT}`);
// });






import express, { ErrorRequestHandler } from 'express';
import dotenv from 'dotenv';
import userRoutes from './routes/user.js';
import cors from 'cors' 

dotenv.config();



const app = express();


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// User routes
app.use('/api/user', userRoutes);

// Global Error Handler
const globalErrorHandler: ErrorRequestHandler = (
    err,
    req,
    res,
    next
) => {

    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
    });

};

app.use(globalErrorHandler);

app.listen(process.env.PORT, () => {
    console.log(`User service is running on http://localhost:${process.env.PORT}`);
});
