"use client";

import React, { useState, useRef, useEffect } from "react";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import DeleteButton from "../ui/DeleteButton";
import DragIcon from "../ui/DragIcon";

const THUMB_QUALITIES = ["hqdefault.jpg", "mqdefault.jpg", "default.jpg"];

function extractYouTubeShortId(video) {
  if (video?.videoId) return String(video.videoId).trim();
  const candidateUrl = video?.originalUrl || video?.url || "";
  try {
    const normalized = /^https?:\/\//i.test(candidateUrl)
      ? candidateUrl
      : `https://${candidateUrl}`;
    const urlObj = new URL(normalized);
    const match = urlObj.pathname.match(/\/shorts\/([A-Za-z0-9_-]+)/i);
    return match?.[1] || null;
  } catch {
    return null;
  }
}

function extractVimeoId(video) {
  if (video?.videoId) return String(video.videoId).trim();
  const candidateUrl = video?.originalUrl || video?.url || "";
  try {
    const normalized = /^https?:\/\//i.test(candidateUrl)
      ? candidateUrl
      : `https://${candidateUrl}`;
    const urlObj = new URL(normalized);
    const segments = urlObj.pathname.split("/").filter(Boolean);
    return segments[segments.length - 1] || null;
  } catch {
    return null;
  }
}

function getDefaultPlatformTitle(platform) {
  switch (platform) {
    case "youtube_short":
      return "YouTube Short";
    case "instagram_reel":
      return "Instagram Reel";
    case "tiktok":
      return "TikTok";
    case "vimeo":
      return "Vimeo";
    case "youtube":
      return "YouTube";
    default:
      return "Video";
  }
}

