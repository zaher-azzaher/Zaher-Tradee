/**
 * AuraTrade - Live Gold & Currency
 */

// Global State
let exchangeRates = {}; // Base is USD
let goldSpotUSD = 0; // Ounce price in USD
let silverSpotUSD = 0; // Silver ounce price in USD
const GRAMS_PER_OUNCE = 31.1034768;

// List of regions requested by user
const REGIONS = [
    { country: 'Europe / France', currency: 'EUR', flag: '🇪🇺' },
    { country: 'United States', currency: 'USD', flag: '🇺🇸' },
    { country: 'Canada', currency: 'CAD', flag: '🇨🇦' },
    { country: 'Turkey', currency: 'TRY', flag: '🇹🇷' },
    { country: 'Syria', currency: 'SYP', flag: '🇸🇾' },
    { country: 'UAE', currency: 'AED', flag: '🇦🇪' },
    { country: 'Saudi Arabia', currency: 'SAR', flag: '🇸🇦' },
    { country: 'Qatar', currency: 'QAR', flag: '🇶🇦' },
    { country: 'Kuwait', currency: 'KWD', flag: '🇰🇼' },
    { country: 'Egypt', currency: 'EGP', flag: '🇪🇬' },
    { country: 'Jordan', currency: 'JOD', flag: '🇯🇴' },
    { country: 'Lebanon', currency: 'LBP', flag: '🇱🇧' },
    { country: 'Iraq', currency: 'IQD', flag: '🇮🇶' },
    { country: 'Bahrain', currency: 'BHD', flag: '🇧🇭' },
    { country: 'Oman', currency: 'OMR', flag: '🇴🇲' },
    { country: 'Morocco', currency: 'MAD', flag: '🇲🇦' },
    { country: 'Algeria', currency: 'DZD', flag: '🇩🇿' },
    { country: 'Tunisia', currency: 'TND', flag: '🇹🇳' },
    { country: 'Libya', currency: 'LYD', flag: '🇱🇾' },
    { country: 'Yemen', currency: 'YER', flag: '🇾🇪' },
    { country: 'Sudan', currency: 'SDG', flag: '🇸🇩' },
];

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    startPulse();
    populateDropdowns();
    await fetchMarketData();
    setupEventListeners();
});

function startPulse() {
    setInterval(() => {
        const pulse = document.querySelector('.pulse-dot');
        pulse.style.transform = 'scale(1.2)';
        setTimeout(() => pulse.style.transform = 'scale(1)', 300);
    }, 2000);
}

async function fetchMarketData() {
    try {
        // 1. Fetch Fiat Currencies
        const fiatResponse = await fetch('https://open.er-api.com/v6/latest/USD');
        const fiatData = await fiatResponse.json();
        
        if (fiatData.result === "success") {
            exchangeRates = fiatData.rates;
            updateLastUpdated('fiat-last-updated', fiatData.time_last_update_unix);
        }

        // 2. Fetch Gold Spot (Direct fetch or fallback to CORS proxy)
        // Trying direct fetch usually fails if goldprice.org blocks the origin. But we will try proxy directly in browser for safety.
        // A reliable proxy for public JSON data:
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent('https://data-asg.goldprice.org/dbXRates/USD')}`;
        
        const goldResponse = await fetch(proxyUrl);
        const goldDataRaw = await goldResponse.json();
        const goldData = JSON.parse(goldDataRaw.contents);
        
        if (goldData && goldData.items && goldData.items.length > 0) {
            goldSpotUSD = goldData.items[0].xauPrice;
            silverSpotUSD = goldData.items[0].xagPrice;
            updateLastUpdated('gold-last-updated', Date.now() / 1000); // approximate
        }

        // Render Data
        renderQuickGlance();
        renderGoldTable();
        calculateExchange();

    } catch (error) {
        console.error("Error fetching market data:", error);
        document.getElementById('gold-table-body').innerHTML = `<tr><td colspan="5" style="color:red;text-align:center;">Real-time data fetch failed. Check connection or CORS.</td></tr>`;
    }
}

function updateLastUpdated(elementId, unixTime) {
    const el = document.getElementById(elementId);
    const date = new Date(unixTime * 1000);
    el.innerHTML = `Live &bull; ${date.toLocaleTimeString()}`;
}

function formatCurrency(value, currencyCode, minimumFractionDigits = 2) {
    if (!value || isNaN(value)) return "--";
    // Using standard locale formatting (en-US for consistency)
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits: minimumFractionDigits,
        maximumFractionDigits: minimumFractionDigits
    }).format(value);
}

function renderQuickGlance() {
    document.getElementById('spot-usd').textContent = formatCurrency(goldSpotUSD, 'USD');
    const goldSpotEUR = goldSpotUSD * (exchangeRates['EUR'] || 1);
    document.getElementById('spot-eur').textContent = formatCurrency(goldSpotEUR, 'EUR');
    document.getElementById('spot-silver-usd').textContent = formatCurrency(silverSpotUSD, 'USD');
}

function getGoldGramPrice(karatRatio, currencyRate) {
    const pricePerOunceUSD = goldSpotUSD;
    const pricePerGramUSD = pricePerOunceUSD / GRAMS_PER_OUNCE;
    const pricePerGramCurrency = pricePerGramUSD * currencyRate;
    return pricePerGramCurrency * karatRatio;
}

function renderGoldTable() {
    const tbody = document.getElementById('gold-table-body');
    tbody.innerHTML = '';

    if (!goldSpotUSD || Object.keys(exchangeRates).length === 0) return;

    REGIONS.forEach(region => {
        const rate = exchangeRates[region.currency] || 1; // Fallback to 1 if not found
        
        // Karat calculation
        const k24 = getGoldGramPrice(1, rate);
        const k22 = getGoldGramPrice(22/24, rate);
        const k21 = getGoldGramPrice(21/24, rate);
        const k18 = getGoldGramPrice(18/24, rate);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div class="region-cell">
                    <span class="region-icon">${region.flag}</span>
                    <div>
                        <strong>${region.country}</strong>
                        <span class="region-badge">${region.currency}</span>
                    </div>
                </div>
            </td>
            <td>${formatCurrency(k24, region.currency)}</td>
            <td>${formatCurrency(k22, region.currency)}</td>
            <td style="color:var(--accent-gold);">${formatCurrency(k21, region.currency)}</td>
            <td>${formatCurrency(k18, region.currency)}</td>
        `;
        tbody.appendChild(tr);
    });
}

