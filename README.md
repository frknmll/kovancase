# ReviewBoard - Deal/Issue Review System

🚀 **[Live Demo](https://your-project.vercel.app)** | 📱 Modern Deal Review & Risk Assessment Platform

## 🎯 Proje Hakkında

ReviewBoard, şirketlerin anlaşmalarını, deal'larını ve issue'larını sistematik olarak değerlendirmesi, risk puanlaması yapması ve onay süreçlerini yönetmesi için geliştirilmiş kapsamlı bir web platformudur.

## ✨ Ana Özellikler

### 🔐 **Kimlik Doğrulama**
- **GitHub OAuth**: GitHub hesabınızla hızlı giriş
- **Google OAuth**: Google hesabınızla güvenli giriş
- **NextAuth.js**: Modern authentication sistemi

### 📋 **Item Yönetimi**
- **CRUD İşlemleri**: Deal/anlaşma/issue oluşturma, düzenleme, silme
- **Detaylı Bilgiler**: Başlık, açıklama, tutar, öncelik seviyesi
- **Etiketleme Sistemi**: Esnek tag sistemi ile kategorilendirme
- **Durum Takibi**: NEW → IN_REVIEW → APPROVED/REJECTED workflow

### 🎲 **Otomatik Risk Puanlama**
- **Akıllı Rules Engine**: Esnek kural tanımlama sistemi
- **Çoklu Kriter Değerlendirmesi**:
  - Tutar bazlı risk hesaplama (≥$10,000 = yüksek risk)
  - Öncelik seviyesi analizi (HIGH/MEDIUM/LOW)
  - Etiket bazlı risk değerlendirmesi ("urgent", "critical")
- **0-100 Risk Skoru**: Anlaşılır risk yüzdesi
- **Gerçek Zamanlı Hesaplama**: Anlık risk skoru güncelleme

### 🔍 **Gelişmiş Filtreleme & Arama**
- **Çoklu Filtre Sistemi**:
  - Durum bazlı filtreleme (NEW, APPROVED, REJECTED)
  - Öncelik seviyesi filtreleme
  - Etiket bazlı filtreleme
  - Risk skoru aralığı (min-max)
- **Akıllı Arama**: Başlık ve açıklama içinde arama
- **Aktif Filtre Gösterimi**: Hangi filtrelerin aktif olduğunu görme

### 🔔 **Webhook Sistemi**
- **Event-Based Notifications**: Durum değişikliklerinde otomatik bildirim
- **Dış Sistem Entegrasyonu**: JSON POST ile external API'lara bildirim
- **Güvenli İletişim**: HMAC imzalama ile güvenlik
- **Otomatik Retry**: Başarısız webhook'lar için 3 deneme
- **Delivery Tracking**: Webhook gönderim logları

### ⚙️ **Rules Management**
- **Görsel Kural Editörü**: UI üzerinden kural oluşturma
- **JSON Tabanlı Konfigürasyon**: Esnek kural yapısı
- **Aktif/Pasif Durumu**: Kuralları geçici olarak devre dışı bırakma
- **Örnek Kural Setleri**: Hızlı başlangıç için hazır kurallar

### 🤖 **Arka Plan İşleri (Cron Jobs)**
- **Otomatik Etiketleme**: Yüksek riskli item'lara "high-risk" etiketi
- **Zamanlanmış Görevler**: Günlük saat 03:00'te çalışan job
- **Risk Threshold Monitoring**: Risk skoru ≥80 olan item'ları otomatik işaretleme

### 📊 **Dashboard & Analytics**
- **Gerçek Zamanlı İstatistikler**:
  - Toplam item sayısı
  - Toplam tutar hesaplama
  - Bekleyen onay sayısı
  - Yüksek riskli item sayısı
- **Görsel Göstergeler**: Renkli kartlar ile hızlı bilgi
- **Trend Analizi**: Zaman bazlı değişim takibi

### 📝 **Audit Trail**
- **Kapsamlı Loglama**: Tüm değişikliklerin kaydı
- **Kim-Ne-Ne Zaman**: Detaylı aktivite geçmişi
- **Eski/Yeni Değer Takibi**: Değişiklik öncesi ve sonrası durumlar
- **Kullanıcı Bazlı Tracking**: Hangi kullanıcının ne yaptığı

### 🔒 **Güvenlik & Performance**
- **Rate Limiting**: IP bazlı istek sınırlaması
- **Redis Caching**: Hızlı liste sonuçları için cache
- **Zod Validation**: API endpoint'lerinde güçlü veri doğrulama
- **Session Management**: Güvenli oturum yönetimi

## 🛠️ Teknoloji Stack

### **Frontend**
- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **Ant Design**: Professional UI components
- **Lucide React**: Modern icon library

### **Backend**
- **Next.js API Routes**: Serverless API endpoints
- **Prisma ORM**: Type-safe database client
- **PostgreSQL**: Robust relational database (Neon)
- **NextAuth.js**: Authentication library

### **DevOps & Tools**
- **Vercel**: Deployment platform
- **GitHub Actions**: CI/CD pipeline ready
- **ESLint**: Code quality
- **Prisma Migrate**: Database migrations

## 🚀 Kurulum ve Çalıştırma

### **1. Projeyi Klonlayın**
```bash
git clone https://github.com/yourusername/reviewboard.git
cd reviewboard
```

### **2. Bağımlılıkları Yükleyin**
```bash
npm install
```

### **3. Environment Variables Ayarlayın**
```bash
cp .env.example .env
```

#### **OAuth Kurulumu:**

**GitHub OAuth:**
1. GitHub → Settings → Developer settings → OAuth Apps
2. New OAuth App oluşturun:
   - Application name: `ReviewBoard`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
3. Client ID ve Client Secret'i kopyalayın

**Google OAuth:**
1. [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
2. Create Credentials → OAuth 2.0 Client IDs:
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
3. Client ID ve Client Secret'i kopyalayın

**Neon Database:**
1. [Neon Console](https://console.neon.tech) → Create Project
2. Connection string'i kopyalayın

#### **.env Dosyası Örneği:**
```env
# Database
DATABASE_URL="postgresql://username:password@host/database?sslmode=require"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key-change-this"

# GitHub OAuth
GITHUB_CLIENT_ID="your-github-client-id"
GITHUB_CLIENT_SECRET="your-github-client-secret"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

### **4. Veritabanı Kurulumu**
```bash
npx prisma migrate dev
npx prisma generate
```

### **5. Geliştirme Sunucusunu Başlatın**
```bash
npm run dev
```

## 🎮 Nasıl Kullanılır

### **İlk Adımlar**
1. **Giriş Yapın**: GitHub veya Google hesabınızla
2. **Örnek Kurallar Oluşturun**: "Setup Rules" butonuna tıklayın
3. **İlk Item'ınızı Ekleyin**: "Add Item" ile yeni anlaşma oluşturun
4. **Risk Skorunu Hesaplayın**: "Calculate Risk" butonunu kullanın

### **Gelişmiş Özellikler**
- **Webhook Kurulumu**: `/webhooks` sayfasından external API'ları bağlayın
- **Kural Yönetimi**: `/rules` sayfasından özel kurallar oluşturun
- **Filtreleme**: Dashboard'da "Show Filters" ile gelişmiş arama yapın

## 📱 Demo Özellikleri

**Canlı demo'da test edebileceğiniz özellikler:**
- ✅ GitHub/Google ile giriş
- ✅ Item oluşturma ve yönetimi
- ✅ Risk puanlama sistemi
- ✅ Gelişmiş filtreleme
- ✅ Webhook simülasyonu
- ✅ Audit trail görüntüleme
- ✅ Rules management

## 🔧 Production Deployment

### **Vercel ile Deploy**
1. GitHub'a push edin
2. Vercel'e import edin
3. Environment variables'ları ayarlayın
4. OAuth callback URL'lerini güncelleyin

### **Environment Variables (Production)**
```env
DATABASE_URL=your-neon-postgres-url
NEXTAUTH_URL=https://your-domain.vercel.app
NEXTAUTH_SECRET=production-secret
GITHUB_CLIENT_ID=your-github-id
GITHUB_CLIENT_SECRET=your-github-secret
GOOGLE_CLIENT_ID=your-google-id
GOOGLE_CLIENT_SECRET=your-google-secret
```
