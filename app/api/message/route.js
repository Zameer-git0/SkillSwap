import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import mongoose from "mongoose";
import User from "@/models/User";
import Match from "@/models/Match";
import Message from "@/models/Message";
import Notification from "@/models/Notification";

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const { searchParams } = new URL(request.url);
    const matchId = searchParams.get("matchId");
    if (!matchId || matchId === "undefined" || matchId === "null") return new Response(JSON.stringify({ error: "Missing or invalid matchId" }), { status: 400 });

    await connectToDatabase();
    const currentUser = await User.findOne({ email: session.user.email });
    if (!currentUser) return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });

    // Verify user is authentically part of the match locally before serving metadata
    const match = await Match.findById(matchId);
    if (!match) return new Response(JSON.stringify({ error: "Match not found" }), { status: 404 });

    const isParticipant = match.users.some(id => id.toString() === currentUser._id.toString());
    if (!isParticipant) {
      return new Response(JSON.stringify({ error: "Not part of match" }), { status: 403 });
    }

    const messages = await Message.find({ matchId })
      .sort({ createdAt: 1 })
      .lean();

    return new Response(JSON.stringify(messages), { status: 200, headers: { "Content-Type": "application/json" } });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const { matchId, text } = await request.json();
    if (!matchId || matchId === "undefined" || matchId === "null" || !text) return new Response(JSON.stringify({ error: "Missing matchId or text" }), { status: 400 });

    await connectToDatabase();
    const currentUser = await User.findOne({ email: session.user.email });
    if (!currentUser) return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });

    const match = await Match.findById(matchId);
    if (!match) return new Response(JSON.stringify({ error: "Match not found" }), { status: 404 });

    const isParticipant = match.users.some(id => id.toString() === currentUser._id.toString());
    if (!isParticipant) {
      return new Response(JSON.stringify({ error: "Not part of match" }), { status: 403 });
    }

    const message = await Message.create({
      matchId,
      senderId: currentUser._id,
      text
    });

    const otherUserId = match.users.find(id => id.toString() !== currentUser._id.toString());
    if (otherUserId) {
      await Notification.create({
        userId: otherUserId,
        type: "message",
        message: `New message from ${currentUser.name}`,
        refId: matchId,
        refType: "chat"
      });
    }

    return new Response(JSON.stringify(message), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
