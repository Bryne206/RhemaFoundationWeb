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


// ================= NAVBAR SCROLL EFFECT =================

const navbar =
  document.querySelector('.navbar');

window.addEventListener('scroll', () => {

  if (!navbar) return;

  if (window.scrollY > 50) {

    navbar.style.background =
      'rgba(0,0,0,0.95)';

    navbar.style.padding =
      '15px 8%';

  }

  else {

    navbar.style.background =
      'rgba(0,0,0,0.5)';

    navbar.style.padding =
      '20px 8%';

  }

});


// ================= BUTTON RIPPLE EFFECT =================

const buttons =
  document.querySelectorAll('button');

buttons.forEach((button) => {

  button.addEventListener(
    'click',
    function (e) {

      const circle =
        document.createElement('span');

      const diameter = Math.max(
        button.clientWidth,
        button.clientHeight
      );

      const radius =
        diameter / 2;

      circle.style.width =
        circle.style.height =
        `${diameter}px`;

      circle.style.left =
        `${e.clientX - button.offsetLeft - radius}px`;

      circle.style.top =
        `${e.clientY - button.offsetTop - radius}px`;

      circle.classList.add('ripple');

      const ripple =
        button.getElementsByClassName(
          'ripple'
        )[0];

      if (ripple) {

        ripple.remove();

      }

      button.appendChild(circle);

    });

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


// ================= COUNT-UP ANIMATION =================

const counters =
  document.querySelectorAll(
    '.impact-card h2'
  );

const speed = 200;

counters.forEach((counter) => {

  const animate = () => {

    const value =
      parseInt(counter.innerText);

    const data =
      +counter.getAttribute(
        'data-target'
      );

    const suffix =
      counter.getAttribute(
        'data-suffix'
      ) || '+';

    const time =
      data / speed;

    if (value < data) {

      counter.innerText =
        Math.ceil(value + time)
        + suffix;

      setTimeout(
        animate,
        20
      );

    }

    else {

      counter.innerText =
        data + suffix;

    }

  };

  const suffix =
    counter.getAttribute(
      'data-suffix'
    ) || '+';

  counter.innerText =
    '0' + suffix;

  animate();

});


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

    data.forEach((blog) => {

      container.innerHTML += `

        <div class="blog-card">

          <img
            loading="lazy"
            src="${blog.image_url}"
            alt="${blog.title}"
          >

          <div class="blog-content">

            <h3>${blog.title.substring(0, 55)}</h3>

            <p>${blog.content.substring(0, 100)}...</p>

            <div class="blog-author">
              ${blog.author}
            </div>

            <button
              class="read-more-btn"
              onclick='openBlogModal(
                ${JSON.stringify(blog.title)},
                ${JSON.stringify(blog.content)},
                ${JSON.stringify(blog.image_url)},
                ${JSON.stringify(blog.author)}
              )'
              style="margin-top:12px; background:#0057C8; padding:10px 18px;
                     border-radius:10px; color:white; border:none;
                     cursor:pointer; font-family:inherit; font-size:0.85rem;">
              Read More
            </button>

          </div>

        </div>

      `;

    });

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
          src="${item.image_url}"
          alt="${item.title}"
        >

      </div>

    `;

  });

  // DUPLICATE SET
  data.forEach((item) => {

    galleryTrack.innerHTML += `

      <div class="gallery-slide">

        <img
          src="${item.image_url}"
          alt="${item.title}"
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


window.openBlogModal = openBlogModal;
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

      const response = await fetch('https://formspree.io/f/xnjrrkoj', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: name, email, message })
      });

      if (response.ok) {
        showContactFeedback('success', '✅ Message sent! We\'ll get back to you soon.');
        contactForm.reset();
      } else {
        showContactFeedback('error', '❌ Something went wrong. Please try again.');
      }

    } catch (err) {
      showContactFeedback('error', '❌ Network error. Please check your connection.');
    }

    btn.textContent = 'Send Message';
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
  feedback.style.borderRadius = '12px';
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