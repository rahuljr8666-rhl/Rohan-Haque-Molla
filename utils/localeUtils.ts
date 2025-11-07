const localeCurrencyMap: Record<string, string> = {
    'en-US': 'USD', 'en-CA': 'CAD', 'en-GB': 'GBP', 'en-AU': 'AUD', 'en-NZ': 'NZD', 'en-SG': 'SGD', 'en-HK': 'HKD', 'en-ZA': 'ZAR',
    'de-DE': 'EUR', 'de-AT': 'EUR', 'de-CH': 'CHF',
    'fr-FR': 'EUR', 'fr-CA': 'CAD', 'fr-CH': 'CHF', 'fr-BE': 'EUR',
    'es-ES': 'EUR', 'es-MX': 'MXN', 'es-AR': 'ARS', 'es-CL': 'CLP', 'es-CO': 'COP',
    'ja-JP': 'JPY',
    'zh-CN': 'CNY', 'zh-HK': 'HKD', 'zh-TW': 'TWD',
    'pt-BR': 'BRL', 'pt-PT': 'EUR',
    'it-IT': 'EUR',
    'ru-RU': 'RUB',
    'ko-KR': 'KRW',
    'hi-IN': 'INR',
    'ar-SA': 'SAR', 'ar-AE': 'AED', 'ar-EG': 'EGP',
    'tr-TR': 'TRY',
    'id-ID': 'IDR',
};

export const getCurrencyFromLocale = (locale: string): string | null => {
    if (localeCurrencyMap[locale]) {
        return localeCurrencyMap[locale];
    }
    const lang = locale.split('-')[0];
    const match = Object.keys(localeCurrencyMap).find(key => key.startsWith(lang));
    if (match) {
        return localeCurrencyMap[match];
    }
    return null;
}
