const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scrollTolerance = 2;
const viewer = document.querySelector('.screenshot-viewer');
const viewerImage = viewer.querySelector('.viewer-image');
const viewerCaption = viewer.querySelector('.viewer-caption');
const viewerCount = viewer.querySelector('.viewer-count');
const viewerPrevious = viewer.querySelector('.gallery-arrow--previous');
const viewerNext = viewer.querySelector('.gallery-arrow--next');
let viewerLinks = [];
let viewerIndex = 0;

function setDisabled(button, disabled) {
  button.setAttribute('aria-disabled', String(disabled));
}

function showViewerImage(index) {
  const link = viewerLinks[index];
  if (!link) return;

  viewerIndex = index;
  viewerImage.src = link.href;
  viewerImage.alt = link.querySelector('img').alt;
  viewerCaption.textContent = viewerImage.alt;
  viewerCount.textContent = `${index + 1} of ${viewerLinks.length}`;
  setDisabled(viewerPrevious, index === 0);
  setDisabled(viewerNext, index === viewerLinks.length - 1);
}

viewerPrevious.addEventListener('click', () => showViewerImage(viewerIndex - 1));
viewerNext.addEventListener('click', () => showViewerImage(viewerIndex + 1));
viewer.addEventListener('keydown', event => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;

  event.preventDefault();
  showViewerImage(viewerIndex + step);
});

function createArrow(direction, label, trackId) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `gallery-arrow gallery-arrow--${direction}`;
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-controls', trackId);
  return button;
}

for (const gallery of document.querySelectorAll('.project-gallery')) {
  const track = gallery.querySelector('.screenshot-gallery');
  const controls = gallery.querySelector('.gallery-controls');
  const slides = Array.from(track.children);
  const links = slides.map(slide => slide.querySelector('a'));
  const previous = createArrow('previous', 'Previous screenshot', track.id);
  const next = createArrow('next', 'Next screenshot', track.id);
  const dots = document.createElement('div');
  dots.className = 'gallery-dots';
  dots.setAttribute('role', 'group');
  dots.setAttribute('aria-label', 'Screenshot positions');
  const buttons = document.createElement('div');
  buttons.className = 'gallery-buttons';
  buttons.append(previous, next);
  controls.append(dots, buttons);
  controls.hidden = false;
  gallery.classList.add('is-enhanced');
  let positions = [];

  function updateNavigation() {
    const left = track.scrollLeft;
    const current = positions.reduce((nearest, offset, index) => (
      Math.abs(offset - left) < Math.abs(positions[nearest] - left) ? index : nearest
    ), 0);
    Array.from(dots.children).forEach((dot, index) => {
      dot.setAttribute('aria-current', String(index === current));
    });

    setDisabled(previous, left <= scrollTolerance);
    setDisabled(next, left + track.clientWidth >= track.scrollWidth - scrollTolerance);
  }

  function updatePositions() {
    const end = Math.max(0, track.scrollWidth - track.clientWidth);
    const offsets = slides.map(slide => Math.min(slide.offsetLeft, end));
    positions = offsets.filter((offset, index) => index === 0 || offset - offsets[index - 1] > scrollTolerance);
    if (positions.length > 1 && end - positions.at(-1) <= scrollTolerance) {
      positions[positions.length - 1] = end;
    }

    if (dots.childElementCount !== positions.length) {
      dots.replaceChildren(...positions.map((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'gallery-dot';
        dot.setAttribute('aria-label', `Show screenshot position ${index + 1} of ${positions.length}`);
        dot.setAttribute('aria-controls', track.id);
        dot.addEventListener('click', () => scrollTo(positions[index]));
        return dot;
      }));
    }
    updateNavigation();
  }

  function scrollTo(left) {
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  function move(step) {
    const current = track.scrollLeft;
    const target = step > 0
      ? positions.find(offset => offset > current + scrollTolerance)
      : positions.findLast(offset => offset < current - scrollTolerance);
    if (target !== undefined) scrollTo(target);
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', updateNavigation, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.target !== track) return;

    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) {
      event.preventDefault();
      move(step);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      scrollTo(event.key === 'Home' ? 0 : track.scrollWidth - track.clientWidth);
    }
  });

  if (typeof viewer.showModal === 'function') {
    links.forEach((link, index) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-label', link.querySelector('img').alt);
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

        event.preventDefault();
        viewerLinks = links;
        showViewerImage(index);
        viewer.showModal();
      });
    });
  }

  new ResizeObserver(updatePositions).observe(track);
  updatePositions();
}
