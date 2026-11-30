import { useRef } from 'react';

// 좌우로 밀기: 왼쪽으로 밀면 onLeft(다음), 오른쪽으로 밀면 onRight(이전)
// - 가로 50px 이상, 세로보다 1.5배 이상, 1초 안에 밀었을 때만 (세로 스크롤·누르기와 구분)
// - 휴대폰은 터치, PC는 마우스 끌기. 밀고 난 직후의 클릭은 무시합니다.
// 사용: <div {...useSwipe(next, prev)} style={{ touchAction: 'pan-y' }}>
export default function useSwipe(onLeft, onRight) {
  const s = useRef(null);
  const swiped = useRef(false);

  const start = (x, y) => {
    s.current = { x, y, t: Date.now() };
    swiped.current = false;
  };
  const end = (x, y) => {
    const s0 = s.current;
    s.current = null;
    if (!s0) return;
    const dx = x - s0.x;
    const dy = y - s0.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - s0.t < 1000) {
      swiped.current = true;
      (dx < 0 ? onLeft : onRight)?.();
    }
  };

  return {
    onTouchStart: (e) => start(e.touches[0].clientX, e.touches[0].clientY),
    onTouchEnd: (e) => end(e.changedTouches[0].clientX, e.changedTouches[0].clientY),
    onTouchCancel: () => {
      s.current = null;
    },
    onMouseDown: (e) => {
      if (e.button !== 0) return;
      start(e.clientX, e.clientY);
      const up = (ev) => {
        window.removeEventListener('mouseup', up);
        end(ev.clientX, ev.clientY);
      };
      window.addEventListener('mouseup', up);
    },
    onClickCapture: (e) => {
      if (swiped.current) {
        e.stopPropagation();
        e.preventDefault();
        swiped.current = false;
      }
    },
  };
}
