const API_URL = "http://127.0.0.1:8000";

export async function uploadDataset(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Upload failed");
  }

  return await response.json();
}

export async function getPreview() {
  const response = await fetch(`${API_URL}/preview`);

  if (!response.ok) {
    throw new Error("Preview failed");
  }

  return await response.json();
}

export async function getSummary() {
  const response = await fetch(`${API_URL}/summary`);

  if (!response.ok) {
    throw new Error("Summary failed");
  }

  return await response.json();
}

export async function getMissing() {
  const response = await fetch(`${API_URL}/missing`);

  if (!response.ok) {
    throw new Error("Missing values fetch failed");
  }

  return await response.json();
}

export async function getDuplicates() {
  const response = await fetch(`${API_URL}/duplicates`);

  if (!response.ok) {
    throw new Error("Duplicates fetch failed");
  }

  return await response.json();
}