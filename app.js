'use strict';

const $ = s => document.querySelector(s);

const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

const rnd = v => Math.round(v * 10) / 10;
const today = () => new Date().toLocaleDateString('en-CA');

/* ==============================
   LOCAL STORAGE
============================== */

const defaults = () => ({
    profile: null,
    plan: null,
    foods: [],
    meals: [],
    logs: [],
    weights: [],
    kitchen: [],
    shopping: [],
    workouts: []
});

let state;

try {
    state = {
        ...defaults(),
        ...JSON.parse(localStorage.getItem('cut.v1') || '{}')
    };
} catch {
    state = defaults();
}

function save() {
    try {
        localStorage.setItem('cut.v1', JSON.stringify(state));
    } catch {
        alert('Browser storage unavailable. Export a backup in Settings.');
    }
}

/* ==============================
   FOOD DATABASE
============================== */

// Nutritional values per 100g.
// Generic estimates: replace with packaging values where available.

// ID, Name, Calories, Protein, Carbs, Fat, Fibre, Default portion

const base = [
    ['spaghetti', 'Spaghetti (dry)', 350, 12, 71, 1.5, 3, 60],
    ['rice', 'Rice (dry)', 350, 7, 78, 0.7, 1, 60],
    ['ricecooked', 'White rice (cooked)', 130, 2.7, 27.8, 0.3, 0.4, 150],
    ['potato', 'Potatoes (raw)', 77, 2, 16, 0.1, 2.2, 250],

    ['chicken', 'Chicken portions (estimated)', 123, 19, 0, 5.2, 0, 150],
    ['breast', 'Chicken breast (raw)', 120, 23, 0, 3, 0, 150],

    ['tomato', 'Chopped tomatoes', 25, 1, 4, 0.2, 1.2, 100],
    ['onion', 'Onion', 40, 1.1, 8, 0.1, 1.7, 50],
    ['broccoli', 'Broccoli', 34, 3, 4, 0.4, 2.6, 100],

    ['yogurt', 'Fat-free Greek yoghurt (estimated)', 62, 10, 5, 0.2, 0, 150],
    ['oats', 'Oats (dry)', 378, 13, 62, 7, 9, 40],
    ['powder', 'Protein powder', 380, 80, 6, 4, null, 30],
    ['milk', 'Skimmed milk', 32, 3.4, 4.5, 0.1, 0, 150],

    ['pb', 'Peanut butter', 619, 25, 12, 51, 6, 10],
    ['jam', 'Jam', 241, 0.3, 59.5, 0.1, 0.5, 10],

    ['cake', 'Rice cake (25 kcal each; assumed 7g)', 357.142857, 8, 77, 2, 3, 7],

    ['oil', 'Olive oil', 884, 0, 0, 100, 0, 5],

    ['banana', 'Banana', 89, 1.1, 20, 0.3, 2.6, 100],
    ['berries', 'Strawberries', 32, 0.7, 6, 0.3, 2, 100],

    ['tuna', 'Tuna in water (drained)', 116, 26, 0, 1.1, 0, 100],
    ['egg', 'Whole egg (raw)', 143, 13, 0.7, 9.5, 0, 50],

    ['beans', 'Kidney beans (cooked)', 127, 8.7, 16, 0.5, 6.4, 100],
    ['tofu', 'Firm tofu', 144, 17, 2, 8, 1, 100],
    ['cabbage', 'Cabbage', 25, 1.3, 3.5, 0.1, 2.5, 150],

    ['gravy', 'Gravy granules (estimated)', 400, 3, 65, 14, 2, 5],
    ['coffee', 'Black coffee', 2, 0.1, 0, 0, 0, 200],
    ['popcorn', 'Air-popped popcorn', 387, 12, 63, 4.5, 15, 20],

    ['lentil', 'Lentils (cooked)', 116, 9, 12, 0.4, 7.9, 100],
    ['apple', 'Apple', 52, 0.3, 11.5, 0.2, 2.4, 150],
    ['carrot', 'Carrots', 41, 0.9, 7, 0.2, 2.8, 100],

    // Frozen vegetables and high-volume foods
    ['mixedveg', 'Frozen mixed vegetables', 65, 3.5, 9, 0.5, 4, 150],
    ['peas', 'Green peas', 81, 5.4, 10, 0.4, 5.7, 100],
    ['sweetcorn', 'Sweetcorn', 86, 3.3, 16, 1.4, 2.7, 100],
    ['cauliflower', 'Cauliflower', 25, 1.9, 3, 0.3, 2, 150],
    ['spinach', 'Spinach', 23, 2.9, 1.4, 0.4, 2.2, 100],
    ['cucumber', 'Cucumber', 15, 0.7, 2, 0.1, 0.5, 100],
    ['lettuce', 'Lettuce', 15, 1.4, 1.5, 0.2, 1.3, 100],
    ['mushrooms', 'Mushrooms', 22, 3.1, 2.3, 0.3, 1, 100],
    ['peppers', 'Mixed peppers', 28, 1, 4.5, 0.3, 2, 100],
    ['courgette', 'Courgette', 17, 1.2, 2.1, 0.3, 1, 150],
    ['greenbeans', 'Green beans', 31, 1.8, 4.3, 0.2, 2.7, 150],

    // Additional protein sources
    ['eggwhite', 'Egg whites', 52, 10.9, 0.7, 0.2, 0, 100],
    ['turkey', 'Turkey breast', 114, 23.7, 0, 1.5, 0, 150],
    ['cottage', 'Low-fat cottage cheese', 72, 12, 3, 1, 0, 150],
    ['prawns', 'Prawns', 85, 20, 0, 0.5, 0, 150],
    ['beef5', '5% fat beef mince', 137, 21, 0, 5, 0, 150],

    // Additional carbohydrates
    ['sweetpotato', 'Sweet potato', 86, 1.6, 17, 0.1, 3, 200],
    ['noodles', 'Egg noodles (dry)', 370, 13, 70, 4, 3, 60],
    ['wrap', 'Tortilla wrap', 310, 8, 52, 7, 3, 60],
    ['bread', 'Wholemeal bread', 240, 10, 39, 3.5, 7, 40],

    // Snacks and fruit
    ['watermelon', 'Watermelon', 30, 0.6, 7, 0.2, 0.4, 200],
    ['blueberries', 'Blueberries', 57, 0.7, 12, 0.3, 2.4, 100],
    ['raspberries', 'Raspberries', 52, 1.2, 5.4, 0.7, 6.5, 100],
    ['grapes', 'Grapes', 69, 0.7, 17, 0.2, 0.9, 100],
    ['jelly', 'Sugar-free jelly (prepared)', 5, 0.5, 0.5, 0, 0, 150],

    // Sauces and cooking extras
    ['stock', 'Chicken stock (prepared)', 5, 0.5, 0.5, 0.1, 0, 100],
    ['passata', 'Tomato passata', 29, 1.4, 4.5, 0.2, 1.5, 100],
    ['soysauce', 'Soy sauce', 53, 8, 4, 0, 0, 10],
    ['ketchup', 'Reduced-sugar ketchup', 50, 1, 10, 0.1, 0.5, 15],
    ['almondmilk', 'Unsweetened almond milk', 16, 0.5, 0.2, 1.3, 0.3, 200],

].map(([id, name, k, p, c, f, fibre, g]) => ({
    id,
    name,
    k,
    p,
    c,
    f,
    fibre,
    g
}));

const foods = () => [...base, ...state.foods];

const food = id => foods().find(f => f.id === id);

/* ==============================
   RECIPES
============================== */

