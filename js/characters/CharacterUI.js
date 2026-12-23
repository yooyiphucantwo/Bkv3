import { ANIMATIONS } from './CharacterRig.js';

export class CharacterUI {
  constructor({ actors, onSelect, onPreview, onAnimation, onFollow, onSave, onEdit }) {
    this.actors = actors;
    this.onSelect = onSelect;
    this.onPreview = onPreview;
    this.onAnimation = onAnimation;
    this.onFollow = onFollow;
    this.onSave = onSave;
    this.onEdit = onEdit;
    this.selectedId = actors.find((actor) => actor.data.id === 'ansel')?.data.id || actors[0]?.data.id;
    this.following = false;
    this.injectStyles();
    this.createDebugPanel();
    this.createEditorPanel();
    this.createMenuButton();
    this.bind();
    this.refreshActors();
  }

  injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .sv-character-layer{position:fixed;inset:0;z-index:180;display:flex;align-items:center;justify-content:flex-end;padding:10px;background:rgba(5,10,20,.12);pointer-events:auto}
      .sv-character-layer[hidden]{display:none}
      .sv-character-card{width:min(430px,52vw);min-width:300px;max-height:90vh;overflow:auto;padding:18px;border:1px solid rgba(205,225,255,.25);border-radius:18px;background:linear-gradient(145deg,rgba(25,36,59,.98),rgba(10,17,31,.98));color:#f4f7ff;box-shadow:0 18px 55px rgba(0,0,0,.48);font:500 14px/1.45 system-ui,sans-serif}
      .sv-character-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
      .sv-character-head h2{font-size:1.12rem;margin:0}.sv-character-sub{color:#aec0da;font-size:.78rem;margin:3px 0 0}
      .sv-character-card button,.sv-character-card select,.sv-character-card input{font:inherit}
      .sv-character-card button{border:1px solid rgba(208,225,255,.2);border-radius:10px;padding:9px 12px;background:#263a5a;color:#f7faff;min-height:38px}
      .sv-character-card button:active{transform:scale(.98);background:#345078}
      .sv-character-close{min-width:38px;font-size:1.25rem}
      .sv-character-row{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin:10px 0}
      .sv-character-row label{color:#cbd8ea}
      .sv-character-select{min-width:180px;max-width:100%;padding:9px;border-radius:9px;background:#111d32;color:#fff;border:1px solid #526786}
      .sv-animation-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}
      .sv-animation-grid button{font-size:.76rem;min-height:42px;padding:7px}
      .sv-animation-grid button.is-selected{background:#536a9d;border-color:#b8d3ff}
      .sv-character-primary{background:#6487c4!important;color:#071329!important;font-weight:800}
      .sv-character-note{color:#aebed4;font-size:.76rem;line-height:1.5;margin:12px 0 0}
      .sv-character-form{display:grid;gap:12px}
      .sv-character-field{display:grid;gap:5px;color:#d8e3f2}
      .sv-character-field input{width:100%;padding:11px;border-radius:9px;border:1px solid #50627e;background:#111d32;color:#fff}
      .sv-character-file{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .sv-character-status{min-height:20px;color:#b8d8ff;font-size:.78rem}
      @media(max-width:650px){.sv-animation-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.sv-character-card{width:min(420px,58vw);min-width:290px;padding:14px}}
    `;
    document.head.appendChild(style);
    this.styleElement = style;
  }

  createMenuButton() {
    const topActions = document.querySelector('#hud .top-actions');
    this.menuButton = document.createElement('button');
    this.menuButton.type = 'button';
    this.menuButton.className = 'hud-button';
    this.menuButton.textContent = 'Nhân vật';
    this.menuButton.setAttribute('aria-label', 'Mở danh sách nhân vật và hoạt ảnh');
    topActions?.insertBefore(this.menuButton, topActions.firstChild);
  }

  createDebugPanel() {
    this.debugPanel = document.createElement('section');
    this.debugPanel.className = 'sv-character-layer';
    this.debugPanel.hidden = true;
    this.debugPanel.innerHTML = `
      <div class="sv-character-card" role="dialog" aria-modal="true" aria-label="Nhân vật và hoạt ảnh">
        <div class="sv-character-head"><div><h2>Nhân vật & hoạt ảnh</h2><p class="sv-character-sub">Chọn nhân vật rồi phát thử chuyển động.</p></div><button class="sv-character-close" type="button" data-close aria-label="Đóng">×</button></div>
        <div class="sv-character-row"><label for="sv-character-select">Nhân vật</label><select id="sv-character-select" class="sv-character-select"></select></div>
        <div class="sv-animation-grid" id="sv-animation-grid"></div>
        <div class="sv-character-row"><button type="button" id="sv-follow-button" class="sv-character-primary">Gọi Ansel tới đây</button><button type="button" id="sv-edit-button">✎ Sửa thông tin</button><button type="button" id="sv-idle-button">Dừng xem trước</button></div>
        <p class="sv-character-note">Ảnh chân dung chỉ lưu trong IndexedDB trên thiết bị này. Không tải ảnh lên GitHub hay máy chủ.</p>
      </div>`;
    document.body.appendChild(this.debugPanel);
    this.select = this.debugPanel.querySelector('#sv-character-select');
    this.animationGrid = this.debugPanel.querySelector('#sv-animation-grid');
    this.followButton = this.debugPanel.querySelector('#sv-follow-button');
    this.editButton = this.debugPanel.querySelector('#sv-edit-button');
    this.idleButton = this.debugPanel.querySelector('#sv-idle-button');
    for (const animation of ANIMATIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = animation.label;
      button.dataset.animation = animation.id;
      this.animationGrid.appendChild(button);
    }
  }

  createEditorPanel() {
    this.editorPanel = document.createElement('section');
    this.editorPanel.className = 'sv-character-layer';
    this.editorPanel.hidden = true;
    this.editorPanel.innerHTML = `
      <div class="sv-character-card" role="dialog" aria-modal="true" aria-label="Chỉnh sửa nhân vật">
        <div class="sv-character-head"><div><h2>Thông tin nhân vật</h2><p class="sv-character-sub">Tên và chiều cao dùng trong trò chơi.</p></div><button class="sv-character-close" type="button" data-close aria-label="Đóng">×</button></div>
        <form class="sv-character-form" id="sv-character-form">
          <label class="sv-character-field">Tên nhân vật<input id="sv-character-name" name="name" type="text" maxlength="32" required autocomplete="off"></label>
          <label class="sv-character-field">Chiều cao (cm)<input id="sv-character-height" name="heightCm" type="number" min="80" max="220" step="1" required inputmode="numeric"></label>
          <div class="sv-character-field"><span>Ảnh khuôn mặt</span><div class="sv-character-file"><input id="sv-character-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp"><span id="sv-character-photo-state" class="sv-character-sub">Chưa chọn ảnh mới.</span></div></div>
          <p class="sv-character-note">Chiều cao không xuất hiện trên thẻ tên. Ảnh được lưu riêng trên điện thoại bằng IndexedDB.</p>
          <div class="sv-character-row"><button class="sv-character-primary" type="submit">OK</button><button type="button" data-cancel>Hủy</button></div>
          <div id="sv-character-status" class="sv-character-status" role="status"></div>
        </form>
      </div>`;
    document.body.appendChild(this.editorPanel);
    this.form = this.editorPanel.querySelector('#sv-character-form');
    this.nameInput = this.editorPanel.querySelector('#sv-character-name');
    this.heightInput = this.editorPanel.querySelector('#sv-character-height');
    this.photoInput = this.editorPanel.querySelector('#sv-character-photo');
    this.photoState = this.editorPanel.querySelector('#sv-character-photo-state');
    this.status = this.editorPanel.querySelector('#sv-character-status');
    this.editingActor = null;
  }

  bind() {
    this.menuButton?.addEventListener('click', () => this.openDebug());
    this.debugPanel.querySelector('[data-close]').addEventListener('click', () => this.closeDebug());
    this.editorPanel.querySelector('[data-close]').addEventListener('click', () => this.closeEditor());
    this.editorPanel.querySelector('[data-cancel]').addEventListener('click', () => this.closeEditor());
    this.select.addEventListener('change', () => {
      this.selectedId = this.select.value;
      const actor = this.getSelectedActor();
      this.onSelect(actor);
      this.onPreview(actor);
      this.renderSelectedAnimation();
    });
    this.animationGrid.addEventListener('click', (event) => {
      const button = event.target.closest('[data-animation]');
      if (!button) return;
      const actor = this.getSelectedActor();
      this.onAnimation(actor, button.dataset.animation);
      this.animationGrid.querySelectorAll('button').forEach((item) => item.classList.toggle('is-selected', item === button));
    });
    this.followButton.addEventListener('click', () => {
      this.following = !this.following;
      this.onFollow(this.following);
      this.renderFollowState();
      if (this.following) this.closeDebug();
    });
    this.editButton.addEventListener('click', () => this.openEditor(this.getSelectedActor()));
    this.idleButton.addEventListener('click', () => {
      const actor = this.getSelectedActor();
      this.onAnimation(actor, 'idle');
      this.renderSelectedAnimation('idle');
    });
    this.form.addEventListener('submit', (event) => this.submitEditor(event));
  }

  refreshActors() {
    const previous = this.selectedId;
    this.select.replaceChildren();
    for (const actor of this.actors) {
      const option = document.createElement('option');
      option.value = actor.data.id;
      option.textContent = actor.data.id === 'ansel' ? `${actor.data.name} · mặc định` : `✎ ${actor.data.name}`;
      this.select.appendChild(option);
    }
    this.selectedId = this.actors.some((actor) => actor.data.id === previous) ? previous : this.actors[0]?.data.id;
    this.select.value = this.selectedId;
  }

  getSelectedActor() {
    return this.actors.find((actor) => actor.data.id === this.selectedId) || this.actors[0];
  }

  openDebug() {
    this.refreshActors();
    this.debugPanel.hidden = false;
    const actor = this.getSelectedActor();
    this.onSelect(actor);
    this.onPreview(actor);
    this.renderSelectedAnimation();
    this.renderFollowState();
  }

  closeDebug() {
    this.debugPanel.hidden = true;
    this.onPreview(null);
  }

  renderSelectedAnimation(animation = null) {
    const current = animation || this.getSelectedActor()?.rig.animation || 'idle';
    this.animationGrid.querySelectorAll('button').forEach((button) => {
      button.classList.toggle('is-selected', button.dataset.animation === current);
    });
  }

  renderFollowState() {
    this.followButton.textContent = this.following ? 'Dừng Ansel' : 'Gọi Ansel tới đây';
  }

  openEditor(actor) {
    if (!actor) return;
    this.editingActor = actor;
    this.nameInput.value = actor.data.name;
    this.heightInput.value = String(actor.data.heightCm);
    this.photoInput.value = '';
    this.photoState.textContent = actor.data.faceBlob ? 'Đã có ảnh trên thiết bị.' : 'Chưa có ảnh khuôn mặt.';
    this.status.textContent = '';
    this.debugPanel.hidden = true;
    this.editorPanel.hidden = false;
    this.onPreview(actor);
    this.onEdit(actor);
  }

  closeEditor() {
    this.editorPanel.hidden = true;
    this.editingActor = null;
    this.onPreview(null);
  }

  async submitEditor(event) {
    event.preventDefault();
    if (!this.editingActor) return;
    const name = this.nameInput.value.trim();
    const heightCm = Number(this.heightInput.value);
    const file = this.photoInput.files?.[0] || null;
    if (!name) { this.status.textContent = 'Vui lòng nhập tên nhân vật.'; return; }
    if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 220) {
      this.status.textContent = 'Chiều cao hợp lệ từ 80 đến 220 cm.'; return;
    }
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.status.textContent = 'Chỉ nhận ảnh JPG, PNG hoặc WebP.'; return;
    }
    if (file && file.size > 8 * 1024 * 1024) {
      this.status.textContent = 'Ảnh tối đa 8 MB.'; return;
    }
    this.status.textContent = 'Đang lưu trên thiết bị…';
    try {
      await this.onSave(this.editingActor, {
        name,
        heightCm,
        faceBlob: file || this.editingActor.data.faceBlob || null
      });
      this.refreshActors();
      this.closeEditor();
    } catch (error) {
      this.status.textContent = `Không lưu được: ${error.message || error}`;
    }
  }

  openFromTag(actor) { this.openEditor(actor); }

  setFollowing(value) {
    this.following = Boolean(value);
    this.renderFollowState();
  }

  dispose() {
    this.menuButton?.remove();
    this.debugPanel.remove();
    this.editorPanel.remove();
    this.styleElement.remove();
  }
}
