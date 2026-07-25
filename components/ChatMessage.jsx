export default function ChatMessage({ message }) {
  const isAssistant = message.role === 'assistant';

  return (
    <div className={`flex w-full ${isAssistant ? 'justify-start' : 'justify-end'} mb-6`}>
      <div 
        className={`max-w-[85%] rounded-2xl px-5 py-4 shadow-sm ${
          isAssistant 
            ? 'bg-white border border-slate-200 text-slate-800' 
            : 'bg-indigo-600 text-white'
        }`}
      >
        <div className="flex items-center space-x-2 mb-2">
          {isAssistant ? (
            <>
              <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="font-semibold text-sm text-slate-700">AI Assistant</span>
            </>
          ) : (
            <span className="font-semibold text-sm text-indigo-100">You</span>
          )}
        </div>
        
        {/* Simple whitespace preservation rendering. Can be swapped for react-markdown later */}
        <div className="prose prose-sm prose-slate max-w-none whitespace-pre-wrap leading-relaxed">
          {message.content}
        </div>
      </div>
    </div>
  );
}
