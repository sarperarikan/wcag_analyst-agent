// WCAG 2.2 Türkçe Çevirileri
// Issue type descriptions in Turkish

export const WCAG_TRANSLATIONS_TR = {
    // Issue type translations
    issueTypes: {
        'img-no-alt': 'Görsel alt metni eksik',
        'img-empty-alt': 'Görsel boş alt metne sahip (dekoratif olabilir)',
        'img-suspicious-alt': 'Görsel şüpheli alt metne sahip',
        'link-empty': 'Boş link metni',
        'link-unclear': 'Belirsiz link metni',
        'link-new-window': 'Link yeni pencere uyarısı yok',
        'button-empty': 'Buton erişilebilir ada sahip değil',
        'form-no-label': 'Form alanı etiketi yok',
        'form-missing-id': 'Form alanı ID eksik',
        'form-no-submit': 'Form gönder butonu yok',
        'heading-skip': 'Başlık seviyesi atlanmış',
        'heading-empty': 'Boş başlık',
        'no-h1': 'Sayfa H1 başlığı eksik',
        'table-no-headers': 'Tablo başlık hücresi yok',
        'table-no-scope': 'Tablo başlığı scope özelliği yok',
        'iframe-no-title': 'iFrame başlığı yok',
        'video-no-captions': 'Video altyazı track\'i yok',
        'audio-no-controls': 'Ses dosyası kontrolleri yok',
        'autoplay-audio': 'Otomatik oynatılan ses',
        'no-main-landmark': 'Main landmark eksik',
        'no-nav-landmark': 'Nav landmark eksik',
        'multiple-mains': 'Birden fazla main elementi',
        'no-skip-link': 'Skip link eksik',
        'positive-tabindex': 'Pozitif tabindex kullanımı',
        'tabindex-too-high': 'Çok yüksek tabindex değeri',
        'no-lang': 'HTML lang özelliği eksik',
        'potential-low-contrast': 'Düşük kontrast olabilir (açık gri metin)',
        'nvda-no-accessible-name': 'Odaklanan element erişilebilir ada sahip değil',
        'nvda-generic-link-text': 'Link metni açıklayıcı değil',
        'nvda-focus-not-visible': 'Odak göstergesi görünmeyebilir',
        'nvda-form-no-label': 'Form alanı etiket ile ilişkilendirilmemiş',
        'nvda-invalid-role': 'Geçersiz ARIA rolü',
        'carousel-no-controls': 'Karusel kontrolleri klavye erişilebilir değil',
        'carousel-no-pause': 'Otomatik dönen karusel duraklatılamıyor',
        'carousel-no-indicators': 'Karusel göstergeleri erişilebilir değil'
    },

    // Severity translations
    severities: {
        'critical': 'kritik',
        'serious': 'ciddi',
        'moderate': 'orta',
        'minor': 'hafif'
    },

    // Common descriptions
    descriptions: {
        'imgNoAlt': 'Görsel metin alternatifine sahip değil. Ekran okuyucu kullanıcıları bu görselin içeriğini anlayamaz.',
        'imgEmptyAlt': 'Görsel boş alt metin içeriyor. Dekoratif değilse açıklayıcı metin ekleyin.',
        'imgSuspiciousAlt': 'Alt metin dosya adı veya "image" gibi şüpheli içerik barındırıyor.',
        'linkEmpty': 'Link erişilebilir ada sahip değil. Ekran okuyucu kullanıcıları linkin amacını anlayamaz.',
        'linkUnclear': 'Link metni genel ve açıklayıcı değil (örn: "tıklayın", "devamı").',
        'buttonEmpty': 'Buton erişilebilir ada sahip değil. Görsel butonlar için aria-label ekleyin.',
        'formNoLabel': 'Form alanı label elementi ile ilişkilendirilmemiş.',
        'headingSkip': 'Başlık seviyesi hiyerarşiye uymuyor. Örneğin h2 sonrası h4 gelmiş.',
        'noH1': 'Sayfada ana başlık (h1) bulunmuyor.',
        'noMainLandmark': 'Sayfada main landmark elementi bulunmuyor.',
        'noSkipLink': 'Sayfada "içeriğe geç" linki bulunmuyor.',
        'noLang': 'HTML elementi lang özelliğine sahip değil. Ekran okuyucular sayfa dilini belirleyemez.',
        'focusNotVisible': 'Odaklanan elementin görünür odak göstergesi yok.',
        'lowContrast': 'Metin renk kontrastı yetersiz olabilir.'
    },

    // Region translations
    regions: {
        'header': 'Üst Kısım',
        'navigation': 'Navigasyon',
        'main': 'Ana İçerik',
        'footer': 'Alt Kısım',
        'form': 'Form',
        'other': 'Diğer'
    },

    // WCAG Criteria translations
    criteria: {
        '1.1.1': {
            name: 'Metin Dışı İçerik',
            description: 'Kullanıcıya sunulan tüm metin dışı içerikler için eşdeğer amaca hizmet eden metin alternatifi sağlanmalıdır.'
        },
        '1.3.1': {
            name: 'Bilgi ve İlişkiler',
            description: 'Sunum yoluyla iletilen bilgi, yapı ve ilişkiler programatik olarak belirlenebilir veya metin olarak sunulur.'
        },
        '1.4.3': {
            name: 'Kontrast (Minimum)',
            description: 'Metin ve metin görsellerinin görsel sunumu en az 4.5:1 kontrast oranına sahip olmalıdır.'
        },
        '2.1.1': {
            name: 'Klavye',
            description: 'İçeriğin tüm işlevleri klavye arayüzü üzerinden çalıştırılabilir olmalıdır.'
        },
        '2.4.1': {
            name: 'Blokları Atlama',
            description: 'Birden çok web sayfasında tekrarlanan içerik bloklarını atlamak için bir mekanizma bulunmalıdır.'
        },
        '2.4.4': {
            name: 'Link Amacı (Bağlamda)',
            description: 'Her linkin amacı link metninden veya link metni ile bağlamından belirlenebilir olmalıdır.'
        },
        '2.4.7': {
            name: 'Görünür Odak',
            description: 'Klavye ile çalışan arayüzlerde klavye odak göstergesi görünür olmalıdır.'
        },
        '3.1.1': {
            name: 'Sayfa Dili',
            description: 'Web sayfasının varsayılan insan dili programatik olarak belirlenebilir olmalıdır.'
        },
        '3.3.2': {
            name: 'Etiketler veya Talimatlar',
            description: 'Kullanıcı girdisi gerektiren içerikler için etiket veya talimatlar sağlanmalıdır.'
        },
        '4.1.2': {
            name: 'Ad, Rol, Değer',
            description: 'Tüm kullanıcı arayüz bileşenleri için ad ve rol programatik olarak belirlenebilir olmalıdır.'
        }
    }
};

export default WCAG_TRANSLATIONS_TR;
