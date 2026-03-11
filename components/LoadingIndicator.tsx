import React, { useState, useEffect, useMemo, useRef } from 'react';

interface LoadingIndicatorProps {
  mode?: 'content' | 'ads';
  productName?: string;
  platform?: string;
}

type LoadingStage = {
  id: string;
  label: string;
  messages: string[];
  duration: number; // Approximate duration in ms
};

const getContentStages = (productName: string = 'sản phẩm', platform: string = 'Facebook'): LoadingStage[] => [
  {
    id: 'analyze',
    label: 'Phân tích dữ liệu',
    messages: [
      `Đang tiếp nhận thông tin "${productName}"...`,
      "Quét hình ảnh và nhận diện đặc điểm...",
      "Phân tích từ khóa và xu hướng...",
      `Tối ưu hóa cho nền tảng ${platform}...`
    ],
    duration: 3000
  },
  {
    id: 'brainstorm',
    label: 'Xây dựng chiến lược',
    messages: [
      "Nghiên cứu đối thủ cạnh tranh...",
      "Tìm kiếm góc nhìn sáng tạo (Angle)...",
      "Xác định điểm đau (Pain Point) khách hàng...",
      "Lựa chọn giọng văn phù hợp..."
    ],
    duration: 3500
  },
  {
    id: 'draft',
    label: 'Sáng tạo nội dung',
    messages: [
      "Đang viết các tiêu đề thu hút (Hook)...",
      "Triển khai thân bài thuyết phục...",
      "Soạn thảo lời kêu gọi hành động (CTA)...",
      "Tạo biến thể nội dung khác nhau..."
    ],
    duration: 4000
  },
  {
    id: 'refine',
    label: 'Hoàn thiện & Tối ưu',
    messages: [
      "Kiểm tra chính tả và ngữ pháp...",
      "Thêm Emoji sinh động 🌟...",
      "Định dạng văn bản dễ đọc...",
      "Đang đóng gói kết quả..."
    ],
    duration: 3000
  }
];

