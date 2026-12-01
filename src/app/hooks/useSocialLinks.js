import { useState, useMemo } from "react";

function buildDeterministicUid(link, index) {
  const seed = `${index}-${link?.createdAt || ""}-${link?.url || ""}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return `social-${index}-${hash.toString(36)}`;
}

export function useSocialLinks(portfolioData, setPortfolioData, onSave) {
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [showAddSocialForm, setShowAddSocialForm] = useState(false);
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [deleteConfirmUid, setDeleteConfirmUid] = useState(null);

  const stableLinks = useMemo(() => {
    const links = portfolioData?.socialLinks || [];
    return links.map((link, index) => ({
      ...link,
      uid: link.id || link.uid || buildDeterministicUid(link, index),
    }));
  }, [portfolioData?.socialLinks]);

  const socialPosition = portfolioData?.socialPosition || "bottom";

  const handleAddLink = async () => {
    const trimmedUrl = newLinkUrl.trim();
    if (!trimmedUrl) return;

    const newLink = {
      uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: trimmedUrl,
      enabled: true,
    };
    const updatedLinks = [...stableLinks, newLink];
    const updatedData = { ...portfolioData, socialLinks: updatedLinks };

    setPortfolioData(updatedData);
    setNewLinkUrl("");
    setShowAddSocialForm(false);

    if (typeof onSave === "function") {
      try {
        await onSave(updatedData);
      } catch (error) {
        console.error("Error al guardar la nueva red social:", error);
      }
    }
  };

  // Solo actualiza el estado local durante el arrastre; se persiste al soltar en onDragEndSave
  const handleReorder = (newSocialLinks) => {
    setPortfolioData((prev) => ({
      ...prev,
      socialLinks: newSocialLinks,
    }));
  };

  // Persiste el orden final una sola vez al terminar de arrastrar
  const handleDragEndSave = async (orderedLinks) => {
    const linksToSave = orderedLinks || stableLinks;
    const updatedData = { ...portfolioData, socialLinks: linksToSave };
    setPortfolioData(updatedData);

    if (typeof onSave === "function") {
      try {
        await onSave(updatedData);
      } catch (error) {
        console.error("Error al guardar reordenamiento de redes:", error);
      }
    }
  };

  const handleChangeSocialPosition = async (position) => {
    if (position === socialPosition) {
      return;
    }

    const updatedData = {
      ...portfolioData,
      socialLinks: stableLinks,
      socialPosition: position,
    };

    setPortfolioData(updatedData);

    if (typeof onSave === "function") {
      try {
        await onSave(updatedData);
      } catch (error) {
        console.error("Error al guardar la posición de las redes sociales:", error);
      }
    }
  };

  const handleCloseSocialModal = () => {
    setIsSocialModalOpen(false);
    setShowAddSocialForm(false);
    setNewLinkUrl("");
  };

  return {
    isSocialModalOpen,
    setIsSocialModalOpen,
    showAddSocialForm,
    setShowAddSocialForm,
    newLinkUrl,
    setNewLinkUrl,
    deleteConfirmUid,
    setDeleteConfirmUid,
    stableLinks,
    socialPosition,
    handleAddLink,
    handleReorder,
    handleDragEndSave,
    handleChangeSocialPosition,
    handleCloseSocialModal,
  };
}