const motion = matchMedia('(prefers-reduced-motion: reduce)');
const intro = document.querySelector('.intro');
const stage = intro.querySelector('.intro-stage');
const film = intro.querySelector('.intro-film');
const reveal = intro.querySelector('.intro-reveal');
const header = document.querySelector('.mast');
const video = document.querySelector('#process-video');
const toggle = document.querySelector('#video-toggle');
let manuallyPaused = false;
let playPending = false;
let autoplayBlocked = false;
let filmVisible = false;

function updateToggle() {
  toggle.setAttribute('aria-label', video.paused ? '영상 재생' : '영상 일시정지');
  toggle.querySelector('img').src = video.paused ? 'assets/vendor/lucide-play.svg' : 'assets/vendor/lucide-pause.svg';
}
const hasFilm = video.hasAttribute('src') || Boolean(video.querySelector('source[src]'));
function updateFilmBackground() {
  film.classList.toggle('show-products', !hasFilm || Boolean(video.error) || (video.paused && autoplayBlocked));
}
async function startVideo() {
  if (!hasFilm || playPending || video.error) return;
  playPending = true;
  try {
    await video.play();
  } catch (error) {
    if (error.name === 'NotAllowedError') autoplayBlocked = true;
  } finally {
    playPending = false;
    updateToggle();
    updateFilmBackground();
  }
}
function showPlaybackControl() {
  toggle.hidden = !hasFilm || video.readyState < 1 || Boolean(video.error);
  updateFilmBackground();
  updateToggle();
}
video.addEventListener('loadedmetadata', showPlaybackControl);
video.addEventListener('error', showPlaybackControl);
showPlaybackControl();
video.addEventListener('play', updateToggle);
video.addEventListener('pause', updateToggle);
toggle.addEventListener('click', () => {
  manuallyPaused = !video.paused;
  if (manuallyPaused) video.pause();
  else {
    autoplayBlocked = false;
    startVideo();
  }
});

function syncPlayback() {
  if (!filmVisible || document.hidden) video.pause();
  else if (!motion.matches && !manuallyPaused && !autoplayBlocked && video.paused) startVideo();
}

const filmObserver = new IntersectionObserver(([entry]) => {
  filmVisible = entry.isIntersecting;
  header.classList.toggle('on-film', filmVisible);
  syncPlayback();
});
filmObserver.observe(stage);
document.addEventListener('visibilitychange', syncPlayback);
window.addEventListener('pageshow', syncPlayback);

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    // The section boundary tracks native scrolling; only the film and type lag behind.
    const exit = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: stage, start: 'top top', end: 'bottom top',
        scrub: 0.24, invalidateOnRefresh: true
      }
    });
    exit.to([video, film.querySelector('.film-shade')], { y: () => stage.offsetHeight * 0.19, duration: 1 }, 0)
      .to('.film-mark', { scale: 1.36, '--wipe': '103%', duration: 0.72, ease: 'sine.inOut' }, 0.05)
      .to('.film-label', { opacity: 0, duration: 0.31 }, 0.05);

    gsap.from('.intro-heading, .intro-detail', {
      y: 24, opacity: 0.32, stagger: 0.10, ease: 'power1.out',
      scrollTrigger: { trigger: reveal, start: 'top 92%', end: 'top 40%', scrub: 0.22 }
    });
  });
}

// Touch gestures and wheel scrolling remain native. Dragging the film with a mouse
// advances the same document scroll position as the scrollbar.
let drag = null;
stage.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a, button') || motion.matches) return;
  drag = { y: event.clientY, scroll: window.scrollY };
  stage.setPointerCapture(event.pointerId);
  event.preventDefault();
});
stage.addEventListener('pointermove', event => {
  if (drag) window.scrollTo({ top: drag.scroll + event.clientY - drag.y, behavior: 'instant' });
});
stage.addEventListener('lostpointercapture', () => { drag = null; });

const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  menu.querySelector('img').src = open ? 'assets/vendor/lucide-x.svg' : 'assets/vendor/lucide-menu.svg';
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const slides = document.querySelector('#process-slides');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
function updateSteps(swiper) {
  previous.disabled = swiper.isBeginning;
  next.disabled = swiper.isEnd;
  document.querySelectorAll('.step-buttons button').forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === swiper.activeIndex));
  });
}
Object.assign(slides, {
  slidesPerView: 1, spaceBetween: 16, speed: motion.matches ? 0 : 380,
  grabCursor: true, autoHeight: true,
  on: { init: updateSteps, slideChange: updateSteps }
});
slides.initialize();
previous.addEventListener('click', () => slides.swiper.slidePrev());
next.addEventListener('click', () => slides.swiper.slideNext());
document.querySelectorAll('[data-step]').forEach(control => {
  control.addEventListener('click', () => slides.swiper.slideTo(Number(control.dataset.step)));
});
motion.addEventListener('change', () => {
  slides.swiper.params.speed = motion.matches ? 0 : 380;
  if (motion.matches) video.pause();
  syncPlayback();
});

const viewer = document.querySelector('#sample-view');
const viewerPhoto = viewer.querySelector('.viewer-photo');
const inquiry = document.querySelector('#sample-inquiry');
const mailbox = document.querySelector('#contact a[href^="mailto:"]').href;
document.querySelectorAll('.process-photo-link').forEach(card => {
  card.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const name = card.dataset.name;
    viewerPhoto.src = card.href;
    viewerPhoto.alt = card.querySelector('img').alt;
    document.querySelector('#sample-title').textContent = name;
    document.querySelector('#sample-description').textContent = card.dataset.description;
    const subject = encodeURIComponent('[제작 상담] ' + name);
    const body = encodeURIComponent([
      '두오산업 담당자님, 안녕하세요.',
      '홈페이지에서 ' + name + ' 공정을 보고 제작을 문의드립니다.',
      '', '요청 소재 및 용도: ', '예상 수량: ', '도면 유무: ', '희망 납기: ', '회신 연락처: '
    ].join('\r\n'));
    inquiry.href = mailbox + '?subject=' + subject + '&body=' + body;
    viewer.showModal();
  });
});
