export async function prepare(file) {
  if (file.type === 'image/gif') {
    if (file.size > 5 * 1024 * 1024) throw new Error('Choisis un GIF de 5 Mo maximum.');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Impossible de lire ce GIF.'));
      reader.readAsDataURL(file);
    });
  }
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.83);
  } catch {
    throw new Error('Cette photo ne peut pas être ouverte. Essaie une copie en JPEG.');
  } finally {
    URL.revokeObjectURL(source);
  }
}
