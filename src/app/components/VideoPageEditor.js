"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import Title from "./AdminFormsComponents/Title";
import VideoCardItem from "./AdminFormsComponents/typeVideo/VideoCardItem";

function getPageKey(page) {
  return page?.uid || page?.id || page?.slug || "";
}

function getOrderSignature(list = []) {
  return list.map((item, idx) => item?.id || `${idx}`).join("|");
}

function isDirectVideoFileUrl(urlString) {
  try {
    const { pathname } = new URL(urlString);
    return /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(pathname);
  } catch {
    return /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(urlString);
  }
}

/**
 * Valida y clasifica la fuente y el formato del video:
 * - Solo permite protocolos http: y https:
 * - platform: "youtube_short" | "youtube" | "instagram_reel" | "tiktok" | "vimeo" | "custom"
 * - format: "vertical" | "horizontal"
 */
function parseAndValidateVideoUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) {
    return { valid: false, error: "Por favor ingresa un enlace de video." };
  }

  // Rechaza explícitamente esquemas peligrosos o no HTTP(S) antes de normalizar
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      error: "Solo se permiten enlaces con protocolo http:// o https://.",
    };
  }

  let urlObj;
  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    urlObj = new URL(normalized);
  } catch {
    return {
      valid: false,
      error:
        "El enlace no tiene un formato válido. Usa YouTube Short, Instagram Reel, TikTok, YouTube, Vimeo o un archivo de video.",
    };
  }

  if (!["http:", "https:"].includes(urlObj.protocol)) {
    return {
      valid: false,
      error: "Solo se permiten enlaces con protocolo http:// o https://.",
    };
  }

  if (!urlObj.hostname || !urlObj.hostname.includes(".")) {
    return {
      valid: false,
      error: "El dominio del enlace no es válido.",
    };
  }

  const host = urlObj.hostname.toLowerCase().replace(/^www\./, "");
  const pathname = urlObj.pathname;

  // 1. YouTube Shorts
  if (
    (host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com") &&
    pathname.startsWith("/shorts/")
  ) {
    const videoId = pathname.replace("/shorts/", "").split("/")[0]?.trim() || "";
    if (!videoId) {
      return {
        valid: false,
        error: "No se pudo identificar el ID del YouTube Short.",
      };
    }
    return {
      valid: true,
      sourceLabel: "YouTube Short",
      platform: "youtube_short",
      format: "vertical",
      videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      originalUrl: urlObj.toString(),
    };
  }

  // 2. YouTube estándar (watch?v=, youtu.be/, /embed/)
  if (
    host === "youtu.be" ||
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com"
  ) {
    let videoId = "";
    if (host === "youtu.be") {
      videoId = pathname.replace("/", "").split("/")[0]?.trim() || "";
    } else if (pathname.startsWith("/embed/")) {
      videoId = pathname.replace("/embed/", "").split("/")[0]?.trim() || "";
    } else {
      videoId = urlObj.searchParams.get("v")?.trim() || "";
    }

    if (!videoId) {
      return {
        valid: false,
        error: "No se pudo identificar el ID del video de YouTube.",
      };
    }

    return {
      valid: true,
      sourceLabel: "YouTube",
      platform: "youtube",
      format: "horizontal",
      videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      originalUrl: urlObj.toString(),
    };
  }

  // 3. Instagram Reel (/reel/<id> o /reels/<id>)
  if (
    host === "instagram.com" ||
    host === "m.instagram.com" ||
    host.endsWith(".instagram.com")
  ) {
    const reelMatch = pathname.match(/^\/reels?\/([A-Za-z0-9_-]+)/i);
    if (!reelMatch || !reelMatch[1]) {
      return {
        valid: false,
        error:
          "Solo se admiten enlaces de Reels de Instagram (ejemplo: instagram.com/reel/...).",
      };
    }

    const reelId = reelMatch[1];
    return {
      valid: true,
      sourceLabel: "Instagram Reel",
      platform: "instagram_reel",
      format: "vertical",
      videoId: reelId,
      embedUrl: `https://www.instagram.com/reel/${reelId}/embed`,
      thumbnail: null,
      originalUrl: urlObj.toString(),
    };
  }

  // 4. TikTok (@usuario/video/<id>, /t/<id>, vm.tiktok.com/<id>, vt.tiktok.com/<id>)
  if (
    host === "tiktok.com" ||
    host.endsWith(".tiktok.com") ||
    host === "vm.tiktok.com" ||
    host === "vt.tiktok.com"
  ) {
    const videoMatch = pathname.match(/\/video\/(\d+)/i);
    const shortMatch = pathname.match(/^\/t\/([A-Za-z0-9_-]+)/i);
    const vmCode =
      host === "vm.tiktok.com" || host === "vt.tiktok.com"
        ? pathname.replace(/^\/+|\/+$/g, "")
        : "";

    const videoId = videoMatch?.[1] || shortMatch?.[1] || vmCode || "";
    if (!videoId) {
      return {
        valid: false,
        error:
          "El enlace de TikTok no parece corresponder a un video válido.",
      };
    }

    return {
      valid: true,
      sourceLabel: "TikTok",
      platform: "tiktok",
      format: "vertical",
      videoId,
      embedUrl: videoMatch?.[1]
        ? `https://www.tiktok.com/embed/v2/${videoMatch[1]}`
        : urlObj.toString(),
      thumbnail: null,
      originalUrl: urlObj.toString(),
    };
  }

  // 5. Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const segments = pathname.split("/").filter(Boolean);
    const videoId = segments[segments.length - 1] || "";
    if (!videoId) {
      return {
        valid: false,
        error: "No se pudo identificar el ID del video de Vimeo.",
      };
    }

    return {
      valid: true,
      sourceLabel: "Vimeo",
      platform: "vimeo",
      format: "horizontal",
      videoId,
      embedUrl: `https://player.vimeo.com/video/${videoId}`,
      thumbnail: null,
      originalUrl: urlObj.toString(),
    };
  }

  // 6. Archivo directo de video (.mp4, .webm, .mov, .m4v, .ogg)
  if (isDirectVideoFileUrl(urlObj.toString())) {
    return {
      valid: true,
      sourceLabel: "Video directo",
      platform: "custom",
      format: "horizontal",
      videoId: "",
      embedUrl: urlObj.toString(),
      thumbnail: null,
      originalUrl: urlObj.toString(),
    };
  }

  return {
    valid: false,
    error:
      "Fuente no soportada. Usa un YouTube Short, Instagram Reel, TikTok, YouTube, Vimeo o enlace directo (.mp4, .webm, .mov).",
  };
}

