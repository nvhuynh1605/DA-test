const USER_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;

/**
 * Cuộn tới el và giữ nó trong tầm nhìn khi trang còn đổi chiều cao (mục tải sau, ảnh...) — trình duyệt chặn
 * vị trí cuộn theo chiều cao trang lúc gọi, nên phần bên dưới render sau sẽ làm cuộn bị thiếu.
 * Dừng sau `settleMs` hoặc ngay khi người dùng tự cuộn / bấm phím. Trả về hàm huỷ.
 */
export function scrollIntoViewWhenSettled(el: HTMLElement, settleMs = 1500): () => void {
  el.scrollIntoView({ behavior: 'smooth' });
  let lastHeight = document.documentElement.scrollHeight;
  const observer = new ResizeObserver(() => {
    const height = document.documentElement.scrollHeight;
    if (height === lastHeight) return;
    lastHeight = height;
    el.scrollIntoView({ behavior: 'smooth' });
  });
  observer.observe(document.body);

  const stop = () => {
    observer.disconnect();
    clearTimeout(timer);
    for (const name of USER_EVENTS) window.removeEventListener(name, stop);
  };
  const timer = setTimeout(stop, settleMs);
  for (const name of USER_EVENTS) window.addEventListener(name, stop, { passive: true });
  return stop;
}
