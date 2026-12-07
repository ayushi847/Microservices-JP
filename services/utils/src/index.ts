

 import express from 'express';
 import dotenv from 'dotenv'
 import routes from './routes.js';
 import cors from 'cors';
 import { v2 as cloudinary } from 'cloudinary';
import { startSendMailConsumer } from './consumer.js';


 dotenv.config();

 
startSendMailConsumer();



// console.log(process.env.CLOUD_NAME);
// console.log(process.env.API_KEY);
// console.log(process.env.API_SECRET?.slice(0,5));



//   cloudinary.config({ 
//         cloud_name: process.env.CLOUD_NAME, 
//         api_key: process.env.API_KEY, 
//          api_secret: process.env.API_SECRET, 
//     });


   cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});


const app = express();
app.use(cors());
app.use(express.json())  


 app.use(express.json({limit:"50mb"}))
 app.use(express.urlencoded({limit: "50mb" , extended: true }));





app.use("/api/utils", routes);

app.listen(process.env.PORT, () =>{
        console.log(
             `Utils Service is running on http://localhost:${process.env.PORT}`
        );
 })





