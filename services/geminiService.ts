import { GoogleGenAI, Type } from "@google/genai";

const getGeminiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Converts a File object to a Base64 string suitable for the Gemini API.
 */
const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Extract the base64 part (remove "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const generateMarketingContent = async (
  productName: string,
  productLink: string,
  imageFiles: File[],
  count: number = 5,
  productDescription: string = "",
  tone: string = "",
  platform: 'facebook' | 'tiktok' | 'ecommerce' | 'email' | 'hashtag' = 'facebook',
  template: string = "" // New parameter
): Promise<string[]> => {
  const ai = getGeminiClient();
  
  // Convert all images to base64 parts
  const imageParts = await Promise.all(
    imageFiles.map(async (file) => {
      const base64 = await fileToGenerativePart(file);
      return {
        inlineData: {
          mimeType: file.type,
          data: base64
        }
      };
    })
  );

  const linkToUse = productLink.trim() || "[Link trong Bio]";
  const descriptionPrompt = productDescription.trim() 
    ? `\n  THÔNG TIN BỔ SUNG TỪ NGƯỜI DÙNG (Hãy ưu tiên sử dụng thông tin này):\n  "${productDescription}"\n` 
    : "";
  
  const tonePrompt = tone 
    ? `\n  GIỌNG VĂN (TONE): Hãy viết với giọng văn "${tone}".\n` 
    : "";

  // Template specific instructions
  let templatePrompt = "";
  if (template) {
    templatePrompt += `\n  ÁP DỤNG CÔNG THỨC VIẾT: ${template}\n`;
    if (template === 'AIDA') templatePrompt += `  (Attention - Interest - Desire - Action)\n`;
    if (template === 'PAS') templatePrompt += `  (Problem - Agitation - Solution)\n`;
    if (template === 'FAB') templatePrompt += `  (Features - Advantages - Benefits)\n`;
    if (template === 'SSSS') templatePrompt += `  (Star - Story - Solution - Success)\n`;
  }

  // Using gemini-3-flash-preview for fast and creative output
  const modelId = "gemini-3-flash-preview"; 

  let prompt = "";

  if (platform === 'tiktok') {
    prompt = `
    Vai trò: Bạn là một Chuyên gia Kịch bản TikTok/Reels triệu view.
    Nhiệm vụ: Viết ${count} kịch bản video ngắn hấp dẫn dựa trên ảnh và tên sản phẩm: "${productName}".
    ${descriptionPrompt}
    ${tonePrompt}
    ${templatePrompt}

    YÊU CẦU CẤU TRÚC (BẮT BUỘC):
    Mỗi kịch bản phải tuân theo cấu trúc sau:
    🎬 **KỊCH BẢN TIKTOK/REELS: [Tên kịch bản giật gân]**
    ⏱️ Thời lượng: 15-30s
    
    1️⃣ **HOOK (3s đầu - QUAN TRỌNG NHẤT):** [2 câu đầu tiên cực kỳ giật gân, đánh trúng tim đen/nỗi đau hoặc sự tò mò tột độ để giữ chân người xem]
    2️⃣ **INTRO (Giới thiệu):** [Giới thiệu sản phẩm/vấn đề một cách tự nhiên]
    3️⃣ **BODY (Nội dung chính):** 
       - [Cảnh 1: Tính năng/Lợi ích 1]
       - [Cảnh 2: Tính năng/Lợi ích 2]
       - [Cảnh 3: Test thực tế/Review nhanh]
    4️⃣ **CTA (Kêu gọi hành động):** [Lời kêu gọi mua hàng/Click vào Bio khéo léo]
    
    LƯU Ý:
    - Dùng ngôn ngữ GenZ, bắt trend, nhanh gọn.
    - Mô tả cả hình ảnh/hành động (Visual) và lời thoại/âm thanh (Audio).
    - Output trả về là JSON Array chứa các chuỗi string.
    `;
  } else if (platform === 'ecommerce') {
    prompt = `
    Vai trò: Chuyên gia SEO Sàn TMĐT (Shopee/Lazada/TikTok Shop).
    Nhiệm vụ: Viết ${count} mẫu mô tả sản phẩm chuẩn SEO cho "${productName}".
    ${descriptionPrompt}
    ${tonePrompt}
    ${templatePrompt}

    YÊU CẦU CẤU TRÚC (BẮT BUỘC):
    Mỗi mẫu phải tuân theo cấu trúc sau:
    🛒 **[Tên sản phẩm chuẩn SEO - Chứa từ khóa chính - Giật tít nhẹ]**
    
    🔥 **ĐIỂM NỔI BẬT:**
    ✅ [Điểm nổi bật 1]
    ✅ [Điểm nổi bật 2]
    ✅ [Điểm nổi bật 3]
    
    📝 **THÔNG SỐ KỸ THUẬT:**
    - [Thông số 1]
    - [Thông số 2]
    - [Thông số 3]
    
    🛡️ **CHÍNH SÁCH BẢO HÀNH & CAM KẾT:**
    - [Chính sách 1]
    - [Chính sách 2]
    
    🎁 **ƯU ĐÃI KHI MUA HÔM NAY:**
    - [Ưu đãi]
    
    👉 Mua ngay tại: ${linkToUse}
    #${productName.replace(/\s+/g, '')} #Shopee #Lazada #TikTokShop
    
    LƯU Ý:
    - Tập trung vào từ khóa tìm kiếm.
    - Trình bày thoáng, dễ đọc trên điện thoại.
    - Output trả về là JSON Array chứa các chuỗi string.
    `;
  } else if (platform === 'email') {
    prompt = `
    Vai trò: Chuyên gia Email Marketing.
    Nhiệm vụ: Viết ${count} mẫu email chào hàng/khuyến mãi cho "${productName}".
    ${descriptionPrompt}
    ${tonePrompt}
    ${templatePrompt}

    YÊU CẦU CẤU TRÚC (BẮT BUỘC):
    Mỗi mẫu phải tuân theo cấu trúc sau:
    📧 **SUBJECT (Tiêu đề Email):** [Tiêu đề gây tò mò, tỉ lệ mở cao]
    
    👋 **BODY (Nội dung):**
    Chào [Tên khách hàng],
    
    [Đoạn mở đầu: Nêu vấn đề hoặc tin hot]
    
    [Đoạn giữa: Giới thiệu giải pháp/sản phẩm ${productName} và lợi ích chính]
    
    [Đoạn chốt: Ưu đãi khan hiếm và CTA]
    
    👉 [Nút kêu gọi hành động]: ${linkToUse}
    
    Trân trọng,
    [Tên Shop/Thương hiệu]
    
    LƯU Ý:
    - Văn phong chuyên nghiệp nhưng gần gũi.
    - Tiêu đề phải thực sự thu hút (Clickbait nhẹ).
    - Output trả về là JSON Array chứa các chuỗi string.
    `;
  } else if (platform === 'hashtag') {
    prompt = `
    Vai trò: Chuyên gia Social Media & Growth Hacking.
    Nhiệm vụ: Tạo ${count} bộ hashtag (mỗi bộ khoảng 15-20 hashtag) cho sản phẩm "${productName}".
    ${descriptionPrompt}
    
    YÊU CẦU:
    - Phân loại hashtag theo: #ThươngHiệu, #SảnPhẩm, #Ngách, #Trending, #VịTrí.
    - Mỗi bộ hashtag là một phong cách khác nhau (ví dụ: Bộ hashtag tiếp cận rộng, Bộ hashtag ngách, Bộ hashtag bán hàng).
    
    CẤU TRÚC OUTPUT:
    #️⃣ **BỘ HASHTAG ${1}: [Tên phong cách bộ hashtag]**
    [Danh sách hashtag]
    
    LƯU Ý:
    - Chỉ chọn hashtag có lượng tìm kiếm tốt và liên quan mật thiết.
    - Output trả về là JSON Array chứa các chuỗi string.
    `;
  } else {
    // Default: Facebook Ads (Existing Prompt)
    prompt = `
    Vai trò: Bạn là một Chuyên gia Copywriter thực chiến hàng đầu.
    Nhiệm vụ: Viết ${count} mẫu content bán hàng Facebook Ads dựa trên ảnh và tên sản phẩm: "${productName}".
    ${descriptionPrompt}
    ${tonePrompt}
    ${templatePrompt}
  
    YÊU CẦU CẤU TRÚC TUYỆT ĐỐI (KHÔNG ĐƯỢC SAI LỆCH):
    Mỗi mẫu phải là một chuỗi văn bản (String) có chứa ký tự xuống dòng (\\n) để hiển thị chính xác theo mẫu form dưới đây.
    ĐẶC BIỆT CHÚ TRỌNG VÀO 2 DÒNG ĐẦU TIÊN (HOOK) - Đây là yếu tố quyết định khách hàng có dừng lại đọc hay không!
  
    FORM MẪU BẮT BUỘC:
    [Icon] [Dòng 1: HOOK 1 - Câu giật tít cực mạnh đánh trúng "nỗi đau" hoặc "sự sung sướng" của khách hàng]
    [Icon] [Dòng 2: HOOK 2 - Câu khơi gợi sự tò mò tột độ hoặc đưa ra giải pháp không thể chối từ khiến họ phải đọc tiếp]
    🔰 [Tên Sản Phẩm Mới (Ngắn gọn 8-10 từ, KHÔNG dùng dấu "-")]
    [Icon] [Tính năng 2 từ] - [Tính năng 2 từ] - [Tính năng 2 từ]
    👉 Săn ngay: ${linkToUse}
    _______
    • [Lợi ích thực tế 1 không được trùng với tên sản phẩm - Ngắn gọn 10-12 từ]
    • [Lợi ích thực tế 2 không được trùng với tên sản phẩm - Ngắn gọn 10-12 từ]
    • [Lợi ích thực tế 3 không được trùng với tên sản phẩm - Ngắn gọn 10-12 từ]
    • [Lợi ích thực tế 4 không được trùng với tên sản phẩm - Ngắn gọn 10-12 từ]
    • [Lợi ích thực tế 5 không được trùng với tên sản phẩm - Ngắn gọn 10-12 từ]
    _______
    🎁 [Ưu đãi giật gân ngắn gọn 5-7 từ]
    ✅ [Giao hàng toàn quốc ngắn gọn 5-7 từ]
    ✅ [Cam kết uy tín ngắn gọn 5-7 từ]
  
    LƯU Ý CHI TIẾT:
    1. 2 DÒNG HOOK ĐẦU TIÊN: Phải thực sự "sát thủ", dùng ngôn từ thôi miên, đánh mạnh vào tâm lý khách hàng.
    2. Dòng 3: Tên sản phẩm phải thật kêu,Viết hoa chữ cái đầu tiên, bắt trend, độ dài tối đa 8-10 từ. TUYỆT ĐỐI KHÔNG chứa dấu gạch ngang (-).
    3. Dòng 4: Bắt buộc dùng dấu gạch ngang (-) để ngăn cách 3 tính năng. Mỗi tính năng đúng 2 từ. Ví dụ: 🔋 Pin trâu - Sạc nhanh - An toàn.
    4. Phần thân: Phải đủ 5 gạch đầu dòng (•). Nội dung lợi ích khoảng 10-12 từ, không lặp lại từ trong tên sản phẩm.
    5. Phần cuối: 3 dòng cuối (Ưu đãi, Giao hàng, Cam kết) mỗi dòng 5-7 từ.
    6. Các dòng ngăn cách (_______) phải được giữ nguyên.
    7. Output trả về là JSON Array chứa các chuỗi string (mỗi chuỗi là 1 bài post hoàn chỉnh với các ký tự \\n).
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          ...imageParts, // Spread all image parts here
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        },
        temperature: 0.85 // Higher creativity for catchy titles
      }
    });

    const jsonText = response.text;
    if (!jsonText) return [];
    
    // Parse the JSON response
    try {
      const parsedData = JSON.parse(jsonText);
      return Array.isArray(parsedData) ? parsedData : [];
    } catch (e) {
      console.warn("JSON Parse Warning, attempting cleanup", e);
      // Fallback for edge cases
      const cleanJson = jsonText.replace(/```json|```/g, '').trim();
      const parsedData = JSON.parse(cleanJson);
      return Array.isArray(parsedData) ? parsedData : [];
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const generateFacebookAdTitles = async (
  productName: string,
  baseContent: string
): Promise<string[]> => {
  const ai = getGeminiClient();
  const modelId = "gemini-3-flash-preview";

  const prompt = `
  Vai trò: Chuyên gia chạy quảng cáo Facebook (Facebook Ads Expert).
  Nhiệm vụ: Dựa trên tên sản phẩm "${productName}" và nội dung gốc: "${baseContent}", hãy tạo ra MỘT mẫu tiêu đề quảng cáo duy nhất theo định dạng bắt buộc dưới đây.

  YÊU CẦU CẤU TRÚC (BẮT BUỘC GIỮ NGUYÊN 2 DÒNG ĐẦU):
  Dòng 1: 5/5⭐ | 10.919+ lượt mua hàng 👉
  Dòng 2: 🎁 Giảm 45% - Miễn Ship Toàn Quốc 👉
  Dòng 3: [Tạo câu Hook 1: Nhấn mạnh Best Seller/Cháy hàng - Có Emoji đầu dòng]
  Dòng 4: [Tạo câu Hook 2: Nhấn mạnh Deal Khủng/Giới hạn - Có Emoji đầu dòng]
  Dòng 5: [Tạo câu Hook 3: Lợi ích/Săn Deal ngay - Có Emoji đầu dòng]

  LƯU Ý QUAN TRỌNG:
  1. Hai dòng đầu tiên PHẢI GIỮ NGUYÊN y hệt mẫu, không được thay đổi bất kỳ ký tự nào.
  2. Ba dòng sau (3, 4, 5) hãy sáng tạo dựa trên sản phẩm, dùng ngôn ngữ giật gân, thôi miên, tạo cảm giác khan hiếm (FOMO).
  3. TỰ ĐỘNG CHÈN EMOJI phù hợp (🔥, 🚀, ⚡, 💥, 🌟) vào đầu 3 dòng cuối.
  4. Output trả về là JSON Array chứa ĐÚNG 1 chuỗi string duy nhất (bao gồm cả 5 dòng trên nối với nhau bằng \\n).
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        },
        temperature: 0.9 
      }
    });

    const jsonText = response.text;
    if (!jsonText) return [];
    
    try {
      const parsedData = JSON.parse(jsonText);
      return Array.isArray(parsedData) ? parsedData : [];
    } catch (e) {
      const cleanJson = jsonText.replace(/```json|```/g, '').trim();
      const parsedData = JSON.parse(cleanJson);
      return Array.isArray(parsedData) ? parsedData : [];
    }
  } catch (error) {
    console.error("Gemini API Error (Ads):", error);
    throw error;
  }
};