export default function VideoPageEditor({
  portfolioData,
  selectedPageId,
  updatePortfolio,
  onSave,
}) {
  const selectedPage = portfolioData?.pages?.find(
    (p) =>
      getPageKey(p) === selectedPageId ||
      p.id === selectedPageId ||
      p.slug === selectedPageId
  );
  const selectedPageKey = getPageKey(selectedPage);
  const items = selectedPage?.items || [];

  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const formRef = useRef(null);
  const portfolioRef = useRef(portfolioData);
  const itemsRef = useRef(items);
  const dragStartOrderRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    portfolioRef.current = portfolioData;
  }, [portfolioData]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => {
      if (isMountedRef.current) setError(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        showForm &&
        formRef.current &&
        !formRef.current.contains(event.target)
      ) {
        setShowForm(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showForm]);

  const buildUpdatedPages = useCallback(
    (newItems, basePortfolio = portfolioRef.current) => {
      return (basePortfolio?.pages || []).map((page) => {
        if (getPageKey(page) === selectedPageKey) {
          return { ...page, items: newItems };
        }
        return page;
      });
    },
    [selectedPageKey]
  );

  const syncLocalItems = useCallback(
    (newItems) => {
      itemsRef.current = newItems;
      const updatedPages = buildUpdatedPages(newItems);
      if (typeof updatePortfolio === "function") {
        updatePortfolio({ pages: updatedPages }, false);
      }
    },
    [buildUpdatedPages, updatePortfolio]
  );

  const savePortfolioChanges = useCallback(
    async (newItems) => {
      try {
        itemsRef.current = newItems;
        const updatedPages = buildUpdatedPages(newItems);
        const nextPortfolio = {
          ...portfolioRef.current,
          pages: updatedPages,
        };
        portfolioRef.current = nextPortfolio;

        if (typeof updatePortfolio === "function") {
          updatePortfolio({ pages: updatedPages }, false);
        }

        if (typeof onSave === "function") {
          await onSave(nextPortfolio);
        }
      } catch (err) {
        console.error("Error al guardar videos:", err);
        if (isMountedRef.current) {
          setError(`Error al guardar: ${err.message}`);
        }
      }
    },
    [buildUpdatedPages, updatePortfolio, onSave]
  );

  if (!selectedPage) {
    return (
      <p className="text-xs text-slate-500 italic">
        Selecciona una página de tipo video válida.
      </p>
    );
  }

  const handleAddVideo = async (e) => {
    e.preventDefault();
    const validation = parseAndValidateVideoUrl(videoUrl);

    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let fetchedTitle = videoTitle.trim();

      if (
        !fetchedTitle &&
        validation.platform === "youtube" &&
        validation.videoId
      ) {
        try {
          const res = await fetch(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(
              validation.originalUrl
            )}&format=json`
          );
          if (res.ok) {
            const data = await res.json();
            if (data?.title) fetchedTitle = data.title;
          }
        } catch {
          // Fallback limpio si falla oEmbed
        }
      }

      if (!fetchedTitle) {
        fetchedTitle = validation.sourceLabel;
      }

      const newVideo = {
        id: crypto.randomUUID(),
        title: fetchedTitle,
        url: validation.embedUrl,
        originalUrl: validation.originalUrl,
        platform: validation.platform,
        format: validation.format,
        videoId: validation.videoId,
        thumbnail: validation.thumbnail,
        layout: "classic",
        isActive: true,
        isFeatured: false,
        createdAt: new Date().toISOString(),
      };

      const updatedItems = [newVideo, ...itemsRef.current];
      await savePortfolioChanges(updatedItems);

      if (isMountedRef.current) {
        setVideoTitle("");
        setVideoUrl("");
        setShowForm(false);
      }
    } catch (err) {
      console.error("Error al añadir video:", err);
      if (isMountedRef.current) {
        setError("No se pudo añadir el video.");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleReorder = (newItems) => {
    if (dragStartOrderRef.current === null) {
      dragStartOrderRef.current = getOrderSignature(itemsRef.current);
    }
    syncLocalItems(newItems);
  };

  const handleDragEnd = async () => {
    const startOrder = dragStartOrderRef.current;
    const finalItems = itemsRef.current;
    const endOrder = getOrderSignature(finalItems);

    dragStartOrderRef.current = null;

    if (!startOrder || startOrder === endOrder) {
      return;
    }

    await savePortfolioChanges(finalItems);
  };

  const handleSaveTitle = async (videoId, nextTitle) => {
    const trimmed = (nextTitle || "").trim();
    if (!trimmed) return;

    const currentItem = itemsRef.current.find((item) => item.id === videoId);
    if (!currentItem || currentItem.title === trimmed) return;

    const updatedItems = itemsRef.current.map((item) =>
      item.id === videoId ? { ...item, title: trimmed } : item
    );
    await savePortfolioChanges(updatedItems);
  };

  const handleToggleActive = async (videoId) => {
    const updatedItems = itemsRef.current.map((item) =>
      item.id === videoId
        ? { ...item, isActive: item.isActive === false }
        : item
    );
    await savePortfolioChanges(updatedItems);
  };

  const handleToggleFeatured = async (videoId) => {
    const updatedItems = itemsRef.current.map((item) =>
      item.id === videoId ? { ...item, isFeatured: !item.isFeatured } : item
    );
    await savePortfolioChanges(updatedItems);
  };

  const handleUpdateLayout = async (videoId, newLayout) => {
    const currentItem = itemsRef.current.find((item) => item.id === videoId);
    if (!currentItem || currentItem.layout === newLayout) return;

    const updatedItems = itemsRef.current.map((item) =>
      item.id === videoId ? { ...item, layout: newLayout } : item
    );
    await savePortfolioChanges(updatedItems);
  };

  const handleDeleteVideo = async (videoId) => {
    const updatedItems = itemsRef.current.filter((item) => item.id !== videoId);
    await savePortfolioChanges(updatedItems);
  };

  const portfolioSlug =
    portfolioData?.slug || portfolioData?.username || "tu-usuario";

  const previewDetection = videoUrl.trim()
    ? parseAndValidateVideoUrl(videoUrl)
    : null;

  return (
    <div className="max-w-2xl mx-auto bg-transparent border-none md:rounded-2xl md:p-6 space-y-6 text-slate-900 font-['Poppins'] overflow-x-hidden">
      <div>
        <Title
          title={selectedPage?.title}
          externalRoute={`/${portfolioSlug}/${selectedPage?.slug}`}
          openInNewTab={true}
        />
        <p className="text-sm text-slate-500">
          Página tipo video (YouTube Shorts, Instagram Reels, TikTok, YouTube y
          Vimeo)
        </p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5 rounded-xl">
          {error}
        </div>
      )}

      {/* Botón y Formulario para añadir video */}
      <div ref={formRef} className="space-y-3">
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="w-full py-3 bg-black hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 transform active:scale-[0.99]"
          >
            <span>+ Añadir video</span>
          </button>
        )}

        <div
          className={`grid transition-all duration-300 ease-in-out ${
            showForm
              ? "grid-rows-[1fr] opacity-100 mb-4"
              : "grid-rows-[0fr] opacity-0 overflow-hidden"
          }`}
        >
          <div className="overflow-hidden space-y-2">
            <form
              onSubmit={handleAddVideo}
              className="bg-white border border-slate-300 p-4 rounded-xl space-y-3 shadow-sm"
            >
              <h4 className="text-sm font-medium text-slate-700">
                Añadir un video
              </h4>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Título{" "}
                  <span className="text-slate-400 font-normal">
                    (Opcional)
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="Ej. Reel backstage o YouTube Short"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-900 shadow-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Enlace del video
                </label>
                <input
                  type="url"
                  required
                  placeholder="YouTube Short, Instagram Reel, TikTok o YouTube..."
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-900 shadow-sm"
                />
                {previewDetection && (
                  <p
                    className={`text-[11px] font-medium pt-0.5 ${
                      previewDetection.valid
                        ? "text-emerald-700"
                        : "text-rose-600"
                    }`}
                  >
                    {previewDetection.valid
                      ? `Fuente detectada: ${previewDetection.sourceLabel} (formato ${
                          previewDetection.format === "vertical"
                            ? "vertical"
                            : "horizontal"
                        })`
                      : previewDetection.error}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setVideoTitle("");
                    setVideoUrl("");
                    setError(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !videoUrl.trim()}
                  className="px-5 py-2 bg-black text-white hover:bg-slate-800 disabled:opacity-50 rounded-xl text-xs font-medium shadow-sm transition cursor-pointer"
                >
                  {loading ? "Guardando..." : "Guardar video"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Lista de videos con saltito */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`videos_list_${selectedPageKey}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="space-y-3"
        >
          {items.length > 0 ? (
            <Reorder.Group
              axis="y"
              values={items}
              onReorder={handleReorder}
              className="space-y-3"
            >
              <AnimatePresence>
                {items.map((video) => (
                  <VideoCardItem
                    key={video.id}
                    video={video}
                    onDragEnd={handleDragEnd}
                    onToggleActive={handleToggleActive}
                    onToggleFeatured={handleToggleFeatured}
                    onUpdateLayout={handleUpdateLayout}
                    onDeleteVideo={handleDeleteVideo}
                    onSaveTitle={handleSaveTitle}
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          ) : (
            <p className="text-sm text-slate-400 italic text-center py-6">
              No hay videos agregados todavía.
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}