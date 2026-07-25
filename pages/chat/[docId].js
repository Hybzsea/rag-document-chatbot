import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import ChatMessage from '../../components/ChatMessage';
import ChunkSourceList from '../../components/ChunkSourceList';

export default function ChatSession() {
  const { data: session, status } = useSession({ required: true });
  const router = useRouter();
  const { docId } = router.query;
  
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading || !docId) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Placeholder for assistant message
    setMessages(prev => [...prev, { role: 'assistant', content: '', sources: null }]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: docId, query: userMessage.content })
      });

      if (!res.ok) {
        throw new Error('Failed to fetch response');
      }

      // Manual SSE parsing using ReadableStream
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunkString = decoder.decode(value, { stream: true });
          const lines = chunkString.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.replace('data: ', '').trim();
              if (dataStr === '[DONE]') continue;
              
              try {
                const data = JSON.parse(dataStr);
                
                // Append text chunk to the last message
                if (data.text) {
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastIdx = newMessages.length - 1;
                    newMessages[lastIdx] = {
                      ...newMessages[lastIdx],
                      content: newMessages[lastIdx].content + data.text
                    };
                    return newMessages;
                  });
                }
                
                // Attach citations when they arrive
                if (data.sources) {
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastIdx = newMessages.length - 1;
                    newMessages[lastIdx] = {
                      ...newMessages[lastIdx],
                      sources: data.sources
                    };
                    return newMessages;
                  });
                }
                
              } catch (parseError) {
                // Safely ignore partial JSON strings split across network chunks
              }
            }
          }
        }
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => {
        const newMessages = [...prev];
        const lastIdx = newMessages.length - 1;
        newMessages[lastIdx] = {
          ...newMessages[lastIdx],
          content: newMessages[lastIdx].content + "\n\n**Error:** Failed to connect to server or retrieve response."
        };
        return newMessages;
      });
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-medium">Initializing Chat...</div>;
  }

  const chatTitle = docId === 'all' ? 'Global Knowledge Base Chat' : `Document Chat`;

  return (
    <div className="flex flex-col h-screen bg-slate-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center shadow-sm z-10 sticky top-0">
        <Link href="/chat" className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all mr-3">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
        <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">{chatTitle}</h1>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="text-center text-slate-400 mt-32 animate-in fade-in slide-in-from-bottom-4">
              <div className="w-20 h-20 mx-auto mb-6 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-300">
                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="text-xl font-medium text-slate-600">How can I help you today?</p>
              <p className="text-sm mt-2 max-w-md mx-auto">Ask me anything about your uploaded documents, and I'll find the answers for you.</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className="animate-in fade-in slide-in-from-bottom-2">
                <ChatMessage message={msg} />
                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex w-full justify-start mb-10 pl-12 md:pl-14">
                    <div className="max-w-[85%]">
                      <ChunkSourceList sources={msg.sources} />
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white/80 backdrop-blur-md border-t border-slate-200 p-4 md:p-6 sticky bottom-0">
        <div className="max-w-4xl mx-auto relative">
          <form onSubmit={handleSubmit} className="flex relative items-center group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={loading ? "Generating answer..." : "Ask a question about your documents..."}
              className="w-full pl-6 pr-16 py-4 bg-slate-100/50 border border-slate-200 rounded-full focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all shadow-sm text-slate-700 text-lg"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="absolute right-2 p-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform active:scale-95"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
}
