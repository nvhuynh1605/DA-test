import { Button } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';

export function Hero() {
  return (
    <section className="bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white py-24 sm:py-40 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white opacity-10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-white opacity-10 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-block bg-white/20 backdrop-blur px-4 py-2 rounded-full mb-6">
              <span className="text-sm font-semibold">✨ Welcome to Our Platform</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Create Your Digital Presence
            </h1>

            <p className="text-xl text-blue-100 mb-8 leading-relaxed">
              Xây dựng trang web chuyên nghiệp không cần lập trình. Tất cả công cụ bạn cần để khởi tạo dự án của mình chỉ trong vài phút.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <Button
                type="primary"
                size="large"
                className="h-14 text-lg font-semibold bg-white text-blue-600 border-white hover:bg-gray-100"
              >
                Bắt Đầu Ngay <ArrowRightOutlined />
              </Button>
              <Button
                size="large"
                className="h-14 text-lg font-semibold bg-transparent text-white border-white hover:bg-white/10"
              >
                Xem Demo
              </Button>
            </div>

            <div className="flex flex-wrap gap-6 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-2xl">✓</span>
                <span>Miễn phí trong 14 ngày</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">✓</span>
                <span>Không cần thẻ tín dụng</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">✓</span>
                <span>Hủy bất cứ lúc nào</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-2xl blur-2xl"></div>
            <div className="relative bg-gradient-to-br from-white/10 to-white/5 backdrop-blur rounded-2xl h-96 flex items-center justify-center border border-white/20 overflow-hidden">
              <div className="text-center">
                <div className="text-6xl mb-4">🚀</div>
                <p className="text-white text-2xl font-bold">Sẵn sàng để bắt đầu?</p>
                <p className="text-blue-100 mt-2">Tạo trang web của bạn trong 5 phút</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
