import React, { useState } from 'react';

interface LivePreviewProps {
  content: string;
  images: string[];
  platform: string;
}

const LivePreview: React.FC<LivePreviewProps> = ({ content, images, platform }) => {
  const [expanded, setExpanded] = useState(false);

  const renderFacebook = () => (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg max-w-md mx-auto font-sans text-sm shadow-sm">
      {/* Header */}
      <div className="p-3 flex items-center gap-2">
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold">
          CG
        </div>
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">Content GenPro</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            Vừa xong · <span className="text-slate-400">🌎</span>
          </div>
        </div>
        <div className="ml-auto text-slate-500">•••</div>
      </div>

      {/* Content */}
      <div className="px-3 pb-2 text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
        {expanded || content.length < 150 ? (
          content
        ) : (
          <>
            {content.slice(0, 150)}...
            <button 
              onClick={() => setExpanded(true)}
              className="font-semibold text-slate-600 dark:text-slate-300 hover:underline ml-1"
            >
              Xem thêm
            </button>
          </>
        )}
      </div>

      {/* Images */}
      {images.length > 0 && (
        <div className={`grid gap-1 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {images.slice(0, 4).map((img, idx) => (
            <div key={idx} className={`relative ${images.length === 3 && idx === 0 ? 'col-span-2' : ''} aspect-square`}>
              <img 
                src={img} 
                alt={`Preview ${idx}`} 
                className="w-full h-full object-cover"
              />
              {images.length > 4 && idx === 3 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xl font-bold">
                  +{images.length - 4}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Footer Actions */}
      <div className="px-3 py-2 text-slate-500 text-xs flex justify-between border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-1">
          <div className="bg-blue-500 rounded-full p-0.5">
             <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
          </div>
          <span>1.2K</span>
        </div>
        <div className="flex gap-3">
          <span>45 bình luận</span>
          <span>12 chia sẻ</span>
        </div>
      </div>
      <div className="px-2 py-1 flex justify-between">
        <button className="flex-1 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
          <span>👍</span> Thích
        </button>
        <button className="flex-1 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
          <span>💬</span> Bình luận
        </button>
        <button className="flex-1 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
          <span>↗️</span> Chia sẻ
        </button>
      </div>
    </div>
  );

  const renderInstagram = () => (
    <div className="bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-lg max-w-md mx-auto font-sans text-sm shadow-sm">
      {/* Header */}
      <div className="p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 p-[2px]">
            <div className="w-full h-full bg-white dark:bg-black rounded-full p-[2px]">
               <div className="w-full h-full bg-slate-200 rounded-full"></div>
            </div>
          </div>
          <span className="font-semibold text-slate-900 dark:text-white text-sm">content_genpro</span>
        </div>
        <div className="text-slate-900 dark:text-white">•••</div>
      </div>

      {/* Image */}
      <div className="aspect-square bg-slate-100 dark:bg-slate-900 overflow-hidden">
        {images.length > 0 ? (
          <img src={images[0]} alt="Preview" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">No Image</div>
        )}
      </div>

      {/* Actions */}
      <div className="p-3">
        <div className="flex justify-between mb-2">
          <div className="flex gap-4 text-slate-900 dark:text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
          </div>
          <div className="text-slate-900 dark:text-white">
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>
          </div>
        </div>
        <div className="font-semibold text-slate-900 dark:text-white mb-1">1,234 lượt thích</div>
        <div className="text-slate-900 dark:text-white">
          <span className="font-semibold mr-2">content_genpro</span>
          {expanded || content.length < 100 ? (
            content
          ) : (
            <>
              {content.slice(0, 100)}...
              <button 
                onClick={() => setExpanded(true)}
                className="text-slate-500 dark:text-slate-400 ml-1"
              >
                xem thêm
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const renderTikTok = () => (
    <div className="bg-black rounded-lg max-w-[300px] mx-auto font-sans text-sm shadow-sm overflow-hidden relative aspect-[9/16] border border-slate-800">
       {/* Background (Image/Video Placeholder) */}
       <div className="absolute inset-0 bg-slate-800 flex items-center justify-center">
          {images.length > 0 ? (
            <img src={images[0]} alt="Preview" className="w-full h-full object-cover opacity-80" />
          ) : (
            <div className="text-slate-500">Video Placeholder</div>
          )}
       </div>

       {/* Overlay UI */}
       <div className="absolute inset-0 flex flex-col justify-between p-4 bg-gradient-to-b from-black/20 via-transparent to-black/60">
          {/* Top */}
          <div className="flex justify-center pt-2 text-white/80 font-semibold">Following | For You</div>

          {/* Right Sidebar */}
          <div className="absolute right-2 bottom-20 flex flex-col gap-4 items-center">
             <div className="w-10 h-10 rounded-full bg-white p-0.5 mb-2">
                <div className="w-full h-full bg-slate-300 rounded-full"></div>
             </div>
             <div className="flex flex-col items-center">
                <div className="bg-white/20 p-2 rounded-full text-white mb-1">
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                </div>
                <span className="text-white text-xs font-bold">89.2K</span>
             </div>
             <div className="flex flex-col items-center">
                <div className="bg-white/20 p-2 rounded-full text-white mb-1">
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                </div>
                <span className="text-white text-xs font-bold">1.5K</span>
             </div>
             <div className="flex flex-col items-center">
                <div className="bg-white/20 p-2 rounded-full text-white mb-1">
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>
                </div>
                <span className="text-white text-xs font-bold">Share</span>
             </div>
          </div>

          {/* Bottom Info */}
          <div className="text-white pr-12">
             <div className="font-bold mb-1">@content_genpro</div>
             <div className="text-sm mb-2 line-clamp-3">
                {content}
             </div>
             <div className="flex items-center gap-2 text-xs opacity-90">
                <svg className="w-3 h-3 animate-spin-slow" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle></svg>
                <span>Original Sound - Content GenPro</span>
             </div>
          </div>
       </div>
    </div>
  );

  switch (platform) {
    case 'facebook':
      return renderFacebook();
    case 'instagram':
      return renderInstagram();
    case 'tiktok':
      return renderTikTok();
    default:
      return renderFacebook();
  }
};

export default LivePreview;
