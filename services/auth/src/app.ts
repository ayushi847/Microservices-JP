





// import express from 'express';
// import authRoutes from './routes/auth.js';
// import { connectKafka } from './producer.js';

// const app = express();    

// // Body parser middleware
// app.use(express.json());

// connectKafka();

// app.use("/api/auth", authRoutes);     

// export default app;







import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import { connectKafka } from './producer.js';

const app = express();

// CORS middleware
app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));

// Body parser middleware
app.use(express.json());

connectKafka();

app.use("/api/auth", authRoutes);

export default app;