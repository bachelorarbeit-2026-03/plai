export function base64ToBuffer(imageData) {
  const base64String = imageData.includes(',')
    ? imageData.split(',')[1]
    : imageData;
  return Buffer.from(base64String, 'base64');
}

export function bufferToBase64(buffer, mimeType = 'image/png') {
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

export function cleanBase64(imageData) {
  return imageData.includes(',')
    ? imageData.split(',')[1]
    : imageData;
}

export function getMimeType(imageData) {
  const match = imageData.match(/data:(.*?);/);
  return match ? match[1] : 'image/png';
}
