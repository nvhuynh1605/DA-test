import { Card } from 'antd';
import { CheckCircleOutlined, RocketOutlined, SafetyOutlined, ThunderboltOutlined } from '@ant-design/icons';

const features = [
  {
    icon: <CheckCircleOutlined className="text-4xl text-blue-600" />,
    title: 'Easy to Use',
    description: 'Intuitive interface that anyone can use, no technical skills required.',
  },
  {
    icon: <RocketOutlined className="text-4xl text-blue-600" />,
    title: 'Fast & Reliable',
    description: 'Lightning-fast performance with 99.9% uptime guarantee.',
  },
  {
    icon: <SafetyOutlined className="text-4xl text-blue-600" />,
    title: 'Secure',
    description: 'Enterprise-grade security to keep your data safe.',
  },
  {
    icon: <ThunderboltOutlined className="text-4xl text-blue-600" />,
    title: 'Powerful',
    description: 'Advanced features to scale your business.',
  },
];

export function Features() {
  return (
    <section id="features" className="py-20 sm:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
            Why Choose Us?
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            We provide everything you need to build and scale your business online.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, idx) => (
            <Card
              key={idx}
              className="hover:shadow-lg transition-shadow"
              bordered={false}
            >
              <div className="text-center">
                <div className="mb-4 flex justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
