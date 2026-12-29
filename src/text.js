// Small helpers the page components use to place CMS text.

/** "a\nb" -> ["a", <br/>, "b"] */
export const lines = (text, br) => String(text).split("\n").flatMap((line, i) => (i ? [br(), line] : [line]));

/** Hero sentence: phrases marked **like this** can light up on hover. */
const parts = (text) => String(text).split("**");
export const plain = (text) => parts(text).join("");
export const highlight = (text, index, wrap) => {
  const p = parts(text);
  const at = index * 2 + 1;
  if (p[at] === undefined) return [plain(text)];
  return [p.slice(0, at).join(""), wrap(p[at]), p.slice(at + 1).join("")];
};

export const gmail = (email) => `https://mail.google.com/mail/u/0/?fs=1&tf=cm&source=mailto&to=${email}`;
export const tel = (phone) => `tel:${String(phone).replace(/\(0\)|[^\d+]/g, "")}`;
