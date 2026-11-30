/**
 * Nội dung tiếng Việt (ngôn ngữ mặc định).
 * en.ts phải có ĐÚNG cấu trúc này — TypeScript sẽ báo lỗi nếu thiếu key.
 */
export const vi = {
  common: {
    brand: 'DAT',
    tagline: 'Mua sắm thông minh – Giá tốt mỗi ngày',
    nav: {
      home: 'Trang chủ',
      categories: 'Danh mục',
      products: 'Sản phẩm',
      deals: 'Khuyến mãi',
      faq: 'Hỏi đáp',
    },
    actions: {
      login: 'Đăng nhập',
      register: 'Đăng ký',
      logout: 'Đăng xuất',
      account: 'Tài khoản của tôi',
      orders: 'Đơn hàng',
      addToCart: 'Thêm vào giỏ',
      viewAll: 'Xem tất cả',
      shopNow: 'Mua ngay',
      backHome: 'Về trang chủ',
      prev: 'Trước',
      next: 'Tiếp',
    },
    cart: 'Giỏ hàng',
    addedToCart: 'Đã thêm "{{name}}" vào giỏ hàng',
    openMenu: 'Mở menu',
    closeMenu: 'Đóng menu',
    language: 'Ngôn ngữ',
    comingSoon: 'Tính năng đang được phát triển',
    soldCount: 'Đã bán {{value}}',
    productsCount: '{{value}} sản phẩm',
  },

  home: {
    hero: {
      badge: '🔥 Siêu sale cuối năm – Giảm đến 50%',
      title: 'Mua sắm dễ dàng,',
      highlight: 'giá tốt mỗi ngày',
      description:
        'Hàng chính hãng từ hàng nghìn thương hiệu. Giao nhanh 2 giờ nội thành, đổi trả miễn phí trong 30 ngày.',
      primaryCta: 'Mua sắm ngay',
      secondaryCta: 'Xem khuyến mãi',
      perks: ['Hàng chính hãng 100%', 'Freeship đơn từ 500K', 'Đổi trả 30 ngày'],
      floatingDiscount: 'Giảm',
      floatingRating: 'Khách hàng hài lòng',
    },
    stats: [
      { value: '200K+', label: 'Khách hàng' },
      { value: '10K+', label: 'Sản phẩm' },
      { value: '500+', label: 'Thương hiệu' },
      { value: '4.9/5', label: 'Đánh giá' },
    ],
    categories: {
      eyebrow: 'Danh mục',
      title: 'Mua sắm theo danh mục',
      description: 'Tìm nhanh sản phẩm bạn cần trong hàng nghìn mặt hàng được chọn lọc.',
    },
    featured: {
      eyebrow: 'Nổi bật',
      title: 'Sản phẩm bán chạy',
      description: 'Những món đồ được khách hàng DAT yêu thích nhất tuần này.',
    },
    benefits: [
      { title: 'Miễn phí vận chuyển', description: 'Cho đơn hàng từ 500.000đ trên toàn quốc' },
      { title: 'Đổi trả 30 ngày', description: 'Đổi trả dễ dàng, hoàn tiền nhanh chóng' },
      { title: 'Thanh toán an toàn', description: 'Hỗ trợ COD, thẻ, ví điện tử, chuyển khoản' },
      { title: 'Hỗ trợ 24/7', description: 'Đội ngũ chăm sóc luôn sẵn sàng hỗ trợ bạn' },
    ],
    promo: {
      badge: 'Ưu đãi có hạn',
      title: 'Giảm thêm 15% cho đơn hàng đầu tiên',
      description: 'Đăng ký tài khoản DAT và nhập mã bên dưới khi thanh toán.',
      code: 'DATNEW15',
      copy: 'Sao chép mã',
      copied: 'Đã sao chép mã giảm giá!',
      cta: 'Đăng ký ngay',
    },
    testimonials: {
      eyebrow: 'Đánh giá',
      title: 'Khách hàng nói gì về DAT',
      items: [
        {
          name: 'Nguyễn Minh Anh',
          role: 'Hà Nội',
          content: 'Giao hàng siêu nhanh, đóng gói cẩn thận. Sản phẩm đúng mô tả, sẽ tiếp tục ủng hộ shop!',
        },
        {
          name: 'Trần Quốc Bảo',
          role: 'TP. Hồ Chí Minh',
          content: 'Giá tốt hơn nhiều chỗ khác, lại hay có mã giảm giá. Nhân viên tư vấn nhiệt tình.',
        },
        {
          name: 'Lê Thu Hà',
          role: 'Đà Nẵng',
          content: 'Mình đổi size áo rất dễ dàng, không mất phí. Trải nghiệm mua sắm rất tuyệt vời.',
        },
        {
          name: 'Phạm Đức Long',
          role: 'Cần Thơ',
          content: 'Website dễ dùng, thanh toán nhanh gọn. Đặt buổi sáng, chiều đã nhận được hàng.',
        },
      ],
    },
    newsletter: {
      title: 'Đăng ký nhận ưu đãi',
      description: 'Nhận thông tin khuyến mãi độc quyền và sản phẩm mới sớm nhất qua email.',
      placeholder: 'Nhập email của bạn',
      submit: 'Đăng ký',
      success: 'Đăng ký thành công! Hãy kiểm tra hộp thư của bạn.',
      privacy: 'Chúng tôi tôn trọng quyền riêng tư. Bạn có thể huỷ đăng ký bất cứ lúc nào.',
    },
    faq: {
      eyebrow: 'Hỏi đáp',
      title: 'Câu hỏi thường gặp',
      items: [
        {
          question: 'Thời gian giao hàng bao lâu?',
          answer: 'Nội thành Hà Nội và TP.HCM giao trong 2–24 giờ. Các tỉnh thành khác từ 2–4 ngày làm việc.',
        },
        {
          question: 'Tôi có thể đổi trả sản phẩm không?',
          answer: 'Có. Bạn được đổi trả miễn phí trong 30 ngày nếu sản phẩm còn nguyên tem mác và chưa qua sử dụng.',
        },
        {
          question: 'DAT hỗ trợ những phương thức thanh toán nào?',
          answer: 'Thanh toán khi nhận hàng (COD), thẻ ATM/Visa/Mastercard, ví MoMo, ZaloPay, VNPay và chuyển khoản.',
        },
        {
          question: 'Làm sao để theo dõi đơn hàng?',
          answer: 'Đăng nhập tài khoản và vào mục "Đơn hàng" để xem trạng thái giao hàng theo thời gian thực.',
        },
      ],
    },
  },

  footer: {
    contact: 'Liên hệ',
    address: '123 Đường ABC, Quận 1, TP. Hồ Chí Minh',
    shop: 'Mua sắm',
    support: 'Hỗ trợ',
    account: 'Tài khoản',
    links: {
      shippingPolicy: 'Chính sách vận chuyển',
      returnPolicy: 'Chính sách đổi trả',
      privacy: 'Chính sách bảo mật',
      terms: 'Điều khoản sử dụng',
    },
    payments: 'Phương thức thanh toán',
    rights: 'Bảo lưu mọi quyền.',
  },

  auth: {
    aside: {
      title: 'Chào mừng đến với DAT',
      description: 'Đăng nhập để theo dõi đơn hàng, lưu sản phẩm yêu thích và nhận ưu đãi dành riêng cho thành viên.',
      perks: ['Ưu đãi độc quyền cho thành viên', 'Theo dõi đơn hàng mọi lúc', 'Tích điểm đổi quà'],
    },
    fields: {
      fullName: 'Họ và tên',
      fullNamePlaceholder: 'Nguyễn Văn A',
      email: 'Email',
      emailPlaceholder: 'ban@example.com',
      phone: 'Số điện thoại',
      phonePlaceholder: '0912 345 678',
      password: 'Mật khẩu',
      passwordPlaceholder: 'Nhập mật khẩu',
      confirmPassword: 'Xác nhận mật khẩu',
      confirmPasswordPlaceholder: 'Nhập lại mật khẩu',
      remember: 'Ghi nhớ đăng nhập',
      agreePrefix: 'Tôi đồng ý với',
      agreeTerms: 'Điều khoản sử dụng',
      agreeAnd: 'và',
      agreePrivacy: 'Chính sách bảo mật',
    },
    validation: {
      required: 'Vui lòng nhập {{field}}',
      email: 'Email không hợp lệ',
      phone: 'Số điện thoại không hợp lệ',
      fullNameMin: 'Họ tên phải có ít nhất 2 ký tự',
      passwordMin: 'Mật khẩu phải có ít nhất 8 ký tự',
      passwordStrength: 'Mật khẩu phải có cả chữ và số',
      passwordMatch: 'Mật khẩu xác nhận không khớp',
      agree: 'Bạn cần đồng ý với điều khoản để tiếp tục',
    },
    orContinue: 'hoặc tiếp tục với',
    login: {
      title: 'Đăng nhập',
      subtitle: 'Chào mừng bạn quay trở lại!',
      submit: 'Đăng nhập',
      forgot: 'Quên mật khẩu?',
      noAccount: 'Chưa có tài khoản?',
      registerLink: 'Đăng ký ngay',
      success: 'Đăng nhập thành công!',
    },
    register: {
      title: 'Tạo tài khoản',
      subtitle: 'Đăng ký để nhận ngay mã giảm 15% cho đơn đầu tiên.',
      submit: 'Đăng ký',
      hasAccount: 'Đã có tài khoản?',
      loginLink: 'Đăng nhập',
      success: 'Tạo tài khoản thành công!',
    },
    forgot: {
      title: 'Quên mật khẩu',
      subtitle: 'Nhập email đã đăng ký, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu.',
      submit: 'Gửi hướng dẫn',
      back: 'Quay lại đăng nhập',
      sentTitle: 'Đã gửi email!',
      sentDescription: 'Vui lòng kiểm tra hộp thư {{email}} và làm theo hướng dẫn để đặt lại mật khẩu.',
    },
    error: 'Có lỗi xảy ra, vui lòng thử lại.',
  },

  notFound: {
    title: 'Không tìm thấy trang',
    description: 'Trang bạn tìm không tồn tại hoặc đã bị di chuyển.',
  },
};

export type Translation = typeof vi;
