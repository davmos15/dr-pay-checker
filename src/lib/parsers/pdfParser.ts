import {
  PDFExtractionResult,
  ShiftPDFExtractionResult,
  PayslipLine,
} from '../engine/types';
import { getAllEBAs } from '../ebas/loader';

/** Lazily load pdfjs-dist to avoid bloating initial bundle. */
async function loadPdfJs() {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  return pdfjsLib;
}

/** Extract all text content from a PDF file. */
export async function extractTextFromPDF(file: File): Promise<string> {
  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const textParts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map(item => ('str' in item ? item.str : ''))
      .join(' ');
    textParts.push(pageText);
  }

  return textParts.join('\n');
}

/** Try to detect the EBA from extracted text. */
function detectEBA(text: string): string | null {
  const ebas = getAllEBAs();
  const upperText = text.toUpperCase();

  for (const eba of ebas) {
    // Strong identifiers
    if (
      (upperText.includes('VPHS') || upperText.includes('DIT')) &&
      (upperText.includes('AMA') || upperText.includes('DOCTORS IN TRAINING'))
    ) {
      return eba.id;
    }

    // Short name match
    if (upperText.includes(eba.shortName.toUpperCase())) {
      return eba.id;
    }

    // Try keywords from full name (words > 3 chars)
    const keywords = eba.name
      .toUpperCase()
      .split(/\s+/)
      .filter(w => w.length > 3);
    const matchCount = keywords.filter(kw => upperText.includes(kw)).length;
    if (matchCount >= 3) {
      return eba.id;
    }
  }

  return null;
}

/** Try to detect classification codes from extracted text. */
function detectClassifications(text: string): string[] {
  const ebas = getAllEBAs();
  const found: string[] = [];

  for (const eba of ebas) {
    for (const c of eba.classifications) {
      // Match exact codes like "HM11", "HM13"
      const codeRegex = new RegExp(`\\b${c.code}\\b`, 'i');
      if (codeRegex.test(text) && !found.includes(c.code)) {
        found.push(c.code);
      }

      // Match label fragments like "Hospital Medical Officer Year 1"
      if (
        text.toLowerCase().includes(c.label.toLowerCase()) &&
        !found.includes(c.code)
      ) {
        found.push(c.code);
      }
    }
  }

  return found;
}

/** Try to extract pay line items from text. */
function extractPayslipLines(text: string): PayslipLine[] {
  const lines: PayslipLine[] = [];

  // Pattern: description followed by hours, rate, amount
  // e.g. "Ordinary Hours    38.00    $49.71    $1,888.94"
  const fullRegex =
    /([A-Za-z][\w\s/()-]+?)\s+(\d+\.?\d*)\s+\$?([\d,]+\.?\d*)\s+\$?([\d,]+\.?\d*)/g;

  let match;
  while ((match = fullRegex.exec(text)) !== null) {
    const description = match[1].trim();
    const hours = parseFloat(match[2]);
    const rate = parseFloat(match[3].replace(/,/g, ''));
    const amount = parseFloat(match[4].replace(/,/g, ''));

    if (description && amount > 0) {
      lines.push({ description, hours, rate, amount });
    }
  }

  // Fallback: simpler pattern with just description and amount
  if (lines.length === 0) {
    const simpleRegex = /([A-Za-z][\w\s/()-]+?)\s+\$?([\d,]+\.\d{2})/g;
    while ((match = simpleRegex.exec(text)) !== null) {
      const description = match[1].trim();
      const amount = parseFloat(match[2].replace(/,/g, ''));
      if (description && amount > 0) {
        lines.push({ description, hours: 0, rate: 0, amount });
      }
    }
  }

  return lines;
}

/** Parse a payslip PDF and extract EBA, classification, and pay lines. */
export async function parsePayslipPDF(file: File): Promise<PDFExtractionResult> {
  const rawText = await extractTextFromPDF(file);
  const warnings: string[] = [];

  const detectedEBAId = detectEBA(rawText);
  const detectedClassificationCodes = detectClassifications(rawText);
  const payslipLines = extractPayslipLines(rawText);

  if (!detectedEBAId) {
    warnings.push(
      'Could not automatically detect your EBA from this payslip. Please select it manually below.'
    );
  }
  if (detectedClassificationCodes.length === 0) {
    warnings.push(
      'Could not detect your classification from this payslip. Please select it manually below.'
    );
  }
  if (payslipLines.length === 0) {
    warnings.push(
      'Could not extract pay line items from this PDF. You can add them manually below.'
    );
  }

  // Determine confidence
  let confidence: PDFExtractionResult['confidence'] = 'low';
  if (detectedEBAId && detectedClassificationCodes.length > 0 && payslipLines.length > 0) {
    confidence = 'high';
  } else if (detectedEBAId || detectedClassificationCodes.length > 0) {
    confidence = 'medium';
  }

  return {
    rawText,
    detectedEBAId,
    detectedClassificationCodes,
    payslipLines,
    confidence,
    warnings,
  };
}

/** Parse a roster/timesheet PDF and extract shift data. */
export async function parseShiftPDF(
  file: File
): Promise<ShiftPDFExtractionResult> {
  const rawText = await extractTextFromPDF(file);
  const shifts: ShiftPDFExtractionResult['shifts'] = [];
  const warnings: string[] = [];

  // Pattern: dd/mm/yyyy followed by start and end times
  // Handles formats like "26/01/2026 07:30 17:00" or "26/01/2026 07:30 - 17:00"
  const shiftRegex =
    /(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}[:.]\d{2})\s*[-–]?\s*(\d{1,2}[:.]\d{2})/g;

  let match;
  while ((match = shiftRegex.exec(rawText)) !== null) {
    const date = match[1];
    const startTime = match[2].replace('.', ':');
    const endTime = match[3].replace('.', ':');

    // Normalize to HH:MM
    const normalizeTime = (t: string) => {
      const [h, m] = t.split(':');
      return `${h.padStart(2, '0')}:${m}`;
    };

    shifts.push({
      date,
      startTime: normalizeTime(startTime),
      endTime: normalizeTime(endTime),
      isOncall: false,
    });
  }

  // Check for on-call markers near detected shifts
  const oncallRegex = /on[\s-]?call|standby|\bOC\b/gi;
  if (oncallRegex.test(rawText)) {
    warnings.push(
      'On-call markers detected in PDF. Please review the On-Call column for accuracy.'
    );
  }

  const confidence: ShiftPDFExtractionResult['confidence'] =
    shifts.length >= 5 ? 'high' : shifts.length > 0 ? 'medium' : 'low';

  if (shifts.length === 0) {
    warnings.push(
      'Could not automatically detect shift times from this PDF. Please enter shifts manually or use CSV upload.'
    );
  }

  return { rawText, shifts, confidence, warnings };
}
