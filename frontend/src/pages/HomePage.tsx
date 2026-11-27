import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  HeartHandshake,
  Layers3,
  MapPin,
  Menu,
  Navigation,
  Radar,
  Route,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Logo } from "../components/ui/Logo";
import { RoadIllustration } from "../components/ui/RoadIllustration";
import "../styles/landing.css";
const steps = [
  {
    icon: Upload,
    title: "See it. Capture it.",
    text: "Upload a clear photograph of the road issue. A small observation is a powerful first step.",
    label: "UPLOAD A PHOTO",
  },
  {
    icon: ScanLine,
    title: "Bring AI into focus.",
    text: "Run the verified road-damage model on your photograph. Findings and severity estimates require human review.",
    label: "ACTUAL AI ANALYSIS",
  },
  {
    icon: MapPin,
    title: "Put it on the map.",
    text: "Use your location or enter coordinates to give the issue a precise place in your city.",
    label: "ADD A LOCATION",
  },
  {
    icon: CheckCheck,
    title: "Follow the journey.",
    text: "With Atlas configured, revisit stored observations and status updates. This does not represent official municipal action.",
    label: "TRACK STORED REPORTS",
  },
];
export function HomePage() {
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    document.title = "RoadGuard AI — Making every road safer";
    return () => {
      document.title = "RoadGuard AI · Civic intelligence";
    };
  }, []);
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [menu]);
  return (
    <div className="marketing-page">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="marketing-header">
        <div className="marketing-nav">
          <Link to="/" aria-label="RoadGuard AI home">
            <Logo />
          </Link>
          <nav className="marketing-links" aria-label="Main">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Platform</a>
            <a href="#impact">Our purpose</a>
          </nav>
          <div className="marketing-actions">
            <Link to="/dashboard" className="login-link">
              Open workspace
              <ArrowUpRight size={14} />
            </Link>
            <Link to="/report" className="button button-primary">
              Report an Issue
              <ArrowRight size={15} />
            </Link>
            <button
              className="icon-button landing-menu-button"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="landing-mobile-links" aria-label="Mobile">
            <a href="#how-it-works" onClick={() => setMenu(false)}>
              How it works
            </a>
            <a href="#features" onClick={() => setMenu(false)}>
              Platform
            </a>
            <a href="#impact" onClick={() => setMenu(false)}>
              Our purpose
            </a>
            <Link to="/dashboard">
              Open workspace
              <ArrowUpRight size={15} />
            </Link>
          </nav>
        )}
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="landing-hero marketing-container">
          <div className="hero-content">
            <span className="hero-label">
              <span />
              CIVIC INTELLIGENCE. HUMAN IMPACT.
            </span>
            <h1>
              Making Every
              <br />
              Road Safer
              <br />
              <span>With AI.</span>
            </h1>
            <p className="hero-description">
              Detect road damage, report infrastructure issues and monitor civic
              improvements. Better streets start with people who care.
            </p>
            <div className="hero-buttons">
              <Link to="/report" className="button button-primary">
                Report an Issue
                <ArrowRight size={17} />
              </Link>
              <Link to="/map" className="button button-secondary">
                <MapPin size={16} />
                Explore City Map
              </Link>
            </div>
            <div className="hero-trust">
              <span>
                <ShieldCheck size={15} />
                Built for public good
              </span>
              <span className="trust-divider" />
              <span>
                <HeartHandshake size={15} />
                Powered by community
              </span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="visual-top">
              <span className="visual-product">
                <Radar size={16} />A CONNECTED PERSPECTIVE
              </span>
              <span className="visual-demo">ILLUSTRATION</span>
            </div>
            <div className="visual-map">
              <RoadIllustration />
              <div className="map-compass">
                <Navigation size={18} />
                <small>N</small>
              </div>
              <div className="map-street street-one">CITY CENTRE</div>
              <div className="map-street street-two">NEIGHBOURHOOD ROAD</div>
              <div className="hero-map-pin pin-one">
                <MapPin size={17} />
              </div>
              <div className="hero-map-pin pin-two">
                <MapPin size={17} />
              </div>
              <div className="hero-map-pin pin-three">
                <MapPin size={16} />
              </div>
              <div className="visual-callout">
                <span className="callout-icon">
                  <Eye size={19} />
                </span>
                <div>
                  Every detail matters.
                  <small>A clearer view of the road ahead.</small>
                </div>
                <Check size={15} />
              </div>
              <div className="map-coordinate">
                <Crosshair size={11} />
                SCHEMATIC VIEW · NOT A LIVE MAP
              </div>
            </div>
            <div className="visual-bottom">
              <div>
                <span className="visual-live-dot" />
                FROM OBSERVATION TO ACTION
              </div>
              <span>
                <Layers3 size={14} />
                RoadGuard AI
              </span>
            </div>
          </div>
          <div className="hero-bottom-caption">
            <span>SAFER STREETS ARE A SHARED RESPONSIBILITY.</span>
            <a href="#the-challenge">
              Discover the mission
              <ArrowDown size={13} />
            </a>
          </div>
        </section>
        <div className="preview-disclosure marketing-container">
          <span className="preview-pill">
            <Sparkles size={13} />
            BUILDATHON MVP
          </span>
          <p>
            Actual AI analysis is available. Persistent reporting requires a
            configured Atlas connection. Demo records are synthetic;
            administration is unauthenticated.
          </p>
          <Link to="/dashboard">
            Take a look
            <ArrowUpRight size={14} />
          </Link>
        </div>
        <section
          id="the-challenge"
          className="marketing-container problem-section"
        >
          <div className="marketing-section-heading">
            <div>
              <p className="eyebrow">THE CHALLENGE IS EVERYWHERE</p>
              <h2>
                A small crack.
                <br />A bigger problem.
              </h2>
            </div>
            <p>
              Potholes, damaged surfaces, and unsafe manholes affect how we
              move. Too often, the distance between noticing an issue and taking
              action is simply too far.
            </p>
          </div>
          <div className="problem-grid">
            {[
              {
                icon: Route,
                title: "Road damage goes unnoticed",
                text: "Everyday infrastructure issues can stay invisible without a clear channel to document them.",
                n: "01",
              },
              {
                icon: Compass,
                title: "Context gets lost",
                text: "A photo without a precise location makes an already complex problem harder to understand.",
                n: "02",
              },
              {
                icon: Eye,
                title: "Progress needs visibility",
                text: "Communities deserve a clearer view of what has been reported and what happens next.",
                n: "03",
              },
            ].map(({ icon: Icon, title, text, n }) => (
              <article key={n}>
                <div>
                  <Icon size={23} />
                  <span>{n}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="how-it-works" className="how-section">
          <div className="marketing-container">
            <div className="center-heading">
              <p className="eyebrow">SIMPLE BY DESIGN</p>
              <h2>From a road issue to a reason for change.</h2>
              <p>A connected journey. One meaningful step at a time.</p>
            </div>
            <div className="steps-grid">
              {steps.map(({ icon: Icon, title, text, label }, i) => (
                <article key={label}>
                  <div className="step-top">
                    <span className="how-icon">
                      <Icon size={23} />
                    </span>
                    <span className="step-number">0{i + 1}</span>
                  </div>
                  <small>{label}</small>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  {i < 3 && <ChevronRight className="step-chevron" size={17} />}
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="features" className="marketing-container features-section">
          <div className="marketing-section-heading">
            <div>
              <p className="eyebrow">ONE PURPOSE. A CONNECTED PLATFORM.</p>
              <h2>
                Built to see more.
                <br />
                Designed to do better.
              </h2>
            </div>
            <p>
              Bring observations, locations, and civic insight together. An
              intentional foundation for more responsive road infrastructure.
            </p>
          </div>
          <div className="features-grid">
            <article className="feature-large">
              <span className="feature-icon">
                <ScanLine size={25} />
              </span>
              <span className="feature-tag">VERIFIED MODEL · HUMAN REVIEW</span>
              <h3>Road damage, brought into focus.</h3>
              <p>
                Actual RDD2022 model findings for longitudinal, transverse and
                alligator cracks and potholes. Confidence comes from inference;
                severity is an unvalidated image-area estimate.
              </p>
              <div className="feature-scan">
                <div className="scan-road">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="scan-frame">
                  <Crosshair size={24} />
                </div>
                <span className="scan-caption">
                  IMAGE → UNDERSTANDING → ACTION
                </span>
              </div>
            </article>
            <article className="feature-large location-feature">
              <span className="feature-icon cyan">
                <MapPin size={25} />
              </span>
              <span className="feature-tag">LOCATION-AWARE REPORTING</span>
              <h3>The right issue. The right place.</h3>
              <p>
                Browser GPS and manual coordinates make it easier to put road
                concerns in context. Explore reports through an interactive city
                map.
              </p>
              <div className="feature-location">
                <div className="location-orbit one" />
                <div className="location-orbit two" />
                <div className="location-orbit three" />
                <span>
                  <MapPin size={29} />
                </span>
                <div className="location-readout">
                  <Crosshair size={12} />
                  PRECISE CONTEXT. BETTER UNDERSTANDING.
                </div>
              </div>
            </article>
          </div>
          <div className="mini-features">
            {[
              {
                icon: Radar,
                title: "Severity with context",
                text: "Clearly distinguish priority levels. Current form selections are manual, never AI predictions.",
              },
              {
                icon: MapPin,
                title: "A shared city perspective",
                text: "Filter reports by category and severity on a real OpenStreetMap canvas.",
              },
              {
                icon: CheckCheck,
                title: "Visibility from start to finish",
                text: "Explore report details, status indicators, and a prepared resolution workflow.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <article key={title}>
                <Icon size={21} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="impact" className="marketing-container">
          <div className="impact-card">
            <div className="impact-copy">
              <p className="eyebrow">THE IMPACT WE’RE WORKING TOWARD</p>
              <h2>
                Better roads aren’t just
                <br />
                about getting somewhere.
              </h2>
              <p>
                They’re about getting there safely. Our goal is to make road
                issues easier to see, easier to report, and harder to overlook.
              </p>
              <Link to="/report" className="button button-primary">
                Be part of a better journey
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="impact-values">
              <div>
                <ShieldCheck size={21} />
                <span>
                  Safer everyday journeys
                  <small>Help surface the hazards that matter.</small>
                </span>
              </div>
              <div>
                <HeartHandshake size={21} />
                <span>
                  More connected communities
                  <small>Give local observations a clearer voice.</small>
                </span>
              </div>
              <div>
                <Navigation size={21} />
                <span>
                  More informed civic action
                  <small>Turn scattered information into shared context.</small>
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="marketing-footer marketing-container">
        <div className="footer-main">
          <div>
            <Link to="/" aria-label="RoadGuard AI home">
              <Logo />
            </Link>
            <p>
              Smarter streets. Safer cities.
              <br />
              Independent civic technology, built for public good.
            </p>
          </div>
          <div>
            <h3>EXPLORE</h3>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/map">City map</Link>
            <Link to="/analytics">Analytics</Link>
          </div>
          <div>
            <h3>TAKE ACTION</h3>
            <Link to="/report">Report an issue</Link>
            <a href="#how-it-works">How it works</a>
            <Link to="/admin">Administration</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} RoadGuard AI. Built with purpose.
          </span>
          <span>
            CityFix Buildathon <span>·</span> Not affiliated with a government
            agency.
          </span>
        </div>
      </footer>
    </div>
  );
}