// ---- Exchange Logic ----

const EXTRA_ARAB_CURRENCIES = ['DZD', 'BHD', 'EGP', 'IQD', 'JOD', 'KWD', 'LBP', 'LYD', 'MAD', 'OMR', 'QAR', 'SAR', 'SDG', 'SYP', 'TND', 'AED', 'YER'];

function populateDropdowns() {
    const fromSelect = document.getElementById('exchange-from');
    const toSelect = document.getElementById('exchange-to');
    
    // Focus list
    const focusList = ['USD', 'EUR', 'CAD', 'TRY'];
    const codes = [...focusList, ...EXTRA_ARAB_CURRENCIES];
    
    // De-duplicate in case it exists in open.er-api
    const uniqueCodes = [...new Set(codes)].sort();

    let optionsHTML = '';
    uniqueCodes.forEach(code => {
        optionsHTML += `<option value="${code}">${code}</option>`;
    });

    fromSelect.innerHTML = optionsHTML;
    toSelect.innerHTML = optionsHTML;

    // Set defaults
    fromSelect.value = 'USD';
    toSelect.value = 'EUR';
}

function calculateExchange() {
    const amount = parseFloat(document.getElementById('exchange-amount').value) || 0;
    const from = document.getElementById('exchange-from').value;
    const to = document.getElementById('exchange-to').value;

    if (!exchangeRates[from] || !exchangeRates[to]) {
        document.getElementById('exchange-result').textContent = 'Live rates pending...';
        return;
    }

    // Convert from 'from' to USD, then USD to 'to'
    const fromRate = exchangeRates[from];
    const toRate = exchangeRates[to];

    const amountInUsd = amount / fromRate;
    const result = amountInUsd * toRate;

    // Direct exchange rate 1 From = X To
    const unitRate = toRate / fromRate;

    document.getElementById('exchange-result').textContent = formatCurrency(result, to, 2);
    document.getElementById('exchange-rate-info').textContent = `1 ${from} = ${unitRate.toFixed(4)} ${to}`;
}

function setupEventListeners() {
    const inputs = ['exchange-amount', 'exchange-from', 'exchange-to'];
    inputs.forEach(id => {
        document.getElementById(id).addEventListener('input', calculateExchange);
        document.getElementById(id).addEventListener('change', calculateExchange);
    });

    document.getElementById('swap-currencies').addEventListener('click', () => {
        const fromSelect = document.getElementById('exchange-from');
        const toSelect = document.getElementById('exchange-to');
        
        const temp = fromSelect.value;
        fromSelect.value = toSelect.value;
        toSelect.value = temp;
        
        calculateExchange();
    });

    // Popular Pairs
    document.querySelectorAll('.pair-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            document.querySelectorAll('.pair-chip').forEach(c => c.classList.remove('active'));
            e.target.classList.add('active');
            
            document.getElementById('exchange-from').value = e.target.dataset.from;
            document.getElementById('exchange-to').value = e.target.dataset.to;
            
            calculateExchange();
        });
    });
}