export const regenerateSingleContent = async (
  productName: string,
  productLink: string,
  originalContent: string,
  productDescription: string = "",
  tone: string = ""
): Promise<string> => {
  const ai = getGeminiClient();
  const modelId = "gemini-3-flash-preview";

  const linkToUse = productLink.trim() || "[Link trong Bio]";
  const descriptionPrompt = productDescription.trim() 
    ? `\n  THÔNG TIN BỔ SUNG: "${productDescription}"\n` 
    : "";
  
  const tonePrompt = tone 
    ? `\n  GIỌNG VĂN (TONE): Hãy viết với giọng văn "${tone}".\n` 
    : "";

  const prompt = `
  Vai trò: Bạn là một Chuyên gia Copywriter thực chiến.
  Nhiệm vụ: Hãy viết lại mẫu content bán hàng dưới đây cho sản phẩm "${productName}" sao cho HẤP DẪN HƠN, THU HÚT HƠN, và CHỐT SALE TỐT HƠN.
  
  CONTENT GỐC CẦN CẢI THIỆN:
  "${originalContent}"

  ${descriptionPrompt}
  ${tonePrompt}

  YÊU CẦU:
  1. Giữ nguyên cấu trúc form mẫu (Tiêu đề, Tính năng, Lợi ích, Ưu đãi, Link).
  2. Thay đổi cách diễn đạt cho mới mẻ, sáng tạo hơn.
  3. Sử dụng emoji phù hợp.
  4. Link mua hàng: ${linkToUse}
  
  OUTPUT: Chỉ trả về nội dung văn bản mới (String), không kèm lời dẫn.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        temperature: 0.9
      }
    });

    return response.text || originalContent;
  } catch (error) {
    console.error("Gemini API Error (Regenerate):", error);
    throw error;
  }
};

export const analyzeImage = async (file: File): Promise<{ description: string, tone: string }> => {
  const ai = getGeminiClient();
  const modelId = "gemini-3-flash-preview";

  const base64 = await fileToGenerativePart(file);
  const imagePart = {
    inlineData: {
      mimeType: file.type,
      data: base64
    }
  };

  const prompt = `
  Vai trò: Chuyên gia phân tích hình ảnh sản phẩm Marketing.
  Nhiệm vụ: Phân tích hình ảnh này và trích xuất thông tin để viết quảng cáo.
  
  YÊU CẦU OUTPUT (JSON):
  {
    "description": "Mô tả chi tiết về sản phẩm (màu sắc, chất liệu, kiểu dáng, tính năng nổi bật nhìn thấy được). Viết ngắn gọn, súc tích dưới 50 từ.",
    "tone": "Đề xuất 1 tone giọng phù hợp nhất (Ví dụ: Sang trọng, Vui nhộn, Tối giản, Chuyên nghiệp, Ấm áp...)"
  }
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [imagePart, { text: prompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            tone: { type: Type.STRING }
          }
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) return { description: "", tone: "" };
    
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return { description: "", tone: "" };
  }
};

