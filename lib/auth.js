import { getServerSession as nextAuthGetServerSession } from "next-auth/next";
import { authOptions } from "../pages/api/auth/[...nextauth]";

/**
 * A helper to get the server session and automatically handle 401 Unauthorized responses.
 * Usage in API route:
 *   const session = await getServerSession(req, res);
 *   if (!session) return; // The 401 response has already been sent
 */
export async function getServerSession(req, res) {
  const session = await nextAuthGetServerSession(req, res, authOptions);

  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }

  return session;
}
