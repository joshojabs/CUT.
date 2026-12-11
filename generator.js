'use strict';

/* ==========================================
   CUT. SMART MEAL GENERATOR — SERIES A
========================================== */

const mealGenerator = (() => {

    const groups = {
        protein: [
            'breast', 'chicken', 'turkey',
            'tuna', 'prawns', 'beef5', 'tofu'
        ],

        carbs: [
            'rice', 'spaghetti', 'potato',
            'sweetpotato', 'noodles'
        ],

        addons: [
            'onion', 'carrot', 'peppers',
            'mushrooms'
        ],

        sauces: [
            'gravy', 'stock', 'passata',
            'soysauce', 'ketchup'
        ]
    };

    const categories = {
        volume: 'High volume',
        protein: 'High protein',
        pre: 'Pre-workout',
        snack: 'Protein snack',
        breakfast: 'Quick breakfast',
        random: 'Surprise me'
    };

    let previousSignature = '';

    const random = (min, max, step = 5) => {
        return Math.round(
            (min + Math.random() * (max - min)) / step
        ) * step;
    };

    const pick = array => {
        return array[
            Math.floor(Math.random() * array.length)
        ];
    };

    function available(id, kitchenOnly) {
        return Boolean(food(id)) && (
            !kitchenOnly ||
            state.kitchen.includes(id)
        );
    }

    function availableGroup(ids, kitchenOnly) {
        return ids.filter(id =>
            available(id, kitchenOnly)
        );
    }

    function ingredient(id, grams) {
        return {
            id,
            g: grams,
            lock: false
        };
    }

    function signature(items) {
        return items.map(x =>
            `${x.id}:${x.g}`
        ).join('|');
    }

    function valid(items, calorieBudget) {

        if (!items.length) return false;

        const totals = sum(items);

        return (
            Number.isFinite(totals.k) &&
            totals.k > 0 &&
            totals.k <= calorieBudget
        );
    }

    /* ======================================
       PREPARED WEIGHT ESTIMATION
    ====================================== */

    const cookingFactors = {
        rice: 2.8,
        spaghetti: 2.3,
        noodles: 2.3,

        potato: 1,
        sweetpotato: 1,

        breast: .75,
        chicken: .8,
        turkey: .75,
        beef5: .75,
        prawns: .85,

        mixedveg: .95,
        onion: .85,
        carrot: .95,
        peppers: .85,
        mushrooms: .7
    };

    function preparedWeight(items) {

        return items.reduce((total, item) => {

            const factor =
                cookingFactors[item.id] ?? 1;

            return total + item.g * factor;

        }, 0);
    }

    function retainedWater(items) {

        const dryCarbs = [
            'rice',
            'spaghetti',
            'noodles'
        ];

        return items.reduce((total, item) => {

            if (!dryCarbs.includes(item.id)) {
                return total;
            }

            const factor =
                cookingFactors[item.id] ?? 1;

            return total +
                Math.max(0, item.g * (factor - 1));

        }, 0);
    }

    /* ======================================
       HIGH-VOLUME MEALS
    ====================================== */

    function highVolume(calorieBudget, kitchenOnly) {

        const proteins = availableGroup(
            groups.protein,
            kitchenOnly
        ).sort((a, b) => food(a).k - food(b).k);

        const carbs = availableGroup(
            groups.carbs,
            kitchenOnly
        );

        if (
            !proteins.length ||
            !carbs.length ||
            !available('mixedveg', kitchenOnly)
        ) {
            return null;
        }

        let best = null;

        for (let attempt = 0; attempt < 150; attempt++) {

            const leanOptions = proteins.slice(
                0,
                Math.min(5, proteins.length)
            );

            const protein = pick(leanOptions);
            const carb = pick(carbs);

            const potatoBased = [
                'potato',
                'sweetpotato'
            ].includes(carb);

            const items = [

                ingredient(
                    protein,
                    random(100, 150)
                ),

                ingredient(
                    carb,
                    potatoBased
                        ? random(150, 300)
                        : random(40, 75)
                ),

                ingredient(
                    'mixedveg',
                    random(150, 250)
                )
            ];

            const addons = availableGroup(
                groups.addons,
                kitchenOnly
            );

            if (addons.length && Math.random() > .3) {

                items.push(
                    ingredient(
                        pick(addons),
                        random(30, 80)
                    )
                );
            }

            if (!valid(items, calorieBudget)) {
                continue;
            }

            const weight = preparedWeight(items);

            if (weight < 700) continue;

            const totals = sum(items);

            const candidate = {
                category: 'volume',
                name:
                    `${food(protein).name} and ` +
                    `${food(carb).name} vegetable bowl`,
                items,
                totals,
                preparedWeight: weight,
                retainedWater: retainedWater(items)
            };

            if (
                !best ||
                weight > best.preparedWeight
            ) {
                best = candidate;
            }
        }

        return best;
    }

    /* ======================================
       HIGH-PROTEIN MEALS
    ====================================== */

    function highProtein(calorieBudget, kitchenOnly) {

        const proteins = availableGroup(
            groups.protein,
            kitchenOnly
        ).filter(id =>
            Number.isFinite(food(id).p)
        ).sort((a, b) =>

            food(b).p / food(b).k -
            food(a).p / food(a).k

        );

        const carbs = availableGroup(
            groups.carbs,
            kitchenOnly
        );

        if (!proteins.length || !carbs.length) {
            return null;
        }

        let best = null;

        for (let attempt = 0; attempt < 100; attempt++) {

            const protein = pick(
                proteins.slice(0, 5)
            );

            const carb = pick(carbs);

            const potatoBased = [
                'potato',
                'sweetpotato'
            ].includes(carb);

            const items = [

                ingredient(
                    protein,
                    random(150, 250)
                ),

                ingredient(
                    carb,
                    potatoBased
                        ? random(100, 200)
                        : random(30, 60)
                )
            ];

            if (available('mixedveg', kitchenOnly)) {

                items.push(
                    ingredient(
                        'mixedveg',
                        random(75, 150)
                    )
                );
            }

            if (!valid(items, calorieBudget)) {
                continue;
            }

            const totals = sum(items);

            if (totals.unknown) continue;

            if (!best || totals.p > best.totals.p) {

                best = {
                    category: 'protein',
                    name:
                        `${food(protein).name} ` +
                        `protein bowl`,
                    items,
                    totals,
                    preparedWeight: preparedWeight(items),
                    retainedWater: retainedWater(items)
                };
            }
        }

        return best;
    }

    /* ======================================
       COMPATIBLE MEAL TEMPLATES

       Format:
       [ingredient ID, minimum grams,
        maximum grams, increment]
    ====================================== */

    const templates = {

        pre: [

            {
                name: 'Banana and peanut butter rice cakes',
                items: [
                    ['banana', 80, 150, 10],
                    ['cake', 7, 21, 7],
                    ['pb', 5, 15, 5]
                ]
            },

            {
                name: 'Jam rice cakes and banana',
                items: [
                    ['cake', 7, 28, 7],
                    ['jam', 10, 25, 5],
                    ['banana', 80, 130, 10]
                ]
            },

            {
                name: 'Greek yoghurt and banana',
                items: [
                    ['yogurt', 100, 200, 25],
                    ['banana', 80, 150, 10]
                ]
            },

            {
                name: 'Coffee and jam rice cakes',
                items: [
                    ['coffee', 150, 250, 50],
                    ['cake', 7, 28, 7],
                    ['jam', 10, 25, 5]
                ]
            },

            {
                name: 'Banana energy oats',
                items: [
                    ['oats', 30, 60, 5],
                    ['milk', 100, 200, 25],
                    ['banana', 80, 120, 10]
                ]
            }

        ],

        snack: [

            {
                name: 'Protein shake',
                items: [
                    ['powder', 20, 35, 5],
                    ['milk', 150, 300, 25]
                ]
            },

            {
                name: 'Protein slop bowl',
                items: [
                    ['yogurt', 150, 250, 25],
                    ['powder', 15, 30, 5],
                    ['berries', 50, 150, 25]
                ]
            },

            {
                name: 'Greek yoghurt and peanut butter',
                items: [
                    ['yogurt', 150, 250, 25],
                    ['pb', 5, 15, 5]
                ]
            },

            {
                name: 'Cottage cheese rice cakes',
                items: [
                    ['cottage', 100, 200, 25],
                    ['cake', 14, 28, 7]
                ]
            },

            {
                name: 'Tuna and cucumber',
                items: [
                    ['tuna', 80, 150, 10],
                    ['cucumber', 100, 200, 25]
                ]
            }

        ],

        breakfast: [

            {
                name: 'Protein oats',
                items: [
                    ['oats', 30, 60, 5],
                    ['milk', 100, 250, 25],
                    ['powder', 15, 30, 5]
                ]
            },

            {
                name: 'Greek yoghurt breakfast bowl',
                items: [
                    ['yogurt', 150, 250, 25],
                    ['oats', 25, 50, 5],
                    ['banana', 50, 120, 10]
                ]
            },

            {
                name: 'Peanut butter and jam toast',
                items: [
                    ['bread', 40, 80, 20],
                    ['pb', 5, 20, 5],
                    ['jam', 10, 25, 5]
                ]
            },

            {
                name: 'Eggs on toast',
                items: [
                    ['egg', 50, 150, 50],
                    ['bread', 40, 80, 20]
                ]
            },

            {
                name: 'Breakfast protein shake',
                items: [
                    ['milk', 150, 250, 25],
                    ['banana', 80, 120, 10],
                    ['powder', 20, 30, 5],
                    ['oats', 20, 40, 5]
                ]
            },

            {
                name: 'Coffee and PB&J rice cakes',
                items: [
                    ['coffee', 150, 250, 50],
                    ['cake', 14, 28, 7],
                    ['pb', 5, 15, 5],
                    ['jam', 10, 20, 5]
                ]
            },

            {
                name: 'Sweet yoghurt oat bowl',
                items: [
                    ['yogurt', 150, 250, 25],
                    ['oats', 25, 50, 5],
                    ['jam', 5, 20, 5]
                ]
            }

        ]
    };

    /* ======================================
       TEMPLATE GENERATION
    ====================================== */

    function generateTemplate(
        category,
        calorieBudget,
        kitchenOnly
    ) {

        const options = (templates[category] || [])
            .filter(template =>

                template.items.every(([id]) =>
                    available(id, kitchenOnly)
                )
            );

        if (!options.length) return null;

        const candidates = [];

        for (let attempt = 0; attempt < 100; attempt++) {

            const template = pick(options);

            const items = template.items.map(
                ([id, min, max, step]) =>

                    ingredient(
                        id,
                        random(min, max, step)
                    )
            );

            if (!valid(items, calorieBudget)) {
                continue;
            }

            candidates.push({
                category,
                name: template.name,
                items,
                totals: sum(items),
                preparedWeight: preparedWeight(items),
                retainedWater: retainedWater(items)
            });
        }

        if (!candidates.length) return null;

        return pick(candidates);
    }

    /* ======================================
       OPTIONAL SAUCES
    ====================================== */

    function sauceSuggestions(result, kitchenOnly) {

        if (!['volume', 'protein'].includes(
            result.category
        )) {
            return [];
        }

        const carb = result.items.find(x =>
            groups.carbs.includes(x.id)
        )?.id;

        const compatibility = {
            rice: ['stock', 'soysauce'],
            spaghetti: ['passata'],
            noodles: ['soysauce', 'stock'],
            potato: ['gravy', 'ketchup'],
            sweetpotato: ['ketchup']
        };

        const suggestions =
            compatibility[carb] || [];

        return availableGroup(
            suggestions,
            kitchenOnly
        ).map(id => {

            const f = food(id);

            return {
                id,
                name: f.name,
                grams: f.g,
                calories: f.k * f.g / 100
            };
        });
    }

    /* ======================================
       PREPARATION INSTRUCTIONS
    ====================================== */

    function instructions(result) {

        if (['volume', 'protein'].includes(
            result.category
        )) {

            const steps = [];

            const carb = result.items.find(x =>
                groups.carbs.includes(x.id)
            );

            const protein = result.items.find(x =>
                groups.protein.includes(x.id)
            );

            if (carb) {

                steps.push(
                    `Weigh ${carb.g}g of ` +
                    `${food(carb.id).name} and cook ` +
                    `according to its packaging.`
                );
            }

            if (protein) {

                steps.push(
                    `Weigh ${protein.g}g of ` +
                    `${food(protein.id).name}. ` +
                    `Prepare and cook thoroughly ` +
                    `where required.`
                );
            }

            steps.push(
                'Prepare the vegetables and any ' +
                'additional ingredients.'
            );

            steps.push(
                'Combine the ingredients and season ' +
                'to taste.'
            );

            steps.push(
                'Add a suitable sauce if desired, ' +
                'counting its additional calories.'
            );

            return steps;
        }

        if (result.name.toLowerCase().includes('shake')) {

            return [
                'Measure all ingredients.',
                'Blend or shake until smooth.',
                'Serve immediately or refrigerate safely.'
            ];
        }

        if (result.name.toLowerCase().includes('oats')) {

            return [
                'Measure the oats and liquid.',
                'Cook the oats where required.',
                'Add the remaining ingredients and serve.'
            ];
        }

        if (result.name === 'Eggs on toast') {

            return [
                'Toast the bread.',
                'Cook the eggs thoroughly.',
                'Serve together.'
            ];
        }

        if (result.name.toLowerCase().includes('coffee')) {

            return [
                'Prepare the coffee.',
                'Measure the rice cakes and toppings.',
                'Assemble and serve.'
            ];
        }

        return [
            'Measure all ingredients.',
            'Combine or assemble the ingredients.',
            'Serve when ready.'
        ];
    }

    /* ======================================
       MAIN GENERATION ENGINE
    ====================================== */

    function generate(category, calorieBudget = null, kitchenOnly = false) {

        const automaticBudgets = {
            volume: 800,
            protein: 700,
            pre: 350,
            snack: 350,
            breakfast: 500
        };

        const modes = [
            'volume',
            'protein',
            'pre',
            'snack',
            'breakfast'
        ];

        for (let attempt = 0; attempt < 30; attempt++) {

            const selected = category === 'random'
                ? pick(modes)
                : category;

            const target = calorieBudget ??
                automaticBudgets[selected] ?? 600;

            if (!Number.isFinite(target) || target <= 0) {
                return null;
            }

            let result;

            if (selected === 'volume') {

                result = highVolume(target, kitchenOnly);

            } else if (selected === 'protein') {

                result = highProtein(target, kitchenOnly);

            } else {

                result = generateTemplate(
                    selected,
                    target,
                    kitchenOnly
                );
            }

            if (!result) continue;

            const currentSignature = signature(result.items);

            if (currentSignature === previousSignature) {
                continue;
            }

            previousSignature = currentSignature;

            result.sauces = sauceSuggestions(
                result,
                kitchenOnly
            );

            result.instructions = instructions(result);

            return result;
        }

        return null;

        const target = Number(calorieBudget);

        if (!Number.isFinite(target) || target <= 0) {
            return null;
        }

        let result = null;

        for (let attempt = 0; attempt < 10; attempt++) {

            const selected = category === 'random'

                ? pick([
                    'volume',
                    'protein',
                    'pre',
                    'snack',
                    'breakfast'
                ])

                : category;

            if (selected === 'volume') {

                result = highVolume(
                    target,
                    kitchenOnly
                );

            } else if (selected === 'protein') {

                result = highProtein(
                    target,
                    kitchenOnly
                );

            } else {

                result = generateTemplate(
                    selected,
                    target,
                    kitchenOnly
                );
            }

            if (!result) continue;

            const currentSignature =
                signature(result.items);

            if (currentSignature !== previousSignature) {

                previousSignature = currentSignature;

                result.sauces = sauceSuggestions(
                    result,
                    kitchenOnly
                );

                result.instructions = instructions(result);

                return result;
            }
        }

        return null;
    }

    return {
        generate,
        categories,
        preparedWeight,
        retainedWater
    };

})();