# ZincirSicil 🚗⛓️

**Blockchain tabanlı araç geçmiş doğrulama sistemi** — Her arabayı değiştirilemez bir NFT kaydına dönüştür.

CarChain, Türkiye'nin 7 milyonun üzerinde yıllık ikinci el araç alım-satım işleminde yaşanan sahtekarlık ve bilgi eksikliği sorununu çözmek için geliştirilmiş bir Web3 uygulamasıdır. Araç kaza geçmişi, parça değişimleri, muayene kayıtları ve sahiplik değişiklikleri Polygon blok zincirine kalıcı olarak yazılır — kimse silemez, değiştiremez.
Demo Video Linki: https://drive.google.com/file/d/1LpptLxQur26th825lfWJkHpMDXYFgKw0/view?usp=sharing
Sunum Linki: https://canva.link/naslk8rq755zrnh
---

## Özellikler

- **NFT Tabanlı Araç Kaydı** — Her araç, ERC-721 standardında benzersiz bir NFT olarak zincire eklenir.
- **Değiştirilemez Olay Günlüğü** — Kaza, parça değişimi, servis, ekspertiz ve sahiplik geçmişi append-only olarak saklanır.
- **Rol Tabanlı Erişim** — Yetkili kurumlar (servisler, sigorta, muayene) kendi yetki alanlarında kayıt girebilir.
- **Görsel Araç Hasar Diyagramı** — 13 panelli araba diyagramı üzerinde hasar konumu işaretleme.
- **QR Kod Sorgulama** — Alıcılar QR kodu tarayarak araç geçmişini anında görür.
- **AI Fiyat Tahmini** — Araç geçmişi ve güncel piyasa verisi baz alınarak makine öğrenmesi ile değerleme.
- **Kimlik Doğrulama** — Privy ile e-posta veya sosyal medya hesabıyla Web3 cüzdan oluşturma.

---

## Kullanıcı Rolleri

| Rol | Açıklama |
|-----|----------|
| **Araç Sahibi** | Aracını NFT olarak kaydeder, geçmişini görüntüler, sahipliği devreder |
| **Yetkili Servis** | Bakım, onarım ve parça değişimi kaydı ekler |
| **Sigorta Şirketi** | Kaza kayıtları ve hasar tespiti ekler |
| **Muayene İstasyonu** | Periyodik muayene ve teknik kontrol sonuçlarını yazar |
| **Ekspertiz Uzmanı** | Araç ekspertiz raporlarını zincire işler |
| **Alıcı / Genel Kullanıcı** | VIN veya plaka ile araç geçmişini sorgular |

---

## Teknoloji Yığını

### Frontend
- **React 19** + **TypeScript**
- **TanStack Start / Router** — Dosya tabanlı routing
- **Tailwind CSS** + **Shadcn/ui** + **Radix UI** — Bileşen kütüphanesi
- **Zustand** — İstemci tarafı durum yönetimi
- **TanStack Query** — Sunucu durum yönetimi
- **React Hook Form** + **Zod** — Form yönetimi ve doğrulama
- **Recharts** — Grafik ve görselleştirme
- **Wagmi** — Ethereum/EVM bağlantısı
- **Privy** — Web3 kimlik doğrulama

### Blockchain
- **Solidity 0.8.28** — Akıllı kontrat dili
- **Hardhat** — Kontrat geliştirme ve dağıtım ortamı
- **Polygon Amoy Testnet** — Test ağı
- **ERC-721 NFT Standardı** — Araç token'ları

### Altyapı
- **Vite** — Build aracı
- **Cloudflare Workers** — Dağıtım platformu

---

## Proje Yapısı

```
carhackmid-main/
├── src/
│   ├── routes/
│   │   ├── __root.tsx        # Uygulama layout, provider'lar
│   │   ├── index.tsx         # Ana sayfa
│   │   ├── mint.tsx          # Araç NFT kayıt ekranı
│   │   ├── event.tsx         # Olay girişi (yetkili kurumlar)
│   │   ├── query.tsx         # Kamuya açık araç sorgulama
│   │   ├── mycars.tsx        # Araç sahibi paneli
│   │   └── car.$id.tsx       # Araç detay + diyagram
│   ├── components/
│   │   ├── CarDiagram.tsx    # 13 panelli hasar diyagramı
│   │   ├── Timeline.tsx      # Olay zaman çizelgesi
│   │   └── ...
│   ├── lib/
│   │   ├── types.ts          # Domain tipleri (CarEvent, PanelStatus)
│   │   ├── store.ts          # Zustand NFT kayıt defteri
│   │   ├── contract.ts       # Web3 kontrat etkileşimi
│   │   ├── mock-chain.ts     # Test verisi ve rol izinleri
│   │   ├── auth.ts           # Privy kimlik doğrulama
│   │   └── ai-pricing.ts     # AI tabanlı fiyat tahmini
│   └── hooks/
│       ├── useMintCar.ts     # NFT basım hook'u
│       ├── useAddEvent.ts    # Olay ekleme hook'u
│       └── useTransferCar.ts # Sahiplik devir hook'u
├── hardhat/
│   └── contracts/
│       └── CarNFT.sol        # ERC-721 akıllı kontrat
├── package.json
├── hardhat.config.ts
├── vite.config.ts
└── wrangler.jsonc            # Cloudflare Workers config
```

---

## Kurulum

### Gereksinimler

- Node.js 18+
- npm veya pnpm

### Adımlar

```bash
# Repoyu klonla
git clone https://github.com/kullanici-adi/carhackmid.git
cd carhackmid

# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır.

### Akıllı Kontrat (Hardhat)

```bash
cd hardhat

# Bağımlılıkları yükle
npm install

# Testleri çalıştır
npx hardhat test

# Polygon Amoy testnet'e deploy et
npx hardhat run scripts/deploy.ts --network amoy
```

### Ortam Değişkenleri

```env
VITE_PRIVY_APP_ID=your_privy_app_id
VITE_CONTRACT_ADDRESS=deployed_contract_address
POLYGON_AMOY_RPC_URL=https://rpc-amoy.polygon.technology
PRIVATE_KEY=deployer_wallet_private_key
POLYGONSCAN_API_KEY=your_polygonscan_api_key
```

---

## Akıllı Kontrat

`CarNFT.sol` — ERC-721 tabanlı araç NFT kontratı:

- `mintCar(vin, plate, mileage, brand, model)` — Yeni araç NFT'si oluşturur
- `addEvent(tokenId, eventType, description, mileage)` — Araç olayı ekler (RECORDER_ROLE gerekli)
- `transferCar(tokenId, newOwner)` — Araç sahipliğini devreder
- `getCarEvents(tokenId)` — Araç için tüm olayları döner
- `vinToTokenId(vin)` — VIN numarasından token ID'ye erişim

Roller: `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `RECORDER_ROLE`

---

## Ekran Görüntüleri

> *(Proje ekran görüntüleri eklenecek)*

---

## Katkıda Bulunma

1. Bu repoyu fork'la
2. Yeni bir dal oluştur: `git checkout -b feature/ozellik-adi`
3. Değişikliklerini commit'le: `git commit -m 'feat: yeni özellik eklendi'`
4. Dalı push'la: `git push origin feature/ozellik-adi`
5. Pull Request aç

---

## Lisans

MIT © 2025 CarChain
