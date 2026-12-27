// ================= MOBILE HAMBURGER MENU =================

const menuToggle = document.getElementById('menu-toggle');
const navLinksMenu = document.getElementById('nav-links');

function setMenuOpen(open) {
  navLinksMenu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
}

if (menuToggle && navLinksMenu) {

  menuToggle.addEventListener('click', () => {
    setMenuOpen(!navLinksMenu.classList.contains('open'));
  });

  navLinksMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

}


// ================= REVEAL ON SCROLL =================

const reveals =
  document.querySelectorAll('.reveal');

function revealSections() {

  const windowHeight =
    window.innerHeight;

  reveals.forEach((element) => {

    const elementTop =
      element.getBoundingClientRect().top;

    const revealPoint = 120;

    if (
      elementTop <
      windowHeight - revealPoint
    ) {

      element.classList.add('active');

    }

  });

}

window.addEventListener(
  'scroll',
  revealSections
);

revealSections();


// ================= HEADER BORDER ON SCROLL =================

const siteHeader =
  document.querySelector('.site-header');

window.addEventListener('scroll', () => {

  if (!siteHeader) return;

  siteHeader.classList.toggle('scrolled', window.scrollY > 20);

});


// ================= ACTIVE NAV LINK =================

const sections =
  document.querySelectorAll('section');

const navLinks =
  document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {

  let current = '';

  sections.forEach((section) => {

    const sectionTop =
      section.offsetTop;

    if (scrollY >= sectionTop - 200) {

      current =
        section.getAttribute('id');

    }

  });

  navLinks.forEach((link) => {

    link.classList.remove(
      'active-link'
    );

    if (
      link.getAttribute('href')
      === `#${current}`
    ) {

      link.classList.add(
        'active-link'
      );

    }

  });

});


// ================= COUNT-UP NUMBERS =================
// Each "So far" number counts up from 0 every time it scrolls into view.

const countEls = document.querySelectorAll('.count');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function runCount(el) {

  const target = +el.dataset.target;
  const suffix = el.dataset.suffix || '';
  const duration = 1400;
  const start = performance.now();

  cancelAnimationFrame(el._raf);

  const tick = (now) => {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased) + suffix;
    if (t < 1) el._raf = requestAnimationFrame(tick);
  };

  el._raf = requestAnimationFrame(tick);

}

if (countEls.length && 'IntersectionObserver' in window && !reduceMotion) {

  const countObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;
      if (entry.isIntersecting) {
        runCount(el);
      } else {
        cancelAnimationFrame(el._raf);
        el.textContent = '0' + (el.dataset.suffix || '');
      }
    });
  }, { threshold: 0.5 });

  countEls.forEach((el) => {
    el.textContent = '0' + (el.dataset.suffix || '');
    countObserver.observe(el);
  });

}


// ================= FOOTER YEAR =================

const yearEl = document.getElementById('year');

if (yearEl) yearEl.textContent = new Date().getFullYear();


// ================= IMAGE LIGHTBOX =================

const galleryImages =
  document.querySelectorAll(
    '.gallery-grid img'
  );

galleryImages.forEach((image) => {

  image.addEventListener(
    'click',
    () => {

      const popup =
        document.createElement('div');

      popup.classList.add('popup');

      const photo = document.createElement('img');
      photo.src = image.src;
      popup.appendChild(photo);

      document.body.appendChild(
        popup
      );

      popup.addEventListener(
        'click',
        () => {

          popup.remove();

        });

    });

});


// ================= LOAD TESTIMONIALS =================

async function loadTestimonials() {

  const { data, error } =
    await supabaseClient
      .from('testimonials')
      .select('*')
      .order(
        'created_at',
        { ascending: false }
      );

  const container =
    document.getElementById(
      'testimonials-container'
    );

  if (!container) return;

  if (error) {

    console.error(error);

    container.innerHTML = `
      <p style="color:#999;grid-column:1/-1;text-align:center;padding:40px 0;">
        Could not load testimonials right now.
      </p>`;

    return;

  }

  container.style.opacity = '0';
  container.style.transition = 'opacity 0.3s ease';

  setTimeout(() => {

    container.innerHTML = '';

    data.forEach((item) => {

      container.innerHTML += `

        <div class="testimonial-card reveal active">

          <p>${escapeHtmlText(item.message)}</p>

          <div class="person">

            <img
              loading="lazy"
              decoding="async"
              width="44" height="44"
              src="${escapeHtmlText(item.image_url)}"
              alt="${escapeHtmlText(item.name)}">

            <div>
              <h4>${escapeHtmlText(item.name)}</h4>
              <span>${escapeHtmlText(item.role)}</span>
            </div>

          </div>

        </div>

      `;

    });

    container.style.opacity = '1';

  }, 300);

}

loadTestimonials();


// ================= LOAD BLOGS =================
// FIX: removed all inline styles that were fighting the CSS.
// Image is now on top, content below — matches the new card layout.

function escapeHtmlText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

