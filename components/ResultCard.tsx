import React, { useState, useEffect } from 'react';
import LivePreview from './LivePreview';
import ContentScore from './ContentScore';

interface ResultCardProps {
  content: string;
  index: number;
  onUpdate: (newContent: string) => void;
  onGenerateVariants?: () => Promise<void>;
  onRepurpose?: (targetPlatform: string) => Promise<void>;
  onRefine?: (instruction: string) => Promise<void>;
  onEditImage?: () => void;
  platform?: string;
  images?: string[];
  productName?: string;
}

const ResultCard: React.FC<ResultCardProps> = ({ 
  content, 
  index, 
  onUpdate, 
  onGenerateVariants, 
  onRepurpose,
  onRefine,
  onEditImage,
  platform = 'facebook', 
  images = [],
  productName = ""
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(content);
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<'text' | 'preview'>('text');
  const [showRepurposeMenu, setShowRepurposeMenu] = useState(false);
  const [showRefineInput, setShowRefineInput] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState("");

  useEffect(() => {
    setEditedContent(content);
  }, [content]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Content Mẫu #${index + 1}`,
          text: content,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      alert("Trình duyệt của bạn không hỗ trợ tính năng chia sẻ này. Vui lòng sử dụng nút Sao chép.");
    }
  };

  const handleGenerateVariantsClick = async () => {
    if (!onGenerateVariants) return;
    setIsGenerating(true);
    try {
      await onGenerateVariants();
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRepurposeSelect = async (targetPlatform: string) => {
    setShowRepurposeMenu(false);
    if (onRepurpose) {
      setIsGenerating(true);
      try {
        await onRepurpose(targetPlatform);
      } catch (e) {
        console.error(e);
      } finally {
        setIsGenerating(false);
      }
    }
  };

  const handleRefineSubmit = async () => {
    if (!onRefine || !refineInstruction.trim()) return;
    setIsGenerating(true);
    setShowRefineInput(false);
    try {
      await onRefine(refineInstruction);
      setRefineInstruction("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    onUpdate(editedContent);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedContent(content);
    setIsEditing(false);
  };

  const renderWithLinks = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);

    return parts.map((part, i) => {
      if (part.match(urlRegex)) {
        return (
          <a 
            key={i} 
            href={part} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-blue-600 dark:text-blue-400 hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  const platforms = [
    { id: 'facebook', name: 'Facebook', icon: '📘' },
    { id: 'tiktok', name: 'TikTok', icon: '🎵' },
    { id: 'ecommerce', name: 'Shopee', icon: '🛒' },
    { id: 'email', name: 'Email', icon: '📧' },
    { id: 'twitter', name: 'Twitter', icon: '🐦' },
    { id: 'linkedin', name: 'LinkedIn', icon: '💼' }
  ];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-md transition-all duration-300 flex flex-col h-full">
      <div className="bg-slate-50 dark:bg-slate-900/50 px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-600 dark:text-slate-300 text-sm uppercase tracking-wide">
            Mẫu #{index + 1}
          </span>
          <div className="flex bg-slate-200 dark:bg-slate-700 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('text')}
              className={`px-2 py-0.5 text-xs font-medium rounded-md transition-all ${viewMode === 'text' ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-800 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Text
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2 py-0.5 text-xs font-medium rounded-md transition-all ${viewMode === 'preview' ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-800 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Preview
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {!isEditing ? (
            <>
              {onRefine && (
                <div className="relative">
                  <button
                    onClick={() => setShowRefineInput(!showRefineInput)}
                    disabled={isGenerating}
                    className={`p-2 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed ${showRefineInput ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' : 'text-slate-500 hover:bg-purple-50 hover:text-purple-600 dark:text-slate-400 dark:hover:bg-purple-900/20 dark:hover:text-purple-400'}`}
                    title="AI Magic Refine - Chỉnh sửa thông minh"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </button>
                  
                  {showRefineInput && (
                    <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-30 p-3 animate-fade-in-up">
                      <div className="text-xs font-semibold text-slate-500 mb-2">Bạn muốn sửa gì?</div>
                      <textarea
                        className="w-full p-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 mb-2 resize-none"
                        rows={3}
                        placeholder="Ví dụ: Viết lại đoạn đầu giật gân hơn..."
                        value={refineInstruction}
                        onChange={(e) => setRefineInstruction(e.target.value)}
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setShowRefineInput(false)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          Hủy
                        </button>
                        <button 
                          onClick={handleRefineSubmit}
                          disabled={!refineInstruction.trim()}
                          className="px-3 py-1.5 text-xs font-medium bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                        >
                          <span>✨</span> Refine
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {onEditImage && images.length > 0 && (
                <button
                  onClick={onEditImage}
                  disabled={isGenerating}
                  className="p-2 rounded-lg text-slate-500 hover:bg-pink-50 hover:text-pink-600 dark:text-slate-400 dark:hover:bg-pink-900/20 dark:hover:text-pink-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Chèn chữ vào ảnh"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </button>
              )}

              {onGenerateVariants && (
                <button
                  onClick={handleGenerateVariantsClick}
                  disabled={isGenerating}
                  className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Viết lại nội dung này hay hơn (Regenerate)"
                >
                  {isGenerating ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  )}
                </button>
              )}

              {onRepurpose && (
                <div className="relative">
                  <button
                    onClick={() => setShowRepurposeMenu(!showRepurposeMenu)}
                    disabled={isGenerating}
                    className="p-2 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Chuyển đổi sang nền tảng khác"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                  </button>
                  
                  {showRepurposeMenu && (
                    <>
                      <div 
                        className="fixed inset-0 z-10" 
                        onClick={() => setShowRepurposeMenu(false)}
                      ></div>
                      <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-20 overflow-hidden animate-fade-in-up">
                        <div className="py-1">
                          <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-700">
                            Chuyển đổi sang
                          </div>
                          {platforms.map((p) => (
                            <button
                              key={p.id}
                              onClick={() => handleRepurposeSelect(p.id)}
                              className="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors"
                            >
                              <span>{p.icon}</span>
                              <span>{p.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
              
              <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1"></div>

              <button
                onClick={handleCopy}
                className={`p-2 rounded-lg transition-all ${copied ? 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'}`}
                title={copied ? "Đã sao chép" : "Sao chép"}
              >
                {copied ? (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>

              <button
                onClick={handleShare}
                className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400 transition-all"
                title="Chia sẻ"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </button>

              <button
                onClick={() => setIsEditing(true)}
                className="p-2 rounded-lg text-slate-500 hover:bg-yellow-50 hover:text-yellow-600 dark:text-slate-400 dark:hover:bg-yellow-900/20 dark:hover:text-yellow-400 transition-all"
                title="Sửa"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleSave}
                className="p-2 rounded-lg text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 transition-all"
                title="Lưu"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </button>
              <button
                onClick={handleCancel}
                className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-all"
                title="Hủy"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
      <div className="p-4 flex-grow flex flex-col">
        {isEditing ? (
          <textarea
            className="w-full flex-grow p-3 border border-indigo-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-sans text-sm text-slate-800 dark:text-slate-100 leading-relaxed resize-none bg-slate-50 dark:bg-slate-900"
            value={editedContent}
            onChange={(e) => setEditedContent(e.target.value)}
            style={{ minHeight: '200px' }}
          />
        ) : viewMode === 'preview' ? (
          <div className="flex-grow flex items-center justify-center bg-slate-100 dark:bg-slate-900/50 rounded-lg p-4 overflow-y-auto max-h-[500px]">
            <LivePreview content={content} images={images} platform={platform} />
          </div>
        ) : (
          <>
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {renderWithLinks(content)}
            </pre>
            {platform !== 'hashtag' && (
              <ContentScore content={content} productName={productName} platform={platform} />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ResultCard;
