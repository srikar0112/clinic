/* ============================================================
   SANDHYA'S WOMEN & SPECIALITY CLINIC — MOTION SCRIPT
   Handles all tactile realism, parallax, and UI interactions
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ── 1. PAGE LOADER ────────────────────────────────────────── */
  const loader = document.getElementById('page-loader');
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (loader) loader.classList.add('done');
    }, 400); // slight delay to ensure bar fills visually
  });

  /* ── 2. CUSTOM CURSOR & SPOTLIGHT ──────────────────────────── */
  const cursorDot = document.getElementById('cursor-dot');
  const cursorRing = document.getElementById('cursor-ring');
  const spotlight = document.getElementById('cursor-spotlight');

  // We only enable custom cursor/spotlight effects on non-touch devices
  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  
  if (!isTouchDevice) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX, dotY = mouseY;
    let ringX = mouseX, ringY = mouseY;
    let spotX = mouseX, spotY = mouseY;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    const animateCursor = () => {
      // Damping factors
      dotX += (mouseX - dotX) * 0.8;
      dotY += (mouseY - dotY) * 0.8;
      
      ringX += (mouseX - ringX) * 0.3;
      ringY += (mouseY - ringY) * 0.3;

      spotX += (mouseX - spotX) * 0.08;
      spotY += (mouseY - spotY) * 0.08;

      if (cursorDot) cursorDot.style.transform = `translate(calc(${dotX}px - 50%), calc(${dotY}px - 50%))`;
      if (cursorRing) cursorRing.style.transform = `translate(calc(${ringX}px - 50%), calc(${ringY}px - 50%))`;
      if (spotlight) spotlight.style.transform = `translate(calc(${spotX}px - 50%), calc(${spotY}px - 50%))`;

      requestAnimationFrame(animateCursor);
    };
    animateCursor();
  } else {
    // Hide custom cursor elements on mobile
    if(cursorDot) cursorDot.style.display = 'none';
    if(cursorRing) cursorRing.style.display = 'none';
    if(spotlight) spotlight.style.display = 'none';
    document.body.style.cursor = 'auto'; // restore default cursor
  }

  /* ── 3. SCROLL REVEAL OBSERVER ─────────────────────────────── */
  const revealElements = document.querySelectorAll('.reveal');
  const revealOptions = {
    threshold: 0.15,
    rootMargin: "0px 0px -50px 0px"
  };

  const revealOnScroll = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, revealOptions);

  revealElements.forEach(el => revealOnScroll.observe(el));

  /* ── 4. 3D TILT CARDS ──────────────────────────────────────── */
  if (!isTouchDevice) {
    const tiltCards = document.querySelectorAll('.tilt-card');
    
    tiltCards.forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Calculate center and distance
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        // Max rotation degrees
        const maxRotate = 8;
        
        const rotateX = ((y - centerY) / centerY) * -maxRotate;
        const rotateY = ((x - centerX) / centerX) * maxRotate;
        
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        card.style.transition = 'none'; // remove transition for real-time tracking
      });
      
      card.addEventListener('mouseleave', () => {
        card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        card.style.transition = 'transform 0.5s var(--ease-out-expo)';
      });
      
      // Reset transition when entering so it catches up smoothly
      card.addEventListener('mouseenter', () => {
        card.style.transition = 'transform 0.1s var(--ease-out-expo)';
      });
    });
  }

  /* ── 5. NAVBAR SCROLL STATE ────────────────────────────────── */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  /* ── 6. MOBILE MENU ────────────────────────────────────────── */
  const menuBtn = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const menuClose = document.getElementById('mobile-menu-close');
  const menuLinks = document.querySelectorAll('.menu-link');

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      mobileMenu.classList.add('open');
    });
    
    menuClose.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
    });
    
    menuLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
      });
    });
  }

  /* ── 7. HORIZONTAL DRAG SCROLL (SERVICES) ──────────────────── */
  const dragger = document.getElementById('services-dragger');
  if (dragger && !isTouchDevice) {
    let isDown = false;
    let startX;
    let scrollLeft;

    dragger.addEventListener('mousedown', (e) => {
      isDown = true;
      dragger.classList.add('dragging');
      startX = e.pageX - dragger.offsetLeft;
      scrollLeft = dragger.scrollLeft;
    });
    
    dragger.addEventListener('mouseleave', () => {
      isDown = false;
      dragger.classList.remove('dragging');
    });
    
    dragger.addEventListener('mouseup', () => {
      isDown = false;
      dragger.classList.remove('dragging');
    });
    
    dragger.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - dragger.offsetLeft;
      const walk = (x - startX) * 2; // Scroll-fast multiplier
      dragger.scrollLeft = scrollLeft - walk;
    });
  }

  /* ── 8. PARALLAX SCROLL BLOBS ──────────────────────────────── */
  const slowBlobs = document.querySelectorAll('.parallax-slow');
  const medBlobs = document.querySelectorAll('.parallax-medium');
  
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    
    slowBlobs.forEach(blob => {
      blob.style.transform = `translateY(${scrolled * 0.15}px)`;
    });
    
    medBlobs.forEach(blob => {
      blob.style.transform = `translateY(${scrolled * 0.25}px)`;
    });
  });

  /* ── 9. FAQ ACCORDION ──────────────────────────────────────── */
  const faqItems = document.querySelectorAll('.faq-item');
  
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      
      // Close all other items (optional, but looks cleaner)
      faqItems.forEach(otherItem => {
        otherItem.classList.remove('open');
      });
      
      // Toggle current
      if (!isOpen) {
        item.classList.add('open');
      }
    });
  });

  /* ── 10. GALLERY FILTER ────────────────────────────────────── */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Active state
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const filterValue = btn.getAttribute('data-filter');
      
      galleryItems.forEach(item => {
        if (filterValue === 'all' || item.getAttribute('data-category') === filterValue) {
          item.style.display = 'block';
          // Small timeout to allow display:block to apply before animating opacity
          setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'scale(1)';
          }, 10);
        } else {
          item.style.opacity = '0';
          item.style.transform = 'scale(0.9)';
          setTimeout(() => {
             item.style.display = 'none';
          }, 300); // match css transition
        }
      });
    });
  });

  /* ── 11. BREATHING WIDGET (MOCKUP) ─────────────────────────── */
  const breatheBtn = document.getElementById('breathe-btn');
  const breatheText = document.getElementById('breathe-text');
  
  if (breatheBtn && breatheText) {
    let breathingInterval;
    let isBreathing = false;
    
    // Disable external CSS animation to control via JS
    const circleInner = breatheBtn;
    
    breatheBtn.addEventListener('click', () => {
      if (isBreathing) {
        // Stop
        clearInterval(breathingInterval);
        isBreathing = false;
        breatheBtn.innerText = 'Start';
        breatheText.innerText = 'Tap to begin breathing guide';
        circleInner.style.transform = 'scale(1)';
        circleInner.style.transition = 'transform 1s var(--ease-smooth)';
      } else {
        // Start sequence
        isBreathing = true;
        let phase = 0; // 0 = inhale, 1 = hold, 2 = exhale
        
        const runCycle = () => {
          if (!isBreathing) return;
          
          if (phase === 0) {
            breatheBtn.innerText = 'Inhale';
            breatheText.innerText = 'Breathe in slowly...';
            circleInner.style.transition = 'transform 4s ease-in-out';
            circleInner.style.transform = 'scale(1.8)';
            setTimeout(() => { if (isBreathing) phase = 1; }, 4000);
          } else if (phase === 1) {
            breatheBtn.innerText = 'Hold';
            breatheText.innerText = 'Hold your breath...';
            setTimeout(() => { if (isBreathing) phase = 2; runCycle(); }, 2000);
            return; // break out to wait
          } else if (phase === 2) {
            breatheBtn.innerText = 'Exhale';
            breatheText.innerText = 'Breathe out slowly...';
            circleInner.style.transition = 'transform 4s ease-in-out';
            circleInner.style.transform = 'scale(1)';
            setTimeout(() => { if (isBreathing) phase = 0; }, 4000);
          }
        };
        
        runCycle();
        breathingInterval = setInterval(runCycle, 10000); // cycle is 4+2+4 = 10s
      }
    });
  }

  /* ── 12. BOOKING FORM & SUCCESS MODAL ──────────────────────── */
  const form = document.getElementById('appointment-form');
  const modal = document.getElementById('booking-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalCloseBg = document.getElementById('modal-close-bg');
  const waBookBtn = document.getElementById('btn-wa-book');

  const closeModal = () => {
    modal.classList.remove('open');
  };

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalCloseBg) modalCloseBg.addEventListener('click', closeModal);

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      // Basic extraction
      const name = document.getElementById('f-name').value;
      const service = document.getElementById('f-service').value;
      const date = document.getElementById('f-date').value;
      
      // In a real app, send to backend here.
      // For now, simulate success saving.
      localStorage.setItem('sandhya_clinic_booking', JSON.stringify({ name, service, date }));
      
      // Show elegant modal
      modal.classList.add('open');
      form.reset();
    });
  }

  // WhatsApp direct booking button
  if (waBookBtn) {
    waBookBtn.addEventListener('click', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('f-name').value || "Patient";
      const service = document.getElementById('f-service').value || "Consultation";
      
      const msg = encodeURIComponent(`Hello Sandhya's Clinic, I am ${name}. I would like to book an appointment for ${service}. Please let me know available slots.`);
      const waLink = `https://wa.me/919876543210?text=${msg}`;
      
      window.open(waLink, '_blank');
    });
  }

});
