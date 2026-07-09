import { Button } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { useState } from 'react';

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex justify-center items-center gap-10 h-20">
          <div className="text-2xl font-bold text-blue-600">
            LandingPage
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex gap-8">
            <a href="#features" className="text-gray-700 hover:text-blue-600 transition">
              Features
            </a>
            <a href="#pricing" className="text-gray-700 hover:text-blue-600 transition">
              Pricing
            </a>
            <a href="#about" className="text-gray-700 hover:text-blue-600 transition">
              About
            </a>
          </nav>

          <div className="hidden md:flex gap-4">
            <Button type="default">Sign In</Button>
            <Button type="primary">Get Started</Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden absolute right-0"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <nav className="md:hidden pb-4 border-t text-center">
            <a href="#features" className="block py-2 text-gray-700">Features</a>
            <a href="#pricing" className="block py-2 text-gray-700">Pricing</a>
            <a href="#about" className="block py-2 text-gray-700">About</a>
            <div className="flex justify-center gap-2 mt-4">
              <Button type="default" block>Sign In</Button>
              <Button type="primary" block>Get Started</Button>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
