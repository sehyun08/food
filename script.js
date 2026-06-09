// ==========================================================================
// JavaScript Client Logic: Jawoon High School Meal Viewer
// Features: Date navigation, API proxy fetch, allergy highlights, tooltips,
//           calendar showPicker fix, list/tray view toggle, meal classifier
// ==========================================================================

// --- State Management ---
let currentDate = new Date();
let selectedAllergies = new Set();
let loadedMealData = null;
let currentViewMode = 'list'; // 'list' or 'tray'
let currentTrayMealCode = '2'; // default: lunch

// --- Allergy Mapping ---
const ALLERGY_MAP = {
    1: "난류 (가금류)", 2: "우유", 3: "메밀", 4: "땅콩",
    5: "대두 (콩)", 6: "밀", 7: "고등어", 8: "게",
    9: "새우", 10: "돼지고기", 11: "복숭아", 12: "토마토",
    13: "아황산류", 14: "호두", 15: "닭고기", 16: "쇠고기",
    17: "오징어", 18: "조개류", 19: "잣"
};

// --- Korean Meal Classifier Keywords ---
const RICE_KEYWORDS = ['밥', '라이스', '볶음밥', '비빔밥', '덮밥', '필라프', '오므라이스', '카레라이스'];
const SOUP_KEYWORDS = ['국', '탕', '찌개', '스프', '수프', '전골', '샤브', '라면', '우동', '칼국수', '미역국', '된장국', '김치국', '육개장'];
const KIMCHI_KEYWORDS = ['김치', '깍두기', '피클', '장아찌', '겉절이', '물김치', '열무김치', '총각김치', '깻잎김치', '오이소박이'];
const DESSERT_KEYWORDS = ['우유', '주스', '요구르트', '요거트', '과일', '사과', '귤', '바나나', '딸기', '포도',
    '빵', '케이크', '쿠키', '떡', '아이스', '젤리', '푸딩', '초콜릿', '초코', '음료', '식혜', '수정과',
    '귤', '참외', '수박', '자두', '복숭아', '배', '감', '토마토', '키위', '망고', '멜론', '블루베리'];

// --- DOM Elements ---
const themeToggleBtn = document.getElementById('theme-toggle');
const prevDateBtn = document.getElementById('prev-date-btn');
const nextDateBtn = document.getElementById('next-date-btn');
const dateTextFormatted = document.getElementById('date-text-formatted');
const dateTextDay = document.getElementById('date-text-day');
const calendarPicker = document.getElementById('calendar-picker');
const calendarOpenBtn = document.getElementById('calendar-open-btn');

const btnYesterday = document.getElementById('btn-yesterday');
const btnToday = document.getElementById('btn-today');
const btnTomorrow = document.getElementById('btn-tomorrow');

const allergyListContainer = document.getElementById('allergy-list-container');
const resetAllergyBtn = document.getElementById('reset-allergy-btn');

const schoolLoading = document.getElementById('school-loading');
const schoolDetails = document.getElementById('school-details');

const mealLoading = document.getElementById('meal-loading');
const mealEmpty = document.getElementById('meal-empty');
const mealDisplay = document.getElementById('meal-display');

const menuBreakfast = document.getElementById('menu-breakfast');
const menuLunch = document.getElementById('menu-lunch');
const menuDinner = document.getElementById('menu-dinner');

const calorieBreakfast = document.getElementById('calorie-breakfast');
const calorieLunch = document.getElementById('calorie-lunch');
const calorieDinner = document.getElementById('calorie-dinner');

const cardBreakfast = document.getElementById('card-breakfast');
const cardLunch = document.getElementById('card-lunch');
const cardDinner = document.getElementById('card-dinner');

const nutriCarbPct = document.getElementById('nutri-carb-pct');
const nutriCarbVal = document.getElementById('nutri-carb-val');
const nutriProteinPct = document.getElementById('nutri-protein-pct');
const nutriProteinVal = document.getElementById('nutri-protein-val');
const nutriFatPct = document.getElementById('nutri-fat-pct');
const nutriFatVal = document.getElementById('nutri-fat-val');
const nutritionFullList = document.getElementById('nutrition-full-list');
const originList = document.getElementById('origin-list');
const allergyTooltip = document.getElementById('allergy-tooltip');

