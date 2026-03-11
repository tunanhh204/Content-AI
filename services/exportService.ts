import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle, ExternalHyperlink } from "docx";
import saveAs from "file-saver";
import { GeneratedContent } from "../types";

// Helper function to create safe filenames from Product Name (fallback)
const createSafeFilename = (str: string): string => {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/đ/g, "d").replace(/Đ/g, "D") // Handle d/D
    .replace(/[^a-zA-Z0-9\s]/g, "") // Remove special characters
    .trim()
    .replace(/\s+/g, "") // Remove spaces completely
    .toLowerCase();
};

// Helper function to extract filename from URL path
const getFilenameFromUrl = (urlStr: string): string | null => {
  try {
    if (!urlStr) return null;
    
    // Ensure URL has protocol for parsing
    let fullUrl = urlStr;
    if (!/^https?:\/\//i.test(fullUrl)) {
        fullUrl = 'https://' + fullUrl;
    }
    
    const url = new URL(fullUrl);
    const pathname = url.pathname;
    
    // Remove trailing slash
    const cleanPath = pathname.replace(/\/$/, "");
    
    // Split segments and get the last one
    const segments = cleanPath.split('/');
    const lastSegment = segments.filter(s => s.length > 0).pop();
    
    if (lastSegment) {
        // Sanitize to ensure valid filename characters only (alphanumeric, dash, underscore, dot)
        return lastSegment.replace(/[^a-zA-Z0-9\-_.]/g, "");
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const exportToWord = async (productName: string, productLink: string, results: GeneratedContent[]) => {
  const children = [];

  // Title
  children.push(
    new Paragraph({
      text: `Content Marketing - ${productName}`,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    })
  );

  // Product Link (if exists)
  if (productLink && productLink.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: "Link sản phẩm: ",
            bold: true,
            font: "Calibri",
            size: 24, // 12pt
          }),
          new ExternalHyperlink({
            children: [
              new TextRun({
                text: productLink,
                style: "Hyperlink",
                font: "Calibri",
                size: 24,
              }),
            ],
            link: productLink,
          }),
        ],
      })
    );
  }

  children.push(
    new Paragraph({
      text: `Ngày tạo: ${new Date().toLocaleDateString('vi-VN')}`,
      alignment: AlignmentType.CENTER,
      spacing: { after: 800 },
    })
  );

  // Loop through results
  results.forEach((item, index) => {
    // Header for each sample
    children.push(
      new Paragraph({
        text: `Mẫu #${index + 1}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 },
        border: {
          bottom: {
            color: "E2E8F0",
            space: 1,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
      })
    );

    // Split content by newline to preserve formatting
    const lines = item.text.split('\n');
    lines.forEach((line) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: line,
              font: "Calibri",
              size: 24, // 12pt
            }),
          ],
          spacing: { after: 120 }, // Slight spacing between lines
        })
      );
    });

    // Separator between samples
    children.push(
      new Paragraph({
        text: "",
        spacing: { after: 400 },
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  
  // Priority 1: Get filename from URL Path (e.g., .../denledcanhroi -> denledcanhroi)
  let filename = getFilenameFromUrl(productLink);
  
  // Priority 2: Fallback to Product Name (e.g., "Đèn Led" -> "denled")
  if (!filename) {
    filename = createSafeFilename(productName);
  }

  // Final Fallback if everything is empty
  if (!filename) {
    filename = `content_${Date.now()}`;
  }

  saveAs(blob, `${filename}.docx`);
};