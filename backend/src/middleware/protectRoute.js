import { clerkClient, requireAuth } from "@clerk/express";
import { upsertStreamUser } from "../lib/stream.js";
import User from "../models/User.js";

export const protectRoute = [
    requireAuth(),
    async (req, res, next) => {
        try {
            const clerkId = req.auth().userId;
            if (!clerkId) return res.status(401).json({ message: "Sign in to continue" });

            let user = await User.findOne({ clerkId });
            if (!user) {
                const profile = await clerkClient.users.getUser(clerkId);
                const email = profile.primaryEmailAddress?.emailAddress ?? profile.emailAddresses[0]?.emailAddress;
                if (!email) return res.status(422).json({ message: "Your account needs an email address to create a session" });

                const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || email;
                await upsertStreamUser({ id: clerkId, name, image: profile.imageUrl });
                user = await User.findOneAndUpdate(
                    { clerkId },
                    { $setOnInsert: { clerkId, email, name, profileImage: profile.imageUrl } },
                    { upsert: true, new: true, runValidators: true }
                );
            }

            req.user = user;
            next();
        } catch (error) {
            console.error("Account lookup failed", error.message);
            return res.status(503).json({ message: "Could not load your interview account. Please try again." });
        }
    }
];
