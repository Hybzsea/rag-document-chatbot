import React from "react";
import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";

const HomePage = () => {
  const { data: session } = useSession();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl text-center space-y-8">
        <h1 className="text-5xl font-extrabold text-slate-900 tracking-tight">
          Talk to Your Documents
        </h1>
        <p className="text-xl text-slate-600">
          Upload your PDFs and instantly search, chat, and get answers using powerful AI and Vector Retrieval.
        </p>
        
        <div className="flex justify-center space-x-4 pt-4">
          {session ? (
            <Link 
              href="/chat"
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-full transition-all shadow-lg hover:shadow-indigo-500/30 transform hover:-translate-y-1"
            >
              Go to Dashboard
            </Link>
          ) : (
            <button 
              onClick={() => signIn('google', { callbackUrl: '/chat' })}
              className="px-8 py-4 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold rounded-full transition-all shadow-sm"
            >
              Sign In with Google
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default HomePage;