const recipes = [
    {
        name: 'Chicken spaghetti',
        type: 'Dinner',
        items: [
            ['spaghetti', 60],
            ['chicken', 150],
            ['tomato', 100],
            ['onion', 50]
        ],
        method: 'Cook spaghetti. Cook chicken thoroughly following pack instructions. Simmer tomatoes and onion, then combine.'
    },
    {
        name: 'Chicken and rice',
        type: 'Lunch',
        items: [
            ['rice', 60],
            ['chicken', 150],
            ['broccoli', 100]
        ],
        method: 'Cook rice and chicken separately. Steam broccoli and combine.'
    },
    {
        name: 'PB&J rice cakes',
        type: 'Snack',
        items: [
            ['cake', 14],
            ['pb', 15],
            ['jam', 15]
        ],
        method: 'Spread peanut butter and jam over two rice cakes.'
    },
    {
        name: 'Lighter PB&J rice cakes',
        type: 'Snack',
        items: [
            ['cake', 14],
            ['pb', 5],
            ['jam', 10],
            ['yogurt', 30]
        ],
        method: 'Mix yoghurt with peanut butter and spread over rice cakes. Top with jam.'
    },
    {
        name: 'Protein yoghurt bowl',
        type: 'Breakfast',
        items: [
            ['yogurt', 200],
            ['powder', 30],
            ['berries', 100]
        ],
        method: 'Stir everything together and add fruit.'
    },
    {
        name: 'Protein oats',
        type: 'Breakfast',
        items: [
            ['oats', 40],
            ['milk', 150],
            ['powder', 30]
        ],
        method: 'Cook oats with milk. Stir in protein powder afterwards.'
    },
    {
        name: 'Coffee and rice cakes',
        type: 'Pre-workout',
        items: [
            ['coffee', 200],
            ['cake', 14]
        ],
        method: 'Enjoy before training if tolerated.'
    },
    {
        name: 'Protein shake',
        type: 'Snack',
        items: [
            ['milk', 250],
            ['powder', 30]
        ],
        method: 'Shake until smooth.'
    },
    {
        name: 'Sweet yoghurt oat bowl',
        type: 'Breakfast',
        items: [
            ['yogurt', 150],
            ['oats', 30],
            ['jam', 10]
        ],
        method: 'Mix together and chill if desired.'
    },
    {
        name: 'Simple gravy',
        type: 'Extras',
        items: [
            ['gravy', 5]
        ],
        method: 'Add hot water gradually according to the packaging instructions.'
    },
    {
        name: 'Tuna potato bowl',
        type: 'Lunch',
        items: [
            ['potato', 250],
            ['tuna', 100],
            ['cabbage', 100]
        ],
        method: 'Boil potatoes, drain tuna and serve with shredded cabbage.'
    },
    {
        name: 'Lentil and rice bowl',
        type: 'Dinner',
        items: [
            ['rice', 50],
            ['lentil', 150],
            ['tomato', 100]
        ],
        method: 'Cook rice and simmer lentils with tomatoes and seasonings.'
    }
];

/* ==============================
   GUIDES AND DAILY REMINDERS
============================== */

const guides = [
    [
        'basics',
        'Cutting basics',
        'Consistency beats perfection.',
        'Build repeatable habits. Create a plan that fits your lifestyle instead of constantly relying on discipline.'
    ],
    [
        'training',
        'Training',
        'Who said you have to feel weak in the gym?',
        'Resistance training supports muscle retention. Maintain manageable training loads, fuel your workouts and prioritise recovery.'
    ],
    [
        'volume',
        'High-volume foods',
        'Bigger meals, not necessarily more calories.',
        'Vegetables, fruit, potatoes, soups and lean proteins can help create satisfying meals. Include sufficient fats and carbohydrates too.'
    ],
    [
        'timing',
        'Meal timing',
        'Build meals around your day.',
        'Regular meals and planned snacks can make hunger easier to manage. Persistent hunger may indicate that your deficit needs adjusting.'
    ],
    [
        'plateau',
        'Plateaus',
        'The scale went up. Did you gain fat?',
        'Water, sodium, digestion, glycogen and menstrual cycles affect scale weight. Compare trends over several weeks before making changes.'
    ],
    [
        'flex',
        'Flexible eating',
        'Your favourite foods can fit.',
        'Enjoy your favourite foods in suitable portions. One higher-calorie meal does not undo your progress.'
    ],
    [
        'shopping',
        'Shopping',
        'Cutting need not be expensive.',
        'Use affordable staples such as rice, oats, potatoes, frozen vegetables, eggs and yoghurt.'
    ],
    [
        'recovery',
        'Recovery and women’s health',
        'Recovery is part of the plan.',
        'Men and women need adequate energy and recovery. Persistent fatigue, dizziness, menstrual changes and poor recovery can indicate inadequate energy intake.'
    ],
    [
        'maintenance',
        'After the cut',
        'A cut is temporary. Habits are permanent.',
        'Return towards estimated maintenance and continue regular meals, resistance training and sustainable habits.'
    ],
    [
        'extras',
        'Extras',
        'Small changes make meals easier.',
        'Explore low-calorie snacks, fruit, yoghurt, rice cakes, oats, sauces and practical pre-workout options.'
    ]
];

/* ==============================
   NAVIGATION
============================== */

const nav = [
    ['home', 'Home'],
    ['calculator', 'Calculator'],
    ['builder', 'Meal Builder'],
    ['recipes', 'Recipes'],
    ['training', 'Training'],
    ['kitchen', 'My Kitchen'],
    ['shopping', 'Shopping'],
    ['guides', 'Guides'],
    ['dashboard', 'My Cut']
];

$('#nav').innerHTML = nav.map(([r, n]) => `
    <a href="#${r}">${n}</a>
`).join('');

function card(title, body) {
    return `
        <section class="card">
            <h3>${title}</h3>
            ${body}
        </section>
    `;
}

function link(route, text) {
    return `<a class="button" href="#${route}">${text}</a>`;
}

function head(title, description) {
    return `
        <div class="eyebrow">CUT. / Toolkit</div>
        <h1>${title}</h1>
        <p class="muted">${description}</p>
    `;
}

/* ==============================
   HOMEPAGE
============================== */

function home() {
    return `
        <section class="hero">
            <div class="eyebrow">
                The practical fat loss guide
            </div>

            <h1>
                Cut smarter.<br>
                Train stronger.<br>
                Eat better.
            </h1>

            <p>
                Build a plan you can follow.
                For men and women. No account required.
            </p>

            ${link('calculator', 'Start your cut')}
            ${link('guides', 'Explore guides')}
        </section>

        <section
            class="card tip"
            style="margin-top:18px"
            id="tip">
        </section>

        <h2>Everything you need.</h2>

        <div class="grid">
            ${[
                ['calculator', 'Know your numbers', 'Maintenance and cutting estimates'],
                ['builder', 'Build your meals', 'Adjust ingredients to your budget'],
                ['training', 'Train your way', 'Routines for all goals'],
                ['recipes', 'Simple food', 'Breakfast, snacks and dinners'],
                ['plateau', 'Understand plateaus', 'Look beyond the daily scale'],
                ['extras', 'Extras', 'Practical food and training tips']
            ].map(([r, t, d]) => card(t, `
                <p>${d}</p>
                <a href="#${r}">Explore ↗</a>
            `)).join('')}
        </div>
    `;
}

/* ==============================
   ANIMATED REMINDER CAROUSEL
============================== */

let tip = 0;
let timer;
let tipStarted = 0;

let paused = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;

const tipDuration = 6500;

