import { Inngest } from "inngest";
import { connectDB } from "./db.js";
import User from "../models/User.js";
import { deleteStreamUser, upsertStreamUser } from "./stream.js";

export const inngest = new Inngest({ id: "NextRound" });

const syncUser = inngest.createFunction(
  { id: "sync-user" },
  { event: "clerk/user.created" },
  async ({ event }) => {
    await connectDB();

    const {
      id,
      email_addresses,
      first_name,
      last_name,
      image_url,
    } = event.data;

    const email = email_addresses?.find(address => address.id === event.data.primary_email_address_id)?.email_address ?? email_addresses?.[0]?.email_address;

    if (!email) {
      throw new Error("User email not found in Clerk event");
    }

    const newUser = {
      clerkId: id,
      email,
      name: [first_name, last_name].filter(Boolean).join(" ") || email,
      profileImage: image_url,
    };

   
    await User.updateOne({ clerkId: id }, { $set: newUser }, { upsert: true, runValidators: true });

    await upsertStreamUser({
      id: newUser.clerkId.toString(),
      name : newUser.name,
      image:newUser.profileImage
    });
  }
);

const deleteUserFromDB = inngest.createFunction(
  { id: "delete-user-from-db" },
  { event: "clerk/user.deleted" },
  async ({ event }) => {
    await connectDB();

    const { id } = event.data;
    await User.deleteOne({ clerkId: id });
    await deleteStreamUser(id);
  }
);

export const functions = [syncUser, deleteUserFromDB];
