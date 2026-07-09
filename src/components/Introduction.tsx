import { CheckOutlined } from '@ant-design/icons';

export function Introduction() {
  return (
    <section className="py-20 sm:py-32 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left: Image/Visual */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-200 to-indigo-200 rounded-3xl blur-2xl opacity-50"></div>
            <div className="relative bg-gradient-to-br from-blue-100 to-indigo-100 rounded-3xl h-96 flex items-center justify-center border-8 border-white shadow-lg">
              <div className="text-center">
                <div className="text-7xl mb-4">💼</div>
                <p className="text-gray-700 font-semibold">Platform Tạo Trang Web Hiện Đại</p>
              </div>
            </div>
          </div>

          {/* Right: Content */}
          <div>
            <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
              Giới Thiệu Về Chúng Tôi
            </h2>

            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Chúng tôi cung cấp giải pháp toàn diện để bạn có thể tạo và quản lý các trang web chuyên nghiệp mà không cần kiến thức lập trình.
            </p>

            <p className="text-lg text-gray-600 mb-8">
              Với hơn 10 năm kinh nghiệm trong ngành công nghiệp công nghệ, chúng tôi hiểu rõ nhu cầu của các doanh nghiệp hiện đại. Platform của chúng tôi được thiết kế để đơn giản hóa quy trình tạo trang web, giúp bạn tiết kiệm thời gian và chi phí.
            </p>

            <div className="space-y-4 mb-8">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white">
                    <CheckOutlined />
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">Dễ Sử Dụng</h4>
                  <p className="text-gray-600">Giao diện trực quan, người mới bắt đầu cũng có thể tạo trang web chuyên nghiệp</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white">
                    <CheckOutlined />
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">Tối Ưu Hóa SEO</h4>
                  <p className="text-gray-600">Tất cả các trang web được tối ưu hóa cho công cụ tìm kiếm từ ngày đầu</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white">
                    <CheckOutlined />
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">Hỗ Trợ 24/7</h4>
                  <p className="text-gray-600">Đội hỗ trợ chuyên nghiệp của chúng tôi sẵn sàng giúp bạn bất cứ lúc nào</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white">
                    <CheckOutlined />
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">Bảo Mật Cao</h4>
                  <p className="text-gray-600">Bảo vệ dữ liệu với mã hóa cấp enterprise và tuân thủ GDPR</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-300">
              <p className="text-sm text-gray-500">
                Được tin cậy bởi hơn <span className="font-bold text-gray-900">50,000+</span> doanh nghiệp trên toàn thế giới
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
