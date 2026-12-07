export async function GET() {
  return Response.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    liveWs: false,
  });
}
