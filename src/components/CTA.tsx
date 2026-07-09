import { Button } from 'antd';

export function CTA() {
  return (
    <section id="pricing" className="py-20 sm:py-32 bg-gradient-to-r from-blue-600 to-indigo-600">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
          Ready to Get Started?
        </h2>
        <p className="text-lg text-blue-100 mb-8 max-w-2xl mx-auto">
          Join thousands of satisfied customers who are already building amazing things.
          Start your free trial today - no credit card required.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            size="large"
            className="h-12 bg-white text-blue-600 border-0 font-semibold hover:bg-gray-100"
          >
            Start Free Trial
          </Button>
          <Button
            size="large"
            className="h-12 text-white border-white"
          >
            Contact Sales
          </Button>
        </div>
      </div>
    </section>
  );
}
