// The addresses of a tool's JSON result that a chat's answer cannot give, even copied exactly. The answer guard takes a
// web address from a tool only as a whole field that starts with `https://` or `http://`, and an email address only as
// the address alone (packages/core/src/guards/answerLinks.ts). A shop that stores `www.shop.example` as its website has
// each answer that repeats it held back.

const GIVEN = /^https?:\/\/\S+$/;
const WEB_ADDRESS = /^(?:https?:\/\/|www\.)[^\s.]+\.\S+$/i;
const MAIL_LINK = /^mailto:[^\s@?,]+@[^\s@?,]+$/i;

function stringsIn(value) {
  if (typeof value === 'string') {
    return [value];
  }
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(stringsIn) : [];
}

// The spelling the guard takes for a field that is one address and nothing else, or null for any other field.
function acceptedSpelling(field) {
  const address = field.trim();
  if (GIVEN.test(field)) {
    return null;
  }
  if (WEB_ADDRESS.test(address)) {
    return /^www\./i.test(address) ? `https://${address}` : address.replace(/^https?/i, (scheme) => scheme.toLowerCase());
  }
  return MAIL_LINK.test(address) ? address.slice('mailto:'.length) : null;
}

/** Each held address of `text` once, as `{ field, write }`: the field as the server wrote it and the spelling to use. */
export function heldAddresses(text) {
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    return [];
  }
  return [...new Set(stringsIn(result))].flatMap((field) => {
    const write = acceptedSpelling(field);
    return write === null ? [] : [{ field, write }];
  });
}
