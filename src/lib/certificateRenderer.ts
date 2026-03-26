import jsPDF from 'jspdf';

export interface CertificateField {
  key: string;
  label: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  fontSize: number;
  fontColor: string;
  fontWeight: 'normal' | 'bold' | 'semibold';
  visible: boolean;
  value?: string; // for custom_text fields
}

export interface CertificateData {
  student_name: string;
  course_title: string;
  certificate_number: string;
  completion_date: string;
  instructor_signature: string;
}

/**
 * Renders a certificate onto a canvas element and returns it.
 * Background image is loaded, then text fields overlaid at percentage-based positions.
 */
export async function renderCertificateToCanvas(
  backgroundUrl: string | null,
  fields: CertificateField[],
  data: CertificateData,
  width = 1122, // A4 landscape at 96dpi-ish
  height = 793
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Fill white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Load and draw background image if available
  if (backgroundUrl) {
    try {
      const img = await loadImage(backgroundUrl);
      ctx.drawImage(img, 0, 0, width, height);
    } catch (e) {
      console.warn('Failed to load certificate background:', e);
    }
  }

  // Draw each visible field
  for (const field of fields) {
    if (!field.visible) continue;

    const x = (field.x / 100) * width;
    const y = (field.y / 100) * height;

    const fontWeight = field.fontWeight === 'bold' ? 'bold' : field.fontWeight === 'semibold' ? '600' : 'normal';
    ctx.font = `${fontWeight} ${field.fontSize}px Arial, sans-serif`;
    ctx.fillStyle = field.fontColor || '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let text = '';
    switch (field.key) {
      case 'student_name': text = data.student_name; break;
      case 'course_title': text = data.course_title; break;
      case 'certificate_number': text = data.certificate_number; break;
      case 'completion_date': text = data.completion_date; break;
      case 'instructor_signature': text = data.instructor_signature; break;
      case 'custom_text': text = field.value || ''; break;
      default: text = field.value || '';
    }

    if (text) {
      ctx.fillText(text, x, y);
    }
  }

  return canvas;
}

/**
 * Generate a PDF from the certificate canvas and trigger download.
 */
export async function downloadCertificatePDF(
  backgroundUrl: string | null,
  fields: CertificateField[],
  data: CertificateData,
  filename = 'certificate.pdf'
): Promise<void> {
  const canvas = await renderCertificateToCanvas(backgroundUrl, fields, data);
  const imgData = canvas.toDataURL('image/jpeg', 0.95);

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
  pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
  pdf.save(filename);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
