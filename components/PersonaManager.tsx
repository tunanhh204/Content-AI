import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, where, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Persona } from '../types';

interface PersonaManagerProps {
  onSelect: (persona: Persona) => void;
}

const PersonaManager: React.FC<PersonaManagerProps> = ({ onSelect }) => {
  const [user] = useAuthState(auth);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newPersonaName, setNewPersonaName] = useState('');
  const [newPersonaDesc, setNewPersonaDesc] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setPersonas([]);
      return;
    }

    const q = query(
      collection(db, `users/${user.uid}/personas`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedPersonas: Persona[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Persona));
      setPersonas(loadedPersonas);
    });

    return () => unsubscribe();
  }, [user]);

  const handleCreate = async () => {
    if (!user || !newPersonaName || !newPersonaDesc) return;
    setLoading(true);
    try {
      await addDoc(collection(db, `users/${user.uid}/personas`), {
        userId: user.uid,
        name: newPersonaName,
        description: newPersonaDesc,
        createdAt: Date.now()
      });
      setNewPersonaName('');
      setNewPersonaDesc('');
      setIsCreating(false);
    } catch (error) {
      console.error("Error creating persona:", error);
      alert("Không thể tạo Persona. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !window.confirm("Bạn có chắc muốn xóa Persona này?")) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/personas`, id));
    } catch (error) {
      console.error("Error deleting persona:", error);
    }
  };

  if (!user) return null;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          🎭 Persona & Tone Giọng
        </h3>
        <button 
          onClick={() => setIsCreating(!isCreating)}
          className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
        >
          {isCreating ? 'Hủy' : '+ Thêm mới'}
        </button>
      </div>

      {isCreating && (
        <div className="mb-6 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900">
          <input
            type="text"
            placeholder="Tên Persona (VD: GenZ Hài Hước)"
            className="w-full mb-3 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
            value={newPersonaName}
            onChange={(e) => setNewPersonaName(e.target.value)}
          />
          <textarea
            placeholder="Mô tả chi tiết tone giọng (VD: Dùng nhiều emoji, ngôn ngữ trẻ trung, bắt trend...)"
            className="w-full mb-3 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none"
            value={newPersonaDesc}
            onChange={(e) => setNewPersonaDesc(e.target.value)}
          />
          <button
            onClick={handleCreate}
            disabled={loading || !newPersonaName || !newPersonaDesc}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Đang lưu...' : 'Lưu Persona'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {personas.map(persona => (
          <div 
            key={persona.id}
            onClick={() => onSelect(persona)}
            className="group relative p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 cursor-pointer transition-all hover:shadow-md bg-slate-50 dark:bg-slate-800/50"
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-sm">{persona.name}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{persona.description}</p>
              </div>
              <button
                onClick={(e) => handleDelete(persona.id, e)}
                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity p-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
        ))}
        
        {personas.length === 0 && !isCreating && (
          <div className="col-span-full text-center py-6 text-slate-400 text-sm italic">
            Chưa có Persona nào được lưu. Hãy tạo mới để sử dụng lại tone giọng thương hiệu của bạn.
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonaManager;
