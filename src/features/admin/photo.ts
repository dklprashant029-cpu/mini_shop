export const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const longest = 1600
const limit = 2 * 1024 * 1024 /* the same as the bucket's own limit */

/**
 * Checks a chosen photo and makes a smaller JPEG of it. Phone photos are often too big to
 * upload, and redrawing one also removes hidden details such as where it was taken.
 * Rejects with a message for the shop's owner.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  if (!photoTypes.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.')
  if (file.size > 25 * 1024 * 1024) throw new Error('That photo is over 25 MB. Choose a smaller one.')
  const picture = await createImageBitmap(file).catch(() => { throw new Error('That file couldn’t be opened as a photo. Try another one.') })
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(picture.width * scale))
  canvas.height = Math.max(1, Math.round(picture.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser couldn’t prepare the photo. Try another browser.')
  /* JPEG has no transparency, so see-through parts become white */
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const photo = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
  if (!photo || photo.size > limit) throw new Error('That photo is too detailed to upload. Try another one.')
  return photo
}
