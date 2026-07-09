import { ConfigProvider } from 'antd';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Introduction } from './components/Introduction';
import { Features } from './components/Features';
import { CTA } from './components/CTA';
import { Footer } from './components/Footer';
import './App.css';

function App() {
  return (
    <ConfigProvider>
      <div className="min-h-screen bg-white">
        <Header />
        <Hero />
        <Introduction />
        <Features />
        <CTA />
        <Footer />
      </div>
    </ConfigProvider>
  );
}

export default App;
