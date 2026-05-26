// --- XIMOBI STORE UI & ANIMATION CONTROLLER ---

// Application State
const state = {
    basePrice: 1099,
    color: 'aurora',
    storage: '256',
    storagePrice: 0,
    addons: {
        protection: false,
        charger: false
    },
    totalPrice: 1099
};

// Swatch configurations for live CSS variable injections
const SWATCH_CONFIGS = {
    aurora: {
        hex: '#00f0ff',
        glow: 'rgba(0, 240, 255, 0.35)',
        name: 'Aurora Cyan',
        heroModel: 'Horizon Pro'
    },
    gray: {
        hex: '#cbd5e1',
        glow: 'rgba(203, 213, 225, 0.35)',
        name: 'Titanium Gray',
        heroModel: 'Horizon Gray'
    },
    emerald: {
        hex: '#10b981',
        glow: 'rgba(16, 185, 129, 0.35)',
        name: 'Emerald Forest',
        heroModel: 'Horizon Forest'
    },
    obsidian: {
        hex: '#ff0055',
        glow: 'rgba(255, 0, 85, 0.35)',
        name: 'Matte Obsidian',
        heroModel: 'Horizon Dark'
    }
};

// Feature info hotspots details
const FEATURE_HOTSPOTS = {
    camera: {
        title: "Triple Pro Camera",
        desc: "50MP primary lens with liquid auto-stabilization and advanced night-capture core."
    },
    display: {
        title: "Super Retina OLED",
        desc: "6.7-inch bezel-less LTPO display with fluid 120Hz refresh rate and 2000 nits peak brightness."
    },
    battery: {
        title: "USB-C & HyperCharge",
        desc: "Universal USB-C high-speed connector supporting 100W wired fast charging and MagWireless tech."
    },
    chassis: {
        title: "Aerospace Titanium",
        desc: "Brushed titanium finish offering extremely high tensile strength and light weight."
    }
};

// Main DOM Event Handlers
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize GSAP ScrollTrigger Animations
    initAnimations();

    // 2. Setup Configuration Panels
    setupColorSelector();
    setupStorageSelector();
    setupFeatureHotspots();
    setupCartDrawerEvents();
    setupCanvasControls();
    
    // 3. Initialize default prices
    calculatePrice();
});

// Smooth Scroll helper function
function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
    }
}

// --- GSAP ANIMATION SYSTEMS ---
function initAnimations() {
    // Register ScrollTrigger Plugin
    gsap.registerPlugin(ScrollTrigger);

    // Smooth entry for Hero elements
    const heroTimeline = gsap.timeline();
    
    heroTimeline.from('nav', {
        y: -100,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
    });

    heroTimeline.from('.hero-tagline', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out'
    }, '-=0.2');

    heroTimeline.from('.hero-title', {
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
    }, '-=0.4');

    heroTimeline.from('.hero-desc', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out'
    }, '-=0.5');

    heroTimeline.from('.hero-cta', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out'
    }, '-=0.4');

    heroTimeline.from('.hero-phone-mockup', {
        scale: 0.85,
        opacity: 0,
        duration: 1.2,
        ease: 'power4.out'
    }, '-=0.8');

    // ScrollTrigger: Feature Specification Cards Fade-in
    gsap.from('.spec-card', {
        scrollTrigger: {
            trigger: '.specs-section',
            start: 'top 75%',
            toggleActions: 'play none none none'
        },
        y: 50,
        opacity: 0,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power2.out'
    });

    // ScrollTrigger: Specifications Table slide-up
    gsap.from('.compare-table-wrapper', {
        scrollTrigger: {
            trigger: '.compare-section',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out'
    });
}

