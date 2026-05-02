import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findOne({ email: session.user.email }).select("-__v");
    
    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });
    }

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const data = await request.json();
    const { name, bio, skillsOffered, skillsWanted } = data;

    await connectToDatabase();
    
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });
    }

    // Update fields
    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    
    // Convert comma-separated string to Array if passed as string, otherwise just assign
    if (typeof skillsOffered === 'string') {
      user.skillsOffered = skillsOffered.split(',').map(s => s.trim()).filter(Boolean);
    } else if (Array.isArray(skillsOffered)) {
      user.skillsOffered = skillsOffered;
    }

    if (typeof skillsWanted === 'string') {
      user.skillsWanted = skillsWanted.split(',').map(s => s.trim()).filter(Boolean);
    } else if (Array.isArray(skillsWanted)) {
      user.skillsWanted = skillsWanted;
    }

    await user.save();

    return new Response(JSON.stringify({ success: true, user }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
