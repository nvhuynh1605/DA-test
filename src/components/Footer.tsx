import { Divider } from 'antd';
import { GithubOutlined, TwitterOutlined, LinkedinOutlined } from '@ant-design/icons';

export function Footer() {
  return (
    <footer id="about" className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-4 gap-8 mb-8 text-center">
          <div>
            <h3 className="text-lg font-bold text-white mb-4">LandingPage</h3>
            <p className="text-sm">
              Build stunning landing pages without coding.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Product</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition">Features</a></li>
              <li><a href="#" className="hover:text-white transition">Pricing</a></li>
              <li><a href="#" className="hover:text-white transition">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition">About</a></li>
              <li><a href="#" className="hover:text-white transition">Blog</a></li>
              <li><a href="#" className="hover:text-white transition">Contact</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition">Privacy</a></li>
              <li><a href="#" className="hover:text-white transition">Terms</a></li>
              <li><a href="#" className="hover:text-white transition">License</a></li>
            </ul>
          </div>
        </div>

        <Divider style={{ borderColor: '#374151' }} />

        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm">
            © 2026 LandingPage. All rights reserved.
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-xl hover:text-white transition">
              <GithubOutlined />
            </a>
            <a href="#" className="text-xl hover:text-white transition">
              <TwitterOutlined />
            </a>
            <a href="#" className="text-xl hover:text-white transition">
              <LinkedinOutlined />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
