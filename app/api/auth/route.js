export async function GET(request) {
  return new Response(JSON.stringify({ message: "Auth route placeholder" }), {
    headers: { "Content-Type": "application/json" },
  });
}
