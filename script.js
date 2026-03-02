// ==========================================================================
// Core Application Logic - Tourism with Mechanism
// ==========================================================================

// Global state
const appState = {
    map: null,
    userLocation: null,
    userMarker: null,
    currentCategory: 'mechanic', // default category
    currentFilter: null, // used for specific issue filtering
    places: [],
    markers: []
};

// DOM Elements
const findBtn = document.getElementById('findMechanicBtn');
const mapOverlay = document.getElementById('mapOverlay');
const locationStatus = document.getElementById('locationStatus');
const pulseDot = document.querySelector('.pulse-dot');
const mechanicsList = document.getElementById('mechanicsList');
const mapSection = document.getElementById('map-section');
const globeOverlay = document.getElementById('globeOverlay');
const filterTabs = document.querySelectorAll('.filter-tab');
const currentCategoryTitle = document.getElementById('currentCategoryTitle');

// Category Configurations
const categoryConfig = {
    mechanic: {
        title: 'Mechanics',
        color: 'var(--accent-secondary)', // Orange
        icon: 'fa-wrench',
        names: ['Apex Auto Care', 'Velocity Motors', 'ProFix Garage', 'Quantum Mechanics', 'Elite Auto Rescue'],
        services: ['Engine Repair', 'Brakes', 'Diagnostics', 'AC Repair', 'Transmission']
    },
    tourism: {
        title: 'Tourism Places',
        color: 'var(--accent-primary)', // Green
        icon: 'fa-mountain-sun',
        names: ['Sunset Peak Viewpoint', 'Crystal Lake Valley', 'Historic Ruins Park', 'Emerald Forest Trail', 'Grand Canyon Overlook'],
        services: ['Photography', 'Hiking', 'Sightseeing', 'Guided Tours']
    },
    hotel: {
        title: 'Hotels',
        color: '#6366f1', // Indigo
        icon: 'fa-hotel',
        names: ['The Grand Horizon', 'Oasis Luxury Suites', 'Metro Central Hotel', 'Riverside Inn', 'Alpine Lodge'],
        services: ['Room Service', 'Pool', 'Spa', 'Restaurant', 'Free WiFi']
    },
    resthouse: {
        title: 'Rest Houses',
        color: '#8b5cf6', // Violet
        icon: 'fa-house-chimney',
        names: ['Valley Rest House', 'Forest Edge Retreat', 'Highway Rest Stop', 'Tranquil Pines', 'Sunset Rest Lodge'],
        services: ['Basic Amenities', 'Parking', 'Dining Area', 'Quiet Environment']
    },
    guesthouse: {
        title: 'Guest Houses',
        color: '#ec4899', // Pink
        icon: 'fa-bed',
        names: ['Cozy Corner Guest House', 'Travelers Haven', 'HomeAway Stays', 'The Welcoming Door', 'Sunrise Guest House'],
        services: ['Breakfast Included', 'Family Rooms', 'Kitchenette', 'Local Guides']
    },
    fuel: {
        title: 'Fuel Pumps',
        color: '#ef4444', // Red
        icon: 'fa-gas-pump',
        names: ['Global Energy Station', 'Prime Fuels', 'Highway Stop & Go', 'EcoPetrol', 'MaxPower Fillings'],
        services: ['Petrol', 'Diesel', 'EV Charging', 'Convenience Store', 'Air/Water']
    },
    tyre: {
        title: 'Tyre Shops',
        color: '#f59e0b', // Amber
        icon: 'fa-car-side',
        names: ['GripMaster Tyres', 'RollSafe Shop', 'Highway Puncture Repair', 'TreadWorks', 'Quick Wheel Fix'],
        services: ['Puncture Repair', 'Tyre Replacement', 'Wheel Balancing', 'Alignment', 'Air Pressure']
    },
    food: {
        title: 'Food Delivery on Spot',
        color: '#f43f5e', // Rose
        icon: 'fa-burger',
        names: ['Highway Bites', 'Quick Cravings Delivery', 'Route 66 Meals', 'On-Spot Feasts', 'Travelers Kitchen'],
        services: ['Burgers', 'Pizza', 'Hot Meals', 'Cold Drinks', 'Fast Delivery']
    }
};

