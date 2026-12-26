/**
 * Review-Before-Send Pre-filled WhatsApp Inquiry Modal
 * Reads configurable public WhatsApp number from universe/worlds-registry.json.
 * Never opens WhatsApp without explicit user review & confirmation.
 */

export class InquiryModal {
  constructor(contactConfig = {}) {
    this.contact = contactConfig;
    this.lastFocused = null;
    this.currentSubject = 'Inquiry';
    this.#build();
  }

  #build() {
    const backdrop = document.createElement('div');
    backdrop.className = 'uv-modal-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'uv-modal-title');

    backdrop.innerHTML = `
      <div class="uv-modal">
        <div class="uv-modal-head">
          <div>
            <small>Review Message Before Sending</small>
            <h3 id="uv-modal-title">Ready to Connect</h3>
          </div>
          <button type="button" class="uv-btn" data-action="close" aria-label="Close message preview">✕</button>
        </div>
        <p>You can edit your message below before continuing. Nothing is sent automatically.</p>
        <textarea id="uv-modal-text" aria-label="Message preview"></textarea>
        <p class="uv-modal-note" id="uv-modal-note"></p>
        <div class="uv-modal-actions">
          <button type="button" class="uv-btn" data-action="cancel">Cancel</button>
          <button type="button" class="uv-btn" data-action="copy">Copy Message</button>
          <button type="button" class="uv-btn" data-action="email">Open Email</button>
          <button type="button" class="uv-btn uv-btn-primary" data-action="whatsapp">Confirm &amp; Open WhatsApp</button>
        </div>
      </div>
    `;

    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) this.close();
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (!action) return;
      if (action === 'close' || action === 'cancel') this.close();
      if (action === 'copy') this.#copy();
      if (action === 'email') this.#openEmail();
      if (action === 'whatsapp') this.#openWhatsApp();
    });

    document.addEventListener('keydown', (event) => {
      if (this.backdrop.hidden) return;
      if (event.key === 'Escape') {
        this.close();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        this.backdrop.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hidden && el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !this.backdrop.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !this.backdrop.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    });

    this.backdrop = backdrop;
    this.titleEl = backdrop.querySelector('#uv-modal-title');
    this.textEl = backdrop.querySelector('#uv-modal-text');
    this.noteEl = backdrop.querySelector('#uv-modal-note');
    this.waBtn = backdrop.querySelector('[data-action="whatsapp"]');
    this.emailBtn = backdrop.querySelector('[data-action="email"]');
    document.body.appendChild(backdrop);
  }

  #getWhatsAppDigits() {
    const raw = String(this.contact.publicWhatsApp || '').trim();
    return raw.replace(/\D+/g, '');
  }

  open({ title = 'Review Your Inquiry', subject = 'Inquiry', message = '', email = null } = {}) {
    this.lastFocused = document.activeElement;
    this.currentSubject = subject;
    this.currentEmail = email || this.contact.publicEmail || '';
    this.titleEl.textContent = title;
    this.textEl.value = message;

    const digits = this.#getWhatsAppDigits();
    this.waBtn.hidden = !digits;
    this.emailBtn.hidden = !this.currentEmail;
    this.noteEl.textContent = digits
      ? 'Opens WhatsApp with this exact text pre-filled so you can send when ready.'
      : 'WhatsApp number is not configured yet — copy your message or continue via email.';

    this.backdrop.hidden = false;
    this.textEl.focus();
  }

  close() {
    this.backdrop.hidden = true;
    if (this.lastFocused && typeof this.lastFocused.focus === 'function') {
      this.lastFocused.focus();
    }
  }

  async #copy() {
    try {
      await navigator.clipboard.writeText(this.textEl.value);
      this.noteEl.textContent = 'Message copied to clipboard.';
    } catch {
      this.textEl.select();
      this.noteEl.textContent = 'Select and copy the message above.';
    }
  }

  #openEmail() {
    if (!this.currentEmail) return;
    const url = `mailto:${encodeURIComponent(this.currentEmail)}?subject=${encodeURIComponent(
      this.currentSubject
    )}&body=${encodeURIComponent(this.textEl.value)}`;
    window.location.href = url;
    this.close();
  }

  #openWhatsApp() {
    const digits = this.#getWhatsAppDigits();
    if (!digits) return;
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(this.textEl.value)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    this.close();
  }
}
