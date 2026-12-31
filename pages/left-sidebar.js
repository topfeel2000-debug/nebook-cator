const workspace = document.querySelector('.workspace');
const finderGrip = document.getElementById('desktopSidebarHandle');
const loungeGrip = document.getElementById('noticeSidebarHandle');
const lounge = document.getElementById('noticeSidebarContent');
const sidebar = finderGrip?.closest('aside');

if (workspace && sidebar && loungeGrip && lounge) {
  const phone = window.matchMedia('(max-width:760px)');
  const compact = window.matchMedia('(max-width:1150px)');
  const rail = 12;
  const expandedWidth = () => compact.matches ? 295 : 350;
  let findWidth = rail;
  let noticeWidth = rail;
  let mode = 'closed';
  let drag = null;
  let resizeFrame = 0;

  const notifyResize = () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      window.dispatchEvent(new Event('nebookator:left-sidebar-resize'));
    });
  };

  function apply(nextMode, width) {
    const divider = expandedWidth();
    width = Math.max(rail, Math.min(divider, width));
    const wasNoticeOpen = mode === 'notice';
    mode = width > rail + 2 ? nextMode : 'closed';
    const finderOpen = mode === 'finder';
    const noticeOpen = mode === 'notice';
    findWidth = finderOpen ? width : rail;
    noticeWidth = noticeOpen ? width : rail;
    workspace.style.setProperty('--sidebar-width', `${findWidth}px`);
    workspace.style.setProperty('--notice-sidebar-width', `${noticeWidth}px`);
    if (!noticeOpen && lounge.contains(document.activeElement)) {
      const nextFocus = phone.matches && sidebar.classList.contains('expanded')
        ? document.getElementById('mobileMenu')
        : finderOpen ? finderGrip : loungeGrip;
      nextFocus?.focus({preventScroll:true});
    }
    document.body.classList.toggle('sidebar-collapsed', !finderOpen);
    document.body.classList.toggle('notice-sidebar-open', noticeOpen);
    lounge.hidden = !noticeOpen;
    lounge.inert = !noticeOpen;
    if (phone.matches && noticeOpen && !wasNoticeOpen) {
      window.dispatchEvent(new Event('nebookator:mobile-notice-open'));
    }

    for (const [grip, label, current, max] of [
      [finderGrip, `왼쪽 사이드바 ${finderOpen ? '접기' : '펼치기'}`, findWidth, expandedWidth()],
      [loungeGrip, `YU Campus Lounge ${noticeOpen ? '접기' : '펼치기'}`, noticeWidth, expandedWidth()],
    ]) {
      grip.setAttribute('aria-label', label);
      grip.setAttribute('aria-valuemax', String(max));
      grip.setAttribute('aria-valuenow', String(Math.round(current)));
      grip.title = `${label} · 가장자리를 끌어 조절`;
    }
    loungeGrip.setAttribute('aria-orientation', phone.matches ? 'horizontal' : 'vertical');
    notifyResize();
  }

  function toggle(target) {
    apply(target, mode === target ? rail : expandedWidth());
  }

  for (const [grip, target] of [[finderGrip, 'finder'], [loungeGrip, 'notice']]) {
    grip.addEventListener('pointerdown', event => {
      if (event.button !== 0 || (phone.matches && target === 'finder')) return;
      event.preventDefault();
      grip.focus({preventScroll:true});
      grip.setPointerCapture(event.pointerId);
      drag = {
        id: event.pointerId, mode, width: mode === 'finder' ? findWidth : noticeWidth,
        startWidth: mode === target ? (target === 'finder' ? findWidth : noticeWidth) : rail,
        x: event.clientX, y: event.clientY, distance: 0,
      };
      document.body.classList.add('sidebar-dragging');
    });
    grip.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const offset = phone.matches ? drag.y - event.clientY : event.clientX - drag.x;
      drag.distance = Math.max(drag.distance, Math.abs(offset));
      if (!phone.matches && drag.distance >= 4) apply(target, drag.startWidth + offset);
    });
    grip.addEventListener('pointerup', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const {distance, y} = drag;
      drag = null;
      document.body.classList.remove('sidebar-dragging');
      if (distance < 4) toggle(target);
      else if (phone.matches) apply(target, event.clientY < y ? expandedWidth() : rail);
      else {
        const width = target === 'finder' ? findWidth : noticeWidth;
        apply(target, width < expandedWidth() * .52 ? rail : expandedWidth());
      }
    });
    const cancelDrag = event => {
      if (!drag || drag.id !== event.pointerId) return;
      const previous = drag;
      drag = null;
      document.body.classList.remove('sidebar-dragging');
      apply(previous.mode, previous.width);
    };
    grip.addEventListener('pointercancel', cancelDrag);
    grip.addEventListener('lostpointercapture', cancelDrag);
    grip.addEventListener('keydown', event => {
      const {key} = event;
      if (!['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Escape'].includes(key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (key === 'Enter' || key === ' ') toggle(target);
      else if (['ArrowLeft','ArrowDown','Home','Escape'].includes(key)) apply(target, rail);
      else apply(target, expandedWidth());
    });
  }

  lounge.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      apply('notice', rail);
      loungeGrip.focus({preventScroll:true});
    }
  });
  window.addEventListener('nebookator:mobile-world-open', () => {
    if (phone.matches && mode === 'notice') apply('notice', rail);
  });
  sidebar.addEventListener('nebookator:mobile-finder-open', () => {
    if (mode === 'notice') apply('notice', rail);
  });
  phone.addEventListener('change', () => {
    if (mode === 'notice' && phone.matches && sidebar.classList.contains('expanded')) apply('notice', rail);
    else apply(mode, mode === 'finder' ? findWidth : noticeWidth);
  });
  compact.addEventListener('change', () => apply(mode, mode === 'closed' ? rail : expandedWidth()));
  workspace.addEventListener('transitionend', event => {
    if (event.propertyName === 'grid-template-columns' || (event.target === sidebar && event.propertyName === 'height')) notifyResize();
  });
  apply('closed', rail);
}
