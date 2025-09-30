# ReviewBoard - Deal/Issue Review System

## Kurulum ve Çalıştırma

1. **Bağımlılıkları yükleyin:**
   ```sh
   npm install
   ```
2. **Gerekli ortam değişkenlerini ayarlayın:**
   - `.env` dosyasını doldurun (örnek: GitHub OAuth, Neon Postgres, Redis bağlantı bilgileri).
3. **Veritabanı migrasyonlarını çalıştırın:**
   ```sh
   npx prisma migrate dev
   ```
4. **Geliştirme sunucusunu başlatın:**
   ```sh
   npm run dev
   ```

## Özellikler ve Tasarım Kararları
- **Zod:** API endpointlerinde veri doğrulama.
- **Webhook Sistemi:** Kullanıcı tanımlı event'ler için dış sistemlere bildirim.
- **Rules Engine:** Risk puanlaması için esnek kural tanımlama.
- **node-cron:** High-risk item'ları otomatik etiketlemek için arka plan job.
- **Redis Caching:** Liste sonuçlarında hızlı yanıt için cache.
- **Rate Limiting:** API endpointlerinde IP bazlı istek sınırı.

## Test
- Rate limit ve cache davranışını Postman/curl ile test edebilirsiniz.

## Notlar
- Sunucu başlatılırken `src/app/_jobs.ts` ve `src/jobs/index.ts` ile cron job otomatik başlar.
- Redis ve rate limit kodları sadece sunucu tarafında çalışır, React hook'ları client bileşenlerinde kullanılır.

---




## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
