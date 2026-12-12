# qoj

`qoj.ac` 的反向代理 Worker，部署到 Cloudflare Worker 即可使用。

> [!caution]
>
>由于 `POST /login` 强行过盾，因此不支持该端点，若需获取账号信息请携带登录态 Cookie 进行请求。
