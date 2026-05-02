import connectToDatabase from "@/lib/mongodb";
import Session from "@/models/Session";

export async function GET() {
  try {
    await connectToDatabase();
    
    const res = await Session.deleteMany({ 
      $or: [
        { time: { $exists: false } },
        { date: { $exists: false } },
        { duration: { $exists: false } }
      ]
    });
    
    return Response.json({ success: true, deletedCount: res.deletedCount });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}