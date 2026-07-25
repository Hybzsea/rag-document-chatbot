import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import PdfUploader from '../../components/PdfUploader';
import DocumentCard from '../../components/DocumentCard';

export default function ChatDashboard() {
  const { data: session, status } = useSession({ required: true });
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') {
      fetchDocuments();
    }
  }, [status]);

  // Polling logic: check if any document is PROCESSING
  useEffect(() => {
    const hasProcessing = documents.some(doc => doc.status === 'PROCESSING');
    if (!hasProcessing) return;

    const intervalId = setInterval(() => {
      fetchDocuments();
    }, 3000);

    return () => clearInterval(intervalId);
  }, [documents]);

  const handleDelete = async (id, e) => {
    if (e) e.preventDefault(); // Prevent link click
    if (!confirm('Are you sure you want to delete this document?')) return;
    
    try {
      const res = await fetch(`/api/documents?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDocuments(docs => docs.filter(d => d.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete', err);
    }
  };

  if (status === 'loading' || loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-medium">Loading Dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Your Knowledge Base</h1>
          <Link href="/chat/all" className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-xl transition-all shadow-md hover:shadow-lg">
            Chat with All Docs
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <h2 className="text-xl font-bold text-slate-700 mb-4">Upload New</h2>
            <PdfUploader onUploadComplete={() => fetchDocuments()} />
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold text-slate-700 mb-4">Documents</h2>
            
            {documents.length === 0 ? (
              <div className="p-10 border-2 border-dashed border-slate-300 rounded-2xl text-center text-slate-500 bg-white/50 backdrop-blur-sm">
                No documents uploaded yet. Add a PDF to get started!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {documents.map(doc => (
                  <div key={doc.id} className="relative block h-full">
                    {doc.status === 'READY' ? (
                      <Link href={`/chat/${doc.id}`} className="block h-full">
                        <DocumentCard document={doc} onDelete={(id) => handleDelete(id, window.event)} />
                      </Link>
                    ) : (
                      <div className="block h-full cursor-wait opacity-80">
                        <DocumentCard document={doc} onDelete={(id) => handleDelete(id, window.event)} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
