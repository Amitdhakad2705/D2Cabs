import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Home from './pages/Home';
import Faq from './pages/Faq';
import Contact from './pages/Contact';
import Services from './pages/Services';
import About from './pages/About';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Dashboard from './pages/Dashboard';
import Pay from './pages/Pay';

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background space-y-3">
      <h1 className="font-headline text-headline-lg">Page not found</h1>
      <Link
        to="/"
        className="px-5 py-2.5 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors"
      >
        Go to D2Cabs Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/index.html" element={<Home />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/faq.html" element={<Faq />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/contact.html" element={<Contact />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services.html" element={<Services />} />
            <Route path="/about" element={<About />} />
            <Route path="/about.html" element={<About />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/privacy.html" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/terms.html" element={<Terms />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard.html" element={<Dashboard />} />
            <Route path="/pay/:bookingId" element={<Pay />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
