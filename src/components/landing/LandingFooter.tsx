import { Link } from "react-router-dom";
import { Heart, Mail, Phone, MapPin } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="bg-foreground text-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl gradient-maternal flex items-center justify-center">
                <Heart className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-display font-bold tracking-tight">
                Mat<span className="text-primary">Safe</span>
              </span>
            </div>
            <p className="text-sm opacity-70 leading-relaxed">
              Making maternal healthcare accessible, intelligent, and compassionate for every mother in Nigeria.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display font-semibold text-sm mb-4 opacity-90">Platform</h4>
            <ul className="space-y-3">
              <li><Link to="/about" className="text-sm opacity-60 hover:opacity-100 transition-opacity">About Us</Link></li>
              <li><Link to="/partner" className="text-sm opacity-60 hover:opacity-100 transition-opacity">Partner With Us</Link></li>
              <li><Link to="/auth" className="text-sm opacity-60 hover:opacity-100 transition-opacity">Login</Link></li>
              <li><Link to="/auth?signup=true" className="text-sm opacity-60 hover:opacity-100 transition-opacity">Create Account</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm mb-4 opacity-90">For</h4>
            <ul className="space-y-3">
              <li><span className="text-sm opacity-60">Expectant Mothers</span></li>
              <li><span className="text-sm opacity-60">Hospitals & Clinics</span></li>
              <li><span className="text-sm opacity-60">Clinicians & Midwives</span></li>
              <li><span className="text-sm opacity-60">NGOs & Partners</span></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm mb-4 opacity-90">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm opacity-60">
                <Mail className="w-4 h-4" /> hello@matsafe.ng
              </li>
              <li className="flex items-center gap-2 text-sm opacity-60">
                <Phone className="w-4 h-4" /> +234 800 MAT SAFE
              </li>
              <li className="flex items-center gap-2 text-sm opacity-60">
                <MapPin className="w-4 h-4" /> Lagos, Nigeria
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-primary-foreground/10 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs opacity-50">© {new Date().getFullYear()} MatSafe (Maternal). All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/about" className="text-xs opacity-50 hover:opacity-100 transition-opacity">Privacy Policy</Link>
            <Link to="/about" className="text-xs opacity-50 hover:opacity-100 transition-opacity">Terms of Service</Link>
            <Link to="/about" className="text-xs opacity-50 hover:opacity-100 transition-opacity">HIPAA Compliance</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
