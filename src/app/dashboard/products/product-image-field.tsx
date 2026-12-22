
"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

export default function ProductImageField({
  existingImageUrl,
}: {
  existingImageUrl?: string | null;
}) {
  const inputId = useId();

  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);

  const [preview, setPreview] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [file]);

  function clearSelection() {
    setFile(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-6 md:col-span-2">

      <label
        htmlFor={inputId}
        className="mb-2 block text-lg font-semibold text-slate-950"
      >
        Product Photograph (Optional)
      </label>

      <p className="mb-5 text-base text-slate-600">
        {existingImageUrl
          ? "Select a new photograph to replace the existing one."
          : "Upload a photograph of this product."}
      </p>

      <div className="mb-5 flex h-56 w-56 max-w-full items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-100">

        {preview || existingImageUrl ? (

          <img
            src={preview || existingImageUrl || ""}
            alt="Product photograph preview"
            className="h-full w-full object-contain"
          />

        ) : (

          <span className="text-base text-slate-500">
            No photograph
          </span>

        )}

      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        name="product_image"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          setError("");

          const selectedFile = e.target.files?.[0];

          if (!selectedFile) {
            setFile(null);
            return;
          }

          const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
          ];

          if (!allowedTypes.includes(selectedFile.type)) {
            setError(
              "Only JPG, PNG and WebP are allowed."
            );

            e.target.value = "";
            setFile(null);
            return;
          }

          if (selectedFile.size > 2 * 1024 * 1024) {
            setError(
              "Photograph must not exceed 2 MB."
            );

            e.target.value = "";
            setFile(null);
            return;
          }

          if (selectedFile.size === 0) {
            setError("The selected photograph is empty.");

            e.target.value = "";
            setFile(null);
            return;
          }

          setFile(selectedFile);
        }}
        className="block w-full rounded-lg border border-slate-400 p-4 text-base text-slate-900 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-800 file:px-5 file:py-3 file:font-semibold file:text-white"
      />

      <p className="mt-3 text-sm text-slate-600">
        Supported formats: JPG, PNG and WebP.
        Maximum size: 2 MB.
      </p>

      {existingImageUrl && !file && (

        <p className="mt-3 text-sm font-medium text-blue-700">
          Your existing photograph will remain unchanged
          unless you select a new one.
        </p>

      )}

      {error && (

        <p
          role="alert"
          className="mt-3 font-medium text-red-700"
        >
          {error}
        </p>

      )}

      {file && (

        <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4">

          <p className="break-all font-semibold text-green-800">
            Selected: {file.name}
          </p>

          <p className="mt-1 text-sm text-green-700">
            File size: {(file.size / 1024).toFixed(1)} KB
          </p>

          <button
            type="button"
            onClick={clearSelection}
            className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel Selection
          </button>

        </div>

      )}

    </div>
  );
}
