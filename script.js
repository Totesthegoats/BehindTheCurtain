// ===== Auto-updating Footer Copyright Year =====
document.addEventListener('DOMContentLoaded', () => {
    const yearEl = document.getElementById('copyright-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
});

// ===== Mobile Menu Toggle =====
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        mobileMenuBtn.classList.toggle('active');
    });
    navLinks.addEventListener('click', (event) => {
        if (!event.target.closest('a')) return;
        navLinks.classList.remove('active');
        mobileMenuBtn.classList.remove('active');
    });
}

// ===== Contact Form Handling =====
const contactForm = document.getElementById('contactForm');

if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        const actionUrl = contactForm.getAttribute('action');

        if (!actionUrl) {
            console.error('Contact form has no action URL configured — nothing was sent.');
            submitBtn.textContent = 'Not Configured';
            submitBtn.style.background = 'var(--color-error)';
            setTimeout(() => {
                submitBtn.textContent = originalText;
                submitBtn.style.background = '';
            }, 3000);
            return;
        }

        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;

        const formData = new FormData(contactForm);

        try {
            const response = await fetch(actionUrl, {
                method: contactForm.method || 'POST',
                body: formData,
                headers: { 'Accept': 'application/json' }
            });

            if (!response.ok) {
                throw new Error(`Form submission failed with status ${response.status}`);
            }

            // Show success message
            submitBtn.textContent = 'Message Sent!';
            submitBtn.style.background = 'var(--color-success)';

            // Reset form
            contactForm.reset();

        } catch (error) {
            console.error('Contact form submission failed:', error);
            submitBtn.textContent = 'Error - Try Again';
            submitBtn.style.background = 'var(--color-error)';
        } finally {
            setTimeout(() => {
                submitBtn.textContent = originalText;
                submitBtn.style.background = '';
                submitBtn.disabled = false;
            }, 3000);
        }
    });
}

// ===== Easter Egg - Konami Code =====
const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiIndex = 0;

document.addEventListener('keydown', (e) => {
    if (e.key === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
            // Bitcoin animation!
            const btc = document.createElement('div');
            btc.innerHTML = '₿';
            btc.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: 200px;
                color: #f7931a;
                z-index: 9999;
                animation: bitcoinPop 2s ease forwards;
            `;
            document.body.appendChild(btc);

            const popStyle = document.createElement('style');
            popStyle.textContent = `
                @keyframes bitcoinPop {
                    0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
                    50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
                }
            `;
            document.head.appendChild(popStyle);

            setTimeout(() => btc.remove(), 2000);
            konamiIndex = 0;
        }
    } else {
        konamiIndex = 0;
    }
});

// ===== Console Message =====
console.log('%c₿ Behind the Curtain', 'color: #f7931a; font-size: 24px; font-weight: bold;');
console.log('%cDon\'t trust, verify.', 'color: #a1a1aa; font-size: 14px;');
console.log('%c21 million. No more.', 'color: #f7931a; font-size: 12px;');
