import { useState, useEffect, useRef } from "react";
import { uploadToCloudinary, deleteImageFromCloudinary } from "@/app/services/cloudinaryService";

export function useMainImageModal(portfolioData, setPortfolioData, onSave) {
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [modalTempFile, setModalTempFile] = useState(null);
  const [modalTempPreview, setModalTempPreview] = useState(null);
  const [modalRemoveImage, setModalRemoveImage] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);

  const objectUrlRef = useRef(null);

  const revokeTempPreviewUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeTempPreviewUrl();
    };
  }, []);

  const currentImageDisplay =
    localPreview !== null
      ? localPreview
      : portfolioData?.mainImage || portfolioData?.imagen || portfolioData?.image;

  const handleModalFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    revokeTempPreviewUrl();
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;

    setModalTempFile(file);
    setModalTempPreview(previewUrl);
    setModalRemoveImage(false);
  };

  const closeModal = () => {
    revokeTempPreviewUrl();
    setIsImageModalOpen(false);
    setModalTempFile(null);
    setModalTempPreview(null);
    setModalRemoveImage(false);
  };

  const handleConfirmImageSelection = async () => {
    const updatedData = { ...portfolioData };
    const previousImage = currentImageDisplay;

    if (modalRemoveImage) {
      if (previousImage) {
        await deleteImageFromCloudinary(previousImage);
      }

      setLocalPreview("");
      updatedData.mainImage = "";
      setPortfolioData(updatedData);

      closeModal();

      if (typeof onSave === "function") {
        await onSave(updatedData);
      }
      return;
    }

    if (modalTempFile) {
      setUploading(true);
      const finalImageUrl = await uploadToCloudinary(modalTempFile);
      setUploading(false);

      if (finalImageUrl) {
        if (previousImage) {
          await deleteImageFromCloudinary(previousImage);
        }

        setLocalPreview(finalImageUrl);
        updatedData.mainImage = finalImageUrl;
        setPortfolioData(updatedData);

        if (typeof onSave === "function") {
          await onSave(updatedData);
        }
      }
    }

    closeModal();
  };

  return {
    isImageModalOpen,
    setIsImageModalOpen,
    modalTempPreview,
    modalRemoveImage,
    setModalRemoveImage,
    uploading,
    currentImageDisplay,
    handleModalFileSelect,
    handleConfirmImageSelection,
    handleCancelImageSelection: closeModal,
  };
}