function renderPlatformIcon(platform, url = "") {
  const lowerUrl = (url || "").toLowerCase();

  if (
    platform === "youtube_short" ||
    platform === "youtube" ||
    lowerUrl.includes("youtube.com") ||
    lowerUrl.includes("youtu.be")
  ) {
    return (
      <svg
        className="w-4 h-4 text-red-600 shrink-0"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }

  if (platform === "vimeo" || lowerUrl.includes("vimeo.com")) {
    return (
      <svg
        className="w-4 h-4 text-sky-500 shrink-0"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M22.396 7.164c-.093 2.026-1.507 4.799-4.245 8.32-2.828 3.672-5.22 5.508-7.177 5.508-1.214 0-2.24-1.12-3.08-3.36-.56-2.054-1.12-4.107-1.68-6.16-.622-2.24-1.29-3.36-2.003-3.36-.156 0-.701.327-1.636.98L.6 9.713c1.027-.902 2.038-1.805 3.034-2.708 1.37-1.182 2.396-1.797 3.079-1.843 1.618-.156 2.614.948 2.988 3.313.404 2.552.685 4.138.84 4.76.467 2.116.98 3.173 1.54 3.173.436 0 1.09-.692 1.96-2.076.87-1.384 1.337-2.437 1.4-3.16.124-1.182-.342-1.773-1.4-1.773-.498 0-1.011.114-1.54.342 1.026-3.36 2.988-5.008 5.884-4.946 2.147.062 3.166 1.462 3.058 4.199z" />
      </svg>
    );
  }

  if (platform === "instagram_reel" || lowerUrl.includes("instagram.com")) {
    return (
      <svg
        className="w-4 h-4 text-pink-600 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }

  if (platform === "tiktok" || lowerUrl.includes("tiktok.com")) {
    return (
      <svg
        className="w-4 h-4 text-slate-900 shrink-0"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    );
  }

  return (
    <svg
      className="w-4 h-4 text-purple-600 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
      />
    </svg>
  );
}

export default function VideoCardItem({
  video,
  onDragEnd,
  onToggleActive,
  onToggleFeatured,
  onDeleteVideo,
  onSaveTitle,
}) {
  const shortId =
    video.platform === "youtube_short" ? extractYouTubeShortId(video) : null;
  const vimeoId = video.platform === "vimeo" ? extractVimeoId(video) : null;
  const lookupKey = shortId || vimeoId || null;

  const [thumbQualityIndex, setThumbQualityIndex] = useState(0);
  const [oembedData, setOembedData] = useState({
    key: null,
    title: "",
    thumbnail: null,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState("");
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const isSubmittingTitleRef = useRef(false);

  const isActive = video.isActive !== false;
  const isFeatured = Boolean(video.isFeatured);
  const isVertical = video.format === "vertical";
  const displayUrl = video.originalUrl || video.url;

  const isNoThumbnailPlatform =
    video.platform === "instagram_reel" || video.platform === "tiktok";

  const activeOembed =
    lookupKey && oembedData.key === lookupKey
      ? oembedData
      : { key: null, title: "", thumbnail: null };

  const ytThumbnail = shortId
    ? `https://img.youtube.com/vi/${shortId}/${
        THUMB_QUALITIES[Math.min(thumbQualityIndex, THUMB_QUALITIES.length - 1)]
      }`
    : null;

  const displayThumbnail = isNoThumbnailPlatform
    ? null
    : video.thumbnail || activeOembed.thumbnail || ytThumbnail;

  const fallbackTitle = getDefaultPlatformTitle(video.platform);
  const displayTitle =
    video.title?.trim() || activeOembed.title || fallbackTitle;

  useEffect(() => {
    const isShort = video.platform === "youtube_short" && Boolean(shortId);
    const isVimeo =
      video.platform === "vimeo" && Boolean(vimeoId || video.originalUrl);

    if (!isShort && !isVimeo) return;

    const hasExplicitTitle =
      Boolean(video.title?.trim()) &&
      video.title.trim() !== "YouTube Short" &&
      video.title.trim() !== "Vimeo";

    const hasExplicitThumbnail = Boolean(video.thumbnail);

    if (hasExplicitTitle && (isShort || hasExplicitThumbnail)) return;

    let cancelled = false;

    const targetUrl = isShort
      ? `https://www.youtube.com/shorts/${shortId}`
      : video.originalUrl || `https://vimeo.com/${vimeoId}`;

    const endpoint = isShort
      ? `https://www.youtube.com/oembed?url=${encodeURIComponent(
          targetUrl
        )}&format=json`
      : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(
          targetUrl
        )}`;

    fetch(endpoint)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;

        const fetchedTitle =
          typeof data?.title === "string" ? data.title.trim() : "";
        const fetchedThumb =
          typeof data?.thumbnail_url === "string" ? data.thumbnail_url : null;

        setOembedData({
          key: lookupKey,
          title: fetchedTitle,
          thumbnail: fetchedThumb,
        });

        if (
          !hasExplicitTitle &&
          fetchedTitle &&
          typeof onSaveTitle === "function" &&
          video.title !== fetchedTitle
        ) {
          onSaveTitle(video.id, fetchedTitle);
        }
      })
      .catch(() => {
        // Mantiene el fallback si oEmbed falla o está restringido
      });

    return () => {
      cancelled = true;
    };
  }, [
    video.id,
    video.platform,
    video.title,
    video.thumbnail,
    video.originalUrl,
    shortId,
    vimeoId,
    lookupKey,
    onSaveTitle,
  ]);

  const startEditingTitle = () => {
    isSubmittingTitleRef.current = false;
    setTempTitle(displayTitle);
    setIsEditing(true);
  };

  const commitTitle = async () => {
    if (!isEditing || isSubmittingTitleRef.current) return;
    isSubmittingTitleRef.current = true;
    setIsEditing(false);
    try {
      await onSaveTitle(video.id, tempTitle);
    } finally {
      isSubmittingTitleRef.current = false;
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleteOpen(false);
    await onDeleteVideo(video.id);
  };

  return (
    <Reorder.Item
      value={video}
      onDragEnd={onDragEnd}
      className="list-none bg-white border border-slate-300 rounded-xl p-4 shadow-sm cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-stretch gap-3">
        {/* Bloque izquierdo con ícono de drag centrado verticalmente */}
        <div className="flex items-center justify-center shrink-0 pr-1">
          <DragIcon />
        </div>

        {/* Contenido general de la tarjeta */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Parte Superior */}
          <div className="flex items-center gap-3 overflow-hidden">
            {displayThumbnail && (
              <div
                className={`${
                  isVertical ? "w-12 h-16" : "w-16 h-12"
                } rounded-lg bg-slate-100 shrink-0 overflow-hidden border border-slate-200 flex items-center justify-center`}
              >
                <img
                  src={displayThumbnail}
                  alt={displayTitle}
                  onError={() => {
                    if (!video.thumbnail && shortId) {
                      setThumbQualityIndex((prev) =>
                        Math.min(prev + 1, THUMB_QUALITIES.length - 1)
                      );
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center gap-1.5 mb-1 min-w-0">
                {renderPlatformIcon(video.platform, displayUrl)}

                {isEditing ? (
                  <input
                    type="text"
                    value={tempTitle}
                    onChange={(e) => setTempTitle(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitTitle();
                      }
                      if (e.key === "Escape") {
                        setIsEditing(false);
                      }
                    }}
                    autoFocus
                    className="w-full bg-transparent border-none p-0 text-sm font-medium text-slate-950 focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={startEditingTitle}
                    className="text-left flex items-center gap-1.5 min-w-0 flex-1 group cursor-pointer"
                    title="Editar título"
                  >
                    <span className="text-sm font-medium text-slate-950 truncate group-hover:underline">
                      {displayTitle}
                    </span>
                  </button>
                )}
              </div>

              <a
                href={displayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-slate-500 truncate block cursor-pointer hover:underline"
              >
                {displayUrl}
              </a>
            </div>
          </div>

          {/* Bloque Inferior: Destacar, Switch y Tachito pegados a la izquierda */}
          <div className="flex items-center justify-start pt-3 border-t border-slate-100 gap-3">
            {typeof onToggleFeatured === "function" && (
              <button
                type="button"
                onClick={() => onToggleFeatured(video.id)}
                className={`cursor-pointer flex items-center justify-center ${
                  isFeatured
                    ? "border-slate-700 text-slate-900"
                    : "bg-transparent border-slate-200 text-slate-500 hover:text-slate-900"
                }`}
                title={isFeatured ? "Quitar destacado" : "Destacar video"}
              >
                <svg
                  className="w-4.5 h-4.5"
                  fill={isFeatured ? "currentColor" : "none"}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                  />
                </svg>
              </button>
            )}

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isActive}
                onChange={() => onToggleActive(video.id)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600" />
            </label>

            <DeleteButton
              isOpen={isDeleteOpen}
              onClick={() => setIsDeleteOpen(!isDeleteOpen)}
            />
          </div>

          {/* Menú de confirmación de eliminación */}
          <AnimatePresence>
            {isDeleteOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-rose-50 border border-rose-100 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-rose-900">
                  ¿Eliminar este video?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDeleteOpen(false)}
                    className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="bg-rose-600 text-white px-3 py-1.5 rounded-lg font-medium cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Reorder.Item>
  );
}