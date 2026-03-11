import React, { useRef, useState, useEffect } from 'react';
import { FormData, LoadingState } from '../types';
import { analyzeImage } from '../services/geminiService';

interface InputFormProps {
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  onSubmit: () => void;
  loadingState: LoadingState;
}

const InputForm: React.FC<InputFormProps> = ({ formData, setFormData, onSubmit, loadingState }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showCountDropdown, setShowCountDropdown] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowCountDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle Paste Event (Ctrl + V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      const newFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            newFiles.push(file);
          }
        }
      }

      if (newFiles.length > 0) {
        e.preventDefault(); // Prevent pasting into text inputs if it's an image
        const newPreviews = newFiles.map(file => URL.createObjectURL(file));

        setFormData(prev => ({
          ...prev,
          images: [...prev.images, ...newFiles],
          imagePreviews: [...prev.imagePreviews, ...newPreviews]
        }));
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [setFormData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles: File[] = Array.from(e.target.files);
      const newPreviews = newFiles.map(file => URL.createObjectURL(file));

      setFormData(prev => ({
        ...prev,
        images: [...prev.images, ...newFiles],
        imagePreviews: [...prev.imagePreviews, ...newPreviews]
      }));
    }
    // Reset input to allow selecting the same file again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (index: number) => {
    setFormData(prev => {
      const newImages = [...prev.images];
      const newPreviews = [...prev.imagePreviews];
      
      // Revoke the object URL to free memory
      URL.revokeObjectURL(newPreviews[index]);
      
      newImages.splice(index, 1);
      newPreviews.splice(index, 1);
      
      return {
        ...prev,
        images: newImages,
        imagePreviews: newPreviews
      };
    });
  };

  const handleCountSelect = (val: number) => {
      setFormData(prev => ({ ...prev, contentCount: val }));
      setShowCountDropdown(false);
  };

  const handleAnalyzeImage = async () => {
    if (formData.images.length === 0) {
      alert("Vui lòng tải ảnh lên trước khi phân tích!");
      return;
    }

    setIsAnalyzing(true);
    try {
      // Analyze the first image
      const result = await analyzeImage(formData.images[0]);
      
      if (result.description || result.tone) {
        setFormData(prev => ({
          ...prev,
          productDescription: result.description ? result.description : prev.productDescription,
          tone: result.tone ? result.tone : prev.tone
        }));
      }
    } catch (error) {
      console.error("Analysis failed", error);
      alert("Không thể phân tích ảnh. Vui lòng thử lại.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 200;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const isLoading = loadingState === LoadingState.LOADING;
  const isInvalid = !formData.productName.trim() || formData.images.length === 0;
  const isSubmitDisabled = isLoading || isInvalid;

  const countOptions = [1, 3, 5, 10, 15, 20];
  
  const platforms = [
    { id: 'facebook', name: 'Facebook Ads', icon: '📘' },
    { id: 'tiktok', name: 'TikTok/Reels', icon: '🎵' },
    { id: 'ecommerce', name: 'Shopee/Lazada', icon: '🛒' },
    { id: 'email', name: 'Email Marketing', icon: '📧' },
    { id: 'hashtag', name: 'Hashtag', icon: 'Hashtag' }
  ];

  const isSpyMode = formData.isSpyMode;

  return (
    <div className="glass-card p-6 rounded-2xl h-full flex flex-col transition-colors duration-300">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span className="text-2xl">{isSpyMode ? '🕵️' : '📝'}</span> {isSpyMode ? 'Spy & Rewrite' : 'Thông tin sản phẩm'}
        </h2>
        
        {/* Spy Mode Toggle */}
        <button
          onClick={() => setFormData(prev => ({ ...prev, isSpyMode: !prev.isSpyMode }))}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-1.5 ${
            isSpyMode 
              ? 'bg-red-100 text-red-600 border border-red-200 shadow-sm' 
              : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
          }`}
        >
          <span>{isSpyMode ? 'ON' : 'OFF'}</span>
          <span>Spy Mode</span>
        </button>
      </div>

      <div className="space-y-5 flex-1">
        {/* Platform Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Chọn nền tảng content
          </label>
          <div className="grid grid-cols-2 gap-2">
            {platforms.map((platform) => (
              <button
                key={platform.id}
                onClick={() => setFormData(prev => ({ ...prev, platform: platform.id as any }))}
                className={`w-full px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-200 flex items-center justify-center gap-2 ${
                  formData.platform === platform.id
                    ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 ring-1 ring-indigo-300 dark:ring-indigo-700 shadow-sm'
                    : 'bg-white/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800'
                }`}
              >
                <span className="flex-shrink-0">{platform.icon === 'Hashtag' ? '#' : platform.icon}</span>
                <span className="truncate">{platform.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Spy Mode Input */}
        {isSpyMode && (
          <div className="group animate-fade-in-up">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 group-focus-within:text-red-600 dark:group-focus-within:text-red-400 transition-colors">
              Nội dung đối thủ (Mẫu) <span className="text-red-500">*</span>
            </label>
            <textarea
              className="w-full px-4 py-2.5 border border-red-200 dark:border-red-900/50 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all bg-red-50/50 dark:bg-red-900/10 text-slate-800 dark:text-slate-100 placeholder-slate-400 min-h-[150px] resize-y backdrop-blur-sm"
              placeholder="Dán nội dung bài viết của đối thủ vào đây để AI học hỏi phong cách..."
              value={formData.competitorContent || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, competitorContent: e.target.value }))}
            />
          </div>
        )}

        {/* Product Name */}
        <div className="group">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors">
            Tên sản phẩm <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 placeholder-slate-400 backdrop-blur-sm"
            placeholder="Ví dụ: Đèn Led Năng Lượng Mặt Trời"
            value={formData.productName}
            onChange={(e) => setFormData(prev => ({ ...prev, productName: e.target.value }))}
          />
        </div>

        {/* Product Link */}
        {!isSpyMode && (
        <div className="group">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors">
            Link sản phẩm (Tùy chọn)
          </label>
          <input
            type="text"
            className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 placeholder-slate-400 backdrop-blur-sm"
            placeholder="https://..."
            value={formData.productLink}
            onChange={(e) => setFormData(prev => ({ ...prev, productLink: e.target.value }))}
          />
        </div>
        )}

        {/* Product Description */}
        <div className="group">
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors">
              Mô tả sản phẩm {isSpyMode ? <span className="text-red-500">*</span> : '(Tùy chọn)'}
            </label>
            
            {!isSpyMode && formData.images.length > 0 && (
              <button
                onClick={handleAnalyzeImage}
                disabled={isAnalyzing}
                className="text-xs flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors disabled:opacity-50 font-medium bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-md"
                title="Dùng AI phân tích ảnh để tự động điền mô tả và gợi ý tone giọng"
              >
                {isAnalyzing ? (
                  <>
                    <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Đang phân tích...
                  </>
                ) : (
                  <>
                    <span>✨</span> AI Trích xuất thông tin
                  </>
                )}
              </button>
            )}
          </div>
          <textarea
            className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 placeholder-slate-400 min-h-[100px] resize-y backdrop-blur-sm"
            placeholder={isSpyMode ? "Mô tả ngắn gọn về sản phẩm CỦA BẠN để AI thay thế vào bài mẫu..." : "Nhập mô tả chi tiết về sản phẩm để AI viết content hay hơn..."}
            value={formData.productDescription || ''}
            onChange={(e) => setFormData(prev => ({ ...prev, productDescription: e.target.value }))}
          />
        </div>

        {/* Tone Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Giọng văn (Tone)
          </label>
          <div className="flex flex-wrap gap-2">
            {['Chuyên nghiệp', 'Hài hước', 'Thân thiện', 'Sáng tạo', 'Kịch tính', 'Bắt trend'].map((tone) => (
              <button
                key={tone}
                onClick={() => {
                  setFormData(prev => ({ ...prev, tone: prev.tone === tone ? undefined : tone }));
                  if (formData.tone !== tone) {
                    localStorage.setItem('selected_tone', tone);
                  } else {
                    localStorage.removeItem('selected_tone');
                  }
                }}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 ${
                  formData.tone === tone
                    ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 ring-1 ring-indigo-300 dark:ring-indigo-700 shadow-sm transform scale-105'
                    : 'bg-white/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800'
                }`}
              >
                {tone}
              </button>
            ))}
            
            {/* Show custom/AI suggested tone if it's not in the standard list */}
            {formData.tone && !['Chuyên nghiệp', 'Hài hước', 'Thân thiện', 'Sáng tạo', 'Kịch tính', 'Bắt trend'].includes(formData.tone) && (
               <button
                onClick={() => {
                  setFormData(prev => ({ ...prev, tone: undefined }));
                  localStorage.removeItem('selected_tone');
                }}
                className="px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 ring-1 ring-indigo-300 dark:ring-indigo-700 shadow-sm transform scale-105 flex items-center gap-1"
              >
                <span>✨</span> {formData.tone}
              </button>
            )}
          </div>
        </div>

        {/* Content Count Selection (Combobox) - Hide in Spy Mode */}
        {!isSpyMode && (
        <div className="relative group" ref={dropdownRef}>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors">
            Số lượng mẫu content (1-20)
          </label>
          
          <div className="relative">
            <input
              type="text"
              min="1"
              max="20"
              className="w-full px-4 py-2.5 pr-10 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-700 dark:text-slate-200 bg-white/50 dark:bg-slate-900/50 placeholder-slate-400 backdrop-blur-sm"
              placeholder="Nhập số lượng..."
              value={formData.contentCount || ''}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                setFormData(prev => ({ ...prev, contentCount: isNaN(val) ? 0 : val }));
              }}
              onBlur={(e) => {
                  let val = parseInt(e.target.value);
                  if (!isNaN(val)) {
                      if (val < 1) val = 1;
                      if (val > 20) val = 20;
                      setFormData(prev => ({ ...prev, contentCount: val }));
                  }
              }}
              onClick={() => setShowCountDropdown(true)}
            />
            
            <div 
                className="absolute right-0 top-0 h-full px-3 flex items-center cursor-pointer text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 border-l border-slate-100 dark:border-slate-700"
                onClick={() => setShowCountDropdown(!showCountDropdown)}
            >
               <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${showCountDropdown ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                 <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
               </svg>
            </div>
          </div>

          {/* Dropdown Menu */}
          {showCountDropdown && (
            <div className="absolute z-20 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl shadow-xl max-h-60 overflow-auto animate-fade-in-up glass">
              <div className="py-1">
                {countOptions.map((option) => (
                  <div
                    key={option}
                    className={`px-4 py-2.5 cursor-pointer hover:bg-indigo-50 dark:hover:bg-slate-700 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors flex justify-between items-center text-sm ${
                        formData.contentCount === option 
                        ? 'bg-indigo-50 dark:bg-slate-700 text-indigo-700 dark:text-indigo-400 font-semibold' 
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                    onClick={() => handleCountSelect(option)}
                  >
                    <span>{option}</span>
                    {formData.contentCount === option && (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                           <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        )}

        {/* Image Upload - Carousel Layout */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Hình ảnh sản phẩm (Nên chọn nhiều ảnh) <span className="text-red-500">*</span>
          </label>
          
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            multiple
            onChange={handleFileChange}
          />

          <div className="relative group/carousel">
             {/* Left Arrow - Show if there are images */}
             {formData.imagePreviews.length > 2 && (
               <button 
                 onClick={() => scrollCarousel('left')}
                 className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 dark:bg-slate-800/90 p-2 rounded-full shadow-lg text-slate-600 dark:text-slate-300 opacity-0 group-hover/carousel:opacity-100 transition-all duration-200 border border-slate-100 dark:border-slate-600 hover:scale-110 -ml-3 hover:text-indigo-600 dark:hover:text-indigo-400"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                 </svg>
               </button>
             )}

             {/* Carousel Container */}
             <div 
               ref={scrollContainerRef}
               className="flex gap-3 overflow-x-auto pb-2 snap-x scroll-smooth no-scrollbar"
             >
                {/* Add Button - Always first for easy access */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex-shrink-0 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all active:scale-[0.98] snap-start bg-white/50 dark:bg-slate-800/50 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20 group/upload
                    ${formData.imagePreviews.length === 0 ? 'w-full h-32' : 'w-28 h-28'}`}
                >
                  <div className={`transition-transform duration-300 group-hover/upload:scale-110 ${formData.imagePreviews.length === 0 ? 'text-4xl mb-2' : 'text-2xl mb-1'}`}>📸</div>
                  {formData.imagePreviews.length === 0 ? (
                    <>
                      <p className="text-sm text-slate-600 dark:text-slate-400 font-medium group-hover/upload:text-indigo-600 dark:group-hover/upload:text-indigo-400 transition-colors">Tải ảnh lên</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Kéo thả hoặc Ctrl + V</p>
                    </>
                  ) : (
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center px-1 group-hover/upload:text-indigo-600 dark:group-hover/upload:text-indigo-400 transition-colors">Ctrl + V<br/>để thêm</span>
                  )}
                </div>

                {/* Image Previews */}
                {formData.imagePreviews.map((preview, index) => (
                  <div 
                    key={`${index}-${preview}`} 
                    className="flex-shrink-0 w-28 h-28 relative group/image snap-start animate-fade-in-up"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <img 
                      src={preview} 
                      alt={`Preview ${index}`} 
                      className="w-full h-full object-cover rounded-xl border border-slate-200 dark:border-slate-600 shadow-sm transition-transform duration-300 group-hover/image:scale-[1.02]"
                    />
                    {/* Delete Button - Top Right */}
                    <button
                      onClick={() => handleRemoveImage(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full shadow-md opacity-0 group-hover/image:opacity-100 transition-all hover:bg-red-600 z-10 hover:scale-110"
                      title="Xóa ảnh"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                    {/* Index Indicator */}
                    <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-full backdrop-blur-sm font-medium">
                      #{index + 1}
                    </div>
                  </div>
                ))}
             </div>

             {/* Right Arrow */}
             {formData.imagePreviews.length > 2 && (
               <button 
                 onClick={() => scrollCarousel('right')}
                 className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 dark:bg-slate-800/90 p-2 rounded-full shadow-lg text-slate-600 dark:text-slate-300 opacity-0 group-hover/carousel:opacity-100 transition-all duration-200 border border-slate-100 dark:border-slate-600 hover:scale-110 -mr-3 hover:text-indigo-600 dark:hover:text-indigo-400"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                 </svg>
               </button>
             )}
          </div>
          
          {formData.imagePreviews.length > 0 && (
            <p className="text-xs text-slate-400 mt-2 text-right font-medium">Đã chọn {formData.imagePreviews.length} ảnh</p>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <div className="mt-8">
        <button
          onClick={onSubmit}
          disabled={isSubmitDisabled}
          className={`w-full py-3.5 px-4 rounded-xl font-bold text-white shadow-lg transition-all transform relative overflow-hidden group
            ${isLoading
              ? 'bg-gradient-to-r from-indigo-500 to-purple-500 cursor-wait opacity-90'
              : isInvalid 
                ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed shadow-none text-slate-500 dark:text-slate-400' 
                : isSpyMode
                  ? 'bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/40 active:scale-[0.98]'
                  : 'btn-primary hover:shadow-indigo-500/40 active:scale-[0.98]'
            }`}
        >
          {/* Shine Effect */}
          {!isLoading && !isInvalid && (
            <div className="absolute inset-0 -translate-x-full group-hover:animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent z-0"></div>
          )}
          
          <div className="relative z-10 flex items-center justify-center gap-2">
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="animate-pulse">Đang xử lý...</span>
              </>
            ) : (
              <>
                <span className="text-xl">{isSpyMode ? '🕵️' : '✨'}</span> 
                <span>{isSpyMode ? 'Spy & Rewrite' : `Tạo ${formData.contentCount > 0 ? formData.contentCount : 5} Mẫu Content`}</span>
              </>
            )}
          </div>
        </button>
      </div>
    </div>
  );
};

export default InputForm;