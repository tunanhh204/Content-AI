import React, { useState, useEffect } from 'react';
import { HistoryItem } from '../types';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';

interface ContentCalendarProps {
  onSelectHistoryItem: (item: HistoryItem) => void;
}

const ContentCalendar: React.FC<ContentCalendarProps> = ({ onSelectHistoryItem }) => {
  const [user] = useAuthState(auth);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) {
        // Fallback to local storage for non-logged in users
        const localHistory = localStorage.getItem('content_history');
        if (localHistory) {
          setHistoryItems(JSON.parse(localHistory));
        }
        return;
      }

      try {
        const q = query(
          collection(db, `users/${user.uid}/history`),
          orderBy('timestamp', 'desc')
        );
        const querySnapshot = await getDocs(q);
        const items: HistoryItem[] = [];
        querySnapshot.forEach((doc) => {
          items.push({ ...doc.data(), id: doc.id } as HistoryItem);
        });
        setHistoryItems(items);
      } catch (error) {
        console.error("Error fetching history for calendar:", error);
      }
    };

    fetchHistory();
  }, [user]);

  const daysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const firstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const renderCalendarDays = () => {
    const days = [];
    const totalDays = daysInMonth(currentDate);
    const startDay = firstDayOfMonth(currentDate);

    // Empty cells for previous month
    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-24 border border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50"></div>);
    }

    // Days of the month
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const isToday = new Date().toDateString() === date.toDateString();
      
      // Find items created on this day
      const dayItems = historyItems.filter(item => {
        const itemDate = new Date(item.timestamp);
        return itemDate.toDateString() === date.toDateString();
      });

      days.push(
        <div 
          key={day} 
          className={`h-24 border border-slate-100 dark:border-slate-700 p-1 relative hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${isToday ? 'bg-indigo-50/30 dark:bg-indigo-900/10' : ''}`}
          onClick={() => setSelectedDate(date)}
        >
          <div className={`text-xs font-semibold mb-1 ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {day}
          </div>
          <div className="flex flex-col gap-1 overflow-y-auto max-h-[calc(100%-20px)] no-scrollbar">
            {dayItems.map((item, idx) => (
              <div 
                key={item.id} 
                className="text-[10px] bg-white dark:bg-slate-700 p-1 rounded border border-slate-200 dark:border-slate-600 shadow-sm truncate hover:border-indigo-300 dark:hover:border-indigo-500"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHistoryItem(item);
                }}
                title={item.productName}
              >
                {item.platform === 'facebook' && '📘 '}
                {item.platform === 'tiktok' && '🎵 '}
                {item.platform === 'email' && '📧 '}
                {item.productName}
              </div>
            ))}
          </div>
        </div>
      );
    }

    return days;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span>📅</span> Lịch Content
        </h2>
        <div className="flex items-center gap-4">
          <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-600 dark:text-slate-300" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          <span className="font-semibold text-slate-700 dark:text-slate-200 min-w-[100px] text-center">
            Tháng {currentDate.getMonth() + 1}, {currentDate.getFullYear()}
          </span>
          <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-600 dark:text-slate-300" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>

      {/* Weekdays Header */}
      <div className="grid grid-cols-7 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700">
        {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(day => (
          <div key={day} className="py-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 flex-1 overflow-y-auto">
        {renderCalendarDays()}
      </div>
    </div>
  );
};

export default ContentCalendar;
