import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, addDoc, query, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { HashtagSet } from '../types';

interface HashtagManagerProps {
  onSelect: (tags: string) => void;
}

const HashtagManager: React.FC<HashtagManagerProps> = ({ onSelect }) => {
  const [user] = useAuthState(auth);
  const [hashtagSets, setHashtagSets] = useState<HashtagSet[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTags, setNewTags] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Load hashtag sets
  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, `users/${user.uid}/hashtags`),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const sets = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as HashtagSet));
        setHashtagSets(sets);
      });
      return () => unsubscribe();
    } else {
      // Load from localStorage
      const saved = localStorage.getItem('hashtag_sets');
      if (saved) {
        setHashtagSets(JSON.parse(saved));
      }
    }
  }, [user]);

  const handleAddSet = async () => {
    if (!newName.trim() || !newTags.trim()) return;
    
    setIsSaving(true);
    const newSet: Omit<HashtagSet, 'id'> = {
      userId: user ? user.uid : 'local',
      name: newName,
      tags: newTags,
      createdAt: Date.now()
    };

    if (user) {
      try {
        await addDoc(collection(db, `users/${user.uid}/hashtags`), newSet);
      } catch (e) {
        console.error("Error adding hashtag set:", e);
        alert("Lỗi khi lưu bộ hashtag.");
      }
    } else {
      const setWithId = { ...newSet, id: Date.now().toString() };
      const updated = [setWithId, ...hashtagSets];
      setHashtagSets(updated);
      localStorage.setItem('hashtag_sets', JSON.stringify(updated));
    }

    setNewName('');
    setNewTags('');
    setShowAddForm(false);
    setIsSaving(false);
  };

  const handleDeleteSet = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Bạn có chắc muốn xóa bộ hashtag này?")) return;

    if (user) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/hashtags`, id));
      } catch (e) {
        console.error("Error deleting hashtag set:", e);
      }
    } else {
      const updated = hashtagSets.filter(t => t.id !== id);
      setHashtagSets(updated);
      localStorage.setItem('hashtag_sets', JSON.stringify(updated));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6 transition-colors duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span className="text-xl">#</span> Quản lý Hashtag
        </h3>
      </div>
      
      <div className="space-y-3">
        {!showAddForm ? (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl text-slate-500 dark:text-slate-400 text-sm font-medium hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Tạo bộ hashtag mới
          </button>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 animate-fade-in-up">
            <input
              type="text"
              placeholder="Tên bộ (VD: Thời trang hè)"
              className="w-full mb-3 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <textarea
              placeholder="Danh sách hashtag (VD: #thoitrang #muahe #sale...)"
              className="w-full mb-3 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 min-h-[80px]"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Hủy
              </button>
              <button
                onClick={handleAddSet}
                disabled={isSaving || !newName || !newTags}
                className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSaving ? 'Đang lưu...' : 'Lưu bộ hashtag'}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 custom-scrollbar">
          {hashtagSets.length === 0 && !showAddForm && (
            <div className="text-center py-4 text-slate-400 text-sm italic">
              Chưa có bộ hashtag nào.
            </div>
          )}
          
          {hashtagSets.map(t => (
            <div 
              key={t.id}
              onClick={() => onSelect(t.tags)}
              className="group relative cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-slate-800 transition-all"
            >
              <div className="font-bold text-slate-700 dark:text-slate-200 text-sm pr-6">{t.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{t.tags}</div>
              
              <button
                onClick={(e) => handleDeleteSet(t.id, e)}
                className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Xóa bộ hashtag"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HashtagManager;
