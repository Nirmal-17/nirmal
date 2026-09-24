const header = document.getElementById("site-header");
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");
const scrollProgress = document.getElementById("scroll-progress");
const roleRotator = document.getElementById("role-rotator");
const yearEl = document.getElementById("year");

if (yearEl) yearEl.textContent = new Date().getFullYear();

function bindProfileImage(imgId, fallbackSelector) {
    const img = document.getElementById(imgId);
    if (!img) return;

    const showFallback = () => {
        img.classList.add("hidden");
        const shell = img.closest(fallbackSelector);
        if (shell) shell.classList.add("is-fallback");
    };

    img.addEventListener("error", showFallback);

    if (img.complete && img.naturalWidth === 0) {
        showFallback();
    }
}

bindProfileImage("profile-img", ".photo-shell");
bindProfileImage("about-photo", ".about-photo-card");

function closeMenu() {
    navLinks.classList.remove("open");
    menuToggle.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    document.body.style.overflow = "";
}

menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuToggle.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
});

navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeMenu();
});

function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 10);

    const docH = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress.style.width = docH > 0 ? `${(y / docH) * 100}%` : "0%";
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const sections = document.querySelectorAll("main section[id]");
const navItems = document.querySelectorAll(".nav-link");

const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navItems.forEach(item => {
            item.classList.toggle("active", item.getAttribute("href") === `#${id}`);
        });
    });
}, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });

sections.forEach(section => sectionObserver.observe(section));

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("show");
        observer.unobserve(entry.target);
    });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });

document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

function animateCount(el) {
    const target = Number(el.dataset.count) || 0;
    const duration = 1600;
    const start = performance.now();

    function tick(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        observer.unobserve(entry.target);
    });
}, { threshold: 0.5 });

document.querySelectorAll("[data-count]").forEach(el => counterObserver.observe(el));

const skillObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const bar = entry.target;
        const level = bar.dataset.level || 0;
        const fill = bar.querySelector(".skill-fill");
        const pct = bar.querySelector(".skill-pct");
        fill.style.width = `${level}%`;

        const start = performance.now();
        const duration = 1400;

        function tick(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            pct.textContent = `${Math.round(level * eased)}%`;
            if (p < 1) requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
        observer.unobserve(bar);
    });
}, { threshold: 0.4 });

document.querySelectorAll(".skill-bar").forEach(bar => skillObserver.observe(bar));

const roles = [
    "Web Developer",
    "Full-Stack Builder",
    "BSc CSIT Student",
    "React Enthusiast",
    "React Native Builder"
];
let roleIndex = 0;

function rotateRole() {
    roleIndex = (roleIndex + 1) % roles.length;
    roleRotator.style.opacity = "0";
    roleRotator.style.transition = "opacity 0.25s";
    setTimeout(() => {
        roleRotator.textContent = roles[roleIndex];
        roleRotator.style.opacity = "1";
    }, 250);
}

if (roleRotator) setInterval(rotateRole, 2600);

const copyBtn = document.getElementById("copy-email");
const copyHint = document.getElementById("copy-hint");

if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
        const email = copyBtn.dataset.email;
        try {
            await navigator.clipboard.writeText(email);
            copyHint.textContent = "Copied to clipboard!";
        } catch {
            const range = document.createRange();
            range.selectNodeContents(copyBtn);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
            copyHint.textContent = "Selected — press Ctrl+C";
        }
        copyHint.classList.add("show");
        setTimeout(() => copyHint.classList.remove("show"), 2200);
    });
}

const form = document.getElementById("contact-form");
const formMessage = document.getElementById("form-message");
const formSubmit = document.getElementById("form-submit");

function setMessage(text, type) {
    formMessage.textContent = text;
    formMessage.className = `form-message ${type || ""}`;
}

function markInvalid(input, invalid) {
    input.classList.toggle("invalid", invalid);
}

form.addEventListener("submit", async e => {
    e.preventDefault();

    const name = form.name;
    const email = form.email;
    const message = form.message;

    const nameOk = name.value.trim().length >= 2;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    const messageOk = message.value.trim().length >= 10;

    markInvalid(name, !nameOk);
    markInvalid(email, !emailOk);
    markInvalid(message, !messageOk);

    if (!nameOk || !emailOk || !messageOk) {
        setMessage("Please fill all fields correctly (message min 10 chars).", "error");
        return;
    }

    formSubmit.disabled = true;
    formSubmit.textContent = "Sending...";
    setMessage("", "");

    try {
        const res = await fetch("/api/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: name.value.trim(),
                email: email.value.trim(),
                message: message.value.trim()
            })
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.ok) {
            setMessage("Message sent successfully! I'll get back to you soon.", "success");
            form.reset();
        } else {
            setMessage(data.error || "Something went wrong. Please try again.", "error");
        }
    } catch {
        setMessage("Server unreachable. Start it with: npm start", "error");
    } finally {
        formSubmit.disabled = false;
        formSubmit.textContent = "Send Message";
    }
});

form.querySelectorAll("input, textarea").forEach(el => {
    el.addEventListener("input", () => markInvalid(el, false));
});
