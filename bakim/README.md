# Bakım sayfası (rorcun.com · msg.rorcun.com)

`index.html`, portfolyo konteynerleri kapalıyken ya da yanıt vermezken ziyaretçiye
çıplak `502 Bad Gateway` yerine gösterilen sayfadır.

## Nasıl sunulur

Ana makinedeki Caddy (Windows servisi, `C:\Project\LocalAgentApi-WebU - OpenCode\caddy\Caddyfile`)
`rorcun.com, www.rorcun.com` ve `msg.rorcun.com` bloklarında:

```caddy
handle_errors 502 503 504 {
	root * "C:/Project/Portfolyo/bakim"
	rewrite * /index.html
	header Cache-Control "no-store"
	header Retry-After "120"
	file_server {
		status 503
	}
}
```

- Dosya **doğrudan diskten** okunur; konteynere, Docker'a ya da internete bağımlı değildir.
  Bu yüzden tüm CSS ve JS satır içidir, harici font yüklenmez.
- `status 503` + `noindex`: arama motorları bakım metnini sitenin içeriği sanmaz.

## Davranış

- **20 saniyede bir** aynı adrese `HEAD` isteği atar; 5xx dışında bir yanıt gelirse
  uygulama dönmüştür ve sayfa kendini yeniler.
- **rorcun.com** üzerinde `agent.rorcun.com` ve `kitap.rorcun.com` için canlı durum
  rozetleri gösterir. Rozetler Caddyfile'daki aynı-kökenli `/_status/agent` ve
  `/_status/kitap` vekillerini kullanır (CORS'a takılmaz).
- **msg.rorcun.com** üzerinde metni "Gelen kutusu kapalı" olarak değiştirir ve rozetleri gizler.

## Deneme

```bash
docker compose stop web inbox
curl -si https://rorcun.com/ | head -5        # HTTP/2 503 + bu sayfa
docker compose start web inbox
```
