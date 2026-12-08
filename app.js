/**
 * BRIGHT PROMOTIONS - LANDING PAGE INTERACTIONS
 * Addis Ababa, Ethiopia
 */

document.addEventListener('DOMContentLoaded', () => {
  initStickyHeader();
  initVideoShowcaseCarousel();
  initFormValidation();
  initDynamicYear();
  initSmoothScroll();
});

/**
 * 8-Spot Layered 9:16 Coverflow Video Gallery
 * Arrow-driven infinite loop across all 8 video spots with click-to-play.
 */
function initVideoShowcaseCarousel() {
  const track = document.getElementById('videoCarouselTrack');
  if (!track) return;

  const cards = Array.from(track.querySelectorAll('.video-spot-card'));
  const prevBtn = document.getElementById('videoPrevBtn');
  const nextBtn = document.getElementById('videoNextBtn');
  const section = document.getElementById('video-showcase');

  const total = cards.length;
  if (total === 0) return;

  let activeIndex = 0;

  // Mark cards that have a real video source attached
  cards.forEach((card) => {
    const video = card.querySelector('.video-spot-player');
    if (video && (video.getAttribute('src') || video.querySelector('source[src]'))) {
      card.classList.add('has-video');
    }
  });

  function pauseAllVideos(exceptIndex = -1) {
    cards.forEach((card, idx) => {
      if (idx === exceptIndex) return;
      const video = card.querySelector('.video-spot-player');
      if (video && !video.paused) {
        video.pause();
      }
      card.classList.remove('is-playing');
    });
  }

  function updateCarousel(newIndex) {
    activeIndex = (newIndex + total) % total;
    pauseAllVideos(activeIndex);

    cards.forEach((card, idx) => {
      let diff = (idx - activeIndex + total) % total;
      if (diff > total / 2) {
        diff -= total;
      }
      card.setAttribute('data-pos', String(diff));
      card.setAttribute('aria-hidden', diff === 0 ? 'false' : 'true');
    });
  }

  function toggleCardPlayback(card) {
    const video = card.querySelector('.video-spot-player');
    const hasSource = video && (video.getAttribute('src') || video.querySelector('source[src]'));
    if (!hasSource) return;

    if (video.paused) {
      video.muted = false;
      video.play().then(() => {
        card.classList.add('is-playing');
      }).catch(() => {
        video.muted = true;
        video.play().then(() => {
          card.classList.add('is-playing');
        }).catch(() => {});
      });
    } else {
      video.pause();
      card.classList.remove('is-playing');
    }
  }

  // Card & play button clicks
  cards.forEach((card, idx) => {
    const playBtn = card.querySelector('.video-play-btn');

    card.addEventListener('click', (e) => {
      if (idx !== activeIndex) {
        updateCarousel(idx);
        return;
      }
      if (e.target.closest('.video-play-btn')) return;
      toggleCardPlayback(card);
    });

    if (playBtn) {
      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (idx !== activeIndex) {
          updateCarousel(idx);
          return;
        }
        toggleCardPlayback(card);
      });
    }
  });

  // Infinite looping arrow controls
  if (prevBtn) {
    prevBtn.addEventListener('click', () => updateCarousel(activeIndex - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => updateCarousel(activeIndex + 1));
  }

  // Keyboard navigation
  if (section) {
    section.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        updateCarousel(activeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        updateCarousel(activeIndex + 1);
      }
    });
  }

  // Touch swipe navigation
  let touchStartX = 0;

  track.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    const delta = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(delta) > 40) {
      updateCarousel(delta < 0 ? activeIndex + 1 : activeIndex - 1);
    }
  }, { passive: true });

  updateCarousel(0);
}

/**
 * Sticky Header Scroll Behavior
 * Toggles elevation shadow class once user scrolls past 10px
 */
function initStickyHeader() {
  const header = document.getElementById('header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 15) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  // Initial check
  handleScroll();
}

/**
 * Smooth Anchor Navigation
 */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        const header = document.getElementById('header');
        const headerHeight = header ? header.offsetHeight : 0;
        const targetTop = targetEl.getBoundingClientRect().top + window.scrollY - headerHeight;

        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });

        // Focus first field without scrolling away from the full booking section
        if (targetId === '#consultation' || targetId === '#floatingFormCard') {
          setTimeout(() => {
            const nameInput = document.getElementById('fullName');
            if (nameInput) {
              const rect = nameInput.getBoundingClientRect();
              if (rect.top >= headerHeight && rect.bottom <= window.innerHeight) {
                nameInput.focus({ preventScroll: true });
              }
            }
          }, 650);
        }
      }
    });
  });
}

/**
 * Lead Capture Form Validation & Interactive Feedback
 */
