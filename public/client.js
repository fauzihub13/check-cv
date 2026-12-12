export async function request(path, options) {
  const response = await fetch(path, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'Permintaan gagal.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export function message(element, text = '') {
  element.textContent = text;
  element.hidden = !text;
}

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
