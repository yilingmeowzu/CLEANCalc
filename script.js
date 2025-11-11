const prices = {
    wash: { nonMember: 100, member: 90, max: 9 },
    dry9: { nonMember: 35, member: 30, max: 9 },
    dry14: { nonMember: 60, member: 55, max: 14 },
    press: { nonMember: 150, member: 140 },
    wetclean: { nonMember: 400, member: 350 },
    shoeclean: { nonMember: 400, member: 350 },
    superwash: { nonMember: 40, member: 35 },
    dropoff: { nonMember: 60, member: 55 },
    pickup: { nonMember: 70, member: 65 },
    items: {
        'Surf Detergent (64ML)': { nonMember: 18, member: 15 },
        'Ariel Detergent (64ML)': { nonMember: 23, member: 20 },
        'Surf Fabric Conditioner (40ML)': { nonMember: 15, member: 12 },
        'Downy Fabric Conditioner (40ML)': { nonMember: 15, member: 12 },
        'Breeze (64ML)': { nonMember: 23, member: 20 },
        'Zonrox (30ML)': { nonMember: 12, member: 10 }
    }
};

let isMember = false;
let order = [];
let currentService = '';
let washWeight = 0;
let itemQuantities = {};

function showPage(pageId) {
    document.querySelectorAll('.container').forEach(el => el.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
    updateBadges();
}

function updateBadges() {
    const text = isMember ? 'Member Pricing Active' : 'Non-Member Pricing Active';
    document.querySelectorAll('.member-badge').forEach(b => b.textContent = text);
}

function selectMembership(member) {
    isMember = member;
    showPage('serviceSelection');
}

function selectService(service) {
    currentService = service;
    if (service === 'items') {
        itemQuantities = {};
        renderItems();
        showPage('itemsPage');
    } else {
        const titles = {
            wash: 'Wash Service (9KG max)',
            dry: 'Dry Service',
            press: 'Press (Iron) Service',
            wetclean: 'Wet Clean Service',
            shoeclean: 'Shoe Clean Service'
        };
        document.getElementById('serviceTitle').textContent = titles[service];
        document.getElementById('dryOptions').classList.toggle('hidden', service !== 'dry');
        document.getElementById('weightKg').value = '';
        showPage('weightInput');
    }
}

function addService() {
    const weight = parseFloat(document.getElementById('weightKg').value);
    if (!weight || weight <= 0) return alert('Please enter a valid weight');

    if (currentService === 'wash') {
        washWeight = weight;
        order.push({ service: 'wash', weight, isMember });
        showPage('additionalServicesWash');
    } else if (currentService === 'dry') {
        const time = parseInt(document.getElementById('dryTime').value) || 10;
        const size = weight <= 9 ? '9' : '14';
        const loads = Math.ceil(weight / (size === '9' ? 9 : 14));
        order.push({ service: 'dry', weight, time, size, loads, isMember });
        showPage('additionalServices');
    } else {
        order.push({ service: currentService, weight, isMember });
        showPage('additionalServices');
    }
}

function proceedToDry() {
    if (document.getElementById('superwash').checked) {
        order.push({ service: 'superwash', isMember });
    }
    currentService = 'dry';
    document.getElementById('serviceTitle').textContent = 'Dry Service (Required after Wash)';
    document.getElementById('dryOptions').classList.remove('hidden');
    document.getElementById('weightKg').value = washWeight;
    showPage('weightInput');
}

function renderItems() {
    const container = document.getElementById('itemsList');
    container.innerHTML = '';
    Object.keys(prices.items).forEach(item => {
        const price = isMember ? prices.items[item].member : prices.items[item].nonMember;
        const qty = itemQuantities[item] || 0;
        container.innerHTML += `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-name">${item}</div>
                    <div class="item-price">₱${price}</div>
                </div>
                <div class="quantity-control">
                    <button class="qty-btn" onclick="changeQty('${item}', -1)">-</button>
                    <div class="qty-display">${qty}</div>
                    <button class="qty-btn" onclick="changeQty('${item}', 1)">+</button>
                </div>
            </div>
        `;
    });
}

function changeQty(item, delta) {
    itemQuantities[item] = Math.max(0, (itemQuantities[item] || 0) + delta);
    renderItems();
}

function addItemsToOrder() {
    const hasItems = Object.values(itemQuantities).some(q => q > 0);
    if (!hasItems) return alert('Please select at least one item');

    Object.keys(itemQuantities).forEach(item => {
        if (itemQuantities[item] > 0) {
            order.push({ service: 'item', item, quantity: itemQuantities[item], isMember });
        }
    });
    showPage('postItemOptions');
}

function addAnotherService() {
    const additionalPage = document.getElementById('additionalServices');
    if (!additionalPage.classList.contains('hidden')) {
        const selected = document.querySelector('input[name="additionalChoice"]:checked');
        if (selected && selected.value !== 'none') {
            order.push({ service: selected.value, isMember });
        }
    }
    const postItemPage = document.getElementById('postItemOptions');
    if (!postItemPage.classList.contains('hidden')) {
        // No additional services to add from post-item page
    }
    showPage('serviceSelection');
}

function calculateTotal() {
    if (order.length === 0) return alert('Please add at least one service');

    const additionalPage = document.getElementById('additionalServices');
    if (!additionalPage.classList.contains('hidden')) {
        const selected = document.querySelector('input[name="additionalChoice"]:checked');
        if (selected && selected.value !== 'none') {
            order.push({ service: selected.value, isMember });
        }
    }

    let total = 0;
    let summary = '';

    order.forEach(item => {
        let cost = 0, desc = '';
        const p = isMember ? 'member' : 'nonMember';

        if (item.service === 'wash') {
            const loads = Math.ceil(item.weight / prices.wash.max);
            cost = prices.wash[p] * loads;
            desc = `Wash - ${item.weight}kg (${loads} load${loads > 1 ? 's' : ''})`;
        } else if (item.service === 'dry') {
            const priceSet = item.size === '9' ? prices.dry9 : prices.dry14;
            cost = priceSet[p] * (item.time / 10) * item.loads;
            desc = `Dry (${item.size}kg) - ${item.weight}kg (${item.loads} load${item.loads > 1 ? 's' : ''}), ${item.time}min`;
        } else if (item.service === 'press') {
            cost = prices.press[p] * item.weight;
            desc = `Press (Iron) - ${item.weight}kg`;
        } else if (item.service === 'item') {
            cost = prices.items[item.item][p] * item.quantity;
            desc = `${item.item} x${item.quantity}`;
        } else {
            cost = prices[item.service][p];
            desc = item.service.charAt(0).toUpperCase() + item.service.slice(1).replace(/([A-Z])/g, ' $1');
        }

        total += cost;
        summary += `<div class="total-item"><span>${desc}</span><span>₱${cost.toFixed(2)}</span></div>`;
    });

    summary += `<div class="total-final"><span>TOTAL</span><span>₱${total.toFixed(2)}</span></div>`;
    document.getElementById('orderSummary').innerHTML = summary;
    showPage('totalPage');
}

function startNewOrder() {
    order = [];
    itemQuantities = {};
    isMember = false;
    washWeight = 0;
    showPage('homepage');
}