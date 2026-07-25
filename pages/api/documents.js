import prisma from '../../lib/db';
import { getServerSession } from '../../lib/auth';

export default async function handler(req, res) {
  const session = await getServerSession(req, res);
  if (!session) return; // 401 already sent

  if (req.method === 'GET') {
    try {
      const documents = await prisma.document.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
      });
      return res.status(200).json({ documents });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Failed to fetch documents.' });
    }
  }

  if (req.method === 'DELETE') {
    const { id } = req.query;
    if (!id) {
      return res.status(400).json({ error: 'Document ID required' });
    }

    try {
      // Ensure the document belongs to the user
      const doc = await prisma.document.findUnique({
        where: { id },
        select: { userId: true }
      });

      if (!doc || doc.userId !== session.user.id) {
        return res.status(403).json({ error: 'Unauthorized to delete this document.' });
      }

      await prisma.document.delete({
        where: { id },
      });
      // Cascade delete handles chunks automatically thanks to Prisma schema!

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Failed to delete document.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