async function loadBlogs() {

  const { data, error } =
    await supabaseClient
      .from('blogs')
      .select('*')
      .order(
        'created_at',
        { ascending: false }
      );

  const container =
    document.getElementById(
      'blog-container'
    );

  if (!container) return;

  if (error) {

    console.error(error);

    container.innerHTML = `
      <p style="color:#999;grid-column:1/-1;text-align:center;padding:40px 0;">
        Could not load blog posts right now.
      </p>`;

    return;

  }

  container.style.opacity = '0';
  container.style.transition = 'opacity 0.3s ease';

  setTimeout(() => {

    container.innerHTML = '';

    // Everything from the database is escaped,
    // and the full post is passed to the modal by index, not inline in HTML.
    window.__blogPosts = data;

    container.innerHTML = data.map((blog, i) => {
      const byline = `By ${escapeHtmlText(blog.author)}`;
      return `
        <div class="blog-card">
          <img loading="lazy" decoding="async"
            src="${escapeHtmlText(blog.image_url)}" alt="${escapeHtmlText(blog.title)}">
          <div class="blog-content">
            <h3>${escapeHtmlText((blog.title || '').substring(0, 55))}</h3>
            <p>${escapeHtmlText((blog.content || '').substring(0, 110).trim())}…</p>
            <div class="blog-author">${byline}</div>
            <button class="read-more-btn" data-action="open-blog" data-index="${i}">
              Read the story
            </button>
          </div>
        </div>`;
    }).join('');

    container.style.opacity = '1';

  }, 300);

}

loadBlogs();

// ================= LOAD PUBLIC GALLERY =================


async function loadPublicGallery() {

  const galleryTrack = document.getElementById('gallery-track');
  if (!galleryTrack) return;

  const { data, error } = await supabaseClient
    .from('gallery')
    .select('image_url, title')
    .order('created_at', { ascending: false });

  if (error || !data || !data.length) {
    if (error) console.error(error);
    galleryTrack.closest('.gallery').style.display = data && !data.length ? 'none' : '';
    return;
  }

  const slide = (item) => `
      <div class="gallery-slide">
        <img decoding="async" src="${escapeHtmlText(item.image_url)}" alt="${escapeHtmlText(item.title)}">
      </div>`;

  // Repeat the photos until one set is wider than the screen, then double it,
  // so the loop never shows a gap however few photos there are.
  const setWidth = data.length * 250;
  const repeats = Math.max(1, Math.ceil((window.innerWidth + 200) / setWidth));
  const oneSet = Array.from({ length: repeats }, () => data.map(slide).join('')).join('');

  galleryTrack.innerHTML = oneSet + oneSet;

  // ~4 seconds per photo keeps the pace the same whatever the count
  galleryTrack.style.animationDuration = `${data.length * repeats * 4}s`;
  galleryTrack.classList.add('is-ready');

}

// Only fetch the gallery when it is about to scroll into view.
(function deferGallery() {
  const section = document.getElementById('gallery');
  if (!section || !('IntersectionObserver' in window)) { loadPublicGallery(); return; }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      loadPublicGallery();
    }
  }, { rootMargin: '600px 0px' });
  io.observe(section);
})();



// ================= BLOG MODAL =================

function openBlogModal(
  title,
  content,
  image,
  author
) {

  document.getElementById(
    'blog-modal'
  ).style.display = 'flex';

  document.getElementById(
    'modal-title'
  ).innerText = title;

  document.getElementById(
    'modal-content'
  ).innerText = content;

  document.getElementById(
    'modal-image'
  ).src = image;

  document.getElementById(
    'modal-author'
  ).innerText =
    'By ' + author;

}


function closeBlogModal() {

  document.getElementById(
    'blog-modal'
  ).style.display = 'none';

}


function openBlogPost(i) {
  const blog = (window.__blogPosts || [])[i];
  if (!blog) return;
  openBlogModal(blog.title, blog.content, blog.image_url, blog.author);
}

Object.assign(siteActions, {
  'open-blog': (d) => openBlogPost(Number(d.index)),
  'close-blog': closeBlogModal
});

// ================= CONTACT FORM =================

const contactForm = document.getElementById('contact-form');

if (contactForm) {

  contactForm.addEventListener('submit', async (e) => {

    e.preventDefault();

    const btn = document.getElementById('contact-submit');
    const feedback = document.getElementById('contact-feedback');

    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const message = document.getElementById('contact-message').value.trim();

    if (!name || !email || !message) {
      showContactFeedback('error', 'Please fill in all fields.');
      return;
    }

    // Loading state
    btn.textContent = 'Sending...';
    btn.disabled = true;
    btn.style.opacity = '0.7';

    try {

      // Save the message in Supabase so it shows in the dashboard.
      const { error } = await supabaseClient
        .from('contact_messages')
        .insert([{ name, email, message }]);

      // Keep the Formspree email notification as a best-effort extra.
      fetch('https://formspree.io/f/xnjrrkoj', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ username: name, email, message })
      }).catch(() => {});

      if (!error) {
        showContactFeedback('success', 'Thanks, your message is on its way. We\'ll reply soon.');
        contactForm.reset();
      } else {
        console.error('Contact form error:', error);
        showContactFeedback('error', 'That didn\'t go through. Please try again, or call us.');
      }

    } catch (err) {
      showContactFeedback('error', 'We couldn\'t reach the server. Check your connection and try again.');
    }

    btn.textContent = 'Send message';
    btn.disabled = false;
    btn.style.opacity = '1';

  });

}

