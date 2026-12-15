// Прості HTML-відповіді для браузера (після надсилання форм)

// Екранування, щоб текст користувача не став HTML-кодом (захист від XSS)
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: sans-serif; max-width: 640px; margin: 2rem auto; }
    table { border-collapse: collapse; }
    td, th { border: 1px solid #ccc; padding: .3rem .6rem; text-align: left; }
    img { max-width: 300px; margin-top: 1rem; }
    .error { color: #b00020; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  ${body}
</body>
</html>`;
}

// Таблиця з даними речі
function itemTable(item) {
  const rows = Object.entries(item)
    .map(([key, value]) => {
      let shown;
      if (key === 'photo_url' && value) {
        shown = `<a href="${escapeHtml(value)}">${escapeHtml(value)}</a>`;
      } else if (value instanceof Date) {
        shown = escapeHtml(value.toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv' }));
      } else {
        shown = escapeHtml(value === '' || value == null ? '—' : value);
      }
      return `<tr><th>${escapeHtml(key)}</th><td>${shown}</td></tr>`;
    })
    .join('\n');
  const img = item.photo_url ? `<div><img src="${escapeHtml(item.photo_url)}" alt="Фото речі"></div>` : '';
  return `<table>${rows}</table>${img}
  <p><a href="/RegisterForm.html">Зареєструвати ще</a> · <a href="/SearchForm.html">Пошук</a></p>`;
}

module.exports = { escapeHtml, page, itemTable };
