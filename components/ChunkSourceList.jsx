export default function ChunkSourceList({ sources }) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
        Sources Cited
      </p>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, idx) => (
          <div 
            key={idx}
            className="group flex items-center space-x-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-lg px-3 py-1.5 cursor-pointer transition-all duration-200"
            title={`Similarity Score: ${(source.similarity * 100).toFixed(1)}%`}
          >
            <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-xs font-medium text-slate-600 group-hover:text-indigo-700 truncate max-w-[200px]">
              {source.title}
            </span>
            {source.pageNumber && (
              <span className="text-[10px] bg-slate-200 group-hover:bg-indigo-200 text-slate-500 group-hover:text-indigo-700 px-1.5 py-0.5 rounded-md ml-1 font-mono">
                p.{source.pageNumber}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