// View toggle
const btnListView = document.getElementById('btn-list-view');
const btnTrayView = document.getElementById('btn-tray-view');
const listViewContainer = document.getElementById('list-view-container');
const trayViewContainer = document.getElementById('tray-view-container');
const trayMealTabs = document.getElementById('tray-meal-tabs');

// Tray cells
const traySide1 = document.getElementById('tray-side1');
const trayKimchi = document.getElementById('tray-kimchi');
const trayDessert = document.getElementById('tray-dessert');
const trayRice = document.getElementById('tray-rice');
const traySoup = document.getElementById('tray-soup');
const trayCalorieValue = document.getElementById('tray-calorie-value');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initAllergySelector();
    initEventListeners();
    fetchSchoolInfo();
    updateDateDisplay();
    fetchMealData();
});

// --- Theme ---
function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
        document.body.classList.add('dark-mode');
        document.body.classList.remove('light-mode');
    } else if (saved === 'light') {
        document.body.classList.add('light-mode');
        document.body.classList.remove('dark-mode');
    } else {
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.body.classList.add('dark-mode');
            document.body.classList.remove('light-mode');
        }
    }
}

themeToggleBtn.addEventListener('click', () => {
    if (document.body.classList.contains('dark-mode')) {
        document.body.classList.replace('dark-mode', 'light-mode');
        localStorage.setItem('theme', 'light');
    } else {
        document.body.classList.replace('light-mode', 'dark-mode');
        localStorage.setItem('theme', 'dark');
    }
});

// --- Allergy Selector ---
function initAllergySelector() {
    allergyListContainer.innerHTML = '';
    Object.entries(ALLERGY_MAP).forEach(([code, name]) => {
        const item = document.createElement('div');
        item.className = 'allergy-item';
        item.textContent = `${code}. ${name.split(' ')[0]}`;
        item.title = name;
        item.dataset.code = code;
        item.addEventListener('click', () => toggleAllergy(parseInt(code), item));
        allergyListContainer.appendChild(item);
    });
}

function toggleAllergy(code, element) {
    if (selectedAllergies.has(code)) {
        selectedAllergies.delete(code);
        element.classList.remove('selected');
    } else {
        selectedAllergies.add(code);
        element.classList.add('selected');
    }
    highlightAllergyMeals();
}

resetAllergyBtn.addEventListener('click', () => {
    selectedAllergies.clear();
    document.querySelectorAll('.allergy-item').forEach(el => el.classList.remove('selected'));
    highlightAllergyMeals();
});

// --- Event Listeners ---
function initEventListeners() {
    // Date nav
    prevDateBtn.addEventListener('click', () => adjustDate(-1));
    nextDateBtn.addEventListener('click', () => adjustDate(1));

    // Calendar button -> open native picker via showPicker()
    calendarOpenBtn.addEventListener('click', () => {
        try {
            calendarPicker.showPicker();
        } catch (e) {
            // Fallback: focus the input to let browser show its UI
            calendarPicker.focus();
            calendarPicker.click();
        }
    });

    calendarPicker.addEventListener('change', (e) => {
        if (e.target.value) {
            const parts = e.target.value.split('-');
            currentDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            updateDateDisplay();
            fetchMealData();
        }
    });

    btnYesterday.addEventListener('click', () => { currentDate = new Date(); adjustDate(-1); });
    btnToday.addEventListener('click', () => { currentDate = new Date(); updateDateDisplay(); fetchMealData(); });
    btnTomorrow.addEventListener('click', () => { currentDate = new Date(); adjustDate(1); });

    // View toggle
    btnListView.addEventListener('click', () => switchView('list'));
    btnTrayView.addEventListener('click', () => switchView('tray'));

    // Tray meal tabs
    trayMealTabs.querySelectorAll('.tray-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            trayMealTabs.querySelectorAll('.tray-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentTrayMealCode = tab.dataset.meal;
            renderTrayView();
        });
    });

    // Tooltip
    document.addEventListener('mouseover', handleTooltipShow);
    document.addEventListener('mousemove', handleTooltipMove);
    document.addEventListener('mouseout', handleTooltipHide);
}