function initFormValidation() {
  const form = document.getElementById('leadForm');
  const successCard = document.getElementById('formSuccessMessage');
  const resetBtn = document.getElementById('resetFormBtn');
  const successNameDisplay = document.getElementById('successNameDisplay');
  const duplicateAlert = document.getElementById('duplicateAlert');
  const duplicateAlertText = document.getElementById('duplicateAlertText');
  const dismissAlertBtn = document.getElementById('dismissAlertBtn');

  if (!form) return;

  const STORAGE_KEY = 'bp_registered_leads_v1';
  let memoryLeads = [];

  function getRegisteredLeads() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return memoryLeads;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : memoryLeads;
    } catch {
      return memoryLeads;
    }
  }

  function saveRegisteredLead(email, phone) {
    const leads = getRegisteredLeads();
    const record = { email: email.toLowerCase(), phone };
    leads.push(record);
    memoryLeads = leads;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
    } catch {
      // Fallback already stored in memoryLeads
    }
  }

  function hideDuplicateAlert() {
    if (duplicateAlert) {
      duplicateAlert.style.display = 'none';
    }
  }

  function showDuplicateAlert(message) {
    if (duplicateAlertText && message) {
      duplicateAlertText.textContent = message;
    }
    if (duplicateAlert) {
      duplicateAlert.style.display = 'flex';
    }
  }

  if (dismissAlertBtn) {
    dismissAlertBtn.addEventListener('click', hideDuplicateAlert);
  }

  const nameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('emailAddress');
  const phoneInput = document.getElementById('phoneNumber');

  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const phoneError = document.getElementById('phoneError');

  // Ethiopian phone number formatting helper
  phoneInput.addEventListener('input', (e) => {
    let val = e.target.value.replace(/\D/g, ''); // strip non-digits
    
    // If user starts typing with 09 or 2519, normalize to 9-digit local format
    if (val.startsWith('251')) {
      val = val.substring(3);
    }
    if (val.startsWith('0')) {
      val = val.substring(1);
    }
    
    // Limit to 9 digits (standard Ethiopian mobile length e.g. 911 234 567)
    val = val.substring(0, 9);

    // Format nicely with spaces: 912 345 678
    let formatted = '';
    if (val.length > 0) formatted += val.substring(0, 3);
    if (val.length >= 4) formatted += ' ' + val.substring(3, 6);
    if (val.length >= 7) formatted += ' ' + val.substring(6, 9);

    e.target.value = formatted;
    clearError(phoneInput, phoneError);
    hideDuplicateAlert();
  });

  nameInput.addEventListener('input', () => clearError(nameInput, nameError));
  emailInput.addEventListener('input', () => {
    clearError(emailInput, emailError);
    hideDuplicateAlert();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    hideDuplicateAlert();
    let isValid = true;

    // Validate Name
    const nameVal = nameInput.value.trim();
    if (!nameVal) {
      showError(nameInput, nameError, 'Please enter your full name.');
      isValid = false;
    } else if (nameVal.length < 2) {
      showError(nameInput, nameError, 'Name must be at least 2 characters.');
      isValid = false;
    } else {
      clearError(nameInput, nameError);
    }

    // Validate Email
    const emailVal = emailInput.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailVal) {
      showError(emailInput, emailError, 'Please enter your email address.');
      isValid = false;
    } else if (!emailRegex.test(emailVal)) {
      showError(emailInput, emailError, 'Please enter a valid email address.');
      isValid = false;
    } else {
      clearError(emailInput, emailError);
    }

    // Validate Phone Number (Ethiopian format: 9 digits starting with 9 or 7)
    const rawPhone = phoneInput.value.replace(/\s+/g, '');
    if (!rawPhone) {
      showError(phoneInput, phoneError, 'Please enter your phone number.');
      isValid = false;
    } else if (!/^[79]\d{8}$/.test(rawPhone)) {
      showError(phoneInput, phoneError, 'Enter a valid 9-digit Ethiopian number (e.g. 912 345 678).');
      isValid = false;
    } else {
      clearError(phoneInput, phoneError);
    }

    if (!isValid) return;

    // Check for duplicate email or phone registration
    const normalizedEmail = emailVal.toLowerCase();
    const existingLeads = getRegisteredLeads();
    const emailMatch = existingLeads.some((lead) => lead.email === normalizedEmail);
    const phoneMatch = existingLeads.some((lead) => lead.phone === rawPhone);

    if (emailMatch || phoneMatch) {
      if (emailMatch && phoneMatch) {
        showError(emailInput, emailError, 'Already registered.');
        showError(phoneInput, phoneError, 'Already registered.');
        showDuplicateAlert(
          'These contact details are already registered. Please do not register again, or use a different email address and phone number if you would like to submit another request.'
        );
      } else if (emailMatch) {
        showError(emailInput, emailError, 'This email is already registered.');
        showDuplicateAlert(
          'This email address is already registered. Please do not register again, or use a different email address if you would like to fill the form again.'
        );
      } else {
        showError(phoneInput, phoneError, 'This phone number is already registered.');
        showDuplicateAlert(
          'This phone number is already registered. Please do not register again, or use a different phone number if you would like to fill the form again.'
        );
      }
      return;
    }

    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.innerHTML;

    // Button loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <span>Securing your slot...</span>
    `;

    saveRegisteredLead(normalizedEmail, rawPhone);

    setTimeout(() => {
      // Show success state
      form.style.display = 'none';
      if (successCard) {
        successCard.style.display = 'block';
        if (successNameDisplay) {
          successNameDisplay.textContent = nameVal.split(' ')[0] || nameVal;
        }
      }
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }, 700);
  });

  // Reset form handler
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      hideDuplicateAlert();
      clearError(nameInput, nameError);
      clearError(emailInput, emailError);
      clearError(phoneInput, phoneError);
      form.style.display = 'flex';
      if (successCard) successCard.style.display = 'none';
      nameInput.focus();
    });
  }
}

function showError(inputEl, errorEl, message) {
  inputEl.classList.add('is-invalid');
  if (errorEl) {
    errorEl.textContent = message;
  }
}

function clearError(inputEl, errorEl) {
  inputEl.classList.remove('is-invalid');
  if (errorEl) {
    errorEl.textContent = '';
  }
}

/**
 * Dynamic Current Year in Footer
 */
function initDynamicYear() {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}
