import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, addDoc, query, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { CustomTemplate } from '../types';

interface PromptLibraryProps {
  selectedTemplate: string | undefined;
  onSelect: (template: string) => void;
}

const defaultTemplates = [
  { id: 'AIDA', name: 'AIDA', desc: 'Attention - Interest - Desire - Action' },
  { id: 'PAS', name: 'PAS', desc: 'Problem - Agitation - Solution' },
  { id: 'FAB', name: 'FAB', desc: 'Features - Advantages - Benefits' },
  { id: 'SSSS', name: 'SSSS', desc: 'Star - Story - Solution - Success' },
];

const PromptLibrary: React.FC<PromptLibraryProps> = ({ selectedTemplate, onSelect }) => {
  const [user] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState<'default' | 'custom'>('default');
  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateStructure, setNewTemplateStructure] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Load custom templates
  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, `users/${user.uid}/templates`),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const templates = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as CustomTemplate));
        setCustomTemplates(templates);
      });
      return () => unsubscribe();
    } else {
      // Load from localStorage
      const saved = localStorage.getItem('custom_templates');
      if (saved) {
        setCustomTemplates(JSON.parse(saved));
      }
    }
  }, [user]);

  const handleAddTemplate = async () => {
    if (!newTemplateName.trim() || !newTemplateStructure.trim()) return;
    
    setIsSaving(true);
    const newTemplate: Omit<CustomTemplate, 'id'> = {
      userId: user ? user.uid : 'local',
      name: newTemplateName,
      structure: newTemplateStructure,
      createdAt: Date.now()
    };

    if (user) {
      try {
        await addDoc(collection(db, `users/${user.uid}/templates`), newTemplate);
      } catch (e) {
        console.error("Error adding template:", e);
        alert("Lỗi khi lưu template.");
      }
    } else {
      const templateWithId = { ...newTemplate, id: Date.now().toString() };
      const updated = [templateWithId, ...customTemplates];
      setCustomTemplates(updated);
      localStorage.setItem('custom_templates', JSON.stringify(updated));
    }

    setNewTemplateName('');
    setNewTemplateStructure('');
    setShowAddForm(false);
    setIsSaving(false);
  };

  const handleDeleteTemplate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Bạn có chắc muốn xóa mẫu này?")) return;

    if (user) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/templates`, id));
      } catch (e) {
        console.error("Error deleting template:", e);
      }
    } else {
      const updated = customTemplates.filter(t => t.id !== id);
      setCustomTemplates(updated);
      localStorage.setItem('custom_templates', JSON.stringify(updated));
    }
    
    if (selectedTemplate === id) {
      onSelect('');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6 transition-colors duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span className="text-xl">📚</span> Thư viện mẫu
        </h3>
        
        <div className="flex bg-slate-100 dark:bg-slate-700/50 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('default')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              activeTab === 'default' 
                ? 'bg-white dark:bg-slate-600 shadow-sm text-indigo-600 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Cơ bản
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              activeTab === 'custom' 
                ? 'bg-white dark:bg-slate-600 shadow-sm text-indigo-600 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Của tôi
          </button>
        </div>
      </div>
      
      {activeTab === 'default' ? (
        <div className="grid grid-cols-2 gap-3">
          {defaultTemplates.map(t => (
            <div 
              key={t.id}
              onClick={() => onSelect(selectedTemplate === t.id ? '' : t.id)}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                selectedTemplate === t.id 
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-500' 
                  : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-slate-800'
              }`}
            >
              <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">{t.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.desc}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {!showAddForm ? (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl text-slate-500 dark:text-slate-400 text-sm font-medium hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              Tạo mẫu mới
            </button>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 animate-fade-in-up">
              <input
                type="text"
                placeholder="Tên mẫu (VD: Review ngắn gọn)"
                className="w-full mb-3 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
              />
              <textarea
                placeholder="Cấu trúc mẫu (VD: Mở đầu bằng câu hỏi, sau đó nêu ưu điểm, kết thúc bằng CTA...)"
                className="w-full mb-3 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 min-h-[80px]"
                value={newTemplateStructure}
                onChange={(e) => setNewTemplateStructure(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Hủy
                </button>
                <button
                  onClick={handleAddTemplate}
                  disabled={isSaving || !newTemplateName || !newTemplateStructure}
                  className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu mẫu'}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 custom-scrollbar">
            {customTemplates.length === 0 && !showAddForm && (
              <div className="text-center py-4 text-slate-400 text-sm italic">
                Chưa có mẫu nào. Hãy tạo mẫu riêng của bạn!
              </div>
            )}
            
            {customTemplates.map(t => (
              <div 
                key={t.id}
                onClick={() => onSelect(selectedTemplate === t.structure ? '' : t.structure)}
                className={`group relative cursor-pointer p-3 rounded-xl border transition-all ${
                  selectedTemplate === t.structure 
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-500' 
                    : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-slate-800'
                }`}
              >
                <div className="font-bold text-slate-700 dark:text-slate-200 text-sm pr-6">{t.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{t.structure}</div>
                
                <button
                  onClick={(e) => handleDeleteTemplate(t.id, e)}
                  className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Xóa mẫu"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PromptLibrary;
