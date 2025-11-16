'use client';
import React, { useEffect, useRef, useState } from 'react';
import { handleUploadImage } from './api_handlers/processImage';
import { formatProcessTime } from './utils/formatProcessTime';

export default function ImageProcessorUI({
  onFileDrop,
  onUpload = handleUploadImage,
  accept = 'image/*',
  maxFileSizeMB = 12,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [imagePayload, setImagePayload] = useState({
    file: null,
    fileNm: '',
    width: 800,
    height: 600,
    blur: 0,
    brightness: 100,
  });

  const [localPreview, setLocalPreview] = useState(null);
  const [outputImage, setOutputImage] = useState([]);

  useEffect(() => {
    if (!imagePayload.file) {
      setLocalPreview(null);
      return;
    }
    const url = URL.createObjectURL(imagePayload.file);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imagePayload.file]);

  function clearSelection() {
    setImagePayload({
      file: null,
      fileNm: '',
      width: 800,
      height: 600,
      blur: 0,
      brightness: 100,
    });
    setError('');
    setProgress(0);
    setIsUploading(false);
  }

  function validateAndSetFile(file) {
    setError('');
    if (!file) return;
    const mb = file.size / (1024 * 1024);
    if (mb > maxFileSizeMB) {
      setError(`File too large — max ${maxFileSizeMB} MB`);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError('Unsupported file type');
      return;
    }
    setImagePayload((s) => ({ ...s, file, fileNm: file.name }));
    if (typeof onFileDrop === 'function') onFileDrop(file);
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }
  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }
  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer?.files?.[0];
    validateAndSetFile(f);
  }
  function handleInputChange(e) {
    const f = e.target.files?.[0];
    validateAndSetFile(f);
  }

  async function handleUploadClick() {
    setError('');
    if (!imagePayload.file) {
      setError('Please select an image first.');
      return;
    }
    if (typeof onUpload !== 'function') {
      setError('No upload handler provided (onUpload prop)');
      return;
    }
    setIsUploading(true);
    setProgress(6);

    try {
      // allow handler to optionally report progress (not required)
      const result = await onUpload(imagePayload, (p) => setProgress(p));
      if (result?.success === true) setOutputImage((prev) => [result, ...prev]);
      setProgress(100);
    } catch (err) {
      setError(err?.message || 'Upload failed');
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setProgress(0);
      }, 700);
    }
  }

  async function handleDownloadZip(downloadUrl, folderName) {
    try {
      const resp = await fetch(downloadUrl);
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `Download failed (${resp.status})`);
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error(err);
      setError('Download failed: ' + (err?.message || 'unknown'));
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b border-[#f3f4f6] bg-white/60 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Logo (SVG) */}
            <div className="flex-none rounded-md p-1 bg-blue-600 text-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                aria-hidden
                className="w-8 h-8"
              >
                <path fill="#ffffff" d="M3 12a9 9 0 1018 0 9 9 0 10-18 0z" />
                <path
                  fill="#0ea5e9"
                  d="M7 12a5 5 0 1110 0 5 5 0 11-10 0z"
                  opacity="0.06"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold">Image Tools</h1>
              <p className="text-xs text-gray-500">
                Fast, simple image processing for your workflow
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-3">
            {/* <a
              className="text-sm text-gray-700 hover:underline"
              href="#features"
            >
              Features
            </a>
            <a
              className="text-sm text-gray-700 hover:underline"
              href="#pricing"
            >
              Pricing
            </a>
            <a className="text-sm text-gray-700 hover:underline" href="#docs">
              Docs
            </a> */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="ml-2 inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              Upload image
            </button>
          </nav>

          <div className="md:hidden">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
              aria-label="Upload image"
            >
              Upload
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
            {/* LEFT: Dropzone and controls (primary area) */}
            <section className="lg:col-span-2 p-6">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') fileInputRef.current?.click();
                }}
                className={`rounded-xl border-2 p-5 transition-all focus:outline-none focus:ring-4 focus:ring-offset-2 ${
                  isDragging
                    ? 'border-blue-400 bg-blue-50 ring-blue-200'
                    : 'border-dashed border-gray-200 bg-white'
                }`}
                aria-label="Image upload dropzone"
              >
                <input
                  ref={fileInputRef}
                  id="ui-file-input"
                  type="file"
                  accept={accept}
                  className="hidden"
                  onChange={handleInputChange}
                />

                <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="flex-none w-full md:w-48 h-48 rounded-lg bg-gray-100 overflow-hidden flex items-center justify-center">
                    {localPreview ? (
                      <img
                        src={localPreview}
                        alt="selected thumbnail"
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="mx-auto h-12 w-12 text-gray-300"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M7 16V4a1 1 0 011-1h8a1 1 0 011 1v12m-5 4h.01M3 20h18"
                          />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500">
                          Drag & drop an image here
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Supported: jpg, png, webp — Max: {maxFileSizeMB}MB
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">
                          {imagePayload.fileNm || 'No file selected'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {imagePayload.file
                            ? `${(
                                imagePayload.file.size /
                                (1024 * 1024)
                              ).toFixed(2)} MB`
                            : ''}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          type="button"
                          className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-gray-50"
                        >
                          Choose file
                        </button>

                        <button
                          onClick={clearSelection}
                          type="button"
                          className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    {/* <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex flex-col text-sm">
                        <span className="text-xs text-gray-500">Width</span>
                        <input
                          type="number"
                          value={imagePayload.width}
                          onChange={(e) =>
                            setImagePayload((s) => ({
                              ...s,
                              width: Number(e.target.value),
                            }))
                          }
                          min={1}
                          className="mt-1 rounded-md border border-[#f3f4f6] px-3 py-2 text-sm"
                        />
                      </label>

                      <label className="flex flex-col text-sm">
                        <span className="text-xs text-gray-500">Height</span>
                        <input
                          type="number"
                          value={imagePayload.height}
                          onChange={(e) =>
                            setImagePayload((s) => ({
                              ...s,
                              height: Number(e.target.value),
                            }))
                          }
                          min={1}
                          className="mt-1 rounded-md border px-3 py-2 text-sm"
                        />
                      </label>

                      <label className="flex flex-col text-sm">
                        <span className="text-xs text-gray-500">Blur (px)</span>
                        <input
                          type="range"
                          min={0}
                          max={50}
                          value={imagePayload.blur}
                          onChange={(e) =>
                            setImagePayload((s) => ({
                              ...s,
                              blur: Number(e.target.value),
                            }))
                          }
                          className="mt-1"
                        />
                        <div className="text-xs text-gray-500 mt-1">
                          {imagePayload.blur}px
                        </div>
                      </label>

                      <label className="flex flex-col text-sm">
                        <span className="text-xs text-gray-500">
                          Brightness (%)
                        </span>
                        <input
                          type="range"
                          min={10}
                          max={200}
                          value={imagePayload.brightness}
                          onChange={(e) =>
                            setImagePayload((s) => ({
                              ...s,
                              brightness: Number(e.target.value),
                            }))
                          }
                          className="mt-1"
                        />
                        <div className="text-xs text-gray-500 mt-1">
                          {imagePayload.brightness}%
                        </div>
                      </label>
                    </div> */}

                    {error && (
                      <div className="mt-4 text-sm text-red-600">{error}</div>
                    )}

                    <div className="mt-6 flex gap-3">
                      <button
                        onClick={handleUploadClick}
                        disabled={isUploading || !imagePayload.file}
                        className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {isUploading ? (
                          <>
                            <svg
                              className="w-4 h-4 animate-spin"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                            >
                              <circle
                                cx="12"
                                cy="12"
                                r="10"
                                strokeWidth={2}
                                strokeOpacity="0.25"
                              />
                              <path
                                d="M22 12a10 10 0 00-10-10"
                                strokeWidth={2}
                              />
                            </svg>
                            Processing…
                          </>
                        ) : (
                          'Process Image'
                        )}
                      </button>

                      <button
                        onClick={clearSelection}
                        disabled={isUploading}
                        className="px-4 py-2 rounded-md border text-sm text-gray-700 disabled:opacity-50"
                      >
                        Cancel
                      </button>

                      <div className="flex-1 self-center">
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 text-xs text-gray-500">
                      Tip: Use small dimensions for faster processing and
                      smaller output size.
                    </div>
                  </div>
                </div>
              </div>

              {/* quick preview / example */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-[#f3f4f6]">
                <h3 className="text-sm font-medium">Preview</h3>
                <div className="mt-3 h-48 rounded-md bg-white border border-[#f3f4f6] overflow-hidden flex items-center justify-center">
                  {localPreview ? (
                    <img
                      src={localPreview}
                      alt="preview"
                      style={{
                        filter: `blur(${imagePayload.blur}px) brightness(${imagePayload.brightness}%)`,
                      }}
                      className="object-contain max-h-full max-w-full"
                    />
                  ) : (
                    <div className="text-sm text-gray-400">
                      No preview available
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* RIGHT: Files & history */}
            <aside className="p-6 border-l border-[#f3f4f6]">
              <div className="sticky top-28">
                <h3 className="text-sm font-medium mb-3">Processed Files</h3>

                {outputImage?.length > 0 ? (
                  <ul className="space-y-4">
                    {outputImage.map((item, index) => (
                      <li
                        key={index}
                        className="bg-white p-3 rounded-md border border-[#f3f4f6] shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] text-gray-500">
                              Folder
                            </div>
                            <div className="text-[12px] font-medium">
                              {item?.folder}
                            </div>
                          </div>

                          <div className="text-right flex flex-col items-end">
                            <div className="text-[10px] text-gray-500">
                              Process Time
                            </div>
                            <div className="text-[10px]">
                              {formatProcessTime(item?.timeTaken)}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() =>
                              handleDownloadZip(item?.downloadUrl, item?.folder)
                            }
                            className="inline-flex items-center gap-2 rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white"
                          >
                            Download ZIP
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-gray-400">
                    No processed files yet
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Footer inside card (helpful links) */}
          {/* <div className="border-t p-4 bg-white/50">
            <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-3"></div>
          </div> */}
        </div>
      </main>

      {/* Page footer */}
      <footer className="mt-8">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-gray-500">
          Image Tools
        </div>
      </footer>
    </div>
  );
}
