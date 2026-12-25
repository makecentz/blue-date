// A fresh canvas exports pixels, without the camera's EXIF, GPS or embedded thumbnail.
export async function prepareProfilePhoto(file: File, maxMb = 5): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > maxMb * 1024 ** 2) {
    throw new Error(`Choose a JPG, PNG or WebP photo up to ${maxMb} MB.`);
  }
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 1920 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo processing unavailable.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88));
    if (!blob || blob.type !== "image/jpeg" || blob.size > 5 * 1024 ** 2) {
      throw new Error("Could not prepare the photo.");
    }
    return new File([blob], "photo.jpg", { type: blob.type });
  } finally {
    URL.revokeObjectURL(source);
  }
}
