// Used by the admin content pages. Storage itself is only reached by the server (see server/storage.js).
import { imageApi } from './apiClient';

const MAX_MB = 4;

export const uploadImageToStorage = async (file, folderPath) => {
  if (!file) return { success: false, error: 'No file provided' };
  if (file.size > MAX_MB * 1024 * 1024) return { success: false, error: `Image must be smaller than ${MAX_MB} MB` };
  try {
    const { publicUrl } = await imageApi.upload(file, folderPath);
    return { success: true, publicUrl };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const deleteImageFromStorage = async (url) => {
  if (!url) return { success: false, error: 'No URL provided' };
  try {
    await imageApi.delete(url);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Stores the new image first and removes the old one only once that worked.
export const updateImage = async (newFile, previousImageUrl, folderPath) => {
  let newImageUrl = null;
  if (newFile) {
    const uploaded = await uploadImageToStorage(newFile, folderPath);
    if (!uploaded.success) return uploaded;
    newImageUrl = uploaded.publicUrl;
  }
  if (previousImageUrl) await deleteImageFromStorage(previousImageUrl);
  return { success: true, newImageUrl };
};