// --- COLOR SELECTOR MECHANICS ---
function setupColorSelector() {
    const swatches = document.querySelectorAll('.swatch');
    const colorLabel = document.querySelector('.color-name');
    const heroTitleModel = document.getElementById('hero-model-title');

    swatches.forEach(swatch => {
        swatch.addEventListener('click', (e) => {
            // Remove active class
            swatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');

            const colorKey = swatch.getAttribute('data-color');
            state.color = colorKey;

            const config = SWATCH_CONFIGS[colorKey];
            if (config) {
                // Update Color Label under swatch
                colorLabel.textContent = config.name;
                
                // Update Hero Headline dynamic text
                if (heroTitleModel) {
                    heroTitleModel.textContent = config.heroModel;
                }

                // Inject dynamic CSS Accent styles for entire UI
                document.documentElement.style.setProperty('--accent-active', config.hex);
                document.documentElement.style.setProperty('--accent-active-glow', config.glow);

                // Call Three.js material color updating function
                if (typeof updateChassisColor === 'function') {
                    updateChassisColor(colorKey);
                }

                // Sync Cart drawer UI details
                const cartColorEl = document.getElementById('cart-item-color');
                if (cartColorEl) cartColorEl.textContent = config.name;

                showToast(`Swapped model to ${config.name}!`, 'fa-solid fa-paintbrush');
            }
        });
    });
}

// --- STORAGE SELECTION MECHANICS ---
function setupStorageSelector() {
    const buttons = document.querySelectorAll('.storage-btn');

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            state.storage = btn.getAttribute('data-storage');
            state.storagePrice = parseInt(btn.getAttribute('data-price')) || 0;

            // Sync Cart Text
            const cartStorageEl = document.getElementById('cart-item-storage');
            if (cartStorageEl) {
                cartStorageEl.textContent = state.storage === '1024' ? '1 TB' : `${state.storage} GB`;
            }

            calculatePrice();
            showToast(`Storage updated to ${state.storage === '1024' ? '1 TB' : `${state.storage}GB`}`, 'fa-solid fa-hard-drive');
        });
    });
}

// --- HOTSPOT FEATURE ZOOMS ---
function setupFeatureHotspots() {
    const triggers = document.querySelectorAll('.hotspot-trigger');
    const infoCard = document.getElementById('hotspot-info-card');
    const infoTitle = document.getElementById('hotspot-title');
    const infoDesc = document.getElementById('hotspot-desc');

    triggers.forEach(trigger => {
        trigger.addEventListener('click', () => {
            // Toggle highlight active class
            triggers.forEach(t => t.classList.remove('active'));
            trigger.classList.add('active');

            const targetKey = trigger.getAttribute('data-target');
            
            // Trigger camera fly-to in Three.js script
            if (typeof focusOnFeature === 'function') {
                focusOnFeature(targetKey);
            }

            // Populate Glassmorphism overlay Card Text
            const details = FEATURE_HOTSPOTS[targetKey];
            if (details && infoCard && infoTitle && infoDesc) {
                // Fade out card, then swap text and fade in
                infoCard.classList.remove('visible');
                
                setTimeout(() => {
                    infoTitle.textContent = details.title;
                    infoDesc.textContent = details.desc;
                    infoCard.classList.add('visible');
                }, 300);
            }
        });
    });
}

