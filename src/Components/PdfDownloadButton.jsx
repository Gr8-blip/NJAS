import React from 'react';
import './Issues.css'

const getDownloadUrlFromValue = (value) => {
  if (!value) return null;

  if (typeof value === 'object') {
    if (value.url || value.href || value.link || value.file || value.path) {
      return getDownloadUrlFromValue(value.url || value.href || value.link || value.file || value.path);
    }

    if (value.download_url) {
      return getDownloadUrlFromValue(value.download_url);
    }

    return null;
  }

  const text = String(value).trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text) || /^data:/i.test(text) || /^blob:/i.test(text)) {
    return text;
  }
  if (text.startsWith('//')) {
    return `https:${text}`;
  }
  if (text.startsWith('/')) {
    return `${window.location.origin}${text}`;
  }
  return text;
};

// Supports either an `article` object or a direct `url` prop.
function PdfDownloadButton({ article, url }) {
  const articleDownloadUrl = article && [
    article.manuscript_url,
    article.manuscript_file,
    article.pdf_url,
    article.pdf_file,
    article.file_url,
    article.download_url,
    article.file,
    article.pdf,
    article.attachment,
    article.document_url,
    article.link,
    article.url,
    article.href,
  ].find(Boolean);

  const rawPdfUrl = url || articleDownloadUrl;
  const pdfUrl = getDownloadUrlFromValue(rawPdfUrl);

  const handleDownload = async (e) => {
    e.preventDefault();

    if (!pdfUrl) {
      alert('PDF link is not available for this article.');
      return;
    }

    try {
      const response = await fetch(pdfUrl, {
        method: 'GET',
        mode: 'cors',
        headers: {
          Accept: 'application/pdf,application/octet-stream,*/*',
        },
      });

      if (!response.ok) {
        throw new Error(`Download failed with status ${response.status}`);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const urlObject = new URL(pdfUrl, window.location.origin);
      const filename = (urlObject.pathname.split('/').pop() || 'download.pdf').trim() || 'download.pdf';

      link.href = blobUrl;
      link.download = filename;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      return;
    } catch (error) {
      console.error('PDF download failed, trying direct browser fallback:', error);
    }

    const fallbackLink = document.createElement('a');
    fallbackLink.href = pdfUrl;
    fallbackLink.target = '_blank';
    fallbackLink.rel = 'noopener noreferrer';

    try {
      const parsed = new URL(pdfUrl, window.location.origin);
      const pathname = parsed.pathname || '';
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1) || 'download.pdf';
      fallbackLink.download = filename;
    } catch (err) {
      fallbackLink.download = 'download.pdf';
    }

    document.body.appendChild(fallbackLink);
    fallbackLink.click();
    document.body.removeChild(fallbackLink);
  };

  return (
    <button
      onClick={handleDownload}
      className="btn-action-pdf"
      disabled={!pdfUrl}
      style={{ cursor: pdfUrl ? 'pointer' : 'not-allowed' }}
      aria-disabled={!pdfUrl}
    >
      PDF
    </button>
  );
}

export default PdfDownloadButton;
