import { randomUUID } from "node:crypto";
import { chatClient, streamClient } from "../lib/stream.js";
import Session from "../models/Sessions.js";

async function deleteStreamResource(resource) {
    try {
        await resource.delete();
    } catch (error) {
        if (error.status !== 404 && error.metadata?.responseCode !== 404 && error.code !== 16) throw error;
    }
}

export async function createSession(req,res) {
    const resources = [];
    try {
        const {problem, difficulty} = req.body ?? {};
        const userId = req.user._id;
        const clerkId = req.user.clerkId;

        if(typeof problem !== "string" || !problem.trim() || !["easy", "medium", "hard"].includes(difficulty)){
            return res.status(400).json({message:"Problem or difficulty required"});
        }

        const callId = `session_${randomUUID()}`;
        const session = new Session({problem: problem.trim(), difficulty, host:userId,callId});

        ///create stream video call
        const call = streamClient.video.call("default", callId);
        resources.push(call);
        await call.getOrCreate({
            data:{
                created_by_id:clerkId,
                custom:{problem,difficulty,sessionId:session._id.toString()}
            }
        });

        //chat msging
        const channel = chatClient.channel("messaging",callId,{
            name:`${problem} Session`,
            created_by_id:clerkId,
            members:[clerkId]
        });

        resources.push(channel);
        await channel.create();
        await session.save();
        // console.log("session created successfully", session);
        res.status(201).json({session});

    } catch (error) {
        const cleanup = await Promise.allSettled(resources.map(deleteStreamResource));
        for (const result of cleanup) {
            if (result.status === "rejected") console.error("Session cleanup failed", result.reason.message);
        }
        console.log('error in createSession controller',error.message);
        res.status(500).json({message:"internal server error"})
    }
};


export async function getActiveSessions(_,res) {
    try {
       const sessions = await Session.find({status:"active"}).populate("host", "name profileImage email clerkId").populate("participant", "name profileImage email clerkId").sort({createdAt:-1}).limit(20);
        // console.log(sessions);
       res.status(200).json({sessions})

    } catch (error) {
        console.log('Error in getActiveSession controller', error.message);
        res.status(500).json({message:"Internal server error"});
    }
};

export async function getMyRecentSessions(req,res) {
    try {
        /// get sessions where user is host or participant
        const userId = req.user._id;
        const sessions = await Session.find({status:"completed",
            $or:[{host:userId}, {participant:userId}]
        }).sort({createdAt:-1}).limit(20);

        res.status(200).json({sessions})
    } catch (error) {
        console.log('Error in getMyRecentSessions controller', error.message);
        res.status(500).json({message:"Internal server error"});
    }
};

export async function getSessionById(req,res) {
    try {
        const {id} = req.params;

        const session = await Session.findById(id)
        .populate("host", "name email profileImage clerkId")
        .populate("participant", "name email profileImage clerkId");


        if(!session) return res.status(404).json({message:"session not found"});

        res.status(200).json({session});
    } catch (error) {
        console.log('Error in getSessionById controller', error.message);
        res.status(500).json({message:"Internal server error"});
    }
};

export async function joinSession(req,res) {
    try {
        const {id} = req.params;
        const userId = req.user._id;
        const clerkId = req.user.clerkId;
        
        const session = await Session.findOneAndUpdate(
            { _id: id, status: "active", host: { $ne: userId }, participant: { $in: [null, userId] } },
            { $set: { participant: userId } },
            { new: true }
        );
        if (!session) {
            const existing = await Session.findById(id);
            if (!existing) return res.status(404).json({ message: "Session not found" });
            if (existing.host.equals(userId)) return res.status(403).json({ message: "Host already belongs to this session" });
            return res.status(409).json({ message: "Session is full or inactive" });
        }

        const channel = chatClient.channel("messaging", session.callId);
        await channel.addMembers([clerkId]);
        
        res.status(200).json({session});
        
    } catch (error) {
        console.log('Error in joinSession controller', error.message);
        res.status(500).json({message:"Internal server error"});
    }
};

export async function endSession(req,res) {
    try {
        
        const {id} = req.params;
        const userId = req.user._id;
        
        const session = await Session.findById(id);
        
        if(!session) return res.status(404).json({message:"Session not found"});
        
        /// check if user is host
        
        if(session.host.toString() !== userId.toString()){
            return res.status(403).json({message:"Only the host can end the session"});
        } 
        
        // check if already completed
        
        if(session.status == "completed"){
            return res.status(200).json({session, message:"Session already completed"});
        }

        
        //delete call
        const call = streamClient.video.call("default", session.callId);
        await deleteStreamResource(call);
        
        //delete chat
        
        const chatChannel = chatClient.channel("messaging", session.callId);
        await deleteStreamResource(chatChannel);
        
        session.status = "completed";
        await session.save();

        res.status(200).json({session,message:"session ended successfully"});

    } catch (error) {
        console.log('Error in endSession controller', error.message);
        res.status(500).json({message:"Internal server error"});   
    }
        
};
