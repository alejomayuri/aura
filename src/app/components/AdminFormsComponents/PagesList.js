"use client";

import { useState, useRef, useEffect } from "react";
import { Reorder } from "framer-motion";
import { PageItem } from "./PageItem";

function getOrderKey(list = []) {
  return list
    .map((item, idx) => item?.uid || item?.id || item?.slug || `${idx}`)
    .join("|");
}

export default function PagesList({
  pages = [],
  portfolioData,
  setPortfolioData,
  onSave,
  onSelectPage,
  onReorderPages,
  emptyMessage = "No hay páginas creadas todavía.",
}) {
  const [openLayoutPageUid, setOpenLayoutPageUid] = useState(null);
  const [openSharePageUid, setOpenSharePageUid] = useState(null);
  const [openDeletePageUid, setOpenDeletePageUid] = useState(null);
  const [orderedPages, setOrderedPages] = useState(pages);

  const isDraggingRef = useRef(false);
  const dragStartOrderRef = useRef(null);

  useEffect(() => {
    if (!isDraggingRef.current) {
      setOrderedPages(pages);
    }
  }, [pages]);

  const portfolioSlug =
    portfolioData?.slug || portfolioData?.username || "tu-usuario";

  const handleVisualReorder = (newPages) => {
    if (!isDraggingRef.current) {
      isDraggingRef.current = true;
      dragStartOrderRef.current = getOrderKey(orderedPages);
    }
    setOrderedPages(newPages);
  };

  const handleDragEndSave = async () => {
    const initialOrder = dragStartOrderRef.current;
    const finalOrder = getOrderKey(orderedPages);

    isDraggingRef.current = false;
    dragStartOrderRef.current = null;

    if (!initialOrder || initialOrder === finalOrder) {
      return;
    }

    const updatedData = { ...portfolioData, pages: orderedPages };
    setPortfolioData(updatedData);

    if (typeof onReorderPages === "function") {
      await onReorderPages(orderedPages);
    } else if (typeof onSave === "function") {
      await onSave(updatedData);
    }
  };

  return (
    <div className="space-y-3 pt-1 pb-4">
      {orderedPages.length > 0 ? (
        <Reorder.Group
          axis="y"
          values={orderedPages}
          onReorder={handleVisualReorder}
          className="space-y-2.5 list-none"
        >
          {orderedPages.map((page) => {
            const pageUid = page.uid || page.id;
            const isVisibleOnHome = page.showOnHome !== false;
            const pageType = page.type || page.template || "Página";
            const isImageType =
              pageType.toLowerCase() === "image" ||
              pageType.toLowerCase() === "imagen";
            const isLinkType = pageType.toLowerCase() === "link";
            const isAudioType = pageType.toLowerCase() === "audio";
            const isStoreType = pageType.toLowerCase() === "store";
            const pageSlug = page.slug || page.path || "";
            const absoluteShareUrl =
              typeof window !== "undefined"
                ? `${window.location.origin}/${portfolioSlug}/${pageSlug}`
                : `/${portfolioSlug}/${pageSlug}`;

            const handleTogglePageVisibility = async (uid) => {
              const updatedPages = orderedPages.map((p) => {
                if ((p.uid || p.id) === uid) {
                  return {
                    ...p,
                    showOnHome: p.showOnHome === false ? true : false,
                  };
                }
                return p;
              });

              setOrderedPages(updatedPages);
              const updatedData = { ...portfolioData, pages: updatedPages };
              setPortfolioData(updatedData);
              if (typeof onSave === "function") {
                await onSave(updatedData);
              }
            };

            const handleUpdatePageLayout = async (uid, layoutType) => {
              const targetPage = orderedPages.find((p) => (p.uid || p.id) === uid);
              const currentLayout = targetPage?.layout || "grid-3";
              if (currentLayout === layoutType) {
                return;
              }

              const updatedPages = orderedPages.map((p) => {
                if ((p.uid || p.id) === uid) {
                  return { ...p, layout: layoutType };
                }
                return p;
              });

              setOrderedPages(updatedPages);
              const updatedData = { ...portfolioData, pages: updatedPages };
              setPortfolioData(updatedData);
              if (typeof onSave === "function") {
                await onSave(updatedData);
              }
            };

            return (
              <PageItem
                key={pageUid}
                page={page}
                pageType={pageType}
                pageSlug={pageSlug}
                portfolioSlug={portfolioSlug}
                absoluteShareUrl={absoluteShareUrl}
                isVisibleOnHome={isVisibleOnHome}
                isImageType={isImageType}
                isLinkType={isLinkType}
                isAudioType={isAudioType}
                isStoreType={isStoreType}
                isLayoutOpen={openLayoutPageUid === pageUid}
                isShareOpen={openSharePageUid === pageUid}
                isDeleteOpen={openDeletePageUid === pageUid}
                currentLayout={page.layout || "grid-3"}
                handleTogglePageVisibility={handleTogglePageVisibility}
                setOpenLayoutPageUid={setOpenLayoutPageUid}
                setOpenSharePageUid={setOpenSharePageUid}
                setOpenDeletePageUid={setOpenDeletePageUid}
                handleUpdatePageLayout={handleUpdatePageLayout}
                onDragEndSave={handleDragEndSave}
                stablePages={orderedPages}
                portfolioData={portfolioData}
                setPortfolioData={setPortfolioData}
                onSave={onSave}
                onSelectPage={onSelectPage}
              />
            );
          })}
        </Reorder.Group>
      ) : (
        <p className="text-xs text-slate-500 italic text-center py-4">
          {emptyMessage}
        </p>
      )}
    </div>
  );
}