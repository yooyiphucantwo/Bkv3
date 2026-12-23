export class ErrorReporter {
  constructor() {
    this.box = document.getElementById('error-box');
    this.message = document.getElementById('error-message');
    this.details = document.getElementById('error-details');
    document.getElementById('error-dismiss')?.addEventListener('click', () => {
      if (this.box) this.box.hidden = true;
    });
    document.getElementById('reload-button')?.addEventListener('click', () => window.location.reload());
  }

  install() {
    window.addEventListener('error', (event) => {
      this.show(event.message || 'Lỗi JavaScript không xác định.', event.error?.stack || event.filename || 'Không có thêm thông tin.');
    });
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      this.show(reason?.message || String(reason), reason?.stack || 'Promise bị từ chối nhưng không được xử lý.');
    });
  }

  show(message, details = '') {
    if (!this.box || !this.message || !this.details) return;
    this.message.textContent = String(message || 'Đã xảy ra lỗi.');
    this.details.textContent = String(details || 'Không có chi tiết kỹ thuật.');
    this.box.hidden = false;
  }
}
