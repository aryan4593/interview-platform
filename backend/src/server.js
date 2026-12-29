import express from "express"
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENV } from "./lib/env.js";
import { connectDB } from "./lib/db.js";
import cors from "cors"
import {serve} from "inngest/express"
import { inngest,functions} from "./lib/inngest.js";
import { clerkMiddleware } from '@clerk/express'
import { protectRoute } from "./middleware/protectRoute.js";
import chatRoutes from './routes/chatRoutes.js'
import sessionRoutes from './routes/sessionRoute.js'
const app = express();
const PORT = process.env.PORT || ENV.PORT ||  3802;

const frontendDist = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));

//middlewares
app.use(express.json());
app.use(cors({origin:ENV.CLIENT_URL, credentials:true})); //credetial true means server allows cookies on request


app.use(clerkMiddleware()); //this add auth field to request object: req.auth()
app.get("/health", (req, res)=>{
    res.status(200).json({msg:"API is up and running"});
});

app.use(["/api/ingest", "/api/inngest"], serve({client:inngest, functions}))
app.use("/api/chats",chatRoutes)
app.use('/api/sessions', sessionRoutes)

app.get("/video-calls", protectRoute, (req, res)=>{
    res.status(200).json({msg:"vc endpoint, protected route"});
});

//Make this app deployment ready
if(ENV.NODE_ENV === "production"){
    app.use(express.static(frontendDist));

    app.get("/{*any}", (req, res)=>{
        res.sendFile(path.join(frontendDist, "index.html"));
    })
}
console.log(PORT)


const startSever = async ()=>{
    try {
        await connectDB();
        app.listen(PORT,()=>{
            console.log(`server is running on http://localhost:${PORT}`)
        })
    } catch (error) {
        console.error("Error starting the server ", error.message);
        process.exitCode = 1;
    }
}

startSever();