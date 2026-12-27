// Dropbox shared links to one file: dropbox.com/s/<id>/<name> or dropbox.com/scl/fi/<id>/<name>.
// The link itself opens a Dropbox page that refuses to be framed. The same path on
// dl.dropboxusercontent.com is the file, so every viewer can use it like any other public file.
// Folder links (/sh/, /scl/fo/) have no single file to show.
const FILE_PATH = /^\/(s|scl\/fi)\/[^/]+\/[^/]+/;

const parse = (url) => {
  try {
    const parsed = new URL(url);
    return /^(www\.)?dropbox\.com$/i.test(parsed.hostname) ? parsed : null;
  } catch (e) {
    return null;
  }
};

export const isDropboxUrl = (url) => !!parse(url);

/** The address of the file behind a Dropbox shared link, or "" when the link is not to one file. */
export const getDropboxFileUrl = (url) => {
  const parsed = parse(url);
  if (!parsed || !FILE_PATH.test(parsed.pathname)) return "";
  // dl=1 would download the file instead of showing it. rlkey must stay: it is the link's permission.
  ["dl", "raw"].forEach((name) => parsed.searchParams.delete(name));
  return `https://dl.dropboxusercontent.com${parsed.pathname}${parsed.search}`;
};