// Mock Data Generator
function generateMockData(category, lat, lng, count = 10) {
    const places = [];
    const config = categoryConfig[category];

    for (let i = 0; i < count; i++) {
        const r = 0.2; // roughly 20km radius in degrees
        const u = Math.random();
        const v = Math.random();
        const w = r * Math.sqrt(u);
        const t = 2 * Math.PI * v;
        const x = w * Math.cos(t);
        const y = w * Math.sin(t) / Math.cos(lat * Math.PI / 180);

        const placeLat = lat + x;
        const placeLng = lng + y;

        const distance = calculateDistanceHeading(lat, lng, placeLat, placeLng);

        const numServices = Math.floor(Math.random() * 3) + 2;
        const shuffled = [...config.services].sort(() => 0.5 - Math.random());
        let selectedServices = shuffled.slice(0, numServices);

        // Inject specific "Need Fuel" or "Engine Problem" tags if generating those categories
        if (appState.currentFilter === 'engine' && category === 'mechanic' && !selectedServices.includes('Engine Repair')) {
            selectedServices.push('Engine Repair');
        }
        if (appState.currentFilter === 'tyre' && category === 'tyre' && !selectedServices.includes('Puncture Repair')) {
            selectedServices.push('Puncture Repair');
        }

        places.push({
            id: `place_${category}_${i}`,
            category: category,
            name: config.names[Math.floor(Math.random() * config.names.length)] + ` ${i + 1}`,
            lat: placeLat,
            lng: placeLng,
            distance: distance, // km
            rating: (Math.random() * (5 - 3.5) + 3.5).toFixed(1),
            reviews: Math.floor(Math.random() * 500) + 10,
            verified: Math.random() > 0.3,
            services: selectedServices
        });
    }

    return places.sort((a, b) => a.distance - b.distance);
}

function calculateDistanceHeading(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function deg2rad(deg) { return deg * (Math.PI / 180); }

// ==========================================================================
// Map Initialization & Updates
// ==========================================================================

function initMap() {
    appState.map = L.map('map', { zoomControl: false }).setView([20, 0], 2);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(appState.map);

    L.control.zoom({ position: 'bottomright' }).addTo(appState.map);
}

const userIcon = L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: var(--accent-primary); width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px var(--accent-primary);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11]
});

