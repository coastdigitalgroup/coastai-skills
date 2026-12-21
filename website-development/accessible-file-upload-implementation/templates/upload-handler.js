/**
 * Reusable Accessible File Upload Handler
 */
class FileUploadHandler {
  constructor(config) {
    this.dropZone = document.getElementById(config.dropZoneId);
    this.input = document.getElementById(config.inputId);
    this.listContainer = document.getElementById(config.listId);
    this.statusContainer = document.getElementById(config.statusId);
    this.maxSize = config.maxSize || 5 * 1024 * 1024;
    this.allowedTypes = config.allowedTypes || ['image/jpeg', 'image/png'];

    this.init();
  }

  init() {
    this.bindEvents();
  }

  bindEvents() {
    // Drag and Drop
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(event => {
      this.dropZone.addEventListener(event, e => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    this.dropZone.addEventListener('dragenter', () => this.dropZone.classList.add('is-active'));
    this.dropZone.addEventListener('dragover', () => this.dropZone.classList.add('is-active'));
    this.dropZone.addEventListener('dragleave', () => this.dropZone.classList.remove('is-active'));
    this.dropZone.addEventListener('drop', e => {
      this.dropZone.classList.remove('is-active');
      this.handleFiles(e.dataTransfer.files);
    });

    // Native Input
    this.input.addEventListener('change', () => this.handleFiles(this.input.files));
  }

  handleFiles(files) {
    // Validate every file, then make one announcement: consecutive writes to a
    // live region overwrite each other before screen readers speak them
    const messages = Array.from(files).map(file => this.validateAndProcess(file));
    const hasError = messages.some(m => m.startsWith('Error'));

    // `accept` only filters the picker; dropped files bypass it, so this
    // client-side check matters. Repeat all validation on the server.
    if (hasError) {
      this.input.setAttribute('aria-invalid', 'true');
    } else {
      this.input.removeAttribute('aria-invalid');
    }

    this.announce(messages.join(' '));
  }

  validateAndProcess(file) {
    if (!this.allowedTypes.includes(file.type)) {
      return `Error: ${file.name} is not an allowed file type.`;
    }

    if (file.size > this.maxSize) {
      return `Error: ${file.name} exceeds the maximum size of ${this.maxSize / 1024 / 1024}MB.`;
    }

    this.renderFile(file);
    return `${file.name} added to list.`;
  }

  renderFile(file) {
    const objectURL = URL.createObjectURL(file);
    const li = document.createElement('li');
    li.className = 'upload-item';

    // Using textContent for security
    const fileName = document.createElement('span');
    fileName.textContent = file.name;
    fileName.className = 'upload-item-name';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button'; // Never submit the surrounding form
    removeBtn.textContent = 'Remove';
    removeBtn.setAttribute('aria-label', `Remove ${file.name}`);
    removeBtn.className = 'upload-item-remove';

    removeBtn.addEventListener('click', () => {
      // Move focus to a logical neighbor before the button disappears
      const next = li.nextElementSibling || li.previousElementSibling;
      const nextButton = next && next.querySelector('.upload-item-remove');

      li.remove();
      URL.revokeObjectURL(objectURL); // Release the preview memory
      (nextButton || this.input).focus();
      this.announce(`${file.name} removed.`);
    });

    li.appendChild(fileName);
    li.appendChild(removeBtn);
    this.listContainer.appendChild(li);
  }

  announce(message) {
    if (this.statusContainer) {
      this.statusContainer.textContent = message;
    }
  }
}
