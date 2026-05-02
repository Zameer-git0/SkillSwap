import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import mongoose from "mongoose";
import User from "@/models/User";
import Match from "@/models/Match";
import Session from "@/models/Session";
import Notification from "@/models/Notification";

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const { matchId, date, time, duration } = await request.json();
    if (!matchId || !date || !time || !duration) return new Response(JSON.stringify({ error: "Missing matchId, date, time, or duration" }), { status: 400 });

    await connectToDatabase();
    const currentUser = await User.findOne({ email: session.user.email });
    if (!currentUser) return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });

    const match = await Match.findById(matchId);
    if (!match) return new Response(JSON.stringify({ error: "Match not found" }), { status: 404 });

    const isParticipant = match.users.some(id => id.toString() === currentUser._id.toString());
    if (!isParticipant) return new Response(JSON.stringify({ error: "Not part of match" }), { status: 403 });

    const existingSession = await Session.findOne({
       users: { $all: match.users },
       status: "pending"
    });
    if (existingSession) {
       return new Response(JSON.stringify({ error: "A pending session request already exists" }), { status: 400 });
    }

    const newSession = await Session.create({
      users: match.users,
      requestedBy: currentUser._id,
      status: "pending",
      date: new Date(date),
      time,
      duration
    });

    const otherUserId = match.users.find(id => id.toString() !== currentUser._id.toString());
    if (otherUserId) {
      await Notification.create({
        userId: otherUserId,
        type: "session_request",
        message: `${currentUser.name} requested a session.`,
        refId: newSession._id.toString(),
        refType: "session"
      });
    }

    return new Response(JSON.stringify({ message: "Session requested", session: newSession }), { status: 201 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const { sessionId, status } = await request.json();
    if (!sessionId || !status) {
      return Response.json({ error: "Missing payload" }, { status: 400 });
    }

    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const currentUser = await User.findOne({ email: sessionAuth.user.email });
    if (!currentUser) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const existingSession = await Session.findById(sessionId);
    if (!existingSession) {
      return Response.json({ error: "Session not found" }, { status: 404 });
    }

    // Authorization: Must be part of the session
    const isParticipant = existingSession.users.some(id => id.toString() === currentUser._id.toString());
    if (!isParticipant) {
      return Response.json({ error: "Not part of session" }, { status: 403 });
    }

    // Business Logic for Completion/Rejection
    if (status === "completed" && existingSession.status !== "accepted") {
      return Response.json({ error: "Only accepted sessions can be completed" }, { status: 400 });
    }

    if (status === "accepted") {
      if (existingSession.requestedBy.toString() === currentUser._id.toString()) {
        return Response.json({ error: "Cannot accept your own request" }, { status: 403 });
      }
    }

    // Perform Update
    existingSession.status = status;
    if (status === "rejected") {
      existingSession.rejectedBy = currentUser._id;
    }

    await existingSession.save();

    // Isolated Notification Logic (wrapped to prevent 500 on main response)
    try {
      const otherUserId = existingSession.users.find(id => id.toString() !== currentUser._id.toString());
      if (otherUserId) {
        await Notification.create({
          userId: otherUserId,
          type: status,
          message: `${currentUser.name} marked the session as ${status}.`,
          refId: existingSession._id.toString(),
          refType: "session"
        });
      }
    } catch (notifErr) {
      console.error("Notification failed but session updated:", notifErr);
    }

    // Return immediate success
    return Response.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/session error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    await connectToDatabase();
    const currentUser = await User.findOne({ email: sessionAuth.user.email });

    const sessions = await Session.find({ users: currentUser._id })
      .populate("users", "name image")
      .populate("requestedBy", "name")
      .lean();

    const mappedSessions = await Promise.all(sessions.map(async s => {
       const otherUser = s.users.find(u => u._id.toString() !== currentUser._id.toString());
       
       const match = await Match.findOne({ users: { $all: s.users.map(u => u._id) } });

       return {
         ...s,
         _id: s._id.toString(),
         matchId: match ? match._id.toString() : null,
         otherUser: { ...otherUser, _id: otherUser._id.toString() },
         requestedBy: { ...s.requestedBy, _id: s.requestedBy._id.toString() },
         isRequester: s.requestedBy._id.toString() === currentUser._id.toString(),
         isRejectedByMe: s.rejectedBy ? s.rejectedBy.toString() === currentUser._id.toString() : false
       }
    }));

    return new Response(JSON.stringify(mappedSessions), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