function showTip() {
    const container = $('#tip');

    if (!container) return;

    tip = (tip + guides.length) % guides.length;

    const g = guides[tip];

    if (!container.querySelector('.tip-content')) {
        container.innerHTML = `
            <div class="tip-header">
                <div class="eyebrow">
                    Daily reminders
                </div>

                <small class="tip-count"></small>
            </div>

            <a class="tip-content">
                <h2></h2>
            </a>

            <div class="tip-bottom">
                <a class="tip-link">
                    Explore the guide ↗
                </a>

                <div class="tip-controls">
                    <button
                        type="button"
                        aria-label="Previous reminder"
                        onclick="moveTip(-1)">
                        ←
                    </button>

                    <button
                        type="button"
                        id="tip-pause"
                        onclick="pauseTip()">
                    </button>

                    <button
                        type="button"
                        aria-label="Next reminder"
                        onclick="moveTip(1)">
                        →
                    </button>
                </div>
            </div>

            <div class="tip-progress">
                ${guides.map((_, i) => `
                    <button
                        type="button"
                        aria-label="Reminder ${i + 1}"
                        onclick="selectTip(${i})">
                    </button>
                `).join('')}
            </div>
        `;
    }

    const content = container.querySelector('.tip-content');

    content.href = '#' + g[0];
    content.querySelector('h2').textContent = g[2];

    content.classList.remove('cut-enter');
    void content.offsetWidth;
    content.classList.add('cut-enter');

    container.querySelector('.tip-link').href = '#' + g[0];

    container.querySelector('.tip-count').textContent =
        `${String(tip + 1).padStart(2, '0')} / ${String(guides.length).padStart(2, '0')}`;

    const pause = container.querySelector('#tip-pause');

    pause.textContent = paused ? '▶' : 'Ⅱ';

    pause.setAttribute(
        'aria-label',
        paused ? 'Resume reminders' : 'Pause reminders'
    );

    container.querySelectorAll('.tip-progress button')
        .forEach((button, i) => {
            button.setAttribute(
                'aria-current',
                String(i === tip)
            );
        });

    container.style.setProperty('--tip-progress', '0%');
}

function startTipTimer() {
    clearInterval(timer);

    if (paused || !$('#tip')) return;

    tipStarted = performance.now();

    timer = setInterval(() => {
        const container = $('#tip');

        if (!container) {
            clearInterval(timer);
            return;
        }

        const elapsed = performance.now() - tipStarted;

        const progress = Math.min(
            100,
            elapsed / tipDuration * 100
        );

        container.style.setProperty(
            '--tip-progress',
            `${progress}%`
        );

        if (elapsed >= tipDuration) {
            tip = (tip + 1) % guides.length;
            showTip();
            tipStarted = performance.now();
        }
    }, 30);
}

function moveTip(direction) {
    tip = (
        tip + direction + guides.length
    ) % guides.length;

    showTip();
    startTipTimer();
}

function selectTip(index) {
    tip = index;

    showTip();
    startTipTimer();
}

function pauseTip() {
    paused = !paused;

    showTip();
    startTipTimer();
}

/* ==============================
   CALORIE CALCULATOR
============================== */

function calc(profile) {
    const bmr =
        10 * profile.weight +
        6.25 * profile.height -
        5 * profile.age +
        (profile.sex === 'male' ? 5 : -161);

    const t = Math.round(bmr * profile.activity);

    const bmi =
        profile.weight /
        Math.pow(profile.height / 100, 2);

    return {
        bmr: Math.round(bmr),
        t,
        bmi: rnd(bmi)
    };
}

