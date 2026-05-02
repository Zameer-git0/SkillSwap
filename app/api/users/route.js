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
    
    // Fetch all users except the logged-in user securely referencing email
    const users = await User.find({ email: { $ne: session.user.email } })
      .select("name bio image skillsOffered skillsWanted")
      .lean();

    // Map _id to text so client can use seamlessly without hydration warnings
    const safeUsers = users.map(u => ({
      ...u,
      _id: u._id.toString(),
      id: u._id.toString()
    }));

    return new Response(JSON.stringify(safeUsers), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
