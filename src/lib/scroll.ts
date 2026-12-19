const USER_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;

type Options = {
  /** Dừng giữ vị trí khi trang không đổi chiều cao trong khoảng này */
  quietMs?: number;
  /** Giới hạn tổng thời gian giữ vị trí */
  maxMs?: number;
};

/**
 * Cuộn tới el và giữ nó trong tầm nhìn khi trang còn đổi chiều cao (mục tải sau, ảnh...) — trình duyệt chặn
 * vị trí cuộn theo chiều cao trang lúc gọi, và nội dung phía trên tải xong sẽ đẩy el xuống.
 * Dừng khi trang yên `quietMs`, sau `maxMs`, hoặc ngay khi người dùng tự cuộn / bấm phím. Trả về hàm huỷ.
 */
export function scrollIntoViewWhenSettled(el: HTMLElement, { quietMs = 1000, maxMs = 5000 }: Options = {}) {
  el.scrollIntoView({ behavior: 'smooth' });
  let lastHeight = document.documentElement.scrollHeight;
  let lastTop = el.getBoundingClientRect().top + window.scrollY;
  let quietTimer = setTimeout(() => stop(), quietMs);

  const observer = new ResizeObserver(() => {
    const height = document.documentElement.scrollHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (height === lastHeight && top === lastTop) return;
    lastHeight = height;
    lastTop = top;
    el.scrollIntoView({ behavior: 'smooth' });
    clearTimeout(quietTimer);
    quietTimer = setTimeout(() => stop(), quietMs);
  });
  observer.observe(document.body);

  const maxTimer = setTimeout(() => stop(), maxMs);
  function stop() {
    observer.disconnect();
    clearTimeout(quietTimer);
    clearTimeout(maxTimer);
    for (const name of USER_EVENTS) window.removeEventListener(name, stop);
  }
  for (const name of USER_EVENTS) window.addEventListener(name, stop, { passive: true });
  return stop;
}

/**
 * Cuộn tới phần tử có id (vd: từ URL /products/x#qa). Phần tử thường chỉ có sau khi trang tải dữ liệu xong
 * => đợi nó xuất hiện (tối đa `waitMs`) rồi cuộn bằng {@link scrollIntoViewWhenSettled}. Trả về hàm huỷ.
 */
export function scrollToId(id: string, waitMs = 5000) {
  let stopScroll: (() => void) | undefined;
  const start = (el: HTMLElement) => {
    observer.disconnect();
    clearTimeout(timer);
    stopScroll = scrollIntoViewWhenSettled(el);
  };
  const observer = new MutationObserver(() => {
    const el = document.getElementById(id);
    if (el) start(el);
  });
  const timer = setTimeout(() => observer.disconnect(), waitMs);

  const existing = document.getElementById(id);
  if (existing) start(existing);
  else observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    clearTimeout(timer);
    stopScroll?.();
  };
}
