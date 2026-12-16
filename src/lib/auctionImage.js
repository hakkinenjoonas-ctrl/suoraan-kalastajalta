export const MAX_AUCTION_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_AUCTION_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_AUCTION_IMAGE_DIMENSION = 1920;
const JPEG_QUALITIES = [0.86, 0.78, 0.68, 0.58];

// Copy picker-backed files while their URI is still available. Some mobile
// providers revoke temporary access after the file input is cleared.
export async function copySelectedImage(file) {
  if (!file) return null;
  try {
    const bytes = await file.arrayBuffer();
    if (!bytes.byteLength && file.size) throw new Error("Empty image");
    return new File([bytes], file.name || "kuva.jpg", {
      type: file.type,
      lastModified: file.lastModified || Date.now(),
    });
  } catch {
    throw new Error("Kuvaa ei voitu lukea puhelimesta. Valitse kuva uudelleen.");
  }
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Kuvan pakkaaminen epäonnistui.")),
      "image/jpeg",
      quality,
    );
  });
}

async function decodeImage(file) {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Kuvaa ei voitu avata."));
      image.src = objectUrl;
    });
    return image;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareAuctionImage(file) {
  if (!file) return null;
  if (!ALLOWED_AUCTION_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Valitse JPG-, PNG- tai WebP-kuva.");
  }

  const image = await decodeImage(file);
  let canvas;
  let compressedBlob;
  let imageReleased = false;
  const releaseImage = () => {
    if (imageReleased) return;
    imageReleased = true;
    if (typeof image.close === "function") image.close();
    else if (image.src) image.src = "";
  };
  try {
    const sourceWidth = Number(image.width || image.naturalWidth || 0);
    const sourceHeight = Number(image.height || image.naturalHeight || 0);
    if (!sourceWidth || !sourceHeight) throw new Error("Kuvan mittoja ei voitu lukea.");
    // Compressed file size does not describe decoded bitmap memory. A small
    // JPEG can still contain tens of millions of pixels.
    if (file.size <= MAX_AUCTION_IMAGE_BYTES && Math.max(sourceWidth, sourceHeight) <= MAX_AUCTION_IMAGE_DIMENSION) return file;
    const scale = Math.min(1, MAX_AUCTION_IMAGE_DIMENSION / Math.max(sourceWidth, sourceHeight));
    canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Kuvan pienentäminen ei onnistu tällä laitteella.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    releaseImage();
    for (const quality of JPEG_QUALITIES) {
      compressedBlob = await canvasToBlob(canvas, quality);
      if (compressedBlob.size <= MAX_AUCTION_IMAGE_BYTES) break;
    }
    if (!compressedBlob || compressedBlob.size > MAX_AUCTION_IMAGE_BYTES) throw new Error("Kuvaa ei saatu pienennettyä alle 5 Mt:n kokoon. Valitse toinen kuva.");
  } finally {
    releaseImage();
    if (canvas) { canvas.width = 0; canvas.height = 0; }
  }

  const baseName = String(file.name || "huutokauppakuva").replace(/\.[^.]+$/, "");
  return new File([compressedBlob], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}
