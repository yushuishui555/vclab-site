// The API is served through Cloudflare Pages at api.vclab.com.cfd, which proxies
// to the survey Worker. The custom hostname is reachable in mainland China
// without a proxy, while *.workers.dev often is not.
const CONFIG = {
  submitUrl: "https://api.vclab.com.cfd/api/submit",
  adminUrl: "https://api.vclab.com.cfd/admin",
};

export default CONFIG;
