import React, { useState, useEffect } from 'react';
import InputForm from './components/InputForm';
import ResultCard from './components/ResultCard';
import HistoryList from './components/HistoryList';
import LoadingIndicator from './components/LoadingIndicator';
import AuthButton from './components/AuthButton';
import PersonaManager from './components/PersonaManager';
import ImageEditor from './components/ImageEditor';
import ContentCalendar from './components/ContentCalendar';
import { FormData, LoadingState, GeneratedContent, HistoryItem, Persona } from './types';
import { generateMarketingContent, generateFacebookAdTitles, regenerateSingleContent, repurposeContent } from './services/geminiService';
import { exportToWord } from './services/exportService';
import { auth, db } from './firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, query, where, orderBy, onSnapshot, addDoc, deleteDoc, doc, setDoc, getDocs, writeBatch } from 'firebase/firestore';

import PromptLibrary from './components/PromptLibrary';
import HashtagManager from './components/HashtagManager';
import BatchProcessor from './components/BatchProcessor';

const App: React.FC = () => {
  const [user, authLoading] = useAuthState(auth);
  const [formData, setFormData] = useState<FormData>({
    productName: '',
    productLink: '',
    images: [],
    imagePreviews: [],
    contentCount: 5,
    tone: typeof window !== 'undefined' ? localStorage.getItem('selected_tone') || undefined : undefined,
    platform: 'facebook'
  });

  const [results, setResults] = useState<GeneratedContent[]>([]);
  const [adTitles, setAdTitles] = useState<string[]>([]); // New state for FB Ads
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [isGeneratingAds, setIsGeneratingAds] = useState(false); // Loading state for Ads
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedAdIndex, setCopiedAdIndex] = useState<number | null>(null);
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [editingImageUrl, setEditingImageUrl] = useState<string>('');
  const [showCalendar, setShowCalendar] = useState(false);
  
  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
    }
    return 'light';
  });

  // Apply theme to document
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Load history from localStorage or Firestore
  useEffect(() => {
    if (authLoading) return;

    if (user) {
      // Load from Firestore
      const q = query(
        collection(db, `users/${user.uid}/history`),
        orderBy('timestamp', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const loadedHistory = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        } as HistoryItem));
        setHistory(loadedHistory);
      }, (error) => {
        console.error("Error fetching history:", error);
      });

      return () => unsubscribe();
    } else {
      // Load from LocalStorage
      const savedHistory = localStorage.getItem('genpro_history');
      if (savedHistory) {
        try {
          setHistory(JSON.parse(savedHistory));
        } catch (e) {
          console.error("Failed to parse history", e);
        }
      }
    }
  }, [user, authLoading]);

  const saveHistory = async (newItem: HistoryItem) => {
    if (user) {
      // Save to Firestore
      try {
        const docRef = await addDoc(collection(db, `users/${user.uid}/history`), {
          ...newItem,
          userId: user.uid
        });
        console.log("Document written with ID: ", docRef.id);
      } catch (e) {
        console.error("Error adding document: ", e);
      }
    } else {
      // Save to LocalStorage
      const existingIndex = history.findIndex(h => h.id === newItem.id);
      let updatedHistory;
      
      if (existingIndex >= 0) {
        updatedHistory = [...history];
        updatedHistory[existingIndex] = newItem;
      } else {
        updatedHistory = [newItem, ...history].slice(0, 50);
      }
  
      setHistory(updatedHistory);
      try {
        localStorage.setItem('genpro_history', JSON.stringify(updatedHistory));
      } catch (e) {
        console.error("Storage full, removing oldest items", e);
        const reducedHistory = updatedHistory.slice(0, 25);
        setHistory(reducedHistory);
        localStorage.setItem('genpro_history', JSON.stringify(reducedHistory));
      }
    }
  };

  const handleClearHistory = async () => {
    if (user && window.confirm("Bạn có chắc muốn xóa toàn bộ lịch sử trên Cloud?")) {
      try {
        const q = query(collection(db, `users/${user.uid}/history`));
        const snapshot = await getDocs(q);
        const batch = writeBatch(db);
        snapshot.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();
      } catch (e) {
        console.error("Error clearing history:", e);
      }
    } else {
      setHistory([]);
      localStorage.removeItem('genpro_history');
    }
  };

  const handleDeleteHistoryItem = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    if (user) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/history`, id));
      } catch (error) {
        console.error("Error deleting document:", error);
      }
    } else {
      const updatedHistory = history.filter(item => item.id !== id);
      setHistory(updatedHistory);
      localStorage.setItem('genpro_history', JSON.stringify(updatedHistory));
    }
  };

  const handleDeleteMultipleHistoryItems = (ids: string[]) => {
    const updatedHistory = history.filter(item => !ids.includes(item.id));
    setHistory(updatedHistory);
    localStorage.setItem('genpro_history', JSON.stringify(updatedHistory));
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    setResults(item.results);
    setAdTitles(item.adTitles || []); // Load ads if they exist
    setFormData(prev => ({
      ...prev,
      productName: item.productName,
      productLink: item.productLink,
      productDescription: item.productDescription || '',
      tone: item.tone || undefined,
      platform: item.platform || 'facebook'
    }));
    setLoadingState(LoadingState.SUCCESS);
    setShowCalendar(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    setLoadingState(LoadingState.IDLE);
    setResults([]);
    setAdTitles([]);
    setErrorMessage(null);
    setShowCalendar(false);
  };

  const handleUpdateResult = async (id: string, newContent: string) => {
    setResults(prev => prev.map(item => 
      item.id === id ? { ...item, text: newContent } : item
    ));

    // Sync changes to history
    if (user) {
      // Find the history item that contains this result
      const historyItem = history.find(h => h.results.some(r => r.id === id));
      if (historyItem) {
        const updatedResults = historyItem.results.map(r => 
          r.id === id ? { ...r, text: newContent } : r
        );
        
        try {
          await setDoc(doc(db, `users/${user.uid}/history`, historyItem.id), {
            ...historyItem,
            results: updatedResults
          }, { merge: true });
        } catch (e) {
          console.error("Error updating history in Firestore:", e);
        }
      }
    } else {
      setHistory(prevHistory => {
        const updatedHistory = prevHistory.map(hItem => {
          const resultExists = hItem.results.some(r => r.id === id);
          if (resultExists) {
            return {
              ...hItem,
              results: hItem.results.map(r => 
                r.id === id ? { ...r, text: newContent } : r
              )
            };
          }
          return hItem;
        });
        
        try {
          localStorage.setItem('genpro_history', JSON.stringify(updatedHistory));
        } catch (e) {
          console.error("Failed to save history update", e);
        }
        
        return updatedHistory;
      });
    }
  };

  const handleRegenerateResult = async (id: string, currentContent: string) => {
    try {
      const newContent = await regenerateSingleContent(
        formData.productName,
        formData.productLink,
        currentContent,
        formData.productDescription || "",
        formData.tone || ""
      );
      
      if (newContent) {
        handleUpdateResult(id, newContent);
      }
    } catch (error) {
      console.error("Failed to regenerate content", error);
      alert("Không thể tái tạo nội dung. Vui lòng thử lại.");
    }
  };

  const handleRepurposeResult = async (id: string, currentContent: string, targetPlatform: string) => {
    try {
      const newContent = await repurposeContent(
        currentContent, 
        targetPlatform as any, 
        formData.productName
      );
      
      if (newContent) {
        setResults(prev => prev.map(item => 
          item.id === id ? { ...item, text: newContent, platform: targetPlatform } : item
        ));

        // Sync to history
        if (user) {
          const historyItem = history.find(h => h.results.some(r => r.id === id));
          if (historyItem) {
            const updatedResults = historyItem.results.map(r => 
              r.id === id ? { ...r, text: newContent, platform: targetPlatform } : r
            );
            try {
              await setDoc(doc(db, `users/${user.uid}/history`, historyItem.id), {
                ...historyItem,
                results: updatedResults
              }, { merge: true });
            } catch (e) {
              console.error("Error updating history:", e);
            }
          }
        } else {
          setHistory(prevHistory => {
            const updatedHistory = prevHistory.map(hItem => {
              const resultExists = hItem.results.some(r => r.id === id);
              if (resultExists) {
                return {
                  ...hItem,
                  results: hItem.results.map(r => 
                    r.id === id ? { ...r, text: newContent, platform: targetPlatform } : r
                  )
                };
              }
              return hItem;
            });
            localStorage.setItem('genpro_history', JSON.stringify(updatedHistory));
            return updatedHistory;
          });
        }
      }
    } catch (error) {
      console.error("Repurpose failed", error);
      alert("Không thể chuyển đổi nội dung. Vui lòng thử lại.");
    }
  };

  const handleExportWord = async () => {
    if (results.length === 0) return;
    setIsExporting(true);
    try {
      // If ads exist, append them to the export? For now just export content.
      // Or we could concatenate ad titles to the results passed to export.
      await exportToWord(formData.productName, formData.productLink, results);
    } catch (error) {
      console.error("Export failed", error);
      alert("Có lỗi khi tạo file Word. Vui lòng thử lại.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleGenerateAds = async () => {
    if (results.length === 0) return;
    
    setIsGeneratingAds(true);
    try {
      // Use the first generated content as context base
      const baseContent = results[0].text;
      const titles = await generateFacebookAdTitles(formData.productName, baseContent);
      setAdTitles(titles);

      // Update history with new ads
      // Find current history item if it was just created
      // Since we don't have the current ID in state easily without tracking, 
      // we'll look for the most recent one that matches or creating a new flow logic.
      // Simpler approach: If we just generated content, it's the first in history.
      
      if (history.length > 0 && history[0].productName === formData.productName) {
        const currentItem = { ...history[0], adTitles: titles };
        
        if (user) {
          // Update Firestore
          try {
            await setDoc(doc(db, `users/${user.uid}/history`, currentItem.id), {
              adTitles: titles
            }, { merge: true });
          } catch (e) {
            console.error("Error updating ads in Firestore:", e);
          }
        } else {
          saveHistory(currentItem);
        }
      }

    } catch (error) {
      console.error("Failed to generate ads", error);
      alert("Không thể tạo tiêu đề quảng cáo. Vui lòng thử lại.");
    } finally {
      setIsGeneratingAds(false);
    }
  };

  const createThumbnail = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 150; 
          let width = img.width;
          let height = img.height;
          
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.7));
          } else {
            resolve('');
          }
        };
        img.onerror = () => resolve('');
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async () => {
    if (formData.images.length === 0 || !formData.productName) return;

    setLoadingState(LoadingState.LOADING);
    setErrorMessage(null);
    setResults([]);
    setAdTitles([]); // Reset ads on new generation

    try {
      const contents = await generateMarketingContent(
        formData.productName,
        formData.productLink,
        formData.images,
        formData.contentCount,
        formData.productDescription || "",
        formData.tone || "",
        formData.platform,
        formData.template || "" // Pass template
      );

      const formattedResults: GeneratedContent[] = contents.map((text, index) => ({
        id: `result-${Date.now()}-${index}`,
        text: text
      }));

      setResults(formattedResults);
      setLoadingState(LoadingState.SUCCESS);

      // Generate Thumbnail from the first image
      let thumbnail = undefined;
      if (formData.images.length > 0) {
        try {
          thumbnail = await createThumbnail(formData.images[0]);
        } catch (err) {
          console.warn("Failed to create thumbnail", err);
        }
      }

      // Save to history
      const historyItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        productName: formData.productName,
        productLink: formData.productLink,
        productDescription: formData.productDescription || '',
        tone: formData.tone || '',
        platform: formData.platform,
        results: formattedResults,
        thumbnail: thumbnail || ''
      };
      saveHistory(historyItem);

    } catch (error) {
      console.error(error);
      setErrorMessage("Có lỗi xảy ra khi tạo nội dung. Vui lòng thử lại hoặc kiểm tra API Key.");
      setLoadingState(LoadingState.ERROR);
    }
  };

  const handleCopyAd = (text: string, index: number) => {
    navigator.clipboard.writeText(text.replace(/<\/?b>/g, ''));
    setCopiedAdIndex(index);
    setTimeout(() => setCopiedAdIndex(null), 2000);
  }

  const handleEditImage = (imageUrl: string) => {
    setEditingImageUrl(imageUrl);
    setShowImageEditor(true);
  };

  const handleSaveEditedImage = (editedImageUrl: string) => {
    // In a real app, you might upload this to storage and update the content state
    // For now, the ImageEditor component handles the download
    setShowImageEditor(false);
    // toast.success("Ảnh đã được tải xuống!"); // toast is not imported yet, let's skip or add import later
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col transition-colors duration-300">
      {/* Global Loading Overlay */}
      {(loadingState === LoadingState.LOADING || isGeneratingAds) && (
        <LoadingIndicator 
          mode={isGeneratingAds ? 'ads' : 'content'} 
          productName={formData.productName}
          platform={formData.platform}
        />
      )}

      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer" 
            onClick={handleReset}
          >
            <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 text-white p-2 rounded-lg shadow-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">
              Content GenPro
            </span>
          </div>
          
          <div className="flex items-center gap-4">
             <button
               onClick={() => setShowCalendar(!showCalendar)}
               className={`hidden md:flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg transition-colors ${showCalendar ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
             >
               <span className="text-lg">📅</span>
               Lịch Content
             </button>

             <button
               onClick={() => setIsBatchMode(true)}
               className="hidden md:flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
             >
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
               </svg>
               Batch Mode
             </button>

             <AuthButton />
             
             {/* Theme Toggle Button */}
             <button 
              onClick={toggleTheme}
              className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-all"
              title={theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'}
             >
               {theme === 'light' ? (
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                 </svg>
               ) : (
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                 </svg>
               )}
             </button>

            <div className="text-sm text-slate-500 dark:text-slate-400 hidden sm:block">
              Powered by Gemini AI
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {isBatchMode && <BatchProcessor onClose={() => setIsBatchMode(false)} />}
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
          
          {/* Left Column: Input */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 self-start h-auto z-0">
             {user && (
               <PersonaManager 
                 onSelect={(persona) => setFormData(prev => ({ ...prev, tone: persona.description }))} 
               />
             )}
             
             <PromptLibrary 
                selectedTemplate={formData.template}
                onSelect={(template) => setFormData(prev => ({ ...prev, template }))}
             />

             {user && (
               <HashtagManager 
                 onSelect={(tags) => setFormData(prev => ({ 
                   ...prev, 
                   productDescription: (prev.productDescription || '') + '\n' + tags 
                 }))}
               />
             )}

             <InputForm 
                formData={formData} 
                setFormData={setFormData} 
                onSubmit={handleSubmit}
                loadingState={loadingState}
             />
          </div>

          {/* Right Column: Results & History */}
          <div className="lg:col-span-8">
            
            {showCalendar ? (
              <div className="h-[calc(100vh-8rem)]">
                <ContentCalendar onSelectHistoryItem={handleSelectHistoryItem} />
              </div>
            ) : (
              <>
                {loadingState === LoadingState.SUCCESS && (
                  <div className="animate-fade-in-up">
                 <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                    Kết quả {results.length > 0 && `(${results.length} mẫu)`}
                  </h2>
                  
                  <div className="flex gap-2">
                    <button 
                      onClick={handleExportWord}
                      disabled={isExporting}
                      className="flex items-center gap-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                       {isExporting ? (
                         <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                       ) : (
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                         </svg>
                       )}
                       Tải file Word
                    </button>

                    <button 
                      onClick={handleReset}
                      className="flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-lg hover:border-indigo-300 transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 15l-3-3m0 0l3-3m-3 3h8M3 12a9 9 0 1118 0 9 9 0 01-18 0z" />
                      </svg>
                      Quay lại
                    </button>
                  </div>
                </div>
                
                {/* Content Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  {results.map((item, index) => (
                    <div 
                      key={item.id} 
                      className="animate-fade-in-up" 
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <ResultCard 
                        content={item.text} 
                        index={index} 
                        onUpdate={(newContent) => handleUpdateResult(item.id, newContent)}
                        onGenerateVariants={() => handleRegenerateResult(item.id, item.text)}
                        onRepurpose={(targetPlatform) => handleRepurposeResult(item.id, item.text, targetPlatform)}
                        platform={item.platform || formData.platform}
                        images={formData.imagePreviews}
                        productName={formData.productName}
                        onEditImage={handleEditImage}
                      />
                    </div>
                  ))}
                </div>

                {/* Facebook Ads Section - Only for Facebook Platform */}
                {formData.platform === 'facebook' && (
                  <div className="mt-10 border-t border-slate-200 dark:border-slate-700 pt-8 animate-fade-in-up">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                          <span className="text-blue-600 dark:text-blue-400 text-3xl">📢</span> Tạo tiêu đề quảng cáo
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                          Tạo tiêu đề quảng cáo ngắn gọn, thu hút, tự động chèn Emoji
                        </p>
                      </div>
                      
                      <button
                        onClick={handleGenerateAds}
                        disabled={isGeneratingAds}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed transform active:scale-95"
                      >
                        {isGeneratingAds ? (
                           <div className="flex items-center gap-2">
                             <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                             Đang viết...
                           </div>
                        ) : (
                           <>
                             <span className="text-lg">✨</span> Tạo Tiêu Đề Mới
                           </>
                        )}
                      </button>
                    </div>

                    {adTitles.length > 0 && (
                      <div className="space-y-8">
                         {adTitles.map((ad, idx) => (
                            <div key={`ad-${idx}`} className="relative group">
                               {/* Glow Effect */}
                               <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                               
                               <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-xl overflow-hidden border border-slate-100 dark:border-slate-700">
                                  {/* Professional Header */}
                                  <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex justify-between items-center text-white">
                                     <div className="flex items-center gap-3">
                                        <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                                           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                           </svg>
                                        </div>
                                        <div>
                                           <h4 className="font-bold text-lg leading-tight">Mẫu Quảng Cáo Tối Ưu</h4>
                                           <div className="flex gap-3 text-xs text-blue-100 mt-0.5 opacity-90">
                                              <span>🔥 CTR Cao</span>
                                              <span>•</span>
                                              <span>✨ Chuẩn SEO</span>
                                           </div>
                                        </div>
                                     </div>
                                     
                                     <button
                                        onClick={() => handleCopyAd(ad, idx)}
                                        className={`px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-all flex items-center gap-2
                                           ${copiedAdIndex === idx 
                                              ? 'bg-green-500 text-white' 
                                              : 'bg-white text-blue-600 hover:bg-blue-50'
                                           }`}
                                     >
                                        {copiedAdIndex === idx ? (
                                           <>
                                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                 <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                              </svg>
                                              Đã Copy
                                           </>
                                        ) : (
                                           <>
                                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                                              </svg>
                                              Sao Chép
                                           </>
                                        )}
                                     </button>
                                  </div>

                                  {/* Content Body */}
                                  <div className="p-6 md:p-8 bg-slate-50 dark:bg-slate-900/50">
                                     <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm relative group-hover:border-blue-200 dark:group-hover:border-blue-800 transition-colors">
                                        {/* Badge */}
                                        <div className="absolute -top-3 left-6 bg-gradient-to-r from-orange-500 to-red-500 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm uppercase tracking-wider">
                                           Recommended
                                        </div>

                                        {/* Ad Content */}
                                        <div 
                                           className="font-sans text-base text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap selection:bg-blue-100 dark:selection:bg-blue-900"
                                           dangerouslySetInnerHTML={{ __html: ad.replace(/\n/g, '<br/>') }}
                                        ></div>
                                     </div>
                                     
                                     <div className="mt-4 flex items-center justify-end gap-2 text-xs text-slate-400 dark:text-slate-500 italic">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                        </svg>
                                        Tiêu đề đã được tối ưu cho Facebook Mobile
                                     </div>
                                  </div>
                               </div>
                            </div>
                         ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {loadingState === LoadingState.ERROR && (
               <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl mb-6 flex justify-between items-center animate-fade-in-up">
                 <span>{errorMessage}</span>
                 <button onClick={() => setErrorMessage(null)} className="text-red-500 hover:text-red-700 dark:hover:text-red-300">✕</button>
               </div>
            )}

            {/* Note: LoadingIndicator is now global, removed from here */}

            {/* History Section */}
            {loadingState === LoadingState.IDLE && (
              <div className="animate-fade-in-up">
                {history.length > 0 ? (
                  <HistoryList 
                    history={history} 
                    onSelect={handleSelectHistoryItem} 
                    onDelete={handleDeleteHistoryItem}
                    onDeleteMultiple={handleDeleteMultipleHistoryItems}
                    onClear={handleClearHistory}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl bg-white/50 dark:bg-slate-800/50">
                    <div className="text-6xl mb-4 grayscale opacity-30">🚀</div>
                    <p className="text-lg text-center">Nhập thông tin sản phẩm và tải ảnh lên<br/>để bắt đầu tạo content</p>
                  </div>
                )}
              </div>
            )}
              </>
            )}

          </div>
        </div>
      </main>

      {showImageEditor && (
        <ImageEditor
          imageUrl={editingImageUrl}
          onClose={() => setShowImageEditor(false)}
          onSave={handleSaveEditedImage}
        />
      )}
    </div>
  );
};

export default App;