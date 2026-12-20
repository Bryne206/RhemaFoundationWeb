// ================= SUPABASE CHECK =================

console.log(
  "Supabase Connected:",
  supabaseClient
);


// ================= MOBILE HAMBURGER MENU =================

const menuToggle = document.getElementById('menu-toggle');
const navLinksMenu = document.getElementById('nav-links');

if (menuToggle && navLinksMenu) {

  menuToggle.addEventListener('click', () => {

    navLinksMenu.classList.toggle('open');

    menuToggle.textContent =
      navLinksMenu.classList.contains('open')
        ? '✕'
        : '☰';

  });

  navLinksMenu.querySelectorAll('a').forEach(link => {

    link.addEventListener('click', () => {

      navLinksMenu.classList.remove('open');

      menuToggle.textContent = '☰';

    });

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

      popup.innerHTML = `
        <img loading="lazy" src="${image.src}">
      `;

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

          <p>${item.message}</p>

          <div class="person">

            <img
              loading="lazy"
              decoding="async"
              width="44" height="44"
              src="${item.image_url}"
              alt="${item.name}">

            <div>
              <h4>${item.name}</h4>
              <span>${item.role}</span>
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

let staffBySlugId = {};

async function loadBlogs() {

  const { data: staffRows } = await supabaseClient
    .from('staff').select('user_id, slug, full_name');
  staffBySlugId = Object.fromEntries((staffRows || []).map((m) => [m.user_id, m]));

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

    // Staff write posts now, so everything from the database is escaped,
    // and the full post is passed to the modal by index, not inline in HTML.
    window.__blogPosts = data;

    container.innerHTML = data.map((blog, i) => {
      const author = staffBySlugId[blog.author_id];
      const byline = author
        ? `By <a href="staff-member.html?s=${encodeURIComponent(author.slug)}">${escapeHtmlText(author.full_name)}</a>`
        : `By ${escapeHtmlText(blog.author)}`;
      return `
        <div class="blog-card">
          <img loading="lazy" decoding="async"
            src="${escapeHtmlText(blog.image_url)}" alt="${escapeHtmlText(blog.title)}">
          <div class="blog-content">
            <h3>${escapeHtmlText((blog.title || '').substring(0, 55))}</h3>
            <p>${escapeHtmlText((blog.content || '').substring(0, 110).trim())}…</p>
            <div class="blog-author">${byline}</div>
            <button class="read-more-btn" onclick="openBlogPost(${i})">
              Read the story &rarr;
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

  const galleryTrack =
    document.getElementById('gallery-track');

  const { data, error } =
    await supabaseClient
      .from('gallery')
      .select('*')
      .order('created_at', {
        ascending: false
      });

  if (error) {

    console.error(error);
    return;

  }

  galleryTrack.innerHTML = '';

  // FIRST SET
  data.forEach((item) => {

    galleryTrack.innerHTML += `

      <div class="gallery-slide">

        <img
          loading="lazy"
          decoding="async"
          src="${escapeHtmlText(item.image_url)}"
          alt="${escapeHtmlText(item.title)}"
        >

      </div>

    `;

  });

  // DUPLICATE SET
  data.forEach((item) => {

    galleryTrack.innerHTML += `

      <div class="gallery-slide">

        <img
          loading="lazy"
          decoding="async"
          src="${escapeHtmlText(item.image_url)}"
          alt="${escapeHtmlText(item.title)}"
        >

      </div>

    `;

  });

}

loadPublicGallery();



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
  const author = staffBySlugId[blog.author_id];
  openBlogModal(blog.title, blog.content, blog.image_url, author ? author.full_name : blog.author);
}

window.openBlogModal = openBlogModal;
window.openBlogPost = openBlogPost;
window.closeBlogModal = closeBlogModal;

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