function showContactFeedback(type, message) {

  const feedback = document.getElementById('contact-feedback');
  if (!feedback) return;

  feedback.style.display = 'block';
  feedback.style.marginTop = '15px';
  feedback.style.padding = '14px 18px';
  feedback.style.borderRadius = '8px';
  feedback.style.fontSize = '0.9rem';
  feedback.style.fontWeight = '500';
  feedback.style.transition = 'all 0.3s ease';

  if (type === 'success') {
    feedback.style.background = '#e6f9f0';
    feedback.style.color = '#1a9e5c';
    feedback.style.border = '1px solid #b3ecd4';
  } else {
    feedback.style.background = '#fff0f0';
    feedback.style.color = '#e33b3b';
    feedback.style.border = '1px solid #ffc5c5';
  }

  feedback.textContent = message;

  // Auto hide after 6 seconds on success
  if (type === 'success') {
    setTimeout(() => {
      feedback.style.display = 'none';
    }, 6000);
  }
}

// ================= ROTATING HERO =================
// Cross-fades the hero photo and headline every few seconds.
// Later photos are only fetched just before they're shown.

(function heroRotator() {

  const slides = [...document.querySelectorAll('.hero-slide')];
  const text = document.getElementById('hero-text');
  const kicker = document.getElementById('hero-kicker');
  const title = document.getElementById('hero-title');
  const dotsWrap = document.getElementById('hero-dots');

  if (slides.length < 2 || !text) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer = null;

  const loadSlide = (slide) => {
    if (slide && slide.dataset.bg && !slide.style.backgroundImage) {
      slide.style.backgroundImage = `url('${slide.dataset.bg}')`;
      if (slide.dataset.pos) slide.style.backgroundPosition = slide.dataset.pos;
    }
  };

  const dots = slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Show photo ${i + 1}`);
    dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    dot.addEventListener('click', () => { show(i); restart(); });
    dotsWrap && dotsWrap.appendChild(dot);
    return dot;
  });

  function show(index) {
    if (index === current) return;
    const next = slides[index];
    loadSlide(next);
    loadSlide(slides[(index + 1) % slides.length]);

    slides[current].classList.remove('is-active');
    next.classList.add('is-active');
    dots.forEach((d, i) => d.setAttribute('aria-selected', i === index ? 'true' : 'false'));

    text.classList.add('is-changing');
    setTimeout(() => {
      kicker.innerHTML = next.dataset.kicker;
      title.innerHTML = next.dataset.title;
      text.classList.remove('is-changing');
    }, prefersReduced ? 0 : 400);

    current = index;
  }

  function restart() {
    clearInterval(timer);
    if (prefersReduced) return;
    timer = setInterval(() => {
      if (!document.hidden) show((current + 1) % slides.length);
    }, 6500);
  }

  // fetch the second photo once the page has settled
  window.addEventListener('load', () => loadSlide(slides[1]));
  restart();

})();


// ================= TESTIMONIALS SCROLLER =================

(function testimonialScroller() {

  const track = document.getElementById('testimonials-container');
  const prev = document.getElementById('testimonials-prev');
  const next = document.getElementById('testimonials-next');

  if (!track) return;

  const step = () => {
    const card = track.firstElementChild;
    return card ? card.getBoundingClientRect().width + 20 : track.clientWidth;
  };

  const go = (dir) => {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    if (dir > 0 && atEnd) {
      track.scrollTo({ left: 0 });
    } else {
      track.scrollBy({ left: dir * step() });
    }
  };

  prev && prev.addEventListener('click', () => { go(-1); pause(); });
  next && next.addEventListener('click', () => { go(1); pause(); });

  // gentle auto-advance; stops while someone is hovering, touching or has just clicked
  let paused = false;
  let resumeTimer = null;

  function pause() {
    paused = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { paused = false; }, 10000);
  }

  track.addEventListener('mouseenter', () => { paused = true; clearTimeout(resumeTimer); });
  track.addEventListener('mouseleave', () => { paused = false; });
  track.addEventListener('touchstart', pause, { passive: true });

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setInterval(() => {
      if (!paused && !document.hidden && track.scrollWidth > track.clientWidth + 8) go(1);
    }, 5000);
  }

})();


// ================= HIDDEN ADMIN ENTRY =================
// Tap the logo in the footer 5 times within 3 seconds to open the admin login.

(function adminTap() {

  const target = document.querySelector('.footer-brand img');
  if (!target) return;

  let taps = [];

  target.addEventListener('click', () => {
    const now = Date.now();
    taps = taps.filter((t) => now - t < 3000);
    taps.push(now);
    if (taps.length >= 5) {
      taps = [];
      window.location.href = 'rhema-admin.html';
    }
  });

})();
