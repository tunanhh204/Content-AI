import React, { useState, useMemo, useRef, useEffect } from 'react';
import { HistoryItem } from '../types';
import ConfirmationModal from './ConfirmationModal';

interface HistoryListProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string, e?: React.MouseEvent) => void;
  onDeleteMultiple: (ids: string[]) => void;
  onClear: () => void;
}

type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc';
type ModalType = 'single' | 'multiple' | 'clear' | null;

const DAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const HistoryList: React.FC<HistoryListProps> = ({ history, onSelect, onDelete, onDeleteMultiple, onClear }) => {
  // Filter States
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [sortOption, setSortOption] = useState<SortOption>('date_desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // UI States
  const [showCalendar, setShowCalendar] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [viewDate, setViewDate] = useState(new Date()); // For calendar navigation
  
  // Confirmation Modal States
  const [modalType, setModalType] = useState<ModalType>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const calendarRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  // Close popups when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setShowCalendar(false);
      }
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
        setShowSortMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calendar Logic
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handlePrevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));

  const isSameDay = (d1: Date, d2: Date) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    
    if (!startDate || (startDate && endDate)) {
      setStartDate(clickedDate);
      setEndDate(null);
    } else {
      // Start date exists, end date is null
      if (clickedDate < startDate) {
        setStartDate(clickedDate);
        setEndDate(startDate);
      } else {
        setEndDate(clickedDate);
      }
    }
  };

  const isInRange = (date: Date) => {
    if (!startDate || !endDate) return false;
    return date > startDate && date < endDate;
  };

  // Filter & Sort Logic
  const filteredAndSortedHistory = useMemo(() => {
    let result = [...history];

    // Filter by Date Range
    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      result = result.filter(item => item.timestamp >= start.getTime());
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      result = result.filter(item => item.timestamp <= end.getTime());
    } else if (startDate) {
       // If only start date is selected, filter for that specific day
       const end = new Date(startDate);
       end.setHours(23, 59, 59, 999);
       result = result.filter(item => item.timestamp <= end.getTime());
    }

    // Sort
    result.sort((a, b) => {
      switch (sortOption) {
        case 'date_desc': return b.timestamp - a.timestamp;
        case 'date_asc': return a.timestamp - b.timestamp;
        case 'name_asc': return a.productName.localeCompare(b.productName);
        case 'name_desc': return b.productName.localeCompare(a.productName);
        default: return 0;
      }
    });

    return result;
  }, [history, startDate, endDate, sortOption]);

  // Pagination Logic
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredAndSortedHistory]);

  const totalPages = Math.ceil(filteredAndSortedHistory.length / itemsPerPage);
  const currentItems = filteredAndSortedHistory.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Handle Selection
  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    // Select all visible items across all pages or just current page?
    // Usually "Select All" implies all filtered items.
    const visibleIds = filteredAndSortedHistory.map(item => item.id);
    const allVisibleSelected = visibleIds.every(id => selectedIds.has(id));

    if (allVisibleSelected) {
      // Deselect all visible
      const newSelected = new Set(selectedIds);
      visibleIds.forEach(id => newSelected.delete(id));
      setSelectedIds(newSelected);
    } else {
      // Select all visible
      const newSelected = new Set(selectedIds);
      visibleIds.forEach(id => newSelected.add(id));
      setSelectedIds(newSelected);
    }
  };


  // Handle Delete Interactions
  const handleRequestDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setItemToDelete(id);
    setModalType('single');
  };

  const handleRequestClear = () => {
    setModalType('clear');
  };

  const handleRequestBulkDelete = () => {
    if (selectedIds.size > 0) {
      setModalType('multiple');
    }
  };

  const confirmAction = () => {
    if (modalType === 'single' && itemToDelete) {
      onDelete(itemToDelete);
      // Remove from selection if present
      const newSelected = new Set(selectedIds);
      newSelected.delete(itemToDelete);
      setSelectedIds(newSelected);
      setItemToDelete(null);
    } else if (modalType === 'multiple') {
      onDeleteMultiple(Array.from(selectedIds));
      setSelectedIds(new Set());
    } else if (modalType === 'clear') {
      onClear();
      setSelectedIds(new Set());
    }
    setModalType(null);
  };

  const hasActiveFilters = startDate !== null;
  const isAllVisibleSelected = filteredAndSortedHistory.length > 0 && filteredAndSortedHistory.every(item => selectedIds.has(item.id));

  const getSortLabel = (option: SortOption) => {
    switch(option) {
        case 'date_desc': return 'Mới nhất';
        case 'date_asc': return 'Cũ nhất';
        case 'name_asc': return 'Tên A-Z';
        case 'name_desc': return 'Tên Z-A';
        default: return 'Sắp xếp';
    }
  };

  const formatDateShort = (date: Date) => {
      return `${date.getDate()}/${date.getMonth() + 1}`;
  };

  if (history.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        onConfirm={confirmAction}
        title={
          modalType === 'single' ? "Xóa mục lịch sử?" :
          modalType === 'multiple' ? `Xóa ${selectedIds.size} mục đã chọn?` :
          "Xóa toàn bộ lịch sử?"
        }
        message={
           modalType === 'single' ? "Bạn có chắc chắn muốn xóa mục này không? Hành động này không thể hoàn tác." :
           modalType === 'multiple' ? "Các mục đã chọn sẽ bị xóa vĩnh viễn. Hành động này không thể hoàn tác." :
           "Tất cả lịch sử tạo content sẽ bị xóa vĩnh viễn. Bạn có chắc chắn không?"
        }
        confirmText="Xóa"
        isDanger={true}
      />

      {/* Header & Toolbar */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span className="text-xl">🕒</span> Lịch sử
        </h3>
        
        <div className="flex items-center gap-2 relative">
             {/* Date Filter Toggle Button */}
            <div ref={calendarRef} className="relative">
                <button
                    onClick={() => setShowCalendar(!showCalendar)}
                    className={`flex items-center gap-2 p-2 rounded-xl transition-all relative ${
                        hasActiveFilters || showCalendar 
                        ? 'bg-indigo-50 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200 dark:ring-slate-600' 
                        : 'bg-white/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 backdrop-blur-sm'
                    }`}
                    title="Lọc theo ngày"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {hasActiveFilters && (
                        <span className="text-xs font-semibold whitespace-nowrap">
                            {formatDateShort(startDate!)} 
                            {endDate && ` - ${formatDateShort(endDate)}`}
                        </span>
                    )}
                </button>

                {/* Calendar Popup */}
                {showCalendar && (
                    <div className="absolute right-0 mt-2 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 p-4 z-30 w-72 animate-fade-in-up origin-top-right glass">
                        <div className="flex items-center justify-between mb-4">
                            <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                            </button>
                            <span className="font-semibold text-slate-700 dark:text-slate-200">Tháng {viewDate.getMonth() + 1}, {viewDate.getFullYear()}</span>
                            <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {DAYS.map(d => <div key={d} className="text-center text-xs font-bold text-slate-400 dark:text-slate-500">{d}</div>)}
                        </div>

                        <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: getFirstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth()) }).map((_, i) => (
                                <div key={`empty-${i}`} className="h-8 w-8" />
                            ))}
                            {Array.from({ length: getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth()) }).map((_, i) => {
                                const day = i + 1;
                                const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
                                const isStart = startDate && isSameDay(date, startDate);
                                const isEnd = endDate && isSameDay(date, endDate);
                                const inRange = isInRange(date);
                                
                                return (
                                    <button
                                        key={day}
                                        onClick={() => handleDateClick(day)}
                                        className={`h-8 w-8 flex items-center justify-center text-sm transition-all rounded-full relative
                                            ${isStart ? 'bg-indigo-600 text-white font-bold z-10 shadow-md' : ''}
                                            ${isEnd ? 'bg-indigo-600 text-white font-bold z-10 shadow-md' : ''}
                                            ${inRange ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-none' : ''}
                                            ${!isStart && !isEnd && !inRange ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700' : ''}
                                            ${isStart && endDate ? 'rounded-r-none' : ''}
                                            ${isEnd && startDate ? 'rounded-l-none' : ''}
                                        `}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>
                        
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                {startDate ? (endDate ? 'Đã chọn khoảng thời gian' : 'Chọn ngày kết thúc') : 'Chọn ngày bắt đầu'}
                            </span>
                            {hasActiveFilters && (
                                <button 
                                    onClick={() => { setStartDate(null); setEndDate(null); }}
                                    className="text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400 font-medium transition-colors"
                                >
                                    Xóa lọc
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Sort Toggle Button */}
            <div ref={sortMenuRef} className="relative">
                <button
                    onClick={() => setShowSortMenu(!showSortMenu)}
                    className={`p-2 rounded-xl transition-all flex items-center gap-1 ${
                        showSortMenu
                        ? 'bg-indigo-50 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200 dark:ring-slate-600'
                        : 'bg-white/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 backdrop-blur-sm'
                    }`}
                    title="Sắp xếp"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                    </svg>
                </button>

                {/* Sort Dropdown Menu */}
                {showSortMenu && (
                    <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 py-1 z-20 animate-fade-in-up origin-top-right glass">
                        {(['date_desc', 'date_asc', 'name_asc', 'name_desc'] as SortOption[]).map((option) => (
                            <button
                                key={option}
                                onClick={() => {
                                    setSortOption(option);
                                    setShowSortMenu(false);
                                }}
                                className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between transition-colors ${
                                    sortOption === option 
                                    ? 'bg-indigo-50 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-medium' 
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                                }`}
                            >
                                {getSortLabel(option)}
                                {sortOption === option && (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Action Buttons: Delete Selected or Clear All */}
            {selectedIds.size > 0 ? (
                <button
                    onClick={handleRequestBulkDelete}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 border border-red-200 dark:border-red-800 transition-all font-medium text-sm shadow-sm hover:shadow"
                    title="Xóa các mục đã chọn"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Xóa ({selectedIds.size})
                </button>
            ) : (
                <button
                    onClick={handleRequestClear}
                    className="p-2 rounded-xl bg-white/50 dark:bg-slate-800/50 text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 hover:border-red-200 dark:hover:border-red-800 border border-slate-200 dark:border-slate-700 transition-all backdrop-blur-sm"
                    title="Xóa tất cả lịch sử"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            )}
        </div>
      </div>

      {/* Results Summary & Select All Row */}
      <div className="flex items-center justify-between px-1">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Hiển thị <b>{filteredAndSortedHistory.length}</b> kết quả 
              {hasActiveFilters && ' (đang lọc)'}
          </div>
          
          {filteredAndSortedHistory.length > 0 && (
             <button 
               onClick={handleSelectAll}
               className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 transition-colors"
             >
                <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${isAllVisibleSelected ? 'bg-indigo-600 border-indigo-600' : 'border-slate-400 dark:border-slate-600'}`}>
                    {isAllVisibleSelected && <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                </div>
                Chọn tất cả
             </button>
          )}
      </div>

      {/* List */}
      <div className="grid grid-cols-1 gap-4 max-h-[600px] overflow-y-auto pr-1 custom-scrollbar">
        {currentItems.length > 0 ? (
            currentItems.map((item, index) => {
              const isSelected = selectedIds.has(item.id);
              return (
                <div
                    key={item.id}
                    onClick={() => onSelect(item)}
                    className={`p-4 rounded-xl shadow-sm border cursor-pointer hover:shadow-md transition-all group relative flex gap-4 animate-fade-in-up
                        ${isSelected 
                            ? 'bg-indigo-50 dark:bg-slate-800/80 border-indigo-300 dark:border-indigo-700 ring-1 ring-indigo-200 dark:ring-indigo-800' 
                            : 'glass-card hover:border-indigo-300 dark:hover:border-indigo-500'
                        }
                    `}
                    style={{ animationDelay: `${index * 50}ms` }}
                >
                    {/* Checkbox for Selection */}
                    <div 
                        className="flex-shrink-0 flex items-center" 
                        onClick={(e) => toggleSelect(item.id, e)}
                    >
                         <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer
                            ${isSelected 
                                ? 'bg-indigo-600 border-indigo-600 shadow-sm' 
                                : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-500 group-hover:border-indigo-400'
                            }`}
                         >
                            {isSelected && (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                            )}
                         </div>
                    </div>

                    {/* Thumbnail */}
                    <div className="flex-shrink-0 w-20 h-20 bg-slate-100 dark:bg-slate-700 rounded-lg overflow-hidden border border-slate-100 dark:border-slate-600 flex items-center justify-center shadow-inner">
                        {item.thumbnail ? (
                        <img src={item.thumbnail} alt="Product Thumbnail" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        ) : (
                        <span className="text-2xl opacity-50 grayscale group-hover:grayscale-0 transition-all">📷</span>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                        <h4 className="font-semibold text-slate-800 dark:text-slate-100 line-clamp-1 text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mr-6">
                            {item.productName}
                        </h4>
                        <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                            {new Date(item.timestamp).toLocaleDateString('vi-VN')}
                        </span>
                        </div>

                        {/* Snippet */}
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {item.results[0]?.text.replace(/[#*`]/g, '') || "Không có nội dung xem trước"}
                        </p>

                        <div className="mt-2 flex gap-2">
                            <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-600 group-hover:border-indigo-200 dark:group-hover:border-indigo-800 transition-colors">
                                {item.results.length} mẫu
                            </span>
                            {item.productLink && (
                                <span className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-800 max-w-[120px] truncate">
                                Link: {item.productLink}
                                </span>
                            )}
                        </div>
                    </div>
                    
                    {/* Individual Delete Button */}
                    <button
                        onClick={(e) => handleRequestDelete(item.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 dark:hover:text-red-400 p-1.5 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-all absolute bottom-2 right-2 hover:scale-110"
                        title="Xóa mục này"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            )})
        ) : (
             <div className="text-center py-12 text-slate-400 dark:text-slate-500 bg-white/50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 backdrop-blur-sm">
                <div className="text-4xl mb-3 opacity-20">📭</div>
                <p>Không tìm thấy kết quả nào.</p>
                {hasActiveFilters && (
                    <button 
                        onClick={() => { setStartDate(null); setEndDate(null); }}
                        className="mt-2 text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                    >
                        Xóa bộ lọc
                    </button>
                )}
             </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-4 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-slate-500 dark:text-slate-400"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
              // Logic to show: First, Last, Current, and neighbors
              if (
                page === 1 || 
                page === totalPages || 
                (page >= currentPage - 1 && page <= currentPage + 1)
              ) {
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${
                      currentPage === page
                        ? 'bg-indigo-600 text-white shadow-md scale-105'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {page}
                  </button>
                );
              } else if (
                page === currentPage - 2 || 
                page === currentPage + 2
              ) {
                return <span key={page} className="text-slate-400 px-1">...</span>;
              }
              return null;
            })}
          </div>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-slate-500 dark:text-slate-400"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default HistoryList;