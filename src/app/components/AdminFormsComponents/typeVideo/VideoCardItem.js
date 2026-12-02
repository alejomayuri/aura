"use client";

import React, { useState, useRef, useEffect } from "react";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import DeleteButton from "../../AdminFormsComponents/ui/DeleteButton";
import DragIcon from "../../AdminFormsComponents/ui/DragIcon";

const THUMB_QUALITIES = ["hqdefault.jpg", "mqdefault.jpg", "default.jpg"];

function extractYouTubeShortId(video) {
  if (video?.videoId) return video.videoId;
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

function getPlatformBadgeLabel(platform) {
  switch (platform) {
    case "youtube_short":
      return "YouTube Short · Vertical";
    case "instagram_reel":
      return "Instagram Reel · Vertical";
    case "tiktok":
      return "TikTok · Vertical";
    case "youtube":
      return "YouTube";
    case "vimeo":
      return "Vimeo";
    default:
      return "Video";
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
    default:
      return "Video sin título";
  }
}

export default function VideoCardItem({
  video,
  onDragEnd,
  onToggleActive,
  onToggleFeatured,
  onUpdateLayout,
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

  const isActive = video.isActive !== false;
  const isFeatured = Boolean(video.isFeatured);
  const currentLayout = video.layout || "classic";
  const isVertical = video.format === "vertical";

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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="list-none relative"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <div className="pt-1 cursor-grab active:cursor-grabbing shrink-0">
              <DragIcon />
            </div>

            {displayThumbnail ? (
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
                className={`${
                  isVertical ? "w-12 h-16" : "w-20 h-12"
                } object-cover rounded-lg border border-slate-200 shrink-0 bg-slate-100`}
              />
            ) : (
              isNoThumbnailPlatform && (
                <div className="w-12 h-16 rounded-lg border border-purple-200 bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                  <svg
                    className="w-5 h-5"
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
                </div>
              )
            )}

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                    isVertical
                      ? "bg-purple-50 text-purple-700 border border-purple-200"
                      : "bg-slate-100 text-slate-700 border border-slate-200"
                  }`}
                >
                  {getPlatformBadgeLabel(video.platform)}
                </span>
              </div>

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
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-sm font-medium text-slate-900 focus:outline-none focus:border-black"
                />
              ) : (
                <button
                  type="button"
                  onClick={startEditingTitle}
                  className="text-left group flex items-center gap-1.5 max-w-full cursor-pointer"
                  title="Editar título"
                >
                  <span className="text-sm font-semibold text-slate-900 truncate group-hover:text-purple-700 transition-colors">
                    {displayTitle}
                  </span>
                  <svg
                    className="w-3.5 h-3.5 text-slate-400 group-hover:text-purple-700 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                    />
                  </svg>
                </button>
              )}

              <p className="text-xs text-slate-500 truncate">
                {video.originalUrl || video.url}
              </p>
            </div>
          </div>

          {/* Controles: Destacar, Activo, Eliminar */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFeatured(video.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                isFeatured
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
              }`}
              title="Destacar en portada"
            >
              {isFeatured ? "Destacado" : "Destacar"}
            </button>

            <label className="relative inline-flex items-center cursor-pointer">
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
              onClick={() => setIsDeleteOpen((prev) => !prev)}
            />
          </div>
        </div>

        {/* Selector de layout simple */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
          <span className="text-[11px] font-medium text-slate-500">
            Estilo:
          </span>
          <div className="flex items-center gap-1.5">
            {[
              { id: "classic", label: "Clásico" },
              { id: "compact", label: "Compacto" },
              { id: "featured", label: "Destacado" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateLayout(video.id, opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                  currentLayout === opt.id
                    ? "bg-black text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Confirmación de eliminación */}
        <AnimatePresence>
          {isDeleteOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden bg-rose-50/70 border border-rose-100 rounded-xl p-3 space-y-2.5"
            >
              <span className="text-xs font-semibold text-rose-900 block">
                ¿Eliminar este video?
              </span>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteOpen(false)}
                  className="bg-white text-slate-700 border border-slate-200 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="bg-rose-600 text-white px-3 py-1 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Sí, eliminar
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Reorder.Item>
  );
}