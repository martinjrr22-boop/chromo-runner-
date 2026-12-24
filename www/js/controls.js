// Unified Mobile Touch Swipe + Tactile Super Dash Button + Keyboard Controller
export class Controls {
  constructor(targetElement, dashButton, handlers) {
    this.target = targetElement;
    this.dashButton = dashButton;
    this.handlers = handlers;

    this.swipeThreshold = 24; // Low latency crisp mobile swipe threshold (px)
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchActive = false;
    this.swipeConsumed = false;

    this._bindTouch();
    this._bindKeyboard();
    this._bindDashButton();
  }

  _bindTouch() {
    const onStart = (e) => {
      if (e.target.closest('button, .overlay-screen')) return;
      const pt = e.touches ? e.touches[0] : e;
      this.touchStartX = pt.clientX;
      this.touchStartY = pt.clientY;
      this.touchActive = true;
      this.swipeConsumed = false;
      this.handlers.onAnyInteraction?.();
    };

    const onMove = (e) => {
      if (!this.touchActive || this.swipeConsumed) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - this.touchStartX;
      const dy = pt.clientY - this.touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (Math.max(absX, absY) >= this.swipeThreshold) {
        this.swipeConsumed = true;
        if (absX > absY) {
          this.handlers.onMove?.(dx > 0 ? 1 : -1);
        } else if (dy < 0) {
          this.handlers.onJump?.();
        } else {
          this.handlers.onSlide?.();
        }
      }
    };

    const onEnd = () => {
      this.touchActive = false;
      this.swipeConsumed = false;
    };

    this.target.addEventListener('touchstart', onStart, { passive: true });
    this.target.addEventListener('touchmove', onMove, { passive: true });
    this.target.addEventListener('touchend', onEnd, { passive: true });
    this.target.addEventListener('touchcancel', onEnd, { passive: true });

    // Also allow mouse drag swipes on desktop preview!
    this.target.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
  }

  _bindDashButton() {
    if (!this.dashButton) return;
    const triggerDash = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handlers.onAnyInteraction?.();
      this.handlers.onSuperDash?.();
    };
    this.dashButton.addEventListener('pointerdown', triggerDash);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.handlers.onAnyInteraction?.();

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          this.handlers.onMove?.(-1);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          this.handlers.onMove?.(1);
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          this.handlers.onJump?.();
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this.handlers.onSlide?.();
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyE':
        case 'KeyF':
          e.preventDefault();
          this.handlers.onSuperDash?.();
          break;
        case 'KeyP':
        case 'Escape':
          e.preventDefault();
          this.handlers.onPauseToggle?.();
          break;
        case 'KeyM':
          e.preventDefault();
          this.handlers.onMuteToggle?.();
          break;
        case 'KeyR':
        case 'Enter':
          this.handlers.onQuickAction?.();
          break;
        default:
          break;
      }
    });
  }
}