export const repurposeContent = async (
  originalContent: string,
  targetPlatform: 'facebook' | 'tiktok' | 'ecommerce' | 'email' | 'twitter' | 'linkedin',
  productName: string
): Promise<string> => {
  const ai = getGeminiClient();
  const modelId = "gemini-3-flash-preview";

  let platformInstruction = "";
  switch (targetPlatform) {
    case 'facebook':
      platformInstruction = "Viết lại thành bài đăng Facebook hấp dẫn, dùng emoji, cấu trúc rõ ràng, tập trung vào tương tác.";
      break;
    case 'tiktok':
      platformInstruction = "Viết lại thành kịch bản video TikTok ngắn (15-30s), chia thành các cảnh (Scene), có lời thoại và mô tả hành động, bắt trend.";
      break;
    case 'ecommerce':
      platformInstruction = "Viết lại thành mô tả sản phẩm chuẩn SEO cho sàn TMĐT (Shopee/Lazada), tập trung vào từ khóa, thông số kỹ thuật và ưu đãi.";
      break;
    case 'email':
      platformInstruction = "Viết lại thành Email Marketing chuyên nghiệp, có tiêu đề thu hút (Subject line) và lời kêu gọi hành động (CTA) rõ ràng.";
      break;
    case 'twitter':
      platformInstruction = "Viết lại thành chuỗi Tweet (Thread) hoặc một Tweet ngắn gọn, súc tích, dùng hashtag phù hợp, tối đa 280 ký tự nếu là single tweet.";
      break;
    case 'linkedin':
      platformInstruction = "Viết lại thành bài đăng LinkedIn chuyên nghiệp, chia sẻ kiến thức hoặc câu chuyện kinh doanh, tone giọng trang trọng hơn.";
      break;
    default:
      platformInstruction = "Viết lại nội dung này cho phù hợp với nền tảng mới.";
  }

  const prompt = `
  Vai trò: Chuyên gia Content Marketing đa nền tảng.
  Nhiệm vụ: Tái sử dụng (Repurpose) nội dung dưới đây sang nền tảng **${targetPlatform.toUpperCase()}** cho sản phẩm "${productName}".
  
  NỘI DUNG GỐC:
  "${originalContent}"

  YÊU CẦU:
  1. ${platformInstruction}
  2. Giữ nguyên các thông tin cốt lõi về sản phẩm (tên, tính năng, lợi ích).
  3. Thay đổi giọng văn và cấu trúc cho phù hợp với đặc thù của ${targetPlatform}.
  4. Chỉ trả về nội dung văn bản mới (String).
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        temperature: 0.8
      }
    });

    return response.text || originalContent;
  } catch (error) {
    console.error("Gemini Repurpose Error:", error);
    throw error;
  }
};

export const refineContent = async (
  currentContent: string,
  instruction: string,
  productName: string
): Promise<string> => {
  const ai = getGeminiClient();
  const modelId = "gemini-3-flash-preview";

  const prompt = `
  Vai trò: Trợ lý biên tập nội dung AI (AI Editor).
  Nhiệm vụ: Chỉnh sửa nội dung dưới đây theo yêu cầu cụ thể.

  NỘI DUNG GỐC:
  "${currentContent}"

  YÊU CẦU CHỈNH SỬA:
  "${instruction}"

  THÔNG TIN SẢN PHẨM:
  "${productName}"

  LƯU Ý:
  1. Chỉ thực hiện đúng yêu cầu chỉnh sửa (ví dụ: viết lại đoạn đầu, thêm thông tin, đổi giọng văn...).
  2. Giữ nguyên các thông tin sai lệch nếu không được yêu cầu sửa.
  3. Trả về toàn bộ nội dung sau khi đã chỉnh sửa hoàn chỉnh.
  4. Không thêm lời dẫn, chỉ trả về nội dung.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        temperature: 0.7
      }
    });

    return response.text || currentContent;
  } catch (error) {
    console.error("Gemini Refine Error:", error);
    throw error;
  }
};