// --- THREE.JS VIEWPORT CONTROLS SYSTEM ---
function setupCanvasControls() {
    const autoRotateBtn = document.getElementById('btn-auto-rotate');
    const resetBtn = document.getElementById('btn-reset-view');

    if (autoRotateBtn) {
        autoRotateBtn.addEventListener('click', () => {
            if (typeof toggleAutoRotate === 'function') {
                toggleAutoRotate();
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            // Remove any highlighted focus triggers
            document.querySelectorAll('.hotspot-trigger').forEach(t => t.classList.remove('active'));
            
            // Fade out hotspots info card
            const infoCard = document.getElementById('hotspot-info-card');
            if (infoCard) infoCard.classList.remove('visible');

            // Reset viewer camera orientation
            if (typeof resetView === 'function') {
                resetView();
            }
            showToast("Camera perspective reset.", "fa-solid fa-arrows-to-eye");
        });
    }
}

// --- PRICE CALCULATOR ENGINE ---
function calculatePrice() {
    let total = state.basePrice + state.storagePrice;

    // Upgrades
    if (state.addons.protection) total += 99;
    if (state.addons.charger) total += 29;

    state.totalPrice = total;

    // Format money
    const formatted = `$${total.toLocaleString('en-US')}`;

    // Update display prices
    const configPriceEl = document.getElementById('live-config-price');
    if (configPriceEl) configPriceEl.textContent = formatted;

    const cartItemPriceEl = document.getElementById('cart-item-price');
    if (cartItemPriceEl) cartItemPriceEl.textContent = formatted;

    const cartTotalPriceEl = document.getElementById('cart-total-price');
    if (cartTotalPriceEl) cartTotalPriceEl.textContent = formatted;
}

// --- SHOPPING CART DRAWER SYSTEM ---
function setupCartDrawerEvents() {
    const drawer = document.getElementById('cart-drawer');
    const overlay = document.getElementById('cart-overlay');
    const openBtn = document.getElementById('open-cart-btn');
    const closeBtn = document.getElementById('close-cart-btn');
    const addToCartAction = document.getElementById('add-to-cart-action');
    const badge = document.getElementById('cart-badge-count');

    // Add-on switches
    const protectionCheckbox = document.getElementById('addon-protection');
    const chargerCheckbox = document.getElementById('addon-charger');

    // Functions
    const openDrawer = () => {
        drawer.classList.add('open');
        overlay.classList.add('show');
    };

    const closeDrawer = () => {
        drawer.classList.remove('open');
        overlay.classList.remove('show');
    };

    // Open/Close bindings
    if (openBtn) openBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (overlay) overlay.addEventListener('click', closeDrawer);

    if (addToCartAction) {
        addToCartAction.addEventListener('click', () => {
            if (badge) badge.textContent = "1";
            
            // Show Cart blocks and hide empty message
            document.getElementById('cart-item-block').style.display = 'flex';
            document.getElementById('cart-empty-text').style.display = 'none';

            openDrawer();
            showToast("Horizon Pro added to reservation!", "fa-solid fa-cart-shopping");
        });
    }

    // Checkboxes change listeners
    if (protectionCheckbox) {
        protectionCheckbox.addEventListener('change', (e) => {
            state.addons.protection = e.target.checked;
            calculatePrice();
            showToast(e.target.checked ? "Added Protection Care+" : "Removed Protection Care+", "fa-solid fa-shield-heart");
        });
    }

    if (chargerCheckbox) {
        chargerCheckbox.addEventListener('change', (e) => {
            state.addons.charger = e.target.checked;
            calculatePrice();
            showToast(e.target.checked ? "Added HyperCharger" : "Removed HyperCharger", "fa-solid fa-bolt-lightning");
        });
    }
}

// --- DEMO PRE-ORDER RESERVATION CHECKOUT ---
function handlePreorderCheckout() {
    const name = document.getElementById('shipping-name').value;
    const email = document.getElementById('shipping-email').value;
    const city = document.getElementById('shipping-city').value;

    if (!name || !email || !city) return;

    // Simulate database booking submission success
    showToast("Processing Reservation...", "fa-solid fa-circle-notch fa-spin");

    setTimeout(() => {
        // Clear Cart
        const badge = document.getElementById('cart-badge-count');
        if (badge) badge.textContent = "0";

        document.getElementById('cart-item-block').style.display = 'none';
        document.getElementById('cart-empty-text').style.display = 'block';

        // Clear Checkboxes and form inputs
        document.getElementById('addon-protection').checked = false;
        document.getElementById('addon-charger').checked = false;
        state.addons.protection = false;
        state.addons.charger = false;
        calculatePrice();

        document.getElementById('preorder-checkout-form').reset();

        // Close Drawer
        document.getElementById('cart-drawer').classList.remove('open');
        document.getElementById('cart-overlay').classList.remove('show');

        // Mega Success Notification Dialog!
        showToast("Reservation Confirmed! Welcome to XIMOBI Club.", "fa-solid fa-circle-check");
    }, 1500);
}

// --- PREMIUM TOAST NOTIFICATION ENGINE ---
function showToast(message, iconClass = 'fa-solid fa-circle-info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast glass';
    toast.innerHTML = `
        <i class="${iconClass} toast-icon"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Animate slide-in
    setTimeout(() => {
        toast.classList.add('show');
    }, 50);

    // Auto self-destruction timer
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 400); // Syncs with transition
    }, 3500);
}