const getPlaceIcon = (category, active = false) => {
    const config = categoryConfig[category];
    const color = active ? '#ffffff' : config.color;
    const bgColor = active ? config.color : 'rgba(30, 41, 59, 0.9)';
    const shadowColor = active ? config.color : 'transparent';
    const borderColor = config.color;

    return L.divIcon({
        className: 'custom-div-icon',
        html: `
            <div style="
                background-color: ${bgColor}; 
                width: 32px; height: 32px; 
                border-radius: 50%; 
                border: 2px solid ${borderColor}; 
                display: flex; align-items: center; justify-content: center;
                box-shadow: 0 0 15px ${shadowColor};
                color: ${color}; font-size: 14px;
                transition: all 0.3s ease;
            ">
                <i class="fa-solid ${config.icon}"></i>
            </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -18]
    });
};

function updateUserLocationOnMap(lat, lng) {
    if (appState.userMarker) {
        appState.userMarker.setLatLng([lat, lng]);
    } else {
        appState.userMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 })
            .addTo(appState.map)
            .bindPopup('<b>You are here</b>')
            .openPopup();
    }
    appState.map.flyTo([lat, lng], 12, { duration: 1.5 });
}

function renderPlacesOnMap() {
    appState.markers.forEach(marker => appState.map.removeLayer(marker));
    appState.markers = [];

    appState.places.forEach(place => {
        const marker = L.marker([place.lat, place.lng], { icon: getPlaceIcon(place.category, false) })
            .addTo(appState.map);

        const popupContent = `
            <div class="mechanic-popup">
                <h3 style="color:${categoryConfig[place.category].color}">${place.name}</h3>
                <p><i class="fa-solid fa-star" style="color:#fbbf24"></i> ${place.rating} (${place.reviews})</p>
                <p>${place.distance.toFixed(1)} km away</p>
                <button class="btn btn-primary btn-sm" style="margin-top: 0.5rem;" onclick="connectPlace('${place.id}')">View Details</button>
            </div>
        `;

        marker.bindPopup(popupContent);
        marker.on('click', () => highlightPlace(place.id));
        appState.markers.push({ id: place.id, category: place.category, layer: marker });
    });
}

// ==========================================================================
// UI Rendering & Interactions
// ==========================================================================

function renderPlacesList() {
    if (appState.places.length === 0) {
        mechanicsList.innerHTML = `
            <div class="list-placeholder">
                <i class="fa-solid fa-magnifying-glass-location"></i>
                <p>No ${categoryConfig[appState.currentCategory].title.toLowerCase()} found nearby.</p>
            </div>
        `;
        return;
    }

    mechanicsList.innerHTML = '';

    appState.places.forEach((place, index) => {
        const servicesHtml = place.services.map(s => `<span class="service-tag">${s}</span>`).join('');
        const verifiedHtml = place.verified ? `<i class="fa-solid fa-circle-check verified-badge" title="Verified"></i>` : '';
        const color = categoryConfig[place.category].color;

        const card = document.createElement('div');
        card.className = 'mechanic-card';
        card.id = `card-${place.id}`;
        card.style.animationDelay = `${index * 0.05}s`;

        // Dynamic styling based on category
        card.style.setProperty('--accent-primary', color);

        card.innerHTML = `
            <div class="mc-header">
                <div class="mc-name">
                    <i class="fa-solid ${categoryConfig[place.category].icon}" style="color:${color}; font-size: 0.9em;"></i>
                    ${place.name} ${verifiedHtml}
                </div>
                <div class="mc-distance" style="color:${color}">${place.distance.toFixed(1)} km</div>
            </div>
            <div class="mc-rating">
                <i class="fa-solid fa-star"></i> ${place.rating} <span>(${place.reviews} reviews)</span>
            </div>
            <div class="mc-services">
                ${servicesHtml}
            </div>
            <div class="mc-actions">
                <button class="btn btn-outline" onclick="event.stopPropagation(); window.open('tel:+1234567890');"><i class="fa-solid fa-phone"></i> Call</button>
                <button class="btn" style="background-color:${color}; color:#fff;" onclick="event.stopPropagation(); connectPlace('${place.id}')"><i class="fa-solid fa-location-arrow"></i> Navigate</button>
            </div>
        `;

        card.addEventListener('click', () => {
            highlightPlace(place.id);
            appState.map.flyTo([place.lat, place.lng], 15, { duration: 1 });
            const markerObj = appState.markers.find(m => m.id === place.id);
            if (markerObj) markerObj.layer.openPopup();
        });

        mechanicsList.appendChild(card);
    });
}

function highlightPlace(id) {
    document.querySelectorAll('.mechanic-card').forEach(c => c.classList.remove('active'));
    appState.markers.forEach(m => m.layer.setIcon(getPlaceIcon(m.category, false)));

    const card = document.getElementById(`card-${id}`);
    if (card) {
        card.classList.add('active');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    const markerObj = appState.markers.find(m => m.id === id);
    if (markerObj) {
        markerObj.layer.setIcon(getPlaceIcon(markerObj.category, true));
    }
}

window.connectPlace = function (id) {
    alert(`Action initiated for ID: ${id}. In a real app this would start navigation or open booking details.`);
}

// ==========================================================================
// Filtering and Searching
// ==========================================================================

function changeCategory(category) {
    appState.currentCategory = category;
    appState.currentFilter = null; // reset specific issue filter

    // Update UI title and tabs
    filterTabs.forEach(tab => {
        if (tab.dataset.filter === category) tab.classList.add('active');
        else tab.classList.remove('active');
    });

    currentCategoryTitle.textContent = categoryConfig[category].title;
    currentCategoryTitle.style.color = categoryConfig[category].color;

    // If we already have a location, fetch new data for this category
    if (appState.userLocation) {
        fetchAndRenderData();
    }
}

// Called from Hero section quick tabs
window.highlightFilter = function (category, filterValue = null) {
    changeCategory(category);
    if (filterValue) {
        appState.currentFilter = filterValue;
    }
    locateUserAndFindData();
}

function fetchAndRenderData() {
    mapOverlay.classList.add('active');
    locationStatus.textContent = `Searching for ${categoryConfig[appState.currentCategory].title}...`;
    pulseDot.classList.remove('success');

    setTimeout(() => {
        appState.places = generateMockData(appState.currentCategory, appState.userLocation.lat, appState.userLocation.lng, 12);

        renderPlacesOnMap();
        renderPlacesList();

        mapOverlay.classList.remove('active');
        locationStatus.textContent = `${appState.places.length} ${categoryConfig[appState.currentCategory].title} found nearby`;
        pulseDot.classList.add('success');
    }, 800);
}

function locateUserAndFindData() {
    mapSection.scrollIntoView({ behavior: 'smooth' });
    globeOverlay.classList.add('hidden'); // Hide the beautiful globe
    mapOverlay.classList.add('active');
    locationStatus.textContent = 'Acquiring GPS signal...';
    pulseDot.classList.remove('success');

    // Only ask for GPS if we don't have it yet to save time during demo
    if (appState.userLocation) {
        fetchAndRenderData();
        return;
    }

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => { handleLocationSuccess(position.coords.latitude, position.coords.longitude); },
            (error) => { handleLocationSuccess(51.5074, -0.1278); },
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
    } else {
        handleLocationSuccess(51.5074, -0.1278);
    }
}

function handleLocationSuccess(lat, lng) {
    appState.userLocation = { lat, lng };
    updateUserLocationOnMap(lat, lng);
    fetchAndRenderData();
}

// ==========================================================================
// Initialization
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    initMap();

    // Event Listeners for Filter Tabs in Navbar
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            changeCategory(tab.dataset.filter);
        });
    });

    findBtn.addEventListener('click', locateUserAndFindData);

    // Smooth scroll with offset for fixed navbar when clicking anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                const navbarHeight = document.querySelector('.navbar').offsetHeight;
                const top = target.getBoundingClientRect().top + window.scrollY - navbarHeight - 20;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        });
    });
});

// ==========================================================================
// FAQ Accordion Toggle
// ==========================================================================

window.toggleFaq = function (btn) {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');

    // Close all open items
    document.querySelectorAll('.faq-item.open').forEach(openItem => {
        openItem.classList.remove('open');
    });

    // If this item was not already open, open it
    if (!isOpen) {
        item.classList.add('open');
    }
};