// --- View Toggle ---
function switchView(mode) {
    currentViewMode = mode;
    if (mode === 'list') {
        btnListView.classList.add('active');
        btnTrayView.classList.remove('active');
        listViewContainer.classList.remove('hidden');
        trayViewContainer.classList.add('hidden');
        trayMealTabs.classList.add('hidden');
    } else {
        btnTrayView.classList.add('active');
        btnListView.classList.remove('active');
        trayViewContainer.classList.remove('hidden');
        listViewContainer.classList.add('hidden');
        trayMealTabs.classList.remove('hidden');
        renderTrayView();
    }
}

// --- Date Helpers ---
function adjustDate(days) {
    currentDate.setDate(currentDate.getDate() + days);
    updateDateDisplay();
    fetchMealData();
}

function updateDateDisplay() {
    const y = currentDate.getFullYear();
    const m = String(currentDate.getMonth() + 1).padStart(2, '0');
    const d = String(currentDate.getDate()).padStart(2, '0');
    dateTextFormatted.textContent = `${y}년 ${m}월 ${d}일`;

    const weekDays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    dateTextDay.textContent = weekDays[currentDate.getDay()];

    if (currentDate.getDay() === 0 || currentDate.getDay() === 6) {
        dateTextDay.style.background = 'rgba(239, 68, 68, 0.15)';
        dateTextDay.style.color = '#ef4444';
    } else {
        dateTextDay.style.background = '';
        dateTextDay.style.color = '';
    }
    calendarPicker.value = `${y}-${m}-${d}`;
}

function getAPIFormattedDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}${m}${d}`;
}

// --- Fetch School Info ---
function fetchSchoolInfo() {
    schoolLoading.classList.remove('hidden');
    schoolDetails.classList.add('hidden');
    fetch('/api/school')
        .then(r => r.json())
        .then(data => {
            schoolLoading.classList.add('hidden');
            if (data.schoolInfo && data.schoolInfo[1] && data.schoolInfo[1].row) {
                const info = data.schoolInfo[1].row[0];
                document.getElementById('school-phone').textContent = info.ORG_TELNO || "02-998-2929";
                document.getElementById('school-address').textContent = info.ORG_RDNMA || "";
                const ws = document.getElementById('school-website');
                ws.href = info.HMPG_ADRES || "#";
                ws.textContent = "홈페이지 바로가기";
            }
            schoolDetails.classList.remove('hidden');
        })
        .catch(() => { schoolLoading.classList.add('hidden'); schoolDetails.classList.remove('hidden'); });
}

// --- Fetch Meal Data ---
function fetchMealData() {
    mealLoading.classList.remove('hidden');
    mealEmpty.classList.add('hidden');
    mealDisplay.classList.add('hidden');

    fetch(`/api/meal?date=${getAPIFormattedDate(currentDate)}`)
        .then(r => r.json())
        .then(data => {
            mealLoading.classList.add('hidden');
            if (data.mealServiceDietInfo && data.mealServiceDietInfo[1] && data.mealServiceDietInfo[1].row) {
                loadedMealData = data.mealServiceDietInfo[1].row;
                renderMealService(loadedMealData);
                mealDisplay.classList.remove('hidden');
            } else {
                loadedMealData = null;
                mealEmpty.classList.remove('hidden');
            }
        })
        .catch(() => { mealLoading.classList.add('hidden'); mealEmpty.classList.remove('hidden'); });
}

// --- Render All Meal Views ---
function renderMealService(meals) {
    renderListView(meals);
    // Auto-select available tray tab
    autoSelectTrayTab(meals);
    if (currentViewMode === 'tray') renderTrayView();
}

// ==================== LIST VIEW ====================
function renderListView(meals) {
    menuBreakfast.innerHTML = '';
    menuLunch.innerHTML = '';
    menuDinner.innerHTML = '';
    calorieBreakfast.textContent = '-- Kcal';
    calorieLunch.textContent = '-- Kcal';
    calorieDinner.textContent = '-- Kcal';
    cardBreakfast.classList.add('hidden');
    cardLunch.classList.add('hidden');
    cardDinner.classList.add('hidden');

    let lunchMeal = null;

    meals.forEach(meal => {
        const code = meal.MMEAL_SC_CODE;
        const dishes = parseDishes(meal.DDISH_NM);
        let listEl, calEl, cardEl;
        if (code === '1') { listEl = menuBreakfast; calEl = calorieBreakfast; cardEl = cardBreakfast; }
        else if (code === '2') { listEl = menuLunch; calEl = calorieLunch; cardEl = cardLunch; lunchMeal = meal; }
        else if (code === '3') { listEl = menuDinner; calEl = calorieDinner; cardEl = cardDinner; }

        if (listEl) {
            cardEl.classList.remove('hidden');
            calEl.textContent = meal.CAL_INFO || '-- Kcal';
            dishes.forEach(dish => {
                const li = document.createElement('li');
                li.className = 'menu-item';
                li.dataset.dishName = dish.name;
                li.dataset.allergens = JSON.stringify(dish.allergens);
                const nameSpan = document.createElement('span');
                nameSpan.textContent = dish.name;
                li.appendChild(nameSpan);
                if (dish.allergens.length > 0) {
                    const dot = document.createElement('span');
                    dot.className = 'allergy-indicator-dot hidden';
                    li.appendChild(dot);
                }
                listEl.appendChild(li);
            });
        }
    });

    // Adjust card spans for single/double visibility
    const visible = [cardBreakfast, cardLunch, cardDinner].filter(c => !c.classList.contains('hidden'));
    [cardBreakfast, cardLunch, cardDinner].forEach(c => c.style.gridColumn = 'auto');
    if (visible.length === 1) visible[0].style.gridColumn = 'span 3';

    // Nutrition & Origin
    const nutriMeal = lunchMeal || meals[0];
    if (nutriMeal) {
        renderNutrition(nutriMeal.NTR_INFO);
        renderOrigin(nutriMeal.ORPLC_INFO);
    } else {
        clearNutritionAndOrigin();
    }

    highlightAllergyMeals();
}

// ==================== TRAY VIEW ====================
function autoSelectTrayTab(meals) {
    const availableCodes = meals.map(m => m.MMEAL_SC_CODE);
    // If current tab not in data, auto-switch
    if (!availableCodes.includes(currentTrayMealCode)) {
        currentTrayMealCode = availableCodes[0] || '2';
    }
    // Update tab active states + visibility
    trayMealTabs.querySelectorAll('.tray-tab').forEach(tab => {
        tab.classList.remove('active');
        if (availableCodes.includes(tab.dataset.meal)) {
            tab.style.display = '';
        } else {
            tab.style.display = 'none';
        }
        if (tab.dataset.meal === currentTrayMealCode) tab.classList.add('active');
    });
}

function renderTrayView() {
    if (!loadedMealData) return;

    // Find the meal for currentTrayMealCode
    const meal = loadedMealData.find(m => m.MMEAL_SC_CODE === currentTrayMealCode);
    if (!meal) return;

    const dishes = parseDishes(meal.DDISH_NM);
    const classified = classifyDishes(dishes);

    // Clear all tray cells
    [traySide1, trayKimchi, trayDessert, trayRice, traySoup].forEach(cell => {
        cell.querySelector('.tray-cell-content').innerHTML = '';
    });

    // Fill each cell
    fillTrayCell(trayRice, classified.rice);
    fillTrayCell(traySoup, classified.soup);
    fillTrayCell(trayKimchi, classified.kimchi);
    fillTrayCell(trayDessert, classified.dessert);
    fillTrayCell(traySide1, classified.side);

    // Calorie
    trayCalorieValue.textContent = meal.CAL_INFO || '-- Kcal';

    highlightAllergyMeals();
}

function fillTrayCell(cellEl, dishes) {
    const content = cellEl.querySelector('.tray-cell-content');
    if (dishes.length === 0) {
        content.innerHTML = '<span style="font-size:0.8rem;color:#aaa;font-style:italic;">—</span>';
        return;
    }
    dishes.forEach(dish => {
        const el = document.createElement('div');
        el.className = 'tray-food-item menu-item';
        el.dataset.dishName = dish.name;
        el.dataset.allergens = JSON.stringify(dish.allergens);
        const nameSpan = document.createElement('span');
        nameSpan.textContent = dish.name;
        el.appendChild(nameSpan);
        if (dish.allergens.length > 0) {
            const dot = document.createElement('span');
            dot.className = 'allergy-indicator-dot hidden';
            el.appendChild(dot);
        }
        content.appendChild(el);
    });
}

// --- Meal Classifier ---
function classifyDishes(dishes) {
    const result = { rice: [], soup: [], kimchi: [], dessert: [], side: [] };

    dishes.forEach(dish => {
        const name = dish.name;
        if (matchesKeyword(name, RICE_KEYWORDS)) { result.rice.push(dish); }
        else if (matchesKeyword(name, SOUP_KEYWORDS)) { result.soup.push(dish); }
        else if (matchesKeyword(name, KIMCHI_KEYWORDS)) { result.kimchi.push(dish); }
        else if (matchesKeyword(name, DESSERT_KEYWORDS)) { result.dessert.push(dish); }
        else { result.side.push(dish); }
    });

    return result;
}

function matchesKeyword(name, keywords) {
    const lower = name.toLowerCase();
    return keywords.some(kw => lower.includes(kw));
}

// --- Menu Text Parsing ---
function parseDishes(dishHtml) {
    if (!dishHtml) return [];
    const lines = dishHtml.split(/<br\s*\/?>/i);
    const result = [];
    lines.forEach(line => {
        const cleaned = line.trim();
        if (!cleaned) return;
        const match = cleaned.match(/^(.+?)\s*\(([\d.]+)\)$/);
        if (match) {
            result.push({ name: match[1].trim(), allergens: match[2].split('.').map(Number) });
        } else {
            result.push({ name: cleaned, allergens: [] });
        }
    });
    return result;
}

// --- Allergy Highlight ---
function highlightAllergyMeals() {
    document.querySelectorAll('.menu-item').forEach(item => {
        const allergens = JSON.parse(item.dataset.allergens || "[]");
        const dot = item.querySelector('.allergy-indicator-dot');
        const matches = allergens.filter(x => selectedAllergies.has(x));
        if (matches.length > 0 && selectedAllergies.size > 0) {
            item.classList.add('allergy-warn');
            if (dot) dot.classList.remove('hidden');
        } else {
            item.classList.remove('allergy-warn');
            if (dot) dot.classList.add('hidden');
        }
    });
}

// --- Tooltip ---
function handleTooltipShow(e) {
    const item = e.target.closest('.menu-item');
    if (!item) return;
    const allergens = JSON.parse(item.dataset.allergens || "[]");
    if (allergens.length === 0) return;
    const names = allergens.map(c => ALLERGY_MAP[c] || `기타(${c})`);
    allergyTooltip.innerHTML = `<span class="title">${item.dataset.dishName}</span><strong>알레르기 성분:</strong> ${names.join(', ')}`;
    allergyTooltip.classList.remove('hidden');
}

function handleTooltipMove(e) {
    if (allergyTooltip.classList.contains('hidden')) return;
    let x = e.pageX + 15, y = e.pageY + 15;
    const tw = allergyTooltip.offsetWidth, th = allergyTooltip.offsetHeight;
    if (x + tw > window.innerWidth) x = e.pageX - tw - 15;
    if (y + th > window.innerHeight + window.scrollY) y = e.pageY - th - 15;
    allergyTooltip.style.left = x + 'px';
    allergyTooltip.style.top = y + 'px';
}

function handleTooltipHide(e) {
    if (e.target.closest('.menu-item')) return;
    allergyTooltip.classList.add('hidden');
}

// --- Nutrition ---
function renderNutrition(ntrHtml) {
    if (!ntrHtml) { clearNutritionAndOrigin(); return; }
    const lines = ntrHtml.split(/<br\s*\/?>/i);
    const ntrData = {};
    const html = [];
    lines.forEach(line => {
        const cleaned = line.trim();
        if (!cleaned) return;
        const parts = cleaned.split(':');
        if (parts.length === 2) {
            const label = parts[0].trim();
            const valStr = parts[1].trim();
            const valMatch = valStr.match(/[\d.]+/);
            if (valMatch) {
                ntrData[label] = parseFloat(valMatch[0]);
                html.push(`<div class="nutri-row"><span>${label}</span><span>${valStr}</span></div>`);
            }
        }
    });
    nutritionFullList.innerHTML = html.join('');

    const cg = ntrData["탄수화물(g)"] || 0;
    const pg = ntrData["단백질(g)"] || 0;
    const fg = ntrData["지방(g)"] || 0;
    nutriCarbVal.textContent = cg ? `${cg}g` : '--g';
    nutriProteinVal.textContent = pg ? `${pg}g` : '--g';
    nutriFatVal.textContent = fg ? `${fg}g` : '--g';

    const ck = cg * 4, pk = pg * 4, fk = fg * 9, total = ck + pk + fk;
    if (total > 0) {
        const cp = Math.round(ck / total * 100), pp = Math.round(pk / total * 100), fp = Math.round(fk / total * 100);
        nutriCarbPct.textContent = `${cp}%`;
        nutriProteinPct.textContent = `${pp}%`;
        nutriFatPct.textContent = `${fp}%`;
        document.querySelector('.carb .nutri-circle').style.background = `conic-gradient(#6366f1 ${cp}%, transparent 0)`;
        document.querySelector('.protein .nutri-circle').style.background = `conic-gradient(#10b981 ${pp}%, transparent 0)`;
        document.querySelector('.fat .nutri-circle').style.background = `conic-gradient(#f59e0b ${fp}%, transparent 0)`;
    } else {
        resetNutriCircles();
    }
}

