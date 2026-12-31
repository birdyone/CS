// Sticky header, mobile nav, and a friendly toast on submit
const header = document.querySelector('.site-header');
const navToggle = document.querySelector('.nav-toggle');
const navList = document.querySelector('#nav-menu');
const form = document.querySelector('form');
const toast = document.getElementById('toast');

const onScroll = () => {
  header.setAttribute('data-scrolled', window.scrollY > 10 ? 'true' : 'false');
};
window.addEventListener('scroll', onScroll);
onScroll();

navToggle?.addEventListener('click', () => {
  const open = navList.getAttribute('data-open') === 'true';
  navList.setAttribute('data-open', String(!open));
  navToggle.setAttribute('aria-expanded', String(!open));
});

const showToast = (message, ms = 5000) => {
  toast.textContent = message;
  toast.setAttribute('data-show', 'true');
  setTimeout(() => toast.setAttribute('data-show', 'false'), ms);
};

// Only confirm once the message has really been delivered
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const send = (url) => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString(),
    });
    let res = await send('/api/contact');
    // Resend unavailable: keep the message in Netlify Forms instead of losing it
    if (res.status >= 500) res = await send('/');
    if (!res.ok) throw new Error(`Form error ${res.status}`);
    form.reset();
    showToast('Thanks! We’ll get back to you shortly.');
  } catch {
    showToast('Sorry, your message was not sent. Please email contact@cerebrasystem.co.uk.', 8000);
  } finally {
    button.disabled = false;
  }
});
