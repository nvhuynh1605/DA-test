import { useEffect, useState } from 'react';
import { SearchOutlined } from '@ant-design/icons';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AutoComplete, Input } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cn } from '../../lib/cn';
import { formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { catalogService } from '../../services/catalog';
import { ProductImage } from '../ui/ProductImage';

const MIN_LENGTH = 2;
const DEBOUNCE_MS = 250;
const SUGGESTIONS = 6;
/** Giá trị của dòng đầu tiên "Tìm …" (Enter mặc định chọn dòng này => trang kết quả) */
const SEARCH_ALL = 'search-all:';

/** Giá trị chỉ cập nhật sau khi ngừng gõ một lúc => không gọi API mỗi phím */
function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Ô tìm kiếm ở đầu trang: gợi ý sản phẩm khi gõ, Enter => trang kết quả */
export function SearchBox({
  className,
  onDone,
  autoFocus,
}: {
  className?: string;
  onDone?: () => void;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const keyword = useDebounced(text.trim(), DEBOUNCE_MS);

  const { data } = useQuery({
    queryKey: ['products', 'suggest', keyword],
    queryFn: () => catalogService.search({ q: keyword, size: SUGGESTIONS, sort: 'best_selling' }),
    enabled: keyword.length >= MIN_LENGTH,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const products = keyword.length >= MIN_LENGTH ? (data?.items ?? []) : [];
  const searchAllOption = {
    value: SEARCH_ALL + keyword,
    label: (
      <span className="flex items-center gap-2 py-1 font-medium text-brand-600">
        <SearchOutlined /> {t('search.searchFor', { q: keyword })}
      </span>
    ),
  };
  const productOptions = products.map((product) => ({
    value: product.slug,
    label: (
      <div className="flex items-center gap-3 py-1">
        <ProductImage
          name={product.name}
          imageUrl={product.imageUrl}
          placeholder={product.placeholder}
          className="h-10 w-10 rounded-lg"
          emojiClassName="text-xl"
        />
        <span className="line-clamp-1 flex-1 text-slate-700">{product.name}</span>
        <span className="text-sm font-semibold text-brand-600">{formatPrice(product.price)}</span>
      </div>
    ),
  }));
  const options = keyword.length >= MIN_LENGTH ? [searchAllOption, ...productOptions] : [];

  const finish = () => {
    setText('');
    onDone?.();
  };

  const searchAll = (value: string) => {
    const q = value.trim();
    if (!q) return;
    navigate(`${ROUTES.products}?q=${encodeURIComponent(q)}`);
    finish();
  };

  return (
    <AutoComplete
      className={cn('w-full', className)}
      value={text}
      options={options}
      onChange={setText}
      onSelect={(value: string) => {
        if (value.startsWith(SEARCH_ALL)) {
          searchAll(value.slice(SEARCH_ALL.length));
        } else {
          navigate(ROUTES.product(value));
          finish();
        }
      }}
      // Dòng đầu ("Tìm …") được chọn sẵn => Enter mở trang kết quả; mũi tên xuống để chọn sản phẩm
      defaultActiveFirstOption
      popupMatchSelectWidth={380}
    >
      <Input
        allowClear
        autoFocus={autoFocus}
        prefix={<SearchOutlined className="text-slate-400" />}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        onPressEnter={(e) => {
          // Đang có dòng gợi ý được chọn thì AutoComplete xử lý Enter (onSelect)
          if (
            document.querySelector(
              '.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option-active',
            )
          ) {
            return;
          }
          searchAll(e.currentTarget.value);
        }}
      />
    </AutoComplete>
  );
}
