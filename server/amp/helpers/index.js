const { setCorsHeaders } = require("./set-cors-headers");
const { optimize } = require("./optimize-amp-html");
const { getDomainSpecificOpts } = require("./get-domain-specific-opts");
const { getFontCss, getFontUrls } = require("./get-amp-font-css");

module.exports = {
  setCorsHeaders,
  optimize,
  getDomainSpecificOpts,
  getFontCss,
  getFontUrls,
};
