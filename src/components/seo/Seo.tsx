import { useEffect } from 'react';
import { SITE_NAME, absoluteUrl } from '../../lib/seo';

type SeoProps = {
  /** Tiêu đề trang (tự thêm " | DAT"); bỏ trống = tiêu đề mặc định trong index.html */
  title?: string;
  /** Mô tả ~160 ký tự; bỏ trống = mô tả mặc định */
  description?: string;
  /** Ảnh chia sẻ (link tuyệt đối) */
  image?: string;
  /** Đường dẫn chuẩn (canonical, og:url), vd "/products/abc". Bỏ trống = không đặt canonical */
  path?: string;
  type?: 'website' | 'product';
  /** Trang riêng tư / không có nội dung => không cho máy tìm kiếm lập chỉ mục */
  noindex?: boolean;
  /** Dữ liệu có cấu trúc schema.org */
  jsonLd?: object | object[];
};

/** Giá trị mặc định đọc từ index.html một lần — trả lại khi rời trang */
let defaults: { title: string; meta: Record<string, string | null> } | null = null;
const MANAGED = ['description', 'og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'twitter:card'];

const metaSelector = (key: string) =>
  key.includes(':') && !key.startsWith('twitter:') ? `meta[property="${key}"]` : `meta[name="${key}"]`;

function readDefaults() {
  defaults ??= {
    title: document.title,
    meta: Object.fromEntries(
      MANAGED.map((key) => [key, document.head.querySelector(metaSelector(key))?.getAttribute('content') ?? null]),
    ),
  };
  return defaults;
}

function setMeta(key: string, content: string | null | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(metaSelector(key));
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(key.includes(':') && !key.startsWith('twitter:') ? 'property' : 'name', key);
    document.head.append(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.append(el);
  }
  el.href = href;
}

/**
 * Thẻ SEO của 1 trang: title, description, canonical, Open Graph (+ robots, JSON-LD).
 * Mỗi trang chỉ đặt 1 <Seo>; rời trang thì trả về giá trị mặc định của index.html.
 */
export function Seo({ title, description, image, path, type = 'website', noindex, jsonLd }: SeoProps) {
  useEffect(() => {
    const base = readDefaults();
    const fullTitle = title ? `${title} | ${SITE_NAME}` : base.title;
    const url = path ? absoluteUrl(path) : null;
    document.title = fullTitle;
    setMeta('description', description ?? base.meta.description);
    setMeta('og:title', title ?? base.meta['og:title']);
    setMeta('og:description', description ?? base.meta['og:description']);
    setMeta('og:type', type);
    setMeta('og:url', url);
    setMeta('og:image', image ?? base.meta['og:image']);
    setMeta('twitter:card', image ? 'summary_large_image' : 'summary');
    setCanonical(noindex ? null : url);
    return () => {
      document.title = base.title;
      MANAGED.forEach((key) => setMeta(key, base.meta[key]));
      setCanonical(null);
    };
  }, [title, description, image, path, type, noindex]);

  return (
    <>
      {/* React 19 tự đưa <meta> lên <head> và gỡ khi rời trang */}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {jsonLd && (
        <script
          type="application/ld+json"
          // "<" => \u003c: chuỗi dữ liệu (tên sản phẩm...) không thể đóng thẻ script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
    </>
  );
}
