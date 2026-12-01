// Shared JSON-LD serializer (one place per concern, used by every
// `application/ld+json` script in the app).
//
// `JSON.stringify` does NOT escape `<`, `>`, `&`, `/`, U+2028 or U+2029, so
// a value containing `</script><script>…</script>` (an admin-entered product
// name/description/brand/image URL, or a site_config social URL) injected
// through `dangerouslySetInnerHTML` would break out of the script element
// and execute — stored XSS. Escaping the serialized JSON to `\uXXXX` forms
// keeps the JSON valid (JSON parsers decode `\u003c` back to `<`) while the
// raw HTML parser never sees a `<` that could close the script tag.
//
// U+2028/U+2029 are matched via fromCharCode on purpose: writing them as
// literal characters in a regex would be invisible in the source, and the
// `\u2028` escape form is easy to lose in an editor. 8232 = U+2028,
// 8233 = U+2029.
export function safeJsonLd(data: unknown): string {
  const json = JSON.stringify(data) ?? '{}'
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(new RegExp(String.fromCharCode(8232), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(8233), 'g'), '\\u2029')
}
