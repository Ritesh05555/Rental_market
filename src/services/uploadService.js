import cloudinary from "../config/cloudinary.js";

export function uploadBuffer(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `rental-marketplace/${folder}`,
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function uploadFiles(files = [], folder) {
  return Promise.all(
    files.map((file) => uploadBuffer(file.buffer, folder))
  );
}

export async function deleteImage(publicId) {
  return cloudinary.uploader.destroy(publicId);
}