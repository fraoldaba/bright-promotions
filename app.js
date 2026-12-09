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
  let isSectionVisible = false;
  let prepareTimer = null;
  let fullscreenCard = null;
  let nativeFullscreenActive = false;

  // Mark cards that have a real video source attached & bind buffering listeners
  cards.forEach((card) => {
    const video = card.querySelector('.video-spot-player');
    if (video && (video.getAttribute('src') || video.querySelector('source[src]'))) {
      card.classList.add('has-video');
    }

    if (!video) return;

    const showLoadingIfWanted = () => {
      if (card.dataset.wantPlay === 'true') {
        card.classList.add('is-loading');
      }
    };

    const clearLoading = () => {
      card.classList.remove('is-loading');
    };

    video.addEventListener('loadstart', showLoadingIfWanted);
    video.addEventListener('waiting', showLoadingIfWanted);
    video.addEventListener('canplay', clearLoading);

    video.addEventListener('playing', () => {
      card.classList.remove('is-loading');
      if (card.dataset.wantPlay === 'true') {
        card.classList.add('is-playing');
      }
    });

    const handleStop = () => {
      card.dataset.wantPlay = 'false';
      card.classList.remove('is-loading', 'is-playing');
    };

    video.addEventListener('pause', handleStop);
    video.addEventListener('ended', handleStop);
    video.addEventListener('error', handleStop, true);
  });

  function schedulePrepareActiveVideo(card) {
    clearTimeout(prepareTimer);
    if (!isSectionVisible || !card) return;

    // Wait briefly so rapid swiping doesn't trigger wasted metadata requests
    prepareTimer = setTimeout(() => {
      if (!isSectionVisible) return;
      const video = card.querySelector('.video-spot-player');
      if (!video) return;
      const hasSource = video.getAttribute('src') || video.querySelector('source[src]');
      if (!hasSource) return;

      if (video.readyState === 0 && video.preload === 'none') {
        video.preload = 'metadata';
      }
    }, 350);
  }

  function pauseAndAbortOffscreen(exceptIndex = -1) {
    cards.forEach((card, idx) => {
      if (idx === exceptIndex || card === fullscreenCard) return;
      card.dataset.wantPlay = 'false';
      card.classList.remove('is-playing', 'is-loading');
      const video = card.querySelector('.video-spot-player');
      if (!video) return;

      if (!video.paused) {
        video.pause();
      }

      // Only abort if actively downloading; never call video.load() on idle cards
      if (video.networkState === HTMLMediaElement.NETWORK_LOADING && video.readyState < 2) {
        video.preload = 'none';
        video.load();
      } else if (video.readyState === 0) {
        video.preload = 'none';
      }
    });
  }

  function updateCarousel(newIndex) {
    activeIndex = (newIndex + total) % total;
    pauseAndAbortOffscreen(activeIndex);

    cards.forEach((card, idx) => {
      let diff = (idx - activeIndex + total) % total;
      if (diff > total / 2) {
        diff -= total;
      }
      card.setAttribute('data-pos', String(diff));
      card.setAttribute('aria-hidden', diff === 0 ? 'false' : 'true');
    });

    schedulePrepareActiveVideo(cards[activeIndex]);
  }

  function startCardPlayback(card) {
    const video = card.querySelector('.video-spot-player');
    const hasSource = video && (video.getAttribute('src') || video.querySelector('source[src]'));
    if (!hasSource) return;

    if (!video.paused) {
      card.dataset.wantPlay = 'true';
      card.classList.remove('is-loading');
      card.classList.add('is-playing');
      return;
    }

    card.dataset.wantPlay = 'true';
    card.classList.add('is-loading');
    video.preload = 'auto';

    video.muted = false;
    video.play().then(() => {
      if (card.dataset.wantPlay === 'true' && !video.paused) {
        card.classList.remove('is-loading');
        card.classList.add('is-playing');
      }
    }).catch(() => {
      video.muted = true;
      video.play().then(() => {
        if (card.dataset.wantPlay === 'true' && !video.paused) {
          card.classList.remove('is-loading');
          card.classList.add('is-playing');
        }
      }).catch(() => {
        card.dataset.wantPlay = 'false';
        card.classList.remove('is-loading', 'is-playing');
      });
    });
  }

  function toggleCardPlayback(card) {
    const video = card.querySelector('.video-spot-player');
    const hasSource = video && (video.getAttribute('src') || video.querySelector('source[src]'));
    if (!hasSource) return;

    if (video.paused) {
      startCardPlayback(card);
    } else {
      card.dataset.wantPlay = 'false';
      video.pause();
      card.classList.remove('is-playing', 'is-loading');
    }
  }

  function exitVideoFullscreen() {
    if (!fullscreenCard) return;
    const card = fullscreenCard;
    const fsBtn = card.querySelector('.video-fullscreen-btn');

    fullscreenCard = null;
    nativeFullscreenActive = false;
    card.classList.remove('is-fullscreen');
    document.body.classList.remove('has-video-fullscreen');

    if (fsBtn) {
      fsBtn.setAttribute('aria-label', fsBtn.dataset.enterLabel || 'Play video in full screen');
    }

    if (document.fullscreenElement === card && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function enterVideoFullscreen(card) {
    if (!card) return;
    if (fullscreenCard && fullscreenCard !== card) {
      exitVideoFullscreen();
    }

    const fsBtn = card.querySelector('.video-fullscreen-btn');
    if (fsBtn) {
      if (!fsBtn.dataset.enterLabel) {
        fsBtn.dataset.enterLabel = fsBtn.getAttribute('aria-label') || 'Play video in full screen';
      }
      fsBtn.setAttribute('aria-label', 'Exit full screen');
    }

    fullscreenCard = card;
    nativeFullscreenActive = false;
    card.classList.add('is-fullscreen');
    document.body.classList.add('has-video-fullscreen');

    startCardPlayback(card);

    if (card.requestFullscreen && !document.fullscreenElement) {
      card.requestFullscreen().catch(() => {});
    }
  }

  // Only warm active video metadata once the gallery is actually in view
  if (section && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting && fullscreenCard) return;
        isSectionVisible = entry.isIntersecting;
        if (isSectionVisible) {
          schedulePrepareActiveVideo(cards[activeIndex]);
        } else {
          clearTimeout(prepareTimer);
          pauseAndAbortOffscreen(-1);
        }
      });
    }, { rootMargin: '150px 0px' });

    observer.observe(section);
  } else {
    isSectionVisible = true;
  }

  // Touch swipe state (prevents swipe release from firing click-to-play)
  let touchStartX = 0;
  let touchStartY = 0;
  let isSwiping = false;
  let suppressNextClick = false;
  let suppressTimer = null;

  // Card, play button, & full-screen button clicks
  cards.forEach((card, idx) => {
    const playBtn = card.querySelector('.video-play-btn');
    const fsBtn = card.querySelector('.video-fullscreen-btn');

    card.addEventListener('click', (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target.closest('.video-play-btn, .video-fullscreen-btn')) return;
      if (idx !== activeIndex && card !== fullscreenCard) {
        updateCarousel(idx);
        return;
      }
      toggleCardPlayback(card);
    });

    if (playBtn) {
      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextClick) {
          e.preventDefault();
          return;
        }
        if (idx !== activeIndex && card !== fullscreenCard) {
          updateCarousel(idx);
          return;
        }
        toggleCardPlayback(card);
      });
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextClick) {
          e.preventDefault();
          return;
        }
        if (card.classList.contains('is-fullscreen')) {
          exitVideoFullscreen();
          return;
        }
        if (idx !== activeIndex) {
          updateCarousel(idx);
        }
        enterVideoFullscreen(card);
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

  // Keyboard navigation & Escape to exit full screen
  if (section) {
    section.addEventListener('keydown', (e) => {
      if (fullscreenCard) return;
      if (e.key === 'ArrowLeft') {
        updateCarousel(activeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        updateCarousel(activeIndex + 1);
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && fullscreenCard) {
      exitVideoFullscreen();
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement && document.fullscreenElement === fullscreenCard) {
      nativeFullscreenActive = true;
    } else if (!document.fullscreenElement && fullscreenCard && nativeFullscreenActive) {
      exitVideoFullscreen();
    }
  });

  // Touch swipe navigation
  track.addEventListener('touchstart', (e) => {
    if (fullscreenCard) return;
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
    isSwiping = false;
  }, { passive: true });

  track.addEventListener('touchmove', (e) => {
    if (fullscreenCard) return;
    const dx = Math.abs(e.changedTouches[0].screenX - touchStartX);
    const dy = Math.abs(e.changedTouches[0].screenY - touchStartY);
    if (dx > 10 || dy > 10) {
      isSwiping = true;
    }
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    if (fullscreenCard) return;
    const delta = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(delta) > 40 || isSwiping) {
      suppressNextClick = true;
      clearTimeout(suppressTimer);
      suppressTimer = setTimeout(() => {
        suppressNextClick = false;
      }, 400);
    }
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
        const isBookingTarget = targetId === '#consultation' || targetId === '#floatingFormCard';
        const scrollTarget = isBookingTarget
          ? (document.getElementById('floatingFormCard') || targetEl)
          : targetEl;

        const rect = scrollTarget.getBoundingClientRect();
        const elTop = rect.top + window.scrollY;
        const availableHeight = window.innerHeight - headerHeight;

        let targetTop;
        if (isBookingTarget) {
          if (rect.height + 32 <= availableHeight) {
            const verticalOffset = Math.max(16, (availableHeight - rect.height) / 2);
            targetTop = elTop - headerHeight - verticalOffset;
          } else {
            targetTop = elTop - headerHeight - 16;
          }
        } else {
          targetTop = elTop - headerHeight;
        }

        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });

        // Focus first field without scrolling away from the full booking section
        if (isBookingTarget) {
          setTimeout(() => {
            const nameInput = document.getElementById('fullName');
            if (nameInput) {
              const inputRect = nameInput.getBoundingClientRect();
              if (inputRect.top >= headerHeight && inputRect.bottom <= window.innerHeight) {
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
  const duplicateAlertTitle = document.getElementById('duplicateAlertTitle');
  const duplicateAlertText = document.getElementById('duplicateAlertText');
  const dismissAlertBtn = document.getElementById('dismissAlertBtn');

  if (!form) return;

  // Deployed Google Apps Script Web App URL for Bright Promotions bookings sheet
  const GOOGLE_SHEET_WEBHOOK_URL =
    'https://script.google.com/macros/s/AKfycbxqD3dPrYFWoOAoai6P1p4ZLEbROzdIU0qeG40-uP_eAUrHAX7hw3ijEXCgBu5Yy4ekiA/exec';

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

  function showFormAlert(message, title = 'Contact Details Already Registered') {
    if (duplicateAlertTitle && title) {
      duplicateAlertTitle.textContent = title;
    }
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
  const primaryGoalSelect = document.getElementById('primaryGoal');

  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const phoneError = document.getElementById('phoneError');

  function handleDuplicateMatch(matchType) {
    if (matchType === 'both') {
      showError(emailInput, emailError, 'Already registered.');
      showError(phoneInput, phoneError, 'Already registered.');
      showFormAlert(
        'These contact details are already registered. Please use another email address and phone number if you would like to submit another booking.'
      );
    } else if (matchType === 'email') {
      showError(emailInput, emailError, 'This email is already registered.');
      showFormAlert(
        'This email address is already registered. Please use another email address if you would like to submit another booking.'
      );
    } else {
      showError(phoneInput, phoneError, 'This phone number is already registered.');
      showFormAlert(
        'This phone number is already registered. Please use another phone number if you would like to submit another booking.'
      );
    }
  }

  function showBookingSuccess(nameVal) {
    form.style.display = 'none';
    if (successCard) {
      successCard.style.display = 'block';
      if (successNameDisplay) {
        successNameDisplay.textContent = nameVal.split(' ')[0] || nameVal;
      }
    }
  }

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

  form.addEventListener('submit', async (e) => {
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

    const normalizedEmail = emailVal.toLowerCase();
    const formattedPhone = '+251 ' + phoneInput.value.trim();
    const primaryGrowthPlan =
      primaryGoalSelect && primaryGoalSelect.selectedIndex >= 0
        ? primaryGoalSelect.options[primaryGoalSelect.selectedIndex].text.trim()
        : '';

    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.innerHTML;

    const restoreSubmitBtn = () => {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    };

    // Button loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <span>Securing your slot...</span>
    `;

    if (GOOGLE_SHEET_WEBHOOK_URL) {
      try {
        const response = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            fullName: nameVal,
            email: normalizedEmail,
            phone: formattedPhone,
            rawPhone,
            primaryGrowthPlan
          })
        });

        if (!response.ok) {
          throw new Error(`Sheet webhook returned ${response.status}`);
        }

        const result = await response.json();
        if (result && result.status === 'duplicate') {
          handleDuplicateMatch(result.match || 'both');
          restoreSubmitBtn();
          return;
        }

        if (result && result.status === 'success') {
          saveRegisteredLead(normalizedEmail, rawPhone);
          showBookingSuccess(nameVal);
          restoreSubmitBtn();
          return;
        }

        throw new Error((result && result.message) || 'Unexpected response from Google Sheet');
      } catch (err) {
        console.error('Booking submission error:', err);
        showFormAlert(
          'Unable to complete your booking right now. Please try again in a moment or call us directly at 0900485704.',
          'Submission Error'
        );
        restoreSubmitBtn();
        return;
      }
    }

    // Local fallback when Google Sheet webhook URL is not yet linked
    const existingLeads = getRegisteredLeads();
    const emailMatch = existingLeads.some((lead) => lead.email === normalizedEmail);
    const phoneMatch = existingLeads.some((lead) => lead.phone === rawPhone);

    if (emailMatch || phoneMatch) {
      const matchType = emailMatch && phoneMatch ? 'both' : (emailMatch ? 'email' : 'phone');
      handleDuplicateMatch(matchType);
      restoreSubmitBtn();
      return;
    }

    saveRegisteredLead(normalizedEmail, rawPhone);

    setTimeout(() => {
      showBookingSuccess(nameVal);
      restoreSubmitBtn();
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
