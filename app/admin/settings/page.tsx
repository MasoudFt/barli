
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  RefreshCw,
} from "lucide-react";

type Banner = {
  id: string;
  image: string;
  isActive: boolean;
};

export default function AdminSettingsPage() {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");

  useEffect(() => {
    let active = true;

    async function loadBanner() {
      try {
        const response = await fetch("/api/admin/settings/banner");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "دریافت تصویر ناموفق بود");
        }

        if (active) {
          setBanner(data.banner);
          setPreview(data.banner?.image || "");
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error ? error.message : "خطا در دریافت اطلاعات",
          );
          setMessageType("error");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBanner();

    return () => {
      active = false;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function clearPreviewUrl() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
  }

  function handleFileChange(selectedFile: File | null) {
    setMessage("");
    setMessageType("");

    if (!selectedFile) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selectedFile.type)) {
      setMessage("فرمت فایل باید JPG، PNG یا WebP باشد.");
      setMessageType("error");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setMessage("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
      setMessageType("error");
      return;
    }

    clearPreviewUrl();

    const objectUrl = URL.createObjectURL(selectedFile);
    previewUrlRef.current = objectUrl;

    setFile(selectedFile);
    setPreview(objectUrl);
  }

  function removeSelectedFile() {
    clearPreviewUrl();
    setFile(null);
    setPreview(banner?.image || "");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setMessage("");
    setMessageType("");
  }

  async function handleUpload() {
    if (!file) return;

    setUploading(true);
    setMessage("");
    setMessageType("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/admin/settings/banner", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "آپلود تصویر ناموفق بود");
      }

      clearPreviewUrl();

      setBanner(data.banner);
      setPreview(data.banner.image);
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setMessage("تصویر بنر با موفقیت ذخیره شد.");
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "خطا در آپلود تصویر",
      );
      setMessageType("error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-7 pb-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <span>مدیریت فروشگاه</span>
          <span>/</span>
          <span className="text-[var(--cherry)]">تنظیمات</span>
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          تنظیمات فروشگاه
        </h1>

        <p className="mt-2 text-sm text-[var(--muted)]">
          مدیریت ظاهر و محتوای بخش‌های مختلف فروشگاه
        </p>
      </div>

      {/* Section title */}
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-2xl bg-[var(--cherry-soft)] text-[var(--cherry)]">
          <ImageIcon size={21} />
        </div>

        <div>
          <h2 className="font-semibold">بنر صفحه اصلی</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            تصویر اصلی نمایش داده‌شده در صفحه اول فروشگاه
          </p>
        </div>
      </div>

      {/* Main card */}
      <div className="app-card overflow-hidden">
        <div className="border-b border-[var(--border)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">پیش‌نمایش بنر</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                تصویر قبل از ذخیره و نمایش در فروشگاه
              </p>
            </div>

            <span className="rounded-full bg-[var(--surface-muted)] px-3 py-1.5 text-xs text-[var(--muted)]">
              نسبت تصویر 16:7
            </span>
          </div>

          <div className="relative mt-5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]">
            {loading ? (
              <div className="grid aspect-[16/7] place-items-center">
                <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
                  <RefreshCw size={17} className="animate-spin" />
                  در حال دریافت تصویر...
                </div>
              </div>
            ) : preview ? (
              <>
                <img
                  src={preview}
                  alt="پیش‌نمایش بنر صفحه اصلی"
                  className="aspect-[16/7] w-full object-cover"
                />

                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/60 to-transparent p-4 pt-12">
                  <span className="text-xs text-white">
                    {file ? "پیش‌نمایش تصویر جدید" : "تصویر فعلی فروشگاه"}
                  </span>

                  {file && (
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs text-white backdrop-blur-md">
                      ذخیره نشده
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="grid aspect-[16/7] place-items-center p-5 text-center">
                <div>
                  <ImageIcon
                    size={34}
                    className="mx-auto text-[var(--muted)]"
                    strokeWidth={1.3}
                  />
                  <p className="mt-3 text-sm text-[var(--muted)]">
                    هنوز تصویری برای بنر ثبت نشده است.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Upload area */}
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <h3 className="font-semibold">انتخاب تصویر جدید</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              تصویر موردنظر را انتخاب یا اینجا رها کن.
            </p>
          </div>

          <button
            type="button"
            disabled={loading || uploading}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              handleFileChange(event.dataTransfer.files?.[0] || null);
            }}
            className={`group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-9 text-center transition ${dragging
                ? "border-[var(--cherry)] bg-[var(--cherry-soft)]"
                : "border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--cherry)] hover:bg-[var(--cherry-soft)]"
              } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <div className="grid size-14 place-items-center rounded-2xl bg-[var(--surface)] text-[var(--cherry)] shadow-sm transition group-hover:scale-105">
              <ImagePlus size={25} />
            </div>

            <p className="mt-4 text-sm font-medium">
              برای انتخاب تصویر کلیک کن
            </p>

            <p className="mt-2 text-xs text-[var(--muted)]">
              یا فایل را اینجا بکش و رها کن
            </p>

            <span className="mt-4 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--foreground)]">
              انتخاب فایل
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              handleFileChange(event.target.files?.[0] || null);
              event.target.value = "";
            }}
          />

          {/* Selected file */}
          {file && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--cherry-soft)] text-[var(--cherry)]">
                  <ImageIcon size={19} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {(file.size / (1024 * 1024)).toFixed(2)} مگابایت
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={removeSelectedFile}
                disabled={uploading}
                className="app-icon-button text-[var(--muted)] hover:text-[var(--cherry)]"
                aria-label="حذف تصویر انتخاب‌شده"
                title="حذف تصویر انتخاب‌شده"
              >
                <X size={18} />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
            <div className="text-xs leading-6 text-[var(--muted)]">
              <p>فرمت مجاز: JPG، PNG و WebP</p>
              <p>حداکثر حجم فایل: ۵ مگابایت</p>
            </div>

            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              {file && (
                <button
                  type="button"
                  onClick={removeSelectedFile}
                  disabled={uploading}
                  className="app-outline-button flex-1 sm:flex-none"
                >
                  انصراف
                </button>
              )}

              <button
                type="button"
                onClick={handleUpload}
                disabled={!file || uploading || loading}
                className="
    group relative flex h-12 w-full items-center justify-center gap-2
    overflow-hidden rounded-xl
    bg-[var(--cherry)] px-6
    text-sm font-semibold text-white
    shadow-md shadow-[var(--cherry)]/15
    transition-all duration-200
    hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[var(--cherry)]/25
    active:translate-y-0
    disabled:cursor-not-allowed disabled:opacity-40
    disabled:shadow-none disabled:hover:translate-y-0
    sm:w-auto sm:min-w-48
  "
              >
                {uploading ? (
                  <>
                    <RefreshCw size={17} className="animate-spin" />
                    در حال ذخیره تصویر...
                  </>
                ) : (
                  <>
                    <Upload
                      size={17}
                      className="transition-transform duration-200 group-hover:-translate-y-0.5"
                    />
                    ذخیره تصویر بنر
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Feedback */}
          {message && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${messageType === "success"
                  ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700"
                  : "border-[var(--cherry)]/20 bg-[var(--cherry-soft)] text-[var(--cherry)]"
                }`}
            >
              {messageType === "success" ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
              )}
              <span>{message}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
