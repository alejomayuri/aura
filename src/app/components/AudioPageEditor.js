"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import Title from "./AdminFormsComponents/Title";
import AudioCardItem from "./AdminFormsComponents/typeMusic/AudioCardItem";

function getPageKey(page) {
  return page?.uid || page?.id || page?.slug || "";
}

function getOrderSignature(list = [], keyFn = (item) => item?.id) {
  return list.map((item, idx) => keyFn(item) || `${idx}`).join("|");
}

function extractYouTubeVideoId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "").split("?")[0] || "";
    }
    if (parsed.pathname.startsWith("/embed/")) {
      return parsed.pathname.replace("/embed/", "").split("?")[0] || "";
    }
    return parsed.searchParams.get("v") || "";
  } catch {
    if (url.includes("youtu.be/")) {
      return url.split("youtu.be/")[1]?.split("?")[0] || "";
    }
    if (url.includes("watch?v=")) {
      const urlParams = new URLSearchParams(url.split("?")[1]);
      return urlParams.get("v") || "";
    }
    return "";
  }
}

export default function AudioPageEditor({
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

  const [trackUrl, setTrackUrl] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const formRef = useRef(null);
  const isMountedRef = useRef(true);

  const items = selectedPage?.items || [];
  const portfolioRef = useRef(portfolioData);
  const itemsRef = useRef(items);
  const trackDragStartOrderRef = useRef(null);
  const platformDragStartOrderRef = useRef({});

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
    if (error) {
      const timer = setTimeout(() => {
        if (isMountedRef.current) setError(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error]);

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

  // Actualiza estado local sin disparar guardado en Firestore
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

  // Persiste en Firestore una sola vez
  const savePortfolioChanges = useCallback(
    async (newItems) => {
      try {
        itemsRef.current = newItems;
        const updatedPages = buildUpdatedPages(newItems);
        const updatedPortfolio = {
          ...portfolioRef.current,
          pages: updatedPages,
        };
        portfolioRef.current = updatedPortfolio;

        if (typeof updatePortfolio === "function") {
          updatePortfolio({ pages: updatedPages }, false);
        }

        if (typeof onSave === "function") {
          await onSave(updatedPortfolio);
        }
      } catch (err) {
        console.error("Error al actualizar los audios:", err);
        if (isMountedRef.current) {
          setError(`Error al actualizar: ${err.message}`);
        }
      }
    },
    [buildUpdatedPages, updatePortfolio, onSave]
  );

  const formatAudioUrl = (url, resolvedSoundCloudUrl = "") => {
    if (!url) return "";
    try {
      const cleanUrl = url.trim();

      if (cleanUrl.includes("spotify.com") || cleanUrl.startsWith("spotify:")) {
        let spotifyUrl = cleanUrl.split("?")[0];
        if (spotifyUrl.startsWith("spotify:")) {
          const parts = spotifyUrl.split(":");
          if (parts.length >= 3) {
            spotifyUrl = `https://open.spotify.com/${parts[1]}/${parts[2]}`;
          }
        }
        spotifyUrl = spotifyUrl.replace(/\/intl-[a-z]{2}\//, "/");
        const match = spotifyUrl.match(
          /spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/
        );
        if (match && match[1] && match[2]) {
          return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`;
        }
        return spotifyUrl;
      }

      if (
        cleanUrl.includes("youtube.com") ||
        cleanUrl.includes("youtu.be") ||
        cleanUrl.includes("music.youtube.com")
      ) {
        const videoId = extractYouTubeVideoId(cleanUrl);
        if (videoId) {
          return `https://www.youtube.com/embed/${videoId}`;
        }
      }

      const targetScUrl = resolvedSoundCloudUrl || cleanUrl;
      if (
        cleanUrl.includes("soundcloud.com") ||
        cleanUrl.includes("on.soundcloud.com")
      ) {
        return `https://w.soundcloud.com/player/?url=${encodeURIComponent(
          targetScUrl
        )}&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true`;
      }
    } catch (e) {
      console.error("Error formateando URL de audio", e);
    }
    return url;
  };

  const detectPlatformName = (url) => {
    try {
      const lowerUrl = url.toLowerCase();
      if (lowerUrl.includes("music.apple.com")) return "Apple Music";
      if (lowerUrl.includes("music.youtube.com")) return "YouTube Music";
      if (lowerUrl.includes("youtube.com") || lowerUrl.includes("youtu.be"))
        return "YouTube";
      if (
        lowerUrl.includes("soundcloud.com") ||
        lowerUrl.includes("on.soundcloud.com")
      )
        return "SoundCloud";
      if (lowerUrl.includes("spotify.com") || lowerUrl.startsWith("spotify:"))
        return "Spotify";

      const hostname = new URL(url).hostname.replace("www.", "");
      return hostname.charAt(0).toUpperCase() + hostname.slice(1).split(".")[0];
    } catch {
      return "Plataforma";
    }
  };

  const handleAddTrack = async (e) => {
    e.preventDefault();
    if (!trackUrl.trim()) return;

    const rawUrl = trackUrl.trim();
    const lowerRawUrl = rawUrl.toLowerCase();

    const isSpotify =
      lowerRawUrl.includes("spotify.com") || lowerRawUrl.startsWith("spotify:");
    const isYouTube =
      lowerRawUrl.includes("youtube.com") ||
      lowerRawUrl.includes("youtu.be") ||
      lowerRawUrl.includes("music.youtube.com");
    const isSoundCloud =
      lowerRawUrl.includes("soundcloud.com") ||
      lowerRawUrl.includes("on.soundcloud.com");

    if (!isSpotify && !isYouTube && !isSoundCloud) {
      setError(
        "Solo se permite añadir enlaces de Spotify, YouTube Music o SoundCloud."
      );
      setTrackUrl("");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let fetchedThumbnail = null;
      let fetchedTitle = "Pista de audio";
      let fetchedArtist = "Artista";
      let resolvedSoundCloudUrl = "";

      if (isSpotify) {
        try {
          const res = await fetch("/api/spotify-track", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: rawUrl }),
          });
          const data = await res.json();
          if (res.ok) {
            if (data.title) fetchedTitle = data.title;
            if (data.artist)
              fetchedArtist = data.artist.replace(/ - Topic$/i, "").trim();
            if (data.thumbnail) fetchedThumbnail = data.thumbnail;
          }
        } catch (apiErr) {
          console.warn("Error de red al conectar con la API de Spotify:", apiErr);
        }
      } else if (isYouTube) {
        try {
          const videoId = extractYouTubeVideoId(rawUrl);
          if (videoId) {
            fetchedThumbnail = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
            const oEmbedRes = await fetch(
              `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
            );
            if (oEmbedRes.ok) {
              const oEmbedData = await oEmbedRes.json();
              if (oEmbedData.title) fetchedTitle = oEmbedData.title;
              if (oEmbedData.author_name) {
                fetchedArtist = oEmbedData.author_name
                  .replace(/ - Topic$/i, "")
                  .trim();
              }
            }
          }
        } catch (ytErr) {
          console.warn(
            "No se pudo obtener la información de YouTube mediante oEmbed",
            ytErr
          );
          fetchedTitle = "Pista de YouTube Music";
        }
      } else if (isSoundCloud) {
        try {
          const oEmbedRes = await fetch(
            `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(
              rawUrl
            )}`
          );
          if (oEmbedRes.ok) {
            const oEmbedData = await oEmbedRes.json();
            if (oEmbedData.title) {
              const fullTitle = oEmbedData.title;
              if (fullTitle.includes(" by ")) {
                const parts = fullTitle.split(" by ");
                fetchedTitle = parts[0];
                fetchedArtist = parts[1];
              } else {
                fetchedTitle = fullTitle;
              }
            }
            if (oEmbedData.author_name) fetchedArtist = oEmbedData.author_name;
            if (oEmbedData.thumbnail_url)
              fetchedThumbnail = oEmbedData.thumbnail_url;

            if (oEmbedData.html) {
              const srcMatch = oEmbedData.html.match(/src="([^"]+)"/);
              if (srcMatch && srcMatch[1]) {
                const parsedIframeUrl = new URL(srcMatch[1]);
                const trackParam = parsedIframeUrl.searchParams.get("url");
                if (trackParam) resolvedSoundCloudUrl = trackParam;
              }
            }
          }
        } catch (scErr) {
          console.warn(
            "No se pudo obtener la información de SoundCloud mediante oEmbed",
            scErr
          );
          fetchedTitle = "Pista de SoundCloud";
        }
      }

      const formattedUrl = formatAudioUrl(rawUrl, resolvedSoundCloudUrl);

      const newItem = {
        id: crypto.randomUUID(),
        url: formattedUrl,
        originalUrl: rawUrl,
        title: fetchedTitle,
        artist: fetchedArtist,
        thumbnail: fetchedThumbnail,
        layout: "classic",
        isActive: true,
        platforms: [],
        createdAt: new Date().toISOString(),
      };

      const updatedItems = [newItem, ...itemsRef.current];
      await savePortfolioChanges(updatedItems);

      if (isMountedRef.current) {
        setTrackUrl("");
        setShowForm(false);
      }
    } catch (err) {
      console.error("Error al añadir pista:", err);
      if (isMountedRef.current) {
        setError("No se pudo añadir la pista.");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  // Solo actualiza visualmente durante el drag (0 escrituras)
  const handleReorder = (newItems) => {
    if (trackDragStartOrderRef.current === null) {
      trackDragStartOrderRef.current = getOrderSignature(itemsRef.current);
    }
    syncLocalItems(newItems);
  };

  // Guarda solo al soltar y solo si cambió el orden
  const handleDragEnd = async () => {
    const startOrder = trackDragStartOrderRef.current;
    const finalItems = itemsRef.current;
    const endOrder = getOrderSignature(finalItems);

    trackDragStartOrderRef.current = null;

    if (!startOrder || startOrder === endOrder) {
      return;
    }

    await savePortfolioChanges(finalItems);
  };

  const handleDeleteItem = async (itemId) => {
    const updatedItems = itemsRef.current.filter((item) => item.id !== itemId);
    await savePortfolioChanges(updatedItems);
  };

  const handleToggleActive = async (itemId) => {
    const updatedItems = itemsRef.current.map((item) => {
      if (item.id === itemId) {
        return { ...item, isActive: item.isActive === false };
      }
      return item;
    });
    await savePortfolioChanges(updatedItems);
  };

  const handleUpdateItemLayout = async (itemId, newLayout) => {
    const currentItem = itemsRef.current.find((item) => item.id === itemId);
    if (!currentItem || currentItem.layout === newLayout) {
      return;
    }

    const updatedItems = itemsRef.current.map((item) => {
      if (item.id === itemId) {
        return { ...item, layout: newLayout };
      }
      return item;
    });
    await savePortfolioChanges(updatedItems);
  };

  const handleAddPlatform = async (itemId, platformUrl) => {
    const urlToAdd = platformUrl.trim();
    if (!urlToAdd) return;
    const detectedName = detectPlatformName(urlToAdd);

    const updatedItems = itemsRef.current.map((item) => {
      if (item.id === itemId) {
        const newPlatform = {
          id: crypto.randomUUID(),
          name: detectedName,
          url: urlToAdd,
          isActive: true,
        };
        return {
          ...item,
          platforms: [...(item.platforms || []), newPlatform],
        };
      }
      return item;
    });

    await savePortfolioChanges(updatedItems);
  };

  const handleTogglePlatformActive = async (itemId, platformId) => {
    const updatedItems = itemsRef.current.map((item) => {
      if (item.id === itemId) {
        const updatedPlatforms = (item.platforms || []).map((plat) => {
          if (plat.id === platformId) {
            return { ...plat, isActive: plat.isActive === false };
          }
          return plat;
        });
        return { ...item, platforms: updatedPlatforms };
      }
      return item;
    });
    await savePortfolioChanges(updatedItems);
  };

  const handleReorderPlatforms = (itemId, newPlatformsOrder) => {
    const targetItem = itemsRef.current.find((item) => item.id === itemId);
    if (
      targetItem &&
      platformDragStartOrderRef.current[itemId] === undefined
    ) {
      platformDragStartOrderRef.current[itemId] = getOrderSignature(
        targetItem.platforms || []
      );
    }

    const updatedItems = itemsRef.current.map((item) => {
      if (item.id === itemId) {
        return { ...item, platforms: newPlatformsOrder };
      }
      return item;
    });

    syncLocalItems(updatedItems);
  };

  const handleSavePlatformsOrder = async (itemId) => {
    const startOrder = platformDragStartOrderRef.current[itemId];
    delete platformDragStartOrderRef.current[itemId];

    const targetItem = itemsRef.current.find((item) => item.id === itemId);
    const endOrder = getOrderSignature(targetItem?.platforms || []);

    if (!startOrder || startOrder === endOrder) {
      return;
    }

    await savePortfolioChanges(itemsRef.current);
  };

  const handleDeletePlatform = async (itemId, platformId) => {
    const updatedItems = itemsRef.current.map((item) => {
      if (item.id === itemId) {
        return {
          ...item,
          platforms: (item.platforms || []).filter((p) => p.id !== platformId),
        };
      }
      return item;
    });
    await savePortfolioChanges(updatedItems);
  };

  if (!selectedPage) {
    return (
      <p className="text-xs text-slate-500 italic">
        Selecciona una página tipo audio válida.
      </p>
    );
  }

  const audioListKey = items.map((i) => i?.id).join(",");

  return (
    <div className="max-w-2xl mx-auto bg-transparent border-none md:rounded-2xl md:p-6 space-y-6 text-slate-900 font-['Poppins'] overflow-x-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      <div>
        <Title
          title={selectedPage?.title}
          externalRoute={`/${portfolioData.slug}/${selectedPage?.slug}`}
          openInNewTab={true}
        />
        <p className="text-sm text-slate-500">
          Página tipo audio (Spotify / YouTube Music / SoundCloud / Podcasts)
        </p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5 rounded-xl transition-all duration-300">
          {error}
        </div>
      )}

      {/* Botón desplegable y Formulario para añadir audio */}
      <div ref={formRef} className="space-y-3">
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="w-full py-3 bg-black hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 transform active:scale-[0.99]"
          >
            <span>+ Añadir audio</span>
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
              onSubmit={handleAddTrack}
              className="bg-white border border-slate-300 p-4 rounded-xl space-y-0.75 shadow-sm"
            >
              <h4 className="text-sm font-medium text-slate-700">
                Añadir un audio mediante enlace
              </h4>
              <div className="space-y-2">
                <input
                  type="url"
                  placeholder="Pega el enlace (ej. Spotify, YouTube Music o SoundCloud)..."
                  value={trackUrl}
                  onChange={(e) => setTrackUrl(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-slate-900 shadow-sm"
                />
              </div>
              <div className="flex justify-end mt-6">
                <button
                  type="submit"
                  disabled={loading || !trackUrl.trim()}
                  className="px-5 py-2.5 bg-black text-white hover:bg-slate-800 disabled:opacity-50 rounded-xl text-sm font-medium shadow-sm transition cursor-pointer"
                >
                  {loading ? "Obteniendo datos..." : "+ Añadir canción"}
                </button>
              </div>
            </form>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setTrackUrl("");
                  setError(null);
                }}
                className="px-4 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de pistas */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`audio_list_${selectedPageKey}_${audioListKey}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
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
                {items.map((item) => (
                  <AudioCardItem
                    key={item.id}
                    item={item}
                    onDragEnd={handleDragEnd}
                    onToggleActive={handleToggleActive}
                    onUpdateLayout={handleUpdateItemLayout}
                    onDeleteTrack={handleDeleteItem}
                    onAddPlatform={handleAddPlatform}
                    onTogglePlatformActive={handleTogglePlatformActive}
                    onReorderPlatforms={handleReorderPlatforms}
                    onSavePlatformsOrder={handleSavePlatformsOrder}
                    onDeletePlatform={handleDeletePlatform}
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          ) : (
            <p className="text-sm text-slate-400 italic text-center py-6">
              No hay pistas de audio agregadas todavía.
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}