export const spyAndRewrite = async (
  competitorContent: string,
  productName: string,
  productDescription: string,
  tone: string = ""
): Promise<string> => {
  const ai = getGeminiClient();
  const modelId = "gemini-3-flash-preview";

  const prompt = `
  Vai trò: Chuyên gia Copywriting và Growth Hacking.
  Nhiệm vụ: Phân tích bài viết của đối thủ và viết lại một bài mới cho sản phẩm của tôi với cấu trúc và phong cách tương tự (hoặc tốt hơn), nhưng nội dung hoàn toàn về sản phẩm của tôi.

  BÀI VIẾT ĐỐI THỦ (MẪU):
  "${competitorContent}"

  SẢN PHẨM CỦA TÔI:
  - Tên: ${productName}
  - Mô tả: ${productDescription}
  ${tone ? `- Tone giọng mong muốn: ${tone}` : ""}

  YÊU CẦU:
  1. Phân tích cấu trúc, hook, và các điểm mạnh của bài mẫu.
  2. Áp dụng cấu trúc đó để viết bài cho sản phẩm của tôi.
  3. Đảm bảo không sao chép y nguyên câu từ, chỉ học hỏi phong cách và flow bài viết.
  4. Tối ưu hóa để hấp dẫn hơn nếu có thể.
  5. Chỉ trả về nội dung bài viết mới.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        temperature: 0.85
      }
    });

    return response.text || "";
  } catch (error) {
    console.error("Gemini Spy Error:", error);
    throw error;
  }
};