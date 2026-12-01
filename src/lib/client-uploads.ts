// Client-side file upload: posts files to /api/uploads (multipart) and
// returns their public URLs. One place for the upload call so forms don't
// each re-implement it.
export async function uploadFiles(files: File[], subdir: string): Promise<string[]> {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  formData.append('subdir', subdir)

  const response = await fetch('/api/uploads', { method: 'POST', body: formData })
  if (!response.ok) {
    throw new Error('فشل رفع الصور')
  }

  const data = (await response.json()) as { urls: string[] }
  return data.urls
}
