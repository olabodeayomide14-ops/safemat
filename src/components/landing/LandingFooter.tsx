import { Link } from "react-router-dom";
import { Shield, Mail, Phone, MapPin } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="bg-foreground text-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg gradient-maternal flex items-center justify-center">
                <Shield className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-display font-bold tracking-tight">
                Safe<span className="text-primary">Maternal</span>
              </span>
            </div>
            <p className="text-sm opacity-60 leading-relaxed">
              Making maternal healthcare accessible, intelligent, and secure for every mother in Nigeria.
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm mb-4 opacity-80">Platform</h4>
            <ul className="space-y-2.5">
              <li><Link to="/about" className="text-sm opacity-50 hover:opacity-100 transition-opacity">About Us</Link></li>
              <li><Link to="/partner" className="text-sm opacity-50 hover:opacity-100 transition-opacity">Partner With Us</Link></li>
              <li><Link to="/auth" className="text-sm opacity-50 hover:opacity-100 transition-opacity">Login</Link></li>
              <li><Link to="/auth?signup=true" className="text-sm opacity-50 hover:opacity-100 transition-opacity">Create Account</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm mb-4 opacity-80">For</h4>
            <ul className="space-y-2.5">
              <li><span className="text-sm opacity-50">Expectant Mothers</span></li>
              <li><span className="text-sm opacity-50">Hospitals & Clinics</span></li>
              <li><span className="text-sm opacity-50">Clinicians & Midwives</span></li>
              <li><span className="text-sm opacity-50">NGOs & Partners</span></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm mb-4 opacity-80">Contact</h4>
            <ul className="space-y-2.5">
              <li className="flex items-center gap-2 text-sm opacity-50">
                <Mail className="w-3.5 h-3.5" /> hello@safematernal.ng
              </li>
              <li className="flex items-center gap-2 text-sm opacity-50">
                <Phone className="w-3.5 h-3.5" /> +234 800 SAFE MAT
              </li>
              <li className="flex items-center gap-2 text-sm opacity-50">
                <MapPin className="w-3.5 h-3.5" /> Lagos, Nigeria
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-background/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs opacity-40">© {new Date().getFullYear()} SafeMaternal. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/about" className="text-xs opacity-40 hover:opacity-100 transition-opacity">Privacy Policy</Link>
            <Link to="/about" className="text-xs opacity-40 hover:opacity-100 transition-opacity">Terms of Service</Link>
            <Link to="/about" className="text-xs opacity-40 hover:opacity-100 transition-opacity">HIPAA</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
