import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import mongoose from "mongoose";
import User from "@/models/User";
import Interest from "@/models/Interest";
import Match from "@/models/Match";
import Notification from "@/models/Notification";

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const { targetUserId } = await request.json();
    if (!targetUserId) return new Response(JSON.stringify({ error: "Target User ID is required" }), { status: 400 });

    await connectToDatabase();

    const currentUser = await User.findOne({ email: session.user.email });
    if (!currentUser) return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });

    const currentUserId = currentUser._id.toString();
    const targetUserIdString = targetUserId.toString();

    const currentObjectId = new mongoose.Types.ObjectId(currentUserId);
    const targetObjectId = new mongoose.Types.ObjectId(targetUserIdString);

    // Reject redundancy
    const existingInterest = await Interest.findOne({ fromUser: currentObjectId, toUser: targetObjectId });
    if (existingInterest) {
      return new Response(JSON.stringify({ message: "Interest already sent", matched: false }), { status: 200 });
    }

    // Persist new interest
    await Interest.create({ fromUser: currentObjectId, toUser: targetObjectId });
    console.log("Interest created");

    // Validate a potential Match
    const reverseInterest = await Interest.findOne({ fromUser: targetObjectId, toUser: currentObjectId });
    console.log("Reverse found:", !!reverseInterest);

    if (reverseInterest) {
      let existingMatch = await Match.findOne({
        users: { $all: [currentObjectId, targetObjectId] }
      });
      
      let matchCreated = false;

      if (!existingMatch) {
         existingMatch = await Match.create({ users: [currentObjectId, targetObjectId] });
         matchCreated = true;
         
         const targetUser = await User.findById(targetObjectId);
         
         try {
           await Notification.insertMany([
             {
               userId: currentObjectId,
               type: "match",
               message: `You matched with ${targetUser?.name || 'Someone'} 🎉`,
               read: false,
               refType: "profile",
               refId: targetObjectId.toString()
             },
             {
               userId: targetObjectId,
               type: "match",
               message: `You matched with ${currentUser.name || 'Someone'} 🎉`,
               read: false,
               refType: "profile",
               refId: currentObjectId.toString()
             }
           ]);
           console.log("Match notification created");
         } catch (error) {
           console.error("Match notification failed", error);
         }
      }
      
      console.log("Match created:", matchCreated);

      return new Response(JSON.stringify({ message: "Matched!", matched: true }), { status: 200 });
    }

    try {
      const existingInterestNotif = await Notification.findOne({
        userId: targetObjectId,
        type: "interest",
        refId: currentUserId
      });

      if (!existingInterestNotif) {
        const targetUser = await User.findById(targetObjectId);
        if (targetUser) {
          await Notification.create({
            userId: targetUser._id,
            type: "interest",
            message: `${currentUser.name} showed interest in your skills 👀`,
            refType: "profile",
            refId: currentUser._id.toString(),
            read: false
          });
          console.log("Interest notification created");
        }
      }
    } catch (notifError) {
      console.error("Interest notification failed:", notifError);
    }

    return new Response(JSON.stringify({ message: "Interest saved", matched: false }), { status: 200 });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