const getAdsStages = (productName: string = 'sản phẩm'): LoadingStage[] => [
  {
    id: 'analyze',
    label: 'Phân tích sản phẩm',
    messages: [
      `Đang đọc nội dung gốc của "${productName}"...`,
      "Trích xuất USP (Điểm bán hàng độc nhất)...",
      "Phân tích tâm lý khách hàng mục tiêu...",
      "Đánh giá yếu tố thu hút..."
    ],
    duration: 2500
  },
  {
    id: 'strategy',
    label: 'Chiến lược quảng cáo',
    messages: [
      "Lựa chọn công thức viết tiêu đề Ads...",
      "Xác định yếu tố FOMO (Sợ bỏ lỡ)...",
      "Tìm kiếm từ khóa 'triệu view'...",
      "Định hình phong cách quảng cáo..."
    ],
    duration: 3000
  },
  {
    id: 'generate',
    label: 'Viết tiêu đề',
    messages: [
      "Đang viết các dòng Hook giật gân...",
      "Tạo sự khan hiếm ảo...",
      "Thêm các ưu đãi hấp dẫn...",
      "Kết hợp các yếu tố Viral..."
    ],
    duration: 3500
  },
  {
    id: 'optimize',
    label: 'Tối ưu hiển thị',
    messages: [
      "Chèn Emoji bắt mắt 🔥...",
      "Kiểm tra hiển thị trên Mobile...",
      "Cắt gọt từ ngữ thừa...",
      "Sắp hoàn thành..."
    ],
    duration: 2500
  }
];

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({ 
  mode = 'content', 
  productName = 'Sản phẩm', 
  platform = 'Facebook' 
}) => {
  const displayPlatform = platform.charAt(0).toUpperCase() + platform.slice(1);
  
  const stages = useMemo(() => 
    mode === 'ads' ? getAdsStages(productName) : getContentStages(productName, displayPlatform), 
  [mode, productName, displayPlatform]);
  
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [currentMessage, setCurrentMessage] = useState(stages[0].messages[0]);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    let isMounted = true;
    let stageTimeout: NodeJS.Timeout;
    let messageInterval: NodeJS.Timeout;
    let progressInterval: NodeJS.Timeout;

    // Reset state when stages change
    setCurrentStageIndex(0);
    setLogs([]);
    setProgress(0);

    const runStage = (index: number) => {
      if (index >= stages.length) return;

      const stage = stages[index];
      setCurrentStageIndex(index);

      // Rotate messages within the stage
      let msgIdx = 0;
      setCurrentMessage(stage.messages[0]);
      setLogs(prev => [...prev, `> ${stage.messages[0]}`]);
      
      messageInterval = setInterval(() => {
        if (!isMounted) return;
        msgIdx = (msgIdx + 1);
        if (msgIdx < stage.messages.length) {
          const msg = stage.messages[msgIdx];
          setCurrentMessage(msg);
          setLogs(prev => [...prev.slice(-20), `> ${msg}`]); // Keep last 20 logs
        }
      }, stage.duration / stage.messages.length); 

      // Move to next stage after duration
      stageTimeout = setTimeout(() => {
        clearInterval(messageInterval);
        if (isMounted && index < stages.length - 1) {
          runStage(index + 1);
        }
      }, stage.duration);
    };

    // Start the process
    runStage(0);

    // Smooth progress bar
    const totalDuration = stages.reduce((acc, stage) => acc + stage.duration, 0);
    const updateInterval = 50; // Update every 50ms
    const increment = 100 / (totalDuration / updateInterval);

    progressInterval = setInterval(() => {
      if (!isMounted) return;
      setProgress(prev => {
        if (prev >= 98) return 98; // Cap at 98% until actually finished
        return prev + increment;
      });
    }, updateInterval);

    return () => {
      isMounted = false;
      clearTimeout(stageTimeout);
      clearInterval(messageInterval);
      clearInterval(progressInterval);
    };
  }, [stages]);

  const currentStage = stages[currentStageIndex];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-md transition-opacity animate-fade-in-up">
      <div className="glass-card rounded-3xl shadow-2xl w-full max-w-lg mx-4 p-0 relative overflow-hidden flex flex-col border border-white/20 dark:border-slate-700/50 bg-white dark:bg-slate-900">
        
        {/* Header Gradient */}
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

        <div className="p-8 pb-6 flex flex-col items-center">
          {/* Spinner Section */}
          <div className="relative mb-8">
             {/* Pulse Ring Effect */}
             <div className="absolute inset-0 rounded-full animate-pulse-ring bg-indigo-500/20"></div>
             
             <div className="relative bg-white/80 dark:bg-slate-800/80 p-4 rounded-full shadow-lg border border-indigo-50 dark:border-slate-700 z-10 backdrop-blur-sm">
               <svg className="animate-spin h-14 w-14 text-indigo-600 dark:text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
               
               {/* Icon in center */}
               <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {Math.round(progress)}%
               </div>
             </div>
          </div>

          {/* Stage Indicators */}
          <div className="w-full flex justify-between mb-8 px-2 relative">
            {/* Connecting Line */}
            <div className="absolute top-1.5 left-6 right-6 h-0.5 bg-slate-200 dark:bg-slate-700 -z-10"></div>
            
            {stages.map((stage, idx) => {
              const isActive = idx === currentStageIndex;
              const isCompleted = idx < currentStageIndex;
              
              return (
                <div key={stage.id} className="flex flex-col items-center gap-2 flex-1">
                  <div className={`w-3.5 h-3.5 rounded-full transition-all duration-500 border-2 
                    ${isActive ? 'bg-indigo-600 border-indigo-100 dark:border-indigo-900 scale-125 shadow-lg shadow-indigo-500/30' : 
                      isCompleted ? 'bg-green-500 border-green-100 dark:border-green-900' : 'bg-slate-200 dark:bg-slate-700 border-slate-100 dark:border-slate-600'}`}
                  ></div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors duration-300 text-center max-w-[80px] leading-tight
                    ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 
                      isCompleted ? 'text-green-500' : 'text-slate-300 dark:text-slate-600'}`}
                  >
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Current Action Title */}
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2 text-center animate-pulse">
            {currentStage.label}...
          </h3>
          
          {/* Current Message */}
          <p className="text-slate-500 dark:text-slate-400 text-center text-sm font-medium mb-6 min-h-[20px]">
            {currentMessage}
          </p>

          {/* Progress Bar */}
          <div className="w-full bg-slate-100 dark:bg-slate-700/50 rounded-full h-2 mb-0 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(99,102,241,0.5)]"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Terminal / Log View */}
        <div className="bg-slate-900 p-4 border-t border-slate-800 w-full h-32 overflow-hidden flex flex-col font-mono text-xs">
          <div className="flex items-center gap-1.5 mb-2 opacity-50">
             <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
             <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
             <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
             <span className="ml-2 text-slate-400">AI Activity Log</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 no-scrollbar flex flex-col justify-end">
            {logs.map((log, idx) => (
              <div key={idx} className="text-slate-300 animate-fade-in-right">
                <span className="text-green-400 mr-2">$</span>
                {log.startsWith('>') ? log.substring(2) : log}
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>

      </div>
    </div>
  );
};

export default LoadingIndicator;