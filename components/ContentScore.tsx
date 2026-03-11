import React, { useMemo } from 'react';

interface ContentScoreProps {
  content: string;
  productName: string;
  platform: string;
}

const ContentScore: React.FC<ContentScoreProps> = ({ content, productName, platform }) => {
  const score = useMemo(() => {
    let points = 0;
    const maxPoints = 100;
    const feedback: string[] = [];

    // 1. Length Check
    const wordCount = content.split(/\s+/).length;
    let lengthScore = 0;
    
    if (platform === 'tiktok') {
      // TikTok: Short is better (50-150 words)
      if (wordCount >= 50 && wordCount <= 150) lengthScore = 20;
      else if (wordCount < 50) { lengthScore = 10; feedback.push("Hơi ngắn cho TikTok"); }
      else { lengthScore = 10; feedback.push("Hơi dài cho TikTok"); }
    } else if (platform === 'facebook') {
      // FB: Medium (100-300 words)
      if (wordCount >= 50 && wordCount <= 300) lengthScore = 20;
      else if (wordCount < 50) { lengthScore = 10; feedback.push("Hơi ngắn cho Facebook"); }
      else { lengthScore = 15; feedback.push("Bài viết khá dài, cần hình ảnh hấp dẫn"); }
    } else {
      lengthScore = 20;
    }
    points += lengthScore;

    // 2. Keyword Presence
    const lowerContent = content.toLowerCase();
    const lowerProduct = productName.toLowerCase();
    if (lowerContent.includes(lowerProduct)) {
      points += 30;
    } else {
      feedback.push("Thiếu tên sản phẩm trong bài");
    }

    // 3. Call to Action (CTA)
    const ctaKeywords = ['mua ngay', 'đặt hàng', 'inbox', 'liên hệ', 'click', 'bấm vào', 'tại đây', 'link'];
    if (ctaKeywords.some(k => lowerContent.includes(k))) {
      points += 20;
    } else {
      feedback.push("Thiếu lời kêu gọi hành động (CTA)");
    }

    // 4. Hashtags
    if (platform !== 'email') {
      const hashtagCount = (content.match(/#/g) || []).length;
      if (hashtagCount >= 3) {
        points += 15;
      } else {
        feedback.push("Nên thêm hashtag (#)");
        points += 5;
      }
    } else {
      points += 15; // Email doesn't need hashtags
    }

    // 5. Formatting (Emoji/Bullet points)
    const hasEmoji = /\p{Emoji}/u.test(content);
    const hasBullets = content.includes('- ') || content.includes('•') || content.includes('+');
    
    if (hasEmoji) points += 10;
    else feedback.push("Thêm emoji để sinh động hơn");
    
    if (hasBullets) points += 5;

    return { total: Math.min(points, 100), feedback };
  }, [content, productName, platform]);

  const getColor = (s: number) => {
    if (s >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (s >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold uppercase text-slate-500">SEO Score</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${getColor(score.total)}`}>
          {score.total}/100
        </span>
      </div>
      
      {score.feedback.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {score.feedback.map((fb, i) => (
            <span key={i} className="text-[10px] px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded">
              ⚠️ {fb}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContentScore;
