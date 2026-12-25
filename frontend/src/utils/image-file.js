const MAX_SIZE = 20 * 1024 * 1024;

export const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp";

// Trả về { file, previewUrl } hoặc { error }. Server vẫn kiểm tra lại nội dung file.
export const pickImage = (file) => {
  if (!ACCEPTED_TYPES.split(",").includes(file.type)) {
    return { error: "Chỉ nhận file JPG, PNG hoặc WEBP" };
  }
  if (file.size > MAX_SIZE) return { error: "File tối đa 20MB" };
  return { file, previewUrl: URL.createObjectURL(file) };
};
