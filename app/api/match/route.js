import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import Match from "@/models/Match";

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    await connectToDatabase();
    
    // Grab the actual un-corrupted source _id
    const currentUser = await User.findOne({ email: session.user.email });
    if (!currentUser) return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });

    // Match array includes user
    const matches = await Match.find({ users: currentUser._id }).populate("users", "name bio image skillsOffered skillsWanted");

    // Extract the opposed matched user out of the array payload
    const matchedUsers = matches.map(m => {
       const otherUser = m.users.find(u => u._id.toString() !== currentUser._id.toString());
       return {
         ...otherUser.toObject(),
         _id: otherUser._id.toString(),
         id: otherUser._id.toString(),
         matchDate: m.createdAt,
         matchId: m._id.toString()
       };
    });

    return new Response(JSON.stringify(matchedUsers), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