function resetNutriCircles() {
    nutriCarbPct.textContent = '--%';
    nutriProteinPct.textContent = '--%';
    nutriFatPct.textContent = '--%';
    document.querySelectorAll('.nutri-circle').forEach(el => el.style.background = 'transparent');
}

function clearNutritionAndOrigin() {
    resetNutriCircles();
    nutriCarbVal.textContent = '--g';
    nutriProteinVal.textContent = '--g';
    nutriFatVal.textContent = '--g';
    nutritionFullList.innerHTML = '<p style="font-size:0.85rem;color:var(--color-text-muted);grid-column:span 2;text-align:center;">영양 정보 없음</p>';
    originList.innerHTML = '<p style="font-size:0.85rem;color:var(--color-text-muted);text-align:center;padding:1rem;">원산지 정보 없음</p>';
}

// --- Origin ---
function renderOrigin(originHtml) {
    if (!originHtml) {
        originList.innerHTML = '<p style="font-size:0.85rem;color:var(--color-text-muted);text-align:center;padding:1rem;">원산지 정보 없음</p>';
        return;
    }
    const lines = originHtml.split(/<br\s*\/?>/i);
    let inner = '<div class="origin-list-inner">';
    lines.forEach(line => {
        const cleaned = line.trim();
        if (!cleaned) return;
        const parts = cleaned.split(':');
        if (parts.length === 2) {
            inner += `<div class="origin-row"><span class="ingredient">${parts[0].trim()}</span><span class="country">${parts[1].trim()}</span></div>`;
        }
    });
    inner += '</div>';
    originList.innerHTML = inner;
}