function calculator() {
    const p = state.profile || {};

    return head(
        'Know your numbers.',
        'Calculate your estimated maintenance and compare cutting plans.'
    ) + `
        <section class="card">

            <form id="calcform">

                <div class="grid">

                    <label>
                        Age
                        <input
                            name="age"
                            type="number"
                            min="18"
                            max="100"
                            value="${p.age || ''}"
                            required>
                    </label>

                    <label>
                        Sex for calorie estimation
                        <select name="sex">
                            <option value="male"
                                ${p.sex === 'male' ? 'selected' : ''}>
                                Male
                            </option>

                            <option value="female"
                                ${p.sex === 'female' ? 'selected' : ''}>
                                Female
                            </option>
                        </select>
                    </label>

                    <label>
                        Height (cm)
                        <input
                            name="height"
                            type="number"
                            min="120"
                            max="230"
                            value="${p.height || ''}"
                            required>
                    </label>

                    <label>
                        Weight (kg)
                        <input
                            name="weight"
                            type="number"
                            min="35"
                            max="350"
                            step=".1"
                            value="${p.weight || ''}"
                            required>
                    </label>

                </div>

                <label>
                    Activity level

                    <select name="activity">
                        ${[
                            [1.2, 'Sedentary'],
                            [1.375, 'Lightly active'],
                            [1.55, 'Moderately active'],
                            [1.725, 'Very active'],
                            [1.9, 'Extremely active']
                        ].map(([v, text]) => `
                            <option value="${v}"
                                ${p.activity === v ? 'selected' : ''}>
                                ${text}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    <input
                        type="checkbox"
                        name="eligible"
                        ${p.eligible ? 'checked' : ''}>

                    I am an adult for whom weight loss
                    is appropriate, and I am not pregnant,
                    breastfeeding or affected by an eating disorder.
                </label>

                <button type="submit">
                    Calculate my calories
                </button>

            </form>

        </section>

        <div id="results"></div>
    `;
}

function getPlans(p) {
    const { t, bmi } = calc(p);

    return [
        {
            id: 'Maintenance',
            ratio: 1
        },
        {
            id: 'Gradual cut',
            ratio: .80
        },
        {
            id: 'Standard cut',
            ratio: .68
        },
        {
            id: 'Aggressive cut',
            ratio: .58
        }
    ].map(plan => {
        const k = plan.ratio === 1
            ? t
            : Math.round(t * plan.ratio / 50) * 50;

        const deficit = Math.max(0, t - k);

        const weekly = deficit * 7 / 7700;

        const allowed =
            plan.ratio === 1 ||
            (
                p.eligible &&
                bmi >= 25 &&
                k >= 1500 &&
                deficit <= 750 &&
                weekly <= p.weight * .01 &&
                plan.ratio >= .8
            );

        return {
            ...plan,
            k,
            deficit,
            weekly,
            allowed
        };
    });
}

function showResults() {
    const out = $('#results');

    if (!out || !state.profile) return;

    const p = state.profile;

    const { bmr, t, bmi } = calc(p);

    const referenceWeight = Math.min(
        p.weight,
        25 * Math.pow(p.height / 100, 2)
    );

    const proteinMin = Math.round(referenceWeight * 1.6);
    const proteinMax = Math.round(referenceWeight * 2);

    out.innerHTML = `
        <h2>Your results.</h2>

        <div class="grid">

            ${card(
                'Maintenance',
                `<div class="metric">${t.toLocaleString()} kcal</div>
                <small>Estimated daily expenditure</small>`
            )}

            ${card(
                'BMR',
                `<div class="metric">${bmr.toLocaleString()} kcal</div>
                <small>Estimated resting expenditure</small>`
            )}

            ${card(
                'BMI',
                `<div class="metric">${bmi}</div>
                <small>Screening estimate, not body composition</small>`
            )}

        </div>

        <div class="grid">

            ${getPlans(p).map((plan, i) => card(
                plan.id,
                `
                    <div class="metric">
                        ${plan.k.toLocaleString()} kcal
                    </div>

                    <div class="bar">
                        <i style="width:${plan.ratio * 100}%"></i>
                    </div>

                    <p>
                        Daily deficit: ${plan.deficit} kcal
                    </p>

                    <p>
                        Initial theoretical loss:
                        ${plan.weekly.toFixed(2)} kg/week
                    </p>

                    <p>
                        Protein range:
                        ${proteinMin}–${proteinMax}g
                    </p>

                    ${
                        plan.allowed
                            ? `<button onclick="choosePlan(${i})">
                                Select plan
                               </button>`
                            : `<small>
                                Educational comparison only.
                                Not available as a self-directed plan.
                               </small>`
                    }
                `
            )).join('')}

        </div>

        <div class="notice">
            <strong>Aggressive cutting</strong>

            <p>
                The aggressive ratio is a short-term
                comparison, not an automatic recommendation.
                Six weeks is the proposed programme limit,
                not a guarantee of safety.
                Excessively restrictive targets cannot be selected.
            </p>
        </div>

        <p class="muted">
            Estimates are not guaranteed.
            Your actual requirements may differ.
        </p>
    `;
}

function choosePlan(index) {
    if (!state.profile) return;

    const plan = getPlans(state.profile)[index];

    if (!plan || !plan.allowed) return;

    state.plan = {
        id: plan.id,
        k: plan.k,
        started: today()
    };

    save();

    location.hash = 'dashboard';
}

/* ==============================
   MEAL BUILDER
============================== */

let meal = [];

let budget = 500;

function sum(items) {
    return items.reduce((total, item) => {
        const ingredient = food(item.id);

        if (!ingredient) return total;

        const portion = Number(item.g) / 100;

        if (!Number.isFinite(portion) || portion < 0) {
            return total;
        }

        const nutrients = [
            'k',
            'p',
            'c',
            'f',
            'fibre'
        ];

        nutrients.forEach(key => {
            const value = ingredient[key];

            if (typeof value === 'number' && Number.isFinite(value)) {
                total[key] += value * portion;
            } else if (portion > 0) {
                total.missing[key] = true;
            }
        });

        total.unknown = Boolean(total.missing.p);

        return total;

    }, {
        k: 0,
        p: 0,
        c: 0,
        f: 0,
        fibre: 0,
        unknown: false,
        missing: {}
    });
}

function itemsOf(recipe) {
    return recipe.items.map(([id, g]) => ({
        id,
        g,
        lock: false
    }));
}

/* ==========================================
   SMART GENERATOR INTERFACE
========================================== */

let selectedGenerator = 'volume';
let generatedResult = null;

function generatorPanel() {

    const options = [

        ['volume', 'High volume', '700g+ prepared meals'],

        ['protein', 'High protein', 'Protein-focused meals'],

        ['pre', 'Pre-workout', 'Energy for training'],

        ['snack', 'Protein snack', 'Quick protein options'],

        ['breakfast', 'Quick breakfast', 'Simple morning meals'],

        ['random', 'Surprise me', 'Discover something different']

    ];

    return `

        <section class="card generator-panel">

            <div class="eyebrow">CUT. SMART GENERATOR</div>

            <h2>What are you looking for?</h2>

            <p class="muted">
                Generate a meal using your calorie budget.
            </p>

            <div class="generator-source">

                <div>
                    <strong>Use My Kitchen</strong>

                    <small>
                        Generate meals using ingredients you already have.
                    </small>
                </div>

                <label class="generator-switch">

                    <input
                        type="checkbox"
                        id="generator-kitchen">

                    <span class="generator-slider"></span>

                </label>

            </div>
            <div class="generator-options">

                ${options.map(([id, name, description]) => `

                    <button
                        type="button"
                        class="generator-option
                            ${selectedGenerator === id
                                ? 'selected'
                                : ''}"
                        data-generator="${id}"
                        onclick="selectGenerator('${id}')">

                        <strong>${name}</strong>

                        <small>${description}</small>

                    </button>

                `).join('')}

            </div>

            

            <div id="generator-result"></div>

        </section>
    `;
}

function selectGenerator(category) {

    selectedGenerator = category;

    document.querySelectorAll('.generator-option')
        .forEach(button => {

            const active =
                button.dataset.generator === category;

            button.classList.toggle('selected', active);

            button.setAttribute(
                'aria-pressed',
                String(active)
            );

        });

    generateSmartMeal();
}

function generateSmartMeal() {

    const output = $('#generator-result');

    generatedResult = null;

    const kitchenOnly =
    $('#generator-kitchen')?.checked || false;

    const result = mealGenerator.generate(
        selectedGenerator,
        null,
        kitchenOnly
    );

    if (!result) {

        output.innerHTML = `

            <div class="notice">

                <strong>
                    ${kitchenOnly
                        ? 'Not enough compatible ingredients'
                        : 'Unable to generate a recipe'}
                </strong>

                <p>
                    ${kitchenOnly
                        ? 'Your kitchen does not currently contain the ingredients needed for this meal category.'
                        : 'Try another meal category.'}
                </p>

                ${kitchenOnly ? `

                    <button onclick="location.hash='kitchen'">
                        Update My Kitchen
                    </button>

                    <button
                        class="secondary"
                        onclick="
                            document.querySelector(
                                '#generator-kitchen'
                            ).checked = false;
                            generateSmartMeal();
                        ">

                        Use all ingredients

                    </button>

                ` : ''}

            </div>
        `;

        return;
    }

    generatedResult = result;

    const total = result.totals;

    const nutrient = key =>
        `${rnd(total[key])}g${
            total.missing?.[key] ? ' (partial)' : ''
        }`;

    output.innerHTML = `

        <div class="generated-preview">

            <div class="eyebrow">
                ${mealGenerator.categories[result.category]}
            </div>

            <h3>${esc(result.name)}</h3>

            <div class="generator-metrics">

                <div>
                    <small>Calories</small>
                    <strong>${rnd(total.k)} kcal</strong>
                </div>

                <div>
                    <small>Prepared weight (estimated)</small>
                    <strong>
                        ${Math.round(result.preparedWeight)}g
                    </strong>
                </div>

            </div>

            <div class="macro-grid">

                <div class="macro-card protein">
                    <small>Protein</small>
                    <strong>${nutrient('p')}</strong>
                </div>

                <div class="macro-card carbs">
                    <small>Carbohydrates</small>
                    <strong>${nutrient('c')}</strong>
                </div>

                <div class="macro-card fats">
                    <small>Fat</small>
                    <strong>${nutrient('f')}</strong>
                </div>

                <div class="macro-card fibre">
                    <small>Fibre</small>
                    <strong>${nutrient('fibre')}</strong>
                </div>

            </div>

            <h3>Ingredients</h3>

            ${result.items.map(item => `

                <div class="generated-ingredient">

                    <span>
                        ${esc(food(item.id).name)}
                    </span>

                    <strong>${item.g}g</strong>

                    <small>
                        ${rnd(
                            food(item.id).k * item.g / 100
                        )} kcal
                    </small>

                </div>

            `).join('')}

            ${result.retainedWater > 0 ? `

                <p class="muted">
                    Estimated absorbed cooking water:
                    ${Math.round(result.retainedWater)}g.
                    Included in prepared weight.
                </p>

            ` : ''}

            <h3>Preparation</h3>

            <ol>
                ${(result.instructions || []).map(step => `
                    <li>${esc(step)}</li>
                `).join('')}
            </ol>

            ${result.sauces?.length ? `

                <details>

                    <summary>Optional sauces</summary>

                    ${result.sauces.map(sauce => `
                        <p>
                            ${esc(sauce.name)}
                            — ${sauce.grams}g
                            · ${rnd(sauce.calories)} kcal
                        </p>
                    `).join('')}

                    <small>
                        Sauces are not included in the
                        calorie total.
                    </small>

                </details>

            ` : ''}

            <div class="row">

                <button onclick="applyGeneratedMeal()">
                    Use this meal
                </button>

                <button
                    class="secondary"
                    onclick="generateSmartMeal()">
                    Generate another
                </button>

            </div>

            <small class="muted">
                Nutritional values and prepared weights
                are estimates.
            </small>

        </div>
    `;
}

function applyGeneratedMeal() {

    if (!generatedResult) return;

    if (
        meal.length &&
        !confirm('Replace the current meal?')
    ) {
        return;
    }

    meal = generatedResult.items.map(item => ({
        ...item
    }));

    drawMeal();

    const name = $('#mealname');

    if (name) {
        name.value = generatedResult.name;
    }
}

function builder() {
    return head(
        'Build your meal.',
        'Add ingredients, adjust portions and create meals around your preferences.'
    ) + `

        ${generatorPanel()}
        
        <div class="split">

            <section class="card">

                <h2>Ingredients</h2>

                <input
                    id="search"
                    placeholder="Search ingredients">

                <div class="scroll" id="foodlist"></div>

                <h3>Add custom food</h3>

                <form id="custom">

                    <label>
                        Food name
                        <input
                            name="name"
                            required
                            maxlength="100">
                    </label>

                    <label>
                        Calories per 100g
                        <input
                            name="k"
                            type="number"
                            min="0"
                            max="1000"
                            step=".1"
                            required>
                    </label>

                    <label>
                        Protein per 100g (optional)
                        <input
                            name="p"
                            type="number"
                            min="0"
                            max="100"
                            step=".1">
                    </label>

                    <button>Add ingredient</button>

                </form>

            </section>

            <section class="card" id="drop">

                <h2>Your meal</h2>

                <label>
                    Meal calorie budget

                    <input
                        id="budget"
                        type="number"
                        min="1"
                        max="5000"
                        value="${budget}">
                </label>

                <div id="totals"></div>

                <div id="ingredients"></div>

                <div class="row">

                    <button onclick="balanceMeal()">
                        Smart balance
                    </button>

                    <button
                        class="secondary"
                        onclick="clearMeal()">
                        Clear
                    </button>

                </div>

                <div id="suggestion"></div>

                <h3>Save your meal</h3>

                <input
                    id="mealname"
                    placeholder="Meal name"
                    maxlength="100">

                <div class="row" style="margin-top:12px">

                    <button onclick="saveMeal()">
                        Save recipe
                    </button>

                    <button
                        class="secondary"
                        onclick="logMeal()">
                        Log meal
                    </button>

                    <button
                        class="secondary"
                        onclick="shopMeal()">
                        Add to shopping
                    </button>

                </div>

            </section>

        </div>

        <section class="card" style="margin-top:18px">

            <h2>Raw-to-cooked calculator</h2>

            <form id="batch">

                <div class="grid">

                    <label>
                        Dry weight (g)
                        <input
                            name="dry"
                            type="number"
                            min="1"
                            step=".1"
                            required>
                    </label>

                    <label>
                        Total cooked weight (g)
                        <input
                            name="cooked"
                            type="number"
                            min="1"
                            step=".1"
                            required>
                    </label>

                    <label>
                        Dry calories per 100g
                        <input
                            name="k"
                            type="number"
                            min="0"
                            max="1000"
                            step=".1"
                            required>
                    </label>

                    <label>
                        Cooked serving (g)
                        <input
                            name="serving"
                            type="number"
                            min="1"
                            step=".1"
                            required>
                    </label>

                </div>

                <button>Calculate serving</button>

            </form>

            <div id="batchout"></div>

            <small>
                Assumes an evenly mixed batch without
                additional calorie-containing ingredients.
            </small>

        </section>
    `;
}

function drawFoods() {
    const search = $('#search').value.toLowerCase();

    $('#foodlist').innerHTML = foods()
        .filter(f => f.name.toLowerCase().includes(search))
        .map(f => `
            <div
                class="food"
                draggable="true"
                ondragstart="event.dataTransfer.setData(
                    'text/plain',
                    '${f.id}'
                )">

                <div class="row">

                    <div>
                        <strong>${esc(f.name)}</strong>

                        <div>
                            <small>
                                ${rnd(f.k)} kcal / 100g
                                <br>
                                Protein: ${f.p ?? '—'}g ·
                                Carbs: ${f.c ?? '—'}g ·
                                Fat: ${f.f ?? '—'}g ·
                                Fibre: ${f.fibre ?? '—'}g

                            </small>
                        </div>
                    </div>

                    <button
                        class="secondary"
                        onclick="addFood('${f.id}')">
                        +
                    </button>

                </div>
            </div>
        `).join('');
}

function addFood(id) {
    const f = food(id);

    if (!f) return;

    meal.push({
        id,
        g: f.g,
        lock: false
    });

    drawMeal();
}

function drawMeal() {
    $('#ingredients').innerHTML = meal.map((x, i) => {

        const f = food(x.id);

        if (!f) return '';

        return `
            <div class="ingredient">

                <div class="name">
                    <strong>${esc(f.name)}</strong>

                    <div>
                        <small>
                            ${rnd(f.k)} kcal / 100g
                        </small>
                    </div>
                </div>

                <input
                    type="number"
                    min="0"
                    max="5000"
                    step="1"
                    value="${x.g}"
                    aria-label="${esc(f.name)} grams"
                    oninput="changeGrams(${i}, this.value)">

                <div>

                    <strong id="ingredient-kcal-${i}">
                        ${rnd(f.k * x.g / 100)} kcal
                    </strong>

                    <label>
                        <input
                            type="checkbox"
                            ${x.lock ? 'checked' : ''}
                            onchange="lockIngredient(
                                ${i},
                                this.checked
                            )">
                        Lock
                    </label>

                </div>

                <button
                    class="secondary"
                    onclick="removeFood(${i})">
                    ×
                </button>

            </div>
        `;
    }).join('') || `
        <p class="muted">
            Drag ingredients here or press the + button.
        </p>
    `;

    $('#suggestion').innerHTML = '';

    drawTotals();
}

function changeGrams(index, value) {
    const g = Number(value);

    if (!Number.isFinite(g) || g < 0 || g > 5000) {
        return;
    }

    meal[index].g = g;

    const f = food(meal[index].id);

    $('#ingredient-kcal-' + index).textContent =
        `${rnd(f.k * g / 100)} kcal`;

    $('#suggestion').innerHTML = '';

    drawTotals();
}

function lockIngredient(index, value) {
    meal[index].lock = value;

    $('#suggestion').innerHTML = '';
}

function removeFood(index) {
    meal.splice(index, 1);

    drawMeal();
}

function clearMeal() {
    meal = [];

    drawMeal();
}

function drawTotals() {
    const total = sum(meal);
    const remaining = budget - total.k;

    const nutrientValue = key => {
        const value = rnd(total[key]);

        return total.missing[key]
            ? `${value}g (partial)`
            : `${value}g`;
    };

    $('#totals').innerHTML = `

        <div class="nutrition-summary">

            <div class="nutrition-calories">

                <div>
                    <small>Total calories</small>

                    <div class="metric">
                        ${rnd(total.k)}
                        <span>kcal</span>
                    </div>
                </div>

                <div>
                    <small>
                        ${remaining >= 0
                            ? 'Remaining'
                            : 'Over budget'}
                    </small>

                    <div class="metric"
                        style="color:${
                            remaining >= 0
                                ? '#526b29'
                                : '#b45309'
                        }">

                        ${rnd(Math.abs(remaining))}
                        <span>kcal</span>

                    </div>
                </div>

            </div>

            <div class="bar">
                <i style="
                    width:${Math.min(100, total.k / budget * 100)}%;
                    background:${
                        remaining < 0
                            ? '#ad8642'
                            : '#76974a'
                    }
                "></i>
            </div>

            <div class="macro-grid">

                <div class="macro-card protein">
                    <small>Protein</small>
                    <strong>${nutrientValue('p')}</strong>
                </div>

                <div class="macro-card carbs">
                    <small>Carbohydrates</small>
                    <strong>${nutrientValue('c')}</strong>
                </div>

                <div class="macro-card fats">
                    <small>Fat</small>
                    <strong>${nutrientValue('f')}</strong>
                </div>

                <div class="macro-card fibre">
                    <small>Fibre</small>
                    <strong>${nutrientValue('fibre')}</strong>
                </div>

            </div>

            <small class="muted">
                Nutritional values are estimates.
                Partial totals exclude unavailable values.
            </small>

        </div>
    `;
}

/* ==============================
   SMART PORTION BALANCING
============================== */

let proposedMeal = null;

function balanceMeal() {
    if (!meal.length) return;

    const locked = meal.filter(x => x.lock);

    const adjustable = meal.filter(x => !x.lock);

    const lockedCalories = sum(locked).k;

    const adjustableCalories = sum(adjustable).k;

    if (lockedCalories > budget) {
        $('#suggestion').textContent =
            'Locked ingredients already exceed your budget.';

        return;
    }

    if (!adjustable.length || adjustableCalories <= 0) {
        $('#suggestion').textContent =
            'Unlock an ingredient to adjust its portion.';

        return;
    }

    if (sum(meal).k <= budget) {
        $('#suggestion').textContent =
            'Your meal is already within the budget.';

        return;
    }

    const available = budget - lockedCalories;

    const ratio = available / adjustableCalories;

    proposedMeal = meal.map(x => ({
        ...x,
        g: x.lock
            ? x.g
            : Math.floor(x.g * ratio)
    }));

    $('#suggestion').innerHTML = `
        <div class="notice">

            <strong>Suggested adjustments</strong>

            ${proposedMeal.map((x, i) => `
                <p>
                    ${esc(food(x.id).name)}:
                    ${meal[i].g}g → ${x.g}g
                </p>
            `).join('')}

            <p>
                New total:
                ${rnd(sum(proposedMeal).k)} kcal
            </p>

            <button onclick="applyBalance()">
                Apply changes
            </button>

            <button
                class="secondary"
                onclick="cancelBalance()">
                Cancel
            </button>

        </div>
    `;
}

function applyBalance() {
    if (!proposedMeal) return;

    meal = proposedMeal;

    proposedMeal = null;

    drawMeal();
}

function cancelBalance() {
    proposedMeal = null;

    $('#suggestion').innerHTML = '';
}

/* ==============================
   SAVE AND LOG MEALS
============================== */

function saveMeal() {
    if (!meal.length) return;

    const name =
        $('#mealname').value.trim() || 'Custom meal';

    state.meals.push({
        name,
        type: 'Saved',
        items: meal.map(x => [x.id, x.g]),
        method: 'Custom recipe created in CUT. Meal Builder.'
    });

    save();

    alert('Recipe saved.');
}

function logMeal() {
    if (!meal.length) return;

    const name =
        $('#mealname').value.trim() || 'Custom meal';

    state.logs.push({
        name,
        date: today(),
        ...sum(meal)
    });

    save();

    alert('Meal logged.');
}

function shopMeal() {
    meal.forEach(x => {
        const existing = state.shopping.find(
            s => s.id === x.id
        );

        if (existing) {
            existing.g += x.g;
        } else {
            state.shopping.push({
                id: x.id,
                g: x.g,
                done: false
            });
        }
    });

    save();

    alert('Added to shopping list.');
}

/* ==============================
   MEAL BUILDER EVENTS
============================== */

function bindBuilder() {
    drawFoods();
    drawMeal();

    $('#search').oninput = drawFoods;

    $('#budget').oninput = e => {
        const n = Number(e.target.value);

        if (n > 0 && n <= 5000) {
            budget = n;

            drawTotals();

            $('#suggestion').innerHTML = '';
        }
    };

    $('#drop').ondragover = e => {
        e.preventDefault();
    };

    $('#drop').ondrop = e => {
        e.preventDefault();

        addFood(
            e.dataTransfer.getData('text/plain')
        );
    };

    $('#custom').onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);

        state.foods.push({
            id: 'custom' + Date.now(),
            name: String(f.get('name')).trim(),
            k: Number(f.get('k')),
            p: f.get('p') === ''
                ? null
                : Number(f.get('p')),
            g: 100
        });

        save();

        e.target.reset();

        drawFoods();
    };

    $('#batch').onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);

        const dry = Number(f.get('dry'));
        const cooked = Number(f.get('cooked'));
        const k = Number(f.get('k'));
        const serving = Number(f.get('serving'));

        if (serving > cooked) {
            $('#batchout').textContent =
                'Serving exceeds total cooked batch.';

            return;
        }

        const calories =
            dry * k / 100 * serving / cooked;

        const dryEquivalent =
            dry * serving / cooked;

        $('#batchout').innerHTML = `
            <h3>${rnd(calories)} kcal</h3>
            <p>${rnd(dryEquivalent)}g dry equivalent</p>
        `;
    };
}

/* ==============================
   RECIPE LIBRARY
============================== */

function allRecipes() {
    return [...recipes, ...state.meals];
}

function recipePage() {
    return head(
        'Simple meals.',
        'Every recipe can be adjusted in the Meal Builder.'
    ) + `

        <div class="grid">

            <label>
                Meal type

                <select id="rtype">

                    <option>All</option>

                    ${[
                        'Breakfast',
                        'Lunch',
                        'Dinner',
                        'Snack',
                        'Pre-workout',
                        'Extras',
                        'Saved'
                    ].map(x => `
                        <option>${x}</option>
                    `).join('')}

                </select>
            </label>

            <label>
                Maximum calories

                <input
                    id="rmax"
                    type="number"
                    min="1"
                    placeholder="Any">
            </label>

            <label>
                <input
                    id="rkitchen"
                    type="checkbox">

                Only ingredients in my kitchen
            </label>

        </div>

        <div class="grid" id="recipes"></div>
    `;
}

function drawRecipes() {
    const type = $('#rtype').value;

    const max = Number($('#rmax').value) || Infinity;

    const only = $('#rkitchen').checked;

    $('#recipes').innerHTML = allRecipes()
        .map((r, i) => ({
            r,
            i,
            a: sum(itemsOf(r))
        }))
        .filter(({ r, a }) =>
            (type === 'All' || r.type === type) &&
            a.k <= max &&
            (
                !only ||
                r.items.every(([id]) =>
                    state.kitchen.includes(id)
                )
            )
        )
        .map(({ r, i, a }) => card(
            esc(r.name),
            `
                <div class="eyebrow">
                    ${esc(r.type)}
                </div>

                <p>
                    ${rnd(a.k)} kcal ·
                    ${rnd(a.p)}g protein
                    ${a.unknown ? '(partial)' : ''}
                </p>

                <p>${esc(r.method)}</p>

                <button onclick="openRecipe(${i})">
                    Edit in Meal Builder
                </button>
            `
        )).join('') || `
            <p>No matching recipes.</p>
        `;
}

function openRecipe(index) {
    const recipe = allRecipes()[index];

    if (!recipe) return;

    meal = itemsOf(recipe);

    budget = Math.max(
        1,
        Math.ceil(sum(meal).k / 50) * 50
    );

    location.hash = 'builder';
}

/* ==============================
   MY KITCHEN
============================== */

function kitchen() {
    return head(
        'My kitchen.',
        'Select ingredients you already have at home.'
    ) + `

        <div class="grid">

            ${foods().map(f => card(
                esc(f.name),
                `
                    <label>

                        <input
                            type="checkbox"
                            ${state.kitchen.includes(f.id)
                                ? 'checked'
                                : ''}
                            onchange="toggleKitchen(
                                '${f.id}',
                                this.checked
                            )">

                        In my kitchen

                    </label>
                `
            )).join('')}

        </div>

        ${link('recipes', 'Find recipes')}
    `;
}

function toggleKitchen(id, checked) {
    state.kitchen = checked

        ? [...new Set([...state.kitchen, id])]

        : state.kitchen.filter(x => x !== id);

    save();
}

/* ==============================
   SHOPPING LIST
============================== */

function shopping() {
    return head(
        'Shop smarter.',
        'Build an affordable shopping list from recipes and everyday staples.'
    ) + `

        <button onclick="addStaples()">
            Add basic staples
        </button>

        <div class="card" style="margin-top:18px">

            ${state.shopping.map((s, i) => `

                <div class="row">

                    <label>

                        <input
                            type="checkbox"
                            ${s.done ? 'checked' : ''}
                            onchange="
                                state.shopping[${i}].done=this.checked;
                                save();
                            ">

                        ${esc(food(s.id)?.name || 'Unknown food')}

                        — ${rnd(s.g)}g

                    </label>

                    <button
                        class="secondary"
                        onclick="
                            state.shopping.splice(${i},1);
                            save();
                            render();
                        ">

                        Remove

                    </button>

                </div>

            `).join('') || `
                <p>Your shopping list is empty.</p>
            `}

        </div>
    `;
}

function addStaples() {
    [
        'oats',
        'rice',
        'potato',
        'breast',
        'yogurt',
        'broccoli',
        'berries',
        'beans'
    ].forEach(id => {
        if (!state.shopping.some(s => s.id === id)) {
            state.shopping.push({
                id,
                g: food(id).g,
                done: false
            });
        }
    });

    save();

    render();
}

/* ==============================
   TRAINING
============================== */

function training() {
    return head(
        'Train your way.',
        'Every routine is available to both men and women.'
    ) + `

        <section class="card">

            <label>
                Training days per week

                <select id="days">
                    <option>2</option>
                    <option>3</option>
                    <option>4</option>
                </select>
            </label>

            <label>
                Equipment

                <select id="equipment">

                    <option value="gym">
                        Gym
                    </option>

                    <option value="home">
                        Home / bodyweight
                    </option>

                </select>
            </label>

            <label>
                Training focus

                <select id="focus">

                    <option>Balanced</option>

                    <option>Glutes and legs</option>

                    <option>Upper body</option>

                </select>
            </label>

            <button onclick="makeWorkout()">
                Show routine
            </button>

            <div id="routine">

                ${state.workouts.map((x, i) => `
                    <p>
                        <strong>Day ${i + 1}</strong>
                        — ${esc(x)}
                    </p>
                `).join('')}

            </div>

        </section>
    `;
}

function makeWorkout() {
    const days = Number($('#days').value);

    const home = $('#equipment').value === 'home';

    const focus = $('#focus').value;

    const upper = home

        ? 'Incline push-ups, backpack rows, light overhead press'

        : 'Chest press, cable row, lat pulldown, shoulder press';

    const lower = home

        ? 'Squats, glute bridges, split squats, calf raises'

        : 'Leg press, Romanian deadlift, hip thrust, calf raises';

    const routine = Array.from(
        { length: days },

        (_, i) => days === 4

            ? (i % 2 ? lower : upper)

            : upper + ', ' + lower
    );

    if (focus === 'Glutes and legs') {
        routine[0] += ', glute bridge';
    }

    if (focus === 'Upper body') {
        routine[0] += ', lateral raise';
    }

    $('#routine').innerHTML = routine.map((x, i) => `
        <div class="card" style="margin-top:12px">

            <h3>Day ${i + 1}</h3>

            <p>${esc(x)}</p>

        </div>
    `).join('') + `

        <p class="muted">

            Start with manageable sets of 8–12 repetitions.
            Rest between sessions and adjust according to
            your experience and recovery.

        </p>
    `;

    state.workouts = routine;

    save();
}

/* ==============================
   PERSONAL DASHBOARD
============================== */

function dashboard() {
    const p = state.profile;

    const plan = state.plan;

    const logs = state.logs.filter(
        l => l.date === today()
    );

    const calories = logs.reduce(
        (total, log) => total + log.k,
        0
    );

    const latestWeight = state.weights.length

        ? state.weights.at(-1).kg + ' kg'

        : p

            ? p.weight + ' kg'

            : '—';

    return head(
        'My Cut.',
        'Your information stays in this browser.'
    ) + `

        <div class="grid">

            ${card(
                'Selected plan',

                plan

                    ? `
                        <div class="metric">
                            ${plan.k} kcal
                        </div>

                        ${esc(plan.id)}

                        <a href="#calculator">
                            Edit plan ↗
                        </a>
                    `

                    : link('calculator', 'Calculate')
            )}

            ${card(
                'Today’s logged calories',

                `
                    <div class="metric">
                        ${rnd(calories)}
                    </div>

                    ${link('builder', 'Log a meal')}
                `
            )}

            ${card(
                'Latest weight',

                `
                    <div class="metric">
                        ${latestWeight}
                    </div>
                `
            )}

        </div>

        <section class="card">

            <h2>Weight history</h2>

            <form id="weightform" class="row">

                <label>
                    Weight (kg)

                    <input
                        name="kg"
                        type="number"
                        min="35"
                        max="350"
                        step=".1"
                        required>
                </label>

                <button>Record weight</button>

            </form>

            ${state.weights.slice(-14).map(w => `
                <p>
                    ${esc(w.date)} — ${w.kg} kg
                </p>
            `).join('')}

            <p class="muted">
                Compare weight trends over several weeks.
            </p>

            ${link('plateau', 'Plateau guide')}

        </section>

        <section class="card" style="margin-top:18px">

            <h2>Food diary</h2>

            ${logs.map(l => `

                <div class="row">

                    <p>
                        ${esc(l.name)} —
                        ${rnd(l.k)} kcal
                    </p>

                    <button
                        class="secondary"
                        onclick="
                            state.logs.splice(
                                ${state.logs.indexOf(l)},
                                1
                            );
                            save();
                            render();
                        ">

                        Remove

                    </button>

                </div>

            `).join('') || `
                <p>No meals logged today.</p>
            `}

        </section>

        ${plan && p ? projection(p, plan) : ''}
    `;
}

/* ==============================
   WEIGHT PROJECTION
============================== */

function projection(profile, plan) {
    let weight = profile.weight;

    const rows = [];

    for (let week = 1; week <= 12; week++) {

        const maintenance = calc({
            ...profile,
            weight
        }).t;

        const loss = Math.max(
            0,
            (maintenance - plan.k) * 7 / 7700
        );

        weight = Math.max(
            0,
            weight - loss
        );

        rows.push({
            week,
            weight: rnd(weight)
        });
    }

    return `

        <section class="card" style="margin-top:18px">

            <h2>Illustrative weight projection</h2>

            <p class="muted">
                Maintenance is recalculated each week.
                This does not predict an exact plateau
                or guarantee future weight loss.
            </p>

            ${rows.map(r => `
                <div class="row">

                    <strong>Week ${r.week}</strong>

                    <span>${r.weight} kg</span>

                </div>
            `).join('')}

        </section>
    `;
}

/* ==============================
   EDUCATIONAL GUIDES
============================== */

function guidePage(id) {
    const guide = guides.find(g => g[0] === id);

    if (guide) {

        return head(guide[1], guide[2]) + card(
            guide[1],

            `
                <p>${guide[3]}</p>

                ${id === 'extras'
                    ? link('recipes', 'Browse breakfast and snacks')
                    : ''}

                ${id === 'plateau'
                    ? link('dashboard', 'Review weight history')
                    : ''}

                ${id === 'volume'
                    ? link('builder', 'Build a meal')
                    : ''}

                ${id === 'basics'
                    ? link('calculator', 'Calculate your calories')
                    : ''}
            `
        );
    }

    return head(
        'Cutting guides.',
        'Short answers to practical questions.'
    ) + `

        <div class="grid">

            ${guides.map(g => card(
                g[1],
                `
                    <p>${g[2]}</p>

                    <a href="#${g[0]}">
                        Read more ↗
                    </a>
                `
            )).join('')}

        </div>
    `;
}

/* ==============================
   SETTINGS AND BACKUPS
============================== */

function settings() {
    return head(
        'Your data.',
        'No login. No server database. Your browser stores your information.'
    ) + `

        <div class="card row">

            <button onclick="exportData()">
                Export backup
            </button>

            <label>
                Import backup

                <input
                    id="import"
                    type="file"
                    accept="application/json">
            </label>

            <button
                class="secondary"
                onclick="
                    if(confirm('Delete all CUT. data on this browser?')) {
                        state=defaults();
                        save();
                        render();
                    }
                ">

                Reset data

            </button>

        </div>
    `;
}

function exportData() {
    const a = document.createElement('a');

    a.href = URL.createObjectURL(
        new Blob(
            [JSON.stringify(state, null, 2)],
            { type: 'application/json' }
        )
    );

    a.download = 'cut-backup.json';

    a.click();

    setTimeout(() => {
        URL.revokeObjectURL(a.href);
    }, 1000);
}

function validateBackup(s) {
    if (!s || typeof s !== 'object') {
        return false;
    }

    const arrays = [
        'foods',
        'meals',
        'logs',
        'weights',
        'kitchen',
        'shopping',
        'workouts'
    ];

    if (!Object.keys(defaults()).every(k => k in s)) {
        return false;
    }

    if (!arrays.every(k => Array.isArray(s[k]))) {
        return false;
    }

    if (!s.foods.every(f =>
        /^custom\d+$/.test(f.id) &&
        typeof f.name === 'string' &&
        Number.isFinite(f.k) &&
        f.k >= 0 &&
        f.k <= 1000 &&
        Number.isFinite(f.g) &&
        f.g >= 0 &&
        (
            f.p === null ||
            (
                Number.isFinite(f.p) &&
                f.p >= 0 &&
                f.p <= 100
            )
        )
    )) {
        return false;
    }

    if (s.profile) {

        if (
            !['age', 'height', 'weight', 'activity']
                .every(k =>
                    Number.isFinite(s.profile[k]) &&
                    s.profile[k] > 0
                )
        ) {
            return false;
        }

        if (
            s.profile.age < 18 ||
            !['male', 'female'].includes(s.profile.sex)
        ) {
            return false;
        }
    }

    if (!s.meals.every(r =>
        typeof r.name === 'string' &&
        typeof r.type === 'string' &&
        typeof r.method === 'string' &&
        Array.isArray(r.items) &&
        r.items.every(x =>
            Array.isArray(x) &&
            typeof x[0] === 'string' &&
            Number.isFinite(x[1]) &&
            x[1] >= 0
        )
    )) {
        return false;
    }

    if (!s.weights.every(w =>
        typeof w.date === 'string' &&
        Number.isFinite(w.kg) &&
        w.kg > 0
    )) {
        return false;
    }

    if (!s.logs.every(l =>
        typeof l.name === 'string' &&
        typeof l.date === 'string' &&
        Number.isFinite(l.k) &&
        l.k >= 0
    )) {
        return false;
    }

    if (!s.shopping.every(x =>
        typeof x.id === 'string' &&
        Number.isFinite(x.g) &&
        x.g >= 0
    )) {
        return false;
    }

    if (s.plan) {
        if (!s.profile) return false;

        const allowed = getPlans(s.profile).some(p =>
            p.allowed &&
            p.id === s.plan.id &&
            p.k === s.plan.k
        );

        if (!allowed) return false;
    }

    return true;
}

/* ==============================
   PAGE RENDERING AND TRANSITIONS
============================== */

let lastRenderedRoute;

function render() {

    clearInterval(timer);

    const route =
        location.hash.slice(1) || 'home';

    const pages = {
        home,
        calculator,
        builder,
        recipes: recipePage,
        kitchen,
        shopping,
        training,
        dashboard,
        settings
    };

    const app = $('#app');

    app.innerHTML = Object.hasOwn(pages, route)

        ? pages[route]()

        : guidePage(route);

    /* Smooth page entrance */

    if (lastRenderedRoute !== route) {

        app.classList.remove('cut-page-enter');

        void app.offsetWidth;

        app.classList.add('cut-page-enter');

        lastRenderedRoute = route;
    }

    /* Active navigation */

    document.querySelectorAll('nav a').forEach(a => {

        if (a.getAttribute('href') === '#' + route) {

            a.setAttribute('aria-current', 'page');

        } else {

            a.removeAttribute('aria-current');
        }
    });

    /* Homepage animation */

    if (route === 'home') {

        showTip();

        startTipTimer();
    }

    /* Calculator */

    if (route === 'calculator') {

        $('#calcform').onsubmit = e => {

            e.preventDefault();

            const f = new FormData(e.target);

            state.profile = {
                age: Number(f.get('age')),
                sex: f.get('sex'),
                height: Number(f.get('height')),
                weight: Number(f.get('weight')),
                activity: Number(f.get('activity')),
                eligible: f.has('eligible')
            };

            state.plan = null;

            save();

            showResults();
        };

        showResults();
    }

    /* Meal Builder */

    if (route === 'builder') {

        bindBuilder();
    }

    /* Recipe filters */

    if (route === 'recipes') {

        drawRecipes();

        ['rtype', 'rmax', 'rkitchen']
            .forEach(id => {

                $('#' + id).oninput = drawRecipes;
            });
    }

    /* Weight tracking */

    if (route === 'dashboard') {

        $('#weightform').onsubmit = e => {

            e.preventDefault();

            state.weights.push({
                date: today(),
                kg: Number(
                    new FormData(e.target).get('kg')
                )
            });

            save();

            render();
        };
    }

    /* Import backup */

    if (route === 'settings') {

        $('#import').onchange = async e => {

            try {

                const file = e.target.files[0];

                if (!file) return;

                const data = JSON.parse(
                    await file.text()
                );

                if (!validateBackup(data)) {
                    throw new Error('Invalid backup');
                }

                if (
                    confirm(
                        'Replace current local data with this backup?'
                    )
                ) {

                    state = data;

                    save();

                    render();
                }

            } catch {

                alert('Invalid backup.');
            }
        };
    }

    window.scrollTo(0, 0);
}

/* ==============================
   INITIALISE APPLICATION
============================== */

window.addEventListener('hashchange', render);

document.addEventListener('visibilitychange', () => {

    if (document.hidden) {

        clearInterval(timer);

    } else if (
        (location.hash.slice(1) || 'home') === 'home'
    ) {

        startTipTimer();
    }
});

render();