import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { generateMarketingContent } from '../services/geminiService';

interface BatchProcessorProps {
  onClose: () => void;
}

interface BatchItem {
  id: number;
  productName: string;
  productLink: string;
  description: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: string[];
}

const BatchProcessor: React.FC<BatchProcessorProps> = ({ onClose }) => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
      
      // Assume row 1 is header, data starts from row 2
      // Simple mapping: Col 0 = Name, Col 1 = Link, Col 2 = Desc
      const parsedItems: BatchItem[] = [];
      
      // Skip header
      for (let i = 1; i < data.length; i++) {
        const row = data[i] as any[];
        if (row && row[0]) {
          parsedItems.push({
            id: i,
            productName: row[0],
            productLink: row[1] || '',
            description: row[2] || '',
            status: 'pending'
          });
        }
      }
      setItems(parsedItems);
    };
    reader.readAsBinaryString(file);
  };

  const processBatch = async () => {
    setIsProcessing(true);
    let completed = 0;

    // Create a copy of items to process
    const itemsToProcess = [...items];

    for (let i = 0; i < itemsToProcess.length; i++) {
      const item = itemsToProcess[i];
      if (item.status === 'completed') {
        completed++;
        continue;
      }

      // Update status to processing
      setItems(prev => prev.map(p => p.id === item.id ? { ...p, status: 'processing' } : p));

      try {
        // Generate 1 version for batch to save tokens/time
        const contents = await generateMarketingContent(
          item.productName,
          item.productLink,
          [], // No images for batch for now
          1,
          item.description,
          "", // Default tone
          "facebook" // Default platform
        );

        // Update item with result
        item.status = 'completed';
        item.result = contents;
        
        setItems(prev => prev.map(p => p.id === item.id ? { ...p, status: 'completed', result: contents } : p));
      } catch (error) {
        console.error("Error processing item", item.id, error);
        item.status = 'error';
        setItems(prev => prev.map(p => p.id === item.id ? { ...p, status: 'error' } : p));
      }

      completed++;
      setProgress(Math.round((completed / itemsToProcess.length) * 100));
      
      // Small delay to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    setIsProcessing(false);
  };

  const handleExport = () => {
    // Create a combined export to Excel
    const wb = XLSX.utils.book_new();
    const wsData = [
      ['Product Name', 'Link', 'Description', 'Generated Content']
    ];
    
    items.forEach(item => {
      wsData.push([
        item.productName,
        item.productLink,
        item.description,
        item.result ? item.result.join('\n\n') : ''
      ]);
    });
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, "Batch Results");
    XLSX.writeFile(wb, "batch_content_genpro.xlsx");
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-4xl h-[80vh] flex flex-col shadow-2xl animate-fade-in-up">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span className="text-2xl">📦</span> Batch Processing (Beta)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Tạo nội dung hàng loạt từ file Excel</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6 overflow-hidden flex flex-col flex-grow">
          {!items.length ? (
            <div className="flex-grow flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-10 text-center bg-slate-50/50 dark:bg-slate-800/50 hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group">
              <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Tải lên file Excel (.xlsx)</p>
              <p className="text-sm text-slate-500 mb-6 max-w-md">
                Cấu trúc file: Cột A: Tên sản phẩm, Cột B: Link (tùy chọn), Cột C: Mô tả (tùy chọn)
              </p>
              
              <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-indigo-500/30 transition-all active:scale-95">
                Chọn file từ máy tính
                <input 
                  type="file" 
                  accept=".xlsx, .xls" 
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              
              <div className="mt-8 text-xs text-slate-400">
                Hỗ trợ file .xlsx, .xls tối đa 50 dòng để đảm bảo hiệu suất
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="flex justify-between items-center mb-4 bg-white dark:bg-slate-800 p-2 sticky top-0 z-10">
                <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Đã tải {items.length} sản phẩm
                </div>
                <div className="flex gap-3">
                  {progress === 100 ? (
                    <button 
                      onClick={handleExport}
                      className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 shadow-md transition-all hover:shadow-green-500/30 animate-bounce-in"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Xuất Excel
                    </button>
                  ) : (
                    <button 
                      onClick={processBatch}
                      disabled={isProcessing}
                      className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-70 disabled:cursor-not-allowed shadow-md transition-all"
                    >
                      {isProcessing ? (
                        <>
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                          Đang xử lý {progress}%
                        </>
                      ) : (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Bắt đầu tạo ({items.length})
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
              
              {/* Progress Bar */}
              {isProcessing && (
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 mb-4 overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300 ease-out" 
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              )}
              
              <div className="bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner flex-grow overflow-y-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="p-4 w-1/4">Sản phẩm</th>
                      <th className="p-4 w-32 text-center">Trạng thái</th>
                      <th className="p-4">Kết quả</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {items.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-4 font-medium text-slate-800 dark:text-slate-200">
                          <div className="truncate max-w-[200px]" title={item.productName}>{item.productName}</div>
                          {item.productLink && <a href={item.productLink} target="_blank" rel="noreferrer" className="text-xs text-blue-500 hover:underline truncate block max-w-[200px]">{item.productLink}</a>}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                            ${item.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 
                              item.status === 'processing' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 animate-pulse' :
                              item.status === 'error' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                              'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300'}`}>
                            {item.status === 'completed' && '✅ Hoàn thành'}
                            {item.status === 'processing' && '⏳ Đang xử lý'}
                            {item.status === 'error' && '❌ Lỗi'}
                            {item.status === 'pending' && '⚪ Chờ'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">
                          {item.result ? (
                            <div className="max-h-20 overflow-y-auto text-xs bg-slate-50 dark:bg-slate-800 p-2 rounded border border-slate-100 dark:border-slate-700 whitespace-pre-wrap">
                              {item.result[0]}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">- Chưa có nội dung -</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BatchProcessor;
