import { v2 as cloudinary } from "cloudinary";

const hasCloudinaryUrl = Boolean(process.env.CLOUDINARY_URL?.trim());
const hasCloudinaryKeys = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
);

export const isCloudinaryConfigured = hasCloudinaryUrl || hasCloudinaryKeys;

if (hasCloudinaryUrl) {
  cloudinary.config({ secure: true });
} else if (hasCloudinaryKeys) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
}

/**
 * Upload a base64 data URL image to Cloudinary with automatic WebP/AVIF & quality optimization.
 */
export const uploadDataUrlToCloudinary = async (
  dataUrl,
  folder = process.env.CLOUDINARY_FOLDER || "shaahm"
) => {
  if (!isCloudinaryConfigured) {
    return null;
  }

  const result = await cloudinary.uploader.upload(dataUrl, {
    folder,
    resource_type: "image",
    transformation: [{ width: 1600, crop: "limit", quality: "auto", fetch_format: "webp" }],
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
};

export default cloudinary;

