import {StreamChat} from "stream-chat"
import {StreamClient} from "@stream-io/node-sdk"
import { ENV } from "./env.js"
const apiKey = ENV.STREAM_API_KEY;
const apiSecret = ENV.STREAM_API_SECRET;

if(!apiKey || !apiSecret){
    console.error("stream api key or secret missing")
}

export  const chatClient = StreamChat.getInstance(apiKey,apiSecret); // for chat messaging
export  const streamClient = new StreamClient(apiKey, apiSecret) // for video calls 

export const upsertStreamUser = userData => chatClient.upsertUser(userData);
export const deleteStreamUser = userId => chatClient.deleteUser(userId);
