(() => {
  const form = document.querySelector('#unlock-form');
  const input = document.querySelector('#passcode');
  const button = form.querySelector('button');
  const status = document.querySelector('#unlock-status');
  const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Unlocking…';
    input.removeAttribute('aria-invalid');
    if (!globalThis.crypto?.subtle) {
      status.textContent = 'Please open this page over HTTPS to unlock it.';
      button.disabled = false;
      return;
    }
    try {
      const payload = JSON.parse(document.querySelector('#protected-content').textContent);
      const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(input.value), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: decode(payload.salt), iterations: payload.iterations, hash: 'SHA-256'}, material, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
      const plaintext = await crypto.subtle.decrypt({name: 'AES-GCM', iv: decode(payload.iv)}, key, decode(payload.ciphertext));
      input.value = '';
      document.open();
      document.write(new TextDecoder().decode(plaintext));
      document.close();
    } catch {
      status.textContent = 'Incorrect passcode. Please try again.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
    } finally {
      button.disabled = false;
    }
  });
})();
